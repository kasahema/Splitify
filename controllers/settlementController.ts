import {Response} from 'express';
import type {AuthRequest} from '../middleware/authMiddleware.js';
import {
  createSettlement,
  getSettlementById,
  updateSettlement,
  deleteSettlement,
  getFriendSettlementHistory,
  getGroupSettlementHistory,
} from '../services/settlementService.js';

export const createSettlementController = async (
    req: AuthRequest,
    res: Response,
) => {
  const userId = req.userId!;

  const settlement = await createSettlement(
      userId,
      req.body,
  );

  return res.status(201).json({
    success: true,
    message: 'Settlement created successfully',
    data: settlement,
  });
};


export const getSettlementController = async (
    req: AuthRequest,
    res: Response,
) => {
  const settlement = await getSettlementById(
      req.userId!,
      req.params.settlementId as string,
  );

  return res.status(200).json({
    success: true,
    message: 'Settlement fetched successfully',
    data: settlement,
  });
};


export const updateSettlementController = async (
    req: AuthRequest,
    res: Response,
) => {
  const settlement = await updateSettlement(
      req.userId!,
      req.params.settlementId as string,
      req.body,
  );

  return res.status(200).json({
    success: true,
    message: 'Settlement updated successfully',
    data: settlement,
  });
};


export const deleteSettlementController = async (
    req: AuthRequest,
    res: Response,
) => {
  await deleteSettlement(
      req.userId!,
      req.params.settlementId as string,
  );

  return res.status(200).json({
    success: true,
    message: 'Settlement deleted successfully',
  });
};


export const getFriendSettlementHistoryController = async (
    req: AuthRequest,
    res: Response,
) => {
  const settlements = await getFriendSettlementHistory(
      req.userId!,
      req.params.friendId as string,
  );

  return res.status(200).json({
    success: true,
    message: 'Friend settlement history fetched successfully',
    data: settlements,
  });
};


export const getGroupSettlementHistoryController = async (
    req: AuthRequest,
    res: Response,
) => {
  const settlements = await getGroupSettlementHistory(
      req.userId!,
      req.params.groupId as string,
  );

  return res.status(200).json({
    success: true,
    message: 'Group settlement history fetched successfully',
    data: settlements,
  });
};
