import {
  SESSION_STATUSES,
  type NewSessionInput,
  type Session,
  type SessionStatus,
} from '../sessions/types.ts'
import { ApiError, requestJson } from './httpClient.ts'

const SESSIONS_PATH = '/api/sessions'

function isSessionStatus(value: unknown): value is SessionStatus {
  return (
    typeof value === 'string' &&
    (SESSION_STATUSES as readonly string[]).includes(value)
  )
}

export function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    isSessionStatus(candidate.status) &&
    typeof candidate.startsAt === 'string' &&
    !Number.isNaN(Date.parse(candidate.startsAt))
  )
}

export async function fetchSessions(signal?: AbortSignal): Promise<Session[]> {
  const data = await requestJson(SESSIONS_PATH, { signal })
  if (!Array.isArray(data) || !data.every(isSession)) {
    throw new ApiError(200, 'Malformed sessions list response')
  }
  return data
}

export async function createSession(input: NewSessionInput): Promise<Session> {
  const data = await requestJson(SESSIONS_PATH, { method: 'POST', body: input })
  if (!isSession(data)) {
    throw new ApiError(201, 'Malformed created session response')
  }
  return data
}
