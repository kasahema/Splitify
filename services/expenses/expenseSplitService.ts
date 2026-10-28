import AppError from '../../utils/AppError.js';

export const calculateEqualSplits = (
    amount: string,
    members: Array<{
      userId: string | null;
      friendId: string | null;
    }>,
) => {
  if (members.length === 0) {
    throw new AppError('Cannot split an expense without members', 400);
  }

  const totalAmount = BigInt(amount);

  if (totalAmount <= 0n) {
    throw new AppError('Expense amount must be positive', 400);
  }

  const memberCount = BigInt(members.length);

  const baseAmount = totalAmount / memberCount;
  const remainder = totalAmount % memberCount;

  return members.map((member, index) => {
    const extraAmount = BigInt(index) < remainder ? 1n : 0n;

    return {
      userId: member.userId,
      friendId: member.friendId,
      amountOwed: (baseAmount + extraAmount).toString(),
      splitValue: null,
    };
  });
};


type ExpenseParticipant = {
  userId: string | null;
  friendId: string | null;
};

export type ExactSplitInput = {
  userId?: string;
  friendId?: string;
  splitValue: string;
};

export const getParticipantKey = (
    participant: {
      userId?: string | null;
      friendId?: string | null;
    },
): string => {
  if (participant.userId) {
    return `user:${participant.userId}`;
  }

  if (participant.friendId) {
    return `friend:${participant.friendId}`;
  }

  throw new AppError('Invalid expense participant', 400);
};


export const calculateExactSplits = (
    amount: string,
    members: ExpenseParticipant[],
    splits: ExactSplitInput[],
) => {
  if (members.length === 0 || splits.length !== members.length) {
    throw new AppError(
        'Exact splits must include every group member',
        400,
    );
  }

  const memberKeys = new Set(
      members.map((member) => getParticipantKey(member)),
  );

  const seen = new Set<string>();
  let totalOwed = 0n;

  const calculatedSplits = splits.map((split) => {
    const key = getParticipantKey(split);

    if (!memberKeys.has(key)) {
      throw new AppError(
          'Split participant is not a group member',
          400,
      );
    }

    if (seen.has(key)) {
      throw new AppError(
          'Duplicate split participant',
          400,
      );
    }

    seen.add(key);

    const amountOwed = BigInt(split.splitValue);

    if (amountOwed < 0n) {
      throw new AppError(
          'Split amount cannot be negative',
          400,
      );
    }

    totalOwed += amountOwed;

    return {
      userId: split.userId ?? null,
      friendId: split.friendId ?? null,
      amountOwed: amountOwed.toString(),
      splitValue: split.splitValue,
    };
  });

  if (totalOwed !== BigInt(amount)) {
    throw new AppError(
        'Total split amount must equal expense amount',
        400,
    );
  }

  return calculatedSplits;
};


export type PercentageSplitInput = {
  userId?: string;
  friendId?: string;
  splitValue: number;
};

export const calculatePercentageSplits = (
    amount: string,
    members: ExpenseParticipant[],
    splits: PercentageSplitInput[],
) => {
  if (members.length === 0 || splits.length !== members.length) {
    throw new AppError(
        'Percentage splits must include every group member',
        400,
    );
  }

  const memberKeys = new Set(
      members.map((member) => getParticipantKey(member)),
  );

  const seen = new Set<string>();

  const scale = 1000000n;
  const hundredPercent = 100n * scale;

  let totalPercentage = 0n;

  const validatedSplits = splits.map((split) => {
    const key = getParticipantKey(split);

    if (!memberKeys.has(key)) {
      throw new AppError(
          'Split participant is not a group member',
          400,
      );
    }

    if (seen.has(key)) {
      throw new AppError('Duplicate split participant', 400);
    }

    seen.add(key);

    if (
      !Number.isFinite(split.splitValue) ||
      split.splitValue < 0 ||
      split.splitValue > 100
    ) {
      throw new AppError('Invalid split percentage', 400);
    }

    const percentageText = split.splitValue.toString();

    if (!/^\d+(\.\d{1,6})?$/.test(percentageText)) {
      throw new AppError(
          'Percentage can have at most 6 decimal places',
          400,
      );
    }

    const [whole, fraction = ''] = percentageText.split('.');

    const percentageUnits = BigInt(whole) * scale +
        BigInt(fraction.padEnd(6, '0') || '0');

    totalPercentage += percentageUnits;

    return {
      userId: split.userId ?? null,
      friendId: split.friendId ?? null,
      percentageUnits,
      splitValue: percentageText,
    };
  });

  if (totalPercentage !== hundredPercent) {
    throw new AppError(
        'Total split percentage must equal 100%',
        400,
    );
  }

  const totalAmount = BigInt(amount);

  const calculatedSplits = validatedSplits.map((split) => {
    const product = totalAmount * split.percentageUnits;

    return {
      userId: split.userId,
      friendId: split.friendId,
      splitValue: split.splitValue,
      amountOwed: product / hundredPercent,
      remainder: product % hundredPercent,
    };
  });

  const allocatedAmount = calculatedSplits.reduce(
      (sum, split) => sum + split.amountOwed,
      0n,
  );

  let remaining = totalAmount - allocatedAmount;

  const remainderOrder = calculatedSplits
      .map((split, index) => ({
        index,
        remainder: split.remainder,
      }))
      .sort((a, b) => {
        if (a.remainder === b.remainder) {
          return a.index - b.index;
        }

        return a.remainder > b.remainder ? -1 : 1;
      });

  for (const item of remainderOrder) {
    if (remaining === 0n) {
      break;
    }

    calculatedSplits[item.index]!.amountOwed += 1n;
    remaining -= 1n;
  }

  return calculatedSplits.map((split) => ({
    userId: split.userId,
    friendId: split.friendId,
    amountOwed: split.amountOwed.toString(),
    splitValue: split.splitValue,
  }));
};


export type SharesSplitInput = {
  userId?: string;
  friendId?: string;
  splitValue: number;
};

export const calculateSharesSplits = (
    amount: string,
    members: ExpenseParticipant[],
    splits: SharesSplitInput[],
) => {
  if (members.length === 0 || splits.length !== members.length) {
    throw new AppError(
        'Shares splits must include every group member',
        400,
    );
  }

  const memberKeys = new Set(
      members.map((member) => getParticipantKey(member)),
  );

  const seen = new Set<string>();

  const validatedSplits = splits.map((split) => {
    const key = getParticipantKey(split);

    if (!memberKeys.has(key)) {
      throw new AppError(
          'Split participant is not a group member',
          400,
      );
    }

    if (seen.has(key)) {
      throw new AppError('Duplicate split participant', 400);
    }

    seen.add(key);

    if (
      !Number.isSafeInteger(split.splitValue) ||
      split.splitValue < 0
    ) {
      throw new AppError('Invalid number of shares', 400);
    }

    return {
      userId: split.userId ?? null,
      friendId: split.friendId ?? null,
      shares: BigInt(split.splitValue),
      splitValue: split.splitValue.toString(),
    };
  });

  const totalShares = validatedSplits.reduce(
      (sum, split) => sum + split.shares,
      0n,
  );

  if (totalShares === 0n) {
    throw new AppError(
        'Total shares must be greater than zero',
        400,
    );
  }

  const totalAmount = BigInt(amount);

  const calculatedSplits = validatedSplits.map((split) => {
    const product = totalAmount * split.shares;

    return {
      userId: split.userId,
      friendId: split.friendId,
      splitValue: split.splitValue,
      amountOwed: product / totalShares,
      remainder: product % totalShares,
    };
  });

  const allocatedAmount = calculatedSplits.reduce(
      (sum, split) => sum + split.amountOwed,
      0n,
  );

  let remaining = totalAmount - allocatedAmount;

  const remainderOrder = calculatedSplits
      .map((split, index) => ({
        index,
        remainder: split.remainder,
      }))
      .sort((a, b) => {
        if (a.remainder === b.remainder) {
          return a.index - b.index;
        }

        return a.remainder > b.remainder ? -1 : 1;
      });

  for (const item of remainderOrder) {
    if (remaining === 0n) {
      break;
    }

    calculatedSplits[item.index]!.amountOwed += 1n;
    remaining -= 1n;
  }

  return calculatedSplits.map((split) => ({
    userId: split.userId,
    friendId: split.friendId,
    amountOwed: split.amountOwed.toString(),
    splitValue: split.splitValue,
  }));
};
