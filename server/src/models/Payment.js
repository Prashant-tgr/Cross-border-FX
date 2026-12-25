import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', index: true },
    provider: { type: String, enum: ['mock', 'razorpay'], required: true },
    providerPaymentId: { type: String, unique: true, sparse: true },
    providerSubscriptionId: { type: String, index: true, sparse: true },
    providerTransactionId: { type: String, index: true, sparse: true },
    invoiceNumber: { type: String, index: true },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled', 'refunded', 'refund_pending'], default: 'pending' },
    amountMinor: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    simulated: { type: Boolean, default: false },
    invoiceId: { type: String },
    invoiceUrl: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ userId: 1, createdAt: -1 });

export const Payment = mongoose.model('Payment', paymentSchema);
