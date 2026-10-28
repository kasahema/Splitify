import AppError from '../../utils/AppError.js';
import {getParticipantKey} from './expenseSplitService.js';


type ExpenseParticipant = {
  userId: string | null;
  friendId: string | null;
};

export type ExpensePayerInput = {
  userId?: string;
  friendId?: string;
  amountPaid: string;
};

export const validateExpensePayers = (
    amount: string,
    members: ExpenseParticipant[],
    payers: ExpensePayerInput[],
) => {
  if (payers.length === 0) {
    throw new AppError(
        'At least one payer is required',
        400,
    );
  }

  const memberKeys = new Set(
      members.map((member) => getParticipantKey(member)),
  );

  const seen = new Set<string>();
  let totalPaid = 0n;

  const validatedPayers = payers.map((payer) => {
    const key = getParticipantKey(payer);

    if (!memberKeys.has(key)) {
      throw new AppError(
          'Payer is not a group member',
          400,
      );
    }

    if (seen.has(key)) {
      throw new AppError(
          'Duplicate expense payer',
          400,
      );
    }

    seen.add(key);

    const amountPaid = BigInt(payer.amountPaid);

    if (amountPaid <= 0n) {
      throw new AppError(
          'Payer amount must be greater than zero',
          400,
      );
    }

    totalPaid += amountPaid;

    return {
      userId: payer.userId ?? null,
      friendId: payer.friendId ?? null,
      amountPaid: amountPaid.toString(),
    };
  });

  if (totalPaid !== BigInt(amount)) {
    throw new AppError(
        'Total amount paid must equal expense amount',
        400,
    );
  }

  return validatedPayers;
};
