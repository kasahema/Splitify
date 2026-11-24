import Joi from 'joi';

export const addFriendSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  email: Joi.string().trim().lowercase().email().optional(),
  phoneNumber: Joi.string().trim().optional(),
}).or('email', 'phoneNumber');

export const getFriendsQuerySchema = Joi.object({
  search: Joi.string().trim().max(100).optional(),

  status: Joi.string()
      .valid('active', 'archived', 'all')
      .default('active'),

  sortBy: Joi.string()
      .valid('name', 'email', 'createdAt')
      .default('createdAt'),

  sortOrder: Joi.string()
      .uppercase()
      .valid('ASC', 'DESC')
      .default('DESC'),

  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),
});
