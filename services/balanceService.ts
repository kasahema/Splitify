
import {Op} from 'sequelize';
import {
  Expense,
  ExpensePayer,
  ExpenseSplit,
  Friend,
  GroupMember,
  Settlement,
  User,
} from '../models/associations.js';
import AppError from '../utils/AppError.js';

import {requireExpenseGroupAccess} from './expenses/expenseAccessService.js';

import {calculateDebts} from './expenses/debtAllocationService.js';

type ParticipantBalance = {
  userId: string | null;
  friendId: string | null;
  totalPaid: bigint;
  totalOwed: bigint;
  settlementAdjustment: bigint;
};


export const getGroupBalances = async (
    userId: string,
    groupId: string,
) => {
  await requireExpenseGroupAccess(groupId, userId);

  const settlements = await Settlement.findAll({
    where: {groupId},
  });

  const expenses = await Expense.findAll({
    where: {groupId},
    attributes: ['id', 'currency'],
  });

  if (expenses.length === 0 && settlements.length === 0) {
    return [];
  }

  const expenseIds = expenses.map((expense) => expense.id);

  const payers = await ExpensePayer.findAll({
    where: {
      expenseId: {[Op.in]: expenseIds},
    },
  });

  const splits = await ExpenseSplit.findAll({
    where: {
      expenseId: {[Op.in]: expenseIds},
    },
  });

  const groupMembers = await GroupMember.findAll({
    where: {groupId},
  });

  const userIds = groupMembers
      .filter((member) => member.userId !== null)
      .map((member) => member.userId!);

  const friendIds = groupMembers
      .filter((member) => member.friendId !== null)
      .map((member) => member.friendId!);

  const users = await User.findAll({
    where: {
      id: {[Op.in]: userIds},
    },
  });

  const friends = await Friend.findAll({
    where: {
      id: {[Op.in]: friendIds},
    },
  });

  const participantNames = new Map<string, string>();

  for (const user of users) {
    participantNames.set(`user:${user.id}`, user.name);
  }

  for (const friend of friends) {
    participantNames.set(`friend:${friend.id}`, friend.name!);
  }


  const results = [];

  const currencies = [...new Set([
    ...expenses.map((expense) => expense.currency),
    ...settlements.map((settlement) => settlement.currency),
  ])];

  for (const currency of currencies) {
    const currencyExpenseIds = new Set(
        expenses
            .filter((expense) => expense.currency === currency)
            .map((expense) => expense.id),
    );

    const currencyPayers = payers.filter(
        (payer) => currencyExpenseIds.has(payer.expenseId),
    );

    const currencySplits = splits.filter(
        (split) => currencyExpenseIds.has(split.expenseId),
    );

    const balances = new Map<string, ParticipantBalance>();

    const getBalance = (
        participantUserId: string | null,
        participantFriendId: string | null,
    ) => {
      const key = participantUserId ?
        `user:${participantUserId}` :
        `friend:${participantFriendId}`;

      if (!balances.has(key)) {
        balances.set(key, {
          userId: participantUserId,
          friendId: participantFriendId,
          totalPaid: 0n,
          totalOwed: 0n,
          settlementAdjustment: 0n,
        });
      }

      return balances.get(key)!;
    };

    for (const payer of currencyPayers) {
      const balance = getBalance(
          payer.userId,
          payer.friendId,
      );

      balance.totalPaid += BigInt(payer.amountPaid);
    }

    for (const split of currencySplits) {
      const balance = getBalance(
          split.userId,
          split.friendId,
      );

      balance.totalOwed += BigInt(split.amountOwed);
    }

    const currencySettlements = settlements.filter(
        (settlement) => settlement.currency === currency,
    );

    for (const settlement of currencySettlements) {
      const payerBalance = getBalance(
          settlement.paidByUserId,
          settlement.paidByFriendId,
      );

      const recipientBalance = getBalance(
          settlement.paidToUserId,
          settlement.paidToFriendId,
      );

      const amount = BigInt(settlement.amount);

      payerBalance.settlementAdjustment += amount;
      recipientBalance.settlementAdjustment -= amount;
    }

    const debts = calculateDebts(
        Array.from(balances.values()).map((balance) => ({
          userId: balance.userId,
          friendId: balance.friendId,
          amount: (
            balance.totalPaid + balance.settlementAdjustment
          ).toString(),
        })),
        Array.from(balances.values()).map((balance) => ({
          userId: balance.userId,
          friendId: balance.friendId,
          amount: balance.totalOwed.toString(),
        })),
    );

    results.push({
      groupId,
      currency,

      members: Array.from(balances.values()).map((balance) => {
        const key = balance.userId ?
      `user:${balance.userId}` :
      `friend:${balance.friendId}`;

        return {
          id: balance.userId ?? balance.friendId,
          name: participantNames.get(key) ?? 'Unknown',
          totalPaid: balance.totalPaid.toString(),
          totalOwed: balance.totalOwed.toString(),
          netBalance: (
            balance.totalPaid - balance.totalOwed + balance.settlementAdjustment
          ).toString(),
        };
      }),

      debts: debts.map((debt) => ({
        from: {
          id: debt.from.split(':').slice(1).join(':'),
          name: participantNames.get(debt.from) ?? 'Unknown',
        },
        to: {
          id: debt.to.split(':').slice(1).join(':'),
          name: participantNames.get(debt.to) ?? 'Unknown',
        },
        amount: debt.amount,
      })),
    });
  }

  return results;
};


export const getFriendBalances = async (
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

  const friendParticipant = friend.friendUserId ?
    {userId: friend.friendUserId, friendId: null} :
    {userId: null, friendId: friend.id};

  const myMemberships = await GroupMember.findAll({
    where: {userId},
  });

  const friendMemberships = await GroupMember.findAll({
    where: friend.friendUserId ?
      {userId: friend.friendUserId} :
      {friendId: friend.id},
  });

  const myGroupIds = new Set(
      myMemberships.map((member) => member.groupId),
  );

  const sharedGroupIds = friendMemberships
      .filter((member) => myGroupIds.has(member.groupId))
      .map((member) => member.groupId);

  const expenseConditions: (
    {friendId: string; groupId:null}
    | {groupId: {[Op.in]: string[]}}
  )[] = [
    {
      friendId: friend.id,
      groupId: null,
    },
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
    attributes: ['id', 'groupId', 'currency'],
  });

  const expenseIds = expenses.map((expense) => expense.id);

  const results = new Map<string, {
    directExpenseBalance: bigint;
    groupExpenseBalance: bigint;
    settlementAdjustment: bigint;
  }>();

  const ensureCurrency = (currency: string) => {
    if (!results.has(currency)) {
      results.set(currency, {
        directExpenseBalance: 0n,
        groupExpenseBalance: 0n,
        settlementAdjustment: 0n,
      });
    }

    return results.get(currency)!;
  };

  const myKey = `user:${userId}`;

  const friendKey = friendParticipant.userId ?
    `user:${friendParticipant.userId}` :
    `friend:${friendParticipant.friendId}`;

  if (expenseIds.length > 0) {
    const payers = await ExpensePayer.findAll({
      where: {
        expenseId: {[Op.in]: expenseIds},
      },
    });

    const splits = await ExpenseSplit.findAll({
      where: {
        expenseId: {[Op.in]: expenseIds},
      },
    });

    for (const expense of expenses) {
      const expensePayers = payers.filter(
          (payer) => payer.expenseId === expense.id,
      );

      const expenseSplits = splits.filter(
          (split) => split.expenseId === expense.id,
      );

      const debts = calculateDebts(
          expensePayers.map((payer) => ({
            userId: payer.userId,
            friendId: payer.friendId,
            amount: payer.amountPaid,
          })),
          expenseSplits.map((split) => ({
            userId: split.userId,
            friendId: split.friendId,
            amount: split.amountOwed,
          })),
      );

      let pairBalance = 0n;

      for (const debt of debts) {
        if (debt.from === friendKey && debt.to === myKey) {
          pairBalance += BigInt(debt.amount);
        }

        if (debt.from === myKey && debt.to === friendKey) {
          pairBalance -= BigInt(debt.amount);
        }
      }

      const balance = ensureCurrency(expense.currency);

      if (expense.groupId) {
        balance.groupExpenseBalance += pairBalance;
      } else {
        balance.directExpenseBalance += pairBalance;
      }
    }
  }

  const settlementConditions: (
    {friendId: string; groupId: null}
  | {groupId: {[Op.in]: string[]}}
  )[] = [
    {
      friendId: friend.id,
      groupId: null,
    },
  ];

  if (sharedGroupIds.length > 0) {
    settlementConditions.push({
      groupId: {[Op.in]: sharedGroupIds},
    });
  }


  const settlements = await Settlement.findAll({
    where: {
      [Op.or]: settlementConditions,
    },
  });

  for (const settlement of settlements) {
    const amount = BigInt(settlement.amount);

    const payerKey = settlement.paidByUserId ?
    `user:${settlement.paidByUserId}` :
    settlement.paidByFriendId ?
      `friend:${settlement.paidByFriendId}` :
      null;

    const recipientKey = settlement.paidToUserId ?
    `user:${settlement.paidToUserId}` :
    settlement.paidToFriendId ?
      `friend:${settlement.paidToFriendId}` :
      null;

    const friendPaidYou =
    payerKey === friendKey && recipientKey === myKey;

    const youPaidFriend =
    payerKey === myKey && recipientKey === friendKey;

    if (!friendPaidYou && !youPaidFriend) {
      continue;
    }

    const balance = ensureCurrency(settlement.currency);

    if (friendPaidYou) {
      balance.settlementAdjustment -= amount;
    } else {
      balance.settlementAdjustment += amount;
    }
  }


  return Array.from(results.entries()).map(
      ([currency, balance]) => ({
        friendId,
        currency,
        directExpenseBalance:
        balance.directExpenseBalance.toString(),
        groupExpenseBalance:
        balance.groupExpenseBalance.toString(),
        settlementAdjustment:
        balance.settlementAdjustment.toString(),
        netBalance: (
          balance.directExpenseBalance +
        balance.groupExpenseBalance +
        balance.settlementAdjustment
        ).toString(),
      }),
  );
};


export const getOverallBalances = async (userId: string) => {
  const memberships = await GroupMember.findAll({
    where: {userId},
    attributes: ['groupId'],
  });

  const groupIds = [
    ...new Set(memberships.map((member) => member.groupId)),
  ];

  const friends = await Friend.findAll({
    where: {
      userId,
      status: 'active',
    },
    attributes: ['id'],
  });

  const friendIds = friends.map((friend) => friend.id);

  if (groupIds.length === 0 && friendIds.length === 0) {
    return [];
  }

  const expenses = await Expense.findAll({
    where: {
      [Op.or]: [
        {groupId: {[Op.in]: groupIds}},
        {
          friendId: {[Op.in]: friendIds},
          groupId: null,
        },
      ],
    },
    attributes: ['id', 'currency'],
  });

  const expenseIds = expenses.map((expense) => expense.id);

  const settlements = await Settlement.findAll({
    where: {
      [Op.or]: [
        {groupId: {[Op.in]: groupIds}},
        {
          friendId: {[Op.in]: friendIds},
          groupId: null,
        },
      ],
    },
  });

  if (expenseIds.length === 0 && settlements.length === 0) {
    return [];
  }

  const payers = expenseIds.length > 0 ?
    await ExpensePayer.findAll({
      where: {expenseId: {[Op.in]: expenseIds}},
    }) :
    [];

  const splits = expenseIds.length > 0 ?
    await ExpenseSplit.findAll({
      where: {expenseId: {[Op.in]: expenseIds}},
    }) :
    [];


  const participantFriendIds = [
    ...new Set([
      ...payers
          .map((payer) => payer.friendId)
          .filter((id): id is string => id !== null),
      ...splits
          .map((split) => split.friendId)
          .filter((id): id is string => id !== null),
      ...settlements.flatMap((settlement) => [
        settlement.paidByFriendId,
        settlement.paidToFriendId,
      ]).filter((id): id is string => id !== null),
    ]),
  ];

  const participantFriends = participantFriendIds.length > 0 ?
    await Friend.findAll({
      where: {id: {[Op.in]: participantFriendIds}},
      attributes: ['id', 'friendUserId'],
    }) :
    [];

  const registeredUserByFriend = new Map<string, string>();

  for (const friend of participantFriends) {
    if (friend.friendUserId) {
      registeredUserByFriend.set(friend.id, friend.friendUserId);
    }
  }

  const getParticipantKey = (
      participantUserId: string | null,
      participantFriendId: string | null,
  ): string => {
    if (participantUserId) {
      return `user:${participantUserId}`;
    }

    if (participantFriendId) {
      const registeredUserId = registeredUserByFriend.get(
          participantFriendId,
      );

      return registeredUserId ?
        `user:${registeredUserId}` :
        `friend:${participantFriendId}`;
    }

    throw new Error('Invalid participant');
  };

  const balancesByCurrency = new Map<
    string,
    Map<string, bigint>
  >();

  const addBalance = (
      currency: string,
      participantKey: string,
      amount: bigint,
  ) => {
    if (!balancesByCurrency.has(currency)) {
      balancesByCurrency.set(currency, new Map<string, bigint>());
    }

    const balances = balancesByCurrency.get(currency)!;

    balances.set(
        participantKey,
        (balances.get(participantKey) ?? 0n) + amount,
    );
  };

  const expenseCurrencyById = new Map(
      expenses.map((expense) => [expense.id, expense.currency]),
  );

  for (const payer of payers) {
    const currency = expenseCurrencyById.get(payer.expenseId);

    if (!currency) {
      continue;
    }

    addBalance(
        currency,
        getParticipantKey(payer.userId, payer.friendId),
        BigInt(payer.amountPaid),
    );
  }

  for (const split of splits) {
    const currency = expenseCurrencyById.get(split.expenseId);

    if (!currency) {
      continue;
    }

    addBalance(
        currency,
        getParticipantKey(split.userId, split.friendId),
        -BigInt(split.amountOwed),
    );
  }

  for (const settlement of settlements) {
    const amount = BigInt(settlement.amount);

    addBalance(
        settlement.currency,
        getParticipantKey(
            settlement.paidByUserId,
            settlement.paidByFriendId,
        ),
        amount,
    );

    addBalance(
        settlement.currency,
        getParticipantKey(
            settlement.paidToUserId,
            settlement.paidToFriendId,
        ),
        -amount,
    );
  }

  const userKey = `user:${userId}`;
  const results = [];

  for (const [currency, participantBalances] of balancesByCurrency) {
    const creditors = Array.from(participantBalances.entries())
        .filter(([, amount]) => amount > 0n)
        .map(([key, amount]) => ({
          userId: key.startsWith('user:') ? key.slice(5) : null,
          friendId: key.startsWith('friend:') ? key.slice(7) : null,
          amount: amount.toString(),
        }));

    const debtors = Array.from(participantBalances.entries())
        .filter(([, amount]) => amount < 0n)
        .map(([key, amount]) => ({
          userId: key.startsWith('user:') ? key.slice(5) : null,
          friendId: key.startsWith('friend:') ? key.slice(7) : null,
          amount: (-amount).toString(),
        }));

    const debts = calculateDebts(creditors, debtors);

    let totalOwedToYou = 0n;
    let totalYouOwe = 0n;

    for (const debt of debts) {
      if (debt.to === userKey) {
        totalOwedToYou += BigInt(debt.amount);
      }

      if (debt.from === userKey) {
        totalYouOwe += BigInt(debt.amount);
      }
    }

    results.push({
      currency,
      totalOwedToYou: totalOwedToYou.toString(),
      totalYouOwe: totalYouOwe.toString(),
      netBalance: (
        totalOwedToYou - totalYouOwe
      ).toString(),
    });
  }

  return results;
};
