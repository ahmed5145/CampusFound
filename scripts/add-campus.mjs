// Adds or updates one campus in the shared database.
//
//   node --env-file=.env.local scripts/add-campus.mjs campuses/<slug>.json           shows what would change
//   node --env-file=.env.local scripts/add-campus.mjs campuses/<slug>.json --apply   does it
//
// Safe to run again: it only adds what is missing and never deletes a building or a moderator.
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'

import { createClient } from '@supabase/supabase-js'

import { loadCampusConfig } from './campus-config.mjs'

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const configPath = args.find((arg) => !arg.startsWith('--'))

function fail(message) {
  console.error(message)
  process.exit(1)
}

function must({ data, error }) {
  if (error) fail(`Database error: ${error.message}`)
  return data
}

if (!configPath) fail('Usage: add-campus.mjs campuses/<slug>.json [--apply]')

const { config, errors } = loadCampusConfig(configPath)
if (errors.length > 0) fail(`${configPath} needs fixing:\n${errors.map((line) => `  - ${line}`).join('\n')}`)

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) fail('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (use --env-file=.env.local).')

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

const campus = must(await supabase.from('campuses').select('id, name').eq('slug', config.slug).maybeSingle())
const buildings = campus ? must(await supabase.from('buildings').select('name').eq('campus_id', campus.id)) : []
const moderators = campus ? must(await supabase.from('admin_users').select('email').eq('campus_id', campus.id)) : []

const newBuildings = config.buildings.filter((name) => !buildings.some((row) => row.name === name))
const newModerators = config.moderators.filter(({ email }) => !moderators.some((row) => row.email === email))

console.log(`${config.name} (${config.slug})`)
console.log(`  campus      ${campus ? 'exists' : 'new'}`)
console.log(`  buildings   ${newBuildings.length} to add, ${buildings.length} already there`)
console.log(`  moderators  ${newModerators.length} to add, ${moderators.length} already there`)

if (!apply) {
  console.log('\nNothing was changed. Run again with --apply.')
  process.exit(0)
}

const saved = must(
  await supabase
    .from('campuses')
    .upsert({ slug: config.slug, name: config.name, email_domain: config.emailDomain }, { onConflict: 'slug' })
    .select('id')
    .single()
)

if (newBuildings.length > 0) {
  must(await supabase.from('buildings').insert(newBuildings.map((name) => ({ name, campus_id: saved.id }))))
}

const logins = []
for (const { email, role } of newModerators) {
  const password = randomBytes(12).toString('base64url')
  const { error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true })
  const alreadyRegistered = error?.code === 'email_exists'
  if (error && !alreadyRegistered) fail(`Could not create a login for ${email}: ${error.message}`)

  must(await supabase.from('admin_users').insert({ email, role, campus_id: saved.id }))
  logins.push(`${email}  ${alreadyRegistered ? '(keeps the password they already have)' : password}`)
}

const envPath = `.env.${config.slug}`
if (existsSync(envPath)) {
  console.log(`\n${envPath} already exists, so its secrets were left alone.`)
} else {
  const secret = () => randomBytes(32).toString('hex')
  const shared = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_STORAGE_BUCKET',
    'SUPABASE_STORAGE_MODE',
    'NEXT_PUBLIC_POSTHOG_KEY'
  ].filter((key) => process.env[key])

  const lines = [
    `NEXT_PUBLIC_CAMPUS_NAME=${JSON.stringify(config.name)}`,
    `NEXT_PUBLIC_CAMPUS_SLUG=${config.slug}`,
    `NEXT_PUBLIC_SITE_URL=${config.siteUrl}`,
    `NEXT_PUBLIC_MODERATION_CONTACT=${JSON.stringify(config.moderationContact)}`,
    ...shared.map((key) => `${key}=${process.env[key]}`),
    `ADMIN_SECRET=${secret()}`,
    `CRON_SECRET=${secret()}`,
    `REPORTER_HASH_PEPPER=${secret()}`
  ]
  writeFileSync(envPath, `${lines.join('\n')}\n`, { mode: 0o600 })
  console.log(`\nWrote ${envPath}. Import it into the new Vercel project. Git ignores it.`)
}

if (logins.length > 0) {
  console.log('\nFirst passwords, shown once. Hand each one over in person or by phone:')
  for (const line of logins) console.log(`  ${line}`)
}
console.log('\nDone.')
