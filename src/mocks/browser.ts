import { setupWorker } from 'msw/browser'
import { handlers, listErrorHandler } from './handlers.ts'

export const worker = setupWorker(...handlers)

// Open the app with `?mock=list-error` to make the first list request fail.
if (new URLSearchParams(window.location.search).get('mock') === 'list-error') {
  worker.use(listErrorHandler)
}
