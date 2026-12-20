import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  register,
  verifyEmail,
  resendEmailVerification,
  login,
  getMe,
  requestPasswordReset,
  resetPassword,
  logout,
} from '../controllers/auth.controller.js';
import { protect, requireCookieCsrfProtection } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCheckoutHandoff, exchangeCheckoutHandoff } from '../controllers/handoff.controller.js';

const router = Router();

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    companyName: z.string().optional(),
  }),
});

const emailVerificationSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    otp: z.string().regex(/^\d{6}$/, 'Verification code must be 6 digits'),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

const passwordResetRequestSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
  }),
});

const passwordResetSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    otp: z.string().regex(/^\d{6}$/, 'Verification code must be 6 digits'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many code requests. Please try again later.' },
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many verification attempts. Please try again later.' },
});

const emailVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many verification attempts. Please try again later.' },
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many registration attempts. Please try again later.' },
});

const resendEmailVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many code requests. Please try again later.' },
});

const checkoutHandoffCreateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many checkout handoff requests. Please try again later.' },
});

const checkoutHandoffExchangeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Too many checkout handoff attempts. Please try again later.' },
});

router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/verify-email', emailVerificationLimiter, validate(emailVerificationSchema), verifyEmail);
router.post(
  '/resend-verification',
  resendEmailVerificationLimiter,
  validate(passwordResetRequestSchema),
  resendEmailVerification
);
router.post('/login', validate(loginSchema), login);
router.post('/forgot-password', forgotPasswordLimiter, validate(passwordResetRequestSchema), requestPasswordReset);
router.post('/reset-password', resetPasswordLimiter, validate(passwordResetSchema), resetPassword);
router.get('/me', protect, getMe);
router.post('/logout', requireCookieCsrfProtection, logout);
router.post('/checkout-handoff', checkoutHandoffCreateLimiter, protect, createCheckoutHandoff);
router.post('/checkout-handoff/exchange', checkoutHandoffExchangeLimiter, requireCookieCsrfProtection, exchangeCheckoutHandoff);

export default router;
