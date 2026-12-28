// Reads and checks a campuses/<slug>.json file. No network access.
import { readFileSync } from 'node:fs'

const ROLES = ['moderator', 'admin']
const EMAIL = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/

function duplicates(values) {
  const seen = new Set()
  return [...new Set(values.filter((value) => seen.size === seen.add(value.toLowerCase()).size))]
}

/** Returns { config, errors }. `config` is normalized (trimmed, lower-case emails and slug). */
export function parseCampusConfig(raw) {
  const errors = []
  const text = (key) => (typeof raw?.[key] === 'string' ? raw[key].trim() : '')
  const list = (key) => (Array.isArray(raw?.[key]) ? raw[key] : [])

  const config = {
    slug: text('slug').toLowerCase(),
    name: text('name'),
    emailDomain: text('emailDomain').toLowerCase().replace(/^@/, ''),
    siteUrl: text('siteUrl').replace(/\/+$/, ''),
    moderationContact: text('moderationContact'),
    buildings: list('buildings').map((name) => String(name).trim()),
    moderators: list('moderators').map((entry) => ({
      email: String(entry?.email ?? '').trim().toLowerCase(),
      role: entry?.role ?? 'moderator',
      external: entry?.external === true
    }))
  }

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(config.slug)) errors.push('slug: use lower-case letters, digits and hyphens.')
  if (!config.name) errors.push('name: required.')
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(config.emailDomain)) errors.push('emailDomain: use a domain such as example.edu.')
  if (!/^https:\/\/[^/\s]+$/.test(config.siteUrl)) errors.push('siteUrl: use the https address with no path.')
  if (!config.moderationContact) errors.push('moderationContact: required. It is shown on the About page.')
  if (config.buildings.length === 0) errors.push('buildings: list at least one.')
  if (config.buildings.some((name) => !name)) errors.push('buildings: one entry is empty.')
  for (const name of duplicates(config.buildings)) errors.push(`buildings: "${name}" is listed twice.`)
  if (config.moderators.length === 0) errors.push('moderators: list at least one.')
  for (const email of duplicates(config.moderators.map((m) => m.email))) errors.push(`moderators: ${email} is listed twice.`)

  for (const moderator of config.moderators) {
    const domain = moderator.email.match(EMAIL)?.[1]
    if (!domain) errors.push(`moderators: "${moderator.email}" is not an email address.`)
    else if (domain !== config.emailDomain && !domain.endsWith(`.${config.emailDomain}`) && !moderator.external) {
      errors.push(`moderators: ${moderator.email} is outside ${config.emailDomain}. Add "external": true if that is intended.`)
    }
    if (!ROLES.includes(moderator.role)) errors.push(`moderators: ${moderator.email} has role "${moderator.role}". Use moderator or admin.`)
  }

  return { config, errors }
}

export function loadCampusConfig(path) {
  return parseCampusConfig(JSON.parse(readFileSync(path, 'utf8')))
}
