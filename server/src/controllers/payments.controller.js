import crypto from 'crypto';
import Razorpay from 'razorpay';
import { Subscription } from '../models/Subscription.js';
import { Payment } from '../models/Payment.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { PaymentSupportTicket } from '../models/PaymentSupportTicket.js';
import { PaymentAudit } from '../models/PaymentAudit.js';
import { PaymentCallback } from '../models/PaymentCallback.js';
import { User } from '../models/User.js';
import { getPlan } from '../config/pricing.js';
import { paymentConfig, validatePaymentConfig } from '../config/payments.js';
import { AppError } from '../middleware/error.js';
import {
  entitlementsForSubscription,
  findEffectiveUserSubscription,
} from '../config/entitlements.js';

const syncUserPlanState = async (userId, { completedOnboarding = false, selectedPlan = null } = {}) => {
  const effectiveSubscription = await findEffectiveUserSubscription(Subscription, userId);
  const entitlements = entitlementsForSubscription(effectiveSubscription);
  const update = {
    selectedPlan: entitlements.paidAccess ? entitlements.plan : (selectedPlan || entitlements.plan),
  };
  if (completedOnboarding || entitlements.paidAccess) {
    update.pricingOnboardingCompleted = true;
    update.pricingOnboardingCompletedAt = new Date();
  }
  await User.updateOne({ _id: userId }, { $set: update });
  return { subscription: effectiveSubscription, entitlements };
};

export const mockCheckoutSignature = (paymentId) => `mock_signature_${paymentId}`;

let razorpayClientFactory = () => new Razorpay({ key_id: paymentConfig.keyId, key_secret: paymentConfig.keySecret });
export const setRazorpayClientFactory = (factory) => { razorpayClientFactory = factory; };
const razorpayClient = () => razorpayClientFactory();
export const getRazorpayClient = () => razorpayClient();

export const withProviderTimeout = (operation, timeoutMs = 15000) =>
  Promise.race([
    Promise.resolve().then(operation),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Razorpay provider request timed out.')), timeoutMs)),
  ]);

export const providerFetchWithRetry = async (operation, attempts = 2) => {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await withProviderTimeout(operation);
    } catch (error) {
      lastError = error;
      if (i === attempts - 1) break;
    }
  }
  throw lastError;
};

const razorpayPlanId = (planId) => {
  if (planId === 'growth') return process.env.RAZORPAY_PLAN_GROWTH_MONTHLY || process.env.RAZORPAY_GROWTH_PLAN_ID;
  if (planId === 'business') return process.env.RAZORPAY_PLAN_BUSINESS_MONTHLY || process.env.RAZORPAY_BUSINESS_PLAN_ID;
  return '';
};

export const razorpayPlanMatches = (providerPlan, expectedCurrency, expectedAmountMinor) =>
  providerPlan?.item?.currency === expectedCurrency &&
  Number(providerPlan.item.amount) === expectedAmountMinor &&
  providerPlan.period === 'monthly';

export const applySubscriptionEvent = (subscription, event) => {
  const terminal = ['cancelled', 'expired', 'completed'].includes(subscription.status);
  if (terminal && !['subscription.cancelled', 'subscription.completed'].includes(event)) return subscription;
  if (subscription.status === 'cancelled' && event === 'subscription.charged') return subscription;
  switch (event) {
    case 'subscription.authenticated': subscription.status = 'authenticated'; break;
    case 'subscription.activated':
    case 'subscription.charged':
      if (!['cancelled', 'expired', 'completed'].includes(subscription.status)) {
        subscription.status = 'active';
        subscription.activationPending = false;
      }
      break;
    case 'subscription.pending': subscription.status = 'past_due'; break;
    case 'subscription.halted': subscription.status = 'past_due'; break;
    case 'subscription.cancelled': subscription.status = 'cancelled'; break;
    case 'subscription.completed': subscription.status = 'expired'; break;
    case 'subscription.updated': {
      break;
    }
  }
  return subscription;
};

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

export const verifyRazorpaySubscriptionSignature = ({ paymentId, subscriptionId, signature }) =>
  safeEqual(
    crypto.createHmac('sha256', paymentConfig.keySecret).update(`${paymentId}|${subscriptionId}`).digest('hex'),
    signature
  );

export const reconcileSubscriptionState = (subscription, providerSubscription) => {
  if (!providerSubscription || typeof providerSubscription !== 'object' || typeof providerSubscription.status !== 'string') {
    throw new Error('Invalid provider subscription response.');
  }
  const stateMap = { created: 'pending', authenticated: 'authenticated', active: 'active', pending: 'past_due', halted: 'past_due', cancelled: 'cancelled', completed: 'expired', expired: 'expired' };
  if (stateMap[providerSubscription.status]) subscription.status = stateMap[providerSubscription.status];
  if (providerSubscription.current_start) subscription.currentPeriodStart = new Date(providerSubscription.current_start * 1000);
  if (providerSubscription.current_end) subscription.currentPeriodEnd = new Date(providerSubscription.current_end * 1000);
  return subscription;
};

export const verifyRazorpayWebhookSignature = ({ rawBody, signature }) =>
  paymentConfig.webhookSecret
    ? safeEqual(signature, crypto.createHmac('sha256', paymentConfig.webhookSecret).update(rawBody).digest('hex'))
    : false;

const normalizeProviderEventTimestamp = (payload) => {
  const seconds = payload.created_at;
  if (typeof seconds === 'number') return new Date(seconds * 1000);
  if (typeof seconds === 'string' && /^\d+$/.test(seconds)) return new Date(Number(seconds) * 1000);
  return null;
};

const providerIdFromPayload = (payload) => {
  const entity = payload.payload?.subscription?.entity;
  return entity?.id || payload.payload?.payment?.entity?.subscription_id || null;
};

const findSubscriptionForProviderId = (providerSubscriptionId) =>
  providerSubscriptionId ? Subscription.findOne({ providerSubscriptionId }) : null;

export const createSubscription = async (req, res, next) => {
  try {
    validatePaymentConfig();
    const planId = req.body.planId;
    const plan = getPlan(planId);
    if (!plan || plan.amountMinor === null || plan.amountMinor <= 0) {
      throw new AppError('A valid paid plan is required.', 400);
    }

    if (paymentConfig.provider === 'mock') {
      const subscription = await Subscription.create({
        userId: req.user._id,
        planId,
        provider: 'mock',
        providerSubscriptionId: `mock_sub_${crypto.randomBytes(8).toString('hex')}`,
        status: 'pending',
        amountMinor: plan.amountMinor,
        currency: paymentConfig.currency,
      });
      const payment = await Payment.create({
        userId: req.user._id,
        subscriptionId: subscription._id,
        provider: 'mock',
        providerPaymentId: `mock_pay_${crypto.randomBytes(8).toString('hex')}`,
        providerSubscriptionId: subscription.providerSubscriptionId,
        status: 'pending',
        amountMinor: plan.amountMinor,
        currency: paymentConfig.currency,
        simulated: true,
      });
      return res.status(201).json({
        provider: 'mock',
        simulated: true,
        subscriptionId: subscription.providerSubscriptionId,
        paymentId: payment.providerPaymentId,
        amountMinor: plan.amountMinor,
        currency: paymentConfig.currency,
        checkoutSignature: mockCheckoutSignature(payment.providerPaymentId),
      });
    }

    const configuredPlanId = razorpayPlanId(planId);
    if (!configuredPlanId) throw new AppError(`Razorpay plan ID is not configured for ${planId}.`, 503);

      const razorpayPlan = await providerFetchWithRetry(() => razorpayClient().plans.fetch(configuredPlanId));
    if (!razorpayPlanMatches(razorpayPlan, paymentConfig.currency, plan.amountMinor)) {
      throw new AppError('Configured Razorpay plan does not match the advertised monthly USD plan.', 409);
    }

    const providerSubscription = await withProviderTimeout(() => razorpayClient().subscriptions.create({
      plan_id: configuredPlanId,
      total_count: 120,
      quantity: 1,
      customer_notify: 1,
      notes: { app_user_id: String(req.user._id), app_plan_id: planId },
    }));
    const existing = await Subscription.findOne({ providerSubscriptionId: providerSubscription.id });
    if (existing) {
      if (String(existing.userId) !== String(req.user._id)) {
        throw new AppError('Provider subscription is already associated with another user.', 409);
      }
      return res.status(200).json({
        provider: 'razorpay',
        simulated: false,
        subscriptionId: providerSubscription.id,
        keyId: paymentConfig.keyId,
        amountMinor: plan.amountMinor,
        currency: paymentConfig.currency,
      });
    }
    const subscription = await Subscription.create({
      userId: req.user._id,
      planId,
      provider: 'razorpay',
      providerSubscriptionId: providerSubscription.id,
      status: 'pending',
      amountMinor: plan.amountMinor,
      currency: paymentConfig.currency,
    });
    res.status(201).json({
      provider: 'razorpay',
      simulated: false,
      subscriptionId: providerSubscription.id,
      keyId: paymentConfig.keyId,
      amountMinor: plan.amountMinor,
      currency: paymentConfig.currency,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    validatePaymentConfig();
    if (paymentConfig.provider === 'mock') {
      const { paymentId, subscriptionId, signature, outcome = 'success' } = req.body;
      const payment = await Payment.findOne({ providerPaymentId: paymentId, userId: req.user._id });
      if (!payment || payment.providerSubscriptionId !== subscriptionId) throw new AppError('Payment not found.', 404);
      const callbackKey = `mock:${req.user._id}:${paymentId}:${subscriptionId}`;
      const existingCallback = await PaymentCallback.findOne({ key: callbackKey });
      if (existingCallback) return res.json({ status: payment.status, simulated: true, subscriptionStatus: (await Subscription.findById(payment.subscriptionId))?.status, duplicate: true });
      if (signature !== mockCheckoutSignature(paymentId)) throw new AppError('Invalid payment signature.', 400);
      if (!['success', 'failed', 'cancelled'].includes(outcome)) throw new AppError('Invalid outcome.', 400);
      payment.status = outcome === 'success' ? 'paid' : outcome;
      await payment.save();
      const subscription = await Subscription.findById(payment.subscriptionId);
      if (outcome === 'success') {
        subscription.status = 'active';
        subscription.currentPeriodStart = new Date();
        subscription.currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      } else subscription.status = 'failed';
      await subscription.save();
      const { entitlements } = await syncUserPlanState(req.user._id, {
        completedOnboarding: outcome === 'success',
      });
      try {
        await PaymentCallback.create({ key: callbackKey, provider: 'mock', paymentId, subscriptionId, userId: req.user._id });
      } catch (error) {
        if (error?.code !== 11000) throw error;
        return res.json({ status: payment.status, simulated: true, subscriptionStatus: (await Subscription.findById(payment.subscriptionId))?.status, entitlements, duplicate: true });
      }
      return res.json({ status: payment.status, simulated: true, subscriptionStatus: subscription.status, entitlements });
    }

    const paymentId = req.body.razorpay_payment_id || req.body.paymentId;
    const subscriptionId = req.body.razorpay_subscription_id || req.body.subscriptionId;
    const signature = req.body.razorpay_signature || req.body.signature;
    const subscription = await Subscription.findOne({ providerSubscriptionId: subscriptionId, userId: req.user._id });
    if (!subscription) throw new AppError('Subscription not found.', 404);
    if (!verifyRazorpaySubscriptionSignature({ paymentId, subscriptionId, signature })) {
      throw new AppError('Invalid Razorpay signature.', 400);
    }
    const callbackKey = `razorpay:${req.user._id}:${paymentId}:${subscriptionId}`;
    const existingCallback = await PaymentCallback.findOne({ key: callbackKey });
    if (existingCallback) return res.json({ status: 'verified', subscriptionStatus: subscription.status, duplicate: true });
    let payment;
    try {
      payment = await providerFetchWithRetry(() => razorpayClient().payments.fetch(paymentId));
    } catch {
      throw new AppError('Unable to verify payment with Razorpay.', 502);
    }
    if (payment.status !== 'authorized' && payment.status !== 'captured') {
      throw new AppError('Razorpay payment is not authorised or captured.', 400);
    }
    if (payment.subscription_id && payment.subscription_id !== subscriptionId) {
      throw new AppError('Payment subscription mismatch.', 400);
    }
    let providerSubscription;
    try {
      providerSubscription = await providerFetchWithRetry(() => razorpayClient().subscriptions.fetch(subscriptionId));
    } catch {
      throw new AppError('Unable to verify subscription with Razorpay.', 502);
    }
    if (providerSubscription.id !== subscriptionId ||
        (providerSubscription.notes?.app_user_id && providerSubscription.notes.app_user_id !== String(req.user._id))) {
      throw new AppError('Subscription verification mismatch.', 400);
    }
    if (!['created', 'authenticated', 'active'].includes(providerSubscription.status)) {
      throw new AppError('Razorpay subscription is not eligible for activation.', 400);
    }
    await Payment.updateOne(
      { provider: 'razorpay', providerPaymentId: paymentId, userId: req.user._id },
      {
        $setOnInsert: {
          userId: req.user._id,
          subscriptionId: subscription._id,
          provider: 'razorpay',
          providerPaymentId: paymentId,
          providerSubscriptionId: subscriptionId,
          providerTransactionId: payment?.acquirer_data?.transaction_id || payment?.id || paymentId,
          amountMinor: payment.amount,
          currency: payment.currency,
          simulated: false,
        },
        $set: { status: payment.status === 'captured' ? 'paid' : 'pending' },
      },
      { upsert: true }
    );
    if (subscription.status === 'pending' || subscription.status === 'activation_pending') {
      subscription.status = providerSubscription.status === 'active' ? 'active' : 'authenticated';
      subscription.activationPending = false;
      if (!subscription.currentPeriodStart) subscription.currentPeriodStart = new Date();
      if (!subscription.currentPeriodEnd) subscription.currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await subscription.save();
    }
    const { entitlements } = await syncUserPlanState(req.user._id, { completedOnboarding: true });
    try {
      await PaymentCallback.create({ key: callbackKey, provider: 'razorpay', paymentId, subscriptionId, userId: req.user._id });
    } catch (error) {
      if (error?.code !== 11000) throw error;
      return res.json({ status: 'verified', subscriptionStatus: subscription.status, entitlements, duplicate: true });
    }
    res.json({ status: 'verified', subscriptionStatus: subscription.status, entitlements });
  } catch (error) {
    next(error);
  }
};

export const subscriptionStatus = async (req, res, next) => {
  try {
    const [latestSubscription, effectiveSubscription] = await Promise.all([
      Subscription.findOne({ userId: req.user._id }).sort({ createdAt: -1 }),
      findEffectiveUserSubscription(Subscription, req.user._id),
    ]);
    const entitlements = entitlementsForSubscription(effectiveSubscription);
    res.json({
      subscription: latestSubscription || null,
      activeSubscription: effectiveSubscription || null,
      entitlements,
      onboarding: {
        completed: req.user.pricingOnboardingCompleted !== false || entitlements.paidAccess,
        selectedPlan: entitlements.paidAccess ? entitlements.plan : req.user.selectedPlan || 'starter',
      },
    });
  } catch (error) {
    next(error);
  }
};

export const completeOnboarding = async (req, res, next) => {
  try {
    const choice = req.body?.choice === 'skip' ? 'skip' : req.body?.choice === 'starter' ? 'starter' : null;
    if (!choice) {
      throw new AppError('Onboarding choice must be either "starter" or "skip".', 400);
    }

    const { subscription, entitlements } = await syncUserPlanState(req.user._id, {
      completedOnboarding: true,
      selectedPlan: choice === 'starter' ? 'starter' : null,
    });
    res.status(200).json({
      status: 'success',
      choice,
      pricingOnboardingCompleted: true,
      selectedPlan: entitlements.plan,
      entitlements,
      subscription: subscription || null,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelSubscription = async (req, res, next) => {
  try {
    const subscription = await findEffectiveUserSubscription(Subscription, req.user._id);
    if (!subscription) throw new AppError('Subscription not found.', 404);
    if (subscription.provider === 'mock') {
      subscription.status = 'cancelled';
      subscription.cancelledAt = new Date();
      subscription.cancelAtCycleEnd = req.body.cancelAtCycleEnd !== false;
      await subscription.save();
      const { entitlements } = await syncUserPlanState(req.user._id);
      return res.json({ subscription, entitlements });
    }
    const cancelAtCycleEnd = req.body.cancelAtCycleEnd !== false;
    await withProviderTimeout(() => razorpayClient().subscriptions.cancel(subscription.providerSubscriptionId, cancelAtCycleEnd));
    subscription.status = 'cancelled';
    subscription.cancelAtCycleEnd = cancelAtCycleEnd;
    subscription.cancelledAt = new Date();
    await subscription.save();
    const { entitlements } = await syncUserPlanState(req.user._id);
    res.json({ subscription, entitlements });
  } catch (error) {
    next(error);
  }
};

export const paymentHistory = async (req, res, next) => {
  try {
    const payments = await Payment.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100);
    res.json({ payments });
  } catch (error) {
    next(error);
  }
};

export const reconcileSubscription = async (req, res, next) => {
  try {
    validatePaymentConfig();
    if (paymentConfig.provider !== 'razorpay') {
      throw new AppError('Reconciliation is only available for the Razorpay provider.', 400);
    }
    const subscription = await Subscription.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (!subscription || !subscription.providerSubscriptionId) throw new AppError('Subscription not found.', 404);

    const providerSubscription = await providerFetchWithRetry(() => razorpayClient().subscriptions.fetch(subscription.providerSubscriptionId));
    if (providerSubscription.id !== subscription.providerSubscriptionId ||
        (providerSubscription.notes?.app_user_id && providerSubscription.notes.app_user_id !== String(req.user._id))) {
      throw new AppError('Provider subscription ownership verification failed.', 409);
    }
    let providerPayments = [];
    try {
      const result = await providerFetchWithRetry(() => razorpayClient().payments.all({ subscription_id: subscription.providerSubscriptionId }));
      providerPayments = result.items || [];
    } catch {
      throw new AppError('Unable to reconcile Razorpay payments.', 502);
    }
    reconcileSubscriptionState(subscription, providerSubscription);
    subscription.providerEventTimestamp = new Date();
    subscription.cancelAtCycleEnd = Boolean(providerSubscription.has_scheduled_changes || providerSubscription.status === 'cancelled');
    await subscription.save();

    for (const providerPayment of providerPayments) {
      if (providerPayment.subscription_id && providerPayment.subscription_id !== subscription.providerSubscriptionId) continue;
      await Payment.updateOne(
        { providerPaymentId: providerPayment.id },
        {
          $setOnInsert: {
            userId: req.user._id,
            subscriptionId: subscription._id,
            provider: 'razorpay',
            providerSubscriptionId: subscription.providerSubscriptionId,
            simulated: false,
          },
          $set: {
            status: providerPayment.status === 'captured' ? 'paid' : providerPayment.status === 'failed' ? 'failed' : 'pending',
            amountMinor: providerPayment.amount,
            currency: providerPayment.currency,
          },
        },
        { upsert: true }
      );
    }

    let invoices = [];
    try {
      const result = await providerFetchWithRetry(() => razorpayClient().invoices.all({ subscription_id: subscription.providerSubscriptionId }), 1);
      invoices = result.items || [];
    } catch {
      invoices = [];
    }
    for (const invoice of invoices) {
      if (!invoice.short_url) continue;
      await Payment.findOneAndUpdate(
        { providerSubscriptionId: subscription.providerSubscriptionId },
        { $set: { invoiceId: invoice.id, invoiceUrl: invoice.short_url } },
      ).sort({ createdAt: -1 });
    }
    const { entitlements } = await syncUserPlanState(req.user._id);
    res.json({ subscription, entitlements, reconciledPayments: providerPayments.length });
  } catch (error) {
    next(error);
  }
};

export const retryActivation = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id);
    if (!subscription) throw new AppError('Subscription not found.', 404);
    subscription.status = 'active';
    subscription.activationPending = false;
    await subscription.save();
    await syncUserPlanState(subscription.userId, { completedOnboarding: true });
    await PaymentAudit.create({ actorId: req.user._id, action: 'retry_subscription_activation', targetType: 'subscription', targetId: subscription._id.toString() });
    res.json({ subscription });
  } catch (error) {
    next(error);
  }
};

export const adminPaymentOverview = async (req, res, next) => {
  try {
    const [subscriptions, payments, webhooks, supportTickets, audits] = await Promise.all([
      Subscription.find().sort({ createdAt: -1 }).limit(100),
      Payment.find().sort({ createdAt: -1 }).limit(100),
      WebhookEvent.find().sort({ createdAt: -1 }).limit(100),
      PaymentSupportTicket.find().sort({ createdAt: -1 }).limit(100),
      PaymentAudit.find().sort({ createdAt: -1 }).limit(100),
    ]);
    res.json({
      subscriptions,
      payments,
      webhooks,
      webhookFailures: webhooks.filter((event) => event.status === 'failed'),
      activationFailures: subscriptions.filter((subscription) => subscription.status === 'activation_pending' || subscription.status === 'failed'),
      supportTickets,
      audits,
    });
  } catch (error) {
    next(error);
  }
};

export const createPaymentSupportTicket = async (req, res, next) => {
  try {
    const subject = String(req.body.subject || '').trim();
    const message = String(req.body.message || '').trim();
    if (!subject || !message) throw new AppError('Subject and message are required.', 400);
    const activeSubscription = await findEffectiveUserSubscription(Subscription, req.user._id);
    const entitlements = entitlementsForSubscription(activeSubscription);
    const priority = entitlements.supportTier === 'priority' ? 'priority' : 'standard';
    const ticket = await PaymentSupportTicket.create({
      userId: req.user._id,
      reference: `CBF-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      subject,
      message,
      priority,
      paymentId: req.body.paymentId || undefined,
    });
    res.status(201).json({ ticket });
  } catch (error) {
    next(error);
  }
};

export const paymentSupportTickets = async (req, res, next) => {
  try {
    const tickets = await PaymentSupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ tickets });
  } catch (error) {
    next(error);
  }
};

const webhookEventKey = (payload, signatureHeader) => {
  if (payload.event_id) return String(payload.event_id);
  const entity = payload.payload?.subscription?.entity || payload.payload?.payment?.entity || payload.payload?.refund?.entity;
  return entity?.id ? `${payload.event}:${entity.id}:${payload.created_at || ''}` : `${payload.event}:${signatureHeader || crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex')}`;
};

export const razorpayWebhook = async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  if (!paymentConfig.webhookSecret) return res.status(503).json({ status: 'fail', message: 'Webhook secret not configured.' });
  if (!verifyRazorpayWebhookSignature({ rawBody, signature })) {
    return res.status(400).json({ status: 'fail', message: 'Invalid webhook signature.' });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).json({ status: 'fail', message: 'Invalid JSON payload.' });
  }
  if (!payload || typeof payload !== 'object' || typeof payload.event !== 'string') {
    return res.status(400).json({ status: 'fail', message: 'Malformed webhook payload.' });
  }
  const eventKey = webhookEventKey(payload, signature);
  try {
    const existing = await WebhookEvent.findOne({ eventId: eventKey });
    if (existing?.status === 'processed') return res.status(200).json({ status: 'ok', duplicate: true });
    let event;
    if (existing) {
      event = await WebhookEvent.findOneAndUpdate(
        { _id: existing._id, status: { $in: ['received', 'failed'] } },
        { $set: { status: 'processing', processingError: undefined } },
        { new: true }
      );
      if (!event) return res.status(200).json({ status: 'ok', duplicate: true });
    } else {
      try {
        event = await WebhookEvent.create({
          provider: 'razorpay',
          eventId: eventKey,
          eventType: payload.event || 'unknown',
          payload,
          status: 'processing',
          eventTimestamp: normalizeProviderEventTimestamp(payload),
        });
      } catch (error) {
        if (error?.code === 11000) {
          const concurrent = await WebhookEvent.findOne({ eventId: eventKey });
          if (concurrent?.status === 'processed') return res.status(200).json({ status: 'ok', duplicate: true });
          if (concurrent?.status === 'processing') return res.status(200).json({ status: 'ok', duplicate: true });
          if (concurrent) {
            event = await WebhookEvent.findOneAndUpdate(
              { _id: concurrent._id, status: { $in: ['received', 'failed'] } },
              { $set: { status: 'processing', processingError: undefined } },
              { new: true }
            );
            if (!event) return res.status(200).json({ status: 'ok', duplicate: true });
          } else throw error;
        } else throw error;
      }
    }
    const supportedEvents = new Set([
      'subscription.authenticated', 'subscription.activated', 'subscription.pending', 'subscription.halted',
      'subscription.charged', 'subscription.cancelled', 'subscription.completed', 'subscription.updated',
      'payment.authorized', 'payment.captured', 'payment.failed', 'refund.processed', 'refund.failed',
    ]);
    if (!supportedEvents.has(payload.event)) {
      event.status = 'processed';
      await event.save();
      return res.status(200).json({ status: 'ok', unsupported: true });
    }

    const providerSubscriptionId = providerIdFromPayload(payload);
    const subscription = await findSubscriptionForProviderId(providerSubscriptionId);
    if (!subscription && providerSubscriptionId) {
      event.status = 'failed';
      event.processingError = 'Provider subscription is not associated with a local subscription.';
      await event.save();
      return res.status(409).json({ status: 'fail', message: 'Unknown provider subscription.' });
    }
    if (subscription) {
      const entity = payload.payload?.subscription?.entity;
      if (entity?.notes?.app_user_id && entity.notes.app_user_id !== String(subscription.userId)) {
        event.status = 'failed';
        event.processingError = 'Provider subscription ownership mismatch.';
        await event.save();
        return res.status(409).json({ status: 'fail', message: 'Subscription ownership mismatch.' });
      }
      const eventTime = normalizeProviderEventTimestamp(payload);
      if (eventTime && subscription.providerEventTimestamp && eventTime < subscription.providerEventTimestamp) {
        event.status = 'processed';
        await event.save();
        return res.status(200).json({ status: 'ok', ignored: 'out_of_order' });
      }
      if (eventTime) subscription.providerEventTimestamp = eventTime;

      if (payload.event === 'subscription.updated' && entity?.status) {
        const stateMap = { created: 'pending', authenticated: 'authenticated', active: 'active', pending: 'past_due', halted: 'past_due', cancelled: 'cancelled', completed: 'expired', expired: 'expired' };
        if (stateMap[entity.status]) subscription.status = stateMap[entity.status];
      } else {
        applySubscriptionEvent(subscription, payload.event);
      }
      if (entity?.current_start) subscription.currentPeriodStart = new Date(entity.current_start * 1000);
      if (entity?.current_end) subscription.currentPeriodEnd = new Date(entity.current_end * 1000);
      if (entity?.ended_at) subscription.cancelledAt = new Date(entity.ended_at * 1000);
      await subscription.save();
      await syncUserPlanState(subscription.userId);
    }

    const paymentEntity = payload.payload?.payment?.entity;
    if (paymentEntity?.id) {
      const status = payload.event === 'payment.failed' ? 'failed'
        : payload.event === 'payment.captured' ? 'paid'
        : payload.event === 'payment.authorized' ? 'pending' : undefined;
      if (status) {
        const providerSubscriptionId = paymentEntity.subscription_id || providerIdFromPayload(payload);
        const paymentSubscription = subscription || await findSubscriptionForProviderId(providerSubscriptionId);
        await Payment.updateOne(
          { providerPaymentId: paymentEntity.id },
          {
            $setOnInsert: {
              userId: paymentSubscription?.userId,
              subscriptionId: paymentSubscription?._id,
              provider: 'razorpay',
              providerSubscriptionId: providerSubscriptionId,
              providerTransactionId: paymentEntity?.acquirer_data?.transaction_id || paymentEntity?.id,
              simulated: false,
            },
            $set: { status, amountMinor: paymentEntity.amount, currency: paymentEntity.currency },
          },
          { upsert: Boolean(paymentSubscription) }
        );
      }
    }
    const refundEntity = payload.payload?.refund?.entity;
    if (refundEntity?.id) {
      const refundStatus = payload.event === 'refund.processed' ? 'refunded'
        : payload.event === 'refund.failed' ? 'refund_pending' : null;
      if (refundStatus) {
        const payment = await Payment.findOne({ providerPaymentId: refundEntity.payment_id });
        if (!payment) {
          event.status = 'failed';
          event.processingError = 'Refund payment record is not associated with a local payment.';
          await event.save();
          return res.status(409).json({ status: 'fail', message: 'Unknown refund payment.' });
        }
        try {
          const providerRefund = await providerFetchWithRetry(() => razorpayClient().refunds.fetch(refundEntity.id));
          if (providerRefund.id !== refundEntity.id || providerRefund.payment_id !== refundEntity.payment_id) {
            throw new Error('Refund provider response mismatch.');
          }
        } catch (error) {
          event.status = 'failed';
          event.processingError = error.message;
          await event.save();
          return res.status(502).json({ status: 'fail', message: 'Unable to verify refund with Razorpay.' });
        }
        await Payment.updateOne(
          { _id: payment._id },
          { $set: { status: refundStatus } }
        );
      }
    }
    event.status = 'processed';
    await event.save();
    return res.status(200).json({ status: 'ok' });
  } catch (error) {
    await WebhookEvent.updateOne({ eventId: eventKey }, { $set: { status: 'failed', processingError: error.message } });
    return res.status(500).json({ status: 'fail', message: 'Webhook processing failed.' });
  }
};
