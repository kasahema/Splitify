import {Response} from 'express';

import {
  getNotifications,
  markNotificationAsRead,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
} from '../services/notificationService.js';

import {AuthRequest} from '../middleware/authMiddleware.js';

export const getNotificationsController = async (
    req: AuthRequest,
    res: Response,
) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const notifications = await getNotifications(userId);

    return res.status(200).json({
      success: true,
      message: 'Notifications fetched successfully',
      data: notifications,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
    });
  }
};

export const markNotificationAsReadController = async (
    req: AuthRequest,
    res: Response,
) => {
  try {
    const userId = req.userId;
    const id = req.params.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Valid notification ID is required',
      });
    }

    const notification = await markNotificationAsRead(id, userId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
    });
  }
};

export const getUnreadNotificationCountController = async (
    req: AuthRequest,
    res: Response,
) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const unreadCount = await getUnreadNotificationCount(userId);

    return res.status(200).json({
      success: true,
      message: 'Unread notification count fetched successfully',
      data: {
        unreadCount,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch unread notification count',
    });
  }
};

export const markAllNotificationsAsReadController = async (
    req: AuthRequest,
    res: Response,
) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const updatedCount = await markAllNotificationsAsRead(userId);

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      data: {
        updatedCount,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read',
    });
  }
};
