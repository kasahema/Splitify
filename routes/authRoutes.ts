
import {Router} from 'express';
import {
  register,
  login,
  getMe,
  updateMe,
  changePasswordController,
  deleteAccountController,
  forgotPasswordController,
  resetPasswordController,
} from '../controllers/authController.js';
import {validate} from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validations/authValidation.js';

import {
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from '../middleware/ratelimiter.js';

import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register',
    registerLimiter,
    validate(registerSchema),
    register);

router.post('/login',
    loginLimiter,
    validate(loginSchema),
    login);

router.get('/me', authMiddleware, getMe);

router.patch(
    '/me',
    authMiddleware,
    validate(updateProfileSchema),
    updateMe,
);

router.patch(
    '/reset-password',
    authMiddleware,
    validate(changePasswordSchema),
    changePasswordController,
);

router.delete(
    '/me',
    authMiddleware,
    deleteAccountController,
);

router.post(
    '/forgot-password',
    forgotPasswordLimiter,
    validate(forgotPasswordSchema),
    forgotPasswordController,
);

router.post(
    '/reset-password',
    resetPasswordLimiter,
    validate(resetPasswordSchema),
    resetPasswordController,
);

export default router;
