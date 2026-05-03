const { asyncHandler } = require('../middlewares/errorHandler');
const { Product, Category } = require('../models');
const socketHub = require('../socket/socketHub');

function stockActorLabel(req) {
  const roles = req.user?.roles || [];
  if (roles.includes('SUPER_ADMIN')) return 'Super admin';
  if (roles.includes('KITCHEN_ADMIN')) return 'Kitchen';
  return 'Staff';
}

const list = asyncHandler(async (req, res) => {
  const rows = await Product.findAll({
    include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'sort_order'] }],
    order: [['id', 'ASC']],
  });
  res.json(rows.map((p) => formatProduct(p)));
});

const DEFAULT_IMG =
  process.env.DEFAULT_PRODUCT_IMAGE ||
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80';

const create = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (!body.image_url) body.image_url = DEFAULT_IMG;
  if (body.stock_quantity === undefined || body.stock_quantity === null) body.stock_quantity = 50;
  const sq = Number(body.stock_quantity);
  if (sq === 0) body.is_available = false;
  else if (body.is_available === undefined) body.is_available = true;
  const p = await Product.create(body);
  const full = await Product.findByPk(p.id, { include: [{ model: Category, as: 'category' }] });
  res.status(201).json(formatProduct(full));
});

const update = asyncHandler(async (req, res) => {
  const p = await Product.findByPk(req.params.id);
  if (!p) {
    const e = new Error('Product not found');
    e.status = 404;
    throw e;
  }
  const merged = { ...p.get({ plain: true }), ...req.body };
  const nextStock = merged.stock_quantity != null ? Number(merged.stock_quantity) : Number(p.stock_quantity);
  const nextAvail = typeof merged.is_available === 'boolean' ? merged.is_available : p.is_available;
  if (nextAvail && nextStock === 0) {
    const e = new Error('Cannot list on menu with zero stock — set stock first or leave hidden');
    e.status = 400;
    throw e;
  }
  await p.update(req.body);
  const full = await Product.findByPk(p.id, { include: [{ model: Category, as: 'category' }] });
  res.json(formatProduct(full));
});

const remove = asyncHandler(async (req, res) => {
  const p = await Product.findByPk(req.params.id);
  if (!p) {
    const e = new Error('Product not found');
    e.status = 404;
    throw e;
  }
  await p.destroy();
  res.status(204).end();
});

const patchStock = asyncHandler(async (req, res) => {
  const p = await Product.findByPk(req.params.id);
  if (!p) {
    const e = new Error('Product not found');
    e.status = 404;
    throw e;
  }
  const roles = req.user?.roles || [];
  const superAdmin = roles.includes('SUPER_ADMIN');
  const { is_available, stock_quantity: stockQtyBody, add_quantity: addQty } = req.body;

  if ((stockQtyBody != null || addQty != null) && !superAdmin) {
    const e = new Error('Only super admin can change stock quantity');
    e.status = 403;
    throw e;
  }

  if (addQty != null) {
    p.stock_quantity = Number(p.stock_quantity) + Number(addQty);
  }
  if (stockQtyBody != null) {
    p.stock_quantity = Number(stockQtyBody);
  }

  const explicitAvail = typeof is_available === 'boolean';
  if (explicitAvail) {
    if (is_available && Number(p.stock_quantity) === 0) {
      const e = new Error('Cannot enable on menu while stock is 0 — add stock first, then enable');
      e.status = 400;
      throw e;
    }
    p.is_available = is_available;
  }

  await p.save();
  const full = await Product.findByPk(p.id, { include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'sort_order'] }] });
  const plain = formatProduct(full);
  const actor = stockActorLabel(req);
  const parts = [];
  if (addQty != null || stockQtyBody != null) {
    parts.push(`"${plain.name}" stock is now ${plain.stock_quantity} units.`);
  }
  if (explicitAvail) {
    parts.push(
      plain.is_available ? `On the order desk (${actor}).` : `Hidden from the order desk (${actor}).`,
    );
  }
  const message = parts.join(' ') || `"${plain.name}" inventory updated (${actor}).`;
  socketHub.emitAppNotify({
    type: 'product_stock',
    message,
    is_available: plain.is_available,
    stock_quantity: plain.stock_quantity,
    audience: ['SUPER_ADMIN', 'COUNTER_ADMIN', 'KITCHEN_ADMIN'],
  });
  socketHub.emitProductStockChanged(plain);
  res.json(plain);
});

function formatProduct(p) {
  const x = p.get ? p.get({ plain: true }) : p;
  return {
    ...x,
    price: Number(x.price),
    stock_quantity: Number(x.stock_quantity ?? 0),
  };
}

module.exports = { list, create, update, remove, patchStock };
