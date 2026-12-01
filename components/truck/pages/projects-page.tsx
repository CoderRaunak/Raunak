'use client'

import { useState } from 'react'
import { ExternalLink, Eye, EyeOff, FolderGit2, Terminal } from 'lucide-react'
import { PROJECTS } from '@/lib/truck/data'

export function ProjectsPage() {
  const [showEmbedded, setShowEmbedded] = useState(true)

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border-2 border-marigold/60 bg-gradient-to-r from-[#3a1016] via-[#24100c] to-[#10383a] p-4 shadow-xl sm:p-5">
        <div className="truck-art-border absolute inset-x-0 top-0 h-1.5" aria-hidden="true" />
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-marigold">
              Standalone Automated C++17 Showcase
            </p>
            <h3 className="mt-0.5 text-xl font-extrabold text-white sm:text-2xl">
              Raunak&apos;s Live C++ Projects Highway
            </h3>
            <p className="mt-1 text-xs text-white/80 sm:text-sm">
              Compile &amp; run C++17 code live, mount new project billboards with GIFs, and export directly for GitHub.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEmbedded((v) => !v)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-marigold"
            >
              {showEmbedded ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {showEmbedded ? 'Hide Preview' : 'Preview Here'}
            </button>
            <a
              href="./projects.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-2 rounded-xl bg-saffron px-4 py-2.5 text-sm font-extrabold text-black shadow-lg transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-marigold"
            >
              <Terminal className="size-4" aria-hidden="true" /> Open Fullscreen <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {showEmbedded && (
          <div className="mt-4 overflow-hidden rounded-xl border-2 border-marigold/40 bg-[#1a0b0f] shadow-inner">
            <iframe
              src="./projects.html"
              title="Raunak Raj Live C++ Projects Showcase"
              className="h-[58vh] min-h-[380px] w-full border-0"
            />
          </div>
        )}
      </div>

      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {PROJECTS.map((p) => (
          <li key={p.title} className="flex flex-col items-center">
            <article
              className="relative w-full overflow-hidden rounded-xl border-4 p-1 shadow-2xl transition-transform hover:-translate-y-1"
              style={{ borderColor: p.accent, background: p.accent }}
            >
              <div
                className="relative flex h-full flex-col rounded-lg p-4"
                style={{ background: `linear-gradient(135deg, ${p.color}, ${p.color}dd 60%, ${p.accent}aa)` }}
              >
                <div className="truck-art-border absolute inset-x-0 top-0 h-1.5 rounded-t-lg" aria-hidden="true" />
                <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.25em] text-black/70">{p.tagline}</p>
                <h3 className="text-2xl font-extrabold leading-tight text-white [text-shadow:2px_2px_0_rgba(0,0,0,0.45)]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/95 [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]">
                  {p.description}
                </p>
                <ul className="mt-3 flex flex-wrap gap-1">
                  {p.tech.map((t) => (
                    <li key={t} className="rounded bg-black/35 px-2 py-0.5 text-[11px] font-bold text-white">
                      {t}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex gap-2">
                  <a
                    href={p.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-extrabold text-black hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-black"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" /> Live Demo
                  </a>
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-black/80 px-3 py-2 text-xs font-extrabold text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <FolderGit2 className="size-3.5" aria-hidden="true" /> GitHub
                  </a>
                </div>
              </div>
            </article>
            <div className="flex w-2/3 justify-between" aria-hidden="true">
              <span className="h-8 w-2 bg-gradient-to-b from-zinc-400 to-zinc-700" />
              <span className="h-8 w-2 bg-gradient-to-b from-zinc-400 to-zinc-700" />
            </div>
            <span className="h-1.5 w-3/4 rounded-full bg-black/40" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </div>
  )
}
