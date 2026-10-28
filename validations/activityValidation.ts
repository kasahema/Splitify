
import Joi from 'joi';

export const getActivitiesSchema = Joi.object({
  page: Joi.number()
      .integer()
      .min(1)
      .default(1),

  limit: Joi.number()
      .integer()
      .min(1)
      .max(100)
      .default(20),

  action: Joi.string()
      .trim()
      .optional(),

  entityType: Joi.string()
      .trim()
      .optional(),
});
