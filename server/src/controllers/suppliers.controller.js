import { Supplier } from '../models/Supplier.js';
import { AppError } from '../middleware/error.js';

export const getSuppliers = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.user) {
      filter.userId = req.user._id;
    }
    let suppliers = await Supplier.find(filter).sort({ createdAt: -1 });

    // Auto-seed starter enterprise suppliers for newly registered accounts so routing works out of the box
    if (req.user && suppliers.length === 0) {
      const defaultStarterSuppliers = [
        {
          userId: req.user._id,
          supplierName: 'Stuttgart Precision Bearings GmbH',
          contactEmail: 'invoicing@stuttgart-bearings.de',
          country: 'DE',
          settlementCurrency: 'EUR',
          bankName: 'Deutsche Bank AG',
          accountNumberOrIban: 'DE89370400440532013000',
          swiftBicOrRouting: 'DEUTDEDB',
          category: 'Manufacturing',
          preferredRoutingStrategy: 'LOWEST_COST',
          totalDisbursedAmount: 0,
        },
        {
          userId: req.user._id,
          supplierName: 'Bangalore Microcircuits Corp.',
          contactEmail: 'treasury@bangaloretech.in',
          country: 'IN',
          settlementCurrency: 'INR',
          bankName: 'HDFC Bank Ltd.',
          accountNumberOrIban: '50100123456789',
          swiftBicOrRouting: 'HDFCINBB',
          category: 'IT & Software',
          preferredRoutingStrategy: 'FASTEST_DELIVERY',
          totalDisbursedAmount: 0,
        },
        {
          userId: req.user._id,
          supplierName: 'Sterling Transatlantic Freight Ltd.',
          contactEmail: 'd.sterling@britishtrade.co.uk',
          country: 'GB',
          settlementCurrency: 'GBP',
          bankName: 'Barclays Bank UK PLC',
          accountNumberOrIban: 'GB29BARC20000087654321',
          swiftBicOrRouting: 'BARCGB22',
          category: 'Logistics & Freight',
          preferredRoutingStrategy: 'MAX_RELIABILITY',
          totalDisbursedAmount: 0,
        },
        {
          userId: req.user._id,
          supplierName: 'Tokyo Mechatronics K.K.',
          contactEmail: 'accounts@tokyo-mechatronics.jp',
          country: 'JP',
          settlementCurrency: 'JPY',
          bankName: 'Mitsubishi UFJ Financial Group',
          accountNumberOrIban: '0005-1234567',
          swiftBicOrRouting: 'BOTKJPJT',
          category: 'Manufacturing',
          preferredRoutingStrategy: 'LOWEST_COST',
          totalDisbursedAmount: 0,
        },
      ];
      try {
        suppliers = await Supplier.insertMany(defaultStarterSuppliers);
      } catch (seedErr) {
        console.warn('Could not auto-seed starter suppliers:', seedErr.message);
      }
    }

    res.status(200).json({
      status: 'success',
      results: suppliers.length,
      data: suppliers,
    });
  } catch (error) {
    next(error);
  }
};

export const createSupplier = async (req, res, next) => {
  try {
    const {
      supplierName,
      contactEmail,
      country,
      settlementCurrency,
      bankName,
      accountNumberOrIban,
      swiftBicOrRouting,
      category,
      preferredRoutingStrategy,
    } = req.body;

    const supplier = await Supplier.create({
      userId: req.user._id,
      supplierName,
      contactEmail,
      country,
      settlementCurrency: settlementCurrency.toUpperCase(),
      bankName,
      accountNumberOrIban,
      swiftBicOrRouting,
      category,
      preferredRoutingStrategy,
    });

    res.status(201).json({
      status: 'success',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

export const getSupplierById = async (req, res, next) => {
  try {
    const supplier = await Supplier.findOne({ _id: req.params.id, userId: req.user._id });

    if (!supplier) {
      return next(new AppError('Supplier not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return next(new AppError('Supplier not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isActive: false },
      { new: true }
    );

    if (!supplier) {
      return next(new AppError('Supplier not found', 404));
    }

    res.status(204).json({
      status: 'success',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
