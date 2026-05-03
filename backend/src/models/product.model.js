const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Product extends Model {
    static associate(models) {
      Product.belongsTo(models.Category, { foreignKey: 'category_id', as: 'category' });
      Product.hasMany(models.OrderItem, { foreignKey: 'product_id', as: 'orderItems' });
    }
  }
  Product.init(
    {
      name: { type: DataTypes.STRING(255), allowNull: false },
      category_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      image_url: { type: DataTypes.STRING(512), allowNull: true },
      is_available: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      stock_quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 50 },
    },
    {
      sequelize,
      modelName: 'Product',
      tableName: 'products',
      underscored: true,
      timestamps: true,
    },
  );
  return Product;
};
