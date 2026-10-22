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
