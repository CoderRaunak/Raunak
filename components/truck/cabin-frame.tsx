import type { RefObject } from 'react'

const POM_COLORS = ['#ff9933', '#e83f8a', '#10a39a', '#ffc93c', '#c8102e', '#7c3aed', '#22c55e', '#06b6d4']

function Fringe() {
  const items = Array.from({ length: 30 })
  return (
    <div className="absolute inset-x-[4%] top-[9%] flex justify-between" aria-hidden="true">
      {items.map((_, i) => {
        const color = POM_COLORS[i % POM_COLORS.length]
        const len = 10 + ((i * 7) % 5) * 5
        return (
          <div
            key={i}
            className={`tassel flex flex-col items-center ${i % 2 ? 'max-sm:hidden' : ''}`}
            style={{ animationDelay: `${-(i % 7) * 0.33}s`, animationDuration: `${2 + (i % 4) * 0.35}s` }}
          >
            <span className="w-px bg-[#ffc93c]/80" style={{ height: len }} />
            <span
              className="size-3 rounded-full shadow-[inset_-2px_-2px_3px_rgba(0,0,0,0.35)] sm:size-4"
              style={{ background: color }}
            />
            <span className="-mt-0.5 flex gap-px">
              {[0, 1, 2].map((k) => (
                <span key={k} className="block h-2.5 w-px sm:h-3.5" style={{ background: color }} />
              ))}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function Banner() {
  return (
    <div className="absolute left-1/2 top-[8.5%] -translate-x-1/2" aria-hidden="true">
      <div className="tassel" style={{ animationDuration: '3.2s' }}>
        <div className="relative rounded-b-lg border-2 border-t-0 border-[#ffc93c] bg-gradient-to-b from-[#c8102e] to-[#8a0a1e] px-5 pb-1.5 pt-1 shadow-lg sm:px-8">
          <p className="text-center text-base font-bold leading-tight tracking-wide text-[#ffc93c] [text-shadow:0_1px_0_#5a0610] sm:text-2xl">
            जय श्री राम
          </p>
          <div className="absolute -bottom-2 left-0 right-0 flex justify-around">
            {Array.from({ length: 7 }).map((_, i) => (
              <span key={i} className="size-2 rotate-45 bg-[#ff9933]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Mirror({ side, canvasRef }: { side: 'left' | 'right'; canvasRef: RefObject<HTMLCanvasElement | null> }) {
  const isLeft = side === 'left'
  return (
    <div
      className={`absolute top-[40%] w-[clamp(64px,10vw,150px)] ${isLeft ? 'left-[0.5%]' : 'right-[0.5%]'}`}
      aria-hidden="true"
    >
      <div
        className={`absolute top-1/2 h-2 w-6 -translate-y-1/2 bg-gradient-to-b from-zinc-300 to-zinc-600 ${
          isLeft ? '-right-4' : '-left-4'
        }`}
      />
      <div className="relative rounded-xl border-[3px] border-zinc-300 bg-zinc-900 p-0.5 shadow-[0_6px_14px_rgba(0,0,0,0.5)]">
        <canvas
          ref={canvasRef}
          className={`block aspect-[3/4] w-full rounded-lg ${isLeft ? '' : ''}`}
        />
      </div>
    </div>
  )
}

export function CabinFrame({
  mirrorL,
  mirrorR,
}: {
  mirrorL: RefObject<HTMLCanvasElement | null>
  mirrorR: RefObject<HTMLCanvasElement | null>
}) {
  return (
    <div className="absolute inset-0">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pillar" x1="0" x2="1">
            <stop offset="0" stopColor="#1c070b" />
            <stop offset="1" stopColor="#3a1016" />
          </linearGradient>
          <linearGradient id="pillarR" x1="1" x2="0">
            <stop offset="0" stopColor="#1c070b" />
            <stop offset="1" stopColor="#3a1016" />
          </linearGradient>
        </defs>
        <polygon points="0,0 8,0 3.2,72 0,72" fill="url(#pillar)" />
        <polyline points="8,0 3.2,72" stroke="#ffc93c" strokeWidth="0.35" fill="none" vectorEffect="non-scaling-stroke" />
        <polygon points="100,0 92,0 96.8,72 100,72" fill="url(#pillarR)" />
        <polyline points="92,0 96.8,72" stroke="#ffc93c" strokeWidth="0.35" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="roof-fabric absolute inset-x-0 top-0 h-[9%] border-b-[3px] border-[#ffc93c]/80 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
        <div className="truck-art-border absolute inset-x-0 bottom-0 h-1.5 opacity-90" />
      </div>

      <Fringe />
      <Banner />
      <Mirror side="left" canvasRef={mirrorL} />
      <Mirror side="right" canvasRef={mirrorR} />
    </div>
  )
}
