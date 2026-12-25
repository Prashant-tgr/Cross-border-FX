import { User } from '../models/User.js';
import { Transfer } from '../models/Transfer.js';
import { RateFeed } from '../models/RateFeed.js';

// Analytics for transfers made through the Remittance Router. Subscription payments are never included.
const EXECUTED = ['IN_CLEARING', 'SETTLED'];
const DAYS = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };

export const getTransferAnalytics = async (req, res, next) => {
  try {
    const { dateRange = 'all', corridor = 'all', status = 'all', enterprise = 'all' } = req.query;
    const [users, all, feeds] = await Promise.all([
      User.find({ role: { $ne: 'admin' } }).lean(),
      Transfer.find().lean(),
      RateFeed.find().lean(),
    ]);
    const corridorOf = (t) => `${t.sourceCurrency}-${t.targetCurrency}`;
    const mids = new Map(feeds.map((f) => [f.corridor, f.midMarketRate]));
    // USD value of one unit of a currency, from the stored rate feeds. Null when no rate exists.
    const usdRate = (c) => (c === 'USD' ? 1 : mids.get(`${c}-USD`) || (mids.get(`USD-${c}`) ? 1 / mids.get(`USD-${c}`) : null));

    const since = DAYS[dateRange] ? Date.now() - DAYS[dateRange] * 86400000 : 0;
    const records = all.filter((t) =>
      t.status !== 'CANCELLED' &&
      (!since || new Date(t.createdAt).getTime() >= since) &&
      (corridor === 'all' || corridorOf(t) === corridor) &&
      (status === 'all' || t.status === status) &&
      (enterprise === 'all' || String(t.userId) === enterprise));

    const unconverted = new Set();
    const executed = records.filter((t) => EXECUTED.includes(t.status)).map((t) => {
      const rate = usdRate(t.sourceCurrency);
      if (!rate) unconverted.add(t.sourceCurrency);
      return {
        t,
        volume: (t.sourceAmount || 0) * (rate || 0),
        revenue: (t.pricingBreakdown?.profitSplitTake || 0) * (rate || 0),
        savings: (t.pricingBreakdown?.savedAmountSourceCurrency || 0) * (rate || 0),
      };
    });
    const sum = (rows, key) => Number(rows.reduce((n, r) => n + r[key], 0).toFixed(2));

    const now = new Date();
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const start = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const rows = executed.filter(({ t }) => {
        const d = new Date(t.createdAt);
        return d.getFullYear() === start.getFullYear() && d.getMonth() === start.getMonth();
      });
      return {
        month: start.toLocaleString('en-US', { month: 'short' }),
        volume: sum(rows, 'volume'),
        revenue: sum(rows, 'revenue'),
        savings: sum(rows, 'savings'),
      };
    });

    const byCorridor = {};
    executed.forEach(({ t, volume }) => { byCorridor[corridorOf(t)] = (byCorridor[corridorOf(t)] || 0) + volume; });
    const ranked = Object.entries(byCorridor).sort((a, b) => b[1] - a[1]);
    const topCorridors = ranked.slice(0, 5).map(([name, volume]) => ({ name, volume: Number(volume.toFixed(2)) }));
    if (ranked.length > 5) topCorridors.push({ name: 'Other', volume: Number(ranked.slice(5).reduce((n, [, v]) => n + v, 0).toFixed(2)) });

    const count = (s) => records.filter((t) => t.status === s).length;
    const overdue = records.filter((t) => t.status === 'IN_CLEARING' && t.deliveryEstimateHours &&
      Date.now() > new Date(t.createdAt).getTime() + t.deliveryEstimateHours * 3600000).length;

    res.json({
      success: true,
      data: {
        kpis: {
          totalEnterprises: users.length,
          activeEnterprises: new Set(executed.map(({ t }) => String(t.userId))).size,
          totalTransactions: records.length,
          successfulTransactions: executed.length,
          volumeUSD: sum(executed, 'volume'),
          revenueUSD: sum(executed, 'revenue'),
          savingsUSD: sum(executed, 'savings'),
          activeCorridors: feeds.filter((f) => f.rails.some((r) => r.isActive !== false)).length,
        },
        statusBreakdown: [['Settled', 'SETTLED'], ['In clearing', 'IN_CLEARING'], ['Initiated', 'INITIATED'], ['Quote locked', 'QUOTE_LOCKED'], ['Failed', 'FAILED']]
          .map(([name, s]) => ({ name, value: count(s) })).filter((r) => r.value),
        monthly,
        topCorridors,
        health: {
          inClearing: count('IN_CLEARING'),
          failed: count('FAILED'),
          slaOverdue: overdue,
          disabledRails: feeds.reduce((n, f) => n + f.rails.filter((r) => r.isActive === false).length, 0),
        },
        options: {
          corridors: Array.from(new Set(all.map(corridorOf))).sort(),
          enterprises: users.map((u) => ({ id: String(u._id), name: u.companyName || u.email })),
        },
        unconvertedCurrencies: Array.from(unconverted),
      },
    });
  } catch (error) {
    next(error);
  }
};
