
import {Transaction} from 'sequelize';
import {Activity} from '../models/associations.js';
import {Op} from 'sequelize';
import AppError from '../utils/AppError.js';

interface CreateActivityInput {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  groupId?: string | null;
  friendId?: string | null;
  metadata?: Record<string, unknown>;
  transaction?: Transaction;
}

export const createActivity = async (
    data: CreateActivityInput,
) => {
  const activity = await Activity.create({
    actorUserId: data.actorUserId,
    action: data.action,
    entityType: data.entityType,
    entityId: data.entityId,
    groupId: data.groupId ?? null,
    friendId: data.friendId ?? null,
    metadata: data.metadata ?? {},
  }, {
    transaction: data.transaction,
  });

  return activity;
};


interface GetActivitiesInput {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
}

export const getActivities = async (
    userId: string,
    filters: GetActivitiesInput,
) => {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  const where = {
    actorUserId: userId,
    ...(filters.action && {
      action: filters.action,
    }),
    ...(filters.entityType && {
      entityType: filters.entityType,
    }),
  };

  const {count, rows} = await Activity.findAndCountAll({
    where: {
      ...where,
      actorUserId: {
        [Op.eq]: userId,
      },
    },
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  if (page > 1 && offset >= count) {
    throw new AppError('Activity page not found', 404);
  }

  return {
    activities: rows,
    pagination: {
      page,
      limit,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};
