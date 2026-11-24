
import AppError from '../../utils/AppError.js';

type ParticipantAmount = {
  userId: string | null;
  friendId: string | null;
  amount: string;
};

type Debt = {
  from: string;
  to: string;
  amount: string;
};

const getParticipantKey = (
    participant: {
    userId: string | null;
    friendId: string | null;
  },
): string => {
  const hasUserId = Boolean(participant.userId);
  const hasFriendId = Boolean(participant.friendId);

  if (hasUserId === hasFriendId) {
    throw new AppError(
        'Participant must have exactly one identity',
        400,
    );
  }

  return hasUserId ?
    `user:${participant.userId}` :
    `friend:${participant.friendId}`;
};

export const calculateDebts = (
    payers: ParticipantAmount[],
    splits: ParticipantAmount[],
): Debt[] => {
  const balances = new Map<string, bigint>();

  for (const payer of payers) {
    const key = getParticipantKey(payer);

    balances.set(
        key,
        (balances.get(key) ?? 0n) + BigInt(payer.amount),
    );
  }

  for (const split of splits) {
    const key = getParticipantKey(split);

    balances.set(
        key,
        (balances.get(key) ?? 0n) - BigInt(split.amount),
    );
  }

  const creditors = Array.from(balances.entries())
      .filter(([, amount]) => amount > 0n)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, amount]) => ({key, amount}));

  const debtors = Array.from(balances.entries())
      .filter(([, amount]) => amount < 0n)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, amount]) => ({
        key,
        amount: -amount,
      }));

  const debts: Debt[] = [];

  let debtorIndex = 0;
  let creditorIndex = 0;

  while (
    debtorIndex < debtors.length &&
    creditorIndex < creditors.length
  ) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const amount = debtor.amount < creditor.amount ?
      debtor.amount :
      creditor.amount;

    debts.push({
      from: debtor.key,
      to: creditor.key,
      amount: amount.toString(),
    });

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0n) {
      debtorIndex++;
    }

    if (creditor.amount === 0n) {
      creditorIndex++;
    }
  }

  return debts;
};
