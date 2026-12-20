import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: String, enum: ['starter', 'growth', 'business', 'enterprise'], required: true },
    provider: { type: String, enum: ['mock', 'razorpay'], required: true },
    providerSubscriptionId: { type: String },
    status: {
      type: String,
      enum: ['pending', 'authenticated', 'active', 'past_due', 'failed', 'cancelled', 'expired', 'activation_pending'],
      default: 'pending',
      index: true,
    },
    billingInterval: { type: String, enum: ['month'], default: 'month' },
    amountMinor: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelledAt: Date,
    cancelAtCycleEnd: { type: Boolean, default: false },
    activationPending: { type: Boolean, default: false },
    providerEventTimestamp: Date,
    enterpriseAssigned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

subscriptionSchema.index({ userId: 1, status: 1 });
subscriptionSchema.index({ providerSubscriptionId: 1 }, { unique: true, sparse: true });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
