/** Subscribers refetch menu / product tables when any client toggles stock. */
const listeners = new Set();

export function subscribeProductStockChanged(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function dispatchProductStockChanged(payload) {
  listeners.forEach((cb) => {
    try {
      cb(payload);
    } catch {
      /* ignore subscriber errors */
    }
  });
}
