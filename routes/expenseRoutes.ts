
import {Router} from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {validate} from '../middleware/validate.js';
import {createExpenseSchema} from '../validations/expenseValidation.js';
import {
  createExpenseController,
  getExpenseDetails,
  getExpenses,
  editExpenseDetails,
  deleteExpenseDetails,
} from '../controllers/expenseController.js';

const router = Router();

router.use(authMiddleware);

router.post(
    '/',
    validate(createExpenseSchema),
    createExpenseController,
);

router.get('/:expenseId', getExpenseDetails);

router.get('/', getExpenses);

router.patch('/:expenseId', editExpenseDetails);

router.delete('/:expenseId', deleteExpenseDetails);

export default router;
