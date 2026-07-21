import { API_BASE, REQUEST_TIMEOUT_MS } from './config'
import { ApiError, type ApiErrorCode } from './types'

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  token?: string
  signal?: AbortSignal
}

const STATUS_CODES: Record<number, ApiErrorCode> = {
  401: 'unauthorized',
  403: 'unauthorized',
  422: 'rejected_score',
}

/** Thin typed fetch used by every live endpoint. */
export async function request<T>(
  path: string,
  { method = 'GET', body, token, signal }: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  signal?.addEventListener('abort', () => controller.abort())

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    if (!response.ok) {
      const payload = await response.json().catch(() => null)
      const code =
        (payload?.code as ApiErrorCode | undefined) ??
        STATUS_CODES[response.status] ??
        'server'
      throw new ApiError(code, payload?.message ?? 'Request failed.')
    }

    return (await response.json()) as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('timeout', 'The request took too long.')
    }
    throw new ApiError('network', 'Could not reach the server.')
  } finally {
    clearTimeout(timeout)
  }
}
