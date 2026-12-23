import { RateFeed } from '../models/RateFeed.js';
import mongoose from 'mongoose';
import { Transfer } from '../models/Transfer.js';
import { Supplier } from '../models/Supplier.js';
import { DEFAULT_CORRIDORS } from '../services/fxAggregator.service.js';
import {
  getEntitlementsForPlan,
  isCorridorAllowedForEntitlements,
} from '../config/entitlements.js';
import { AppError } from '../middleware/error.js';

const historyCutoffDate = (days) => new Date(Date.now() - Math.max(1, Number(days || 7)) * 24 * 60 * 60 * 1000);

const sanitizeCsvCell = (value) => {
  const str = String(value ?? '');
  const formulaNeutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaNeutralized.replace(/"/g, '""')}"`;
};

export const executeTransfer = async (req, res, next) => {
  try {
    const {
      supplierId,
      invoiceNumber,
      sourceCurrency,
      sourceAmount,
      targetCurrency,
      netLandingAmount,
      routingDecision,
      pricingBreakdown,
      deliveryEstimateHours,
    } = req.body;

    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    const from = sourceCurrency.toUpperCase();
    const to = targetCurrency.toUpperCase();
    const corridorKey = `${from}-${to}`;
    if (!isCorridorAllowedForEntitlements(corridorKey, entitlements, Object.keys(DEFAULT_CORRIDORS))) {
      return next(
        new AppError(
          `Corridor ${corridorKey} is not enabled on the ${entitlements.plan} plan. Upgrade to Growth or Business to execute transfers on this corridor.`,
          403
        )
      );
    }

    const requestedStrategy = routingDecision?.strategy || 'LOWEST_COST';
    if (requestedStrategy !== 'MANUAL' && !entitlements.allowedStrategies.includes(requestedStrategy)) {
      return next(
        new AppError(
          `Routing strategy ${requestedStrategy} requires Growth or Business.`,
          403
        )
      );
    }

    if (!supplierId || !mongoose.Types.ObjectId.isValid(supplierId)) {
      return next(new AppError('Please select a valid commercial supplier before dispatching a transfer.', 400));
    }

    const supplier = await Supplier.findOne({ _id: supplierId, userId: req.user._id });
    if (!supplier) {
      return next(new AppError('Target supplier does not exist or does not belong to your account', 400));
    }

    const feed = await RateFeed.findOne({ corridor: corridorKey });
    const selectedRail = feed?.rails.find((rail) => rail.railId === routingDecision?.selectedRailId);
    if (selectedRail && selectedRail.isActive === false) {
      return next(new AppError(`${selectedRail.name} is temporarily disabled by the administrator. It will open again soon. Please choose another rail.`, 409));
    }

    const referenceNumber = `TRX-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const transfer = await Transfer.create({
      userId: req.user._id,
      supplierId,
      referenceNumber,
      invoiceNumber,
      sourceCurrency: sourceCurrency.toUpperCase(),
      sourceAmount: Number(sourceAmount),
      targetCurrency: targetCurrency.toUpperCase(),
      netLandingAmount: Number(netLandingAmount),
      routingDecision,
      pricingBreakdown,
      deliveryEstimateHours: deliveryEstimateHours || 24,
      status: 'IN_CLEARING',
    });

    // Update supplier total volume
    supplier.totalDisbursedAmount += Number(netLandingAmount);
    await supplier.save();

    res.status(201).json({
      status: 'success',
      data: transfer,
    });
  } catch (error) {
    next(error);
  }
};

export const getTransfers = async (req, res, next) => {
  try {
    const { status, limit = 50, page = 1 } = req.query;
    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    const cutoff = historyCutoffDate(entitlements.analyticsHistoryDays);
    const filter = { userId: req.user._id, createdAt: { $gte: cutoff } };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [transfers, total] = await Promise.all([
      Transfer.find(filter)
        .populate('supplierId', 'supplierName country settlementCurrency bankName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Transfer.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'success',
      total,
      results: transfers.length,
      historyWindowDays: entitlements.analyticsHistoryDays,
      entitlements,
      data: transfers,
    });
  } catch (error) {
    next(error);
  }
};

export const getTransferById = async (req, res, next) => {
  try {
    const transfer = await Transfer.findOne({ _id: req.params.id, userId: req.user._id }).populate(
      'supplierId',
      'supplierName country settlementCurrency bankName accountNumberOrIban swiftBicOrRouting'
    );

    if (!transfer) {
      return next(new AppError('Transfer not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: transfer,
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalyticsSummary = async (req, res, next) => {
  try {
    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    const cutoff = historyCutoffDate(entitlements.analyticsHistoryDays);
    const filter = req.user ? { userId: req.user._id, createdAt: { $gte: cutoff } } : { createdAt: { $gte: cutoff } };
    const transfers = await Transfer.find(filter);

    const totalTransfers = transfers.length;
    let totalVolumeUSD = 0;
    let totalDirectFeesPaid = 0;
    let totalBenchmarkCost = 0;
    let totalClientSavings = 0;
    let totalPlatformProfitSplit = 0;
    let totalSpreadBps = 0;
    let totalDeliveryHours = 0;
    const corridorBreakdown = {};

    const railBreakdown = {
      SWIFT: 0,
      LOCAL_RAILS: 0,
      FINTECH_PARTNER: 0,
    };

    transfers.forEach((t) => {
      totalVolumeUSD += t.sourceAmount || 0;
      totalDirectFeesPaid += t.pricingBreakdown?.totalFeeSourceCurrency || 0;
      totalBenchmarkCost += t.pricingBreakdown?.benchmarkBankCost || 0;
      totalClientSavings += t.pricingBreakdown?.savedAmountSourceCurrency || 0;
      totalPlatformProfitSplit += t.pricingBreakdown?.profitSplitTake || 0;
      totalSpreadBps += t.pricingBreakdown?.spreadBps || 0;
      totalDeliveryHours += t.deliveryEstimateHours || 0;

      const corridor = `${t.sourceCurrency}-${t.targetCurrency}`;
      if (!corridorBreakdown[corridor]) {
        corridorBreakdown[corridor] = { count: 0, volumeUSD: 0, savingsUSD: 0 };
      }
      corridorBreakdown[corridor].count += 1;
      corridorBreakdown[corridor].volumeUSD = Number((corridorBreakdown[corridor].volumeUSD + (t.sourceAmount || 0)).toFixed(2));
      corridorBreakdown[corridor].savingsUSD = Number(
        (corridorBreakdown[corridor].savingsUSD + (t.pricingBreakdown?.savedAmountSourceCurrency || 0)).toFixed(2)
      );

      const railType = t.routingDecision?.selectedRailType;
      if (railBreakdown[railType] !== undefined) {
        railBreakdown[railType] += 1;
      }
    });

    const advancedMetrics = entitlements.advancedReporting
      ? {
          averageSpreadBps: totalTransfers > 0 ? Number((totalSpreadBps / totalTransfers).toFixed(1)) : 0,
          averageDeliveryHours: totalTransfers > 0 ? Number((totalDeliveryHours / totalTransfers).toFixed(1)) : 0,
          corridorBreakdown,
        }
      : null;

    res.status(200).json({
      status: 'success',
      data: {
        totalTransfers,
        totalVolumeUSD: Number(totalVolumeUSD.toFixed(2)),
        totalDirectFeesPaid: Number(totalDirectFeesPaid.toFixed(2)),
        totalBenchmarkCost: Number(totalBenchmarkCost.toFixed(2)),
        totalClientSavings: Number(totalClientSavings.toFixed(2)),
        averageSavingsPercentage:
          totalBenchmarkCost > 0 ? Number(((totalClientSavings / totalBenchmarkCost) * 100).toFixed(1)) : 0,
        monetization: {
          currentPlan: req.user?.pricingPlan || 'basis_point_split',
          retainerMonthly: 2000,
          totalProfitSplitEarned: Number(totalPlatformProfitSplit.toFixed(2)),
        },
        railBreakdown,
        historyWindowDays: entitlements.analyticsHistoryDays,
        reportingTier: entitlements.reportingTier,
        exportReports: entitlements.exportReports,
        advancedReporting: entitlements.advancedReporting,
        advancedMetrics,
        entitlements,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const exportTransfersCsv = async (req, res, next) => {
  try {
    const entitlements = req.entitlements || getEntitlementsForPlan('starter');
    if (!entitlements.exportReports) {
      return next(
        new AppError('Exportable CSV reports are available on Growth and Business plans.', 403)
      );
    }

    const cutoff = historyCutoffDate(entitlements.analyticsHistoryDays);
    const transfers = await Transfer.find({ userId: req.user._id, createdAt: { $gte: cutoff } })
      .populate('supplierId', 'supplierName country settlementCurrency')
      .sort({ createdAt: -1 })
      .limit(1000);

    const headers = [
      'Reference',
      'CreatedAt',
      'Supplier',
      'InvoiceNumber',
      'SourceCurrency',
      'SourceAmount',
      'TargetCurrency',
      'NetLandingAmount',
      'SelectedRail',
      'RailType',
      'Strategy',
      'SavedUSD',
      'ProfitSplitUSD',
      ...(entitlements.advancedReporting
        ? ['SpreadBps', 'EffectiveRate', 'MidMarketRate', 'BenchmarkCostUSD', 'EstimatedHours']
        : []),
    ];

    const rows = transfers.map((t) => {
      const baseCols = [
        t.referenceNumber,
        t.createdAt ? new Date(t.createdAt).toISOString() : '',
        t.supplierId?.supplierName || 'Commercial Supplier',
        t.invoiceNumber || '',
        t.sourceCurrency,
        t.sourceAmount,
        t.targetCurrency,
        t.netLandingAmount,
        t.routingDecision?.selectedRailName || '',
        t.routingDecision?.selectedRailType || '',
        t.routingDecision?.strategy || '',
        t.pricingBreakdown?.savedAmountSourceCurrency ?? 0,
        t.pricingBreakdown?.profitSplitTake ?? 0,
      ];
      const advancedCols = entitlements.advancedReporting
        ? [
            t.pricingBreakdown?.spreadBps ?? 0,
            t.pricingBreakdown?.effectiveRate ?? 0,
            t.pricingBreakdown?.midMarketRate ?? 0,
            t.pricingBreakdown?.benchmarkBankCost ?? 0,
            t.deliveryEstimateHours ?? 0,
          ]
        : [];
      return [...baseCols, ...advancedCols].map(sanitizeCsvCell).join(',');
    });

    const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cross-border-fx-${entitlements.plan}-${entitlements.analyticsHistoryDays}d.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
