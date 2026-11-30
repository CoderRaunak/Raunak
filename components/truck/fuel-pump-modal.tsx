'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { CheckCircle2, Fuel, Truck, X } from 'lucide-react'
import { audio } from '@/lib/truck/audio-engine'
import type { DriveEngine } from '@/lib/truck/drive-engine'

const DIESEL_RATE = 89.65 // ₹ per liter
const TANK_CAPACITY_L = 240

export function FuelPumpModal({
  engineRef,
  onClose,
}: {
  engineRef: RefObject<DriveEngine | null>
  onClose: () => void
}) {
  const [fuelPct, setFuelPct] = useState(() => engineRef.current?.getFuel() ?? 100)
  const [litersAdded, setLitersAdded] = useState(0)
  const [pumping, setPumping] = useState(false)
  const [autoFill, setAutoFill] = useState(false)
  const pumpingRef = useRef(false)

  useEffect(() => {
    pumpingRef.current = pumping || autoFill
    audio.setRefueling(pumpingRef.current && fuelPct < 99.9)
    return () => audio.setRefueling(false)
  }, [pumping, autoFill, fuelPct])

  useEffect(() => {
    const id = window.setInterval(() => {
      const engine = engineRef.current
      if (!engine) return
      const cur = engine.getFuel()
      setFuelPct(cur)
      if (!pumpingRef.current) return
      if (cur >= 100) {
        setPumping(false)
        setAutoFill(false)
        audio.setRefueling(false)
        audio.playNozzleClick()
        return
      }
      const addPct = 1.6
      const next = engine.refillFuel(addPct)
      const deltaPct = next - cur
      setFuelPct(next)
      setLitersAdded((l) => l + (deltaPct / 100) * TANK_CAPACITY_L)
      if (next >= 100) {
        setPumping(false)
        setAutoFill(false)
        audio.setRefueling(false)
        audio.playNozzleClick()
      }
    }, 60)
    return () => clearInterval(id)
  }, [engineRef])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyF' || e.code === 'Space') {
        e.preventDefault()
        setPumping(true)
      } else if (e.key === 'Escape') {
        onClose()
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'KeyF' || e.code === 'Space') setPumping(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [onClose])

  const isFull = fuelPct >= 99.9
  const currentLiters = Math.round((fuelPct / 100) * TANK_CAPACITY_L)
  const totalCost = (litersAdded * DIESEL_RATE).toFixed(2)

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 px-3 backdrop-blur-xs">
      <section
        role="dialog"
        aria-labelledby="pump-title"
        className="card-pop glass relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-amber-400/60 shadow-2xl"
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-[#ff6b00] via-[#f59e0b] to-[#1e3a8a] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Fuel className="size-5 text-white" />
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-white/90">
                NH-19 Highway Fuel Station • 24x7
              </p>
              <h2 id="pump-title" className="text-base font-black uppercase tracking-wide text-white">
                High-Speed Diesel Dispenser
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-black/30 p-1.5 text-white hover:bg-black/50"
            aria-label="Close fuel pump"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-4">
          {/* Digital LED Dispenser Meter */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-700 bg-zinc-950 p-3 font-mono">
            <div>
              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Amount (₹)</p>
              <p className="text-lg font-extrabold tabular-nums text-emerald-400">₹{totalCost}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Filled (L)</p>
              <p className="text-lg font-extrabold tabular-nums text-amber-300">{litersAdded.toFixed(1)} L</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Rate / L</p>
              <p className="text-lg font-extrabold tabular-nums text-sky-300">₹{DIESEL_RATE}</p>
            </div>
          </div>

          {/* Live Truck Tank Level Bar */}
          <div className="mt-3 rounded-xl bg-white/5 p-3">
            <div className="mb-1 flex items-center justify-between font-mono text-xs">
              <span className="font-bold text-white/80">Truck Diesel Tank</span>
              <span className="font-extrabold text-amber-300">
                {currentLiters} / {TANK_CAPACITY_L} L ({Math.round(fuelPct)}%)
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-zinc-800 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-[width] duration-75"
                style={{ width: `${Math.min(100, fuelPct)}%` }}
              />
            </div>
            {isFull && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-emerald-400">
                <CheckCircle2 className="size-4" /> Tank Full! Auto-cutoff nozzle clicked.
              </p>
            )}
          </div>

          {/* Controls */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={isFull}
              onPointerDown={() => setPumping(true)}
              onPointerUp={() => setPumping(false)}
              onPointerLeave={() => setPumping(false)}
              className="flex flex-1 touch-none items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-black shadow-md transition-transform active:scale-95 disabled:opacity-45"
            >
              <Fuel className="size-4" /> {isFull ? 'Tank Full' : pumping ? 'Pumping Diesel...' : 'Hold to Pump (F)'}
            </button>
            <button
              type="button"
              disabled={isFull}
              onClick={() => setAutoFill(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-sm font-extrabold text-black hover:brightness-110 disabled:opacity-45"
            >
              Auto Full
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-bold text-white hover:bg-white/20"
            >
              <Truck className="size-4" /> Drive
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
