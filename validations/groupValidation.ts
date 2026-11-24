import Joi from 'joi';

export const createGroupSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),

  image: Joi.string().uri().allow(null, '').optional(),

  category: Joi.string()
      .valid(
          'trip',
          'home',
          'couple',
          'family',
          'office',
          'event',
          'other',
      )
      .required(),
});

export const updateGroupSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),

  image: Joi.string().uri().allow(null, ''),

  category: Joi.string().valid(
      'trip',
      'home',
      'couple',
      'family',
      'office',
      'event',
      'other',
  ),
}).min(1);

export const addGroupMemberSchema = Joi.object({
  email: Joi.string()
      .trim()
      .lowercase()
      .email(),

  friendId: Joi.string().uuid(),
}).xor('email', 'friendId');


export const getUserGroupsQuerySchema = Joi.object({
  search: Joi.string().trim().max(100).optional(),

  category: Joi.string()
      .valid(
          'trip',
          'home',
          'couple',
          'family',
          'office',
          'event',
          'other',
      )
      .optional(),

  status: Joi.string()
      .valid('active', 'archived')
      .optional(),

  sortBy: Joi.string()
      .valid('name', 'category', 'createdAt')
      .optional(),

  sortOrder: Joi.string()
      .uppercase()
      .valid('ASC', 'DESC')
      .optional(),

  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),
});
