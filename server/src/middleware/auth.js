import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from './error.js';

export const requireCookieCsrfProtection = (req, res, next) => {
  if (req.headers.authorization?.startsWith('Bearer ')) return next();
  if (!req.headers.cookie?.includes('cfx_web_session=')) return next();
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000,https://crossborderfx.cv,https://www.crossborderfx.cv')
    .split(',')
    .map((origin) => origin.trim());
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin) && req.headers['x-requested-with'] === 'XMLHttpRequest') return next();
  return next(new AppError('Cookie-authenticated request failed CSRF validation.', 403));
};

export const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      const cookieHeader = req.headers.cookie || '';
      const match = cookieHeader.split(';').map((item) => item.trim()).find((item) => item.startsWith('cfx_web_session='));
      if (match) token = decodeURIComponent(match.slice(match.indexOf('=') + 1));
    }

    if (!token) {
      return next(new AppError('You are not logged in. Please log in to get access.', 401));
    }

    if (!process.env.JWT_SECRET) return next(new AppError('Server authentication configuration is missing.', 500));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const currentUser = await User.findById(decoded.id);

    if (!currentUser) {
      return next(new AppError('The user belonging to this token no longer exists.', 401));
    }
    if ((decoded.ver ?? 0) !== (currentUser.authVersion ?? 0)) {
      return next(new AppError('Your credentials have changed. Please sign in again.', 401));
    }

    req.user = currentUser;
    next();
  } catch (error) {
    next(error);
  }
};

export const optionalProtect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next();
    }

    if (!process.env.JWT_SECRET) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const currentUser = await User.findById(decoded.id);

    if (currentUser && (decoded.ver ?? 0) === (currentUser.authVersion ?? 0)) {
      req.user = currentUser;
    }
    next();
  } catch {
    // If token is invalid or expired, continue as guest
    next();
  }
};

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
};
