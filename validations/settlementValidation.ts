import Joi from 'joi';

export const createSettlementSchema = Joi.object({
  paidByUserId: Joi.string().uuid().allow(null),
  paidByFriendId: Joi.string().uuid().allow(null),

  paidToUserId: Joi.string().uuid().allow(null),
  paidToFriendId: Joi.string().uuid().allow(null),

  amount: Joi.string()
      .pattern(/^[1-9]\d*$/)
      .required(),

  currency: Joi.string().
      length(3).
      uppercase().
      valid('INR', 'USD', 'EUR').
      required(),

  settlementDate: Joi.date().iso().required(),

  paymentMethod: Joi.string().valid(
      'cash',
      'upi',
      'bank_transfer',
      'card',
      'wallet',
      'other',
  ).required(),

  notes: Joi.string().trim().allow('', null).max(1000),

  groupId: Joi.string().uuid().allow(null),
  friendId: Joi.string().uuid().allow(null),
});

export const updateSettlementSchema = Joi.object({
  amount: Joi.string()
      .pattern(/^[1-9]\d*$/),

  settlementDate: Joi.date().iso(),

  paymentMethod: Joi.string().valid(
      'cash',
      'upi',
      'bank_transfer',
      'card',
      'wallet',
      'other',
  ),

  notes: Joi.string().trim().allow('', null).max(1000),
}).min(1);
