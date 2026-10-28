import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {
  createGroupSchema,
  updateGroupSchema,
  addGroupMemberSchema,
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

const router = Router();

router.use(authMiddleware);

router.post(
    '/',
    validate(createGroupSchema),
    createGroupController,
);

router.get('/', getUserGroupsController);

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

export default router;
