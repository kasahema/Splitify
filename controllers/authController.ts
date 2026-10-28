
import {Request, Response} from 'express';
import {
  registerUser,
  loginUser,
  updateProfile,
  changePassword,
  deleteAccount,
  forgotPassword,
  resetPassword,
} from '../services/authService.js';

import {AuthRequest} from '../middleware/authMiddleware.js';
import {getCurrentUser} from '../services/authService.js';

export const register = async (
    req: Request,
    res: Response,
): Promise<void> => {
  const user = await registerUser(req.body);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: user,
  });
};

export const login = async (
    req: Request,
    res: Response,
): Promise<void> => {
  const result = await loginUser(req.body);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    ...result,
  });
};

export const getMe = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const user = await getCurrentUser(req.userId!);

  res.status(200).json({user});
};

export const updateMe = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const user = await updateProfile(req.userId!, req.body);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user,
  });
};

export const changePasswordController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const result = await changePassword(req.userId!, req.body);

  res.status(200).json(result);
};

export const deleteAccountController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const result = await deleteAccount(req.userId!);

  res.status(200).json({
    success: true,
    message: 'Account deleted',
    data: result,
  });
};

export const forgotPasswordController = async (
    req: Request,
    res: Response,
): Promise<void> => {
  await forgotPassword(req.body.email);

  res.status(200).json({
    success: true,
    message: 'If the email is registered, a password reset link has been sent',
  });
};

export const resetPasswordController = async (
    req: Request,
    res: Response,
): Promise<void> => {
  const result = await resetPassword(req.body);

  res.status(200).json(result);
};
