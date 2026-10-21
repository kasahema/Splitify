import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

interface GroupMemberAttributes {
  id: string;
  groupId: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

type GroupMemberCreationAttributes = Optional<
  GroupMemberAttributes,
  'id' | 'createdAt' | 'updatedAt'
>;

export interface GroupMemberInstance
  extends Model<
    GroupMemberAttributes,
    GroupMemberCreationAttributes
  >,
  GroupMemberAttributes {}

const GroupMember = sequelize.define<GroupMemberInstance>(
    'GroupMember',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },

      groupId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'groups',
          key: 'id',
        },
      },

      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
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
      tableName: 'group_members',
      timestamps: true,
    },
);

export default GroupMember;
