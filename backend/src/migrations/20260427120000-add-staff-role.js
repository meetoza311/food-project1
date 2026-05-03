'use strict';

/** Read-only role: sees today's orders only (see orderController.list). */
module.exports = {
  async up(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(
      "SELECT id FROM roles WHERE name = 'STAFF' LIMIT 1",
    );
    if (!rows.length) {
      await queryInterface.bulkInsert('roles', [{ name: 'STAFF' }]);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('roles', { name: 'STAFF' });
  },
};
