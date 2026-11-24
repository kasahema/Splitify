
import type {Response, NextFunction} from 'express';
import type {AuthRequest} from '../middleware/authMiddleware.js';
import {
  createGroupExpense,
  createFriendExpense,
  getExpenseById,
  getUserExpenses,
  editExpense,
  deleteExpense,
  getFriendExpenseHistory,
  getGroupExpenseHistory,
} from '../services/expenses/expenseService.js';

import AppError from '../utils/AppError.js';

export const createExpenseController = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
  try {
    const userId = req.userId!;
    const {groupId, friendId} = req.body;

    let expense;

    if (groupId) {
      expense = await createGroupExpense(userId, req.body);
    } else if (friendId) {
      expense = await createFriendExpense(userId, req.body);
    } else {
      throw new AppError(
          'Either groupId or friendId is required',
          400,
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};


export const getExpenseDetails = async (
    req: AuthRequest,
    res: Response,
) => {
  const userId = req.userId!;
  const expenseId = req.params.expenseId as string;

  const expense = await getExpenseById(userId, expenseId);

  return res.status(200).json({
    success: true,
    message: 'Expense fetched successfully',
    data: expense,
  });
};


export const getExpenses = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
  try {
    const userId = req.userId!;

    const expenses = await getUserExpenses(userId, {
      search: req.query.search as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      groupId: req.query.groupId as string | undefined,
      friendId: req.query.friendId as string | undefined,
      category: req.query.category as string | undefined,
      currency: req.query.currency as string | undefined,
      minAmount: req.query.minAmount as string | undefined,
      maxAmount: req.query.maxAmount as string | undefined,
      paidBy: req.query.paidBy as string | undefined,
      sortBy: req.query.sortBy as
        | 'expenseDate'
        | 'createdAt'
        | 'amount'
        | 'title'
        | undefined,
      sortOrder: req.query.sortOrder as
        | 'ASC'
        | 'DESC'
        | undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
    });

    return res.status(200).json({
      success: true,
      message: 'Expenses fetched successfully',
      data: expenses,
    });
  } catch (error) {
    next(error);
  }
};


export const editExpenseDetails = async (
    req: AuthRequest,
    res: Response,
) => {
  const userId = req.userId!;
  const expenseId = req.params.expenseId as string;

  const expense = await editExpense(
      userId,
      expenseId,
      req.body,
  );

  return res.status(200).json({
    success: true,
    message: 'Expense updated successfully',
    data: expense,
  });
};


export const deleteExpenseDetails = async (
    req: AuthRequest,
    res: Response,
) => {
  const userId = req.userId!;
  const expenseId = req.params.expenseId as string;

  await deleteExpense(userId, expenseId);

  return res.status(200).json({
    success: true,
    message: 'Expense deleted successfully',
  });
};


export const getFriendExpenseHistoryController = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
  try {
    const userId = req.userId!;
    const friendId = req.params.friendId as string;

    const history = await getFriendExpenseHistory(
        userId,
        friendId,
    );

    return res.status(200).json({
      success: true,
      message: 'Friend expense history fetched successfully',
      data: history,
    });
  } catch (error) {
    next(error);
  }
};


export const getGroupExpenseHistoryController = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
  try {
    const userId = req.userId!;
    const groupId = String(req.params.groupId);
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const history = await getGroupExpenseHistory(
        userId,
        groupId,
        {page, limit},
    );

    res.status(200).json({
      success: true,
      message: 'Group expense history fetched successfully',
      data: history,
    });
  } catch (error) {
    next(error);
  }
};


