const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { corsOrigin } = require('./config/corsOrigins');
const { errorHandler } = require('./middlewares/errorHandler');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const productsRoutes = require('./routes/products.routes');
const ordersRoutes = require('./routes/orders.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const categoriesRoutes = require('./routes/categories.routes');
const rolesRoutes = require('./routes/roles.routes');
const publicRoutes = require('./routes/public.routes');
const restaurantRoutes = require('./routes/restaurant.routes');

const app = express();

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, name: 'Amba Refreshment API' }));

app.use('/api/public', publicRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/restaurant', restaurantRoutes);

app.use(errorHandler);

module.exports = app;
