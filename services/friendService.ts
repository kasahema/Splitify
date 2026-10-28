import {Op} from 'sequelize';
import {Friend, User} from '../models/associations.js';
import AppError from '../utils/AppError.js';
import {sendFriendInvitationEmail} from './emailService.js';
import sequelize from '../connection/database.js';
import {createActivity} from './activityService.js';

interface AddFriendInput {
  name?: string;
  email?: string;
  phoneNumber?: string;
}

export const addFriend = async (
    userId: string,
    data: AddFriendInput,
) => {
  const {email, phoneNumber} = data;
  const conditions = [];

  if (email) {
    conditions.push({email});
  }

  if (phoneNumber) {
    conditions.push({phoneNumber});
  }

  const registeredUser = conditions.length > 0 ?
    await User.findOne({
      where: {
        [Op.or]: conditions,
      },
    }) :
    null;

  if (registeredUser?.id === userId) {
    throw new AppError('You cannot add yourself as a friend', 400);
  }

  if (registeredUser) {
    const existingFriend = await Friend.findOne({
      where: {
        userId,
        friendUserId: registeredUser.id,
      },
    });

    if (existingFriend) {
      throw new AppError('Friend already exists', 409);
    }
  }

  if (conditions.length > 0) {
    const duplicateConditions = [];

    if (email) {
      duplicateConditions.push({email});
    }

    if (phoneNumber) {
      duplicateConditions.push({phoneNumber});
    }

    const existingContact = await Friend.findOne({
      where: {
        userId,
        [Op.or]: duplicateConditions,
      },
    });

    if (existingContact) {
      throw new AppError('Friend already exists', 409);
    }
  }

  return sequelize.transaction(async (transaction) => {
    const friend = await Friend.create(
        {
          userId,
          friendUserId: registeredUser?.id ?? null,
          name: data.name,
          email: email ?? registeredUser?.email ?? null,
          phoneNumber: phoneNumber ??
            registeredUser?.phoneNumber ?? null,
        },
        {transaction},
    );

    await createActivity({
      actorUserId: userId,
      action: 'FRIEND_CREATED',
      entityType: 'Friend',
      entityId: friend.id,
      friendId: friend.id,
      metadata: {
        name: friend.name,
        email: friend.email,
        isRegisteredUser: Boolean(friend.friendUserId),
      },
      transaction,
    });

    return friend;
  });
};


export const getFriends = async (
    userId: string,
    search?: string,
) => {
  const where = {
    userId,
    status: 'active',
    ...(search && {
      [Op.or]: [
        {name: {[Op.iLike]: `%${search}%`}},
        {email: {[Op.iLike]: `%${search}%`}},
        {phoneNumber: {[Op.iLike]: `%${search}%`}},
      ],
    }),
  };

  const friends = await Friend.findAll({
    where,
    order: [['createdAt', 'DESC']],
  });

  return friends;
};


export const getFriendById = async (
    userId: string,
    friendId: string,
) => {
  const friend = await Friend.findOne({
    where: {
      id: friendId,
      userId,
    },
  });

  if (!friend) {
    throw new AppError('Friend not found', 404);
  }

  let registeredUser = null;

  if (friend.friendUserId) {
    registeredUser = await User.findByPk(friend.friendUserId, {
      attributes: [
        'id',
        'name',
        'email',
        'phoneNumber',
        'profilePhoto',
      ],
    });
  }

  return {
    ...friend.toJSON(),
    registeredUser,
  };
};


export const inviteFriend = async (
    userId: string,
    friendId: string,
) => {
  const friend = await Friend.findOne({
    where: {
      id: friendId,
      userId,
    },
  });

  if (!friend) {
    throw new AppError('Friend not found', 404);
  }

  if (friend.status === 'archived') {
    throw new AppError('Cannot invite an archived friend', 400);
  }

  if (friend.friendUserId) {
    throw new AppError('Friend is already registered', 409);
  }

  if (!friend.email) {
    throw new AppError('Friend email is required to send invitation', 400);
  }

  const existingUser = await User.findOne({
    where: {
      email: friend.email,
    },
  });

  if (existingUser) {
    throw new AppError('Friend is already registered on Splitify', 409);
  }

  const sender = await User.findByPk(userId);

  if (!sender) {
    throw new AppError('User not found', 404);
  }

  await sendFriendInvitationEmail(
      friend.email,
      sender.name,
  );

  await createActivity({
    actorUserId: userId,
    action: 'FRIEND_INVITATION_SENT',
    entityType: 'Friend',
    entityId: friend.id,
    friendId: friend.id,
    metadata: {
      email: friend.email,
    },
  });

  return {
    message: 'Invitation sent successfully',
  };
};


export const archiveFriend = async (
    userId: string,
    friendId: string,
) => {
  return sequelize.transaction(async (transaction) => {
    const friend = await Friend.findOne({
      where: {
        id: friendId,
        userId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!friend) {
      throw new AppError('Friend not found', 404);
    }

    if (friend.status === 'archived') {
      throw new AppError('Friend is already archived', 409);
    }

    await friend.update(
        {status: 'archived'},
        {transaction},
    );

    await createActivity({
      actorUserId: userId,
      action: 'FRIEND_ARCHIVED',
      entityType: 'Friend',
      entityId: friend.id,
      friendId: friend.id,
      metadata: {
        name: friend.name,
        email: friend.email,
      },
      transaction,
    });

    return friend;
  });
};


export const removeFriend = async (
    userId: string,
    friendId: string,
) => {
  return sequelize.transaction(async (transaction) => {
    const friend = await Friend.findOne({
      where: {
        id: friendId,
        userId,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!friend) {
      throw new AppError('Friend not found', 404);
    }

    await createActivity({
      actorUserId: userId,
      action: 'FRIEND_DELETED',
      entityType: 'Friend',
      entityId: friend.id,
      friendId: friend.id,
      metadata: {
        name: friend.name,
        email: friend.email,
      },
      transaction,
    });

    await friend.destroy({transaction});

    return {
      message: 'Friend removed successfully',
    };
  });
};
