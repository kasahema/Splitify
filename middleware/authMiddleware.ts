import {Request, Response, NextFunction} from 'express';
import jwt from 'jsonwebtoken';
import {config} from '../config/config.js';
import AppError from '../utils/AppError.js';

export interface AuthRequest extends Request {
  userId?: string;
}

const authMiddleware = (
    req: AuthRequest,
    _res: Response,
    next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError('Authorization token required', 401);
  }

  const token = authHeader.split(' ')[1];

  if (!config.jwt.secret) {
    throw new Error('JWT secret is not configured');
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);

    if (
      typeof decoded === 'string' ||
      typeof decoded.userId !== 'string'
    ) {
      throw new AppError('Invalid token payload', 401);
    }

    req.userId = decoded.userId;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError('Invalid or expired token', 401);
    }

    throw error;
  }
};

export default authMiddleware;
