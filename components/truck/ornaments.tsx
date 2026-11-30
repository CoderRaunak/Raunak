export function GaneshaIdol({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} role="img" aria-label="Small Ganesha idol on the dashboard">
      <defs>
        <radialGradient id="gaBody" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="1" stopColor="#d9631e" />
        </radialGradient>
        <linearGradient id="gaGold" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset="1" stopColor="#d4a017" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="114" rx="40" ry="5" fill="rgba(0,0,0,0.35)" />
      <rect x="14" y="100" width="72" height="14" rx="4" fill="url(#gaGold)" />
      <rect x="20" y="96" width="60" height="6" rx="3" fill="#c8102e" />
      <ellipse cx="50" cy="80" rx="30" ry="20" fill="url(#gaBody)" />
      <ellipse cx="50" cy="72" rx="20" ry="18" fill="url(#gaBody)" />
      <path d="M30 70 q-12 6 -8 18" stroke="#d9631e" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M70 70 q12 6 8 18" stroke="#d9631e" strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle cx="78" cy="88" r="5" fill="#fff1a8" />
      <ellipse cx="26" cy="42" rx="15" ry="17" fill="#e8772a" />
      <ellipse cx="74" cy="42" rx="15" ry="17" fill="#e8772a" />
      <ellipse cx="26" cy="42" rx="9" ry="11" fill="#ff9d5c" />
      <ellipse cx="74" cy="42" rx="9" ry="11" fill="#ff9d5c" />
      <circle cx="50" cy="40" r="17" fill="url(#gaBody)" />
      <path d="M50 46 q-2 14 6 20 q6 4 4 10" stroke="#e8772a" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M41 52 l-4 6" stroke="#fff8e7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="43" cy="38" r="2.2" fill="#2a1408" />
      <circle cx="57" cy="38" r="2.2" fill="#2a1408" />
      <path d="M46 30 h8" stroke="#c8102e" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M36 25 l4 -16 l5 8 l5 -12 l5 12 l5 -8 l4 16 z" fill="url(#gaGold)" stroke="#a87a0c" strokeWidth="1" />
      <circle cx="50" cy="16" r="2.5" fill="#c8102e" />
    </svg>
  )
}

export function Sunglasses({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 50" className={className} role="img" aria-label="Aviator sunglasses resting on the dashboard">
      <defs>
        <linearGradient id="lens" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#3b3b55" />
          <stop offset="0.5" stopColor="#11111a" />
          <stop offset="1" stopColor="#5b2a86" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="46" rx="52" ry="4" fill="rgba(0,0,0,0.35)" />
      <path d="M8 14 Q4 40 28 42 Q50 42 52 20 Q52 10 30 10 Q12 10 8 14 Z" fill="url(#lens)" stroke="#d4a017" strokeWidth="2.5" />
      <path d="M112 14 Q116 40 92 42 Q70 42 68 20 Q68 10 90 10 Q108 10 112 14 Z" fill="url(#lens)" stroke="#d4a017" strokeWidth="2.5" />
      <path d="M52 16 Q60 10 68 16" stroke="#d4a017" strokeWidth="3" fill="none" />
      <path d="M16 18 l10 -4" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M76 18 l10 -4" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export function PottedPlant({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 110" className={className} role="img" aria-label="Small potted money plant on the dashboard">
      <ellipse cx="40" cy="106" rx="26" ry="4" fill="rgba(0,0,0,0.35)" />
      <path d="M40 70 C36 50 22 44 12 46 C18 56 30 60 40 70" fill="#2fa84f" />
      <path d="M40 70 C44 46 60 38 70 40 C64 52 50 58 40 70" fill="#3cc463" />
      <path d="M40 72 C40 46 38 26 40 8 C46 26 44 50 40 72" fill="#25913f" />
      <path d="M40 68 C30 40 14 34 6 22 C22 24 36 40 40 68" fill="#46d16e" />
      <path d="M40 68 C52 42 66 30 76 24 C66 40 52 52 40 68" fill="#2fa84f" />
      <path d="M18 70 h44 l-6 36 h-32 z" fill="#c2552a" />
      <rect x="14" y="66" width="52" height="9" rx="3" fill="#e06a35" />
      <path d="M26 84 h28" stroke="#ffc93c" strokeWidth="2.5" />
      <circle cx="40" cy="94" r="3" fill="#ffc93c" />
    </svg>
  )
}
