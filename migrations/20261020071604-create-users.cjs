'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },

      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },

      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },

      password: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      phoneNumber: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },

      profilePhoto: {
        type: Sequelize.TEXT,
        allowNull: true,
      },

      defaultCurrency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR',
      },

      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'active',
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

      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });
  },

  async down (queryInterface) {
   await queryInterface.dropTable('users');
  }
};
