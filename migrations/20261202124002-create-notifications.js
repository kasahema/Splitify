
'use strict';

export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('notifications', {
    id: {
      type: Sequelize.UUID,
      primaryKey: true,
      allowNull: false,
      defaultValue: Sequelize.UUIDV4,
    },

    userId: {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },

    name: {
      type: Sequelize.STRING(150),
      allowNull: false,
    },

    message: {
      type: Sequelize.TEXT,
      allowNull: false,
    },

    type: {
      type: Sequelize.ENUM(
        'expense_created',
        'expense_updated',
        'expense_deleted',
        'group_added',
        'payment_received'
      ),
      allowNull: false,
    },

    isRead: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    createdAt: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },

    updatedAt: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
  });

  await queryInterface.addIndex('notifications', ['userId']);

  await queryInterface.addIndex('notifications', [
    'userId',
    'isRead',
  ]);

  await queryInterface.addIndex('notifications', ['createdAt']);
}
export async function down(queryInterface) {
  await queryInterface.dropTable('notifications');

  await queryInterface.sequelize.query(
    'DROP TYPE IF EXISTS "enum_notifications_type";'
  );
}
