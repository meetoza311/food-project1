const { Model } = require('sequelize');

const STATUSES = ['pending', 'accepted', 'preparing', 'done'];

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    static associate(models) {
      Order.belongsTo(models.User, { foreignKey: 'created_by', as: 'creator' });
      Order.hasMany(models.OrderItem, { foreignKey: 'order_id', as: 'items' });
    }
  }
  Order.init(
    {
      order_number: { type: DataTypes.STRING(32), allowNull: false, unique: true },
      status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: 'pending',
      },
      total_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      daily_token: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      service_date: { type: DataTypes.DATEONLY, allowNull: false },
      created_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    },
    {
      sequelize,
      modelName: 'Order',
      tableName: 'orders',
      underscored: true,
      timestamps: true,
    },
  );
  return Order;
};
