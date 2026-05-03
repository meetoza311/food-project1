/**
 * Role names as strings for guards, nav, and sockets.
 * Supports API shape `{ id, name }[]` or login shape `string[]`.
 */
export function roleNamesOf(user) {
  if (!user) return [];
  const raw = user.roles?.length ? user.roles : user.role ? [user.role] : [];
  return [...new Set(raw.map((x) => (typeof x === 'string' ? x : x?.name)).filter(Boolean))];
}
