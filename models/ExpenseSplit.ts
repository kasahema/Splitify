
import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

export interface ExpenseSplitAttributes {
  id: string;
  expenseId: string;
  userId: string | null;
  friendId: string | null;
  amountOwed: string;
  splitValue: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ExpenseSplitCreationAttributes = Optional<
  ExpenseSplitAttributes,
  'id' | 'userId' | 'friendId' | 'splitValue' |
  'createdAt' | 'updatedAt'
>;

export interface ExpenseSplitInstance
  extends Model<ExpenseSplitAttributes, ExpenseSplitCreationAttributes>,
    ExpenseSplitAttributes {}

const ExpenseSplit = sequelize.define<ExpenseSplitInstance>(
    'ExpenseSplit',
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
      amountOwed: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      splitValue: {
        type: DataTypes.DECIMAL(18, 6),
        allowNull: true,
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
      tableName: 'expense_splits',
      timestamps: true,
    },
);

export default ExpenseSplit;
