const { asyncHandler } = require('../middlewares/errorHandler');
const { Role } = require('../models');

const list = asyncHandler(async (req, res) => {
  const rows = await Role.findAll({ order: [['id', 'ASC']] });
  res.json(rows);
});

module.exports = { list };
