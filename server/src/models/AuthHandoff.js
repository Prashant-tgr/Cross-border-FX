import mongoose from 'mongoose';

const authHandoffSchema = new mongoose.Schema(
  {
    codeHash: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, required: true, enum: ['website_checkout'] },
    returnTo: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const AuthHandoff = mongoose.model('AuthHandoff', authHandoffSchema);
