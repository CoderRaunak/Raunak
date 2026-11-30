'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { PageId } from '@/lib/truck/data'
import { AboutPage } from './about-page'
import { ProjectsPage } from './projects-page'
import { JourneyPage } from './journey-page'

const TITLES: Record<Exclude<PageId, 'home'>, { title: string; kicker: string }> = {
  about: { title: 'Driver License & Permit', kicker: 'About the driver' },
  projects: { title: 'Highway Billboards', kicker: 'Featured projects' },
  journey: { title: 'The Road So Far', kicker: 'Journey milestones' },
}

export function PageOverlay({ page, onClose }: { page: Exclude<PageId, 'home'> | PageId; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
  }, [page])
  if (page === 'home') return null
  const meta = TITLES[page]

  return (
    <div className="absolute inset-0 z-40 flex items-start justify-center bg-black/45 px-3 pb-4 pt-[calc(max(9%,3rem)+0.75rem)] backdrop-blur-[3px]">
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="page-title"
        className="card-pop glass flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-white"
      >
        <div className="truck-art-border h-2 shrink-0" aria-hidden="true" />
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-marigold">{meta.kicker}</p>
            <h2 id="page-title" className="text-xl font-extrabold sm:text-2xl">
              {meta.title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-marigold"
          >
            <X className="size-4" aria-hidden="true" /> Back to driving
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
          {page === 'about' && <AboutPage />}
          {page === 'projects' && <ProjectsPage />}
          {page === 'journey' && <JourneyPage />}
        </div>
      </section>
    </div>
  )
}
