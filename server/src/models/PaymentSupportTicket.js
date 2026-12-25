import mongoose from 'mongoose';

const paymentSupportTicketSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reference: { type: String, required: true, unique: true, index: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    adminReply: { type: String, trim: true, default: '' },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    priority: { type: String, enum: ['standard', 'priority'], default: 'standard', index: true },
    status: { type: String, enum: ['open', 'investigating', 'resolved'], default: 'open', index: true },
  },
  { timestamps: true }
);

export const PaymentSupportTicket = mongoose.model('PaymentSupportTicket', paymentSupportTicketSchema);
