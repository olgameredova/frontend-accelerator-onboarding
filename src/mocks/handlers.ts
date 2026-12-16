import { delay, http, HttpResponse } from 'msw'
import { insertSession, listSessions } from './db.ts'

export const SESSIONS_URL = '/api/sessions'

function isNewSessionBody(value: unknown): value is { title: string; startsAt: string } {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.title === 'string' &&
    candidate.title.trim().length > 0 &&
    typeof candidate.startsAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.startsAt))
  )
}

export const handlers = [
  http.get(SESSIONS_URL, async () => {
    // Realistic delay (100–400 ms in the browser, ~5 ms in Node) so loading is visible.
    await delay()
    return HttpResponse.json(listSessions())
  }),

  http.post(SESSIONS_URL, async ({ request }) => {
    await delay()
    const body: unknown = await request.json().catch(() => null)
    if (!isNewSessionBody(body)) {
      return HttpResponse.json({ message: 'Invalid session payload' }, { status: 400 })
    }
    return HttpResponse.json(insertSession(body), { status: 201 })
  }),
]

/** Fails the next list request once; the following request (Retry) succeeds. */
export const listErrorHandler = http.get(
  SESSIONS_URL,
  () => HttpResponse.json({ message: 'Mock list failure' }, { status: 500 }),
  { once: true },
)
