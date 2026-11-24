import {Op} from 'sequelize';
import {
  Friend,
  Group,
  GroupMember,
} from '../models/associations.js';

import {
  getOverallBalances,
  getGroupBalances,
  getFriendBalances,
} from './balanceService.js';

import {getActivities} from './activityService.js';

export const getDashboard = async (userId: string) => {
  const overallBalances = await getOverallBalances(userId);

  const memberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
  });

  const groupIds = [
    ...new Set(memberships.map((membership) => membership.groupId)),
  ];

  const groupRecords = groupIds.length > 0 ?
    await Group.findAll({
      where: {
        id: {[Op.in]: groupIds},
        status: 'active',
      },
      order: [['createdAt', 'DESC']],
      limit: 5,
      attributes: ['id', 'name', 'createdAt'],
    }) :
    [];

  const groups = await Promise.all(
      groupRecords.map(async (group) => {
        const balances = await getGroupBalances(userId, group.id);

        return {
          id: group.id,
          name: group.name,
          createdAt: group.createdAt,
          balances: balances.map((balance) => ({
            currency: balance.currency,
            netBalance: balance.members.find(
                (member) => member.id === userId,
            )?.netBalance ?? '0',
          })),
        };
      }),
  );

  const friendRecords = await Friend.findAll({
    where: {
      userId,
      status: 'active',
    },
    order: [['createdAt', 'DESC']],
    limit: 5,
  });

  const friends = await Promise.all(
      friendRecords.map(async (friend) => {
        const balances = await getFriendBalances(userId, friend.id);

        return {
          id: friend.id,
          name: friend.name,
          balances: balances.map((balance) => ({
            currency: balance.currency,
            netBalance: balance.netBalance,
          })),
        };
      }),
  );

  const activityResult = await getActivities(userId, {
    page: 1,
    limit: 10,
  });

  return {
    overallBalances,
    groups,
    friends,
    recentActivity: activityResult.activities,
  };
};
