const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const socketHub = require('./socketHub');
const { socketCorsOrigin } = require('../config/corsOrigins');

function initSocket(httpServer) {
  const { Server } = require('socket.io');
  const io = new Server(httpServer, {
    cors: {
      origin: socketCorsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.emit('connected', { ok: true });
  });

  socketHub.setIo(io);
  return io;
}

module.exports = { initSocket };
