import { request } from '../client'
import { USE_MOCK } from '../config'
import { mockCreateSession } from '../mock/handlers'
import type { CreateSessionRequest, PlayerSession, SessionStatus } from '../types'

export function createSession(
  body: CreateSessionRequest,
): Promise<PlayerSession> {
  if (USE_MOCK) return mockCreateSession(body)
  return request<PlayerSession>('/api/session', { method: 'POST', body })
}

/** Handshake poll; the mock resolves immediately since validation is synchronous. */
export function getSessionStatus(token: string): Promise<SessionStatus> {
  if (USE_MOCK) return Promise.resolve({ state: 'accepted' })
  return request<SessionStatus>('/api/session/status', { token })
}
