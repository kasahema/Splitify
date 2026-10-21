
import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

interface GroupAttributes {
  id: string;
  name: string;
  image: string | null;
  category: 'trip'
  | 'home' | 'couple' | 'family' | 'office' | 'event' | 'other';
  createdBy: string;
  status: 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

type GroupCreationAttributes = Optional<
  GroupAttributes,
  | 'id'
  | 'image'
  | 'category'
  | 'status'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

interface GroupInstance
  extends Model<GroupAttributes, GroupCreationAttributes>,
    GroupAttributes {}

const Group = sequelize.define<GroupInstance>('Group', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  createdBy: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true,
  },

  category: {
    type: DataTypes.ENUM(
        'trip',
        'home',
        'couple',
        'family',
        'office',
        'event',
        'other',
    ),
    allowNull: false,
    defaultValue: 'other',
  },

  status: {
    type: DataTypes.ENUM('active', 'archived'),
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
  tableName: 'groups',
  timestamps: true,
  paranoid: true,
});

export default Group;
