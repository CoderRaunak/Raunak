import { useSyncExternalStore } from 'react'
import { audio, type MusicState } from '@/lib/truck/audio-engine'

const SERVER: MusicState = {
  trackIndex: 0,
  playing: false,
  volume: 0.75,
  loadingKey: 0,
  currentTime: 0,
  duration: 0,
  statusText: null,
  adFreeRadio: false,
}

export function useMusic() {
  return useSyncExternalStore(audio.subscribe, audio.getState, () => SERVER)
}
