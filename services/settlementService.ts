import {
  Settlement,
  Friend,
  GroupMember,
  User,
} from '../models/associations.js';
import AppError from '../utils/AppError.js';
import {requireExpenseGroupAccess} from './expenses/expenseAccessService.js';
import {createActivity} from '../services/activityService.js';
import sequelize from '../connection/database.js';

interface CreateSettlementInput {
  paidByUserId?: string | null;
  paidByFriendId?: string | null;
  paidToUserId?: string | null;
  paidToFriendId?: string | null;
  amount: string;
  currency: string;
  settlementDate: Date;
  paymentMethod:
    'cash' | 'upi' | 'bank_transfer' | 'card' | 'wallet' | 'other';
  notes?: string | null;
  groupId?: string | null;
  friendId?: string | null;
}

export const createSettlement = async (
    userId: string,
    data: CreateSettlementInput,
) => {
  const hasPaidByUser = Boolean(data.paidByUserId);
  const hasPaidByFriend = Boolean(data.paidByFriendId);

  if (hasPaidByUser === hasPaidByFriend) {
    throw new AppError('Exactly one payer must be provided', 400);
  }

  const hasPaidToUser = Boolean(data.paidToUserId);
  const hasPaidToFriend = Boolean(data.paidToFriendId);

  if (hasPaidToUser === hasPaidToFriend) {
    throw new AppError('Exactly one recipient must be provided', 400);
  }

  if (Boolean(data.groupId) === Boolean(data.friendId)) {
    throw new AppError('Exactly one settlement context is required', 400);
  }

  if (
    data.paidByUserId &&
    data.paidByUserId === data.paidToUserId
  ) {
    throw new AppError('Payer and recipient cannot be the same', 400);
  }

  if (
    data.paidByFriendId &&
    data.paidByFriendId === data.paidToFriendId
  ) {
    throw new AppError('Payer and recipient cannot be the same', 400);
  }

  if (data.groupId) {
    await requireExpenseGroupAccess(data.groupId, userId);

    const members = await GroupMember.findAll({
      where: {groupId: data.groupId},
    });

    const isMember = (participantUserId?: string | null,
        participantFriendId?: string | null) => {
      return members.some((member) =>
        participantUserId ?
          member.userId === participantUserId :
          member.friendId === participantFriendId,
      );
    };

    if (
      !isMember(data.paidByUserId, data.paidByFriendId) ||
      !isMember(data.paidToUserId, data.paidToFriendId)
    ) {
      throw new AppError(
          'Payer and recipient must be group members',
          400,
      );
    }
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

    const isValidParticipant = (
        participantUserId?: string | null,
        participantFriendId?: string | null,
    ) => {
      return participantUserId === userId ||
        participantFriendId === friend.id ||
        (Boolean(friend.friendUserId) &&
          participantUserId === friend.friendUserId);
    };

    if (
      !isValidParticipant(data.paidByUserId, data.paidByFriendId) ||
      !isValidParticipant(data.paidToUserId, data.paidToFriendId)
    ) {
      throw new AppError('Invalid settlement participants', 400);
    }

    const payerIsOwner = data.paidByUserId === userId;
    const recipientIsOwner = data.paidToUserId === userId;

    if (payerIsOwner === recipientIsOwner) {
      throw new AppError(
          'Settlement must be between you and your friend',
          400,
      );
    }
  }

  return sequelize.transaction(async (transaction) => {
    const settlement = await Settlement.create({
      paidByUserId: data.paidByUserId ?? null,
      paidByFriendId: data.paidByFriendId ?? null,
      paidToUserId: data.paidToUserId ?? null,
      paidToFriendId: data.paidToFriendId ?? null,
      amount: data.amount,
      currency: data.currency,
      settlementDate: data.settlementDate,
      paymentMethod: data.paymentMethod,
      notes: data.notes ?? null,
      groupId: data.groupId ?? null,
      friendId: data.friendId ?? null,
      createdBy: userId,
    }, {transaction});

    await createActivity({
      actorUserId: userId,
      action: 'SETTLEMENT_CREATED',
      entityType: 'Settlement',
      entityId: settlement.id,
      groupId: settlement.groupId,
      friendId: settlement.friendId,
      metadata: {
        amount: settlement.amount,
        currency: settlement.currency,
        paymentMethod: settlement.paymentMethod,
      },
      transaction,
    });

    return settlement;
  });
};


export const getSettlementById = async (
    userId: string,
    settlementId: string,
) => {
  const settlement = await Settlement.findByPk(settlementId, {
    include: [
      {
        model: User,
        as: 'paidByUser',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'paidByFriend',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: User,
        as: 'paidToUser',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'paidToFriend',
        attributes: ['id', 'name', 'email'],
      },
    ],
  });

  if (!settlement) {
    throw new AppError('Settlement not found', 404);
  }

  if (settlement.groupId) {
    await requireExpenseGroupAccess(settlement.groupId, userId);
  } else if (settlement.friendId) {
    const friend = await Friend.findOne({
      where: {
        id: settlement.friendId,
        userId,
      },
    });

    if (!friend) {
      throw new AppError('Settlement not found', 404);
    }
  }

  return settlement;
};


interface UpdateSettlementInput {
  amount?: string;
  settlementDate?: Date;
  paymentMethod?:
    'cash' | 'upi' | 'bank_transfer' | 'card' | 'wallet' | 'other';
  notes?: string | null;
}

export const updateSettlement = async (
    userId: string,
    settlementId: string,
    data: UpdateSettlementInput,
) => {
  const settlement = await getSettlementById(
      userId,
      settlementId,
  );

  if (settlement.createdBy !== userId) {
    throw new AppError(
        'You cannot update this settlement',
        403,
    );
  }

  return sequelize.transaction(async (transaction) => {
    await settlement.update(data, {transaction});

    await createActivity({
      actorUserId: userId,
      action: 'SETTLEMENT_UPDATED',
      entityType: 'Settlement',
      entityId: settlement.id,
      groupId: settlement.groupId,
      friendId: settlement.friendId,
      metadata: {
        amount: settlement.amount,
        currency: settlement.currency,
        paymentMethod: settlement.paymentMethod,
      },
      transaction,
    });

    return settlement;
  });
};


export const deleteSettlement = async (
    userId: string,
    settlementId: string,
) => {
  const settlement = await getSettlementById(
      userId,
      settlementId,
  );

  if (settlement.createdBy !== userId) {
    throw new AppError(
        'You cannot delete this settlement',
        403,
    );
  }

  return sequelize.transaction(async (transaction) => {
    await createActivity({
      actorUserId: userId,
      action: 'SETTLEMENT_DELETED',
      entityType: 'Settlement',
      entityId: settlement.id,
      groupId: settlement.groupId,
      friendId: settlement.friendId,
      metadata: {
        amount: settlement.amount,
        currency: settlement.currency,
        paymentMethod: settlement.paymentMethod,
      },
      transaction,
    });

    await settlement.destroy({transaction});
  });
};


export const getFriendSettlementHistory = async (
    userId: string,
    friendId: string,
) => {
  const friend = await Friend.findOne({
    where: {
      id: friendId,
      userId,
      status: 'active',
    },
  });

  if (!friend) {
    throw new AppError('Friend not found', 404);
  }

  const settlements = await Settlement.findAll({
    where: {
      friendId,
      groupId: null,
    },
    include: [
      {
        model: User,
        as: 'paidByUser',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'paidByFriend',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: User,
        as: 'paidToUser',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'paidToFriend',
        attributes: ['id', 'name', 'email'],
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  return settlements;
};


export const getGroupSettlementHistory = async (
    userId: string,
    groupId: string,
) => {
  await requireExpenseGroupAccess(groupId, userId);

  const settlements = await Settlement.findAll({
    where: {
      groupId,
    },
    include: [
      {
        model: User,
        as: 'paidByUser',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'paidByFriend',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: User,
        as: 'paidToUser',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'paidToFriend',
        attributes: ['id', 'name', 'email'],
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  return settlements;
};
