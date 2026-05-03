import { io } from 'socket.io-client';
import { playBeep } from '../utils/playBeep';
import { SOCKET_BASE_URL } from '../config/urls';
import { dispatchAppNotify } from '../notifyBus';
import { dispatchProductStockChanged } from '../productStockBus';
import { roleNamesOf } from '../utils/userRoles';

let socket;

/**
 * @param {import('@reduxjs/toolkit').Store} store
 * @param {{ upsertOrder: Function; removeOrder: Function }} actions
 */
export function connectSocket(storeRef, actions) {
  disconnectSocket();
  socket = io(SOCKET_BASE_URL, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

  socket.on('connect', () => {
    console.info('[socket] connected to', SOCKET_BASE_URL);
  });
  socket.on('connect_error', (err) => {
    console.warn('[socket] connect_error', err.message);
  });

  socket.on('order_created', (order) => {
    storeRef.dispatch(actions.upsertOrder(order));
    playBeep();
  });
  socket.on('order_updated', (payload) => {
    if (payload?.deleted) {
      storeRef.dispatch(actions.removeOrder(payload.id));
      return;
    }
    storeRef.dispatch(actions.upsertOrder(payload));
  });
  socket.on('order_status_changed', (order) => {
    storeRef.dispatch(actions.upsertOrder(order));
  });
  socket.on('app_notify', (payload) => {
    const user = storeRef.getState().auth?.user;
    dispatchAppNotify(payload, roleNamesOf(user));
  });
  socket.on('product_stock_changed', (payload) => {
    dispatchProductStockChanged(payload);
  });
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = undefined;
  }
}
