import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {addFriendSchema} from '../validations/friendValidation.js';
import {
  addFriendController,
  getFriendsController,
  getFriendByIdController,
  inviteFriendController,
  archiveFriendController,
  removeFriendController,
} from '../controllers/friendController.js';

import {getFriendBalancesController} from '../controllers/balanceController.js';

const router = Router();

router.use(authMiddleware);

router.post(
    '/',
    validate(addFriendSchema),
    addFriendController,
);

router.get(
    '/',
    getFriendsController,
);

router.get(
    '/:friendId',
    getFriendByIdController,
);

router.post(
    '/:friendId/invite',
    inviteFriendController,
);

router.patch(
    '/:friendId/archive',
    archiveFriendController,
);

router.delete(
    '/:friendId',
    removeFriendController,
);

router.get('/:friendId/balances', getFriendBalancesController);

export default router;
