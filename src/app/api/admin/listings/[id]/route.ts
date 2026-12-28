import { updateListingStatus } from '../../../../../lib/db'
import { requireAdminSession } from '../../../../../lib/admin-guard'
import { validateListingIdParam } from '../../../../../lib/validators'
import type { ListingStatus } from '../../../../../types/db-schema'

type ListingStatusBody = {
  status?: string
}

const ALLOWED_STATUSES: readonly ListingStatus[] = ['active', 'removed', 'returned']

function isListingStatus(value: string | null): value is ListingStatus {
  return ALLOWED_STATUSES.includes(value as ListingStatus)
}

async function readStatusFromRequest(request: Request): Promise<string | null> {
  const body = (await request.json().catch(() => null)) as ListingStatusBody | null
  return body?.status ?? null
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireAdminSession()
  if (authError) {
    return authError
  }

  try {
    const { id } = await params
    const validatedId = validateListingIdParam(id)
    const status = await readStatusFromRequest(request)

    if (!isListingStatus(status)) {
      return Response.json({ error: 'Validation failed' }, { status: 422 })
    }

    const updated = await updateListingStatus(validatedId, status)

    if (!updated) {
      return Response.json({ error: 'Not found' }, { status: 404 })
    }

    return Response.json({ data: updated }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.name === 'ValidationError') {
      return Response.json(
        {
          error: 'Validation failed',
          fieldErrors: (error as Error & { fieldErrors?: Record<string, string[]> }).fieldErrors ?? {}
        },
        { status: 422 }
      )
    }

    return Response.json({ error: 'Request failed' }, { status: 500 })
  }
}
