
import {Router} from 'express';
import {
  register,
  login,
  getMe,
  updateMe,
  changePasswordController,
  deleteAccountController,
} from '../controllers/authController.js';
import {validate} from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../validations/authValidation.js';

import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', validate(registerSchema), register);

router.post('/login', validate(loginSchema), login);

router.get('/me', authMiddleware, getMe);

router.patch(
    '/me',
    authMiddleware,
    validate(updateProfileSchema),
    updateMe,
);

router.patch(
    '/change-password',
    authMiddleware,
    validate(changePasswordSchema),
    changePasswordController,
);

router.delete(
    '/me',
    authMiddleware,
    deleteAccountController,
);

export default router;
