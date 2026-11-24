import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {
  createGroupSchema,
  updateGroupSchema,
  addGroupMemberSchema,
  getUserGroupsQuerySchema,
} from '../validations/groupValidation.js';
import {
  createGroupController,
  getUserGroupsController,
  getGroupByIdController,
  updateGroupController,
  addGroupMemberController,
  removeGroupMemberController,
  archiveGroupController,
} from '../controllers/groupController.js';

import {getGroupBalancesController} from '../controllers/balanceController.js';

import {
  getGroupExpenseHistoryController,
} from '../controllers/expenseController.js';

const router = Router();

router.use(authMiddleware);

router.post(
    '/',
    validate(createGroupSchema),
    createGroupController,
);

router.get('/',
    validate(getUserGroupsQuerySchema, 'query'),
    getUserGroupsController,
);

router.get('/:groupId', getGroupByIdController);

router.patch(
    '/:groupId',
    validate(updateGroupSchema),
    updateGroupController,
);

router.post(
    '/:groupId/members',
    validate(addGroupMemberSchema),
    addGroupMemberController,
);

router.delete(
    '/:groupId/members/:membershipId',
    removeGroupMemberController,
);

router.patch(
    '/:groupId/archive',
    archiveGroupController,
);

router.get('/:groupId/balances', getGroupBalancesController);

router.get('/:groupId/expenses', getGroupExpenseHistoryController);

export default router;
