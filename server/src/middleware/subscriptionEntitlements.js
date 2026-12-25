import { Subscription } from '../models/Subscription.js';
import {
  entitlementsForSubscription,
  findEffectiveUserSubscription,
  getEntitlementsForPlan,
} from '../config/entitlements.js';
import { AppError } from './error.js';

export const attachSubscriptionEntitlements = async (req, res, next) => {
  try {
    if (!req.user?._id) {
      req.subscription = null;
      req.entitlements = getEntitlementsForPlan('starter');
      return next();
    }

    const subscription = await findEffectiveUserSubscription(Subscription, req.user._id);
    req.subscription = subscription;
    req.entitlements =
      req.user.role === 'admin' ? getEntitlementsForPlan('enterprise') : entitlementsForSubscription(subscription);
    next();
  } catch (error) {
    next(error);
  }
};

export const requirePaidSubscription = async (req, res, next) => {
  try {
    const subscription = await findEffectiveUserSubscription(Subscription, req.user._id);
    const entitlements =
      req.user.role === 'admin' ? getEntitlementsForPlan('enterprise') : entitlementsForSubscription(subscription);
    if (!entitlements.paidAccess) return next(new AppError('An active paid subscription is required.', 403));
    req.subscription = subscription;
    req.entitlements = entitlements;
    next();
  } catch (error) {
    next(error);
  }
};
