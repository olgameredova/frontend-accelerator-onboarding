import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createSession } from '../api/sessionsApi.ts'
import { CreateSessionForm } from './CreateSessionForm.tsx'
import { PlusIcon } from './icons.tsx'
import { SessionList } from './SessionList.tsx'
import { StatusFilter } from './StatusFilter.tsx'
import type { NewSessionInput, Session, SessionFilter } from './types.ts'
import { useSessions } from './useSessions.ts'

const CREATE_FORM_ID = 'create-session-form'

function byStartAscending(left: Session, right: Session): number {
  return Date.parse(left.startsAt) - Date.parse(right.startsAt)
}

function describeCount(count: number): string {
  return `Showing ${count} ${count === 1 ? 'session' : 'sessions'}.`
}

export function SessionsWorkspace() {
  const { status, sessions, retry, addSession } = useSessions()
  const [filter, setFilter] = useState<SessionFilter>('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const toggleButtonRef = useRef<HTMLButtonElement>(null)
  const sessionsHeadingRef = useRef<HTMLHeadingElement>(null)

  const visibleSessions = sessions
    .filter((session) => filter === 'all' || session.status === filter)
    .toSorted(byStartAscending)

  const emptyMessage =
    filter === 'all' ? 'No sessions yet.' : 'No sessions match this filter.'

  // Creating is only offered once the list is loaded, so a created session is
  // never hidden behind the error state or overwritten by an in-flight list load.
  // While a create is pending the toggle must not unmount the form.
  const canToggleForm = status === 'success' && !isCreating

  // Short, polite summary instead of a live region around the whole list.
  const announcement =
    status === 'loading'
      ? 'Loading sessions.'
      : status === 'success'
        ? describeCount(visibleSessions.length)
        : ''

  function closeForm() {
    setIsFormOpen(false)
    toggleButtonRef.current?.focus()
  }

  async function handleCreate(input: NewSessionInput) {
    setIsCreating(true)
    let created: Session
    try {
      created = await createSession(input)
    } catch (error) {
      setIsCreating(false)
      throw error
    }
    // Commit synchronously so the re-enabled toggle can receive focus.
    flushSync(() => {
      addSession(created)
      setIsCreating(false)
      setIsFormOpen(false)
    })
    toggleButtonRef.current?.focus()
  }

  function handleRetry() {
    // The Retry button disappears while loading; keep keyboard focus in the panel.
    sessionsHeadingRef.current?.focus()
    retry()
  }

  return (
    <main className="workspace">
      <header className="workspace__header">
        <div className="workspace__heading">
          <h1>Training sessions</h1>
          <p className="workspace__subtitle">Plan, filter and schedule your training sessions.</p>
        </div>
        <button
          ref={toggleButtonRef}
          type="button"
          className="button button--primary button--prominent"
          aria-expanded={isFormOpen}
          aria-controls={isFormOpen ? CREATE_FORM_ID : undefined}
          disabled={!canToggleForm}
          onClick={() => setIsFormOpen((open) => !open)}
        >
          <PlusIcon />
          New Session
        </button>
      </header>

      {isFormOpen ? (
        <CreateSessionForm id={CREATE_FORM_ID} onSubmit={handleCreate} onCancel={closeForm} />
      ) : null}

      <section
        className="panel sessions"
        aria-labelledby="sessions-heading"
        aria-busy={status === 'loading'}
      >
        <div className="sessions__toolbar">
          <h2 id="sessions-heading" ref={sessionsHeadingRef} tabIndex={-1}>
            Sessions
          </h2>
          <StatusFilter value={filter} onChange={setFilter} />
        </div>
        <p className="visually-hidden" role="status">
          {announcement}
        </p>
        <div className="sessions__body">
          {status === 'loading' ? (
            <p className="sessions__message">Loading sessions…</p>
          ) : null}
          {status === 'error' ? (
            <div className="sessions__error" role="alert">
              <p>Couldn’t load sessions. Check your connection and try again.</p>
              <button type="button" className="button button--secondary" onClick={handleRetry}>
                Retry
              </button>
            </div>
          ) : null}
          {status === 'success' ? (
            <SessionList sessions={visibleSessions} emptyMessage={emptyMessage} />
          ) : null}
        </div>
      </section>
    </main>
  )
}
