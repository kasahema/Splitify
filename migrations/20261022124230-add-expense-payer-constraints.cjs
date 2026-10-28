
'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE expense_payers
      ADD CONSTRAINT expense_payers_amount_positive
      CHECK ("amountPaid" > 0);
    `);

    await queryInterface.addIndex(
        'expense_payers',
        ['expenseId', 'userId'],
        {
          unique: true,
          name: 'expense_payers_expense_user_unique',
        },
    );

    await queryInterface.addIndex(
        'expense_payers',
        ['expenseId', 'friendId'],
        {
          unique: true,
          name: 'expense_payers_expense_friend_unique',
        },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
        'expense_payers',
        'expense_payers_expense_friend_unique',
    );

    await queryInterface.removeIndex(
        'expense_payers',
        'expense_payers_expense_user_unique',
    );

    await queryInterface.sequelize.query(`
      ALTER TABLE expense_payers
      DROP CONSTRAINT IF EXISTS expense_payers_amount_positive;
    `);
  },
};
