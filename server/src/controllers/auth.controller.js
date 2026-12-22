import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Subscription } from '../models/Subscription.js';
import {
  entitlementsForSubscription,
  findEffectiveUserSubscription,
  getEntitlementsForPlan,
} from '../config/entitlements.js';
import { AppError } from '../middleware/error.js';
import {
  assertEmailDeliveryConfigured,
  sendEmailVerificationEmail,
  sendPasswordResetEmail,
} from '../services/email.service.js';

const PASSWORD_RESET_TTL_MS = 10 * 60 * 1000;
const MAX_PASSWORD_RESET_ATTEMPTS = 5;
const EMAIL_VERIFICATION_TTL_MS = 10 * 60 * 1000;
const MAX_EMAIL_VERIFICATION_ATTEMPTS = 5;
const PASSWORD_RESET_MESSAGE = 'If an account exists for that email, a verification code has been sent.';
const INVALID_RESET_CODE_MESSAGE = 'Invalid or expired verification code.';
const INVALID_EMAIL_VERIFICATION_MESSAGE = 'Invalid or expired email verification code.';

const getPasswordResetSecret = () => {
  if (!process.env.PASSWORD_RESET_SECRET) {
    throw new AppError('Password reset is not configured.', 503);
  }
  return process.env.PASSWORD_RESET_SECRET;
};

const hashPasswordResetOtp = (email, otp) =>
  createHmac('sha256', getPasswordResetSecret()).update(`${email}:${otp}`).digest('hex');

const getEmailVerificationSecret = () => {
  if (!process.env.EMAIL_VERIFICATION_SECRET) {
    throw new AppError('Email verification is not configured.', 503);
  }
  return process.env.EMAIL_VERIFICATION_SECRET;
};

const hashEmailVerificationOtp = (email, otp) =>
  createHmac('sha256', getEmailVerificationSecret()).update(`${email}:${otp}`).digest('hex');

const signToken = (user) => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured.');
  return jwt.sign(
    { id: user._id, ver: user.authVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const setWebSessionCookie = (res, token) => {
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };
  if (process.env.NODE_ENV === 'production') options.domain = process.env.WEB_COOKIE_DOMAIN || '.crossborderfx.cv';
  res.cookie('cfx_web_session', token, options);
};

const formatUserPayload = async (user) => {
  const subscription = await findEffectiveUserSubscription(Subscription, user._id);
  const entitlements =
    user.role === 'admin' ? getEntitlementsForPlan('enterprise') : entitlementsForSubscription(subscription);
  const selectedPlan = entitlements.paidAccess ? entitlements.plan : user.selectedPlan || 'starter';
  const pricingOnboardingCompleted = entitlements.paidAccess ? true : user.pricingOnboardingCompleted !== false;

  return {
    userPayload: {
      id: user._id,
      name: user.name,
      email: user.email,
      companyName: user.companyName,
      role: user.role,
      pricingPlan: user.pricingPlan,
      basisPointSplitRate: user.basisPointSplitRate,
      selectedPlan,
      pricingOnboardingCompleted,
      entitlements,
      subscription: subscription
        ? {
            id: subscription._id,
            planId: subscription.planId,
            status: subscription.status,
            provider: subscription.provider,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtCycleEnd: subscription.cancelAtCycleEnd,
          }
        : null,
    },
    entitlements,
    subscription,
  };
};

const createAuthResponse = async (user) => {
  const { userPayload } = await formatUserPayload(user);
  return {
    token: signToken(user),
    data: {
      user: userPayload,
    },
  };
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, companyName } = req.body;

    getEmailVerificationSecret();
    assertEmailDeliveryConfigured();

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new AppError('An account with this email already exists', 400));
    }

    const otp = randomInt(100000, 1000000).toString();
    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      emailVerified: false,
      emailVerificationOtpHash: hashEmailVerificationOtp(normalizedEmail, otp),
      emailVerificationExpiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
      emailVerificationAttempts: 0,
      companyName: companyName || 'Global Treasury Corp',
      role: 'treasury_manager',
      pricingPlan: 'basis_point_split',
      basisPointSplitRate: 20,
      selectedPlan: 'starter',
      pricingOnboardingCompleted: false,
    });

    try {
      await sendEmailVerificationEmail(normalizedEmail, otp);
    } catch (error) {
      try {
        await User.deleteOne({ _id: user._id, emailVerified: false });
      } catch (cleanupError) {
        console.error('Failed to remove an unverified account after email delivery failed:', cleanupError);
      }
      console.error('Email verification delivery failed:', error);
      return next(new AppError('Unable to send a verification email right now.', 503));
    }

    return res.status(201).json({
      status: 'success',
      message: 'A verification code was sent to your email. Enter it to activate your account.',
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    getEmailVerificationSecret();

    const email = req.body.email.trim().toLowerCase();
    const { otp } = req.body;
    const user = await User.findOne({ email }).select(
      '+emailVerificationOtpHash +emailVerificationExpiresAt +emailVerificationAttempts'
    );

    if (
      !user ||
      user.emailVerified ||
      !user.emailVerificationOtpHash ||
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt <= new Date() ||
      user.emailVerificationAttempts >= MAX_EMAIL_VERIFICATION_ATTEMPTS
    ) {
      return next(new AppError(INVALID_EMAIL_VERIFICATION_MESSAGE, 400));
    }

    const storedDigest = Buffer.from(user.emailVerificationOtpHash, 'hex');
    const submittedDigest = Buffer.from(hashEmailVerificationOtp(email, otp), 'hex');
    if (
      storedDigest.length !== submittedDigest.length ||
      !timingSafeEqual(storedDigest, submittedDigest)
    ) {
      await User.updateOne(
        {
          _id: user._id,
          emailVerified: false,
          emailVerificationOtpHash: user.emailVerificationOtpHash,
          emailVerificationExpiresAt: { $gt: new Date() },
          emailVerificationAttempts: { $lt: MAX_EMAIL_VERIFICATION_ATTEMPTS },
        },
        { $inc: { emailVerificationAttempts: 1 } }
      );
      return next(new AppError(INVALID_EMAIL_VERIFICATION_MESSAGE, 400));
    }

    const result = await User.updateOne(
      {
        _id: user._id,
        emailVerified: false,
        emailVerificationOtpHash: user.emailVerificationOtpHash,
        emailVerificationExpiresAt: { $gt: new Date() },
        emailVerificationAttempts: { $lt: MAX_EMAIL_VERIFICATION_ATTEMPTS },
      },
      {
        $set: { emailVerified: true, emailVerificationAttempts: 0 },
        $unset: { emailVerificationOtpHash: 1, emailVerificationExpiresAt: 1 },
      }
    );
    if (result.matchedCount !== 1) {
      return next(new AppError(INVALID_EMAIL_VERIFICATION_MESSAGE, 400));
    }

    const verifiedUser = await User.findById(user._id);
    const authResponse = await createAuthResponse(verifiedUser);
    setWebSessionCookie(res, authResponse.token);
    return res.status(200).json({ status: 'success', ...authResponse });
  } catch (error) {
    next(error);
  }
};

export const resendEmailVerification = async (req, res, next) => {
  try {
    getEmailVerificationSecret();
    assertEmailDeliveryConfigured();

    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select(
      '+emailVerificationOtpHash +emailVerificationExpiresAt +emailVerificationAttempts'
    );
    const message = 'If an unverified account exists for that email, a verification code has been sent.';

    if (!user || user.emailVerified) {
      return res.status(200).json({ status: 'success', message });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpHash = hashEmailVerificationOtp(email, otp);
    user.emailVerificationOtpHash = otpHash;
    user.emailVerificationExpiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);
    user.emailVerificationAttempts = 0;
    await user.save();

    try {
      await sendEmailVerificationEmail(email, otp);
    } catch (error) {
      try {
        await User.updateOne(
          { _id: user._id, emailVerificationOtpHash: otpHash, emailVerified: false },
          {
            $unset: { emailVerificationOtpHash: 1, emailVerificationExpiresAt: 1 },
            $set: { emailVerificationAttempts: 0 },
          }
        );
      } catch (cleanupError) {
        console.error('Failed to clear an undelivered email verification code:', cleanupError);
      }
      console.error('Email verification delivery failed:', error);
      return next(new AppError('Unable to send a verification email right now.', 503));
    }

    return res.status(200).json({ status: 'success', message });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide email and password', 400));
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password, user.password))) {
      return next(new AppError('Incorrect email or password', 401));
    }

    if (!user.emailVerified) {
      return next(new AppError('Please verify your email before signing in.', 403));
    }

    const authResponse = await createAuthResponse(user);
    setWebSessionCookie(res, authResponse.token);
    res.status(200).json({ status: 'success', ...authResponse });
  } catch (error) {
    next(error);
  }
};

export const requestPasswordReset = async (req, res, next) => {
  try {
    getPasswordResetSecret();
    assertEmailDeliveryConfigured();

    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json({ status: 'success', message: PASSWORD_RESET_MESSAGE });
    }

    const otp = randomInt(100000, 1000000).toString();
    const otpHash = hashPasswordResetOtp(email, otp);
    user.passwordResetOtpHash = otpHash;
    user.passwordResetExpiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    user.passwordResetAttempts = 0;
    await user.save();

    try {
      await sendPasswordResetEmail(email, otp);
    } catch (error) {
      try {
        await User.updateOne(
          { _id: user._id, passwordResetOtpHash: otpHash },
          { $unset: { passwordResetOtpHash: 1, passwordResetExpiresAt: 1 }, $set: { passwordResetAttempts: 0 } }
        );
      } catch (cleanupError) {
        console.error('Failed to clear an undelivered password reset code:', cleanupError);
      }
      console.error('Password reset email delivery failed:', error);
      return next(new AppError('Unable to send a password reset email right now.', 503));
    }

    return res.status(200).json({ status: 'success', message: PASSWORD_RESET_MESSAGE });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { otp, password } = req.body;
    const user = await User.findOne({ email }).select(
      '+passwordResetOtpHash +passwordResetExpiresAt +passwordResetAttempts'
    );

    if (
      !user ||
      !user.passwordResetOtpHash ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt <= new Date() ||
      user.passwordResetAttempts >= MAX_PASSWORD_RESET_ATTEMPTS
    ) {
      return next(new AppError(INVALID_RESET_CODE_MESSAGE, 400));
    }

    const storedDigest = Buffer.from(user.passwordResetOtpHash, 'hex');
    const submittedDigest = Buffer.from(hashPasswordResetOtp(email, otp), 'hex');
    if (
      storedDigest.length !== submittedDigest.length ||
      !timingSafeEqual(storedDigest, submittedDigest)
    ) {
      await User.updateOne(
        {
          _id: user._id,
          passwordResetOtpHash: user.passwordResetOtpHash,
          passwordResetExpiresAt: { $gt: new Date() },
          passwordResetAttempts: { $lt: MAX_PASSWORD_RESET_ATTEMPTS },
        },
        { $inc: { passwordResetAttempts: 1 } }
      );
      return next(new AppError(INVALID_RESET_CODE_MESSAGE, 400));
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await User.updateOne(
      {
        _id: user._id,
        passwordResetOtpHash: user.passwordResetOtpHash,
        passwordResetExpiresAt: { $gt: new Date() },
        passwordResetAttempts: { $lt: MAX_PASSWORD_RESET_ATTEMPTS },
      },
      {
        $set: { password: hashedPassword, passwordResetAttempts: 0 },
        $inc: { authVersion: 1 },
        $unset: { passwordResetOtpHash: 1, passwordResetExpiresAt: 1 },
      }
    );

    if (result.matchedCount !== 1) {
      return next(new AppError(INVALID_RESET_CODE_MESSAGE, 400));
    }

    return res.status(200).json({
      status: 'success',
      message: 'Password reset successfully. Please sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const { userPayload } = await formatUserPayload(req.user);
    res.status(200).json({
      status: 'success',
      data: {
        user: userPayload,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res) => {
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };
  if (process.env.NODE_ENV === 'production') options.domain = process.env.WEB_COOKIE_DOMAIN || '.crossborderfx.cv';
  res.clearCookie('cfx_web_session', options);
  res.status(200).json({ status: 'success', message: 'Logged out.' });
};
