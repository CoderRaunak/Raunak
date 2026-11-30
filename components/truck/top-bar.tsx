import { Home, IdCard, LayoutGrid, Route, Truck } from 'lucide-react'
import type { PageId } from '@/lib/truck/data'

const NAV: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'about', label: 'About', icon: IdCard },
  { id: 'projects', label: 'Projects', icon: LayoutGrid },
  { id: 'journey', label: 'Journey', icon: Route },
]

export function TopBar({ page, onNavigate }: { page: PageId; onNavigate: (p: PageId) => void }) {
  return (
    <header className="absolute inset-x-0 top-0 z-50 flex h-[9%] min-h-12 items-center justify-between gap-2 px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-saffron text-black shadow-md sm:size-10">
          <Truck className="size-5 sm:size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 leading-none">
          <p className="truncate text-base font-extrabold tracking-tight text-marigold [text-shadow:0_2px_0_#5a0610] sm:text-xl">
            Desi Truck Driver
          </p>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-white/80 sm:text-xs">DRIVE • VIBE • TRAVEL</p>
        </div>
      </div>

      <nav aria-label="Main" className="glass flex items-center gap-0.5 rounded-full p-1">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = page === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-marigold sm:px-3.5 sm:text-sm ${
                active ? 'bg-saffron text-black' : 'text-white/85 hover:bg-white/10'
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span className="max-md:sr-only">{label}</span>
            </button>
          )
        })}
      </nav>

      <p className="hidden max-w-[16rem] text-right text-sm font-bold leading-tight text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.6)] lg:block">
        Safar Lamba Hai...
        <br />
        <span className="text-marigold">Music Saath Hai!</span>
      </p>
    </header>
  )
}
