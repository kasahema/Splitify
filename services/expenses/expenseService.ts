import {Op} from 'sequelize';
import {
  ExpensePayer,
  GroupMember,
  Expense,
  ExpenseSplit,
  Friend,
  Group,
  User,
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
import {createBulkNotifications} from '../notificationService.js';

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
  receiptUrl?: string | null;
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

type NotificationParticipant = {
  userId?: string | null;
};

const getNotificationRecipientIds = (
    participants: NotificationParticipant[],
    actorUserId: string,
): string[] => {
  return [
    ...new Set(
        participants
            .map((participant) => participant.userId)
            .filter(
                (id): id is string =>
                  typeof id === 'string' && id !== actorUserId,
            ),
    ),
  ];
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
          receiptUrl: data.receiptUrl || null,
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
    const notificationUserIds = getNotificationRecipientIds(
        [
          ...validatedPayers,
          ...calculatedSplits,
        ],
        userId,
    );

    const creator = await User.findByPk(userId, {
      attributes: ['name'],
      transaction,
    });

    await createBulkNotifications(
        notificationUserIds,
        {
          name: 'New expense',
          message: `${creator?.name} added a new expense : ${expense.title}.`,
          type: 'expense_created',
        },
        transaction,
    );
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
      receiptUrl: data.receiptUrl || null,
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
    const notificationUserIds = getNotificationRecipientIds(
        [
          ...validatedPayers,
          ...calculatedSplits,
        ],
        userId,
    );
    const creator = await User.findByPk(userId, {
      attributes: ['name'],
      transaction,
    });

    await createBulkNotifications(
        notificationUserIds,
        {
          name: 'New expense',
          message: `${creator?.name} added a new expense: ${expense.title}.`,
          type: 'expense_created',
        },
        transaction,
    );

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
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'friend',
        attributes: ['id', 'name', 'email'],
      },
    ],
  });

  const splits = await ExpenseSplit.findAll({
    where: {expenseId},
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email'],
      },
      {
        model: Friend,
        as: 'friend',
        attributes: ['id', 'name', 'email'],
      },
    ],
  });

  return {
    ...expense.toJSON(),
    payers,
    splits,
  };
};


type GetUserExpensesFilters = {
  search?: string;
  startDate?: string;
  endDate?: string;
  groupId?: string;
  friendId?: string;
  category?: string;
  currency?: string;
  minAmount?: string;
  maxAmount?: string;
  paidBy?: string;
  sortBy?: 'expenseDate' | 'createdAt' | 'amount' | 'title';
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
};

export const getUserExpenses = async (
    userId: string,
    filters: GetUserExpensesFilters = {},
) => {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 10));
  const offset = (page - 1) * limit;

  const memberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
    raw: true,
  });

  const groupIds = memberships.map(
      (membership) => membership.groupId,
  );

  const participantSplits = await ExpenseSplit.findAll({
    where: {userId},
    attributes: ['expenseId'],
    raw: true,
  });

  const participantExpenseIds = participantSplits.map(
      (split) => split.expenseId,
  );

  const accessConditions: Record<string, unknown>[] = [];

  if (groupIds.length > 0) {
    accessConditions.push({
      groupId: {[Op.in]: groupIds},
    });
  }

  if (participantExpenseIds.length > 0) {
    accessConditions.push({
      friendId: {[Op.ne]: null},
      id: {[Op.in]: participantExpenseIds},
    });
  }

  if (accessConditions.length === 0) {
    return {
      expenses: [],
      pagination: {
        page,
        limit,
        totalItems: 0,
        totalPages: 0,
      },
    };
  }

  const conditions: Record<string, unknown>[] = [
    {[Op.or]: accessConditions},
  ];

  if (filters.search) {
    conditions.push({
      [Op.or]: [
        {title: {[Op.iLike]: `%${filters.search}%`}},
        {description: {[Op.iLike]: `%${filters.search}%`}},
      ],
    });
  }

  if (filters.startDate || filters.endDate) {
    const dateFilter: Record<symbol, Date> = {};

    if (filters.startDate) {
      dateFilter[Op.gte] = new Date(filters.startDate);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setUTCHours(23, 59, 59, 999);
      dateFilter[Op.lte] = endDate;
    }

    conditions.push({expenseDate: dateFilter});
  }

  if (filters.groupId) {
    conditions.push({groupId: filters.groupId});
  }

  if (filters.friendId) {
    conditions.push({friendId: filters.friendId});
  }

  if (filters.category) {
    conditions.push({category: filters.category});
  }

  if (filters.currency) {
    conditions.push({currency: filters.currency});
  }

  if (
    filters.minAmount !== undefined ||
    filters.maxAmount !== undefined
  ) {
    const amountFilter: Record<symbol, string> = {};

    if (filters.minAmount !== undefined) {
      amountFilter[Op.gte] = filters.minAmount;
    }

    if (filters.maxAmount !== undefined) {
      amountFilter[Op.lte] = filters.maxAmount;
    }

    conditions.push({amount: amountFilter});
  }

  if (filters.paidBy) {
    const payerRecords = await ExpensePayer.findAll({
      where: {userId: filters.paidBy},
      attributes: ['expenseId'],
      raw: true,
    });

    const payerExpenseIds = payerRecords.map(
        (payer) => payer.expenseId,
    );

    if (payerExpenseIds.length === 0) {
      return {
        expenses: [],
        pagination: {
          page,
          limit,
          totalItems: 0,
          totalPages: 0,
        },
      };
    }

    conditions.push({
      id: {[Op.in]: payerExpenseIds},
    });
  }

  const allowedSortFields = [
    'expenseDate',
    'createdAt',
    'amount',
    'title',
  ] as const;

  const sortBy = allowedSortFields.includes(
      filters.sortBy ?? 'expenseDate',
  ) ?
    filters.sortBy ?? 'expenseDate' :
    'expenseDate';

  const sortOrder =
    filters.sortOrder === 'ASC' ? 'ASC' : 'DESC';

  const {count, rows} = await Expense.findAndCountAll({
    where: {[Op.and]: conditions},
    order: [
      [sortBy, sortOrder],
      ['createdAt', 'DESC'],
    ],
    limit,
    offset,
  });

  return {
    expenses: rows,
    pagination: {
      page,
      limit,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};


type UpdateExpenseInput = {
  title?: string;
  description?: string | null;
  amount?: string;
  expenseDate?: string | Date;
  category?: CreateGroupExpenseInput['category'];
  splitType?: CreateGroupExpenseInput['splitType'];
  receiptUrl?: string | null;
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

    const existingPayers = await ExpensePayer.findAll({
      where: {expenseId},
      attributes: ['userId'],
      transaction,
    });

    const existingSplits = await ExpenseSplit.findAll({
      where: {expenseId},
      attributes: ['userId'],
      transaction,
    });

    const financialUpdate =
      data.amount !== undefined ||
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
          ...(data.expenseDate !== undefined && {
            expenseDate: new Date(data.expenseDate),
          }),
          ...(data.receiptUrl !== undefined && {
            receiptUrl: data.receiptUrl || null,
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
    const notificationParticipants = [
      ...existingPayers.map((payer) => ({
        userId: payer.userId,
      })),

      ...existingSplits.map((split) => ({
        userId: split.userId,
      })),

      ...(financialUpdate ?
    [
      ...(validatedPayers ?? []),
      ...(calculatedSplits ?? []),
    ] :
    []),
    ];

    const notificationUserIds = getNotificationRecipientIds(
        notificationParticipants,
        userId,
    );

    const creator = await User.findByPk(userId, {
      attributes: ['name'],
      transaction,
    });

    await createBulkNotifications(
        notificationUserIds,
        {
          name: 'Expense updated',
          message: `The expense ${expense.title}
           was updated by ${creator?.name}.`,
          type: 'expense_updated',
        },
        transaction,
    );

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
    const payers = await ExpensePayer.findAll({
      where: {expenseId},
      attributes: ['userId'],
      transaction,
    });

    const splits = await ExpenseSplit.findAll({
      where: {expenseId},
      attributes: ['userId'],
      transaction,
    });

    const notificationUserIds = getNotificationRecipientIds(
        [
          ...payers.map((payer) => ({
            userId: payer.userId,
          })),
          ...splits.map((split) => ({
            userId: split.userId,
          })),
        ],
        userId,
    );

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
    const creator = await User.findByPk(userId, {
      attributes: ['name'],
      transaction,
    });
    await createBulkNotifications(
        notificationUserIds,
        {
          name: 'Expense deleted',
          message: `The expense "${expense.title}"
           was deleted by ${creator?.name}.`,
          type: 'expense_deleted',
        },
        transaction,
    );

    await expense.destroy({transaction});
  });
};


type FriendExpenseHistoryOptions = {
  page?: number;
  limit?: number;
};

export const getFriendExpenseHistory = async (
    userId: string,
    friendId: string,
    options: FriendExpenseHistoryOptions = {},
) => {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(100, Math.max(1, options.limit ?? 10));
  const offset = (page - 1) * limit;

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

  const userMemberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
    raw: true,
  });

  const friendMemberships = await GroupMember.findAll({
    where: {
      [Op.or]: [
        {friendId},
        ...(friend.friendUserId ?
          [{userId: friend.friendUserId}] :
          []),
      ],
    },
    attributes: ['groupId'],
    raw: true,
  });

  const userGroupIds = new Set(
      userMemberships.map((membership) => String(membership.groupId)),
  );

  const sharedGroupIds = [
    ...new Set(
        friendMemberships
            .filter((membership) =>
              userGroupIds.has(String(membership.groupId)),
            )
            .map((membership) => membership.groupId),
    ),
  ];

  const expenseConditions: Record<string, unknown>[] = [
    {friendId},
  ];

  if (sharedGroupIds.length > 0) {
    expenseConditions.push({
      groupId: {[Op.in]: sharedGroupIds},
    });
  }

  const expenses = await Expense.findAll({
    where: {
      [Op.or]: expenseConditions,
    },
    include: [
      {
        model: ExpensePayer,
        as: 'payers',
        required: false,
      },
      {
        model: ExpenseSplit,
        as: 'splits',
        required: false,
      },
    ],
    order: [
      ['expenseDate', 'DESC'],
      ['createdAt', 'DESC'],
    ],
  });

  const history = expenses.filter((expense) => {
    const payers = (
      expense.get('payers') as InstanceType<typeof ExpensePayer>[]
    ) ?? [];

    const splits = (
      expense.get('splits') as InstanceType<typeof ExpenseSplit>[]
    ) ?? [];

    const participants = [
      ...payers.map((payer) => ({
        userId: payer.userId ? String(payer.userId) : null,
        friendId: payer.friendId ? String(payer.friendId) : null,
      })),
      ...splits.map((split) => ({
        userId: split.userId ? String(split.userId) : null,
        friendId: split.friendId ? String(split.friendId) : null,
      })),
    ];

    const currentUserIsParticipant = participants.some(
        (participant) => participant.userId === String(userId),
    );

    const friendIsParticipant = participants.some(
        (participant) =>
          participant.friendId === String(friendId) ||
        (
          !!friend.friendUserId &&
          participant.userId === String(friend.friendUserId)
        ),
    );

    return currentUserIsParticipant && friendIsParticipant;
  });

  const expenseGroupIds = [
    ...new Set(
        history
            .map((expense) => expense.groupId)
            .filter((groupId): groupId is string => groupId !== null),
    ),
  ];

  const groups = expenseGroupIds.length > 0 ?
    await Group.findAll({
      where: {
        id: {[Op.in]: expenseGroupIds},
      },
      attributes: ['id', 'name'],
    }) :
    [];

  const groupNames = new Map(
      groups.map((group) => [String(group.id), group.name]),
  );

  const items = history
      .slice(offset, offset + limit)
      .map((expense) => ({
        id: expense.id,
        title: expense.title,
        description: expense.description,
        amount: expense.amount,
        currency: expense.currency,
        expenseDate: expense.expenseDate,
        category: expense.category,
        splitType: expense.splitType,
        receiptUrl: expense.receiptUrl,
        context: expense.groupId ? 'group' : 'friend',
        groupId: expense.groupId,
        groupName: expense.groupId ?
        groupNames.get(String(expense.groupId)) ?? null :
        null,
      }));

  return {
    Expenses: items,
    pagination: {
      page,
      limit,
      totalItems: history.length,
      totalPages: Math.ceil(history.length / limit),
    },
  };
};


type GroupExpenseHistoryOptions = {
  page?: number;
  limit?: number;
};

export const getGroupExpenseHistory = async (
    userId: string,
    groupId: string,
    options: GroupExpenseHistoryOptions = {},
) => {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(100, Math.max(1, options.limit ?? 10));
  const offset = (page - 1) * limit;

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
    throw new AppError('You do not have access to this group', 403);
  }

  const {count, rows} = await Expense.findAndCountAll({
    where: {
      groupId,
    },
    attributes: [
      'id',
      'title',
      'description',
      'amount',
      'currency',
      'expenseDate',
      'category',
      'splitType',
      'groupId',
      'createdAt',
    ],
    order: [
      ['expenseDate', 'DESC'],
      ['createdAt', 'DESC'],
    ],
    limit,
    offset,
  });

  const expenses = rows.map((expense) => ({
    id: expense.id,
    title: expense.title,
    description: expense.description,
    amount: expense.amount,
    currency: expense.currency,
    expenseDate: expense.expenseDate,
    category: expense.category,
    receiptUrl: expense.receiptUrl,
    splitType: expense.splitType,
    groupId: expense.groupId,
    groupName: group.name,
  }));

  return {
    expenses,
    pagination: {
      page,
      limit,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};
