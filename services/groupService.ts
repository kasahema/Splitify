
import sequelize from '../connection/database.js';
import {Op} from 'sequelize';
import AppError from '../utils/AppError.js';
import {
  User,
  Group,
  GroupMember,
  Friend,
} from '../models/associations.js';

import {createActivity} from './activityService.js';

interface CreateGroupInput {
  name: string;
  description?: string;
  image?: string;
  category: 'trip' |
    'home' | 'couple' | 'family' | 'office' | 'event' | 'other';
}

const requireGroupCreator = async (
    groupId: string,
    userId: string,
) => {
  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.createdBy !== userId) {
    throw new AppError(
        'Only the group creator can perform this operation',
        403,
    );
  }

  return group;
};

export const createGroup = async (
    userId: string,
    data: CreateGroupInput,
) => {
  return sequelize.transaction(async (transaction) => {
    const group = await Group.create(
        {
          name: data.name,
          image: data.image || null,
          category: data.category,
          createdBy: userId,
        },
        {transaction},
    );

    await GroupMember.create(
        {
          groupId: group.id,
          userId,
          friendId: null,
        },
        {transaction},
    );

    await createActivity({
      actorUserId: userId,
      action: 'GROUP_CREATED',
      entityType: 'Group',
      entityId: group.id,
      groupId: group.id,
      metadata: {
        name: group.name,
        category: group.category,
      },
      transaction,
    });

    return group;
  });
};


export type GetUserGroupsFilters = {
  search?: string;
  category?: 'trip' | 'home' | 'couple' | 'family' |
    'office' | 'event' | 'other';
  status?: 'active' | 'archived';
  sortBy?: 'name' | 'category' | 'createdAt';
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
};

export const getUserGroups = async (
    userId: string,
    filters: GetUserGroupsFilters = {},
) => {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 10));
  const offset = (page - 1) * limit;

  const memberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
  });

  const groupIds = memberships.map((member) => member.groupId);

  if (groupIds.length === 0) {
    return {
      groups: [],
      pagination: {
        page,
        limit,
        totalItems: 0,
        totalPages: 0,
      },
    };
  }

  const where: Record<string | symbol, unknown> = {
    id: {[Op.in]: groupIds},
  };

  if (filters.search) {
    where.name = {
      [Op.iLike]: `%${filters.search}%`,
    };
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  const allowedSortFields = ['name', 'category', 'createdAt'] as const;

  const sortBy = allowedSortFields.includes(
      filters.sortBy as typeof allowedSortFields[number],
  ) ?
    filters.sortBy! :
    'createdAt';

  const sortOrder = filters.sortOrder === 'ASC' ? 'ASC' : 'DESC';

  const {rows, count} = await Group.findAndCountAll({
    where,
    order: [
      [sortBy, sortOrder],
      ['createdAt', 'DESC'],
    ],
    limit,
    offset,
  });

  return {
    groups: rows,
    pagination: {
      page,
      limit,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};


export const getGroupById = async (
    groupId: string,
    userId: string,
) => {
  const membership = await GroupMember.findOne({
    where: {groupId, userId},
  });

  if (!membership) {
    throw new AppError('Group not found', 404);
  }

  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const members = await GroupMember.findAll({
    where: {groupId},
  });

  const userIds = members
      .map((member) => member.userId)
      .filter((id): id is string => id !== null);

  const friendIds = members
      .filter((member) => member.friendId !== null)
      .map((member) => member.friendId as string);

  const users = await User.findAll({
    where: {
      id: {[Op.in]: userIds},
    },
    attributes: ['id', 'name', 'email', 'profilePhoto'],
  });

  const friends = await Friend.findAll({
    where: {
      id: {[Op.in]: friendIds},
    },
  });

  const memberDetails = members.map((member) => {
    if (member.userId) {
      const user = users.find(
          (user) => user.id === member.userId,
      );

      return {
        membershipId: member.id,
        userId: member.userId,
        friendId: null,
        type: 'registered',
        user: user ?? null,
      };
    }

    const friend = friends.find(
        (friend) => friend.id === member.friendId,
    );

    return {
      membershipId: member.id,
      userId: null,
      friendId: member.friendId,
      type: 'placeholder',
      friend: friend ?? null,
    };
  });

  return {
    ...group.toJSON(),
    members: memberDetails,
  };
};

interface UpdateGroupInput {
  name?: string;
  image?: string | null;
  category?: 'trip' | 'home' | 'couple' |
    'family' | 'office' | 'event' | 'other';
}

export const updateGroup = async (
    groupId: string,
    userId: string,
    data: UpdateGroupInput,
) => {
  return sequelize.transaction(async (transaction) => {
    const group = await Group.findByPk(groupId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!group) {
      throw new AppError('Group not found', 404);
    }

    if (group.createdBy !== userId) {
      throw new AppError(
          'Only the group creator can perform this operation',
          403,
      );
    }

    if (group.status === 'archived') {
      throw new AppError('Archived groups cannot be edited', 400);
    }

    await group.update(data, {transaction});

    await createActivity({
      actorUserId: userId,
      action: 'GROUP_UPDATED',
      entityType: 'Group',
      entityId: group.id,
      groupId: group.id,
      metadata: {
        name: group.name,
        category: group.category,
      },
      transaction,
    });

    return group;
  });
};


interface AddGroupMemberInput {
  email?: string;
  friendId?: string;
}

const createGroupMember = async (
    groupId: string,
    actorUserId: string,
    memberData: {
      userId: string | null;
      friendId: string | null;
    },
) => {
  return sequelize.transaction(async (transaction) => {
    const member = await GroupMember.create(
        {
          groupId,
          ...memberData,
        },
        {transaction},
    );

    await createActivity({
      actorUserId,
      action: 'GROUP_MEMBER_ADDED',
      entityType: 'GroupMember',
      entityId: member.id,
      groupId,
      metadata: {
        userId: member.userId,
        friendId: member.friendId,
      },
      transaction,
    });

    return member;
  });
};

export const addGroupMember = async (
    groupId: string,
    userId: string,
    data: AddGroupMemberInput,
) => {
  const group = await requireGroupCreator(groupId, userId);

  if (group.status === 'archived') {
    throw new AppError(
        'Cannot add members to an archived group',
        400,
    );
  }

  if (data.friendId) {
    const friend = await Friend.findOne({
      where: {
        id: data.friendId,
        userId,
        status: 'active',
      },
    });

    if (!friend) {
      throw new AppError('Friend not found', 404);
    }


    if (friend.friendUserId) {
      throw new AppError(
          'Use the registered user email to add this friend',
          400,
      );
    }

    if (friend.email) {
      const registeredUser = await User.findOne({
        where: {
          email: friend.email.trim().toLowerCase(),
        },
      });

      if (registeredUser) {
        const existingRegisteredMember = await GroupMember.findOne({
          where: {
            groupId,
            userId: registeredUser.id,
          },
        });

        if (existingRegisteredMember) {
          throw new AppError(
              'This person is already a registered group member',
              409,
          );
        }

        throw new AppError(
            'This friend has a registered account. Add them using their email',
            400,
        );
      }
    }


    const existing = await GroupMember.findOne({
      where: {
        groupId,
        friendId: friend.id,
      },
    });

    if (existing) {
      throw new AppError(
          'Friend is already a group member',
          409,
      );
    }

    return createGroupMember(groupId, userId, {
      userId: null,
      friendId: friend.id,
    });
  }

  const registeredUser = await User.findOne({
    where: {email: data.email},
  });

  if (registeredUser) {
    if (registeredUser.status !== 'active') {
      throw new AppError('User is not active', 400);
    }

    const existing = await GroupMember.findOne({
      where: {
        groupId,
        userId: registeredUser.id,
      },
    });

    if (existing) {
      throw new AppError(
          'User is already a group member',
          409,
      );
    }


    const matchingFriends = await Friend.findAll({
      where: {
        userId,
        status: 'active',
        [Op.or]: [
          {friendUserId: registeredUser.id},
          {email: data.email},
        ],
      },
      attributes: ['id'],
    });

    const matchingFriendIds = matchingFriends.map(
        (friend) => friend.id,
    );

    if (matchingFriendIds.length > 0) {
      const existingPlaceholder = await GroupMember.findOne({
        where: {
          groupId,
          friendId: {
            [Op.in]: matchingFriendIds,
          },
        },
      });

      if (existingPlaceholder) {
        throw new AppError(
            'This person is already a group member as a placeholder',
            409,
        );
      }
    }

    return createGroupMember(groupId, userId, {
      userId: registeredUser.id,
      friendId: null,
    });
  }

  const friend = await Friend.findOne({
    where: {
      userId,
      email: data.email,
      friendUserId: null,
      status: 'active',
    },
  });

  if (!friend) {
    throw new AppError(
        'No registered user or placeholder friend found with this email',
        404,
    );
  }


  if (friend.friendUserId) {
    const existingRegisteredMember = await GroupMember.findOne({
      where: {
        groupId,
        userId: friend.friendUserId,
      },
    });

    if (existingRegisteredMember) {
      throw new AppError(
          'This person is already a registered group member',
          409,
      );
    }

    throw new AppError(
        'This friend has a registered account. Add them using their email',
        400,
    );
  }

  const existing = await GroupMember.findOne({
    where: {
      groupId,
      friendId: friend.id,
    },
  });

  if (existing) {
    throw new AppError(
        'Friend is already a group member',
        409,
    );
  }

  return createGroupMember(groupId, userId, {
    userId: null,
    friendId: friend.id,
  });
};


export const removeGroupMember = async (
    groupId: string,
    userId: string,
    membershipId: string,
) => {
  return sequelize.transaction(async (transaction) => {
    const group = await Group.findByPk(groupId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!group) {
      throw new AppError('Group not found', 404);
    }

    if (group.createdBy !== userId) {
      throw new AppError(
          'Only the group creator can perform this operation',
          403,
      );
    }

    if (group.status === 'archived') {
      throw new AppError(
          'Cannot remove members from an archived group',
          400,
      );
    }

    const member = await GroupMember.findOne({
      where: {
        id: membershipId,
        groupId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!member) {
      throw new AppError('Group member not found', 404);
    }

    if (member.userId === group.createdBy) {
      throw new AppError(
          'Group creator cannot be removed',
          400,
      );
    }

    await createActivity({
      actorUserId: userId,
      action: 'GROUP_MEMBER_REMOVED',
      entityType: 'GroupMember',
      entityId: member.id,
      groupId,
      metadata: {
        userId: member.userId,
        friendId: member.friendId,
      },
      transaction,
    });

    await member.destroy({transaction});
  });
};


export const archiveGroup = async (
    groupId: string,
    userId: string,
) => {
  return sequelize.transaction(async (transaction) => {
    const group = await Group.findByPk(groupId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!group) {
      throw new AppError('Group not found', 404);
    }

    if (group.createdBy !== userId) {
      throw new AppError(
          'Only the group creator can perform this operation',
          403,
      );
    }

    if (group.status === 'archived') {
      throw new AppError('Group is already archived', 409);
    }

    await group.update({status: 'archived'}, {transaction});

    await createActivity({
      actorUserId: userId,
      action: 'GROUP_ARCHIVED',
      entityType: 'Group',
      entityId: group.id,
      groupId: group.id,
      metadata: {
        name: group.name,
      },
      transaction,
    });

    return group;
  });
};
