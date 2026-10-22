
import User from './User.js';
import Group from './Group.js';
import GroupMember from './GroupMember.js';
import Friend from './Friend.js';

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

User.hasMany(Friend, {
  foreignKey: 'userId',
  as: 'friendRecords',
});

Friend.belongsTo(User, {
  foreignKey: 'userId',
  as: 'owner',
});

Friend.belongsTo(User, {
  foreignKey: 'friendUserId',
  as: 'registeredUser',
});

Friend.hasMany(GroupMember, {
  foreignKey: 'friendId',
  as: 'groupMemberships',
});

GroupMember.belongsTo(Friend, {
  foreignKey: 'friendId',
  as: 'friend',
});

export {User, Group, GroupMember, Friend};
