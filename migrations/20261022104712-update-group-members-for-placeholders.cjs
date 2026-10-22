
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('group_members', 'userId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.addColumn('group_members', 'friendId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'friends',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.sequelize.query(`
      ALTER TABLE group_members
      ADD CONSTRAINT group_members_person_check
      CHECK (
        ("userId" IS NOT NULL AND "friendId" IS NULL)
        OR
        ("userId" IS NULL AND "friendId" IS NOT NULL)
      );
    `);

    await queryInterface.addIndex('group_members', ['friendId']);

    await queryInterface.addConstraint('group_members', {
      fields: ['groupId', 'friendId'],
      type: 'unique',
      name: 'group_members_group_friend_unique',
    });
  },

  async down(queryInterface, Sequelize) {
    const [placeholderCount] = await queryInterface.sequelize.query(`
      SELECT COUNT(*)::integer AS count
      FROM group_members
      WHERE "friendId" IS NOT NULL;
    `);

    if (Number(placeholderCount[0].count) > 0) {
      throw new Error(
          'Cannot roll back while placeholder group members exist',
      );
    }

    await queryInterface.removeIndex(
        'group_members',
        ['friendId'],
    );

    await queryInterface.sequelize.query(`
      ALTER TABLE group_members
      DROP CONSTRAINT group_members_person_check;
    `);

    await queryInterface.removeConstraint(
    'group_members',
    'group_members_group_friend_unique',
    );

    await queryInterface.removeColumn(
        'group_members',
        'friendId',
    );

    await queryInterface.changeColumn('group_members', 'userId', {
      type: Sequelize.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    });
  },
};
