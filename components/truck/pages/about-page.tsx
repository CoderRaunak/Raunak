'use client'

import { useState } from 'react'
import { BadgeCheck, Code2, Coffee, MapPin, Music2 } from 'lucide-react'

const FIELDS: [string, string][] = [
  ['Name', 'Raunak Raj'],
  ['Licence No.', 'BR-01-RAJ-0007'],
  ['Class', 'CPP - Web Development'],
  ['Home Depot', 'Saran, Bihar'],
  ['Valid Till', '31/12/2030'],
  ['Blood Group', 'A+'],
]

const SKILLS = ['C', 'C++', 'Python', 'DSA', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind', 'Node.js']

function FallbackPhoto() {
  return (
    <svg viewBox="0 0 100 120" className="h-full w-full" role="img" aria-label="Illustrated portrait of Raunak Raj">
      <rect width="100" height="120" fill="#ffe7b8" />
      <path d="M8 120 Q12 80 50 76 Q88 80 92 120 Z" fill="#c8102e" />
      <path d="M40 78 L50 92 L60 78" fill="none" stroke="#ffc93c" strokeWidth="3" />
      <rect x="43" y="62" width="14" height="16" fill="#b9774b" />
      <ellipse cx="50" cy="48" rx="21" ry="24" fill="#c98b5e" />
      <path d="M27 44 Q26 18 50 18 Q74 18 73 44 Q68 30 50 31 Q32 30 27 44 Z" fill="#1a0f0a" />
      <circle cx="42" cy="49" r="2.4" fill="#1a0f0a" />
      <circle cx="58" cy="49" r="2.4" fill="#1a0f0a" />
      <path d="M40 60 Q50 54 60 60" stroke="#1a0f0a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M43 65 Q50 69 57 65" stroke="#7a3a22" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export function AboutPage() {
  const [imgErr, setImgErr] = useState(false)

  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <article className="relative overflow-hidden rounded-2xl border-2 border-[#d4a017] bg-gradient-to-br from-[#fff8e7] via-[#ffe7b8] to-[#ffd38a] p-4 text-zinc-900 shadow-2xl sm:p-5">
        <div className="halftone pointer-events-none absolute inset-0 opacity-10" aria-hidden="true" />
        <div className="relative flex items-center justify-between border-b-2 border-dashed border-[#c8102e]/40 pb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#c8102e]">Bharat Highway Authority</p>
            <p className="text-lg font-extrabold leading-tight">Driving Licence • National Permit</p>
          </div>
          <BadgeCheck className="size-8 shrink-0 text-[#10a39a]" aria-label="Verified" />
        </div>
        <div className="relative mt-4 flex gap-4">
          <div className="h-32 w-24 shrink-0 overflow-hidden rounded-lg border-2 border-zinc-800 bg-[#ffe7b8] shadow-md sm:h-36 sm:w-28">
            {imgErr ? (
              <FallbackPhoto />
            ) : (
              <img
                src="./profile-raunak.jpg"
                alt="Raunak Raj"
                className="h-full w-full object-cover object-top"
                onError={() => setImgErr(true)}
              />
            )}
          </div>
          <dl className="grid flex-1 grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
            {FIELDS.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{k}</dt>
                <dd className="font-bold leading-tight">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="relative mt-4 text-sm leading-relaxed text-zinc-800">
          A creative developer who treats every project like a long highway haul — load the cargo (ideas), check the
          mirrors (tests), and drive steady till the destination. I love building playful, nostalgic web experiences
          and fast C++ programs that feel distinctly desi.
        </p>
        <div className="relative mt-4 flex items-end justify-between">
          <p className="font-mono text-xs text-zinc-600">Endorsements: Night Driving • Monsoon Certified</p>
          <p className="-rotate-6 rounded border-2 border-[#c8102e] px-2 py-0.5 text-sm font-extrabold uppercase text-[#c8102e]">
            Horn OK Please
          </p>
        </div>
      </article>

      <div className="flex flex-col gap-4">
        <div className="rounded-2xl bg-white/5 p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-bold text-marigold">
            <Code2 className="size-4" aria-hidden="true" /> Cargo (Skills)
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {SKILLS.map((s) => (
              <li key={s} className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <ul className="grid gap-2 text-sm">
          {[
            { icon: MapPin, text: 'Based in Saran, Bihar • NH-19 Corridor' },
            { icon: Coffee, text: 'Fuelled by cutting chai & parathas' },
            { icon: Music2, text: 'Codes best with old Bollywood cassettes' },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
              <Icon className="size-4 shrink-0 text-saffron" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
