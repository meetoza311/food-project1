require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const common = {
  dialect: 'mysql',
  logging: false,
};

module.exports = {
  development: {
    ...common,
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'amba_refreshment',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
  },
  production: {
    ...common,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
  },
};
