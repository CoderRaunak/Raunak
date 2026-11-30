'use client'

import { Music2 } from 'lucide-react'
import { TRACKS } from '@/lib/truck/data'
import { useMusic } from './use-music'

export function NowPlaying() {
  const { trackIndex, playing, statusText } = useMusic()
  const track = trackIndex === null ? null : TRACKS[trackIndex]
  return (
    <div className="glass absolute left-[9%] top-[calc(9%+3.25rem)] z-30 hidden items-center gap-2.5 rounded-xl px-3 py-2 md:flex">
      <span
        className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#5b2a86] bg-cover bg-center"
        style={track ? { backgroundImage: `url(https://i.ytimg.com/vi/${track.id}/hqdefault.jpg)` } : undefined}
      >
        {!track && <Music2 className="size-4 text-marigold" aria-hidden="true" />}
      </span>
      <div className="max-w-[12rem] leading-tight" aria-live="polite">
        <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Now Playing</p>
        <p className="truncate text-sm font-bold text-white">
          {statusText ?? (track ? track.title : 'Insert a cassette')}
        </p>
        {track && <p className="truncate text-[10px] text-white/60">{track.artist}</p>}
      </div>
      <div className="ml-1 flex h-6 items-end gap-0.5" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="w-1 rounded-sm bg-saffron"
            style={{
              height: playing ? undefined : 4,
              animation: playing ? `eq 0.${6 + i}s ease-in-out ${i * 0.1}s infinite alternate` : 'none',
            }}
          />
        ))}
      </div>
    </div>
  )
}
