/**
 * Display legacy compact dates as slashes: AR-20260430-0001 → AR-2026/04/30-0001
 * Leaves already-slashed format unchanged.
 */
export function formatOrderNumberDisplay(orderNumber) {
  if (!orderNumber || typeof orderNumber !== 'string') return orderNumber;
  const m = orderNumber.match(/^AR-(\d{4})(\d{2})(\d{2})-(\d+)$/);
  if (m) return `AR-${m[1]}/${m[2]}/${m[3]}-${m[4]}`;
  return orderNumber;
}
