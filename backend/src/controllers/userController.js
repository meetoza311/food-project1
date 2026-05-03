const bcrypt = require('bcrypt');
const { asyncHandler } = require('../middlewares/errorHandler');
const { User, Role } = require('../models');

function normalizeRoleIds(body) {
  if (body.role_ids?.length) return [...new Set(body.role_ids)];
  if (body.role_id) return [body.role_id];
  return [];
}

const list = asyncHandler(async (req, res) => {
  const rows = await User.findAll({
    attributes: { exclude: ['password_hash'] },
    include: [
      { model: Role, as: 'role', attributes: ['id', 'name'] },
      { model: Role, as: 'roles', through: { attributes: [] }, attributes: ['id', 'name'] },
    ],
    order: [['id', 'ASC']],
  });
  res.json(rows.map(formatUser));
});

const create = asyncHandler(async (req, res) => {
  const roleIds = normalizeRoleIds(req.body);
  if (!roleIds.length) {
    const e = new Error('At least one role required');
    e.status = 400;
    throw e;
  }
  const hash = await bcrypt.hash(req.body.password, 10);
  const user = await User.create({
    email: req.body.email.toLowerCase().trim(),
    password_hash: hash,
    full_name: req.body.full_name,
    role_id: roleIds[0],
  });
  await user.setRoles(roleIds);
  const withRole = await User.findByPk(user.id, {
    attributes: { exclude: ['password_hash'] },
    include: [
      { model: Role, as: 'role', attributes: ['id', 'name'] },
      { model: Role, as: 'roles', through: { attributes: [] }, attributes: ['id', 'name'] },
    ],
  });
  res.status(201).json(formatUser(withRole));
});

const update = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id, {
    include: [{ model: Role, as: 'roles', through: { attributes: [] } }],
  });
  if (!user) {
    const e = new Error('User not found');
    e.status = 404;
    throw e;
  }
  const { email, full_name, password } = req.body;
  if (email) user.email = email.toLowerCase().trim();
  if (full_name) user.full_name = full_name;
  if (password) user.password_hash = await bcrypt.hash(password, 10);
  const roleIds = normalizeRoleIds(req.body);
  if (roleIds.length) {
    user.role_id = roleIds[0];
    await user.setRoles(roleIds);
  }
  await user.save();
  const withRole = await User.findByPk(user.id, {
    attributes: { exclude: ['password_hash'] },
    include: [
      { model: Role, as: 'role', attributes: ['id', 'name'] },
      { model: Role, as: 'roles', through: { attributes: [] }, attributes: ['id', 'name'] },
    ],
  });
  res.json(formatUser(withRole));
});

const remove = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id, {
    include: [{ model: Role, as: 'roles', through: { attributes: [] } }],
  });
  if (!user) {
    const e = new Error('User not found');
    e.status = 404;
    throw e;
  }
  if (user.id === req.user.id) {
    const e = new Error('Cannot delete yourself');
    e.status = 400;
    throw e;
  }
  const roleNames = (user.roles || []).map((r) => r.name);
  if (roleNames.includes('SUPER_ADMIN')) {
    const e = new Error('Cannot delete a super admin account');
    e.status = 400;
    throw e;
  }
  await user.destroy();
  res.status(204).end();
});

function formatUser(u) {
  const plain = u.get ? u.get({ plain: true }) : u;
  const roleObjs = (plain.roles || []).length ? plain.roles : plain.role ? [plain.role] : [];
  const roles = roleObjs.map((r) => ({ id: r.id, name: r.name }));
  return {
    id: plain.id,
    email: plain.email,
    full_name: plain.full_name,
    role_id: plain.role_id,
    role: plain.role,
    roles,
  };
}

module.exports = { list, create, update, remove };
