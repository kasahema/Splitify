import {Response} from 'express';
import {AuthRequest} from '../middleware/authMiddleware.js';
import {
  addFriend,
  getFriends,
  getFriendById,
  inviteFriend,
  archiveFriend,
  removeFriend,
  type GetFriendsFilters,
} from '../services/friendService.js';

export const addFriendController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const friend = await addFriend(req.userId!, req.body);

  res.status(201).json({
    success: true,
    message: 'Friend added successfully',
    data: friend,
  });
};


export const getFriendsController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const filters: GetFriendsFilters = {
    search: req.query.search as string | undefined,
    status: req.query.status as GetFriendsFilters['status'],
    sortBy: req.query.sortBy as GetFriendsFilters['sortBy'],
    sortOrder: req.query.sortOrder as GetFriendsFilters['sortOrder'],
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 10,
  };

  const result = await getFriends(req.userId!, filters);

  res.status(200).json({
    success: true,
    message: 'Friends fetched successfully',
    data: result.friends,
    pagination: result.pagination,
  });
};


export const getFriendByIdController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const friend = await getFriendById(
      req.userId!,
      req.params.friendId as string,
  );

  res.status(200).json({
    success: true,
    data: friend,
  });
};


export const inviteFriendController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const result = await inviteFriend(
      req.userId!,
      req.params.friendId as string,
  );

  res.status(200).json(result);
};


export const archiveFriendController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const friend = await archiveFriend(
      req.userId!,
      req.params.friendId as string,
  );

  res.status(200).json({
    success: true,
    message: 'Friend archived successfully',
    friend,
  });
};


export const removeFriendController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const result = await removeFriend(
      req.userId!,
      req.params.friendId as string,
  );

  res.status(200).json(result);
};
