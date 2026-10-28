import {Router} from 'express';
import {getActivitiesController} from '../controllers/activityController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {getActivitiesSchema} from '../validations/activityValidation.js';

const router = Router();

router.get(
    '/',
    authMiddleware,
    validate(getActivitiesSchema, 'query'),
    getActivitiesController,
);

export default router;
