
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import jwt from 'jsonwebtoken';
import {config} from '../config/config.js';

interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

export const registerUser = async ({
  name,
  email,
  password,
}: RegisterUserInput) => {
  const existingUser = await User.findOne({
    where: {email},
  });

  if (existingUser) {
    throw new AppError('Email already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    defaultCurrency: user.defaultCurrency,
  };
};


interface LoginUserInput {
  email: string;
  password: string;
}

export const loginUser = async ({
  email,
  password,
}: LoginUserInput) => {
  const user = await User.findOne({
    where: {email},
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.status !== 'active') {
    throw new AppError('Account is inactive', 403);
  }

  const isPasswordValid = await bcrypt.compare(
      password,
      user.password,
  );

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!config.jwt.secret) {
    throw new Error('JWT secret is not configured');
  }

  const token = jwt.sign(
      {userId: user.id},
      config.jwt.secret,
      {expiresIn: '1h'},
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      defaultCurrency: user.defaultCurrency,
    },
  };
};

export const getCurrentUser = async (userId: string) => {
  const user = await User.findByPk(userId, {
    attributes: [
      'id',
      'name',
      'email',
      'phoneNumber',
      'profilePhoto',
      'defaultCurrency',
      'status',
    ],
  });

  if (!user || user.status !== 'active') {
    throw new AppError('User not found', 404);
  }

  return user;
};


interface UpdateProfileInput {
  name?: string;
  phoneNumber?: string;
}

export const updateProfile = async (
    userId: string,
    data: UpdateProfileInput,
) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.status !== 'active') {
    throw new AppError('Account is inactive', 403);
  }

  await user.update(data);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    profilePhoto: user.profilePhoto,
    defaultCurrency: user.defaultCurrency,
  };
};

interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export const changePassword = async (
    userId: string,
    data: ChangePasswordInput,
) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.status !== 'active') {
    throw new AppError('Account is inactive', 403);
  }

  const isPasswordValid = await bcrypt.compare(
      data.currentPassword,
      user.password,
  );

  if (!isPasswordValid) {
    throw new AppError('Current password is incorrect', 400);
  }

  if (data.currentPassword === data.newPassword) {
    throw new AppError(
        'New password must be different from current password',
        400,
    );
  }

  const hashedPassword = await bcrypt.hash(data.newPassword, 10);

  await user.update({
    password: hashedPassword,
  });

  return {
    message: 'Password changed successfully',
  };
};

export const deleteAccount = async (userId: string) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  await user.destroy();

  return {
    message: 'Account deleted successfully',
  };
};
