import { createHash } from 'node:crypto';

/** Stable hash of the hand-edited inputs used to detect stale generated artifacts. */
export function hashSourceJson(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
