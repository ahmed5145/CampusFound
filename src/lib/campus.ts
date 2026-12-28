import 'server-only'

import { getServiceSupabase } from './supabaseClient'

let cachedCampusId: string | undefined

/** Thrown when a deployment cannot tell which campus it serves. Never fall back to showing every campus. */
export class CampusConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CampusConfigError'
  }
}

export function getConfiguredCampusSlug(): string | null {
  const slug = process.env.NEXT_PUBLIC_CAMPUS_SLUG?.trim()
  return slug ? slug.toLowerCase() : null
}

export function getConfiguredCampusName(): string {
  return process.env.NEXT_PUBLIC_CAMPUS_NAME?.trim() || 'Campus Found'
}

export async function getCampusIdForScope(): Promise<string> {
  if (cachedCampusId) {
    return cachedCampusId
  }

  const slug = getConfiguredCampusSlug()
  const supabase = getServiceSupabase()
  const query = supabase.from('campuses').select('id')
  const { data, error } = await (slug ? query.eq('slug', slug) : query.limit(2))

  if (error) {
    throw error
  }

  const campuses = (data ?? []) as { id: string }[]
  if (campuses.length !== 1) {
    throw new CampusConfigError(
      slug
        ? `NEXT_PUBLIC_CAMPUS_SLUG is "${slug}" but no campus has that slug.`
        : 'Set NEXT_PUBLIC_CAMPUS_SLUG. It is only optional when the database has exactly one campus.'
    )
  }

  cachedCampusId = campuses[0].id
  return cachedCampusId
}

export async function getBuildingIdsForCampusScope(): Promise<string[]> {
  const campusId = await getCampusIdForScope()
  const supabase = getServiceSupabase()
  const { data, error } = await supabase.from('buildings').select('id').eq('campus_id', campusId)

  if (error) {
    throw error
  }

  return (data ?? []).map((row) => row.id as string)
}

export async function isBuildingAllowedForCampus(buildingId: string): Promise<boolean> {
  const scopedBuildingIds = await getBuildingIdsForCampusScope()
  return scopedBuildingIds.includes(buildingId)
}
