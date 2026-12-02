
import {Request, Response, NextFunction} from 'express';
import {ObjectSchema} from 'joi';

type ValidationSource = 'body' | 'query' | 'params';

export const validate = (
    schema: ObjectSchema,
    source: ValidationSource = 'body',
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const {error} = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      res.status(400).json({
        message: 'Validation failed',
        errors: error.details.map((detail) => detail.message),
      });
      return;
    }

    next();
  };
};
