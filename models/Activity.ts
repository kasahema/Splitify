import {DataTypes} from 'sequelize';
import sequelize from '../connection/database.js';

const Activity = sequelize.define('Activity', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  actorUserId: {
    type: DataTypes.UUID,
    allowNull: false,
  },

  action: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  entityType: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  entityId: {
    type: DataTypes.UUID,
    allowNull: false,
  },

  groupId: {
    type: DataTypes.UUID,
    allowNull: true,
  },

  friendId: {
    type: DataTypes.UUID,
    allowNull: true,
  },

  metadata: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: {},
  },
}, {
  tableName: 'activities',
  timestamps: true,
  updatedAt: false,
});

export default Activity;
