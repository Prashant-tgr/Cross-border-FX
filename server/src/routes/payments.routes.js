import { Router } from 'express';
import { protect, requireCookieCsrfProtection, restrictTo } from '../middleware/auth.js';
import {
  createSubscription,
  verifyPayment,
  subscriptionStatus,
  completeOnboarding,
  cancelSubscription,
  paymentHistory,
  retryActivation,
  adminPaymentOverview,
  createPaymentSupportTicket,
  paymentSupportTickets,
  reconcileSubscription,
} from '../controllers/payments.controller.js';

const router = Router();

router.use(requireCookieCsrfProtection, protect);
router.post('/razorpay/subscription/create', createSubscription);
router.post('/razorpay/verify', verifyPayment);
router.get('/subscription/status', subscriptionStatus);
router.post('/onboarding/complete', completeOnboarding);
router.post('/subscription/cancel', cancelSubscription);
router.get('/history', paymentHistory);
router.post('/reconcile', reconcileSubscription);
router.post('/support', createPaymentSupportTicket);
router.get('/support', paymentSupportTickets);
router.post('/admin/subscriptions/:id/activate/retry', restrictTo('admin'), retryActivation);
router.get('/admin/overview', restrictTo('admin'), adminPaymentOverview);

export default router;
