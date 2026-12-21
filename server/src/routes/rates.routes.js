import { Router } from 'express';
import { getCorridorRates, getAllCorridorsSummary } from '../controllers/rates.controller.js';
import { optionalProtect } from '../middleware/auth.js';
import { attachSubscriptionEntitlements } from '../middleware/subscriptionEntitlements.js';

const router = Router();

router.get('/corridors', optionalProtect, attachSubscriptionEntitlements, getAllCorridorsSummary);
router.get('/quote', optionalProtect, attachSubscriptionEntitlements, getCorridorRates);

export default router;
