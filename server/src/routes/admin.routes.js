import { Router } from 'express';
import { z } from 'zod';
import { getSupportTickets, updateSupportTicket } from '../controllers/admin.controller.js';
import { getTransferAnalytics } from '../controllers/transferAnalytics.controller.js';
import {
  getAdminOverview,
  getAllUsers,
  updateUserPlan,
  getAllCorridorsAdmin,
  updateRailConfig,
  createCorridorAdmin,
  getClients,
  getAdminDashboard,
  getRouterTransactions,
  getSubscriptionTransactions,
  getEnterprises,
  setEnterpriseAssignment,
  getAdminIssues,
  getAdminAudit,
  getSubscriptionOverview,
} from '../controllers/admin.controller.js';
import { protect, restrictTo, requireCookieCsrfProtection } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Guard all admin routes with authentication and admin role
router.use(protect);
router.use(restrictTo('admin'));
// Cookie-authenticated changes need CSRF validation; reads do not.
router.use((req, res, next) => (req.method === 'GET' ? next() : requireCookieCsrfProtection(req, res, next)));

const updateRailSchema = z.object({
  body: z.object({
    corridor: z.string(),
    railId: z.string(),
    spreadBps: z.number().min(0).optional(),
    fixedFee: z.number().min(0).optional(),
    percentageFee: z.number().min(0).optional(),
    estimatedHours: z.number().min(0.1).optional(),
    isActive: z.boolean().optional(),
  }),
});

const updateUserSchema = z.object({
  body: z.object({
    role: z.enum(['admin', 'treasury_manager', 'operator', 'auditor']).optional(),
    pricingPlan: z.enum(['fixed_retainer', 'basis_point_split']).optional(),
    basisPointSplitRate: z.number().min(1).max(100).optional(),
    isActive: z.boolean().optional(),
  }),
});

const createCorridorSchema = z.object({
  body: z.object({
    sourceCurrency: z.string().min(3).max(3),
    targetCurrency: z.string().min(3).max(3),
    midMarketRate: z.number().positive(),
  }),
});

router.get('/overview', getAdminOverview);
router.get('/tickets', getSupportTickets);
router.patch('/tickets/:id', updateSupportTicket);
router.get('/transfer-analytics', getTransferAnalytics);
router.get('/dashboard', getAdminDashboard);
router.get('/subscription-overview', getSubscriptionOverview);
router.get('/clients', getClients);
router.get('/transactions/router', getRouterTransactions);
router.get('/transactions/subscriptions', getSubscriptionTransactions);
router.get('/enterprises', getEnterprises);
router.put('/enterprises/:id', setEnterpriseAssignment);
router.get('/issues', getAdminIssues);
router.get('/audit', getAdminAudit);
router.get('/users', getAllUsers);
router.put('/users/:id', validate(updateUserSchema), updateUserPlan);
router.get('/corridors', getAllCorridorsAdmin);
router.put('/corridors/rail', validate(updateRailSchema), updateRailConfig);
router.post('/corridors', validate(createCorridorSchema), createCorridorAdmin);

router.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write('event: ready\ndata: {}\n\n');

  const sendUpdate = () => {
    res.write(`event: update\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`);
  };
  const interval = setInterval(sendUpdate, 30000);
  req.on('close', () => clearInterval(interval));
});

export default router;
