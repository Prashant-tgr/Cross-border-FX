export const PRICING = {
  currency: 'USD',
  interval: 'month',
  plans: {
    starter: { name: 'Starter', amountMinor: 0, standardAmountMinor: 0, interval: 'month' },
    growth: { name: 'Growth', amountMinor: 1900, standardAmountMinor: 2900, interval: 'month' },
    business: { name: 'Business', amountMinor: 4900, standardAmountMinor: 7900, interval: 'month' },
    enterprise: { name: 'Enterprise', amountMinor: null, standardAmountMinor: null, interval: 'month' },
  },
};

export const getPlan = (planId) => PRICING.plans[planId] || null;
