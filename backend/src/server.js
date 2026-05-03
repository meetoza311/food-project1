const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const db = require('./models');
const { initSocket } = require('./socket/socket');

const port = process.env.PORT || 4000;

const server = http.createServer(app);
initSocket(server);

db.sequelize
  .authenticate()
  .then(() => {
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`\nPort ${port} is already in use (another API or old nodemon).\n`);
        console.error('Free it, then start again:\n');
        console.error(`  lsof -i :${port} -t | xargs kill -9\n`);
        console.error('Or use another port: PORT=4001 npm run dev\n');
      } else {
        console.error('Server error:', err);
      }
      process.exit(1);
    });
    server.listen(port, () => {
      console.log(`Amba API listening on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    if (String(err.message).includes('Unknown database')) {
      console.error('\n→ Create the database, then migrate + seed:\n');
      console.error('   cd backend && npm run db:setup\n');
      console.error('   (or: npm run db:create && npm run db:migrate && npm run db:seed)\n');
    }
    process.exit(1);
  });
