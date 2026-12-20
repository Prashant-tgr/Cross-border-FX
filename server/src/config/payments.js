const truthy = (value) => String(value || '').toLowerCase() === 'true';

export const paymentConfig = {
  provider: (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase(),
  razorpayMode: (process.env.RAZORPAY_MODE || 'test').toLowerCase(),
  livePaymentsEnabled: truthy(process.env.RAZORPAY_LIVE_PAYMENTS_ENABLED),
  keyId: process.env.RAZORPAY_KEY_ID || '',
  keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  currency: (process.env.RAZORPAY_CURRENCY || 'USD').toUpperCase(),
  growthPlanId: process.env.RAZORPAY_PLAN_GROWTH_MONTHLY || process.env.RAZORPAY_GROWTH_PLAN_ID || '',
  businessPlanId: process.env.RAZORPAY_PLAN_BUSINESS_MONTHLY || process.env.RAZORPAY_BUSINESS_PLAN_ID || '',
};

export const validatePaymentConfig = () => {
  if (!['mock', 'razorpay'].includes(paymentConfig.provider)) {
    throw new Error('PAYMENT_PROVIDER must be mock or razorpay.');
  }
  if (!['test', 'live'].includes(paymentConfig.razorpayMode)) {
    throw new Error('RAZORPAY_MODE must be test or live.');
  }
  if (paymentConfig.provider === 'mock') return;
  if (!paymentConfig.keyId || !paymentConfig.keySecret || !paymentConfig.webhookSecret) {
    throw new Error('Razorpay credentials are required when PAYMENT_PROVIDER=razorpay.');
  }
  if (!paymentConfig.growthPlanId || !paymentConfig.businessPlanId) {
    throw new Error('Growth and Business monthly Razorpay plan IDs are required when PAYMENT_PROVIDER=razorpay.');
  }
  if (paymentConfig.currency !== 'USD') {
    throw new Error('RAZORPAY_CURRENCY must be USD for the configured advertised monthly plans.');
  }
  if (paymentConfig.razorpayMode === 'live') {
    if (!paymentConfig.livePaymentsEnabled) {
      throw new Error('RAZORPAY_LIVE_PAYMENTS_ENABLED must be true for live Razorpay mode.');
    }
    if (!paymentConfig.keyId.startsWith('rzp_live_')) {
      throw new Error('RAZORPAY_MODE=live requires a live Razorpay Key ID.');
    }
  }
  if (paymentConfig.razorpayMode === 'test' && paymentConfig.livePaymentsEnabled) {
    throw new Error('RAZORPAY_LIVE_PAYMENTS_ENABLED must be false in test mode.');
  }
};
