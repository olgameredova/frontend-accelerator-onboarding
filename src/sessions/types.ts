export const SESSION_STATUSES = ['scheduled', 'completed', 'cancelled'] as const

export type SessionStatus = (typeof SESSION_STATUSES)[number]

/** `All` plus exactly one status option. */
export type SessionFilter = 'all' | 'scheduled'

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export interface Session {
  id: string
  title: string
  status: SessionStatus
  /** ISO 8601 string in UTC (Date#toISOString). */
  startsAt: string
}

export interface NewSessionInput {
  /** Already trimmed by the client. */
  title: string
  /** ISO 8601 string. */
  startsAt: string
}
