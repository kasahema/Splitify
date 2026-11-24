
import {Response} from 'express';
import {AuthRequest} from '../middleware/authMiddleware.js';
import {
  createGroup,
  getUserGroups,
  getGroupById,
  updateGroup,
  addGroupMember,
  removeGroupMember,
  archiveGroup,
  type GetUserGroupsFilters,
} from '../services/groupService.js';

export const createGroupController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const group = await createGroup(req.userId!, req.body);

  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: group,
  });
};

export const getUserGroupsController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const groups = await getUserGroups(req.userId!, {
    search: req.query.search as string | undefined,
    category: req.query.category as GetUserGroupsFilters['category'],
    status: req.query.status as GetUserGroupsFilters['status'],
    sortBy: req.query.sortBy as GetUserGroupsFilters['sortBy'],
    sortOrder: req.query.sortOrder as GetUserGroupsFilters['sortOrder'],
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 10,
  });

  res.status(200).json({
    success: true,
    message: 'Groups fetched successfully',
    data: groups,
  });
};

export const getGroupByIdController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const group = await getGroupById(
      req.params.groupId as string,
      req.userId!,
  );

  res.status(200).json({
    success: true,
    message: 'Group details fetched successfully',
    data: group,
  });
};

export const updateGroupController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const group = await updateGroup(
      req.params.groupId as string,
      req.userId!,
      req.body,
  );

  res.status(200).json({
    success: true,
    message: 'Group updated successfully',
    data: group,
  });
};


export const addGroupMemberController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const member = await addGroupMember(
      req.params.groupId as string,
      req.userId!,
      req.body,
  );

  res.status(201).json({
    success: true,
    message: 'Member added successfully',
    data: member,
  });
};


export const removeGroupMemberController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  await removeGroupMember(
      req.params.groupId as string,
      req.userId!,
      req.params.membershipId as string,
  );

  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
  });
};

export const archiveGroupController = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
  const group = await archiveGroup(
      req.params.groupId as string,
      req.userId!,
  );

  res.status(200).json({
    success: true,
    message: 'Group archived successfully',
    data: group,
  });
};
