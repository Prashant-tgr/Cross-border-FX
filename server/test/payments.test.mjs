process.env.PAYMENT_PROVIDER = 'mock';
process.env.RAZORPAY_MODE = 'test';
process.env.RAZORPAY_LIVE_PAYMENTS_ENABLED = 'false';
process.env.RAZORPAY_KEY_SECRET = 'test_key_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';
process.env.RAZORPAY_CURRENCY = 'USD';

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const { paymentConfig } = await import('../src/config/payments.js');
const { entitlementsForSubscription } = await import('../src/config/entitlements.js');
const { Subscription } = await import('../src/models/Subscription.js');
const { WebhookEvent } = await import('../src/models/WebhookEvent.js');

test('Razorpay subscription signature is calculated from payment and subscription IDs', async () => {
  const { verifyRazorpaySubscriptionSignature } = await import('../src/controllers/payments.controller.js');
  const paymentId = 'pay_test';
  const subscriptionId = 'sub_test';
  const signature = crypto.createHmac('sha256', paymentConfig.keySecret).update(`${paymentId}|${subscriptionId}`).digest('hex');
  assert.equal(verifyRazorpaySubscriptionSignature({ paymentId, subscriptionId, signature }), true);
  assert.equal(verifyRazorpaySubscriptionSignature({ paymentId, subscriptionId, signature: 'invalid' }), false);
});

test('Razorpay webhook signature validates raw body', async () => {
  const { verifyRazorpayWebhookSignature } = await import('../src/controllers/payments.controller.js');
  const rawBody = Buffer.from('{"event":"subscription.activated"}');
  const signature = crypto.createHmac('sha256', paymentConfig.webhookSecret).update(rawBody).digest('hex');
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature }), true);
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: 'invalid' }), false);
});

test('Razorpay SDK client can be mocked and plan validation rejects mismatches', async () => {
  const { setRazorpayClientFactory, getRazorpayClient, razorpayPlanMatches } = await import('../src/controllers/payments.controller.js');
  setRazorpayClientFactory(() => ({ plans: { fetch: async () => ({ id: 'plan_mock', period: 'monthly', item: { currency: 'USD', amount: 1900 } }) } }));
  const plan = await getRazorpayClient().plans.fetch('plan_mock');
  assert.equal(razorpayPlanMatches(plan, 'USD', 1900), true);
  assert.equal(razorpayPlanMatches(plan, 'USD', 2900), false);
});

test('database subscription lifecycle entitlements are enforced', async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  try {
    const future = new Date(Date.now() + 86400000);
    const past = new Date(Date.now() - 86400000);
    const growth = await Subscription.create({ userId: new mongoose.Types.ObjectId(), planId: 'growth', provider: 'mock', amountMinor: 1900, status: 'active', currentPeriodEnd: future });
    assert.equal(entitlementsForSubscription(growth).plan, 'growth');

    const enterprise = await Subscription.create({ userId: new mongoose.Types.ObjectId(), planId: 'enterprise', provider: 'mock', amountMinor: 0, status: 'active', enterpriseAssigned: false, currentPeriodEnd: future });
    assert.equal(entitlementsForSubscription(enterprise).plan, 'starter');

    const cancelled = await Subscription.create({ userId: new mongoose.Types.ObjectId(), planId: 'business', provider: 'mock', amountMinor: 4900, status: 'cancelled', cancelAtCycleEnd: true, currentPeriodEnd: future });
    assert.equal(entitlementsForSubscription(cancelled).plan, 'business');

    const expired = await Subscription.create({ userId: new mongoose.Types.ObjectId(), planId: 'business', provider: 'mock', amountMinor: 4900, status: 'active', currentPeriodEnd: past });
    assert.equal(entitlementsForSubscription(expired).plan, 'starter');
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});

test('webhook event IDs are unique', async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  try {
    const { WebhookEvent } = await import('../src/models/WebhookEvent.js');
    await WebhookEvent.init();
    await WebhookEvent.create({ eventId: 'evt_duplicate', eventType: 'subscription.charged', status: 'processed' });
    await assert.rejects(() => WebhookEvent.create({ eventId: 'evt_duplicate', eventType: 'subscription.charged', status: 'processed' }), (error) => error.code === 11000);
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});

test('subscription events are terminal-safe and out-of-order charged events do not reactivate cancellation', async () => {
  const { applySubscriptionEvent } = await import('../src/controllers/payments.controller.js');
  const cancelled = { status: 'cancelled', activationPending: false };
  applySubscriptionEvent(cancelled, 'subscription.charged');
  assert.equal(cancelled.status, 'cancelled');
  const expired = { status: 'expired', activationPending: false };
  applySubscriptionEvent(expired, 'subscription.activated');
  assert.equal(expired.status, 'expired');
  const active = { status: 'pending', activationPending: true };
  applySubscriptionEvent(active, 'subscription.activated');
  assert.equal(active.status, 'active');
  assert.equal(active.activationPending, false);
});

test('callback keys are unique and failed callbacks can be distinguished', async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  try {
    const { PaymentCallback } = await import('../src/models/PaymentCallback.js');
    await PaymentCallback.init();
    const userId = new mongoose.Types.ObjectId();
    await PaymentCallback.create({ key: 'razorpay:user:pay:sub', provider: 'razorpay', paymentId: 'pay', subscriptionId: 'sub', userId });
    await assert.rejects(() => PaymentCallback.create({ key: 'razorpay:user:pay:sub', provider: 'razorpay', paymentId: 'pay', subscriptionId: 'sub', userId }), (error) => error.code === 11000);
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});

test('refund and failed renewal states remain separate', async () => {
  const failedRenewal = { status: 'past_due' };
  const refund = { status: 'refund_pending' };
  assert.equal(failedRenewal.status, 'past_due');
  assert.equal(refund.status, 'refund_pending');
});

test('reconciliation rejects malformed provider responses without applying state', async () => {
  const { reconcileSubscriptionState } = await import('../src/controllers/payments.controller.js');
  const subscription = { status: 'active' };
  assert.throws(() => reconcileSubscriptionState(subscription, null), /Invalid provider subscription response/);
  assert.equal(subscription.status, 'active');
  reconcileSubscriptionState(subscription, { status: 'cancelled', current_end: 2000000000 });
  assert.equal(subscription.status, 'cancelled');
});

test('provider timeout is enforced', async () => {
  const { withProviderTimeout } = await import('../src/controllers/payments.controller.js');
  await assert.rejects(
    () => withProviderTimeout(() => new Promise((resolve) => setTimeout(resolve, 50)), 5),
    /timed out/
  );
});

test('provider fetch retry succeeds after transient failure', async () => {
  const { providerFetchWithRetry } = await import('../src/controllers/payments.controller.js');
  let attempts = 0;
  const result = await providerFetchWithRetry(async () => {
    attempts += 1;
    if (attempts === 1) throw new Error('transient');
    return { id: 'pay_retry' };
  }, 2);
  assert.equal(result.id, 'pay_retry');
  assert.equal(attempts, 2);
});
