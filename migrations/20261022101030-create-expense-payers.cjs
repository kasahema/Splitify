
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('expense_payers', {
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
      amountPaid: {
        type: Sequelize.BIGINT,
        allowNull: false,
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

    await queryInterface.addConstraint('expense_payers', {
      fields: ['userId', 'friendId'],
      type: 'check',
      name: 'expense_payers_person_check',
      where: {
        [Sequelize.Op.or]: [
          {
            userId: {[Sequelize.Op.ne]: null},
            friendId: null,
          },
          {
            userId: null,
            friendId: {[Sequelize.Op.ne]: null},
          },
        ],
      },
    });

    await queryInterface.addIndex('expense_payers', ['expenseId']);
    await queryInterface.addIndex('expense_payers', ['userId']);
    await queryInterface.addIndex('expense_payers', ['friendId']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('expense_payers');
  },
};
