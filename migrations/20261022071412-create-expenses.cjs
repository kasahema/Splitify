
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('expenses', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      amount: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
      },
      expenseDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      category: {
        type: Sequelize.ENUM(
            'food',
            'travel',
            'rent',
            'groceries',
            'utilities',
            'entertainment',
            'fuel',
            'shopping',
            'medical',
            'subscription',
            'other',
        ),
        allowNull: false,
        defaultValue: 'other',
      },
      splitType: {
        type: Sequelize.ENUM(
            'equal',
            'exact',
            'percentage',
            'shares',
        ),
        allowNull: false,
      },
      groupId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'groups',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      friendId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'friends',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      createdBy: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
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

    await queryInterface.addIndex('expenses', ['groupId']);
    await queryInterface.addIndex('expenses', ['friendId']);
    await queryInterface.addIndex('expenses', ['createdBy']);
    await queryInterface.addIndex('expenses', ['expenseDate']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('expenses');

    await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_expenses_category";',
    );

    await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_expenses_splitType";',
    );
  },
};
