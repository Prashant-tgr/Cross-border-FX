import { calculateRoutingQuotes } from '../services/routingEngine.service.js';
import { DEFAULT_CORRIDORS } from '../services/fxAggregator.service.js';
import {
  getEntitlementsForPlan,
  isCorridorAllowedForEntitlements,
} from '../config/entitlements.js';
import { AppError } from '../middleware/error.js';

export const getRoutingQuote = async (req, res, next) => {
  try {
    const {
      sourceCurrency = 'USD',
      targetCurrency = 'EUR',
      amount,
      strategy = 'LOWEST_COST',
      customRules = null,
    } = req.body;

    if (!amount || Number(amount) <= 0) {
      return next(new AppError('A valid positive transfer amount is required', 400));
    }

    const from = sourceCurrency.toUpperCase();
    const to = targetCurrency.toUpperCase();
    const corridorKey = `${from}-${to}`;
    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    const orderedCorridors = Object.keys(DEFAULT_CORRIDORS);

    if (!isCorridorAllowedForEntitlements(corridorKey, entitlements, orderedCorridors)) {
      return next(
        new AppError(
          `Corridor ${corridorKey} is not included in the ${entitlements.plan} plan. Upgrade to Growth or Business to evaluate this corridor.`,
          403
        )
      );
    }

    if (!entitlements.allowedStrategies.includes(strategy)) {
      return next(
        new AppError(
          `Routing strategy ${strategy} requires the Growth or Business plan. Starter supports LOWEST_COST only.`,
          403
        )
      );
    }

    const hasCustomRules =
      Boolean(customRules) &&
      ((customRules.preferredRailType && customRules.preferredRailType !== 'ALL') ||
        typeof customRules.maxEstimatedHours === 'number' ||
        typeof customRules.minReliabilityScore === 'number');

    if (hasCustomRules && !entitlements.customRoutingRules) {
      return next(
        new AppError(
          'Custom routing rules are available exclusively on the Business plan.',
          403
        )
      );
    }

    const userPlan = req.user?.pricingPlan || 'basis_point_split';
    const basisPointSplitRate = req.user?.basisPointSplitRate || 20;

    const quote = await calculateRoutingQuotes({
      sourceCurrency: from,
      targetCurrency: to,
      amount: Number(amount),
      strategy,
      userPlan,
      basisPointSplitRate,
      customRules: hasCustomRules ? customRules : null,
      quoteLocking: entitlements.quoteLocking,
      quoteLockSeconds: entitlements.quoteLockSeconds,
    });

    res.status(200).json({
      status: 'success',
      data: {
        ...quote,
        entitlements,
      },
    });
  } catch (error) {
    next(error);
  }
};
