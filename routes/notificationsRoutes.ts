import {Router} from 'express';

import {
  getNotificationsController,
  markNotificationAsReadController,
  getUnreadNotificationCountController,
  markAllNotificationsAsReadController,
} from '../controllers/index.js';

import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getNotificationsController);

router.get('/unread-count', getUnreadNotificationCountController);

router.patch('/read-all', markAllNotificationsAsReadController);

router.patch('/:id/read', markNotificationAsReadController);

export default router;
