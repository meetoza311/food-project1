const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      Category.hasMany(models.Product, { foreignKey: 'category_id', as: 'products' });
    }
  }
  Category.init(
    {
      name: { type: DataTypes.STRING(128), allowNull: false },
      sort_order: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
    },
    {
      sequelize,
      modelName: 'Category',
      tableName: 'categories',
      underscored: true,
      timestamps: true,
    },
  );
  return Category;
};
