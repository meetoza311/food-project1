'use strict';

/** @param {import('sequelize').QueryInterface} queryInterface */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('products', 'stock_quantity', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 50,
    });
    await queryInterface.sequelize.query('UPDATE products SET stock_quantity = 50 WHERE stock_quantity IS NULL');
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('products', 'stock_quantity');
  },
};
