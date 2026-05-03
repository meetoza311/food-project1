const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class RestaurantSetting extends Model {}
  RestaurantSetting.init(
    {
      id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, defaultValue: 1 },
      restaurant_name: { type: DataTypes.STRING(255), allowNull: false },
      tagline: { type: DataTypes.STRING(255), allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      address: { type: DataTypes.STRING(512), allowNull: true },
      phone: { type: DataTypes.STRING(64), allowNull: true },
      email: { type: DataTypes.STRING(128), allowNull: true },
      hours_text: { type: DataTypes.STRING(255), allowNull: true },
      map_embed_url: { type: DataTypes.STRING(1024), allowNull: true },
    },
    {
      sequelize,
      modelName: 'RestaurantSetting',
      tableName: 'restaurant_settings',
      underscored: true,
      timestamps: true,
    },
  );
  return RestaurantSetting;
};
