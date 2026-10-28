import type {Response, NextFunction} from 'express';
import type {AuthRequest} from '../middleware/authMiddleware.js';
import {getActivities} from '../services/activityService.js';

export const getActivitiesController = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
  try {
    const userId = req.userId!;

    const filters = {
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 20),
      action: req.query.action as string | undefined,
      entityType: req.query.entityType as string | undefined,
    };

    const result = await getActivities(userId, filters);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
