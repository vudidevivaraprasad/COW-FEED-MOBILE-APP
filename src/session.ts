export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function isAdminSessionExpired(signedInAt: string | null, now = Date.now()): boolean {
  if (!signedInAt) return true;
  const timestamp = Number(signedInAt);
  return !Number.isFinite(timestamp) || timestamp > now + 60_000 || now - timestamp >= ADMIN_SESSION_TTL_MS;
}
