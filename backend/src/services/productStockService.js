const { Product, OrderItem, Category } = require('../models');
const socketHub = require('../socket/socketHub');

function aggregateItemsQuantities(items) {
  const m = new Map();
  for (const row of items) {
    const id = Number(row.product_id);
    const q = Number(row.quantity) || 0;
    if (!id || q < 1) continue;
    m.set(id, (m.get(id) || 0) + q);
  }
  return m;
}

/**
 * Lock rows in stable order; ensure each product is orderable with enough stock.
 * @param {Map<number, number>} aggregateMap product_id -> total qty
 * @param {import('sequelize').Transaction} transaction
 */
async function assertProductsOrderable(aggregateMap, transaction) {
  const ids = [...aggregateMap.keys()].sort((a, b) => a - b);
  for (const id of ids) {
    const need = aggregateMap.get(id);
    const p = await Product.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!p || !p.is_available || Number(p.stock_quantity) < need) {
      const label = p?.name || `id ${id}`;
      const e = new Error(`Not enough stock or item off menu: ${label}`);
      e.status = 400;
      throw e;
    }
  }
}

/**
 * Decrement stock; zero stock forces is_available false.
 * @returns {Promise<{ id: number, name: string }[]>}
 */
async function consumeQuantities(aggregateMap, transaction) {
  const depleted = [];
  const ids = [...aggregateMap.keys()].sort((a, b) => a - b);
  for (const id of ids) {
    const need = aggregateMap.get(id);
    const p = await Product.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    const next = Number(p.stock_quantity) - need;
    p.stock_quantity = Math.max(0, next);
    if (p.stock_quantity === 0) p.is_available = false;
    await p.save({ transaction });
    if (p.stock_quantity === 0) depleted.push({ id: p.id, name: p.name });
  }
  return depleted;
}

/** Add quantities back (e.g. order deleted or lines replaced before re-reserving). */
async function restoreQuantitiesFromOrderItems(orderItems, transaction) {
  const m = new Map();
  for (const it of orderItems) {
    const id = Number(it.product_id);
    const q = Number(it.quantity) || 0;
    m.set(id, (m.get(id) || 0) + q);
  }
  const ids = [...m.keys()].sort((a, b) => a - b);
  for (const id of ids) {
    const add = m.get(id);
    const p = await Product.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    const before = Number(p.stock_quantity);
    p.stock_quantity = before + add;
    await p.save({ transaction });
  }
}

async function loadOrderItems(orderId, transaction) {
  return OrderItem.findAll({ where: { order_id: orderId }, transaction });
}

function emitDepletedAndRefresh(depleted) {
  for (const d of depleted) {
    socketHub.emitAppNotify({
      type: 'stock_depleted',
      message: `Out of stock: "${d.name}" — quantity is 0. Item hidden from order desk until restocked.`,
      product_id: d.id,
      audience: ['SUPER_ADMIN'],
    });
  }
}

async function broadcastProductsByIds(ids, transaction) {
  const unique = [...new Set(ids)];
  for (const id of unique) {
    const full = await Product.findByPk(id, {
      transaction,
      include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'sort_order'] }],
    });
    if (full) {
      const x = full.get({ plain: true });
      socketHub.emitProductStockChanged({ ...x, price: Number(x.price), stock_quantity: Number(x.stock_quantity) });
    }
  }
}

module.exports = {
  aggregateItemsQuantities,
  assertProductsOrderable,
  consumeQuantities,
  restoreQuantitiesFromOrderItems,
  loadOrderItems,
  emitDepletedAndRefresh,
  broadcastProductsByIds,
};
