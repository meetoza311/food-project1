const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, Role } = require('../models');
const jwtConfig = require('../config/jwt');

async function login(email, password) {
  const user = await User.findOne({
    where: { email: email.toLowerCase().trim() },
    include: [
      { model: Role, as: 'roles', through: { attributes: [] }, attributes: ['id', 'name'] },
      { model: Role, as: 'role', attributes: ['id', 'name'] },
    ],
  });
  if (!user) {
    const e = new Error('Invalid email or password');
    e.status = 401;
    throw e;
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    const e = new Error('Invalid email or password');
    e.status = 401;
    throw e;
  }
  const fromJunction = (user.roles || []).map((r) => r.name).filter(Boolean);
  const roleNames = fromJunction.length ? fromJunction : user.role?.name ? [user.role.name] : [];
  const token = jwt.sign({ sub: user.id, roles: roleNames }, jwtConfig.secret, { expiresIn: jwtConfig.expiresIn });
  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: roleNames[0] || null,
      role_id: user.role_id,
      roles: roleNames,
    },
  };
}

module.exports = { login };
