import { usdConverter } from '../services/usd.service.js';
import { User } from '../models/User.js';
import { Transfer } from '../models/Transfer.js';
import { RateFeed } from '../models/RateFeed.js';
import { Subscription } from '../models/Subscription.js';
import { Payment } from '../models/Payment.js';
import { PaymentSupportTicket } from '../models/PaymentSupportTicket.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { PaymentAudit } from '../models/PaymentAudit.js';
import { AppError } from '../middleware/error.js';
import { generateRailQuotes } from '../services/fxAggregator.service.js';

export const getAdminOverview = async (req, res, next) => {
  try {
    const [users, allTransfers, corridors] = await Promise.all([
      User.find({}),
      Transfer.find({}),
      RateFeed.find({}),
    ]);

    // Executed transfers count as soon as they are dispatched; quotes and failures do not.
    const transfers = allTransfers.filter((t) => ['IN_CLEARING', 'SETTLED'].includes(t.status));
    const pendingTransfers = allTransfers.filter((t) => t.status === 'IN_CLEARING').length;

    const toUsd = usdConverter(corridors);
    const totalUsers = users.length;
    const retainerClientsCount = users.filter((u) => u.pricingPlan === 'fixed_retainer').length;
    const bpsClientsCount = users.filter((u) => u.pricingPlan === 'basis_point_split').length;

    let totalVolumeUSD = 0;
    let totalClientSavingsUSD = 0;
    let totalProfitSplitRevenueUSD = 0;

    transfers.forEach((t) => {
      totalVolumeUSD += toUsd(t.sourceAmount, t.sourceCurrency);
      totalClientSavingsUSD += toUsd(t.pricingBreakdown?.savedAmountSourceCurrency, t.sourceCurrency);
      totalProfitSplitRevenueUSD += toUsd(t.pricingBreakdown?.profitSplitTake, t.sourceCurrency);
    });

    // Rail revenue is the profit split only. Plan payments are reported separately from the payment gateway.
    const retainerRevenueMonthly = retainerClientsCount * 2000;
    const totalPlatformRevenue = Number(totalProfitSplitRevenueUSD.toFixed(2));

    res.status(200).json({
      status: 'success',
      data: {
        totalUsers,
        retainerClientsCount,
        bpsClientsCount,
        totalTransfers: transfers.length,
        pendingTransfers,
        totalVolumeUSD: Number(totalVolumeUSD.toFixed(2)),
        totalClientSavingsUSD: Number(totalClientSavingsUSD.toFixed(2)),
        totalPlatformRevenueUSD: totalPlatformRevenue,
        monthlyRetainerRunRate: retainerRevenueMonthly,
        totalProfitSplitEarned: Number(totalProfitSplitRevenueUSD.toFixed(2)),
        activeCorridorsCount: corridors.length,
        systemHealth: {
          status: 'OPERATIONAL',
          uptimeSeconds: Math.floor(process.uptime()),
          nodeVersion: process.version,
          memoryRssMb: Number((process.memoryUsage().rss / 1024 / 1024).toFixed(2)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      results: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

export const getClients = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const search = String(req.query.search || '').trim();
    const plan = String(req.query.plan || '').trim();
    const role = String(req.query.role || '').trim();

    const filter = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { companyName: regex }];
    }
    if (role) filter.role = role;
    if (plan) filter.selectedPlan = plan;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'success',
      data: users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminDashboard = async (req, res, next) => {
  try {
    const [users, allTransfers, corridors, subscriptions, payments] = await Promise.all([
      User.countDocuments(),
      Transfer.find({}),
      RateFeed.find({}),
      Subscription.find({}),
      Payment.find({}),
    ]);

    const transfers = allTransfers.filter((transfer) => ['IN_CLEARING', 'SETTLED'].includes(transfer.status));
    const routingVolume = transfers.reduce((sum, transfer) => sum + Number(transfer.sourceAmount || 0), 0);
    const customerSavings = transfers.reduce(
      (sum, transfer) => sum + Number(transfer.pricingBreakdown?.savedAmountSourceCurrency || 0),
      0
    );
    const routingRevenue = transfers.reduce(
      (sum, transfer) => sum + Number(transfer.pricingBreakdown?.profitSplitTake || 0),
      0
    );
    const paidPayments = payments.filter((payment) => ['paid', 'captured'].includes(payment.status));
    const subscriptionRevenue = paidPayments.reduce((sum, payment) => sum + Number(payment.amountMinor || 0) / 100, 0);
    const activeSubscriptions = subscriptions.filter((subscription) =>
      ['active', 'authenticated'].includes(subscription.status)
    ).length;
    const monthlyRoutingVolume = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      const month = date.getMonth();
      const year = date.getFullYear();
      const value = transfers
        .filter((transfer) => {
          const settled = transfer.createdAt;
          return settled && settled.getMonth() === month && settled.getFullYear() === year;
        })
        .reduce((sum, transfer) => sum + Number(transfer.sourceAmount || 0), 0);
      return { label: date.toLocaleString('en-US', { month: 'short' }), value };
    });
    const monthlySubscriptionRevenue = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      const month = date.getMonth();
      const year = date.getFullYear();
      const value = paidPayments
        .filter((payment) => payment.createdAt && payment.createdAt.getMonth() === month && payment.createdAt.getFullYear() === year)
        .reduce((sum, payment) => sum + Number(payment.amountMinor || 0) / 100, 0);
      return { label: date.toLocaleString('en-US', { month: 'short' }), value };
    });

    res.status(200).json({
      status: 'success',
      data: {
        users,
        activeSubscriptions,
        routingTransactions: transfers.length,
        routingVolume,
        customerSavings,
        routingRevenue,
        subscriptionRevenue,
        activeCorridors: corridors.length,
        successfulRoutingTransactions: transfers.filter((transfer) => transfer.status === 'SETTLED').length,
        monthlyRoutingVolume,
        monthlySubscriptionRevenue,
        paymentStatusCounts: payments.reduce((counts, payment) => {
          counts[payment.status || 'unknown'] = (counts[payment.status || 'unknown'] || 0) + 1;
          return counts;
        }, {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getSubscriptionOverview = async (req, res, next) => {
  try {
    const dateRange = String(req.query.dateRange || 'all');
    const statusFilter = String(req.query.status || 'all').toLowerCase();
    const enterpriseFilter = String(req.query.enterprise || 'all');
    const corridorFilter = String(req.query.corridor || 'all');
    const rangeDays = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 }[dateRange];
    const rangeStart = rangeDays ? new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000) : null;
    const [users, subscriptions, payments, corridors] = await Promise.all([
      User.find({}).select('_id companyName isActive createdAt'),
      Subscription.find(rangeStart ? { createdAt: { $gte: rangeStart } } : {}).sort({ createdAt: 1 }),
      Payment.find(rangeStart ? { createdAt: { $gte: rangeStart } } : {}).sort({ createdAt: 1 }),
      RateFeed.countDocuments(),
    ]);
    let filteredSubscriptions = subscriptions;
    let filteredPayments = payments;

    if (['growth', 'business', 'enterprise'].includes(enterpriseFilter)) {
      filteredSubscriptions = subscriptions.filter((subscription) => subscription.planId === enterpriseFilter);
      const planUserIds = new Set(filteredSubscriptions.map((subscription) => String(subscription.userId)));
      filteredPayments = payments.filter((payment) => planUserIds.has(String(payment.userId)));
    } else if (enterpriseFilter !== 'all') {
      const companyUserIds = new Set(
        users
          .filter((user) => String(user.companyName || '').trim() === enterpriseFilter)
          .map((user) => String(user._id))
      );
      filteredSubscriptions = subscriptions.filter((subscription) => companyUserIds.has(String(subscription.userId)));
      filteredPayments = payments.filter((payment) => companyUserIds.has(String(payment.userId)));
    }
    if (statusFilter !== 'all') {
      filteredPayments = filteredPayments.filter((payment) =>
        statusFilter === 'successful'
          ? ['paid', 'captured'].includes(payment.status)
          : statusFilter === 'refunded'
            ? ['refunded', 'refund_pending'].includes(payment.status)
            : payment.status === statusFilter
      );
    }
    const filteredCorridors = corridorFilter === 'all' ? corridors : (corridors > 0 ? 1 : 0);

    const paidSubscriptions = filteredSubscriptions.filter((subscription) =>
      ['growth', 'business', 'enterprise'].includes(subscription.planId)
    );
    const activePaidSubscriptions = paidSubscriptions.filter((subscription) =>
      ['active', 'authenticated'].includes(subscription.status)
    );
    const paidPaymentStatuses = ['paid', 'captured'];
    const successfulPayments = filteredPayments.filter((payment) => paidPaymentStatuses.includes(payment.status));
    const failedPayments = filteredPayments.filter((payment) => payment.status === 'failed');
    const refundedPayments = filteredPayments.filter((payment) => ['refunded', 'refund_pending'].includes(payment.status));
    const grossRevenue = successfulPayments.reduce((sum, payment) => sum + Number(payment.amountMinor || 0) / 100, 0);
    const refundedAmount = filteredPayments
      .filter((payment) => payment.status === 'refunded')
      .reduce((sum, payment) => sum + Number(payment.amountMinor || 0) / 100, 0);
    const mrr = activePaidSubscriptions.reduce((sum, subscription) => sum + Number(subscription.amountMinor || 0) / 100, 0);

    const companies = new Set(
      users.map((user) => String(user.companyName || '').trim()).filter(Boolean)
    );
    const activeCompanies = new Set(
      users.filter((user) => user.isActive).map((user) => String(user.companyName || '').trim()).filter(Boolean)
    );
    const subscribers = new Set(paidSubscriptions.map((subscription) => String(subscription.userId))).size;
    const activeSubscriberSet = new Set(activePaidSubscriptions.map((subscription) => String(subscription.userId)));

    const monthly = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      const month = date.getMonth();
      const year = date.getFullYear();
      const revenue = successfulPayments
        .filter((payment) => payment.createdAt?.getMonth() === month && payment.createdAt?.getFullYear() === year)
        .reduce((sum, payment) => sum + Number(payment.amountMinor || 0) / 100, 0);
      const subscribersAdded = paidSubscriptions.filter((subscription) =>
        subscription.createdAt?.getMonth() === month &&
        subscription.createdAt?.getFullYear() === year
      ).length;
      return {
        month: date.toLocaleString('en-US', { month: 'short' }),
        revenue,
        subscribers: subscribersAdded,
      };
    });

    const planDistribution = ['growth', 'business', 'enterprise'].map((plan) => ({
      plan,
      value: activePaidSubscriptions.filter((subscription) => subscription.planId === plan).length,
    }));
    const paymentStatus = [
      { name: 'Successful', value: successfulPayments.length },
      { name: 'Pending',       value: filteredPayments.filter((payment) => payment.status === 'pending').length },
      { name: 'Failed', value: failedPayments.length },
      { name: 'Refunded', value: refundedPayments.length },
    ];

    res.status(200).json({
      status: 'success',
      data: {
        totalRegisteredEnterprises: companies.size,
        activeEnterprises: activeCompanies.size,
        totalSubscribers: subscribers,
        activePaidSubscriptions: activeSubscriberSet.size,
        grossRevenue,
        refundedAmount,
        netRevenue: grossRevenue - refundedAmount,
        successfulPayments: successfulPayments.length,
        failedPayments: failedPayments.length,
        mrr,
        activeCorridors: filteredCorridors,
        appliedFilters: { dateRange, corridor: corridorFilter, status: statusFilter, enterprise: enterpriseFilter },
        paymentStatus,
        monthly,
        planDistribution,
        renewals: subscriptions.filter((subscription) => subscription.providerEventTimestamp).length,
        cancellations: subscriptions.filter((subscription) => subscription.status === 'cancelled').length,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getRouterTransactions = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const search = String(req.query.search || '').trim();
    const filter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }, { companyName: regex }],
      }).select('_id');
      filter.$or = [
        { referenceNumber: regex },
        { invoiceNumber: regex },
        { userId: { $in: matchingUsers.map((user) => user._id) } },
      ];
    }
    const [items, total] = await Promise.all([
      Transfer.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('userId', 'name email companyName'),
      Transfer.countDocuments(filter),
    ]);
    res.status(200).json({
      status: 'success',
      data: items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getSubscriptionTransactions = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const search = String(req.query.search || '').trim();
    let subscriptionFilter = {};
    let paymentFilter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }, { companyName: regex }],
      }).select('_id');
      const userIds = matchingUsers.map((user) => user._id);
      subscriptionFilter = {
        $or: [
          { providerSubscriptionId: regex },
          { planId: regex },
          ...(userIds.length ? [{ userId: { $in: userIds } }] : []),
        ],
      };
      paymentFilter = {
        $or: [
          { providerPaymentId: regex },
          { providerSubscriptionId: regex },
          { providerTransactionId: regex },
          { invoiceId: regex },
          ...(userIds.length ? [{ userId: { $in: userIds } }] : []),
        ],
      };
    }
    const [subscriptions, subscriptionTotal, payments, paymentTotal] = await Promise.all([
      Subscription.find(subscriptionFilter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('userId', 'name email companyName'),
      Subscription.countDocuments(subscriptionFilter),
      Payment.find(paymentFilter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('userId', 'name email companyName'),
      Payment.countDocuments(paymentFilter),
    ]);
    res.status(200).json({
      status: 'success',
      subscriptions,
      payments,
      pagination: {
        page,
        limit,
        subscriptionTotal,
        paymentTotal,
        subscriptionPages: Math.ceil(subscriptionTotal / limit),
        paymentPages: Math.ceil(paymentTotal / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getEnterprises = async (req, res, next) => {
  try {
    const [users, subscriptions] = await Promise.all([
      User.find({ $or: [{ selectedPlan: 'enterprise' }, { role: 'admin' }] }).sort({ companyName: 1, name: 1 }),
      Subscription.find({ planId: 'enterprise' }).populate('userId', 'name email companyName').sort({ createdAt: -1 }),
    ]);
    res.status(200).json({
      status: 'success',
      data: users,
      subscriptions,
    });
  } catch (error) {
    next(error);
  }
};

export const setEnterpriseAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const assigned = Boolean(req.body.assigned);
    const user = await User.findById(id);
    if (!user) return next(new AppError('User not found', 404));

    user.selectedPlan = assigned ? 'enterprise' : 'starter';
    await user.save();
    await Subscription.updateMany(
      { userId: user._id, planId: 'enterprise' },
      { $set: { enterpriseAssigned: assigned } }
    );

    res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    next(error);
  }
};

export const getAdminIssues = async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const search = String(req.query.search || '').trim();
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = escaped ? new RegExp(escaped, 'i') : null;
    const matchingUsers = regex
      ? await User.find({ $or: [{ name: regex }, { email: regex }, { companyName: regex }] }).select('_id')
      : [];
    const userFilter = matchingUsers.length ? { userId: { $in: matchingUsers.map((user) => user._id) } } : null;
    const transferFilter = regex ? { $or: [{ referenceNumber: regex }, { invoiceNumber: regex }, ...(userFilter ? [userFilter] : [])] } : {};
    const paymentFilter = regex ? { $or: [{ providerPaymentId: regex }, { providerSubscriptionId: regex }, { providerTransactionId: regex }, { invoiceId: regex }, ...(userFilter ? [userFilter] : [])] } : {};
    const webhookFilter = regex ? { $or: [{ eventId: regex }, { eventType: regex }] } : {};
    const ticketFilter = regex ? { $or: [{ reference: regex }, { subject: regex }, ...(userFilter ? [userFilter] : [])] } : {};
    const [failedTransfers, failedPayments, failedWebhooks, supportTickets] = await Promise.all([
      Transfer.find({ status: 'FAILED', ...transferFilter }).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name email companyName'),
      Payment.find({ status: { $in: ['failed', 'refund_pending'] }, ...paymentFilter }).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name email companyName'),
      WebhookEvent.find({ status: 'failed', ...webhookFilter }).sort({ createdAt: -1 }).limit(limit),
      PaymentSupportTicket.find({ status: { $ne: 'resolved' }, ...ticketFilter }).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name email companyName'),
    ]);
    res.status(200).json({
      status: 'success',
      data: {
        failedTransfers,
        failedPayments,
        failedWebhooks,
        supportTickets,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminAudit = async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
    const audits = await PaymentAudit.find({}).sort({ createdAt: -1 }).limit(limit).populate('actorId', 'name email');
    res.status(200).json({ status: 'success', data: audits });
  } catch (error) {
    next(error);
  }
};

export const updateUserPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, pricingPlan, basisPointSplitRate, isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    if (role !== undefined) user.role = role;
    if (pricingPlan !== undefined) user.pricingPlan = pricingPlan;
    if (basisPointSplitRate !== undefined) user.basisPointSplitRate = Number(basisPointSplitRate);
    if (isActive !== undefined) user.isActive = Boolean(isActive);

    await user.save();

    res.status(200).json({
      status: 'success',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCorridorsAdmin = async (req, res, next) => {
  try {
    const corridors = await RateFeed.find({}).sort({ corridor: 1 });
    res.status(200).json({
      status: 'success',
      results: corridors.length,
      data: corridors,
    });
  } catch (error) {
    next(error);
  }
};

export const updateRailConfig = async (req, res, next) => {
  try {
    const { corridor, railId, spreadBps, fixedFee, percentageFee, estimatedHours, isActive } = req.body;

    const feed = await RateFeed.findOne({ corridor });
    if (!feed) {
      return next(new AppError(`Corridor ${corridor} not found`, 404));
    }

    const railIndex = feed.rails.findIndex((r) => r.railId === railId);
    if (railIndex === -1) {
      return next(new AppError(`Rail ${railId} not found in corridor ${corridor}`, 404));
    }

    if (spreadBps !== undefined) {
      feed.rails[railIndex].spreadBps = Number(spreadBps);
      // Recalculate exchange rate based on new spread
      feed.rails[railIndex].exchangeRate = Number((feed.midMarketRate * (1 - Number(spreadBps) / 10000)).toFixed(5));
    }
    if (fixedFee !== undefined) feed.rails[railIndex].fixedFee = Number(fixedFee);
    if (percentageFee !== undefined) feed.rails[railIndex].percentageFee = Number(percentageFee);
    if (estimatedHours !== undefined) feed.rails[railIndex].estimatedHours = Number(estimatedHours);
    if (isActive !== undefined) feed.rails[railIndex].isActive = Boolean(isActive);

    feed.lastUpdated = new Date();
    await feed.save();

    res.status(200).json({
      status: 'success',
      data: feed,
    });
  } catch (error) {
    next(error);
  }
};

export const createCorridorAdmin = async (req, res, next) => {
  try {
    const { sourceCurrency, targetCurrency, midMarketRate } = req.body;
    const corridorKey = `${sourceCurrency.toUpperCase()}-${targetCurrency.toUpperCase()}`;

    let existing = await RateFeed.findOne({ corridor: corridorKey });
    if (existing) {
      return next(new AppError(`Corridor ${corridorKey} already exists`, 400));
    }

    const rails = generateRailQuotes(sourceCurrency, targetCurrency, Number(midMarketRate));

    const newFeed = await RateFeed.create({
      corridor: corridorKey,
      sourceCurrency: sourceCurrency.toUpperCase(),
      targetCurrency: targetCurrency.toUpperCase(),
      midMarketRate: Number(midMarketRate),
      rails,
      lastUpdated: new Date(),
    });

    res.status(201).json({
      status: 'success',
      data: newFeed,
    });
  } catch (error) {
    next(error);
  }
};

export const getSupportTickets = async (req, res, next) => {
  try {
    const tickets = await PaymentSupportTicket.find().sort({ createdAt: -1 }).limit(200).populate('userId', 'email companyName');
    res.json({ status: 'success', data: tickets });
  } catch (error) {
    next(error);
  }
};

export const updateSupportTicket = async (req, res, next) => {
  try {
    const { status, adminReply } = req.body;
    if (!['open', 'investigating', 'resolved'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    const ticket = await PaymentSupportTicket.findByIdAndUpdate(req.params.id, { status, adminReply: String(adminReply || '').slice(0, 2000) }, { new: true });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });
    await PaymentAudit.create({ actorId: req.user._id, action: `support_ticket_${status}`, targetType: 'support_ticket', targetId: ticket._id.toString() });
    res.json({ status: 'success', data: ticket });
  } catch (error) {
    next(error);
  }
};
