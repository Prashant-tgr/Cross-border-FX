import { Router } from 'express';
import { z } from 'zod';
import { getRoutingQuote } from '../controllers/routing.controller.js';
import { optionalProtect } from '../middleware/auth.js';
import { attachSubscriptionEntitlements } from '../middleware/subscriptionEntitlements.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const quoteSchema = z.object({
  body: z.object({
    sourceCurrency: z.string().min(3).max(3),
    targetCurrency: z.string().min(3).max(3),
    amount: z.number().positive('Transfer amount must be positive'),
    strategy: z.enum(['LOWEST_COST', 'FASTEST_DELIVERY', 'MAX_RELIABILITY', 'BALANCED']).optional(),
    customRules: z
      .object({
        preferredRailType: z.enum(['ALL', 'SWIFT', 'LOCAL_RAILS', 'FINTECH_PARTNER']).optional(),
        maxEstimatedHours: z.number().positive().max(168).optional(),
        minReliabilityScore: z.number().min(0).max(100).optional(),
      })
      .optional(),
  }),
});

router.post('/optimize', optionalProtect, attachSubscriptionEntitlements, validate(quoteSchema), getRoutingQuote);

export default router;
