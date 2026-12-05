import { Router } from 'express';
import { HealthController } from '../controllers/health.controller.js';

const router = Router();

router.get('/', HealthController.check);
router.get('/ready', HealthController.readiness);

export default router;
