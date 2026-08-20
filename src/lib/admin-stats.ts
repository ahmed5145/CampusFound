import 'server-only'

import { getBuildingIdsForCampusScope } from './campus'
import { getServiceSupabase } from './supabaseClient'

export interface AdminStats {
  active_listings: number
  removed_listings: number
  open_reports: number
  moderation_events_24h: number
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = getServiceSupabase()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const scopedBuildingIds = await getBuildingIdsForCampusScope()

  if (scopedBuildingIds && scopedBuildingIds.length === 0) {
    return {
      active_listings: 0,
      removed_listings: 0,
      open_reports: 0,
      moderation_events_24h: 0
    }
  }

  let activeQuery = supabase.from('listings').select('id', { count: 'exact', head: true }).eq('status', 'active')
  let removedQuery = supabase.from('listings').select('id', { count: 'exact', head: true }).eq('status', 'removed')
  let openReportsQuery = supabase
    .from('reports')
    .select('id, listings!inner(building_id)', { count: 'exact', head: true })
    .eq('status', 'open')
  const recentEventsQuery = supabase
    .from('moderation_events')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', since)

  if (scopedBuildingIds) {
    activeQuery = activeQuery.in('building_id', scopedBuildingIds)
    removedQuery = removedQuery.in('building_id', scopedBuildingIds)
    openReportsQuery = openReportsQuery.in('listings.building_id', scopedBuildingIds)
  }

  const [activeListings, removedListings, openReports, recentEvents] = await Promise.all([
    activeQuery,
    removedQuery,
    openReportsQuery,
    recentEventsQuery
  ])

  if (activeListings.error) throw activeListings.error
  if (removedListings.error) throw removedListings.error
  if (openReports.error) throw openReports.error
  if (recentEvents.error) throw recentEvents.error

  return {
    active_listings: activeListings.count ?? 0,
    removed_listings: removedListings.count ?? 0,
    open_reports: openReports.count ?? 0,
    moderation_events_24h: recentEvents.count ?? 0
  }
}
