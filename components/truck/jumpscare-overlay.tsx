'use client'

import type { GhostLore } from '@/lib/truck/data'

export function JumpscareOverlay({ ghost }: { ghost: GhostLore | null }) {
  if (!ghost) return null
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92"
      style={{ animation: 'horn-shake 0.14s infinite' }}
      role="alert"
      aria-live="assertive"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,20,40,0.38),rgba(0,0,0,0.96)_68%)] animate-pulse" />
      <div className="relative flex flex-col items-center px-6 text-center">
        <svg viewBox="0 0 220 240" className="h-72 w-72 drop-shadow-[0_0_55px_rgba(255,20,40,0.95)] sm:h-96 sm:w-96">
          <defs>
            <radialGradient id="scareFace" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="65%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <path
            d="M35 235 Q20 120 55 55 Q110 2 165 55 Q200 120 185 235 Q145 205 110 235 Q75 205 35 235 Z"
            fill={ghost.id === 'chudail' ? '#cbd5e1' : ghost.id === 'stree' ? '#7f1d1d' : '#09090b'}
          />
          <path
            d="M52 105 Q46 22 110 18 Q174 22 168 105 Q162 158 178 200 Q145 145 148 80 Q110 52 72 80 Q75 145 42 200 Q58 158 52 105 Z"
            fill="#020203"
          />
          <ellipse cx="110" cy="92" rx="38" ry="46" fill="url(#scareFace)" />
          {/* Deep shadowed eye sockets + glowing irises */}
          <ellipse cx="93" cy="85" rx="10" ry="7" fill="#000000" />
          <ellipse cx="127" cy="85" rx="10" ry="7" fill="#000000" />
          <circle cx="93" cy="85" r="3" fill="#ff1e38" />
          <circle cx="127" cy="85" r="3" fill="#ff1e38" />
          {/* Cracks / veins */}
          <path d="M84 96 L88 106 L82 112 M136 96 L132 106 L138 112" stroke="#1e293b" strokeWidth="1.5" fill="none" />
          {/* Wide screaming jaw */}
          <ellipse cx="110" cy="118" rx="14" ry="20" fill="#050507" />
          <path d="M98 112 H122 M100 124 H120" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="3 2" />
        </svg>

        <p className="mt-1 text-xs font-extrabold uppercase tracking-[0.4em] text-red-500">
          Midnight Highway Haunting
        </p>
        <h2 className="mt-1 text-4xl font-black uppercase tracking-wider text-white [text-shadow:0_0_28px_#ff1e38] sm:text-6xl">
          {ghost.name} • {ghost.hindi}
        </h2>
        <p className="mt-2 max-w-md text-lg font-bold italic text-red-200">{`"${ghost.whisper}"`}</p>
        <p className="mt-1 max-w-sm text-xs text-white/70">{ghost.lore}</p>
      </div>
    </div>
  )
}
