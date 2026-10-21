
import {Router} from 'express';
import {
  register,
  login,
  getMe,
  updateMe,
} from '../controllers/authController.js';
import {validate} from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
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

export default router;
