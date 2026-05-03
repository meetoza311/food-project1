let handler = null;

export function setNotifyHandler(fn) {
  handler = fn;
}

export function clearNotifyHandler() {
  handler = null;
}

/** @param {{ message: string; type?: string; audience?: string[] }} payload */
export function dispatchAppNotify(payload, userRoles) {
  const roles = userRoles?.length ? userRoles : [];
  if (payload.audience?.length && !payload.audience.some((a) => roles.includes(a))) return;
  handler?.(payload);
}
