
import User from './User.js';
import Group from './Group.js';
import GroupMember from './GroupMember.js';
import Friend from './Friend.js';
import Expense from './Expense.js';
import ExpensePayer from './ExpensePayer.js';
import ExpenseSplit from './ExpenseSplit.js';
import Settlement from './Settlement.js';
import Activity from './Activity.js';
import Notifications from './Notifications.js';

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

Group.hasMany(Expense, {
  foreignKey: 'groupId',
  as: 'expenses',
});

Expense.belongsTo(Group, {
  foreignKey: 'groupId',
  as: 'group',
});

Friend.hasMany(Expense, {
  foreignKey: 'friendId',
  as: 'directExpenses',
});

Expense.belongsTo(Friend, {
  foreignKey: 'friendId',
  as: 'friend',
});

User.hasMany(Expense, {
  foreignKey: 'createdBy',
  as: 'createdExpenses',
});

Expense.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'creator',
});


Expense.hasMany(ExpensePayer, {
  foreignKey: 'expenseId',
  as: 'payers',
});

ExpensePayer.belongsTo(Expense, {
  foreignKey: 'expenseId',
  as: 'expense',
});

User.hasMany(ExpensePayer, {
  foreignKey: 'userId',
  as: 'expensePayments',
});

ExpensePayer.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

Friend.hasMany(ExpensePayer, {
  foreignKey: 'friendId',
  as: 'expensePayments',
});

ExpensePayer.belongsTo(Friend, {
  foreignKey: 'friendId',
  as: 'friend',
});

Expense.hasMany(ExpenseSplit, {
  foreignKey: 'expenseId',
  as: 'splits',
});

ExpenseSplit.belongsTo(Expense, {
  foreignKey: 'expenseId',
  as: 'expense',
});

User.hasMany(ExpenseSplit, {
  foreignKey: 'userId',
  as: 'expenseSplits',
});

ExpenseSplit.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

Friend.hasMany(ExpenseSplit, {
  foreignKey: 'friendId',
  as: 'expenseSplits',
});

ExpenseSplit.belongsTo(Friend, {
  foreignKey: 'friendId',
  as: 'friend',
});

Settlement.belongsTo(User, {
  foreignKey: 'paidByUserId',
  as: 'paidByUser',
});

Settlement.belongsTo(Friend, {
  foreignKey: 'paidByFriendId',
  as: 'paidByFriend',
});

Settlement.belongsTo(User, {
  foreignKey: 'paidToUserId',
  as: 'paidToUser',
});

Settlement.belongsTo(Friend, {
  foreignKey: 'paidToFriendId',
  as: 'paidToFriend',
});

Settlement.belongsTo(Group, {
  foreignKey: 'groupId',
  as: 'group',
});

Settlement.belongsTo(Friend, {
  foreignKey: 'friendId',
  as: 'friend',
});

Settlement.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'creator',
});


User.hasMany(Activity, {
  foreignKey: 'actorUserId',
  as: 'activities',
});

Activity.belongsTo(User, {
  foreignKey: 'actorUserId',
  as: 'actor',
});

Group.hasMany(Activity, {
  foreignKey: 'groupId',
  as: 'activities',
});

Activity.belongsTo(Group, {
  foreignKey: 'groupId',
  as: 'group',
});

Friend.hasMany(Activity, {
  foreignKey: 'friendId',
  as: 'activities',
});

Activity.belongsTo(Friend, {
  foreignKey: 'friendId',
  as: 'friend',
});

User.hasMany(Notifications, {
  foreignKey: 'userId',
  as: 'notifications',
});

Notifications.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

export {
  User,
  Group,
  GroupMember,
  Friend,
  Expense,
  ExpensePayer,
  ExpenseSplit,
  Settlement,
  Activity,
  Notifications,
};
