'use client'

import { Pause, Play, Radio, SkipBack, SkipForward, Volume2 } from 'lucide-react'
import { audio } from '@/lib/truck/audio-engine'
import { TRACKS, type Track } from '@/lib/truck/data'
import { useMusic } from './use-music'

function fmt(t: number) {
  const s = Math.floor(t || 0)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function Cassette({ track, spinning }: { track: Track; spinning: boolean }) {
  return (
    <div className="relative h-full w-full rounded-md p-1 shadow-md" style={{ background: track.shell }}>
      <div className="flex h-full flex-col rounded-sm px-1.5 py-1" style={{ background: track.label }}>
        <p className="truncate text-[9px] font-bold leading-none text-black/80 sm:text-[10px]">{track.title}</p>
        <div className="mt-auto flex items-center justify-between gap-1 rounded-sm bg-black/80 px-1.5 py-0.5">
          {[0, 1].map((k) => (
            <span
              key={k}
              className={`relative block size-3.5 rounded-full border-2 border-white/80 sm:size-4 ${spinning ? 'reel-spin' : ''}`}
            >
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/80" />
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/80" />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function CassetteDeck({ night }: { night: boolean }) {
  const { trackIndex, playing, volume, loadingKey, currentTime, duration, statusText, adFreeRadio } = useMusic()
  const track = trackIndex === null ? null : TRACKS[trackIndex]
  const pct = duration ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div className="pointer-events-auto flex min-w-0 flex-col gap-1.5">
      <div
        className={`flex items-stretch gap-2 rounded-lg border border-zinc-600 bg-gradient-to-b from-zinc-800 to-zinc-950 p-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] ${
          night ? 'dash-glow-night' : ''
        }`}
      >
        <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded border border-black bg-black/80 sm:h-14 sm:w-24">
          {track ? (
            <div key={loadingKey} className="cassette-load h-full w-full p-0.5">
              <Cassette track={track} spinning={playing} />
            </div>
          ) : (
            <p className="flex h-full items-center justify-center px-1 text-center font-mono text-[9px] leading-tight text-emerald-300/80">
              INSERT
              <br />
              CASSETTE
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <p className="truncate font-mono text-[10px] uppercase tracking-wider text-emerald-300 [text-shadow:0_0_6px_rgba(52,211,153,0.7)] sm:text-xs">
              {statusText ?? (track ? `${playing ? '▶' : '❚❚'} ${track.title}` : 'Desi Deck 2000')}
            </p>
            <button
              type="button"
              onClick={() => audio.toggleAdFreeRadio()}
              title="Switch to 100% Ad-Free Desi Lo-Fi FM"
              className={`flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                adFreeRadio ? 'bg-emerald-400 text-black' : 'bg-zinc-700 text-zinc-200 hover:bg-zinc-600'
              }`}
            >
              <Radio className="size-2.5" /> {adFreeRadio ? 'AD-FREE' : 'FM'}
            </button>
          </div>
          <div className="my-0.5 flex items-center gap-1.5 font-mono text-[9px] text-emerald-200/80">
            <span>{fmt(currentTime)}</span>
            <div
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                audio.seek((e.clientX - r.left) / r.width)
              }}
              className="h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-zinc-700"
              role="slider"
              aria-label="Seek song"
              aria-valuenow={Math.round(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full bg-saffron transition-[width] duration-150" style={{ width: `${pct}%` }} />
            </div>
            <span>{fmt(duration)}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => audio.prev()}
              className="rounded bg-zinc-700 p-1 text-zinc-100 hover:bg-zinc-600"
              aria-label="Previous cassette"
            >
              <SkipBack className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => audio.toggle()}
              className="rounded bg-saffron p-1 text-black hover:brightness-110"
              aria-label={playing ? 'Pause music' : 'Play music'}
            >
              {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => audio.next()}
              className="rounded bg-zinc-700 p-1 text-zinc-100 hover:bg-zinc-600"
              aria-label="Next cassette"
            >
              <SkipForward className="size-3.5" />
            </button>
            <label className="ml-1 flex min-w-0 flex-1 items-center gap-1">
              <Volume2 className="size-3.5 shrink-0 text-zinc-300" aria-hidden="true" />
              <span className="sr-only">Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => audio.setVolume(Number(e.target.value))}
                className="h-1 w-full min-w-0 cursor-pointer accent-saffron"
              />
            </label>
          </div>
        </div>
      </div>

      <div
        className="flex gap-1 overflow-x-auto rounded-md bg-[#2a140c] p-1 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] [scrollbar-width:none]"
        role="group"
        aria-label="Cassette storage box"
      >
        {TRACKS.map((t, i) => {
          const active = i === trackIndex && !adFreeRadio
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => audio.loadTrack(i)}
              aria-pressed={active}
              aria-label={`Load cassette ${t.title} by ${t.artist}`}
              title={`${t.title} — ${t.artist}`}
              className={`group flex h-7 min-w-[4.75rem] shrink-0 items-center rounded-sm px-1 text-left transition-transform hover:-translate-y-0.5 sm:h-8 ${
                active ? 'ring-2 ring-marigold opacity-60' : ''
              }`}
              style={{ background: t.shell }}
            >
              <span
                className="block w-full truncate rounded-[2px] px-1 py-0.5 text-[9px] font-bold leading-none text-black/80"
                style={{ background: t.label }}
              >
                {t.title}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
