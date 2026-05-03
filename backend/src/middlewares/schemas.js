const Joi = require('joi');

/** Allows internal / dev domains like @amba.local (Joi's default .email() rejects unknown TLDs). */
const emailSchema = Joi.string()
  .trim()
  .max(255)
  .email({ tlds: { allow: false } })
  .required();

const emailSchemaOptional = Joi.string().trim().max(255).email({ tlds: { allow: false } });

const login = Joi.object({
  email: emailSchema,
  password: Joi.string().min(6).required(),
});

const createUser = Joi.object({
  email: emailSchema,
  password: Joi.string().min(6).required(),
  full_name: Joi.string().min(2).max(128).required(),
  role_id: Joi.number().integer().positive(),
  role_ids: Joi.array().items(Joi.number().integer().positive()).min(1),
})
  .or('role_id', 'role_ids')
  .messages({ 'object.missing': 'role_id or role_ids is required' });

const updateUser = Joi.object({
  email: emailSchemaOptional,
  password: Joi.string().min(6).allow('', null),
  full_name: Joi.string().min(2).max(128),
  role_id: Joi.number().integer().positive(),
  role_ids: Joi.array().items(Joi.number().integer().positive()).min(1),
}).min(1);

const createProduct = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  category_id: Joi.number().integer().positive().required(),
  price: Joi.number().min(0).required(),
  image_url: Joi.string().max(512).allow('', null),
  is_available: Joi.boolean(),
  stock_quantity: Joi.number().integer().min(0).max(999999),
});

const updateProduct = Joi.object({
  name: Joi.string().min(1).max(255),
  category_id: Joi.number().integer().positive(),
  price: Joi.number().min(0),
  image_url: Joi.string().max(512).allow('', null),
  is_available: Joi.boolean(),
  stock_quantity: Joi.number().integer().min(0).max(999999),
}).min(1);

const orderItems = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.number().integer().positive().required(),
        quantity: Joi.number().integer().min(1).max(999).required(),
      }),
    )
    .min(1)
    .required(),
});

const updateOrderItems = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.number().integer().positive().required(),
        quantity: Joi.number().integer().min(1).max(999).required(),
      }),
    )
    .min(1)
    .required(),
});

const orderStatus = Joi.object({
  status: Joi.string().valid('pending', 'accepted', 'preparing', 'done').required(),
});

const orderItemLineStatus = Joi.object({
  line_status: Joi.string().valid('pending', 'preparing', 'done').required(),
});

const createCategory = Joi.object({
  name: Joi.string().min(1).max(128).required(),
  sort_order: Joi.number().integer().min(0),
});

const patchStock = Joi.object({
  is_available: Joi.boolean(),
  stock_quantity: Joi.number().integer().min(0).max(999999),
  add_quantity: Joi.number().integer().min(1).max(999999),
})
  .or('is_available', 'stock_quantity', 'add_quantity')
  .messages({ 'object.missing': 'Provide is_available and/or stock_quantity and/or add_quantity' });

module.exports = {
  login,
  createUser,
  updateUser,
  createProduct,
  updateProduct,
  orderItems,
  updateOrderItems,
  orderStatus,
  orderItemLineStatus,
  createCategory,
  patchStock,
};
