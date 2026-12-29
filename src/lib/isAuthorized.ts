import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Whether an `Authorization` header carries `NOTIFICATION_TOKEN`, for the
 * endpoints the phone and the Gmail script call without a login session.
 * Always false if no token is configured.
 */
export function isAuthorized(header: string | null) {
  const token = process.env.NOTIFICATION_TOKEN;
  if (!token || !header) return false;
  // Hashing gives both sides the equal length timingSafeEqual requires.
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(header), hash(`Bearer ${token}`));
}
