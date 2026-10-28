
import {Request, Response, NextFunction} from 'express';
import {UniqueConstraintError} from 'sequelize';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

const errorMiddleware = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  if (err instanceof UniqueConstraintError) {
    res.status(409).json({
      success: false,
      message: 'Resource already exists',
    });
    return;
  }

  logger.error('Unexpected application error', {
    message: err.message,
    stack: err.stack,
  });

  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};

export default errorMiddleware;
