
import Joi from 'joi';


const supportedCurrencies = ['INR', 'USD', 'EUR'];

const personSchema = {
  userId: Joi.string().uuid(),
  friendId: Joi.string().uuid(),
};

const payerSchema = Joi.object({
  ...personSchema,

  amountPaid: Joi.string()
      .pattern(/^[1-9]\d*$/)
      .required(),
}).xor('userId', 'friendId');


const splitPersonSchema = Joi.object({
  userId: Joi.string().uuid(),
  friendId: Joi.string().uuid(),
}).xor('userId', 'friendId');

const exactSplitSchema = splitPersonSchema.keys({
  splitValue: Joi.string()
      .pattern(/^\d+$/)
      .required(),
});

const percentageSplitSchema = splitPersonSchema.keys({
  splitValue: Joi.number()
      .min(0)
      .max(100)
      .required(),
});

const sharesSplitSchema = splitPersonSchema.keys({
  splitValue: Joi.number()
      .integer()
      .min(0)
      .required(),
});


export const createExpenseSchema = Joi.object({
  title: Joi.string()
      .trim()
      .min(2)
      .max(255)
      .required(),

  description: Joi.string().allow('', null),

  amount: Joi.string()
      .pattern(/^[1-9]\d*$/)
      .required(),

  currency: Joi.string()
      .trim()
      .uppercase()
      .valid(...supportedCurrencies)
      .required(),

  expenseDate: Joi.date().iso().required(),

  category: Joi.string()
      .valid(
          'food',
          'travel',
          'rent',
          'groceries',
          'utilities',
          'entertainment',
          'fuel',
          'shopping',
          'medical',
          'subscription',
          'other',
      )
      .default('other'),

  splitType: Joi.string()
      .valid('equal', 'exact', 'percentage', 'shares')
      .required(),

  groupId: Joi.string().uuid(),

  friendId: Joi.string().uuid(),

  receiptUrl: Joi.string()
      .trim()
      .uri({scheme: ['http', 'https']})
      .max(2048)
      .allow(null)
      .optional(),

  notes: Joi.string().allow('', null),

  payers: Joi.array()
      .items(payerSchema)
      .min(1)
      .required(),


  splits: Joi.when('splitType', {
    switch: [
      {
        is: 'equal',
        then: Joi.forbidden(),
      },
      {
        is: 'exact',
        then: Joi.array()
            .items(exactSplitSchema)
            .min(1)
            .required(),
      },
      {
        is: 'percentage',
        then: Joi.array()
            .items(percentageSplitSchema)
            .min(1)
            .required(),
      },
      {
        is: 'shares',
        then: Joi.array()
            .items(sharesSplitSchema)
            .min(1)
            .required(),
      },
    ],
    otherwise: Joi.forbidden(),
  }),

}).xor('groupId', 'friendId');

export const updateExpenseSchema = Joi.object({
  title: Joi.string()
      .trim()
      .min(2)
      .max(255),

  description: Joi.string().allow('', null),

  amount: Joi.string()
      .pattern(/^[1-9]\d*$/),

  currency: Joi.string()
      .trim()
      .uppercase()
      .valid(...supportedCurrencies),

  expenseDate: Joi.date().iso(),

  category: Joi.string().valid(
      'food',
      'travel',
      'rent',
      'groceries',
      'utilities',
      'entertainment',
      'fuel',
      'shopping',
      'medical',
      'subscription',
      'other',
  ),

  splitType: Joi.string().valid(
      'equal',
      'exact',
      'percentage',
      'shares',
  ),

  receiptUrl: Joi.string()
      .trim()
      .uri({scheme: ['http', 'https']})
      .max(2048)
      .allow(null)
      .optional(),

  notes: Joi.string().allow('', null),

  payers: Joi.array()
      .items(payerSchema)
      .min(1),

  splits: Joi.array()
      .items(
          Joi.alternatives().try(
              exactSplitSchema,
              percentageSplitSchema,
              sharesSplitSchema,
          ),
      )
      .min(1),
}).min(1);


export const getExpensesQuerySchema = Joi.object({
  search: Joi.string().trim().max(100).optional(),

  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),

  groupId: Joi.string().uuid().optional(),
  friendId: Joi.string().uuid().optional(),

  category: Joi.string().valid(
      'food',
      'travel',
      'rent',
      'groceries',
      'utilities',
      'entertainment',
      'fuel',
      'shopping',
      'medical',
      'subscription',
      'other',
  ).optional(),

  currency: Joi.string()
      .trim()
      .uppercase()
      .valid(...supportedCurrencies)
      .optional(),

  minAmount: Joi.string().pattern(/^\d+$/).optional(),
  maxAmount: Joi.string().pattern(/^\d+$/).optional(),

  paidBy: Joi.string().uuid().optional(),

  sortBy: Joi.string()
      .valid('expenseDate', 'createdAt', 'amount', 'title')
      .optional(),

  sortOrder: Joi.string()
      .uppercase()
      .valid('ASC', 'DESC')
      .optional(),

  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
}).with('startDate', 'endDate');
