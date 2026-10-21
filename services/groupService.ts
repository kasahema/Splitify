
import sequelize from '../connection/database.js';
import {Op} from 'sequelize';
import AppError from '../utils/AppError.js';
import {User, Group, GroupMember} from '../models/associations.js';

interface CreateGroupInput {
  name: string;
  description?: string;
  image?: string;
  category: 'trip' |
    'home' | 'couple' | 'family' | 'office' | 'event' | 'other';
}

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
        },
        {transaction},
    );

    return group;
  });
};

export const getUserGroups = async (userId: string) => {
  const memberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
  });

  const groupIds = memberships.map((member) => member.groupId);

  const groups = await Group.findAll({
    where: {
      id: {[Op.in]: groupIds},
    },
    order: [['createdAt', 'DESC']],
  });

  return groups;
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
    attributes: ['userId'],
  });

  const users = await User.findAll({
    where: {
      id: members.map((member) => member.userId),
    },
    attributes: ['id', 'name', 'email', 'profilePhoto'],
  });

  const memberDetails = members.map((member) => {
    const user = users.find((user) => user.id === member.userId);

    return {
      userId: member.userId,
      user: user ?? null,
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
  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const membership = await GroupMember.findOne({
    where: {groupId, userId},
  });

  if (!membership) {
    throw new AppError('Permission denied', 403);
  }

  if (group.status === 'archived') {
    throw new AppError('Archived groups cannot be edited', 400);
  }

  await group.update(data);

  return group;
};

export const addGroupMember = async (
    groupId: string,
    userId: string,
    email: string,
) => {
  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const membership = await GroupMember.findOne({
    where: {groupId, userId},
  });

  if (!membership) {
    throw new AppError('Permission denied', 403);
  }

  if (group.status === 'archived') {
    throw new AppError('Cannot add members to an archived group', 400);
  }

  const user = await User.findOne({
    where: {email},
  });

  if (!user || user.status !== 'active') {
    throw new AppError('User not found', 404);
  }

  const existingMember = await GroupMember.findOne({
    where: {
      groupId,
      userId: user.id,
    },
  });

  if (existingMember) {
    throw new AppError('User is already a group member', 409);
  }

  const newMember = await GroupMember.create({
    groupId,
    userId: user.id,
  });

  return newMember;
};

export const removeGroupMember = async (
    groupId: string,
    userId: string,
    memberId: string,
) => {
  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const membership = await GroupMember.findOne({
    where: {groupId, userId},
  });

  if (!membership) {
    throw new AppError('Permission denied', 403);
  }

  if (group.status === 'archived') {
    throw new AppError('Cannot remove members from an archived group', 400);
  }

  const member = await GroupMember.findOne({
    where: {
      groupId,
      userId: memberId,
    },
  });

  if (!member) {
    throw new AppError('Group member not found', 404);
  }

  await member.destroy();
};


export const archiveGroup = async (
    groupId: string,
    userId: string,
) => {
  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const membership = await GroupMember.findOne({
    where: {
      groupId,
      userId,
    },
  });

  if (!membership) {
    throw new AppError('Permission denied', 403);
  }

  if (group.status === 'archived') {
    throw new AppError('Group is already archived', 409);
  }

  await group.update({
    status: 'archived',
  });

  return group;
};
