import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {createGroupSchema} from '../validations/groupValidation.js';
import {createGroupController} from '../controllers/groupController.js';

const router = Router();

router.use(authMiddleware);

router.post(
    '/',
    validate(createGroupSchema),
    createGroupController,
);

export default router;
