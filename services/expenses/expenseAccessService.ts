import Group from '../../models/Group.js';
import AppError from '../../utils/AppError.js';
import GroupMember from '../../models/GroupMember.js';

export const requireExpenseGroupAccess = async (
    groupId: string,
    userId: string,
) => {
  const group = await Group.findByPk(groupId);

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (group.status === 'archived') {
    throw new AppError(
        'Cannot create expenses in an archived group',
        400,
    );
  }

  const membership = await GroupMember.findOne({
    where: {
      groupId,
      userId,
    },
  });

  if (!membership) {
    throw new AppError(
        'You are not a member of this group',
        403,
    );
  }

  return group;
};


export const getExpenseGroupMembers = async (
    groupId: string,
    userId: string,
) => {
  await requireExpenseGroupAccess(groupId, userId);

  const members = await GroupMember.findAll({
    where: {
      groupId,
    },
    attributes: ['id', 'userId', 'friendId'],
    order: [['createdAt', 'ASC'], ['id', 'ASC']],
  });

  if (members.length === 0) {
    throw new AppError('Group has no members', 400);
  }

  return members;
};
