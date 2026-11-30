import type { Npc } from '@/lib/truck/data'

export function NpcAvatar({ npc, className = '' }: { npc: Npc; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${npc.name} avatar`}>
      <defs>
        <radialGradient id="skin3d" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f3cfb3" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.2" />
        </radialGradient>
      </defs>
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
          <path d="M39 60 Q50 69 61 60" fill="none" stroke="#ffd166" strokeWidth="2.2" />
        </g>
      )}

      {npc.outfit === 'chai-wala-modi' && (
        <g>
          {/* Crisp white kurta */}
          <path d="M12 100 Q16 62 50 58 Q84 62 88 100 Z" fill="#f8fafc" />
          {/* Saffron/Gold Nehru Jacket */}
          <path d="M24 61 L38 61 L38 100 L16 100 Z" fill="#f97316" />
          <path d="M76 61 L62 61 L62 100 L84 100 Z" fill="#f97316" />
          <path d="M38 61 H62 V100 H38 Z" fill="#fb923c" />
          {/* Mandarin collar & buttons */}
          <path d="M40 59 H60 V65 H40 Z" fill="#ea580c" />
          <circle cx="50" cy="72" r="1.8" fill="#fef3c7" />
          <circle cx="50" cy="82" r="1.8" fill="#fef3c7" />
          {/* Steaming Kulhad Chai */}
          <path d="M68 77 L78 77 L76 92 L70 92 Z" fill="#b45309" stroke="#fef3c7" strokeWidth="1" />
          <path d="M71 73 Q69 68 72 65 M75 73 Q73 68 76 65" stroke="#ffffff" strokeWidth="1.4" fill="none" opacity="0.9" />
        </g>
      )}

      {npc.outfit === 'ayush-saree' && (
        <g>
          <path d="M14 100 Q18 64 50 60 Q82 64 86 100 Z" fill="#be123c" />
          <path d="M24 62 L76 100 L42 100 L18 72 Z" fill="#ec4899" />
          <path d="M24 62 L76 100" stroke="#fde047" strokeWidth="3" />
          {/* Clapping hands badge */}
          <circle cx="72" cy="82" r="9" fill="#fde047" opacity="0.9" />
          <text x="72" y="86" textAnchor="middle" fontSize="11">👏</text>
        </g>
      )}

      {/* Neck & 3D-shaded Head */}
      <rect x="44" y="50" width="12" height="12" fill={npc.skin} />
      <ellipse cx="50" cy="39" rx="17" ry="19" fill={npc.skin} />
      <ellipse cx="50" cy="39" rx="17" ry="19" fill="url(#skin3d)" />

      {/* Hair */}
      {npc.id === 'sam' || npc.id === 'ayush' ? (
        <path
          d="M30 44 Q28 15 50 15 Q72 15 70 44 Q73 64 78 72 Q64 60 66 36 Q50 29 34 36 Q36 60 22 72 Q27 64 30 44 Z"
          fill={npc.hair}
        />
      ) : (
        <path d="M31 38 Q30 17 50 16 Q70 17 69 38 Q64 25 50 25 Q36 25 31 38 Z" fill={npc.hair} />
      )}

      {/* PM Modi style white beard & rimless glasses */}
      {npc.outfit === 'chai-wala-modi' && (
        <g>
          <path d="M34 44 Q36 61 50 62 Q64 61 66 44 Q58 50 50 50 Q42 50 34 44 Z" fill="#f1f5f9" />
          <path d="M41 47 Q50 44 59 47" stroke="#e2e8f0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <g fill="none" stroke="#94a3b8" strokeWidth="1.6">
            <rect x="37" y="36" width="11" height="7" rx="2" />
            <rect x="52" y="36" width="11" height="7" rx="2" />
            <path d="M48 39.5 H52" />
          </g>
        </g>
      )}

      <circle cx="43" cy="40" r="2.2" fill="#1a0f0a" />
      <circle cx="57" cy="40" r="2.2" fill="#1a0f0a" />
      {npc.outfit !== 'chai-wala-modi' && (
        <path d="M43 49 Q50 54 57 49" stroke="#7a3a22" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}

      {npc.id === 'rishi' && (
        <g fill="none" stroke="#1a0f0a" strokeWidth="1.8">
          <circle cx="43" cy="40" r="5.5" />
          <circle cx="57" cy="40" r="5.5" />
          <path d="M48.5 40 h3" />
        </g>
      )}
      {(npc.id === 'sam' || npc.id === 'ayush') && (
        <g>
          <circle cx="50" cy="30" r="2.2" fill="#dc2626" />
          <circle cx="32" cy="47" r="2.5" fill="#ffd166" />
          <circle cx="68" cy="47" r="2.5" fill="#ffd166" />
        </g>
      )}
    </svg>
  )
}
