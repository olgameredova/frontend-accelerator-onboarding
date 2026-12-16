import { CalendarIcon, ClockIcon } from './icons.tsx'
import { SESSION_STATUS_LABELS, type Session } from './types.ts'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' })

interface SessionListProps {
  sessions: Session[]
  emptyMessage: string
}

export function SessionList({ sessions, emptyMessage }: SessionListProps) {
  if (sessions.length === 0) {
    return <p className="sessions__message">{emptyMessage}</p>
  }

  return (
    <>
      {/* Visual column headings; each row's content reads naturally without them. */}
      <div className="session-columns" aria-hidden="true">
        <span>Session</span>
        <span>Date</span>
        <span>Time</span>
        <span>Status</span>
      </div>
      <ul className="session-list">
        {sessions.map((session) => {
          const startsAt = new Date(session.startsAt)
          return (
            <li key={session.id} className="session-list__item">
              <span className="session-list__title">{session.title}</span>
              <time className="session-list__meta session-list__date" dateTime={session.startsAt}>
                <CalendarIcon className="session-list__icon" />
                {dateFormat.format(startsAt)}
              </time>
              <time className="session-list__meta session-list__time" dateTime={session.startsAt}>
                <ClockIcon className="session-list__icon" />
                {timeFormat.format(startsAt)}
              </time>
              <span className="session-list__status">
                <span className={`session-status session-status--${session.status}`}>
                  {SESSION_STATUS_LABELS[session.status]}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
