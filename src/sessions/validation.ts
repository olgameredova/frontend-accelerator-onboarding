import type { NewSessionInput } from './types.ts'

export const TITLE_MIN_LENGTH = 3
export const TITLE_MAX_LENGTH = 80

export const VALIDATION_MESSAGES = {
  titleRequired: 'Title is required.',
  titleTooShort: `Title must be at least ${TITLE_MIN_LENGTH} characters.`,
  titleTooLong: `Title must be at most ${TITLE_MAX_LENGTH} characters.`,
  startsAtRequired: 'Start date and time are required.',
  startsAtNotFuture: 'Start date and time must be in the future.',
} as const

export interface NewSessionValues {
  title: string
  /** Value of a `datetime-local` input (`YYYY-MM-DDTHH:mm`, local time). */
  startsAt: string
}

export interface NewSessionErrors {
  title?: string
  startsAt?: string
}

export type ValidationResult =
  | { ok: true; value: NewSessionInput }
  | { ok: false; errors: NewSessionErrors }

function validateTitle(title: string): string | undefined {
  if (title.length === 0) {
    return VALIDATION_MESSAGES.titleRequired
  }
  if (title.length < TITLE_MIN_LENGTH) {
    return VALIDATION_MESSAGES.titleTooShort
  }
  if (title.length > TITLE_MAX_LENGTH) {
    return VALIDATION_MESSAGES.titleTooLong
  }
  return undefined
}

function validateStartsAt(startsAt: Date | null, now: Date): string | undefined {
  if (startsAt === null) {
    return VALIDATION_MESSAGES.startsAtRequired
  }
  if (startsAt.getTime() <= now.getTime()) {
    return VALIDATION_MESSAGES.startsAtNotFuture
  }
  return undefined
}

function parseLocalDateTime(value: string): Date | null {
  if (value.trim() === '') {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Validates create-session form values. `now` is injected so the
 * "must be in the future" rule is evaluated at submit time and is testable.
 */
export function validateNewSession(
  values: NewSessionValues,
  now: Date,
): ValidationResult {
  const title = values.title.trim()
  const startsAt = parseLocalDateTime(values.startsAt)

  const errors: NewSessionErrors = {
    title: validateTitle(title),
    startsAt: validateStartsAt(startsAt, now),
  }

  if (errors.title !== undefined || errors.startsAt !== undefined || startsAt === null) {
    return { ok: false, errors }
  }

  return { ok: true, value: { title, startsAt: startsAt.toISOString() } }
}
