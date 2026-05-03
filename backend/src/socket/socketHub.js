let io;

function setIo(socketIo) {
  io = socketIo;
}

function emitOrderCreated(orderPayload) {
  io?.emit('order_created', orderPayload);
}

function emitOrderUpdated(orderPayload) {
  io?.emit('order_updated', orderPayload);
}

function emitOrderStatusChanged(orderPayload) {
  io?.emit('order_status_changed', orderPayload);
}

/** In-app toast; clients filter by `audience` vs their roles. */
function emitAppNotify(payload) {
  io?.emit('app_notify', payload);
}

/** Broadcast product row after stock toggle so menus can refresh. */
function emitProductStockChanged(productPayload) {
  io?.emit('product_stock_changed', productPayload);
}

module.exports = {
  setIo,
  emitOrderCreated,
  emitOrderUpdated,
  emitOrderStatusChanged,
  emitAppNotify,
  emitProductStockChanged,
};
