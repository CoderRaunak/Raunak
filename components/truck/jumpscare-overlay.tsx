'use client'

import type { GhostLore } from '@/lib/truck/data'

export function JumpscareOverlay({ ghost }: { ghost: GhostLore | null }) {
  if (!ghost) return null
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 animate-pulse"
      role="alert"
      aria-live="assertive"
    >
      <div className="relative flex flex-col items-center px-6 text-center">
        <svg viewBox="0 0 200 220" className="h-64 w-64 drop-shadow-[0_0_35px_rgba(255,30,60,0.8)] sm:h-80 sm:w-80">
          <defs>
            <radialGradient id="ghostAura" cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor={ghost.accent} stopOpacity="0.45" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="95" fill="url(#ghostAura)" />
          <path
            d="M45 215 Q35 120 60 65 Q100 10 140 65 Q165 120 155 215 Q125 190 100 215 Q75 190 45 215 Z"
            fill={ghost.id === 'chudail' ? '#d8dee9' : ghost.id === 'stree' ? '#7f1d1d' : '#0f172a'}
            opacity="0.92"
          />
          <path
            d="M58 95 Q55 30 100 25 Q145 30 142 95 Q138 140 150 175 Q125 130 130 75 Q100 55 70 75 Q75 130 50 175 Q62 140 58 95 Z"
            fill="#050507"
          />
          <ellipse cx="100" cy="82" rx="28" ry="34" fill="#cbd5e1" opacity="0.88" />
          <ellipse cx="88" cy="78" rx="6" ry="4" fill="#000" />
          <ellipse cx="112" cy="78" rx="6" ry="4" fill="#000" />
          <circle cx="88" cy="78" r="2.2" fill={ghost.id === 'daayan' || ghost.id === 'stree' ? '#ff1e38' : '#ffffff'} />
          <circle cx="112" cy="78" r="2.2" fill={ghost.id === 'daayan' || ghost.id === 'stree' ? '#ff1e38' : '#ffffff'} />
          <ellipse cx="100" cy="100" rx="10" ry="13" fill="#09090b" />
        </svg>

        <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.35em] text-red-400">
          Midnight Highway Haunting
        </p>
        <h2 className="mt-1 text-4xl font-black uppercase tracking-wider text-white [text-shadow:0_0_24px_#ff1e38] sm:text-5xl">
          {ghost.name} • {ghost.hindi}
        </h2>
        <p className="mt-2 max-w-md text-lg font-bold italic text-red-200">{`"${ghost.whisper}"`}</p>
        <p className="mt-1 max-w-sm text-xs text-white/65">{ghost.lore}</p>
      </div>
    </div>
  )
}
