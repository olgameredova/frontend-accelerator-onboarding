export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
}

/**
 * Performs a JSON request and returns the parsed body as `unknown`.
 * Callers narrow the result at the boundary.
 *
 * Paths are resolved against the page origin because Node's `fetch`
 * (used under Vitest) rejects relative URLs.
 */
export async function requestJson(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<unknown> {
  const url = new URL(path, window.location.origin)
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Request ${method} ${path} failed with status ${response.status}`,
    )
  }

  try {
    return (await response.json()) as unknown
  } catch {
    throw new ApiError(response.status, `Invalid JSON from ${method} ${path}`)
  }
}
