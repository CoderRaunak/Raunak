'use client'

import { useState } from 'react'
import { Flag, Truck } from 'lucide-react'
import { JOURNEY } from '@/lib/truck/data'

export function JourneyPage() {
  const [active, setActive] = useState(JOURNEY.length - 1)

  return (
    <div className="mx-auto max-w-3xl">
      <ol className="relative">
        <div
          className="absolute bottom-0 left-6 top-0 w-10 -translate-x-1/2 rounded-full bg-zinc-800 sm:left-1/2"
          aria-hidden="true"
        >
          <div className="mx-auto h-full w-1 bg-[repeating-linear-gradient(to_bottom,#ffc93c_0_16px,transparent_16px_30px)]" />
        </div>

        {JOURNEY.map((m, i) => {
          const isActive = i === active
          const right = i % 2 === 1
          return (
            <li key={m.year} className="relative mb-8 pl-16 last:mb-0 sm:grid sm:grid-cols-2 sm:gap-10 sm:pl-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={isActive}
                aria-label={`${m.year}: ${m.title}`}
                className={`absolute left-6 top-2 z-10 flex h-14 w-11 -translate-x-1/2 flex-col items-center justify-center rounded-t-full border-2 border-white text-[9px] font-extrabold leading-tight shadow-lg transition-transform focus-visible:outline-2 focus-visible:outline-marigold sm:left-1/2 ${
                  isActive ? 'scale-110 bg-saffron text-black' : 'bg-white text-zinc-900 hover:scale-105'
                }`}
              >
                <span className="text-[8px] text-truck-red">NH-19</span>
                {m.km}
              </button>
              {isActive && (
                <Truck
                  className="absolute left-6 top-[4.25rem] z-10 size-6 -translate-x-1/2 text-marigold drop-shadow sm:left-1/2"
                  aria-hidden="true"
                />
              )}
              <article
                className={`rounded-2xl border p-4 transition-all ${right ? 'sm:col-start-2' : 'sm:col-start-1 sm:text-right'} ${
                  isActive ? 'border-saffron bg-saffron/15 shadow-[0_0_24px_rgba(255,153,51,0.25)]' : 'border-white/10 bg-white/5'
                }`}
              >
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-marigold">{m.year}</p>
                <h3 className="mt-0.5 text-lg font-extrabold leading-tight">{m.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/75">{m.body}</p>
                <ul className={`mt-2.5 flex flex-wrap gap-1 ${right ? '' : 'sm:justify-end'}`}>
                  {m.tags.map((t) => (
                    <li key={t} className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">
                      {t}
                    </li>
                  ))}
                </ul>
              </article>
            </li>
          )
        })}
      </ol>
      <p className="mt-8 flex items-center justify-center gap-2 text-sm font-bold text-marigold">
        <Flag className="size-4" aria-hidden="true" /> Next stop: the industry. Safar jaari hai...
      </p>
    </div>
  )
}
