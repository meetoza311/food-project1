const { asyncHandler } = require('../middlewares/errorHandler');
const { RestaurantSetting } = require('../models');

const getOne = asyncHandler(async (req, res) => {
  let row = await RestaurantSetting.findByPk(1);
  if (!row) {
    row = await RestaurantSetting.create({
      id: 1,
      restaurant_name: 'Amba Refreshment',
      tagline: '',
      description: '',
      address: '',
      phone: '',
      email: '',
      hours_text: '',
      map_embed_url: '',
    });
  }
  res.json(row.get({ plain: true }));
});

const updateOne = asyncHandler(async (req, res) => {
  let row = await RestaurantSetting.findByPk(1);
  if (!row) {
    row = await RestaurantSetting.create({ id: 1, restaurant_name: 'Amba Refreshment' });
  }
  const allowed = ['restaurant_name', 'tagline', 'description', 'address', 'phone', 'email', 'hours_text', 'map_embed_url'];
  for (const k of allowed) {
    if (req.body[k] !== undefined) row[k] = req.body[k];
  }
  await row.save();
  res.json(row.get({ plain: true }));
});

module.exports = { getOne, updateOne };
