import 'server-only'

import { timingSafeEqual } from 'node:crypto'

/**
 * Constant-time string comparison for secrets.
 * Returns false when lengths differ (length may leak; acceptable for high-entropy secrets).
 */
export function timingSafeEqualString(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left, 'utf8')
  const rightBytes = Buffer.from(right, 'utf8')

  if (leftBytes.length !== rightBytes.length) {
    timingSafeEqual(leftBytes, leftBytes)
    return false
  }

  return timingSafeEqual(leftBytes, rightBytes)
}
