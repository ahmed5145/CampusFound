import 'server-only'

import { getCampusIdForScope } from './campus'
import { getServiceSupabase } from './supabaseClient'

export type AdminRole = 'moderator' | 'admin'

export interface AdminUserRecord {
  id: string
  email: string
  role: AdminRole
  created_at: string
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Looks up a moderator of this deployment's campus. A moderator of another campus gets null. */
export async function getAdminUserByEmail(email: string): Promise<AdminUserRecord | null> {
  const supabase = getServiceSupabase()
  const normalized = normalizeEmail(email)
  const campusId = await getCampusIdForScope()

  const { data, error } = await supabase
    .from('admin_users')
    .select('id, email, role, created_at')
    .eq('campus_id', campusId)
    .eq('email', normalized)
    .maybeSingle<AdminUserRecord>()

  if (error) {
    throw error
  }

  return data
}
