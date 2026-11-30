'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { audio } from '@/lib/truck/audio-engine'
import { DriveEngine, type HudRefs } from '@/lib/truck/drive-engine'
import {
  GEARS,
  NPCS,
  POV_MODES,
  type Gear,
  type GhostLore,
  type PageId,
  type Phase,
  type PovMode,
  type Season,
} from '@/lib/truck/data'
import { CabinFrame } from './cabin-frame'
import { Dashboard } from './dashboard'
import { TopBar } from './top-bar'
import { HudPanel } from './hud-panel'
import { NowPlaying } from './now-playing'
import { FuelBox } from './fuel-box'
import { FuelPumpModal } from './fuel-pump-modal'
import { NpcCard } from './npc-card'
import { IntroCard } from './intro-card'
import { JumpscareOverlay } from './jumpscare-overlay'
import { PageOverlay } from './pages/page-overlay'
import { TouchPedals } from './touch-pedals'
import { useSteerDrag } from './use-steer-drag'

export function DesiTruckApp() {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mirrorL = useRef<HTMLCanvasElement>(null)
  const mirrorR = useRef<HTMLCanvasElement>(null)
  const hud = useRef<HudRefs>({})
  const engineRef = useRef<DriveEngine | null>(null)

  const [phase, setPhase] = useState<Phase>('morning')
  const [phaseMode, setPhaseMode] = useState<Phase | 'auto'>('auto')
  const [season, setSeason] = useState<Season>('summer')
  const [seasonMode, setSeasonMode] = useState<Season | 'auto'>('auto')
  const [pov, setPov] = useState<PovMode>('cabin')
  const [gear, setGear] = useState<Gear>('1')
  const [timeSlider, setTimeSlider] = useState<number | null>(null)
  const [rainOverride, setRainOverride] = useState<number | null>(null)
  const [fogOverride, setFogOverride] = useState<number | null>(null)
  const [stormOn, setStormOn] = useState(false)
  const [scaresOn, setScaresOn] = useState(true)

  const [started, setStarted] = useState(false)
  const [npc, setNpc] = useState<number | null>(null)
  const [nearNpc, setNearNpc] = useState<number | null>(null)
  const [nearPump, setNearPump] = useState(false)
  const [pumpOpen, setPumpOpen] = useState(false)
  const [activeGhost, setActiveGhost] = useState<GhostLore | null>(null)
  const [page, setPage] = useState<PageId>('home')

  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return
    const engine = new DriveEngine(canvas, hud.current, {
      onPhase: setPhase,
      onSeason: setSeason,
      onNpcStop: setNpc,
      onNearNpc: setNearNpc,
      onNearPump: setNearPump,
      onJumpscare: setActiveGhost,
      onGear: setGear,
    })
    engine.setMirrors(mirrorL.current, mirrorR.current)
    engineRef.current = engine
    const ro = new ResizeObserver(() => engine.resize(root.clientWidth, root.clientHeight))
    ro.observe(root)
    engine.resize(root.clientWidth, root.clientHeight)
    engine.start()
    return () => {
      engine.stop()
      ro.disconnect()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (engineRef.current) engineRef.current.inputEnabled = page === 'home' && npc === null && !pumpOpen
  }, [page, npc, pumpOpen])

  const changePov = useCallback((m: PovMode) => {
    setPov(m)
    engineRef.current?.setPov(m)
  }, [])

  const cyclePov = useCallback(() => {
    setPov((prev) => {
      const next = POV_MODES[(POV_MODES.indexOf(prev) + 1) % POV_MODES.length]
      engineRef.current?.setPov(next)
      return next
    })
  }, [])

  const changeGear = useCallback((g: Gear) => {
    setGear(g)
    engineRef.current?.setGear(g)
  }, [])

  const shiftUp = useCallback(() => {
    setGear((prev) => {
      const idx = Math.min(GEARS.length - 1, GEARS.indexOf(prev) + 1)
      const next = GEARS[idx]
      engineRef.current?.setGear(next)
      return next
    })
  }, [])

  const shiftDown = useCallback(() => {
    setGear((prev) => {
      const idx = Math.max(0, GEARS.indexOf(prev) - 1)
      const next = GEARS[idx]
      engineRef.current?.setGear(next)
      return next
    })
  }, [])

  const startDriving = useCallback(() => {
    if (!engineRef.current || engineRef.current.started) return
    audio.ensure()
    engineRef.current.startDriving()
    setStarted(true)
    if (!audio.state.playing) audio.loadTrack(0)
  }, [])

  const honk = useCallback(() => {
    audio.ensure()
    engineRef.current?.honk()
  }, [])

  useEffect(() => {
    const map: Record<string, 'left' | 'right' | 'gas' | 'brake'> = {
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowUp: 'gas',
      KeyW: 'gas',
      ArrowDown: 'brake',
      KeyS: 'brake',
    }
    const isField = (t: EventTarget | null) =>
      t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPage('home')
        setNpc(null)
        setPumpOpen(false)
        return
      }
      if (isField(e.target)) return
      const engine = engineRef.current
      if (!engine) return
      if (e.code === 'KeyF' && nearPump && !pumpOpen && npc === null && page === 'home') {
        setPumpOpen(true)
        return
      }
      if (e.code === 'KeyE' && nearNpc !== null && npc === null && page === 'home') {
        setNpc(nearNpc)
        return
      }
      if (e.code === 'KeyC' && !e.repeat) {
        cyclePov()
        return
      }
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        shiftUp()
        return
      }
      if ((e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyQ') && !e.repeat) {
        shiftDown()
        return
      }
      if (e.code === 'KeyR' && !e.repeat) {
        changeGear('R')
        return
      }
      if (e.code === 'KeyH' || e.code === 'Space') {
        if (e.code === 'Space') e.preventDefault()
        if (!e.repeat) honk()
        return
      }
      if (e.code === 'Enter' && !engine.started && !(e.target instanceof HTMLButtonElement)) {
        startDriving()
        return
      }
      const k = map[e.code]
      if (k) {
        if (e.code.startsWith('Arrow')) e.preventDefault()
        engine.setKey(k, true)
      }
    }
    const up = (e: KeyboardEvent) => {
      const k = map[e.code]
      if (k) engineRef.current?.setKey(k, false)
    }
    const blur = () => {
      for (const k of ['left', 'right', 'gas', 'brake'] as const) engineRef.current?.setKey(k, false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [honk, startDriving, nearNpc, npc, page, cyclePov, shiftUp, shiftDown, changeGear])

  const changePhase = (p: Phase | 'auto') => {
    setTimeSlider(null)
    setPhaseMode(p)
    engineRef.current?.setPhase(p)
  }
  const changeTimeSlider = (v: number) => {
    setTimeSlider(v)
    engineRef.current?.setTimeExact(v)
  }
  const changeSeason = (s: Season | 'auto') => {
    setRainOverride(null)
    setFogOverride(null)
    setSeasonMode(s)
    engineRef.current?.setRainOverride(null)
    engineRef.current?.setFogOverride(null)
    engineRef.current?.setSeason(s)
  }
  const changeRain = (v: number) => {
    setRainOverride(v)
    engineRef.current?.setRainOverride(v)
  }
  const changeFog = (v: number) => {
    setFogOverride(v)
    engineRef.current?.setFogOverride(v)
  }
  const toggleStorm = () => {
    const next = !stormOn
    setStormOn(next)
    engineRef.current?.setStorm(next)
  }
  const toggleScares = () => {
    const next = !scaresOn
    setScaresOn(next)
    engineRef.current?.setNightScares(next)
  }
  const testScare = () => {
    audio.ensure()
    engineRef.current?.triggerJumpscare()
  }

  const goToNpc = (i: number) => {
    audio.ensure()
    setNpc(null)
    setPumpOpen(false)
    setPage('home')
    engineRef.current?.goToNpc(i)
    setStarted(true)
  }
  const goToPump = () => {
    audio.ensure()
    setNpc(null)
    setPumpOpen(false)
    setPage('home')
    engineRef.current?.goToFuelPump()
    setStarted(true)
  }
  const continueDriving = () => {
    setNpc(null)
    engineRef.current?.continueDriving()
  }

  const canvasDrag = useSteerDrag(engineRef, 260)
  const night = phase === 'night'

  return (
    <div
      ref={(el) => {
        rootRef.current = el
        hud.current.root = el
      }}
      className="relative h-dvh w-full select-none overflow-hidden bg-[#1a0b0f] text-white"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 touch-none"
        aria-label="First-person view of an Indian highway from a truck cabin"
        role="img"
        {...canvasDrag}
      />

      <div
        ref={(el) => {
          hud.current.cabin = el
        }}
        className={pov === 'cabin' ? 'pointer-events-none absolute inset-0' : 'hidden'}
      >
        <CabinFrame mirrorL={mirrorL} mirrorR={mirrorR} />
        <Dashboard hud={hud} engineRef={engineRef} onHonk={honk} onGoToPump={goToPump} night={night} />
      </div>
      {pov !== 'cabin' && started && page === 'home' && (
        <FuelBox hud={hud} night={night} onGoToPump={goToPump} compact />
      )}

      <TopBar page={page} onNavigate={setPage} />
      <NowPlaying />
      <HudPanel
        hud={hud}
        phase={phase}
        phaseMode={phaseMode}
        season={season}
        seasonMode={seasonMode}
        pov={pov}
        gear={gear}
        timeSlider={timeSlider}
        rainOverride={rainOverride}
        fogOverride={fogOverride}
        stormOn={stormOn}
        scaresOn={scaresOn}
        onPhase={changePhase}
        onSeason={changeSeason}
        onPov={changePov}
        onGear={changeGear}
        onTimeSlider={changeTimeSlider}
        onRainOverride={changeRain}
        onFogOverride={changeFog}
        onToggleStorm={toggleStorm}
        onToggleScares={toggleScares}
        onTestScare={testScare}
        onQuickStop={goToNpc}
        onGoToPump={goToPump}
        onHonk={honk}
      />

      {nearPump && !pumpOpen && npc === null && page === 'home' && (
        <button
          type="button"
          onClick={() => setPumpOpen(true)}
          className="glass absolute bottom-[37%] left-1/2 z-30 -translate-x-1/2 animate-bounce rounded-full border border-amber-400/80 bg-black/70 px-4 py-1.5 text-xs font-extrabold text-amber-300 shadow-lg hover:bg-amber-400 hover:text-black"
        >
          ⛽ At Diesel & Petrol Pump — Press F or Tap to Fill Diesel
        </button>
      )}

      {nearNpc !== null && npc === null && !pumpOpen && page === 'home' && (
        <button
          type="button"
          onClick={() => setNpc(nearNpc)}
          className="glass absolute bottom-[31%] left-1/2 z-30 -translate-x-1/2 animate-bounce rounded-full border border-marigold/70 px-4 py-1.5 text-xs font-extrabold text-marigold shadow-lg hover:bg-white/15"
        >
          Near {NPCS[nearNpc].stall} — Press E or Tap to Interact
        </button>
      )}

      {started && page === 'home' && npc === null && (
        <TouchPedals
          engineRef={engineRef}
          gear={gear}
          pov={pov}
          onShiftUp={shiftUp}
          onShiftDown={shiftDown}
          onCyclePov={cyclePov}
        />
      )}

      {pumpOpen && page === 'home' && <FuelPumpModal engineRef={engineRef} onClose={() => setPumpOpen(false)} />}
      {npc !== null && page === 'home' && <NpcCard index={npc} onContinue={continueDriving} />}
      {!started && page === 'home' && <IntroCard onStart={startDriving} />}

      <JumpscareOverlay ghost={activeGhost} />
      {page !== 'home' && <PageOverlay page={page} onClose={() => setPage('home')} />}
    </div>
  )
}
