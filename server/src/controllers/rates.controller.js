import { getOrSeedCorridorRates, DEFAULT_CORRIDORS } from '../services/fxAggregator.service.js';
import {
  getEntitlementsForPlan,
  isCorridorAllowedForEntitlements,
} from '../config/entitlements.js';
import { AppError } from '../middleware/error.js';

export const getCorridorRates = async (req, res, next) => {
  try {
    const { from = 'USD', to = 'EUR' } = req.query;
    const normalizedFrom = String(from).toUpperCase();
    const normalizedTo = String(to).toUpperCase();
    const corridorKey = `${normalizedFrom}-${normalizedTo}`;
    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    const orderedCorridors = Object.keys(DEFAULT_CORRIDORS);

    if (!isCorridorAllowedForEntitlements(corridorKey, entitlements, orderedCorridors)) {
      return next(
        new AppError(
          `Corridor ${corridorKey} requires Growth or Business. Starter includes ${entitlements.allowedCorridors.join(', ')}.`,
          403
        )
      );
    }

    const rates = await getOrSeedCorridorRates(normalizedFrom, normalizedTo);

    res.status(200).json({
      status: 'success',
      data: rates,
      meta: { entitlements },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCorridorsSummary = async (req, res, next) => {
  try {
    const allCorridorKeys = Object.keys(DEFAULT_CORRIDORS);
    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    const allowedCorridorKeys = allCorridorKeys.filter((key) =>
      isCorridorAllowedForEntitlements(key, entitlements, allCorridorKeys)
    );
    const lockedCorridors = allCorridorKeys
      .filter((key) => !allowedCorridorKeys.includes(key))
      .map((corridor) => ({
        corridor,
        requiredPlan: 'growth',
      }));

    const summaryPromises = allowedCorridorKeys.map(async (key) => {
      const [from, to] = key.split('-');
      const corridorData = await getOrSeedCorridorRates(from, to);

      if (entitlements.spreadMonitoringLevel === 'advanced' && Array.isArray(corridorData?.rails)) {
        const spreads = corridorData.rails.map((rail) => Number(rail.spreadBps || 0));
        const minSpreadBps = spreads.length ? Math.min(...spreads) : 0;
        const maxSpreadBps = spreads.length ? Math.max(...spreads) : 0;
        const bestRail = [...corridorData.rails].sort((a, b) => Number(a.spreadBps) - Number(b.spreadBps))[0];
        return {
          ...corridorData.toObject?.() || corridorData,
          spreadAnalytics: {
            minSpreadBps,
            maxSpreadBps,
            spreadRangeBps: maxSpreadBps - minSpreadBps,
            bestRailName: bestRail?.name || null,
          },
        };
      }

      return corridorData;
    });

    const results = await Promise.all(summaryPromises);

    res.status(200).json({
      status: 'success',
      count: results.length,
      data: results,
      meta: {
        entitlements,
        totalSupportedCorridors: allCorridorKeys.length,
        lockedCorridors,
      },
    });
  } catch (error) {
    next(error);
  }
};
