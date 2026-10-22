import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

export interface FriendAttributes {
  id: string;
  userId: string;
  friendUserId: string | null;
  name: string | null;
  email: string | null;
  phoneNumber: string | null;
  status: 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export type FriendCreationAttributes = Optional<
  FriendAttributes,
  'id' | 'friendUserId' | 'name' | 'email' | 'phoneNumber' |
  'status' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

export interface FriendInstance
  extends Model<FriendAttributes, FriendCreationAttributes>,
    FriendAttributes {}

const Friend = sequelize.define<FriendInstance>('Friend', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  friendUserId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  phoneNumber: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'active',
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
  tableName: 'friends',
  timestamps: true,
  paranoid: true,
});

export default Friend;
