import { describe, expect, it } from 'vitest'
import { VALIDATION_MESSAGES, validateNewSession } from './validation.ts'

const NOW = new Date(2030, 0, 15, 12, 0)
const FUTURE = '2030-01-15T12:01'

describe('validateNewSession', () => {
  it.each([
    ['', VALIDATION_MESSAGES.titleRequired],
    ['    ', VALIDATION_MESSAGES.titleRequired],
    ['  ab  ', VALIDATION_MESSAGES.titleTooShort],
    ['a'.repeat(81), VALIDATION_MESSAGES.titleTooLong],
  ])('rejects title %j', (title, message) => {
    const result = validateNewSession({ title, startsAt: FUTURE }, NOW)
    expect(result).toEqual({ ok: false, errors: { title: message, startsAt: undefined } })
  })

  it.each(['abc', `  ${'a'.repeat(80)}  `])('accepts boundary title %j and trims it', (title) => {
    const result = validateNewSession({ title, startsAt: FUTURE }, NOW)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.title).toBe(title.trim())
    }
  })

  it('requires a start date and time', () => {
    const result = validateNewSession({ title: 'Valid title', startsAt: '' }, NOW)
    expect(result).toEqual({
      ok: false,
      errors: { title: undefined, startsAt: VALIDATION_MESSAGES.startsAtRequired },
    })
  })

  it('rejects a start equal to now and accepts one minute later', () => {
    const atNow = validateNewSession({ title: 'Valid title', startsAt: '2030-01-15T12:00' }, NOW)
    expect(atNow).toEqual({
      ok: false,
      errors: { title: undefined, startsAt: VALIDATION_MESSAGES.startsAtNotFuture },
    })

    const later = validateNewSession({ title: 'Valid title', startsAt: FUTURE }, NOW)
    expect(later).toEqual({
      ok: true,
      value: { title: 'Valid title', startsAt: new Date(2030, 0, 15, 12, 1).toISOString() },
    })
  })
})
