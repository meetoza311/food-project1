const { Model } = require('sequelize');

module.exports = (sequelize) => {
  class UserRole extends Model {
    static associate() {}
  }
  UserRole.init(
    {},
    {
      sequelize,
      modelName: 'UserRole',
      tableName: 'user_roles',
      underscored: true,
      timestamps: false,
    },
  );
  return UserRole;
};
