'use strict';

const bcrypt = require('bcrypt');

const DEFAULT_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80';

/**
 * Idempotent: clears seed rows (FK-safe) then re-inserts.
 */
module.exports = {
  async up(queryInterface) {
    const { sequelize } = queryInterface;

    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    try {
      await queryInterface.bulkDelete('order_items', null, {});
      await queryInterface.bulkDelete('orders', null, {});
      await queryInterface.bulkDelete('products', null, {});
      await queryInterface.bulkDelete('categories', null, {});
      try {
        await queryInterface.bulkDelete('user_roles', null, {});
      } catch {
        /* table may not exist on very old DBs */
      }
      await queryInterface.bulkDelete('users', null, {});
      await queryInterface.bulkDelete('roles', null, {});
    } finally {
      await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    }

    await queryInterface.bulkInsert('roles', [
      { id: 1, name: 'SUPER_ADMIN' },
      { id: 2, name: 'COUNTER_ADMIN' },
      { id: 3, name: 'KITCHEN_ADMIN' },
    ]);

    const hash = await bcrypt.hash('Admin@123', 10);
    const now = new Date();
    await queryInterface.bulkInsert('users', [
      {
        id: 1,
        email: 'admin@amba.local',
        password_hash: hash,
        full_name: 'Super Admin',
        role_id: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        email: 'counter@amba.local',
        password_hash: hash,
        full_name: 'Counter',
        role_id: 2,
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        email: 'kitchen@amba.local',
        password_hash: hash,
        full_name: 'Kitchen',
        role_id: 3,
        created_at: now,
        updated_at: now,
      },
    ]);

    try {
      await queryInterface.bulkInsert('user_roles', [
        { user_id: 1, role_id: 1 },
        { user_id: 2, role_id: 2 },
        { user_id: 3, role_id: 3 },
      ]);
    } catch {
      /* user_roles table missing until migration */
    }

    await queryInterface.bulkInsert('categories', [
      { id: 1, name: 'Snacks & Bites', sort_order: 0, created_at: now, updated_at: now },
      { id: 2, name: 'Drinks', sort_order: 1, created_at: now, updated_at: now },
      { id: 3, name: 'Daily Specials', sort_order: 2, created_at: now, updated_at: now },
      { id: 4, name: 'Thali', sort_order: 3, created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('products', [
      { id: 1, name: 'Dabeli', category_id: 1, price: '35.00', image_url: DEFAULT_FOOD_IMG, is_available: true, stock_quantity: 50, created_at: now, updated_at: now },
      { id: 2, name: 'Samosa', category_id: 1, price: '20.00', image_url: DEFAULT_FOOD_IMG, is_available: true, stock_quantity: 50, created_at: now, updated_at: now },
      { id: 3, name: 'Vada Pav', category_id: 1, price: '25.00', image_url: DEFAULT_FOOD_IMG, is_available: true, stock_quantity: 50, created_at: now, updated_at: now },
      { id: 4, name: 'Lassi', category_id: 2, price: '45.00', image_url: DEFAULT_FOOD_IMG, is_available: true, stock_quantity: 50, created_at: now, updated_at: now },
      { id: 5, name: 'Soda (₹15)', category_id: 2, price: '15.00', image_url: DEFAULT_FOOD_IMG, is_available: true, stock_quantity: 50, created_at: now, updated_at: now },
      { id: 6, name: 'Veg Thali', category_id: 4, price: '120.00', image_url: DEFAULT_FOOD_IMG, is_available: true, stock_quantity: 50, created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    const { sequelize } = queryInterface;
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    try {
      await queryInterface.bulkDelete('order_items', null, {});
      await queryInterface.bulkDelete('orders', null, {});
      await queryInterface.bulkDelete('products', null, {});
      await queryInterface.bulkDelete('categories', null, {});
      try {
        await queryInterface.bulkDelete('user_roles', null, {});
      } catch {
        /* */
      }
      await queryInterface.bulkDelete('users', null, {});
      await queryInterface.bulkDelete('roles', null, {});
    } finally {
      await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    }
  },
};
