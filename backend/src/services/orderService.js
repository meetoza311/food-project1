const { Op } = require('sequelize');
const { Order, OrderItem, Product, User, Role } = require('../models');

function ymd(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

async function nextOrderNumber() {
  const d = new Date();
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const legacyPrefix = `AR-${y}${mo}${day}`;
  const slashPrefix = `AR-${y}/${mo}/${day}`;
  const count = await Order.count({
    where: {
      [Op.or]: [
        { order_number: { [Op.like]: `${legacyPrefix}-%` } },
        { order_number: { [Op.like]: `${slashPrefix}-%` } },
      ],
    },
  });
  return `${slashPrefix}-${String(count + 1).padStart(4, '0')}`;
}

async function nextDailyToken(serviceDateStr) {
  const max = await Order.max('daily_token', { where: { service_date: serviceDateStr } });
  return (max || 0) + 1;
}

async function loadOrderFull(id) {
  return Order.findByPk(id, {
    include: [
      {
        model: OrderItem,
        as: 'items',
        include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'price', 'image_url'] }],
      },
      { model: User, as: 'creator', attributes: ['id', 'email', 'full_name'], include: [{ model: Role, as: 'role', attributes: ['name'] }] },
    ],
  });
}

function toPlain(order) {
  if (!order) return null;
  const o = order.get({ plain: true });
  return {
    id: o.id,
    order_number: o.order_number,
    daily_token: o.daily_token,
    service_date: o.service_date,
    status: o.status,
    total_amount: Number(o.total_amount),
    created_by: o.created_by,
    created_at: o.createdAt,
    updated_at: o.updatedAt,
    items: (o.items || []).map((it) => ({
      id: it.id,
      product_id: it.product_id,
      quantity: it.quantity,
      price_snapshot: Number(it.price_snapshot),
      line_status: it.line_status || 'pending',
      product: it.product
        ? {
            id: it.product.id,
            name: it.product.name,
            price: Number(it.product.price),
            image_url: it.product.image_url || null,
          }
        : null,
    })),
    creator: o.creator
      ? {
          id: o.creator.id,
          email: o.creator.email,
          full_name: o.creator.full_name,
          role: o.creator.role?.name,
        }
      : null,
  };
}

module.exports = { nextOrderNumber, nextDailyToken, loadOrderFull, toPlain, ymd };
