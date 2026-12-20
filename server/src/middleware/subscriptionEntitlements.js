import { Subscription } from '../models/Subscription.js';
import { entitlementsForSubscription } from '../config/entitlements.js';
import { AppError } from './error.js';

export const requirePaidSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    const entitlements = entitlementsForSubscription(subscription);
    if (!entitlements.paidAccess) return next(new AppError('An active paid subscription is required.', 403));
    req.entitlements = entitlements;
    next();
  } catch (error) {
    next(error);
  }
};
