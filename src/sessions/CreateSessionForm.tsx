import { useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import type { NewSessionInput } from './types.ts'
import {
  validateNewSession,
  type NewSessionErrors,
  type NewSessionValues,
} from './validation.ts'

const SUBMIT_ERROR_MESSAGE =
  'Couldn’t create the session. Check your connection and try again.'

interface CreateSessionFormProps {
  id?: string
  /** Resolves when the session is created; rejects on request failure. */
  onSubmit: (input: NewSessionInput) => Promise<void>
  onCancel: () => void
}

export function CreateSessionForm({ id, onSubmit, onCancel }: CreateSessionFormProps) {
  const fieldId = useId()
  const titleId = `${fieldId}-title`
  const startsAtId = `${fieldId}-starts-at`
  const titleErrorId = `${titleId}-error`
  const startsAtErrorId = `${startsAtId}-error`

  const [values, setValues] = useState<NewSessionValues>({ title: '', startsAt: '' })
  const [errors, setErrors] = useState<NewSessionErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Synchronous guard: blocks a second submit before React re-renders the disabled button.
  const inFlightRef = useRef(false)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const startsAtInputRef = useRef<HTMLInputElement>(null)
  const submitButtonRef = useRef<HTMLButtonElement>(null)

  function updateField(field: keyof NewSessionValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlightRef.current) {
      return
    }

    const result = validateNewSession(values, new Date())
    if (!result.ok) {
      setErrors(result.errors)
      setSubmitError(null)
      if (result.errors.title !== undefined) {
        titleInputRef.current?.focus()
      } else {
        startsAtInputRef.current?.focus()
      }
      return
    }

    inFlightRef.current = true
    setErrors({})
    setSubmitError(null)
    setIsSubmitting(true)
    let failed = false
    try {
      await onSubmit(result.value)
    } catch {
      failed = true
    }
    inFlightRef.current = false

    if (!failed) {
      // On success the parent closes (unmounts) the form and moves focus.
      setIsSubmitting(false)
      return
    }

    // The submit button was disabled (and may have lost focus) while pending.
    // Re-enable it synchronously so keyboard users land back on it; the alert
    // region announces the error.
    flushSync(() => {
      setSubmitError(SUBMIT_ERROR_MESSAGE)
      setIsSubmitting(false)
    })
    submitButtonRef.current?.focus()
  }

  return (
    <form
      id={id}
      className="panel create-form"
      aria-label="New session"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="create-form__header">
        <h2 className="create-form__title">New session</h2>
        <p className="create-form__hint">New sessions are added as Scheduled.</p>
      </div>

      <div className="create-form__field create-form__field--title">
        <label htmlFor={titleId}>Title</label>
        <input
          ref={titleInputRef}
          id={titleId}
          name="title"
          type="text"
          autoComplete="off"
          placeholder="e.g. Intro to React hooks…"
          // Focus the primary field once the user explicitly opens the form.
          autoFocus
          value={values.title}
          onChange={(event) => updateField('title', event.target.value)}
          aria-invalid={errors.title !== undefined}
          aria-describedby={errors.title !== undefined ? titleErrorId : undefined}
        />
        {errors.title !== undefined ? (
          <p id={titleErrorId} className="field-error">
            {errors.title}
          </p>
        ) : null}
      </div>

      <div className="create-form__field">
        <label htmlFor={startsAtId}>Start date and time</label>
        <input
          ref={startsAtInputRef}
          id={startsAtId}
          name="startsAt"
          type="datetime-local"
          autoComplete="off"
          value={values.startsAt}
          onChange={(event) => updateField('startsAt', event.target.value)}
          aria-invalid={errors.startsAt !== undefined}
          aria-describedby={errors.startsAt !== undefined ? startsAtErrorId : undefined}
        />
        {errors.startsAt !== undefined ? (
          <p id={startsAtErrorId} className="field-error">
            {errors.startsAt}
          </p>
        ) : null}
      </div>

      <div role="alert" className="create-form__alert">
        {submitError !== null ? <p className="form-error">{submitError}</p> : null}
      </div>

      <div className="create-form__actions">
        <button
          ref={submitButtonRef}
          type="submit"
          className="button button--primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Creating…' : 'Create Session'}
        </button>
        <button
          type="button"
          className="button button--secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
