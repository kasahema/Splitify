
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('settlements', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },

      paidByUserId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
      },

      paidByFriendId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'friends',
          key: 'id',
        },
      },

      paidToUserId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
      },

      paidToFriendId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'friends',
          key: 'id',
        },
      },

      amount: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },

      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
      },

      settlementDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      paymentMethod: {
        type: Sequelize.ENUM(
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
        type: Sequelize.TEXT,
        allowNull: true,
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

      createdBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
      },

      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });
    
  },

  async down(queryInterface) {
    await queryInterface.dropTable('settlements');

    await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_settlements_paymentMethod"',
    );
  },
};
