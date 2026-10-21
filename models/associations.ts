import User from './User.js';
import Group from './Group.js';
import GroupMember from './GroupMember.js';

User.hasMany(Group, {
  foreignKey: 'createdBy',
  as: 'createdGroups',
});

Group.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'creator',
});

User.hasMany(GroupMember, {
  foreignKey: 'userId',
  as: 'groupMemberships',
});

GroupMember.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

Group.hasMany(GroupMember, {
  foreignKey: 'groupId',
  as: 'memberships',
});

GroupMember.belongsTo(Group, {
  foreignKey: 'groupId',
  as: 'group',
});

User.belongsToMany(Group, {
  through: GroupMember,
  foreignKey: 'userId',
  otherKey: 'groupId',
  as: 'groups',
});

Group.belongsToMany(User, {
  through: GroupMember,
  foreignKey: 'groupId',
  otherKey: 'userId',
  as: 'members',
});

export {User, Group, GroupMember};
