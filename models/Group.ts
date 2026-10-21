
import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

interface GroupAttributes {
  id: string;
  name: string;
  description: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

type GroupCreationAttributes = Optional<
  GroupAttributes,
  'id' | 'description' | 'createdAt' |
  'updatedAt' | 'deletedAt'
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

  description: {
    type: DataTypes.TEXT,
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
}, {
  tableName: 'groups',
  timestamps: true,
  paranoid: true,
});

export default Group;
