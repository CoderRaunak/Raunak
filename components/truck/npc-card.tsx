'use client'

import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Truck, Volume2 } from 'lucide-react'
import { audio } from '@/lib/truck/audio-engine'
import { NPCS } from '@/lib/truck/data'
import { NpcAvatar } from './npc-avatar'

function useTypewriter(text: string) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    setCount(0)
    const id = setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          clearInterval(id)
          return c
        }
        return c + 1
      })
    }, 28)
    return () => clearInterval(id)
  }, [text])
  return text.slice(0, count)
}

export function NpcCard({ index, onContinue }: { index: number; onContinue: () => void }) {
  const npc = NPCS[index]
  const typed = useTypewriter(npc.dialogue)
  const continueRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    continueRef.current?.focus({ preventScroll: true })
  }, [index])

  useEffect(() => {
    if (npc.audioSrc) audio.playKoyal()
    if (npc.voiceLine) audio.playAyushVoice(npc.voiceLine)
    return () => {
      if (npc.audioSrc) audio.stopKoyal()
      if (npc.voiceLine) audio.stopAyushVoice()
    }
  }, [npc.audioSrc, npc.voiceLine])

  return (
    <div className="absolute inset-x-3 top-[18%] z-40 flex justify-center sm:top-[20%]">
      <section
        role="dialog"
        aria-labelledby="npc-name"
        aria-describedby="npc-dialogue"
        className="card-pop glass relative w-full max-w-md overflow-hidden rounded-2xl"
      >
        <div className="truck-art-border h-2" aria-hidden="true" />
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <div
              className="size-20 shrink-0 overflow-hidden rounded-2xl border-4 shadow-lg sm:size-24"
              style={{ borderColor: npc.accent }}
            >
              <NpcAvatar npc={npc} className="h-full w-full" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: npc.accent }}>
                Roadside Stop • {npc.stall}
              </p>
              <h2 id="npc-name" className="text-3xl font-extrabold leading-none text-white">
                {npc.name}
              </h2>
              <p className="mt-1 text-xs text-white/70">{npc.title}</p>
            </div>
          </div>
          <div className="relative mt-4 rounded-xl bg-white px-4 py-3 text-zinc-900">
            <span className="absolute -top-2 left-10 size-4 rotate-45 bg-white" aria-hidden="true" />
            <p id="npc-dialogue" className="min-h-[1.5rem] text-lg font-bold leading-snug">
              {typed}
              <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-zinc-900 align-middle" aria-hidden="true" />
            </p>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {npc.action.href && (
              <a
                href={npc.action.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-black shadow-md transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-white"
                style={{ background: npc.accent }}
              >
                {npc.action.label} <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            )}
            {(npc.audioSrc || npc.voiceLine) && (
              <button
                type="button"
                onClick={() => {
                  if (npc.audioSrc) audio.playKoyal()
                  if (npc.voiceLine) audio.playAyushVoice(npc.voiceLine)
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-black shadow-md transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-white"
                style={{ background: npc.accent }}
              >
                <Volume2 className="size-4" aria-hidden="true" /> {npc.action.label}
              </button>
            )}
            <button
              ref={continueRef}
              type="button"
              onClick={onContinue}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-marigold"
            >
              <Truck className="size-4" aria-hidden="true" /> Continue Driving
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
