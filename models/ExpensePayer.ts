
import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

export interface ExpensePayerAttributes {
  id: string;
  expenseId: string;
  userId: string | null;
  friendId: string | null;
  amountPaid: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ExpensePayerCreationAttributes = Optional<
  ExpensePayerAttributes,
  'id' | 'userId' | 'friendId' | 'createdAt' | 'updatedAt'
>;

export interface ExpensePayerInstance
  extends Model<ExpensePayerAttributes, ExpensePayerCreationAttributes>,
    ExpensePayerAttributes {}

const ExpensePayer = sequelize.define<ExpensePayerInstance>(
    'ExpensePayer',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      expenseId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'expenses',
          key: 'id',
        },
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
      },
      friendId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: 'friends',
          key: 'id',
        },
      },
      amountPaid: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: 'expense_payers',
      timestamps: true,
    },
);

export default ExpensePayer;
