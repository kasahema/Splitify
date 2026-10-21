import {Response} from 'express';
import {AuthRequest} from '../middleware/authMiddleware.js';
import {createGroup} from '../services/groupService.js';

export const createGroupController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const group = await createGroup(req.userId!, req.body);

  res.status(201).json({
    message: 'Group created successfully',
    group,
  });
};
