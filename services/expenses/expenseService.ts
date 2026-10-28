import {Op} from 'sequelize';
import {
  ExpensePayer,
  GroupMember,
  Expense,
  ExpenseSplit,
} from '../../models/associations.js';
import AppError from '../../utils/AppError.js';
import sequelize from '../../connection/database.js';
import {
  calculateEqualSplits,
  calculateExactSplits,
  calculatePercentageSplits,
  calculateSharesSplits,
} from './expenseSplitService.js';

import {requireExpenseGroupAccess} from './expenseAccessService.js';
import {validateExpensePayers} from './expensePayerService.js';

import {
  getFriendExpenseParticipants,
  requireFriendExpenseAccess,
} from './expenseFriendAccessService.js';

import type {
  ExactSplitInput,
  PercentageSplitInput,
  SharesSplitInput,
} from './expenseSplitService.js';

import type {
  ExpensePayerInput,
} from './expensePayerService.js';

import {createActivity} from '../activityService.js';

type CreateGroupExpenseInput = {
  title: string;
  description?: string | null;
  amount: string;
  currency: string;
  expenseDate: string;
  category?:
    | 'food'
    | 'travel'
    | 'rent'
    | 'groceries'
    | 'utilities'
    | 'entertainment'
    | 'fuel'
    | 'shopping'
    | 'medical'
    | 'subscription'
    | 'other';
  splitType: 'equal' | 'exact' | 'percentage' | 'shares';
  groupId: string;
  notes?: string | null;
  payers: ExpensePayerInput[];
  splits?: Array<{
    userId?: string;
    friendId?: string;
    splitValue: string | number;
  }>;
};


const validateExpenseAmount = (amount: string) => {
  const value = BigInt(amount);

  if (value <= 0n) {
    throw new AppError('Invalid expense amount', 400);
  }

  return value;
};

export const createGroupExpense = async (
    userId: string,
    data: CreateGroupExpenseInput,
) => {
  return sequelize.transaction(async (transaction) => {
    const group = await requireExpenseGroupAccess(
        data.groupId,
        userId,
    );

    await group.reload({
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (group.status !== 'active') {
      throw new AppError('Cannot create expense in archived group', 400);
    }

    const members = await GroupMember.findAll({
      where: {
        groupId: data.groupId,
      },
      attributes: ['id', 'userId', 'friendId'],
      order: [['createdAt', 'ASC'], ['id', 'ASC']],
      transaction,
    });

    if (members.length === 0) {
      throw new AppError('Group has no members', 400);
    }

    const amount = validateExpenseAmount(data.amount);

    const validatedPayers = validateExpensePayers(
        data.amount,
        members,
        data.payers,
    );

    let calculatedSplits;

    switch (data.splitType) {
      case 'equal':
        calculatedSplits = calculateEqualSplits(
            data.amount,
            members,
        );
        break;

      case 'exact':
        calculatedSplits = calculateExactSplits(
            data.amount,
            members,
            data.splits as ExactSplitInput[],
        );
        break;

      case 'percentage':
        calculatedSplits = calculatePercentageSplits(
            data.amount,
            members,
            data.splits as PercentageSplitInput[],
        );
        break;

      case 'shares':
        calculatedSplits = calculateSharesSplits(
            data.amount,
            members,
            data.splits as SharesSplitInput[],
        );
        break;

      default:
        throw new AppError('Invalid split type', 400);
    }

    const expense = await Expense.create(
        {
          title: data.title,
          description: data.description ?? null,
          amount: amount.toString(),
          currency: data.currency,
          expenseDate: new Date(data.expenseDate),
          category: data.category,
          splitType: data.splitType,
          groupId: data.groupId,
          friendId: null,
          createdBy: userId,
          notes: data.notes ?? null,
        },
        {transaction},
    );

    await ExpensePayer.bulkCreate(
        validatedPayers.map((payer) => ({
          expenseId: expense.id,
          ...payer,
        })),
        {transaction},
    );

    await ExpenseSplit.bulkCreate(
        calculatedSplits.map((split) => ({
          expenseId: expense.id,
          ...split,
        })),
        {transaction},
    );
    await createActivity({
      actorUserId: userId,
      action: 'EXPENSE_CREATED',
      entityType: 'Expense',
      entityId: expense.id,
      groupId: data.groupId,
      metadata: {
        title: expense.title,
        amount: expense.amount,
        currency: expense.currency,
        splitType: expense.splitType,
      },
      transaction,
    });
    return expense;
  });
};


type CreateFriendExpenseInput = Omit<
  CreateGroupExpenseInput,
  'groupId'
> & {
  friendId: string;
};

export const createFriendExpense = async (
    userId: string,
    data: CreateFriendExpenseInput,
) => {
  return sequelize.transaction(async (transaction) => {
    const participants = await getFriendExpenseParticipants(
        userId,
        data.friendId,
    );

    const amount = validateExpenseAmount(data.amount);

    const validatedPayers = validateExpensePayers(
        data.amount,
        participants,
        data.payers,
    );

    let calculatedSplits;

    switch (data.splitType) {
      case 'equal':
        calculatedSplits = calculateEqualSplits(
            data.amount,
            participants,
        );
        break;

      case 'exact':
        calculatedSplits = calculateExactSplits(
            data.amount,
            participants,
            data.splits as ExactSplitInput[],
        );
        break;

      case 'percentage':
        calculatedSplits = calculatePercentageSplits(
            data.amount,
            participants,
            data.splits as PercentageSplitInput[],
        );
        break;

      case 'shares':
        calculatedSplits = calculateSharesSplits(
            data.amount,
            participants,
            data.splits as SharesSplitInput[],
        );
        break;

      default:
        throw new AppError('Invalid split type', 400);
    }

    const expense = await Expense.create({
      title: data.title,
      description: data.description ?? null,
      amount: amount.toString(),
      currency: data.currency,
      expenseDate: new Date(data.expenseDate),
      category: data.category ?? 'other',
      splitType: data.splitType,
      groupId: null,
      friendId: data.friendId,
      createdBy: userId,
      notes: data.notes ?? null,
    }, {transaction});

    await ExpensePayer.bulkCreate(
        validatedPayers.map((payer) => ({
          expenseId: expense.id,
          ...payer,
        })),
        {transaction},
    );

    await ExpenseSplit.bulkCreate(
        calculatedSplits.map((split) => ({
          expenseId: expense.id,
          ...split,
        })),
        {transaction},
    );

    await createActivity({
      actorUserId: userId,
      action: 'EXPENSE_CREATED',
      entityType: 'Expense',
      entityId: expense.id,
      friendId: data.friendId,
      metadata: {
        title: expense.title,
        amount: expense.amount,
        currency: expense.currency,
        splitType: expense.splitType,
      },
      transaction,
    });

    return expense;
  });
};


export const getExpenseById = async (
    userId: string,
    expenseId: string,
) => {
  const expense = await Expense.findByPk(expenseId);

  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  if (expense.groupId) {
    await requireExpenseGroupAccess(
        expense.groupId,
        userId,
    );
  } else if (expense.friendId) {
    await requireFriendExpenseAccess(
        userId,
        expenseId,
    );
  } else {
    throw new AppError('Invalid expense context', 400);
  }

  const payers = await ExpensePayer.findAll({
    where: {expenseId},
  });

  const splits = await ExpenseSplit.findAll({
    where: {expenseId},
  });

  return {
    ...expense.toJSON(),
    payers,
    splits,
  };
};


export const getUserExpenses = async (userId: string) => {
  const memberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
  });

  const groupIds = memberships.map(
      (membership) => membership.groupId,
  );

  const participantSplits = await ExpenseSplit.findAll({
    where: {userId},
    attributes: ['expenseId'],
  });

  const participantExpenseIds = participantSplits.map(
      (split) => split.expenseId,
  );

  const expenses = await Expense.findAll({
    where: {
      [Op.or]: [
        {
          groupId: {
            [Op.in]: groupIds,
          },
        },
        {
          friendId: {
            [Op.ne]: null,
          },
          id: {
            [Op.in]: participantExpenseIds,
          },
        },
      ],
    },
    order: [
      ['expenseDate', 'DESC'],
      ['createdAt', 'DESC'],
    ],
  });

  return expenses;
};


type UpdateExpenseInput = {
  title?: string;
  description?: string | null;
  amount?: string;
  currency?: string;
  expenseDate?: string | Date;
  category?: CreateGroupExpenseInput['category'];
  splitType?: CreateGroupExpenseInput['splitType'];
  notes?: string | null;
  payers?: ExpensePayerInput[];
  splits?: CreateGroupExpenseInput['splits'];
};

export const editExpense = async (
    userId: string,
    expenseId: string,
    data: UpdateExpenseInput,
) => {
  return sequelize.transaction(async (transaction) => {
    const expense = await Expense.findByPk(expenseId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!expense) {
      throw new AppError('Expense not found', 404);
    }

    if (expense.createdBy !== userId) {
      throw new AppError(
          'Only the expense creator can edit this expense',
          403,
      );
    }

    const financialUpdate =
      data.amount !== undefined ||
      data.currency !== undefined ||
      data.splitType !== undefined ||
      data.payers !== undefined ||
      data.splits !== undefined;

    let validatedPayers;
    let calculatedSplits;

    if (financialUpdate) {
      const amount = data.amount ?? expense.amount;
      const splitType = data.splitType ?? expense.splitType;

      validateExpenseAmount(amount);

      if (!data.payers) {
        throw new AppError(
            'Complete payer details are required for financial updates',
            400,
        );
      }

      if (splitType === 'equal') {
        if (data.splits !== undefined) {
          throw new AppError(
              'Splits must not be provided for equal splitting',
              400,
          );
        }
      } else if (!data.splits) {
        throw new AppError(
            'Complete split details are required',
            400,
        );
      }

      let participants: Array<{
        userId: string | null;
        friendId: string | null;
      }>;

      if (expense.groupId) {
        const group = await requireExpenseGroupAccess(
            expense.groupId,
            userId,
        );

        await group.reload({
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (group.status !== 'active') {
          throw new AppError(
              'Cannot edit financial details in an archived group',
              400,
          );
        }

        participants = await GroupMember.findAll({
          where: {groupId: expense.groupId},
          attributes: ['userId', 'friendId'],
          order: [
            ['createdAt', 'ASC'],
            ['id', 'ASC'],
          ],
          transaction,
        });

        if (participants.length === 0) {
          throw new AppError('Group has no members', 400);
        }
      } else if (expense.friendId) {
        participants = await getFriendExpenseParticipants(
            userId,
            expense.friendId,
        );
      } else {
        throw new AppError('Invalid expense context', 400);
      }

      validatedPayers = validateExpensePayers(
          amount,
          participants,
          data.payers,
      );

      switch (splitType) {
        case 'equal':
          calculatedSplits = calculateEqualSplits(
              amount,
              participants,
          );
          break;

        case 'exact':
          calculatedSplits = calculateExactSplits(
              amount,
              participants,
              data.splits as ExactSplitInput[],
          );
          break;

        case 'percentage':
          calculatedSplits = calculatePercentageSplits(
              amount,
              participants,
              data.splits as PercentageSplitInput[],
          );
          break;

        case 'shares':
          calculatedSplits = calculateSharesSplits(
              amount,
              participants,
              data.splits as SharesSplitInput[],
          );
          break;

        default:
          throw new AppError('Invalid split type', 400);
      }
    }

    await expense.update(
        {
          ...(data.title !== undefined && {
            title: data.title,
          }),
          ...(data.description !== undefined && {
            description: data.description,
          }),
          ...(data.amount !== undefined && {
            amount: data.amount,
          }),
          ...(data.currency !== undefined && {
            currency: data.currency,
          }),
          ...(data.expenseDate !== undefined && {
            expenseDate: new Date(data.expenseDate),
          }),
          ...(data.category !== undefined && {
            category: data.category,
          }),
          ...(data.splitType !== undefined && {
            splitType: data.splitType,
          }),
          ...(data.notes !== undefined && {
            notes: data.notes,
          }),
        },
        {transaction},
    );

    if (financialUpdate && validatedPayers && calculatedSplits) {
      await ExpensePayer.destroy({
        where: {expenseId},
        transaction,
        force: true,
      });

      await ExpenseSplit.destroy({
        where: {expenseId},
        transaction,
        force: true,
      });

      await ExpensePayer.bulkCreate(
          validatedPayers.map((payer) => ({
            expenseId,
            ...payer,
          })),
          {transaction},
      );

      await ExpenseSplit.bulkCreate(
          calculatedSplits.map((split) => ({
            expenseId,
            ...split,
          })),
          {transaction},
      );
    }

    await createActivity({
      actorUserId: userId,
      action: 'EXPENSE_UPDATED',
      entityType: 'Expense',
      entityId: expense.id,
      groupId: expense.groupId,
      friendId: expense.friendId,
      metadata: {
        title: expense.title,
        amount: expense.amount,
        currency: expense.currency,
        splitType: expense.splitType,
      },
      transaction,
    });

    return expense;
  });
};


export const deleteExpense = async (
    userId: string,
    expenseId: string,
) => {
  return sequelize.transaction(async (transaction) => {
    const expense = await Expense.findByPk(expenseId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!expense) {
      throw new AppError('Expense not found', 404);
    }

    if (expense.createdBy !== userId) {
      throw new AppError(
          'Only the expense creator can delete this expense',
          403,
      );
    }

    await createActivity({
      actorUserId: userId,
      action: 'EXPENSE_DELETED',
      entityType: 'Expense',
      entityId: expense.id,
      groupId: expense.groupId,
      friendId: expense.friendId,
      metadata: {
        title: expense.title,
        amount: expense.amount,
        currency: expense.currency,
      },
      transaction,
    });

    await expense.destroy({transaction});
  });
};
