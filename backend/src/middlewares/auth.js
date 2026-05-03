const jwt = require('jsonwebtoken');
const { User, Role } = require('../models');
const jwtConfig = require('../config/jwt');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      const e = new Error('Authentication required');
      e.status = 401;
      throw e;
    }
    const payload = jwt.verify(token, jwtConfig.secret);
    const user = await User.findByPk(payload.sub, {
      include: [
        { model: Role, as: 'roles', through: { attributes: [] }, attributes: ['id', 'name'] },
        { model: Role, as: 'role', attributes: ['id', 'name'] },
      ],
    });
    if (!user) {
      const e = new Error('User not found');
      e.status = 401;
      throw e;
    }
    const fromJunction = (user.roles || []).map((r) => r.name).filter(Boolean);
    const roleNames = fromJunction.length ? fromJunction : user.role?.name ? [user.role.name] : [];
    req.user = {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: roleNames[0] || null,
      role_id: user.role_id,
      roles: roleNames,
    };
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      err.status = 401;
      err.message = 'Invalid or expired token';
    }
    next(err);
  }
}

function requireRoles(...allowed) {
  return (req, res, next) => {
    const roles = req.user?.roles?.length ? req.user.roles : req.user?.role ? [req.user.role] : [];
    if (!req.user || !roles.some((r) => allowed.includes(r))) {
      const e = new Error('Forbidden');
      e.status = 403;
      return next(e);
    }
    next();
  };
}

module.exports = { authenticate, requireRoles };
