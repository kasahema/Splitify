
import {Request, Response} from 'express';
import {registerUser, loginUser} from '../services/authService.js';

export const register = async (
    req: Request,
    res: Response,
): Promise<void> => {
  const user = await registerUser(req.body);

  res.status(201).json({
    message: 'User registered successfully',
    user,
  });
};

export const login = async (
    req: Request,
    res: Response,
): Promise<void> => {
  const result = await loginUser(req.body);

  res.status(200).json({
    message: 'Login successful',
    ...result,
  });
};