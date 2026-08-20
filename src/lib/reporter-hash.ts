import 'server-only'

import { createHash } from 'node:crypto'

/**
 * Hash reporter IP for abuse detection without storing raw IPs.
 * Prefer REPORTER_HASH_PEPPER; falls back to ADMIN_SECRET. Never uses a hardcoded pepper.
 */
export function hashReporterIp(ip: string): string {
  const pepper = process.env.REPORTER_HASH_PEPPER?.trim() || process.env.ADMIN_SECRET?.trim()
  if (!pepper) {
    throw new Error('REPORTER_HASH_PEPPER or ADMIN_SECRET must be configured to hash reporter IPs')
  }

  return createHash('sha256').update(`${ip}:${pepper}`).digest('hex')
}
