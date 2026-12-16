import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchSessions } from '../api/sessionsApi.ts'
import type { Session } from './types.ts'

export type SessionsStatus = 'loading' | 'error' | 'success'

interface SessionsState {
  status: SessionsStatus
  sessions: Session[]
}

export interface UseSessionsResult {
  status: SessionsStatus
  sessions: Session[]
  retry: () => void
  addSession: (session: Session) => void
}

/** One logical list load; shared by StrictMode's repeated mount effect. */
interface ListRequest {
  requestId: number
  controller: AbortController
  promise: Promise<Session[]>
  abortTimer: ReturnType<typeof setTimeout> | undefined
  /** True once the response (or failure) has been applied to state. */
  settled: boolean
}

/** Single owner of the remote sessions list. */
export function useSessions(): UseSessionsResult {
  const [state, setState] = useState<SessionsState>({ status: 'loading', sessions: [] })
  const [requestId, setRequestId] = useState(0)
  const requestRef = useRef<ListRequest | null>(null)

  useEffect(() => {
    // StrictMode runs mount → cleanup → mount synchronously. Aborting and refetching
    // on that simulated unmount sends two requests per load; in the browser the
    // aborted one still reaches the mock and consumes one-shot responses such as
    // `?mock=list-error`. Reuse the pending request for the same `requestId`
    // instead, and defer the abort so only a real unmount or a newer load cancels it.
    const previous = requestRef.current
    if (previous !== null && previous.requestId === requestId && previous.settled) {
      // The effect replayed (Fast Refresh, a hidden <Activity> becoming visible, …)
      // after this load already finished. State already holds its result plus any
      // locally added sessions; re-applying the old response would drop them.
      clearTimeout(previous.abortTimer)
      previous.abortTimer = undefined
      return
    }

    let request: ListRequest
    if (
      previous !== null &&
      previous.requestId === requestId &&
      !previous.controller.signal.aborted
    ) {
      clearTimeout(previous.abortTimer)
      previous.abortTimer = undefined
      request = previous
    } else {
      const controller = new AbortController()
      request = {
        requestId,
        controller,
        promise: fetchSessions(controller.signal),
        abortTimer: undefined,
        settled: false,
      }
      requestRef.current = request
    }

    let isCurrent = true
    request.promise.then(
      (sessions) => {
        if (isCurrent) {
          request.settled = true
          setState({ status: 'success', sessions })
        }
      },
      () => {
        // Stale or aborted requests are ignored; only the current one reports errors.
        if (isCurrent) {
          request.settled = true
          setState((current) => ({ status: 'error', sessions: current.sessions }))
        }
      },
    )

    return () => {
      isCurrent = false
      request.abortTimer = setTimeout(() => {
        request.controller.abort()
      }, 0)
    }
  }, [requestId])

  const retry = useCallback(() => {
    setState((current) => ({ status: 'loading', sessions: current.sessions }))
    setRequestId((id) => id + 1)
  }, [])

  const addSession = useCallback((session: Session) => {
    setState((current) => ({ ...current, sessions: [...current.sessions, session] }))
  }, [])

  return { status: state.status, sessions: state.sessions, retry, addSession }
}
