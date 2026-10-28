
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('expense_splits', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      expenseId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'expenses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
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
      amountOwed: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      splitValue: {
        type: Sequelize.DECIMAL(18, 6),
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
    });

    await queryInterface.sequelize.query(`
      ALTER TABLE expense_splits
      ADD CONSTRAINT expense_splits_person_check
      CHECK (
        ("userId" IS NOT NULL AND "friendId" IS NULL)
        OR
        ("userId" IS NULL AND "friendId" IS NOT NULL)
      );
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE expense_splits
      ADD CONSTRAINT expense_splits_amount_check
      CHECK ("amountOwed" >= 0);
    `);

    await queryInterface.addIndex(
        'expense_splits',
        ['expenseId', 'userId'],
        {
          unique: true,
          name: 'expense_splits_expense_user_unique',
        },
    );

    await queryInterface.addIndex(
        'expense_splits',
        ['expenseId', 'friendId'],
        {
          unique: true,
          name: 'expense_splits_expense_friend_unique',
        },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('expense_splits');
  },
};
