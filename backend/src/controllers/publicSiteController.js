const { asyncHandler } = require('../middlewares/errorHandler');
const { RestaurantSetting, Product, Category } = require('../models');

const site = asyncHandler(async (req, res) => {
  const row = await RestaurantSetting.findByPk(1);
  const s = row ? row.get({ plain: true }) : {};
  res.json({
    restaurant_name: s.restaurant_name || 'Amba Refreshment',
    tagline: s.tagline || '',
    description: s.description || '',
    address: s.address || '',
    phone: s.phone || '',
    email: s.email || '',
    hours_text: s.hours_text || '',
    map_embed_url: s.map_embed_url || '',
  });
});

const menu = asyncHandler(async (req, res) => {
  const categories = await Category.findAll({ order: [['sort_order', 'ASC'], ['id', 'ASC']] });
  const products = await Product.findAll({
    where: { is_available: true },
    include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'sort_order'] }],
    order: [['id', 'ASC']],
  });
  res.json({
    categories: categories.map((c) => c.get({ plain: true })),
    products: products.map((p) => {
      const x = p.get({ plain: true });
      return {
        ...x,
        price: Number(x.price),
        stock_quantity: Number(x.stock_quantity ?? 0),
      };
    }),
  });
});

module.exports = { site, menu };
