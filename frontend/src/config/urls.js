/**
 * Central place for API + WebSocket base URLs (from Vite env).
 * Defaults target local Express on port 4000.
 */
const DEV_API = 'http://localhost:4000';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || DEV_API).replace(/\/$/, '');

export const SOCKET_BASE_URL = (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || DEV_API).replace(/\/$/, '');
