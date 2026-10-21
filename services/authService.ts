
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
