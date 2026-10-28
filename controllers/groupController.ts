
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
  const groups = await getUserGroups(req.userId!);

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
