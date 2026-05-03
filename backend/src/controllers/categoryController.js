const { asyncHandler } = require('../middlewares/errorHandler');
const { Category } = require('../models');

const list = asyncHandler(async (req, res) => {
  const rows = await Category.findAll({ order: [['sort_order', 'ASC'], ['id', 'ASC']] });
  res.json(rows);
});

const create = asyncHandler(async (req, res) => {
  const c = await Category.create(req.body);
  res.status(201).json(c);
});

const update = asyncHandler(async (req, res) => {
  const c = await Category.findByPk(req.params.id);
  if (!c) {
    const e = new Error('Category not found');
    e.status = 404;
    throw e;
  }
  await c.update(req.body);
  res.json(c);
});

const remove = asyncHandler(async (req, res) => {
  const c = await Category.findByPk(req.params.id);
  if (!c) {
    const e = new Error('Category not found');
    e.status = 404;
    throw e;
  }
  await c.destroy();
  res.status(204).end();
});

module.exports = { list, create, update, remove };
