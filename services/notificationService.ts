import {Transaction} from 'sequelize';
import Notification from '../models/Notifications.js';

type NotificationType =
  | 'expense_created'
  | 'expense_updated'
  | 'expense_deleted'
  | 'group_added'
  | 'payment_received'

interface CreateNotificationInput {
  userId: string;
  name: string;
  message: string;
  type: NotificationType;
}

interface CreateMultipleNotificationsInput {
  name: string;
  message: string;
  type: NotificationType;
}

export const createNotification = async (
    data: CreateNotificationInput,
    transaction?: Transaction,
) => {
  if (!data.userId) {
    throw new Error('User ID is required');
  }

  if (!data.name?.trim()) {
    throw new Error('Notification name is required');
  }

  if (!data.message?.trim()) {
    throw new Error('Notification message is required');
  }

  const notification = await Notification.create(
      {
        userId: data.userId,
        name: data.name.trim(),
        message: data.message.trim(),
        type: data.type,
        isRead: false,
      },
      {
        transaction,
      },
  );

  return notification;
};

export const createBulkNotifications = async (
    userIds: string[],
    data: CreateMultipleNotificationsInput,
    transaction?: Transaction,
) => {
  if (!Array.isArray(userIds)) {
    throw new Error('User IDs must be an array');
  }

  if (!data.name?.trim()) {
    throw new Error('Notification name is required');
  }

  if (!data.message?.trim()) {
    throw new Error('Notification message is required');
  }

  const uniqueUserIds = [
    ...new Set(
        userIds.filter((userId) => typeof userId === 'string' && userId.trim()),
    ),
  ];

  if (uniqueUserIds.length === 0) {
    return [];
  }

  const notifications = await Notification.bulkCreate(
      uniqueUserIds.map((userId) => ({
        userId,
        ...data,
        isRead: false,
      })),
      {
        validate: true,
        transaction,
      },
  );
  return notifications;
};

export const getNotifications = async (userId: string) => {
  const notifications = await Notification.findAll({
    where: {
      userId,
    },
    order: [['createdAt', 'DESC']],
  });

  return notifications;
};

export const markNotificationAsRead = async (
    notificationId: string,
    userId: string,
) => {
  const notification = await Notification.findOne({
    where: {
      id: notificationId,
      userId,
    },
  });

  if (!notification) {
    return null;
  }

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }

  return notification;
};

export const getUnreadNotificationCount = async (userId: string) => {
  const unreadCount = await Notification.count({
    where: {
      userId,
      isRead: false,
    },
  });

  return unreadCount;
};


export const markAllNotificationsAsRead = async (userId: string) => {
  const [updatedCount] = await Notification.update(
      {
        isRead: true,
      },
      {
        where: {
          userId,
          isRead: false,
        },
      },
  );

  return updatedCount;
};
