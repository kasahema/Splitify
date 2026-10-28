
import {
  DataTypes,
  Model,
  Optional,
} from 'sequelize';
import sequelize from '../connection/database.js';

export type PaymentMethod =
  'cash' |
  'upi' |
  'bank_transfer' |
  'card' |
  'wallet' |
  'other';

interface SettlementAttributes {
  id: string;
  paidByUserId: string | null;
  paidByFriendId: string | null;
  paidToUserId: string | null;
  paidToFriendId: string | null;
  amount: string;
  currency: string;
  settlementDate: Date;
  paymentMethod: PaymentMethod;
  notes: string | null;
  groupId: string | null;
  friendId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

type SettlementCreationAttributes = Optional<
  SettlementAttributes,
  | 'id'
  | 'paidByUserId'
  | 'paidByFriendId'
  | 'paidToUserId'
  | 'paidToFriendId'
  | 'notes'
  | 'groupId'
  | 'friendId'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

class Settlement extends Model<
  SettlementAttributes,
  SettlementCreationAttributes
> implements SettlementAttributes {
  declare id: string;
  declare paidByUserId: string | null;
  declare paidByFriendId: string | null;
  declare paidToUserId: string | null;
  declare paidToFriendId: string | null;
  declare amount: string;
  declare currency: string;
  declare settlementDate: Date;
  declare paymentMethod: PaymentMethod;
  declare notes: string | null;
  declare groupId: string | null;
  declare friendId: string | null;
  declare createdBy: string;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date | null;
}

Settlement.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      paidByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      paidByFriendId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      paidToUserId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      paidToFriendId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      amount: {
        type: DataTypes.BIGINT,
        allowNull: false,
        validate: {
          min: 1,
        },
      },
      currency: {
        type: DataTypes.STRING(3),
        allowNull: false,
      },
      settlementDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      paymentMethod: {
        type: DataTypes.ENUM(
            'cash',
            'upi',
            'bank_transfer',
            'card',
            'wallet',
            'other',
        ),
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      groupId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      friendId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      createdBy: {
        type: DataTypes.UUID,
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
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Settlement',
      tableName: 'settlements',
      timestamps: true,
      paranoid: true,
    },
);

export default Settlement;
