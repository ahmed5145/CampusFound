// Counts items posted and returned on one campus since a date.
//
//   node --env-file=.env.local scripts/campus-stats.mjs luther --since 2027-01-11
//
// Items a moderator took down are listed separately so they are never counted as posted.
import { createClient } from '@supabase/supabase-js'

const args = process.argv.slice(2)
const slug = args.find((arg) => !arg.startsWith('--') && arg !== args[args.indexOf('--since') + 1])
const since = args.includes('--since') ? args[args.indexOf('--since') + 1] : null

if (!slug || !/^\d{4}-\d{2}-\d{2}$/.test(since ?? '')) {
  console.error('Usage: campus-stats.mjs <slug> --since YYYY-MM-DD')
  process.exit(1)
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
})

function must({ data, error }) {
  if (error) {
    console.error(`Database error: ${error.message}`)
    process.exit(1)
  }
  return data
}

const campus = must(await supabase.from('campuses').select('id, name').eq('slug', slug).maybeSingle())
if (!campus) {
  console.error(`No campus has the slug "${slug}".`)
  process.exit(1)
}

const rows = must(
  await supabase
    .from('listings')
    .select('status, created_at, expires_at, description, buildings!inner(campus_id)')
    .eq('buildings.campus_id', campus.id)
    .gte('created_at', `${since}T00:00:00Z`)
    .limit(1000)
)

const real = rows.filter((row) => row.description !== 'Test item for E2E.')
const returned = real.filter((row) => row.status === 'returned').length
const takenDown = real.filter((row) => row.status === 'removed' && new Date(row.expires_at) > new Date()).length

console.log(`${campus.name}, since ${since}`)
console.log(`  posted      ${real.length - takenDown}`)
console.log(`  returned    ${returned}`)
console.log(`  taken down  ${takenDown} (not counted as posted)`)
if (rows.length === 1000) console.log('  Only the first 1000 items were read, so these counts are low.')
