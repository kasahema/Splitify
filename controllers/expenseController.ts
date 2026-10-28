
import type {Response, NextFunction} from 'express';
import type {AuthRequest} from '../middleware/authMiddleware.js';
import {
  createGroupExpense,
  createFriendExpense,
  getExpenseById,
  getUserExpenses,
  editExpense,
  deleteExpense,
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
) => {
  const userId = req.userId!;

  const expenses = await getUserExpenses(userId);

  return res.status(200).json({
    success: true,
    message: 'Expenses fetched successfully',
    data: expenses,
  });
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
