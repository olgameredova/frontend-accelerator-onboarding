import type { NewSessionInput, Session } from '../sessions/types.ts'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

function isoFromNow(offsetMs: number): string {
  return new Date(Date.now() + offsetMs).toISOString()
}

function createSeed(): Session[] {
  return [
    { id: 'seed-1', title: 'Onboarding: accelerator workflow', status: 'scheduled', startsAt: isoFromNow(2 * DAY) },
    { id: 'seed-2', title: 'React Testing Library basics', status: 'completed', startsAt: isoFromNow(-3 * DAY) },
    { id: 'seed-3', title: 'Accessibility review clinic', status: 'scheduled', startsAt: isoFromNow(5 * DAY + 3 * HOUR) },
    { id: 'seed-4', title: 'TypeScript strictness workshop', status: 'cancelled', startsAt: isoFromNow(1 * DAY) },
  ]
}

let sessions: Session[] = createSeed()

export function listSessions(): Session[] {
  return sessions.map((session) => ({ ...session }))
}

export function insertSession(input: NewSessionInput): Session {
  const session: Session = {
    id: crypto.randomUUID(),
    title: input.title,
    status: 'scheduled',
    startsAt: input.startsAt,
  }
  sessions = [...sessions, session]
  return { ...session }
}

export function resetSessions(next: Session[] = createSeed()): void {
  sessions = next.map((session) => ({ ...session }))
}
