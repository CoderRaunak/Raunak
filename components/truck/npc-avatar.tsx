import type { Npc } from '@/lib/truck/data'

export function NpcAvatar({ npc, className = '' }: { npc: Npc; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${npc.name} avatar`}>
      <rect width="100" height="100" fill={npc.accent} opacity="0.25" />
      <circle cx="50" cy="50" r="46" fill={npc.accent} opacity="0.25" />

      {npc.outfit === 'black-hoodie-white-pants' && (
        <g>
          <path d="M12 100 Q16 62 50 58 Q84 62 88 100 Z" fill="#141418" />
          <path d="M34 58 Q50 70 66 58" fill="none" stroke="#2d2d35" strokeWidth="4" />
          <line x1="44" y1="64" x2="43" y2="82" stroke="#e5e7eb" strokeWidth="1.8" />
          <line x1="56" y1="64" x2="57" y2="82" stroke="#e5e7eb" strokeWidth="1.8" />
          <rect x="28" y="92" width="44" height="8" fill="#f4f4f6" />
        </g>
      )}

      {npc.outfit === 'white-hoodie-black-jeans' && (
        <g>
          <path d="M12 100 Q16 62 50 58 Q84 62 88 100 Z" fill="#f5f6fa" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M34 58 Q50 70 66 58" fill="none" stroke="#cbd5e1" strokeWidth="4" />
          <line x1="44" y1="64" x2="43" y2="82" stroke="#1e293b" strokeWidth="1.8" />
          <line x1="56" y1="64" x2="57" y2="82" stroke="#1e293b" strokeWidth="1.8" />
          <rect x="28" y="92" width="44" height="8" fill="#15171e" />
        </g>
      )}

      {npc.outfit === 'traditional-saree' && (
        <g>
          <path d="M14 100 Q18 64 50 60 Q82 64 86 100 Z" fill="#9b0c23" />
          <path d="M26 62 L76 100 L42 100 L18 72 Z" fill="#c8102e" />
          <path d="M26 62 L76 100" stroke="#ffd166" strokeWidth="3.5" />
          <path d="M22 68 L64 100" stroke="#ffd166" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M39 60 Q50 69 61 60" fill="none" stroke="#ffd166" strokeWidth="2.2" />
        </g>
      )}

      {npc.outfit === 'chai-wala' && (
        <g>
          <path d="M14 100 Q18 64 50 60 Q82 64 86 100 Z" fill="#e6d7b9" />
          <path d="M26 61 L38 61 L40 100 L22 100 Z" fill="#c8102e" />
          <path d="M26 70 H39 M25 80 H39 M24 90 H39" stroke="#ffffff" strokeWidth="2" />
          <rect x="66" y="76" width="12" height="15" rx="2" fill="#d97706" stroke="#fff" strokeWidth="1.2" />
          <path d="M70 72 Q68 67 71 64 M75 72 Q73 67 76 64" stroke="#ffffff" strokeWidth="1.4" fill="none" opacity="0.85" />
        </g>
      )}

      <rect x="44" y="50" width="12" height="12" fill={npc.skin} />
      <ellipse cx="50" cy="39" rx="17" ry="19" fill={npc.skin} />

      {npc.id === 'sam' ? (
        <path
          d="M30 44 Q28 15 50 15 Q72 15 70 44 Q73 64 78 72 Q64 60 66 36 Q50 29 34 36 Q36 60 22 72 Q27 64 30 44 Z"
          fill={npc.hair}
        />
      ) : (
        <path d="M31 38 Q30 17 50 16 Q70 17 69 38 Q64 26 50 26 Q36 26 31 38 Z" fill={npc.hair} />
      )}

      <circle cx="43" cy="40" r="2.2" fill="#1a0f0a" />
      <circle cx="57" cy="40" r="2.2" fill="#1a0f0a" />
      <path d="M43 49 Q50 54 57 49" stroke="#7a3a22" strokeWidth="2" fill="none" strokeLinecap="round" />

      {npc.id === 'rishi' && (
        <g fill="none" stroke="#1a0f0a" strokeWidth="1.8">
          <circle cx="43" cy="40" r="5.5" />
          <circle cx="57" cy="40" r="5.5" />
          <path d="M48.5 40 h3" />
        </g>
      )}
      {npc.id === 'sam' && (
        <g>
          <circle cx="50" cy="30" r="2" fill="#c8102e" />
          <circle cx="32" cy="47" r="2.5" fill="#ffd166" />
          <circle cx="68" cy="47" r="2.5" fill="#ffd166" />
        </g>
      )}
      {npc.id === 'chaiwala' && (
        <path d="M41 46 Q50 43 59 46" stroke="#1f1a17" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      )}
    </svg>
  )
}
