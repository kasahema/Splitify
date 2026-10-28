import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {
  createSettlementSchema,
  updateSettlementSchema,
} from '../validations/settlementValidation.js';
import {
  createSettlementController,
  getSettlementController,
  updateSettlementController,
  deleteSettlementController,
  getFriendSettlementHistoryController,
  getGroupSettlementHistoryController,
} from '../controllers/settlementController.js';

const router = Router();

router.use(authMiddleware);

router.post(
    '/',
    validate(createSettlementSchema),
    createSettlementController,
);

router.get('/:settlementId', getSettlementController);

router.patch('/:settlementId',
    validate(updateSettlementSchema),
    updateSettlementController,
);

router.delete('/:settlementId', deleteSettlementController);

router.get('/friends/:friendId', getFriendSettlementHistoryController);

router.get('/groups/:groupId', getGroupSettlementHistoryController);

export default router;
