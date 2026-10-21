
import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

interface UserAttributes {
  id: string;
  name: string;
  email: string;
  password: string;
  phoneNumber: string | null;
  profilePhoto: string | null;
  defaultCurrency: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  resetPasswordToken: string | null;
  resetPasswordExpires: Date | null;
}

type UserCreationAttributes = Optional<
  UserAttributes,
  | 'id'
  | 'phoneNumber'
  | 'profilePhoto'
  | 'defaultCurrency'
  | 'status'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
  | 'resetPasswordToken' | 'resetPasswordExpires'
>;

interface UserInstance
  extends Model<UserAttributes, UserCreationAttributes>,
    UserAttributes {}

const User = sequelize.define<UserInstance>(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      phoneNumber: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      profilePhoto: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      defaultCurrency: {
        type: DataTypes.STRING(3),
        allowNull: false,
        defaultValue: 'INR',
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'active',
      },
      resetPasswordToken: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      resetPasswordExpires: {
        type: DataTypes.DATE,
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
    },
    {
      tableName: 'users',
      timestamps: true,
      paranoid: true,
    },
);

export default User;
