import { ApiError } from '../api/types'

/** Player-facing copy for anything thrown by the API layer. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'invalid_code':
        return 'That access code is not on the list.'
      case 'code_used':
        return 'That access code has already been played.'
      case 'invalid_name':
        return 'Name must be 2–16 characters.'
      case 'unauthorized':
        return 'Your session expired. Sign in again.'
      case 'timeout':
        return 'The grove is quiet — the server took too long.'
      case 'network':
        return 'No connection to the server.'
      default:
        return error.message || 'Something went wrong.'
    }
  }
  return 'Something went wrong.'
}
