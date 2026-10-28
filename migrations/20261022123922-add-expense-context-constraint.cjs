
'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses
      ADD CONSTRAINT expenses_context_check
      CHECK (
        ("groupId" IS NOT NULL AND "friendId" IS NULL)
        OR
        ("groupId" IS NULL AND "friendId" IS NOT NULL)
      );
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses
      DROP CONSTRAINT IF EXISTS expenses_context_check;
    `);
  },
};
