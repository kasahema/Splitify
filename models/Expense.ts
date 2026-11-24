
import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

export interface ExpenseAttributes {
  id: string;
  title: string;
  description: string | null;
  amount: string;
  currency: string;
  expenseDate: Date;
  category:
    | 'food'
    | 'travel'
    | 'rent'
    | 'groceries'
    | 'utilities'
    | 'entertainment'
    | 'fuel'
    | 'shopping'
    | 'medical'
    | 'subscription'
    | 'other';
  splitType: 'equal' | 'exact' | 'percentage' | 'shares';
  groupId: string | null;
  friendId: string | null;
  receiptUrl: string | null;
  createdBy: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export type ExpenseCreationAttributes = Optional<
  ExpenseAttributes,
  'id' | 'description' | 'category' | 'groupId' | 'receiptUrl' |
  'friendId' | 'notes' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

export interface ExpenseInstance
  extends Model<ExpenseAttributes, ExpenseCreationAttributes>,
    ExpenseAttributes {}

const Expense = sequelize.define<ExpenseInstance>('Expense', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  amount: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: false,
  },
  expenseDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  category: {
    type: DataTypes.ENUM(
        'food',
        'travel',
        'rent',
        'groceries',
        'utilities',
        'entertainment',
        'fuel',
        'shopping',
        'medical',
        'subscription',
        'other',
    ),
    allowNull: false,
    defaultValue: 'other',
  },
  splitType: {
    type: DataTypes.ENUM(
        'equal',
        'exact',
        'percentage',
        'shares',
    ),
    allowNull: false,
  },
  groupId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'groups',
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
  receiptUrl: {
    type: DataTypes.STRING(2048),
    allowNull: true,
    defaultValue: null,
  },
  createdBy: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  notes: {
    type: DataTypes.TEXT,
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
  deletedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'expenses',
  timestamps: true,
  paranoid: true,
});

export default Expense;
