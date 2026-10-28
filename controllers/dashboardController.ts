import type {Response, NextFunction} from 'express';
import type {AuthRequest} from '../middleware/authMiddleware.js';
import {getDashboard} from '../services/dashboardService.js';

export const getDashboardController = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
  try {
    const userId = req.userId!;
    const dashboard = await getDashboard(userId);

    res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    next(error);
  }
};
