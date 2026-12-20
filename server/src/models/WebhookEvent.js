import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['razorpay', 'mock'], default: 'razorpay' },
    eventId: { type: String, required: true, unique: true, index: true },
    eventType: { type: String, required: true },
    status: { type: String, enum: ['received', 'processing', 'processed', 'failed'], default: 'received' },
    payload: mongoose.Schema.Types.Mixed,
    processingError: { type: String },
    eventTimestamp: Date,
  },
  { timestamps: true }
);

export const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
