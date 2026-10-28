import Joi from 'joi';

export const addFriendSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  email: Joi.string().trim().lowercase().email().optional(),
  phoneNumber: Joi.string().trim().optional(),
}).or('email', 'phoneNumber');

