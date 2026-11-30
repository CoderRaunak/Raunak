import { KeyRound } from 'lucide-react'

const CONTROLS: [string, string][] = [
  ['A / D  ·  ← / →', 'Steer (or drag the wheel)'],
  ['W / S  ·  ↑ / ↓', 'Race / Brake'],
  ['H  ·  Space', 'Musical horn'],
  ['Click a cassette', 'Change the music'],
]

export function IntroCard({ onStart }: { onStart: () => void }) {
  return (
    <div className="absolute inset-x-3 top-[17%] z-40 flex justify-center sm:top-[19%]">
      <section
        aria-labelledby="intro-title"
        className="card-pop glass w-full max-w-md overflow-hidden rounded-2xl text-white"
      >
        <div className="truck-art-border h-2" aria-hidden="true" />
        <div className="p-5">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-marigold">Namaste, Driver-ji!</p>
          <h2 id="intro-title" className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
            The highway is waiting.
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-white/75">
            Cruise NH-19 from Patna to Varanasi, stop at roadside dhabas to meet friends, and explore the portfolio
            from the top menu.
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
            {CONTROLS.map(([k, v]) => (
              <div key={k} className="rounded-lg bg-white/10 px-2.5 py-1.5">
                <dt className="font-mono text-[11px] font-bold text-marigold">{k}</dt>
                <dd className="text-xs text-white/80">{v}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={onStart}
            autoFocus
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-saffron px-4 py-3 text-base font-extrabold text-black shadow-[0_6px_0_#a3111f] transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#a3111f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <KeyRound className="size-5" aria-hidden="true" /> Start the Truck
          </button>
          <p className="mt-2 text-center text-[11px] text-white/60">Sound on for the full desi experience</p>
        </div>
      </section>
    </div>
  )
}
