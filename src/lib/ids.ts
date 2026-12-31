import { randomUUID } from "node:crypto";

export function id(prefix: string) {
  return `${prefix}_${randomUUID().slice(0, 8)}`;
}

/** Session IDs are the sign-in secret, so they use the full random value. */
export function sessionId() {
  return `ses_${randomUUID()}`;
}
