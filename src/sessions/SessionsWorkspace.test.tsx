import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Activity, StrictMode } from 'react'
import { describe, expect, it } from 'vitest'
import { resetSessions } from '../mocks/db.ts'
import { listErrorHandler, SESSIONS_URL } from '../mocks/handlers.ts'
import { server } from '../mocks/server.ts'
import { SessionsWorkspace } from './SessionsWorkspace.tsx'

const SCHEDULED_TITLE = 'Onboarding: accelerator workflow'
const COMPLETED_TITLE = 'React Testing Library basics'
const CANCELLED_TITLE = 'TypeScript strictness workshop'

/**
 * `datetime-local` inputs do not accept character-by-character typing in jsdom,
 * so this one field is set with a change event instead of `user.type`.
 */
function setStartsAt(value: string) {
  fireEvent.change(screen.getByLabelText('Start date and time'), { target: { value } })
}

async function renderLoaded() {
  const user = userEvent.setup()
  render(<SessionsWorkspace />)
  await screen.findByText(SCHEDULED_TITLE)
  return user
}

/** Replaces the POST handler with one that counts requests. */
function countCreateRequests(
  respond: () => Response | Promise<Response> = () =>
    HttpResponse.json({ message: 'unexpected' }, { status: 500 }),
) {
  const counter = { count: 0 }
  server.use(
    http.post(SESSIONS_URL, () => {
      counter.count += 1
      return respond()
    }),
  )
  return counter
}

/** Records every POST body, then lets the default handler respond. */
function recordCreateBodies() {
  const bodies: unknown[] = []
  server.use(
    http.post(SESSIONS_URL, async ({ request }) => {
      bodies.push(await request.clone().json())
      return undefined
    }),
  )
  return bodies
}

/** Exact text match: Testing Library trims and collapses whitespace by default. */
const exactText = { normalizer: (text: string) => text }

/** Live regions that would announce their whole subtree on change. */
const LIVE_REGION = '[aria-live], [role="status"], [role="alert"], [role="log"]'

describe('SessionsWorkspace', () => {
  it('loads sessions and filters them by status', async () => {
    const user = userEvent.setup()
    render(<SessionsWorkspace />)

    expect(screen.getByText('Loading sessions…')).toBeInTheDocument()
    expect(await screen.findByText(SCHEDULED_TITLE)).toBeInTheDocument()
    expect(screen.queryByText('Loading sessions…')).not.toBeInTheDocument()
    expect(screen.getByText(COMPLETED_TITLE)).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()

    const firstRow = screen.getByText(SCHEDULED_TITLE).closest('li')
    expect(firstRow).not.toBeNull()
    expect(within(firstRow as HTMLElement).getByText('Scheduled')).toBeInTheDocument()
    expect((firstRow as HTMLElement).querySelector('time')).toHaveAttribute('datetime')

    await user.click(screen.getByRole('radio', { name: 'Scheduled' }))
    expect(screen.getByText(SCHEDULED_TITLE)).toBeInTheDocument()
    expect(screen.queryByText(COMPLETED_TITLE)).not.toBeInTheDocument()
    expect(screen.queryByText(CANCELLED_TITLE)).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'All' }))
    expect(screen.getByText(COMPLETED_TITLE)).toBeInTheDocument()
    expect(screen.getByText(CANCELLED_TITLE)).toBeInTheDocument()
  })

  it('creates a session with a trimmed title and shows it in the list', async () => {
    const bodies = recordCreateBodies()
    const user = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'New Session' }))
    await user.type(screen.getByLabelText('Title'), '  Team kickoff  ')
    setStartsAt('2099-01-01T10:00')
    await user.click(screen.getByRole('button', { name: 'Create Session' }))

    // Exact match: the padded title must not reach the server or the list.
    const title = await screen.findByText('Team kickoff', exactText)
    expect(title.textContent).toBe('Team kickoff')
    expect(bodies).toHaveLength(1)
    expect(bodies[0]).toMatchObject({ title: 'Team kickoff' })
    expect(screen.queryByRole('form', { name: 'New session' })).not.toBeInTheDocument()
    // Focus returns to the control that opened the form.
    expect(screen.getByRole('button', { name: 'New Session' })).toHaveFocus()

    const row = title.closest('li') as HTMLElement
    expect(within(row).getByText('Scheduled')).toBeInTheDocument()

    // A newly created (scheduled) session stays visible under the Scheduled filter.
    await user.click(screen.getByRole('radio', { name: 'Scheduled' }))
    expect(screen.getByText('Team kickoff')).toBeInTheDocument()
  })

  it('rejects invalid input with field messages and sends no request', async () => {
    const counter = countCreateRequests()
    const user = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'New Session' }))
    const titleInput = screen.getByLabelText('Title')
    await user.type(titleInput, 'ab')
    setStartsAt('2000-01-01T10:00')
    await user.click(screen.getByRole('button', { name: 'Create Session' }))

    expect(screen.getByText('Title must be at least 3 characters.')).toBeInTheDocument()
    expect(screen.getByText('Start date and time must be in the future.')).toBeInTheDocument()
    expect(titleInput).toHaveAttribute('aria-invalid', 'true')
    expect(titleInput).toHaveAccessibleDescription('Title must be at least 3 characters.')
    expect(titleInput).toHaveValue('ab')
    expect(screen.getByLabelText('Start date and time')).toHaveValue('2000-01-01T10:00')

    // Too long and whitespace-only titles are rejected as well.
    await user.clear(titleInput)
    await user.type(titleInput, 'x'.repeat(81))
    await user.click(screen.getByRole('button', { name: 'Create Session' }))
    expect(screen.getByText('Title must be at most 80 characters.')).toBeInTheDocument()

    await user.clear(titleInput)
    await user.type(titleInput, '    ')
    await user.click(screen.getByRole('button', { name: 'Create Session' }))
    expect(screen.getByText('Title is required.')).toBeInTheDocument()

    expect(counter.count).toBe(0)
  })

  it('sends exactly one create request while a submission is pending', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const counter = countCreateRequests(async () => {
      await gate
      return HttpResponse.json(
        { id: 'new-1', title: 'Pending session', status: 'scheduled', startsAt: '2099-01-01T09:00:00.000Z' },
        { status: 201 },
      )
    })
    const user = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'New Session' }))
    await user.type(screen.getByLabelText('Title'), 'Pending session')
    setStartsAt('2099-01-01T10:00')

    const form = screen.getByRole('form', { name: 'New session' })
    fireEvent.submit(form)
    fireEvent.submit(form)

    const pendingButton = await screen.findByRole('button', { name: 'Creating…' })
    expect(pendingButton).toBeDisabled()
    await user.click(pendingButton)
    fireEvent.submit(form)

    await waitFor(() => expect(counter.count).toBe(1))
    release()

    expect(await screen.findByText('Pending session')).toBeInTheDocument()
    expect(counter.count).toBe(1)
  })

  it('shows a create error, keeps the values and allows resubmission', async () => {
    const counter = countCreateRequests()
    const user = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'New Session' }))
    await user.type(screen.getByLabelText('Title'), '  Retry me  ')
    setStartsAt('2099-01-01T10:00')
    await user.click(screen.getByRole('button', { name: 'Create Session' }))

    expect(
      await screen.findByText('Couldn’t create the session. Check your connection and try again.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('  Retry me  ')
    expect(screen.getByLabelText('Start date and time')).toHaveValue('2099-01-01T10:00')
    expect(counter.count).toBe(1)
    // Keyboard focus lands back on the re-enabled submit button.
    expect(screen.getByRole('button', { name: 'Create Session' })).toHaveFocus()

    server.resetHandlers()
    const bodies = recordCreateBodies()
    await user.keyboard('{Enter}')
    const title = await screen.findByText('Retry me', exactText)
    expect(title.textContent).toBe('Retry me')
    expect(bodies).toEqual([expect.objectContaining({ title: 'Retry me' })])
  })

  it('keeps a pending form open, then restores focus after a failed create', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    countCreateRequests(async () => {
      await gate
      return HttpResponse.json({ message: 'Mock create failure' }, { status: 500 })
    })
    const user = await renderLoaded()

    const toggle = screen.getByRole('button', { name: 'New Session' })
    await user.click(toggle)
    await user.type(screen.getByLabelText('Title'), 'Slow session')
    setStartsAt('2099-01-01T10:00')
    await user.click(screen.getByRole('button', { name: 'Create Session' }))

    expect(await screen.findByRole('button', { name: 'Creating…' })).toBeDisabled()
    // The header toggle cannot unmount the pending form.
    expect(toggle).toBeDisabled()
    await user.click(toggle)
    expect(screen.getByRole('form', { name: 'New session' })).toBeInTheDocument()

    release()

    expect(
      await screen.findByText('Couldn’t create the session. Check your connection and try again.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Session' })).toHaveFocus()
    expect(screen.getByLabelText('Title')).toHaveValue('Slow session')
    expect(toggle).toBeEnabled()
  })

  it('offers creation only after the list loads and keeps focus on Retry', async () => {
    server.use(listErrorHandler)
    const user = userEvent.setup()
    render(<SessionsWorkspace />)

    const toggle = screen.getByRole('button', { name: 'New Session' })
    expect(screen.getByText('Loading sessions…')).toBeInTheDocument()
    expect(toggle).toBeDisabled()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Couldn’t load sessions. Check your connection and try again.')
    // The alert is not nested in another live region (no double announcement).
    expect(alert.parentElement?.closest(LIVE_REGION)).toBeNull()
    expect(screen.queryByText(SCHEDULED_TITLE)).not.toBeInTheDocument()
    // A session created now would be hidden behind the error state.
    expect(toggle).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    // The Retry button is removed while loading; focus stays in the sessions panel.
    expect(screen.getByRole('heading', { name: 'Sessions' })).toHaveFocus()
    expect(toggle).toBeDisabled()

    expect(await screen.findByText(SCHEDULED_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    expect(toggle).toBeEnabled()
  })

  it('announces a short summary instead of the whole list', async () => {
    const user = await renderLoaded()

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Showing 4 sessions.')
    expect(screen.getByRole('list').closest(LIVE_REGION)).toBeNull()

    await user.click(screen.getByRole('radio', { name: 'Scheduled' }))
    expect(status).toHaveTextContent('Showing 2 sessions.')
  })

  it('keeps a created session when the list effect replays after loading', async () => {
    // Fast Refresh and <Activity> both re-run effects while keeping state and refs.
    // Re-applying the already settled first response used to drop the new session.
    const listRequests = { count: 0 }
    server.use(
      http.get(SESSIONS_URL, () => {
        listRequests.count += 1
        return undefined
      }),
    )
    const user = userEvent.setup()
    const { rerender } = render(
      <Activity mode="visible">
        <SessionsWorkspace />
      </Activity>,
    )
    await screen.findByText(SCHEDULED_TITLE)

    await user.click(screen.getByRole('button', { name: 'New Session' }))
    await user.type(screen.getByLabelText('Title'), 'Replay check')
    setStartsAt('2099-01-01T10:00')
    await user.click(screen.getByRole('button', { name: 'Create Session' }))
    expect(await screen.findByText('Replay check')).toBeInTheDocument()

    rerender(
      <Activity mode="hidden">
        <SessionsWorkspace />
      </Activity>,
    )
    rerender(
      <Activity mode="visible">
        <SessionsWorkspace />
      </Activity>,
    )
    // Let any re-applied response resolve before asserting.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(screen.getByText('Replay check')).toBeInTheDocument()
    expect(screen.getByText(SCHEDULED_TITLE)).toBeInTheDocument()
    expect(listRequests.count).toBe(1)
  })

  it('shows the first list failure and recovers on Retry under StrictMode', async () => {
    // Regression: StrictMode runs the mount effect twice. The first, aborted request
    // still reached the mock in Chrome and consumed the one-shot failure, so the
    // second request succeeded and Retry never appeared. Counting every request that
    // reaches the mock reproduces that deterministically.
    const failure = { requests: 0 }
    server.use(
      http.get(SESSIONS_URL, () => {
        failure.requests += 1
        return failure.requests === 1
          ? HttpResponse.json({ message: 'Mock list failure' }, { status: 500 })
          : undefined
      }),
    )
    const user = userEvent.setup()
    render(
      <StrictMode>
        <SessionsWorkspace />
      </StrictMode>,
    )

    const retryButton = await screen.findByRole('button', { name: 'Retry' })
    expect(
      screen.getByText('Couldn’t load sessions. Check your connection and try again.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(SCHEDULED_TITLE)).not.toBeInTheDocument()
    // One logical load sends one request, even though the effect ran twice.
    expect(failure.requests).toBe(1)

    await user.click(retryButton)
    expect(await screen.findByText(SCHEDULED_TITLE)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    expect(failure.requests).toBe(2)
  })

  it('shows an empty-result message when the filter matches nothing', async () => {
    resetSessions([
      { id: 'only-1', title: 'Finished retro', status: 'completed', startsAt: '2020-01-01T10:00:00.000Z' },
    ])
    const user = userEvent.setup()
    render(<SessionsWorkspace />)

    expect(await screen.findByText('Finished retro')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Scheduled' }))
    expect(screen.getByText('No sessions match this filter.')).toBeInTheDocument()
  })

  it('shows an empty message when there are no sessions', async () => {
    resetSessions([])
    render(<SessionsWorkspace />)
    expect(await screen.findByText('No sessions yet.')).toBeInTheDocument()
  })
})
