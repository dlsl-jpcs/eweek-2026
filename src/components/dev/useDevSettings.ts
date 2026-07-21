import { useSyncExternalStore } from 'react'
import { getDevSettings, subscribeDevSettings } from './devStore'

export function useDevSettings() {
  return useSyncExternalStore(subscribeDevSettings, getDevSettings, getDevSettings)
}
