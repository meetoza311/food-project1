const { Op } = require('sequelize');
const { asyncHandler } = require('../middlewares/errorHandler');
const { Order, OrderItem, Product } = require('../models');
const orderService = require('../services/orderService');
const socketHub = require('../socket/socketHub');
const productStockService = require('../services/productStockService');
const { buildInvoicePdf } = require('../utils/pdfGenerator');

function listWhereForUser(req) {
  const roles = req.user.roles?.length ? req.user.roles : req.user.role ? [req.user.role] : [];
  const superAdmin = roles.includes('SUPER_ADMIN');
  const counter = roles.includes('COUNTER_ADMIN');
  const where = {};

  if (req.query.status) where.status = req.query.status;

  if (counter && !superAdmin) {
    where.service_date = orderService.ymd(new Date());
  } else if (req.query.today_only === '1') {
    where.service_date = orderService.ymd(new Date());
  } else if (req.query.date_from || req.query.date_to) {
    where.service_date = {};
    if (req.query.date_from) where.service_date[Op.gte] = req.query.date_from;
    if (req.query.date_to) where.service_date[Op.lte] = req.query.date_to;
  }

  return where;
}

async function syncAllLineItemsToOrderStatus(orderId, status, transaction) {
  const line = status === 'done' ? 'done' : 'pending';
  await OrderItem.update({ line_status: line }, { where: { order_id: orderId }, transaction });
}

async function maybeMarkOrderDoneFromLines(order) {
  const items = await OrderItem.findAll({ where: { order_id: order.id } });
  if (!items.length) return order;
  const allDone = items.every((i) => i.line_status === 'done');
  if (allDone && order.status !== 'done') {
    order.status = 'done';
    await order.save();
    const full = await orderService.loadOrderFull(order.id);
    const payload = orderService.toPlain(full);
    socketHub.emitOrderStatusChanged(payload);
    socketHub.emitOrderUpdated(payload);
    return order.reload();
  }
  return order;
}

const list = asyncHandler(async (req, res) => {
  const where = listWhereForUser(req);
  const limit = Math.min(Number(req.query.limit) || 500, 2000);
  const rows = await Order.findAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'image_url'] }] }],
  });
  res.json(rows.map((o) => orderService.toPlain(o)));
});

const getById = asyncHandler(async (req, res) => {
  const order = await orderService.loadOrderFull(req.params.id);
  if (!order) {
    const e = new Error('Order not found');
    e.status = 404;
    throw e;
  }
  res.json(orderService.toPlain(order));
});

const create = asyncHandler(async (req, res) => {
  const { items } = req.body;
  const serviceDate = orderService.ymd(new Date());
  const agg = productStockService.aggregateItemsQuantities(items);
  const t = await Order.sequelize.transaction();
  try {
    await productStockService.assertProductsOrderable(agg, t);
    let total = 0;
    const lines = [];
    for (const row of items) {
      const product = await Product.findByPk(row.product_id, { transaction: t });
      const unit = Number(product.price);
      const sub = unit * row.quantity;
      total += sub;
      lines.push({ product_id: product.id, quantity: row.quantity, price_snapshot: unit });
    }
    const order_number = await orderService.nextOrderNumber();
    const daily_token = await orderService.nextDailyToken(serviceDate);
    const order = await Order.create(
      {
        order_number,
        daily_token,
        service_date: serviceDate,
        status: 'pending',
        total_amount: total,
        created_by: req.user.id,
      },
      { transaction: t },
    );
    for (const line of lines) {
      await OrderItem.create({ ...line, order_id: order.id, line_status: 'pending' }, { transaction: t });
    }
    const depleted = await productStockService.consumeQuantities(agg, t);
    await t.commit();
    productStockService.emitDepletedAndRefresh(depleted);
    await productStockService.broadcastProductsByIds([...agg.keys()], null);
    const full = await orderService.loadOrderFull(order.id);
    const payload = orderService.toPlain(full);
    socketHub.emitOrderCreated(payload);
    socketHub.emitAppNotify({
      type: 'order_created',
      message: `New order · Token #${payload.daily_token} · ${payload.order_number}`,
      order_id: payload.id,
      audience: ['SUPER_ADMIN', 'KITCHEN_ADMIN'],
    });
    res.status(201).json(payload);
  } catch (err) {
    await t.rollback();
    throw err;
  }
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findByPk(req.params.id);
  if (!order) {
    const e = new Error('Order not found');
    e.status = 404;
    throw e;
  }
  const t = await Order.sequelize.transaction();
  try {
    order.status = status;
    await order.save({ transaction: t });
    if (status === 'done') {
      await syncAllLineItemsToOrderStatus(order.id, 'done', t);
    }
    await t.commit();
    const full = await orderService.loadOrderFull(order.id);
    const payload = orderService.toPlain(full);
    socketHub.emitOrderStatusChanged(payload);
    socketHub.emitOrderUpdated(payload);
    socketHub.emitAppNotify({
      type: 'order_status',
      message: `Order ${payload.order_number} → ${payload.status}`,
      order_id: payload.id,
      audience: ['SUPER_ADMIN', 'COUNTER_ADMIN', 'KITCHEN_ADMIN'],
    });
    res.json(payload);
  } catch (e) {
    await t.rollback();
    throw e;
  }
});

const updateItems = asyncHandler(async (req, res) => {
  const order = await Order.findByPk(req.params.id);
  if (!order) {
    const e = new Error('Order not found');
    e.status = 404;
    throw e;
  }
  if (order.status === 'done') {
    const e = new Error('Cannot edit completed order');
    e.status = 400;
    throw e;
  }
  const { items } = req.body;
  const aggNew = productStockService.aggregateItemsQuantities(items);
  const t = await Order.sequelize.transaction();
  try {
    const oldItems = await productStockService.loadOrderItems(order.id, t);
    const oldIds = oldItems.map((i) => i.product_id);
    await productStockService.restoreQuantitiesFromOrderItems(oldItems, t);
    await OrderItem.destroy({ where: { order_id: order.id }, transaction: t });
    await productStockService.assertProductsOrderable(aggNew, t);
    let total = 0;
    for (const row of items) {
      const product = await Product.findByPk(row.product_id, { transaction: t });
      const unit = Number(product.price);
      const sub = unit * row.quantity;
      total += sub;
      await OrderItem.create(
        { order_id: order.id, product_id: product.id, quantity: row.quantity, price_snapshot: unit, line_status: 'pending' },
        { transaction: t },
      );
    }
    order.total_amount = total;
    await order.save({ transaction: t });
    const depleted = await productStockService.consumeQuantities(aggNew, t);
    await t.commit();
    productStockService.emitDepletedAndRefresh(depleted);
    const broadcastIds = [...new Set([...oldIds, ...[...aggNew.keys()]])];
    await productStockService.broadcastProductsByIds(broadcastIds, null);
    const full = await orderService.loadOrderFull(order.id);
    const payload = orderService.toPlain(full);
    socketHub.emitOrderUpdated(payload);
    socketHub.emitAppNotify({
      type: 'order_updated',
      message: `Order updated · Token #${payload.daily_token} · ${payload.order_number}`,
      order_id: payload.id,
      audience: ['SUPER_ADMIN', 'KITCHEN_ADMIN'],
    });
    res.json(payload);
  } catch (err) {
    await t.rollback();
    throw err;
  }
});

const updateItemLineStatus = asyncHandler(async (req, res) => {
  const order = await Order.findByPk(req.params.id);
  if (!order) {
    const e = new Error('Order not found');
    e.status = 404;
    throw e;
  }
  const item = await OrderItem.findOne({ where: { id: req.params.itemId, order_id: order.id } });
  if (!item) {
    const e = new Error('Line item not found');
    e.status = 404;
    throw e;
  }
  const { line_status } = req.body;
  item.line_status = line_status;
  await item.save();
  let next = order;
  if (line_status === 'done') {
    next = await maybeMarkOrderDoneFromLines(order);
  }
  const full = await orderService.loadOrderFull(next.id);
  const payload = orderService.toPlain(full);
  socketHub.emitOrderUpdated(payload);
  socketHub.emitAppNotify({
    type: 'line_status',
    message: `${payload.order_number}: line updated`,
    order_id: payload.id,
    audience: ['SUPER_ADMIN', 'COUNTER_ADMIN', 'KITCHEN_ADMIN'],
  });
  res.json(payload);
});

const remove = asyncHandler(async (req, res) => {
  const order = await Order.findByPk(req.params.id);
  if (!order) {
    const e = new Error('Order not found');
    e.status = 404;
    throw e;
  }
  const num = order.order_number;
  const tok = order.daily_token;
  const t = await Order.sequelize.transaction();
  try {
    const oldItems = await productStockService.loadOrderItems(order.id, t);
    const oldIds = oldItems.map((i) => i.product_id);
    await productStockService.restoreQuantitiesFromOrderItems(oldItems, t);
    await order.destroy({ transaction: t });
    await t.commit();
    await productStockService.broadcastProductsByIds(oldIds, null);
    socketHub.emitOrderUpdated({ id: Number(req.params.id), deleted: true, order_number: num });
    socketHub.emitAppNotify({
      type: 'order_deleted',
      message: `Order deleted · Token #${tok} · ${num}`,
      order_id: Number(req.params.id),
      audience: ['KITCHEN_ADMIN', 'COUNTER_ADMIN'],
    });
    res.status(204).end();
  } catch (err) {
    await t.rollback();
    throw err;
  }
});

const invoice = asyncHandler(async (req, res) => {
  const order = await orderService.loadOrderFull(req.params.id);
  if (!order) {
    const e = new Error('Order not found');
    e.status = 404;
    throw e;
  }
  const plain = orderService.toPlain(order);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="invoice-${plain.order_number}.pdf"`);
  await buildInvoicePdf(res, { ...plain, createdAt: plain.created_at }, {
    name: process.env.SHOP_NAME || 'Amba Refreshment',
    address: process.env.SHOP_ADDRESS || '',
    phone: process.env.SHOP_PHONE || '',
  });
});

module.exports = {
  list,
  getById,
  create,
  updateStatus,
  updateItems,
  updateItemLineStatus,
  remove,
  invoice,
};
