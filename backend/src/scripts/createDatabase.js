/**
 * Creates MySQL database from .env if it does not exist (no mysql CLI required).
 * Usage: node src/scripts/createDatabase.js
 */
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const safeName = (name) => {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid DB_NAME (use letters, numbers, underscore only): ${name}`);
  }
  return name;
};

async function main() {
  const dbName = safeName(process.env.DB_NAME || 'amba_refreshment');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
  });
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  console.log(`Database "${dbName}" is ready.`);
  await conn.end();
}

main().catch((err) => {
  console.error('db:create failed:', err.message);
  process.exit(1);
});
