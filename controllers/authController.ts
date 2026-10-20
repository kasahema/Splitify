
import {Request, Response} from 'express';
import {registerUser} from '../services/authService.js';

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
