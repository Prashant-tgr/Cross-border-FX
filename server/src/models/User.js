import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerified: {
      type: Boolean,
      default: true,
    },
    emailVerificationOtpHash: {
      type: String,
      select: false,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },
    emailVerificationAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    companyName: {
      type: String,
      default: 'Global Enterprises Inc.',
    },
    role: {
      type: String,
      enum: ['admin', 'treasury_manager', 'operator', 'auditor'],
      default: 'treasury_manager',
    },
    pricingPlan: {
      type: String,
      enum: ['fixed_retainer', 'basis_point_split'],
      default: 'basis_point_split', // $2,000/mo or basis point profit split
    },
    basisPointSplitRate: {
      type: Number,
      default: 20, // 20 bps of savings achieved
    },
    selectedPlan: {
      type: String,
      enum: ['starter', 'growth', 'business', 'enterprise'],
      default: 'starter',
    },
    pricingOnboardingCompleted: {
      type: Boolean,
      default: true, // Preserves existing users; set false at registration for new users
    },
    pricingOnboardingCompletedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    authVersion: {
      type: Number,
      default: 0,
    },
    passwordResetOtpHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    passwordResetAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

export const User = mongoose.model('User', userSchema);
