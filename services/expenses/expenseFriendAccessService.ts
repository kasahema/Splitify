import {Friend, ExpenseSplit} from '../../models/associations.js';
import AppError from '../../utils/AppError.js';

export const getFriendExpenseParticipants = async (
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

  if (friend.friendUserId === userId) {
    throw new AppError(
        'You cannot create an expense with yourself',
        400,
    );
  }

  const participants = [
    {
      userId,
      friendId: null,
    },
    {
      userId: friend.friendUserId ?? null,
      friendId: friend.friendUserId ? null : friend.id,
    },
  ];

  return participants;
};


export const requireFriendExpenseAccess = async (
    userId: string,
    expenseId: string,
) => {
  const participant = await ExpenseSplit.findOne({
    where: {
      expenseId,
      userId,
    },
  });

  if (!participant) {
    throw new AppError(
        'You do not have access to this expense',
        403,
    );
  }
};
