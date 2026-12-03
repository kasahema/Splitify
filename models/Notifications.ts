import {DataTypes, Model, Optional} from 'sequelize';
import sequelize from '../connection/database.js';

type NotificationType =
  | 'expense_created'
  | 'expense_updated'
  | 'expense_deleted'
  | 'group_added'
  | 'payment_received';

interface NotificationAttributes {
  id: string;
  userId: string;
  name: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
}

type NotificationCreationAttributes = Optional<
  NotificationAttributes,
  'id' | 'isRead'
>;

interface NotificationInstance
  extends Model<NotificationAttributes, NotificationCreationAttributes>,
    NotificationAttributes {}

const Notifications = sequelize.define<NotificationInstance>('Notifications',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },

      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },

      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 150],
        },
      },

      message: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },

      type: {
        type: DataTypes.ENUM(
            'expense_created',
            'expense_updated',
            'expense_deleted',
            'group_added',
            'payment_received',
        ),
        allowNull: false,
      },

      isRead: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },

    },
    {
      tableName: 'notifications',
      timestamps: true,
    },
);

export default Notifications;
