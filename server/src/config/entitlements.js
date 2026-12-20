export const applicationFeatures = ['route_evaluation', 'suppliers', 'transfer_audit'];

export const entitlementsForSubscription = (subscription, now = new Date()) => {
  const starter = { plan: 'starter', paidAccess: false, enterpriseAssigned: false, features: applicationFeatures };
  if (!subscription) return starter;

  const end = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
  const withinPeriod = !end || end > now;
  const cancelledWithAccess = subscription.status === 'cancelled' && subscription.cancelAtCycleEnd && withinPeriod;
  const activeStatus = ['active', 'authenticated'].includes(subscription.status) || cancelledWithAccess;
  if (!activeStatus || (end && end <= now)) return starter;

  if (subscription.planId === 'enterprise') {
    if (subscription.enterpriseAssigned !== true) return starter;
    return { plan: 'enterprise', paidAccess: true, enterpriseAssigned: true, features: applicationFeatures };
  }
  if (['growth', 'business'].includes(subscription.planId)) {
    return { plan: subscription.planId, paidAccess: true, enterpriseAssigned: false, features: applicationFeatures };
  }
  return starter;
};
