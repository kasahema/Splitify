import Joi from 'joi';

export const registerSchema = Joi.object({
  name: Joi.string()
      .trim()
      .min(2)
      .max(100)
      .required(),

  email: Joi.string()
      .trim()
      .email()
      .max(255)
      .lowercase()
      .required(),

  password: Joi.string()
      .min(8)
      .max(128)
      .required(),
});

export const loginSchema = Joi.object({
  email: Joi.string()
      .trim()
      .email()
      .lowercase()
      .required(),

  password: Joi.string()
      .required(),
});

const supportedCurrencies = ['INR', 'USD', 'EUR'];


export const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  phoneNumber: Joi.string().trim().min(10).max(15),
  profilePhoto: Joi.string().trim(),
  defaultCurrency: Joi.string()
      .trim()
      .uppercase()
      .valid(...supportedCurrencies),
}).min(1);

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().email().lowercase().required(),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(8).max(128).required(),
});
