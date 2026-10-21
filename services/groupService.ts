import Group from '../models/Group.js';

interface CreateGroupInput {
  name: string;
  description?: string;
}

export const createGroup = async (
    userId: string,
    data: CreateGroupInput,
) => {
  const group = await Group.create({
    name: data.name,
    description: data.description || null,
    createdBy: userId,
  });

  return group;
};
