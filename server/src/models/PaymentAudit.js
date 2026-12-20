import mongoose from 'mongoose';

const paymentAuditSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: String, required: true, index: true },
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

export const PaymentAudit = mongoose.model('PaymentAudit', paymentAuditSchema);
