export const applicationFeatures = ['route_evaluation', 'suppliers', 'transfer_audit'];

export const STARTER_CORRIDORS = ['USD-EUR', 'USD-GBP', 'USD-INR'];
export const STANDARD_STRATEGIES = ['LOWEST_COST', 'FASTEST_DELIVERY', 'MAX_RELIABILITY', 'BALANCED'];

const PLAN_ENTITLEMENTS = {
  starter: {
    plan: 'starter',
    paidAccess: false,
    enterpriseAssigned: false,
    dashboardTier: 'basic',
    maxCorridors: 3,
    allowedCorridors: STARTER_CORRIDORS,
    spreadMonitoringLevel: 'basic',
    allowedStrategies: ['LOWEST_COST'],
    customRoutingRules: false,
    quoteLocking: false,
    quoteLockSeconds: 0,
    analyticsHistoryDays: 7,
    reportingTier: 'basic',
    exportReports: false,
    advancedReporting: false,
    maxTeamMembers: 1,
    apiAccessLevel: 'none',
    webhookIntegrations: false,
    supportTier: 'standard',
    features: [
      ...applicationFeatures,
      'basic_spread_monitoring',
      'basic_routing_insights',
      'history_7d',
      'basic_reporting',
    ],
  },
  growth: {
    plan: 'growth',
    paidAccess: true,
    enterpriseAssigned: false,
    dashboardTier: 'advanced',
    maxCorridors: 10,
    allowedCorridors: null,
    spreadMonitoringLevel: 'extended',
    allowedStrategies: STANDARD_STRATEGIES,
    customRoutingRules: false,
    quoteLocking: true,
    quoteLockSeconds: 120,
    analyticsHistoryDays: 90,
    reportingTier: 'exportable',
    exportReports: true,
    advancedReporting: false,
    maxTeamMembers: 3,
    apiAccessLevel: 'limited',
    webhookIntegrations: false,
    supportTier: 'standard',
    features: [
      ...applicationFeatures,
      'extended_spread_monitoring',
      'all_standard_strategies',
      'quote_locking',
      'history_90d',
      'export_reports',
      'team_3_seats',
      'api_limited',
    ],
  },
  business: {
    plan: 'business',
    paidAccess: true,
    enterpriseAssigned: false,
    dashboardTier: 'full',
    maxCorridors: null,
    allowedCorridors: null,
    spreadMonitoringLevel: 'advanced',
    allowedStrategies: STANDARD_STRATEGIES,
    customRoutingRules: true,
    quoteLocking: true,
    quoteLockSeconds: 120,
    analyticsHistoryDays: 365,
    reportingTier: 'advanced',
    exportReports: true,
    advancedReporting: true,
    maxTeamMembers: 10,
    apiAccessLevel: 'full',
    webhookIntegrations: true,
    supportTier: 'priority',
    features: [
      ...applicationFeatures,
      'advanced_spread_analytics',
      'all_standard_strategies',
      'custom_routing_rules',
      'quote_locking',
      'history_365d',
      'advanced_reporting',
      'export_reports',
      'team_10_seats',
      'api_full',
      'webhook_integrations',
      'priority_support',
    ],
  },
  enterprise: {
    plan: 'enterprise',
    paidAccess: true,
    enterpriseAssigned: true,
    dashboardTier: 'full',
    maxCorridors: null,
    allowedCorridors: null,
    spreadMonitoringLevel: 'advanced',
    allowedStrategies: STANDARD_STRATEGIES,
    customRoutingRules: true,
    quoteLocking: true,
    quoteLockSeconds: 120,
    analyticsHistoryDays: 365,
    reportingTier: 'advanced',
    exportReports: true,
    advancedReporting: true,
    maxTeamMembers: 25,
    apiAccessLevel: 'full',
    webhookIntegrations: true,
    supportTier: 'priority',
    features: [
      ...applicationFeatures,
      'advanced_spread_analytics',
      'all_standard_strategies',
      'custom_routing_rules',
      'quote_locking',
      'history_365d',
      'advanced_reporting',
      'export_reports',
      'team_25_seats',
      'api_full',
      'webhook_integrations',
      'priority_support',
    ],
  },
};

export const cloneEntitlements = (template) => ({
  ...template,
  allowedCorridors: template.allowedCorridors ? [...template.allowedCorridors] : null,
  allowedStrategies: [...template.allowedStrategies],
  features: [...template.features],
});

export const getEntitlementsForPlan = (planId = 'starter') => {
  const template = PLAN_ENTITLEMENTS[planId] || PLAN_ENTITLEMENTS.starter;
  return cloneEntitlements(template);
};

export const subscriptionGrantsPaidAccess = (subscription, now = new Date()) => {
  if (!subscription) return false;
  const end = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
  const withinPeriod = !end || end > now;
  const cancelledWithAccess = subscription.status === 'cancelled' && subscription.cancelAtCycleEnd && withinPeriod;
  const activeStatus = ['active', 'authenticated'].includes(subscription.status) || cancelledWithAccess;
  if (!activeStatus || (end && end <= now)) return false;
  if (subscription.planId === 'enterprise') return subscription.enterpriseAssigned === true;
  return ['growth', 'business'].includes(subscription.planId);
};

export const entitlementsForSubscription = (subscription, now = new Date()) => {
  if (!subscriptionGrantsPaidAccess(subscription, now)) {
    return cloneEntitlements(PLAN_ENTITLEMENTS.starter);
  }
  return cloneEntitlements(PLAN_ENTITLEMENTS[subscription.planId]);
};

export const findEffectiveUserSubscription = async (SubscriptionModel, userId, now = new Date()) => {
  if (!userId) return null;
  const candidates = await SubscriptionModel.find({ userId }).sort({ createdAt: -1 }).limit(15);
  if (!candidates.length) return null;
  const activeSub = candidates.find((sub) => subscriptionGrantsPaidAccess(sub, now));
  return activeSub || candidates[0];
};

export const isCorridorAllowedForEntitlements = (corridorKey, entitlements, orderedCorridors = []) => {
  const normalized = String(corridorKey || '').toUpperCase();
  if (!entitlements || !entitlements.paidAccess) {
    return STARTER_CORRIDORS.includes(normalized);
  }
  if (Array.isArray(entitlements.allowedCorridors)) {
    return entitlements.allowedCorridors.includes(normalized);
  }
  if (orderedCorridors.length > 0 && typeof entitlements.maxCorridors === 'number') {
    if (!orderedCorridors.includes(normalized)) return false;
    const allowedSlice = orderedCorridors.slice(0, entitlements.maxCorridors);
    return allowedSlice.includes(normalized);
  }
  if (orderedCorridors.length > 0) {
    return orderedCorridors.includes(normalized);
  }
  return true;
};
