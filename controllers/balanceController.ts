
import {Response, NextFunction} from 'express';
import {
  getGroupBalances,
  getFriendBalances,
  getOverallBalances,
} from '../services/balanceService.js';
import type {AuthRequest} from '../middleware/authMiddleware.js';

export const getGroupBalancesController = async (
    req: AuthRequest,
    res: Response,
) => {
  const userId = req.userId!;
  const groupId = req.params.groupId as string;

  const balances = await getGroupBalances(userId, groupId);

  return res.status(200).json({
    success: true,
    message: 'Group balances fetched successfully',
    data: balances,
  });
};


export const getFriendBalancesController = async (
    req: AuthRequest,
    res: Response,
) => {
  const userId = req.userId!;
  const friendId = req.params.friendId as string;

  const balances = await getFriendBalances(userId, friendId);

  return res.status(200).json({
    success: true,
    message: 'Friend balances fetched successfully',
    data: balances,
  });
};


export const getOverallBalanceController = async (
    req: AuthRequest,
    res:Response,
    next: NextFunction,
) =>{
  try {
    const userId = req.userId!;
    const balance = await getOverallBalances(userId);

    return res.status(200).json({
      success: true,
      message: 'Overall balance fetched successfully',
      data: balance,
    });
  } catch (error) {
    next(error);
  }
};
