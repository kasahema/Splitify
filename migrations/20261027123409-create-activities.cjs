'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('activities', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.UUIDV4,
      },

      actorUserId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
      },

      action: {
        type: Sequelize.STRING,
        allowNull: false,
      },

      entityType: {
        type: Sequelize.STRING,
        allowNull: false,
      },

      entityId: {
        type: Sequelize.UUID,
        allowNull: false,
      },

      groupId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'groups',
          key: 'id',
        },
      },

      friendId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'friends',
          key: 'id',
        },
      },

      metadata: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },

      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });

    await queryInterface.addIndex('activities', ['actorUserId']);
    await queryInterface.addIndex('activities', ['groupId']);
    await queryInterface.addIndex('activities', ['friendId']);
    await queryInterface.addIndex('activities', ['createdAt']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('activities');
  },
};
