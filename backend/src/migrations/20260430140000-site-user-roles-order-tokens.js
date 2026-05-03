'use strict';

const { QueryTypes } = require('sequelize');

/** @param {import('sequelize').QueryInterface} queryInterface */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('restaurant_settings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, defaultValue: 1 },
      restaurant_name: { type: Sequelize.STRING(255), allowNull: false, defaultValue: 'Amba Refreshment' },
      tagline: { type: Sequelize.STRING(255), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      address: { type: Sequelize.STRING(512), allowNull: true },
      phone: { type: Sequelize.STRING(64), allowNull: true },
      email: { type: Sequelize.STRING(128), allowNull: true },
      hours_text: { type: Sequelize.STRING(255), allowNull: true },
      map_embed_url: { type: Sequelize.STRING(1024), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
    await queryInterface.sequelize.query(
      `INSERT INTO restaurant_settings (id, restaurant_name, tagline, description, address, phone, email, hours_text) VALUES
       (1, 'Amba Refreshment', 'Fresh snacks & full meals', 'Welcome to Amba Refreshment — authentic flavours, daily-fresh ingredients, and quick service for dine-in and takeaway.',
        'Your street address, City', '+91 00000 00000', 'hello@amba.local', 'Mon–Sun: 9:00 AM – 10:00 PM')`,
    );

    await queryInterface.createTable('user_roles', {
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      role_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        primaryKey: true,
        references: { model: 'roles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
    });

    await queryInterface.sequelize.query(
      'INSERT IGNORE INTO user_roles (user_id, role_id) SELECT id, role_id FROM users',
    );

    const roles = await queryInterface.sequelize.query('SELECT id, name FROM roles WHERE name IN (:a, :b)', {
      replacements: { a: 'STAFF', b: 'COUNTER_ADMIN' },
      type: QueryTypes.SELECT,
    });
    const staffId = roles.find((r) => r.name === 'STAFF')?.id;
    const counterId = roles.find((r) => r.name === 'COUNTER_ADMIN')?.id;
    if (staffId && counterId) {
      await queryInterface.sequelize.query('UPDATE users SET role_id = :cid WHERE role_id = :sid', {
        replacements: { cid: counterId, sid: staffId },
      });
      await queryInterface.sequelize.query('UPDATE user_roles SET role_id = :cid WHERE role_id = :sid', {
        replacements: { cid: counterId, sid: staffId },
      });
      await queryInterface.sequelize.query('DELETE FROM roles WHERE id = :sid', { replacements: { sid: staffId } });
    }

    await queryInterface.addColumn('orders', 'daily_token', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 1,
    });
    await queryInterface.addColumn('orders', 'service_date', {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });
    await queryInterface.sequelize.query(
      'UPDATE orders SET service_date = DATE(created_at) WHERE service_date IS NULL',
    );
    await queryInterface.changeColumn('orders', 'service_date', {
      type: Sequelize.DATEONLY,
      allowNull: false,
    });
    await queryInterface.sequelize.query('UPDATE orders SET daily_token = LEAST(id, 9999)');

    await queryInterface.sequelize.query(
      "ALTER TABLE order_items ADD COLUMN line_status ENUM('pending','preparing','done') NOT NULL DEFAULT 'pending'",
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query('ALTER TABLE order_items DROP COLUMN line_status');
    await queryInterface.removeColumn('orders', 'service_date');
    await queryInterface.removeColumn('orders', 'daily_token');
    await queryInterface.dropTable('user_roles');
    await queryInterface.dropTable('restaurant_settings');
  },
};
