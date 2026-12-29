import 'server-only'

import { E2E_TEST_LISTING_DESCRIPTION } from '../config/e2e'
import { getBuildingIdsForCampusScope } from './campus'
import { getServiceSupabase } from './supabaseClient'
import type { ListingStatus } from '../types/db-schema'

export interface AdminStats {
  posted_total: number
  returned_listings: number
  active_listings: number
  removed_listings: number
  open_reports: number
  moderation_events_24h: number
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = getServiceSupabase()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const buildingIds = await getBuildingIdsForCampusScope()

  if (buildingIds.length === 0) {
    return {
      posted_total: 0,
      returned_listings: 0,
      active_listings: 0,
      removed_listings: 0,
      open_reports: 0,
      moderation_events_24h: 0
    }
  }

  const countListings = () =>
    supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .in('building_id', buildingIds)
      .or(`description.is.null,description.neq."${E2E_TEST_LISTING_DESCRIPTION}"`)
  const countByStatus = (status: ListingStatus) => countListings().eq('status', status)

  const [posted, returned, active, removed, openReports, recentEvents] = await Promise.all([
    countListings(),
    countByStatus('returned'),
    countByStatus('active'),
    countByStatus('removed'),
    supabase
      .from('reports')
      .select('id, listings!inner(building_id)', { count: 'exact', head: true })
      .eq('status', 'open')
      .in('listings.building_id', buildingIds),
    supabase
      .from('moderation_events')
      .select('id, listings!inner(building_id)', { count: 'exact', head: true })
      .gte('created_at', since)
      .in('listings.building_id', buildingIds)
  ])

  for (const result of [posted, returned, active, removed, openReports, recentEvents]) {
    if (result.error) throw result.error
  }

  return {
    posted_total: posted.count ?? 0,
    returned_listings: returned.count ?? 0,
    active_listings: active.count ?? 0,
    removed_listings: removed.count ?? 0,
    open_reports: openReports.count ?? 0,
    moderation_events_24h: recentEvents.count ?? 0
  }
}
