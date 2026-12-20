import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AuthHandoff } from '../models/AuthHandoff.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/error.js';

const ALLOWED_RETURN_TO = new Set(['/pricing']);
const TTL_MS = 90 * 1000;

const hashCode = (code) => createHash('sha256').update(code).digest('hex');

const webCookieOptions = () => {
  const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };
  if (process.env.NODE_ENV === 'production') options.domain = process.env.WEB_COOKIE_DOMAIN || '.crossborderfx.cv';
  return options;
};

export const createCheckoutHandoff = async (req, res, next) => {
  try {
    const returnTo = req.body?.returnTo || '/pricing';
    if (!ALLOWED_RETURN_TO.has(returnTo)) return next(new AppError('Invalid return destination.', 400));

    const code = randomBytes(32).toString('base64url');
    await AuthHandoff.create({
      codeHash: hashCode(code),
      userId: req.user._id,
      purpose: 'website_checkout',
      returnTo,
      expiresAt: new Date(Date.now() + TTL_MS),
    });
    res.status(201).json({ code, returnTo, expiresInSeconds: 90 });
  } catch (error) {
    next(error);
  }
};

export const exchangeCheckoutHandoff = async (req, res, next) => {
  try {
    const code = req.body?.code;
    if (typeof code !== 'string' || code.length < 32 || code.length > 128) {
      return next(new AppError('Invalid handoff code.', 400));
    }
    const now = new Date();
    const handoff = await AuthHandoff.findOneAndUpdate(
      { codeHash: hashCode(code), purpose: 'website_checkout', consumedAt: null, expiresAt: { $gt: now } },
      { $set: { consumedAt: now } },
      { new: true }
    );
    if (!handoff) return next(new AppError('Handoff code is invalid, expired, or already used.', 400));
    if (!ALLOWED_RETURN_TO.has(handoff.returnTo)) return next(new AppError('Invalid return destination.', 400));
    const user = await User.findById(handoff.userId);
    if (!user) return next(new AppError('Account is unavailable.', 401));

    if (!process.env.JWT_SECRET) return next(new AppError('Server authentication configuration is missing.', 500));
    const token = jwt.sign(
      { id: handoff.userId, ver: user.authVersion ?? 0 },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    res.cookie('cfx_web_session', token, webCookieOptions());
    res.status(200).json({ status: 'success', returnTo: handoff.returnTo });
  } catch (error) {
    next(error);
  }
};
