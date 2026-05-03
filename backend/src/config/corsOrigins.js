/**
 * CORS / Socket.IO origin check.
 * - CLIENT_URL can be comma-separated: http://localhost:5173,http://localhost:5174
 * - In development, any http://localhost:* or http://127.0.0.1:* is allowed (Vite may pick 5174, 5175, …)
 */
function parseExplicitOrigins() {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function isLocalDevOrigin(origin) {
  if (process.env.NODE_ENV === 'production') return false;
  try {
    const u = new URL(origin);
    return u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

/** Express `cors` origin callback */
function corsOrigin(origin, callback) {
  if (!origin) return callback(null, true);
  const list = parseExplicitOrigins();
  if (list.includes(origin)) return callback(null, true);
  if (isLocalDevOrigin(origin)) return callback(null, true);
  callback(null, false);
}

/** Socket.IO v4 accepts same function shape for `cors.origin` */
const socketCorsOrigin = corsOrigin;

module.exports = { corsOrigin, socketCorsOrigin, parseExplicitOrigins };
