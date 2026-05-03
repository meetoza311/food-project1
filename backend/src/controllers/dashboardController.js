const { Op } = require('sequelize');
const { asyncHandler } = require('../middlewares/errorHandler');
const { Order, OrderItem, Product } = require('../models');

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

function aggregateOrders(orders) {
  const revenue = orders.reduce((s, o) => s + Number(o.total_amount), 0);
  const itemCounts = {};
  for (const o of orders) {
    for (const it of o.items || []) {
      const name = it.product?.name || `Product ${it.product_id}`;
      itemCounts[name] = (itemCounts[name] || 0) + it.quantity;
    }
  }
  const topSelling = Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, qty]) => ({ name, qty }));
  const revenueByDay = {};
  for (const o of orders) {
    const d = new Date(o.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    revenueByDay[key] = (revenueByDay[key] || 0) + Number(o.total_amount);
  }
  const revenueTrend = Object.entries(revenueByDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, rev]) => ({ date, revenue: rev }));
  return { orderCount: orders.length, revenue, topSelling, revenueTrend, itemCounts };
}

const stats = asyncHandler(async (req, res) => {
  const now = new Date();
  const todayOrders = await Order.findAll({
    where: { createdAt: { [Op.between]: [startOfDay(now), endOfDay(now)] } },
    include: [{ model: OrderItem, as: 'items' }],
  });
  const monthOrders = await Order.findAll({
    where: { createdAt: { [Op.between]: [startOfMonth(now), endOfMonth(now)] } },
    include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
  });

  const todayRevenue = todayOrders.reduce((s, o) => s + Number(o.total_amount), 0);
  const monthAgg = aggregateOrders(monthOrders);

  let customRange = null;
  if (req.query.date_from && req.query.date_to) {
    const from = startOfDay(new Date(req.query.date_from));
    const to = endOfDay(new Date(req.query.date_to));
    const rangeOrders = await Order.findAll({
      where: { createdAt: { [Op.between]: [from, to] } },
      include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
    });
    customRange = aggregateOrders(rangeOrders);
  }

  res.json({
    today: {
      orderCount: todayOrders.length,
      revenue: todayRevenue,
    },
    month: {
      orderCount: monthAgg.orderCount,
      revenue: monthAgg.revenue,
      topSelling: monthAgg.topSelling,
      revenueTrend: monthAgg.revenueTrend,
      itemCounts: monthAgg.itemCounts,
    },
    customRange,
  });
});

module.exports = { stats };
