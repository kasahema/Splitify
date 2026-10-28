import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  getOverallBalanceController,
} from '../controllers/balanceController.js';

const router = Router();

router.get(
    '/overall',
    authMiddleware,
    getOverallBalanceController,
);

export default router;
