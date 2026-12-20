import mongoose from 'mongoose';

const paymentCallbackSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    provider: { type: String, enum: ['mock', 'razorpay'], required: true },
    paymentId: { type: String, required: true },
    subscriptionId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

export const PaymentCallback = mongoose.model('PaymentCallback', paymentCallbackSchema);
