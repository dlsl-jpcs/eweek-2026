import { request } from '../client'
import { USE_MOCK } from '../config'
import { mockSubmitScore } from '../mock/handlers'
import type { SubmitScoreRequest, SubmitScoreResult } from '../types'

export function submitScore(
  body: SubmitScoreRequest,
): Promise<SubmitScoreResult> {
  if (USE_MOCK) return mockSubmitScore(body)

  const { token, ...payload } = body
  return request<SubmitScoreResult>('/api/scores', {
    method: 'POST',
    body: payload,
    token,
  })
}
