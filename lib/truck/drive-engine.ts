import { audio } from './audio-engine'
import { CITIES, GHOSTS, NPCS, PHASES, ROUTE_KM, SEASONS, type Gear, type GhostLore, type Phase, type PovMode, type Season } from './data'

export const LAYOUT = { horizon: 0.42, hood: 0.625, dash: 0.7 }

const CAM_H = 2.2
const FAR = 560
const LANES_SAME = [-5.25, -1.75]
const LANES_ONCOMING = [1.75, 5.25]
const ZEBRA_SPACING = 180
const ZEBRA_OFFSET = 110
const BRIDGE_SPACING = 360
const BRIDGE_OFFSET = 215
const BRANCH_SPACING = 230
const BRANCH_OFFSET = 140
const RAIL_SPACING = 360
const RAIL_OFFSET = 160
const ROB_HALF = 76
const ROB_HEIGHT = 5.6
const TRAIN_LEN = 96
const RAIL_GATE_NAMES = [
  'PHATAK NO. 42-B • BARAUNI LINE',
  'PHATAK NO. 57-A • BEGUSARAI LINE',
  'PHATAK NO. 19-C • PATNA MAIN LINE',
  'PHATAK NO. 64-B • MOKAMA LINE',
]
const ROB_NAMES = [
  'BARAUNI RAIL OVERBRIDGE (ROB)',
  'BEGUSARAI RAIL OVERBRIDGE (ROB)',
  'PATNA EXPRESS RAIL FLYOVER (ROB)',
  'NH-19 RAILWAY OVERBRIDGE (ROB)',
]
const BRIDGE_NAMES = [
  'BEGUSARAI FLYOVER',
  'NH-19 EXPRESS OVERBRIDGE',
  'PATNA BYPASS OVERPASS',
  'GANGA LINK FLYOVER',
]
const BRANCH_PAVED_NAMES = [
  'BEGUSARAI LINK RD',
  'BARAUNI BYPASS',
  'MOKAMA SERVICE RD',
  'HAJIPUR BRANCH',
]
const BRANCH_DIRT_NAMES = [
  'VILLAGE KACCHA RD',
  'GANGA GHAT TRAIL',
  'DHABA OFF-ROAD TRACK',
  'FIELDS MUD TRAIL',
]
const PHASE_T: Record<Phase, number> = { morning: 0, afternoon: 0.25, sunset: 0.5, night: 0.75 }

type RGB = [number, number, number]
const mixc = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const smooth = (u: number) => u * u * (3 - 2 * u)
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const textM = (ctx: CanvasRenderingContext2D, str: string, x: number, y: number, sizeM: number, s: number) => {
  ctx.save()
  ctx.scale(1 / s, 1 / s)
  ctx.font = `bold ${(sizeM * s).toFixed(1)}px ui-sans-serif, system-ui, sans-serif`
  ctx.fillText(str, x * s, y * s)
  ctx.restore()
}

const SKY: { top: RGB; bot: RGB; light: number; hill: RGB }[] = [
  { top: [110, 185, 235], bot: [255, 212, 168], light: 0.92, hill: [96, 126, 146] },
  { top: [38, 128, 214], bot: [186, 224, 250], light: 1, hill: [98, 134, 152] },
  { top: [62, 40, 108], bot: [255, 130, 62], light: 0.7, hill: [96, 52, 82] },
  { top: [6, 11, 34], bot: [24, 38, 82], light: 0.34, hill: [18, 24, 54] },
]

const GRASS: Record<Season, RGB> = {
  summer: [176, 160, 82],
  monsoon: [62, 140, 58],
  winter: [132, 156, 120],
}
const LEAF: Record<Season, RGB> = {
  summer: [92, 132, 46],
  monsoon: [36, 118, 44],
  winter: [92, 120, 92],
}

const TRUCK_COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#6a4c93', '#ff6b35', '#1d3b8f']
const CAR_COLORS = ['#f1f1f1', '#c0c4cc', '#d62828', '#264653', '#ffb703', '#3a86ff']

type Kind = 'truck' | 'car' | 'auto' | 'otruck' | 'bus' | 'ocar'
type Vehicle = {
  x: number
  z: number
  v: number
  kind: Kind
  color: string
  color2: string
  seed: number
  baseX: number
  targetX: number
  yieldTimer: number
  blinkDir: -1 | 0 | 1
}
type Bird = {
  fx: number
  x: number
  y: number
  sx: number
  sy: number
  state: 'in' | 'perch' | 'out'
  t: number
  vx: number
  vy: number
  kind: number
  flip: number
}
type Light = { x: number; y: number; r: number; c: string; a?: number }
type Obj = { z: number; kind: number; x: number; a: number; b: number }
type SurfaceKind = 'highway' | 'branch-paved' | 'branch-dirt' | 'shoulder' | 'offroad'
type DustPuff = { x: number; y: number; vx: number; vy: number; r: number; life: number; maxLife: number; mud: boolean }
type RailCrossing = {
  k: number
  worldZ: number
  type: 'gate' | 'rob'
  name: string
  dir: 1 | -1
  state: 'open' | 'closing' | 'closed' | 'opening'
  gateClose: number
  trainActive: boolean
  trainX: number
  trainSpeed: number
  trainStyle: 'rajdhani' | 'icf'
  timer: number
  cycled: boolean
  hornPlayed: boolean
}
type Crosser = {
  k: number
  z: number
  x: number
  dir: 1 | -1
  speed: number
  seed: number
  cycle: number
  wait: number
  hurry: number
}

export type HudRefs = {
  speed?: HTMLElement | null
  rpm?: HTMLElement | null
  rpmText?: HTMLElement | null
  fuel?: HTMLElement | null
  fuelNeedle?: SVGGElement | null
  fuelLiters?: HTMLElement | null
  fuelPct?: HTMLElement | null
  fuelLitersCompact?: HTMLElement | null
  fuelPctCompact?: HTMLElement | null
  fuelRange?: HTMLElement | null
  fuelWarn?: HTMLElement | null
  needle?: SVGGElement | null
  distance?: HTMLElement | null
  clock?: HTMLElement | null
  gear?: HTMLElement | null
  mapDot?: SVGCircleElement | null
  mapPath?: SVGPathElement | null
  wheel?: HTMLElement | null
  root?: HTMLElement | null
  cabin?: HTMLElement | null
}

export type EngineCallbacks = {
  onPhase: (p: Phase) => void
  onSeason: (s: Season) => void
  onNpcStop: (i: number) => void
  onNearNpc?: (i: number | null) => void
  onNearPump?: (near: boolean) => void
  onJumpscare?: (ghost: GhostLore | null) => void
  onGear?: (g: Gear) => void
}

export class DriveEngine {
  private ctx: CanvasRenderingContext2D
  private w = 0
  private h = 0
  private dpr = 1
  private raf = 0
  private last = 0
  private mirrors: (HTMLCanvasElement | null)[] = [null, null]

  started = false
  inputEnabled = true
  speed = 0
  private camX = -1.75
  private steer = 0
  private drag: number | null = null
  private keys = { left: false, right: false, gas: false, brake: false }
  private traveled = 0
  private fuel = 100
  private rpm = 0.1
  private shake = 0

  private time = 0.02
  private timeTarget: number | null = null
  private season: Season = 'summer'
  private autoSeason = true
  private seasonClock = 0
  private rainAmt = 0
  private fogAmt = 0
  private manualRain: number | null = null
  private manualFog: number | null = null
  private stormMode = false
  private lightning = 0
  private lastPhase: Phase = 'morning'
  private lastNearNpc: number | null = null
  private lastNearPump = false
  private pumpZ = 340
  private nightScaresEnabled = true
  private scareTimer = 26
  private pov: PovMode = 'cabin'
  private gear: Gear = '1'
  private clapTimer = 0

  private vehicles: Vehicle[] = []
  private crossers: Crosser[] = []
  private dust: DustPuff[] = []
  private surface: SurfaceKind = 'highway'
  private surfaceLabel = ''
  private rails: RailCrossing[] = []
  private camElev = 0
  private camPitch = 0
  private bellTimer = 0
  private railBanner = ''
  private railBannerColor = '#ef4444'
  private railOpenBannerTimer = 0
  private hornAlert = 0
  private birds: Bird[] = []
  private birdTimer = 5
  private drops: { x: number; y: number; r: number }[] = []
  private streaks: { x: number; y: number; l: number }[] = []
  private wiperPhase = 0
  private wiper = 0.05
  private stars: { x: number; y: number; r: number }[] = []

  npcIndex = 0
  private npcZ = 520
  private npcState: 'idle' | 'approach' | 'stopped' | 'leaving' = 'idle'

  private frame = 0
  private mapLen = 0
  private hudCache: Record<string, string> = {}

  constructor(
    private canvas: HTMLCanvasElement,
    private hud: HudRefs,
    private cb: EngineCallbacks,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
    for (let i = 0; i < 90; i++) this.stars.push({ x: hash(i * 3.1), y: hash(i * 7.7) * 0.9, r: 0.5 + hash(i) * 1.3 })
    for (let i = 0; i < 160; i++) this.streaks.push({ x: hash(i * 1.7), y: hash(i * 9.3), l: 0.5 + hash(i * 4.1) })
  }

  setMirrors(left: HTMLCanvasElement | null, right: HTMLCanvasElement | null) {
    this.mirrors = [left, right]
  }

  resize(w: number, h: number) {
    this.w = w
    this.h = h
    this.dpr = Math.min(window.devicePixelRatio || 1, w > 1200 ? 1.5 : 2)
    this.canvas.width = Math.round(w * this.dpr)
    this.canvas.height = Math.round(h * this.dpr)
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    for (const m of this.mirrors) {
      if (!m) continue
      const r = m.getBoundingClientRect()
      m.width = Math.max(1, Math.round(r.width * 1.5))
      m.height = Math.max(1, Math.round(r.height * 1.5))
    }
  }

  start() {
    this.last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now
      this.update(dt)
      this.draw()
      this.drawMirrors()
      this.updateHud()
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.raf)
  }

  startDriving() {
    this.started = true
    audio.startEngine()
  }

  setKey(k: keyof DriveEngine['keys'], down: boolean) {
    if (down && k === 'gas' && !this.keys.gas) this.scareBirds()
    this.keys[k] = down
  }

  setDrag(v: number | null) {
    this.drag = v === null ? null : clamp(v, -1, 1)
  }

  getSteer() {
    return this.steer
  }

  honk() {
    audio.horn()
    this.scareBirds()
    this.hornAlert = 2.8
    this.clearPathForHorn()
    this.shake = 0.5
    const el = this.hud.cabin
    if (el) {
      el.classList.remove('horn-shake')
      void el.offsetWidth
      el.classList.add('horn-shake')
    }
  }

  setPhase(p: Phase | 'auto') {
    this.timeTarget = p === 'auto' ? null : PHASE_T[p]
  }

  setTimeExact(t01: number) {
    this.timeTarget = clamp(t01, 0, 0.999)
    this.time = this.timeTarget
  }

  setRainOverride(v: number | null) {
    this.manualRain = v === null ? null : clamp(v, 0, 1)
  }

  setFogOverride(v: number | null) {
    this.manualFog = v === null ? null : clamp(v, 0, 1)
  }

  setStorm(on: boolean) {
    this.stormMode = on
  }

  setNightScares(on: boolean) {
    this.nightScaresEnabled = on
  }

  setPov(m: PovMode) {
    this.pov = m
  }

  setGear(g: Gear) {
    if (this.gear === g) return
    this.gear = g
    this.cb.onGear?.(g)
    if (g !== 'R') audio.setReverseBeep(false)
  }

  triggerJumpscare() {
    const ghost = GHOSTS[Math.floor(Math.random() * GHOSTS.length)]
    audio.playGhostScare(ghost.id)
    this.shake = 1.6
    this.cb.onJumpscare?.(ghost)
    window.setTimeout(() => this.cb.onJumpscare?.(null), 4500)
  }

  setSeason(s: Season | 'auto') {
    if (s === 'auto') {
      this.autoSeason = true
      this.seasonClock = 0
    } else {
      this.autoSeason = false
      this.applySeason(s)
    }
  }

  private applySeason(s: Season) {
    if (s === this.season) return
    this.season = s
    this.cb.onSeason(s)
  }

  goToNpc(i: number) {
    this.npcIndex = i
    this.npcZ = this.traveled + 190
    if (this.isNearRail(this.npcZ, 18)) this.npcZ += 95
    this.npcState = 'idle'
    if (!this.started) this.startDriving()
    if (this.speed < 45) this.speed = 45
  }

  goToFuelPump() {
    this.pumpZ = this.traveled + 185
    if (Math.abs(this.pumpZ - this.npcZ) < 65) this.pumpZ += 85
    if (this.isNearRail(this.pumpZ, 18)) this.pumpZ += 95
    if (!this.started) this.startDriving()
    if (this.speed < 45) this.speed = 45
  }

  getFuel() {
    return this.fuel
  }

  refillFuel(amountPct: number) {
    this.fuel = clamp(this.fuel + amountPct, 0, 100)
    return this.fuel
  }

  continueDriving() {
    this.npcState = 'leaving'
    this.speed = Math.max(this.speed, 4)
  }

  private scareBirds() {
    let any = false
    for (const b of this.birds) {
      if (b.state !== 'out') {
        b.state = 'out'
        b.vx = (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 220)
        b.vy = -(260 + Math.random() * 160)
        b.flip = b.vx > 0 ? 1 : -1
        any = true
      }
    }
    if (any) audio.chirp()
  }

  private povCamH() {
    if (this.pov === 'hood') return 1.48
    if (this.pov === 'chase') return 3.95
    return CAM_H
  }

  private povHorizonRatio() {
    if (this.pov === 'hood') return 0.37
    if (this.pov === 'chase') return 0.34
    return LAYOUT.horizon
  }

  private hoodEdge(x: number) {
    const u = (x - this.w / 2) / (this.w / 2)
    if (this.pov === 'hood') {
      return this.h * 0.855 + u * u * this.h * 0.035
    }
    return this.h * LAYOUT.hood + u * u * this.h * 0.045
  }

  private skyAt() {
    const q = (this.time % 1) * 4
    const k = Math.floor(q)
    const u = q - k
    const e = smooth(clamp((u - 0.6) / 0.4, 0, 1))
    const a = SKY[k]
    const b = SKY[(k + 1) % 4]
    return {
      top: mixc(a.top, b.top, e),
      bot: mixc(a.bot, b.bot, e),
      hill: mixc(a.hill, b.hill, e),
      light: a.light + (b.light - a.light) * e,
      phase: PHASES[e < 0.5 ? k : (k + 1) % 4],
    }
  }

  private branchMeta(k: number) {
    const worldZ = k * BRANCH_SPACING + BRANCH_OFFSET
    const side: -1 | 1 = k % 2 === 0 ? -1 : 1
    const kind: 'paved' | 'dirt' = hash(k * 4.71 + 1.3) > 0.45 ? 'paved' : 'dirt'
    const width = kind === 'paved' ? 7.2 : 5.8
    const names = kind === 'paved' ? BRANCH_PAVED_NAMES : BRANCH_DIRT_NAMES
    const name = names[Math.abs(k) % names.length]
    return { k, worldZ, side, kind, width, name }
  }

  private branchCenterX(b: { side: -1 | 1; kind: 'paved' | 'dirt' }, dz: number): number {
    // Curves off from main highway shoulder (dz = 0) into a drivable sideways branch / off-road corridor
    if (dz <= 0) return b.side * 7.4
    if (dz < 28) {
      const u = smooth(dz / 28)
      return b.side * (7.4 + u * 8.6)
    }
    // Gentle outward sweep along the branch so truck can cruise off-road along it for ~100m
    return b.side * (16.0 + Math.min(dz - 28, 80) * 0.08)
  }

  private railMeta(k: number) {
    const worldZ = k * RAIL_SPACING + RAIL_OFFSET
    const type: 'gate' | 'rob' = k % 2 === 0 ? 'gate' : 'rob'
    const name =
      type === 'gate'
        ? RAIL_GATE_NAMES[Math.abs(k) % RAIL_GATE_NAMES.length]
        : ROB_NAMES[Math.abs(k) % ROB_NAMES.length]
    return { k, worldZ, type, name }
  }

  private isNearRail(worldZ: number, extraMargin = 0): boolean {
    const k = Math.round((worldZ - RAIL_OFFSET) / RAIL_SPACING)
    if (k < 0) return false
    const r = this.railMeta(k)
    const span = (r.type === 'rob' ? ROB_HALF + 14 : 34) + extraMargin
    return Math.abs(worldZ - r.worldZ) < span
  }

  private robElevationAt(worldZ: number): number {
    const k = Math.round((worldZ - RAIL_OFFSET) / RAIL_SPACING)
    if (k < 0 || k % 2 === 0) return 0 // Only odd k are ROBs
    const center = k * RAIL_SPACING + RAIL_OFFSET
    const dz = Math.abs(worldZ - center)
    if (dz >= ROB_HALF) return 0
    if (dz <= 24) return ROB_HEIGHT
    const u = (ROB_HALF - dz) / (ROB_HALF - 24)
    return smooth(clamp(u, 0, 1)) * ROB_HEIGHT
  }

  private robSlopeAt(worldZ: number): number {
    return (this.robElevationAt(worldZ + 1.5) - this.robElevationAt(worldZ - 1.5)) / 3
  }

  private isOnOrNearRob(worldZ: number, margin = 16): boolean {
    const k = Math.round((worldZ - RAIL_OFFSET) / RAIL_SPACING)
    if (k < 0 || k % 2 === 0) return false
    const center = k * RAIL_SPACING + RAIL_OFFSET
    return Math.abs(worldZ - center) < ROB_HALF + margin
  }

  private isNearBridge(worldZ: number, margin = 24): boolean {
    const k = Math.round((worldZ - BRIDGE_OFFSET) / BRIDGE_SPACING)
    if (k < 0) return false
    return Math.abs(worldZ - (k * BRIDGE_SPACING + BRIDGE_OFFSET)) < margin
  }

  private isNearBranchMouth(worldZ: number, side: number, margin = 26): boolean {
    const k = Math.round((worldZ - BRANCH_OFFSET) / BRANCH_SPACING)
    if (k < 0) return false
    const b = this.branchMeta(k)
    if (b.side !== side) return false
    const dz = worldZ - b.worldZ
    return dz > -margin && dz < 108
  }

  private surfaceAt(worldZ: number, x: number): { kind: SurfaceKind; label: string } {
    const ax = Math.abs(x)
    if (ax <= 7.25) return { kind: 'highway', label: '' }

    // Check if truck is on one of the sideways highway branches or kaccha trails
    const k = Math.round((worldZ - BRANCH_OFFSET) / BRANCH_SPACING)
    for (const ck of [k - 1, k, k + 1]) {
      if (ck < 0) continue
      const b = this.branchMeta(ck)
      if (Math.sign(x) !== b.side) continue
      const dz = worldZ - b.worldZ
      if (dz >= -10 && dz <= 112) {
        const cxBranch = this.branchCenterX(b, dz)
        const halfW = b.width * 0.55 + (dz < 16 ? 2.4 : 0.8)
        if (Math.abs(x - cxBranch) <= halfW) {
          return {
            kind: b.kind === 'paved' ? 'branch-paved' : 'branch-dirt',
            label: b.kind === 'paved' ? `SIDE HIGHWAY • ${b.name}` : `KACCHA BRANCH • ${b.name}`,
          }
        }
      }
    }

    if (ax <= 9.2) return { kind: 'shoulder', label: 'GRAVEL SHOULDER' }
    return { kind: 'offroad', label: this.rainAmt > 0.3 ? 'OFF-ROAD • MUD & FIELDS' : 'OFF-ROAD • DIRT & FIELDS' }
  }

  private update(dt: number) {
    this.frame++
    if (this.timeTarget === null) {
      this.time = (this.time + dt / 220) % 1
    } else {
      const delta = (this.timeTarget - this.time + 1) % 1
      if (delta > 0.0015 && delta < 0.999) this.time = (this.time + Math.min(delta, dt * 0.14)) % 1
    }

    if (this.autoSeason) {
      this.seasonClock += dt
      if (this.seasonClock > 70) {
        this.seasonClock = 0
        this.applySeason(SEASONS[(SEASONS.indexOf(this.season) + 1) % SEASONS.length])
      }
    }
    const rainT = this.manualRain !== null ? this.manualRain : this.season === 'monsoon' ? 1 : 0
    const fogT = this.manualFog !== null ? this.manualFog : this.season === 'winter' ? 1 : 0
    this.rainAmt += (rainT - this.rainAmt) * Math.min(1, dt * 1.4)
    this.fogAmt += (fogT - this.fogAmt) * Math.min(1, dt * 1.4)
    if ((this.stormMode || this.rainAmt > 0.72) && Math.random() < dt * 0.16) this.lightning = 1
    this.lightning = Math.max(0, this.lightning - dt * 3.5)
    audio.setRain(this.rainAmt)

    const keysOn = this.inputEnabled
    const steerInput =
      this.drag !== null ? this.drag : keysOn ? (this.keys.left ? -1 : 0) + (this.keys.right ? 1 : 0) : 0
    this.steer += (steerInput - this.steer) * Math.min(1, dt * (this.drag !== null ? 18 : 5))

    const gas = keysOn && this.keys.gas
    const brake = keysOn && this.keys.brake
    const cruise = 60
    const prevSpeed = this.speed

    void cruise
    const gearMax: Record<Gear, number> = { R: -36, N: 0, '1': 40, '2': 80, '3': 120, '4': 160, '5': 200 }
    if (!this.started) {
      this.speed = 0
    } else if (this.gear === 'R') {
      if (brake) {
        // Holding Back/S/Down in R reverses smoothly
        this.speed = Math.max(gearMax.R, this.speed - 24 * dt)
      } else if (gas) {
        // Pressing Gas/W/Up from R brakes to 0 then shifts into 1st gear forward
        if (this.speed < -1) this.speed = Math.min(0, this.speed + 46 * dt)
        else {
          this.setGear('1')
          this.speed = Math.min(gearMax['1'], this.speed + 24 * dt)
        }
      } else {
        this.speed = Math.min(0, this.speed + 10 * dt)
      }
    } else if (this.gear === 'N') {
      if (brake) {
        if (this.speed > 0.8) this.speed = Math.max(0, this.speed - 45 * dt)
        else {
          this.setGear('R')
          this.speed = Math.max(gearMax.R, this.speed - 20 * dt)
        }
      } else if (gas) {
        this.setGear('1')
        this.speed = Math.min(gearMax['1'], this.speed + 24 * dt)
      } else {
        this.speed *= Math.max(0, 1 - 0.5 * dt)
      }
    } else {
      const top = gearMax[this.gear]
      if (gas) {
        this.speed = Math.min(top, this.speed + 34 * dt)
      } else if (brake) {
        if (this.speed > 0.8) {
          this.speed = Math.max(0, this.speed - 60 * dt)
        } else {
          // Seamless Back-to-Reverse when stopped!
          this.setGear('R')
          this.speed = Math.max(gearMax.R, this.speed - 24 * dt)
        }
      } else {
        this.speed = Math.max(0, this.speed - 7 * dt)
      }
    }
    audio.setReverseBeep(this.started && this.gear === 'R' && this.speed < -0.5)

    if (this.speed > 92 && this.speed > prevSpeed) this.scareBirds()

    // Evaluate road / branch / off-road surface under truck tires
    const surf = this.surfaceAt(this.traveled, this.camX)
    this.surface = surf.kind
    this.surfaceLabel = surf.label

    // Apply realistic terrain rolling resistance & off-road suspension feedback
    const movingSpd = Math.abs(this.speed)
    if (this.started && movingSpd > 2) {
      if (this.surface === 'offroad') {
        const drag = (12 + (this.rainAmt > 0.3 ? 6 : 0)) * dt
        if (this.speed > 105) this.speed = Math.max(105, this.speed - drag * 2.2)
        else if (!gas && this.speed > 0) this.speed = Math.max(0, this.speed - drag)
        this.shake = Math.max(this.shake, clamp(movingSpd / 70, 0.16, 0.44))
      } else if (this.surface === 'branch-dirt') {
        if (this.speed > 135) this.speed = Math.max(135, this.speed - 16 * dt)
        this.shake = Math.max(this.shake, clamp(movingSpd / 90, 0.1, 0.28))
      } else if (this.surface === 'shoulder') {
        this.shake = Math.max(this.shake, clamp(movingSpd / 110, 0.08, 0.18))
      }
    }

    const ms = this.speed / 3.6
    const lateral = this.npcState === 'approach' || this.npcState === 'stopped' ? 0 : 1
    const steerDir = this.speed < 0 ? -1 : 1
    const gripFactor = this.surface === 'offroad' ? 0.88 : this.surface === 'branch-dirt' ? 0.94 : 1.0
    this.camX += this.steer * steerDir * dt * 8.6 * gripFactor * clamp(movingSpd / 38, 0.12, 1) * lateral
    // Full off-roading unlocked up to ±21.5m on open ground, safely inside ±8.35m flyover parapets on ROBs
    const prevTraveled = this.traveled
    const onRobZone = this.isOnOrNearRob(this.traveled, 18)
    const maxLat = onRobZone ? 5.85 : 21.5
    this.camX = clamp(this.camX, -maxLat, maxLat)
    if (Math.abs(this.camX) > maxLat - 0.4 && movingSpd > 5) this.shake = Math.max(this.shake, 0.2)
    this.traveled += ms * dt

    // Lock vertical camera elevation directly to the flyover deck so the truck never sinks into or floats above the deck
    this.camElev = this.robElevationAt(this.traveled)
    const targetPitch = this.robSlopeAt(this.traveled)
    this.camPitch += (targetPitch - this.camPitch) * Math.min(1, dt * 10)

    this.updateRailways(dt, prevTraveled)

    // Spawn dust clouds / mud splashes when driving off-road or on kaccha dirt branches
    const isDusty =
      this.started &&
      movingSpd > 6 &&
      (this.surface === 'offroad' || this.surface === 'branch-dirt' || this.surface === 'shoulder')
    if (isDusty && this.dust.length < 48 && Math.random() < dt * clamp(movingSpd * 0.45, 8, 28)) {
      const intensity = this.surface === 'offroad' ? 1 : this.surface === 'branch-dirt' ? 0.78 : 0.45
      for (const side of [-1, 1]) {
        const baseX = this.pov === 'chase' ? this.w * 0.5 + side * Math.min(110, this.w * 0.095) + this.steer * this.w * 0.06 : this.w * (side < 0 ? 0.18 : 0.82)
        const baseY = this.pov === 'chase' ? this.h * 0.91 : this.h * 0.72
        this.dust.push({
          x: baseX + (Math.random() - 0.5) * 26,
          y: baseY + (Math.random() - 0.5) * 10,
          vx: side * (25 + Math.random() * 55) - this.steer * 45,
          vy: -(24 + Math.random() * 48) * intensity,
          r: (10 + Math.random() * 18) * intensity,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.38,
          mud: this.rainAmt > 0.3,
        })
      }
    }
    for (const p of this.dust) {
      p.life += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.r += 24 * dt
    }
    this.dust = this.dust.filter((p) => p.life < p.maxLife)
    const burnRate = (Math.abs(ms) * dt) / 1000 * (3.2 + this.rpm * 2.4)
    this.fuel = Math.max(2, this.fuel - burnRate)

    const gearSpan = 40
    const absSpd = Math.abs(this.speed)
    const target =
      absSpd < 0.5 ? 0.1 : 0.22 + 0.68 * ((absSpd % gearSpan) / gearSpan) + (gas ? 0.06 : 0)
    this.rpm += (Math.min(1, target) - this.rpm) * Math.min(1, dt * 6)
    audio.setEngine(this.started ? this.rpm : 0)
    this.shake = Math.max(0, this.shake - dt * 1.4)

    const distToNpc = this.npcZ - this.traveled
    const currentNpc = NPCS[this.npcIndex]
    if (this.started && currentNpc?.clapping && distToNpc > -10 && distToNpc < 95) {
      const proximity = clamp(1 - Math.abs(distToNpc) / 95, 0.1, 1)
      this.clapTimer -= dt
      if (this.clapTimer <= 0) {
        audio.playClap(proximity)
        this.clapTimer = 0.65 - proximity * 0.48
      }
    }
    const near = this.started && distToNpc > -18 && distToNpc < 40 ? this.npcIndex : null
    if (near !== this.lastNearNpc) {
      this.lastNearNpc = near
      this.cb.onNearNpc?.(near)
    }
    if (distToNpc < -45) {
      this.npcIndex = (this.npcIndex + 1) % NPCS.length
      this.npcZ = this.traveled + 700 + Math.random() * 400
      this.npcState = 'idle'
    }

    const distToPump = this.pumpZ - this.traveled
    const nearPump = this.started && distToPump > -22 && distToPump < 36
    if (nearPump !== this.lastNearPump) {
      this.lastNearPump = nearPump
      this.cb.onNearPump?.(nearPump)
    }
    if (distToPump < -55) {
      this.pumpZ = this.traveled + 560 + Math.random() * 240
      if (Math.abs(this.pumpZ - this.npcZ) < 65) this.pumpZ += 95
    }

    if (this.started && this.lastPhase === 'night' && this.nightScaresEnabled) {
      this.scareTimer -= dt
      if (this.scareTimer <= 0) {
        this.triggerJumpscare()
        this.scareTimer = 28 + Math.random() * 32
      }
    }

    this.hornAlert = Math.max(0, this.hornAlert - dt)
    this.updateVehicles(dt)
    this.updateCrossers(dt)
    this.updateBirds(dt)
    this.updateRain(dt)

    const sky = this.skyAt()
    if (sky.phase !== this.lastPhase) {
      this.lastPhase = sky.phase
      this.cb.onPhase(sky.phase)
    }
  }

  private updateRailways(dt: number, prevTraveled: number) {
    const tr = this.traveled
    const minK = Math.max(0, Math.floor((tr - 140 - RAIL_OFFSET) / RAIL_SPACING))
    const maxK = Math.ceil((tr + FAR + 120 - RAIL_OFFSET) / RAIL_SPACING)

    // Remove crossings far outside view
    this.rails = this.rails.filter((r) => r.k >= minK && r.k <= maxK)

    for (let k = minK; k <= maxK; k++) {
      if (this.rails.some((r) => r.k === k)) continue
      const meta = this.railMeta(k)
      const dir: 1 | -1 = k % 4 < 2 ? 1 : -1
      const trainStyle: 'rajdhani' | 'icf' = hash(k * 9.3 + 2.1) > 0.48 ? 'rajdhani' : 'icf'
      this.rails.push({
        k,
        worldZ: meta.worldZ,
        type: meta.type,
        name: meta.name,
        dir,
        state: 'open',
        gateClose: 0,
        trainActive: false,
        trainX: -dir * 95,
        trainSpeed: 23 + hash(k * 5.7) * 7,
        trainStyle,
        timer: meta.type === 'rob' ? 1.5 : 4,
        cycled: false,
        hornPlayed: false,
      })
    }

    let maxRumble = 0
    let ringBellNear = false
    let activeBanner = ''
    let activeBannerColor = '#ef4444'

    if (this.railOpenBannerTimer > 0) {
      this.railOpenBannerTimer = Math.max(0, this.railOpenBannerTimer - dt)
      activeBanner = '✅ RAILWAY GATE OPEN — SAFE TO CROSS'
      activeBannerColor = '#22c55e'
    }

    for (const c of this.rails) {
      const dist = c.worldZ - tr

      if (c.type === 'rob') {
        // Road Over Bridge: train passes underneath smoothly while truck crosses overhead with NO WAIT
        if (!c.trainActive) {
          c.timer -= dt
          if ((this.started && dist > -30 && dist < 195 && !c.cycled) || c.timer <= 0) {
            c.trainActive = true
            c.trainX = -c.dir * 82
            c.cycled = true
            c.hornPlayed = false
            if (Math.abs(dist) < 170) audio.playTrainHorn(0.18)
          }
        } else {
          c.trainX += c.dir * c.trainSpeed * dt
          if (Math.abs(dist) < 150) {
            const trackProx = clamp(1 - Math.abs(dist) / 150, 0, 1)
            const xProx = clamp(1 - Math.abs(c.trainX - c.dir * (TRAIN_LEN * 0.45)) / 95, 0.15, 1)
            maxRumble = Math.max(maxRumble, trackProx * xProx * 0.55)
          }
          if (c.dir === 1 ? c.trainX - TRAIN_LEN > 88 : c.trainX + TRAIN_LEN < -88) {
            c.trainActive = false
            c.timer = 9 + hash(c.k * 3.1) * 6
          }
        }

        if (this.started && Math.abs(dist) < ROB_HALF) {
          activeBanner = c.trainActive
            ? `🌉 ${c.name} • PASSING OVER TRAIN (NO WAIT)`
            : `🌉 ${c.name} • FLYOVER OVER RAILWAY`
          activeBannerColor = '#38bdf8'
        }
        continue
      }

      // Level Crossing (Railway Gate / Phatak) state machine
      if (c.state === 'open') {
        c.gateClose = Math.max(0, c.gateClose - dt * 0.7)
        // Trigger train & gate closure as truck approaches within 190m so user gets the full experience
        if (this.started && !c.cycled && dist > 18 && dist < 195) {
          c.state = 'closing'
          c.timer = 2.4
          c.hornPlayed = false
          audio.playTrainHorn(0.24)
        }
      } else if (c.state === 'closing') {
        c.gateClose = Math.min(1, c.gateClose + dt / 2.2)
        c.timer -= dt
        if (Math.abs(dist) < 165) ringBellNear = true
        if (c.timer <= 0 && c.gateClose >= 0.98) {
          c.state = 'closed'
          c.gateClose = 1
          c.trainActive = true
          c.trainX = -c.dir * 86
          c.hornPlayed = false
        }
      } else if (c.state === 'closed') {
        c.gateClose = 1
        if (Math.abs(dist) < 165) ringBellNear = true
        if (c.trainActive) {
          c.trainX += c.dir * c.trainSpeed * dt
          if (!c.hornPlayed && Math.abs(c.trainX) < 30 && Math.abs(dist) < 120) {
            c.hornPlayed = true
            audio.playTrainHorn(0.28)
          }
          if (Math.abs(dist) < 140) {
            const distProx = clamp(1 - Math.abs(dist) / 140, 0, 1)
            const centerX = c.trainX - c.dir * (TRAIN_LEN * 0.45)
            const xProx = clamp(1 - Math.abs(centerX) / 85, 0.2, 1)
            maxRumble = Math.max(maxRumble, distProx * xProx)
          }
          // Check when the entire train (locomotive + all 7 coaches) clears the road
          const cleared = c.dir === 1 ? c.trainX - TRAIN_LEN > 24 : c.trainX + TRAIN_LEN < -24
          if (cleared) {
            c.trainActive = false
            c.state = 'opening'
            c.timer = 1.8
          }
        } else {
          c.state = 'opening'
        }
      } else if (c.state === 'opening') {
        c.gateClose = Math.max(0, c.gateClose - dt / 1.9)
        if (c.gateClose <= 0.02) {
          c.gateClose = 0
          c.state = 'open'
          c.cycled = true
          if (Math.abs(dist) < 95) {
            this.railOpenBannerTimer = 3.2
          }
        }
      }

      // Hard physical stop barrier when the railway gate is closing or closed (truck MUST wait!)
      if (c.gateClose > 0.22) {
        const stopFront = c.worldZ - 9.5
        const stopBack = c.worldZ + 9.5
        if (prevTraveled <= stopFront + 1.5 && this.traveled > stopFront) {
          const impact = Math.abs(this.speed)
          this.traveled = stopFront
          this.speed = 0
          if (impact > 18) {
            audio.thud()
            this.shake = Math.max(this.shake, 0.55)
          }
        } else if (prevTraveled >= stopBack - 1.5 && this.traveled < stopBack) {
          const impact = Math.abs(this.speed)
          this.traveled = stopBack
          this.speed = 0
          if (impact > 18) {
            audio.thud()
            this.shake = Math.max(this.shake, 0.55)
          }
        }

        // Clear status banner when approaching or waiting at closed railway gate
        if (dist > -14 && dist < 135) {
          if (c.state === 'closing') {
            activeBanner = `🔔 ${c.name} CLOSING — STOP & WAIT`
            activeBannerColor = '#f59e0b'
          } else if (c.state === 'opening') {
            activeBanner = `🚧 TRAIN PASSED — GATES OPENING...`
            activeBannerColor = '#facc15'
          } else {
            activeBanner = `🚂 RAILWAY GATE CLOSED — WAIT FOR TRAIN TO CROSS`
            activeBannerColor = '#ef4444'
          }
        }
      } else if (c.state === 'open' && !c.cycled && dist > 15 && dist < 120) {
        activeBanner = `⚠️ RAILWAY GATE AHEAD — ${c.name}`
        activeBannerColor = '#fbbf24'
      }
    }

    if (ringBellNear && this.started) {
      this.bellTimer -= dt
      if (this.bellTimer <= 0) {
        audio.playCrossingBell(0.2)
        this.bellTimer = 0.52
      }
    } else {
      this.bellTimer = 0
    }

    audio.setTrainRumble(this.started ? maxRumble : 0)
    this.railBanner = activeBanner
    this.railBannerColor = activeBannerColor
  }

  private clearPathForHorn() {
    const tr = this.traveled
    for (const v of this.vehicles) {
      const relZ = v.z - tr
      const maxRange = v.v < 0 ? 220 : 185
      if (relZ < 2 || relZ > maxRange) continue

      // Check if vehicle is blocking or close to the truck's current horizontal path
      if (Math.abs(v.x - this.camX) > 3.5 && Math.abs(v.targetX - this.camX) > 3.1) continue

      const isSame = v.v > 0
      const laneFree = (candX: number) =>
        !this.vehicles.some((o) => o !== v && Math.abs(o.z - v.z) < 26 && Math.abs(o.targetX - candX) < 2.2)

      let chosenX = v.targetX
      if (isSame) {
        // Same-direction highway lanes: [-5.25, -1.75], shoulder edge up to -6.7
        if (this.camX > -3.5) {
          // Player is in inner/right lane -> yield left toward outer lane / shoulder
          chosenX = laneFree(-5.55) ? -5.55 : -6.55
          if (Math.abs(chosenX - this.camX) < 3.1) chosenX = -6.55
        } else {
          // Player is in outer/left lane -> yield right into inner lane if clear, else squeeze left shoulder
          if (laneFree(-1.45) && Math.abs(-1.45 - this.camX) >= 2.8) {
            chosenX = -1.45
          } else {
            chosenX = -6.75
          }
        }
        chosenX = clamp(chosenX, -6.8, -1.25)
      } else {
        // Oncoming highway lanes: [1.75, 5.25], right shoulder up to 6.7
        if (this.camX < 3.5) {
          chosenX = laneFree(5.6) ? 5.6 : 6.6
          if (Math.abs(chosenX - this.camX) < 3.1) chosenX = 6.6
        } else {
          if (laneFree(1.45) && Math.abs(1.45 - this.camX) >= 2.8) {
            chosenX = 1.45
          } else {
            chosenX = 6.75
          }
        }
        chosenX = clamp(chosenX, 1.25, 6.8)
      }

      if (this.isOnOrNearRob(v.z, 26)) {
        chosenX = v.v > 0 ? clamp(chosenX, -5.55, -1.45) : clamp(chosenX, 1.45, 5.55)
      }
      if (Math.abs(chosenX - v.x) > 0.25) {
        v.blinkDir = chosenX < v.x ? -1 : 1
      }
      v.targetX = chosenX
      v.yieldTimer = 4.5 + hash(v.seed * 3.1) * 2.0
    }
  }

  private updateVehicles(dt: number) {
    const tr = this.traveled
    if (this.hornAlert > 0) this.clearPathForHorn()

    for (const v of this.vehicles) {
      const nextZ = v.z + v.v * dt
      let blockedByGate = false
      for (const rc of this.rails) {
        if (rc.type !== 'gate' || rc.gateClose < 0.2) continue
        if (v.v > 0 && v.z <= rc.worldZ - 9 && nextZ >= rc.worldZ - 11.5) {
          v.z = Math.min(v.z, rc.worldZ - 11.5)
          blockedByGate = true
          break
        }
        if (v.v < 0 && v.z >= rc.worldZ + 9 && nextZ <= rc.worldZ + 11.5) {
          v.z = Math.max(v.z, rc.worldZ + 11.5)
          blockedByGate = true
          break
        }
      }
      if (!blockedByGate) v.z = nextZ

      // Handle timed yield & smooth return to nearest standard lane once clear
      if (v.yieldTimer > 0) {
        v.yieldTimer -= dt
        if (v.yieldTimer <= 0) {
          const snapLane =
            v.v > 0 ? (v.x < -3.5 ? -5.25 : -1.75) : v.x > 3.5 ? 5.25 : 1.75
          if (v.z < tr - 6 || Math.abs(snapLane - this.camX) > 3.4) {
            v.targetX = snapLane
          }
        }
      }

      // Enforce flyover parapet clearance for AI vehicles on or approaching an ROB
      if (this.isOnOrNearRob(v.z, 22)) {
        v.targetX = v.v > 0 ? clamp(v.targetX, -5.55, -1.45) : clamp(v.targetX, 1.45, 5.55)
      }

      // Smooth lateral lane-change steering
      const dx = v.targetX - v.x
      if (Math.abs(dx) > 0.04) {
        const isHeavy = v.kind === 'truck' || v.kind === 'otruck' || v.kind === 'bus'
        const latSpeed = isHeavy ? 3.5 : 4.8
        const step = Math.sign(dx) * Math.min(Math.abs(dx), latSpeed * dt)
        v.x += step
        v.blinkDir = dx < 0 ? -1 : 1
      } else {
        v.x = v.targetX
        if (v.yieldTimer <= 1.2) v.blinkDir = 0
      }
    }
    for (const v of this.vehicles) {
      const rel = v.z - tr
      if (rel > 0 && rel < 6 && Math.abs(v.x - this.camX) < 2.3) {
        audio.thud()
        this.shake = 0.9
        if (v.v > 0) {
          this.speed = Math.min(this.speed, v.v * 3.6 * 0.7)
          v.z = tr + 9
        } else {
          this.speed = Math.min(this.speed, 12)
          v.z = tr - 30
        }
      }
    }
    this.vehicles = this.vehicles.filter((v) => {
      const rel = v.z - tr
      return rel > -140 && rel < FAR + 200
    })
    const same = this.vehicles.filter((v) => v.v > 0).length
    const onc = this.vehicles.length - same
    if (same < 4 && Math.random() < dt * 0.9) {
      const x = LANES_SAME[Math.random() < 0.55 ? 0 : 1]
      const z = tr + 260 + Math.random() * 220
      const blocked =
        this.vehicles.some((v) => v.x === x && Math.abs(v.z - z) < 40) ||
        (this.npcState === 'approach' && x < -3)
      if (!blocked) {
        const r = Math.random()
        const kind: Kind = r < 0.5 ? 'truck' : r < 0.82 ? 'car' : 'auto'
        const sp = kind === 'auto' ? 26 : kind === 'truck' ? 32 + Math.random() * 12 : 38 + Math.random() * 12
        this.vehicles.push({
          x,
          z,
          v: sp / 3.6,
          kind,
          color: kind === 'car' ? CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0] : TRUCK_COLORS[(Math.random() * TRUCK_COLORS.length) | 0],
          color2: TRUCK_COLORS[(Math.random() * TRUCK_COLORS.length) | 0],
          seed: Math.random() * 1000,
          baseX: x,
          targetX: x,
          yieldTimer: 0,
          blinkDir: 0,
        })
      }
    }
    if (onc < 4 && Math.random() < dt * 0.8) {
      const x = LANES_ONCOMING[Math.random() < 0.5 ? 0 : 1]
      const z = tr + FAR + Math.random() * 80
      if (!this.vehicles.some((v) => v.x === x && Math.abs(v.z - z) < 60)) {
        const r = Math.random()
        const kind: Kind = r < 0.45 ? 'otruck' : r < 0.7 ? 'bus' : 'ocar'
        this.vehicles.push({
          x,
          z,
          v: -(45 + Math.random() * 25) / 3.6,
          kind,
          color: kind === 'ocar' ? CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0] : TRUCK_COLORS[(Math.random() * TRUCK_COLORS.length) | 0],
          color2: TRUCK_COLORS[(Math.random() * TRUCK_COLORS.length) | 0],
          seed: Math.random() * 1000,
          baseX: x,
          targetX: x,
          yieldTimer: 0,
          blinkDir: 0,
        })
      }
    }
  }

  private updateCrossers(dt: number) {
    const tr = this.traveled
    const minK = Math.floor((tr - 40 - ZEBRA_OFFSET) / ZEBRA_SPACING)
    const maxK = Math.ceil((tr + FAR + 40 - ZEBRA_OFFSET) / ZEBRA_SPACING)

    // Remove pedestrians belonging to crossings far behind or far ahead
    this.crossers = this.crossers.filter((c) => c.k >= minK && c.k <= maxK)

    // Ensure every active upcoming zebra crossing has 2-3 crossing pedestrians
    for (let k = minK; k <= maxK; k++) {
      if (k < 0) continue
      if (this.crossers.some((c) => c.k === k)) continue
      const worldZ = k * ZEBRA_SPACING + ZEBRA_OFFSET
      const count = hash(k * 7.31 + 1.9) > 0.45 ? 3 : 2
      for (let p = 0; p < count; p++) {
        const seed = hash(k * 23.7 + p * 11.3 + 4.1)
        const dir: 1 | -1 = (p + k) % 2 === 0 ? 1 : -1
        // Place some mid-crossing and some starting from the roadside curb
        const startX = p === 0 ? (seed - 0.5) * 9.5 : dir === 1 ? -8.8 + seed * 3.5 : 8.8 - seed * 3.5
        this.crossers.push({
          k,
          z: worldZ + 0.7 + p * 1.15,
          x: startX,
          dir,
          speed: 1.35 + seed * 0.65,
          seed,
          cycle: seed * 14,
          wait: p === 0 ? 0 : seed * 1.6,
          hurry: 0,
        })
      }
    }

    for (const c of this.crossers) {
      const relZ = c.z - tr
      const onRoad = Math.abs(c.x) < 7.1

      // Hurry/jog across if truck is approaching fast or player honks
      const truckThreat =
        onRoad &&
        this.started &&
        ((this.hornAlert > 0 && relZ > -6 && relZ < 115) ||
          (relZ > 0 && relZ < 58 && Math.abs(this.speed) > 18 && Math.abs(c.x - this.camX) < 3.8))
      if (truckThreat) {
        c.hurry = 1.4
        c.wait = 0
      } else {
        c.hurry = Math.max(0, c.hurry - dt * 0.9)
      }

      if (c.wait > 0) {
        c.wait -= dt
        c.cycle += dt * 1.2
        continue
      }

      const mult = c.hurry > 0 ? 2.15 : 1
      const stepSpd = c.speed * mult
      c.x += c.dir * stepSpd * dt
      c.cycle += dt * stepSpd * (c.hurry > 0 ? 5.6 : 4.6)

      // Pause briefly at roadside edge before turning around to cross back
      if (c.x > 9.3) {
        c.x = 9.3
        c.dir = -1
        c.wait = 1.0 + hash(c.seed * 19 + this.frame * 0.01) * 2.2
      } else if (c.x < -9.3) {
        c.x = -9.3
        c.dir = 1
        c.wait = 1.0 + hash(c.seed * 29 + this.frame * 0.01) * 2.2
      }

      // Near-miss dodge if truck gets right onto the crossing while pedestrian is in lane
      if (this.started && Math.abs(relZ) < 2.2 && Math.abs(c.x - this.camX) < 1.25 && Math.abs(this.speed) > 10) {
        const dodgeDir = c.x >= this.camX ? 1 : -1
        c.x = clamp(c.x + dodgeDir * 2.2, -9.2, 9.2)
        c.dir = dodgeDir
        c.hurry = 2.0
        audio.thud()
        this.shake = Math.max(this.shake, 0.7)
        this.speed *= 0.75
      }
    }
  }

  private updateBirds(dt: number) {
    const W = this.w
    const H = this.h
    this.birdTimer -= dt
    if (this.started && this.birdTimer <= 0) {
      this.birdTimer = 9 + Math.random() * 10
      if (this.birds.filter((b) => b.state !== 'out').length < 3 && this.speed < 90) {
        const fromLeft = Math.random() < 0.5
        const fx = 0.18 + Math.random() * 0.64
        this.birds.push({
          fx,
          x: fromLeft ? -40 : W + 40,
          y: H * (0.15 + Math.random() * 0.2),
          sx: fromLeft ? -40 : W + 40,
          sy: H * (0.15 + Math.random() * 0.2),
          state: 'in',
          t: 0,
          vx: 0,
          vy: 0,
          kind: (Math.random() * 3) | 0,
          flip: fromLeft ? 1 : -1,
        })
      }
    }
    for (const b of this.birds) {
      b.t += dt
      if (b.state === 'in') {
        const p = smooth(clamp(b.t / 1.8, 0, 1))
        const tx = b.fx * W
        const ty = this.hoodEdge(tx)
        b.x = b.sx + (tx - b.sx) * p
        b.y = b.sy + (ty - b.sy) * p - Math.sin(p * Math.PI) * H * 0.08
        if (p >= 1) {
          b.state = 'perch'
          b.t = 0
        }
      } else if (b.state === 'perch') {
        b.x = b.fx * W
        b.y = this.hoodEdge(b.x)
        if (Math.random() < dt * 0.25) b.flip *= -1
      } else {
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.vy -= 60 * dt
      }
    }
    this.birds = this.birds.filter((b) => b.y > -80 && b.x > -120 && b.x < W + 120)
  }

  private updateRain(dt: number) {
    const W = this.w
    const H = this.h
    const top = H * 0.1
    const bottom = this.h * LAYOUT.hood
    if (this.rainAmt > 0.05) {
      const rate = this.rainAmt * 45
      if (this.drops.length < 120 && Math.random() < rate * dt * 2) {
        this.drops.push({ x: Math.random() * W, y: top + Math.random() * (bottom - top), r: 1.5 + Math.random() * 3.5 })
      }
    } else if (this.drops.length) {
      this.drops.splice(0, Math.max(1, (this.drops.length * dt * 2) | 0))
    }
    for (const s of this.streaks) {
      s.y += dt * (1.6 + this.speed / 90)
      s.x -= dt * (0.08 + this.steer * 0.1)
      if (s.y > 1) {
        s.y -= 1
        s.x = Math.random()
      }
      if (s.x < 0) s.x += 1
      if (s.x > 1) s.x -= 1
    }
    if (this.rainAmt > 0.3) {
      this.wiperPhase += dt * 2.4
      this.wiper = 0.06 + ((1 - Math.cos(this.wiperPhase)) / 2) * 2.15
    } else {
      this.wiper += (0.06 - this.wiper) * Math.min(1, dt * 2)
    }
    if (this.rainAmt > 0.05) {
      const pivots = this.wiperPivots()
      const L = this.wiperLen()
      this.drops = this.drops.filter((d) => {
        for (const [px, py] of pivots) {
          const dx = d.x - px
          const dy = py - d.y
          const dist = Math.hypot(dx, dy)
          if (dist < L && dist > L * 0.15) {
            const ang = Math.atan2(dy, dx)
            if (Math.abs(ang - this.wiper) < 0.09) return false
          }
        }
        return true
      })
    }
  }

  private wiperPivots(): [number, number][] {
    return [
      [this.w * 0.28, this.h * LAYOUT.dash],
      [this.w * 0.7, this.h * LAYOUT.dash],
    ]
  }
  private wiperLen() {
    return Math.min(this.w * 0.4, this.h * 0.62)
  }

  private draw() {
    const ctx = this.ctx
    const W = this.w
    const H = this.h
    if (!W || !H) return
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)

    const sky = this.skyAt()
    const night = clamp((1 - sky.light) / 0.74, 0, 1)
    const sf = clamp(this.speed / 80, 0, 1)
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 6 : 0
    const bob = Math.sin(this.traveled * 0.8) * 1.2 * sf + shakeY
    const baseCamH = this.povCamH()
    const camH = baseCamH + this.camElev
    const pitchPx = clamp(this.camPitch * H * 0.42, -H * 0.08, H * 0.08)
    const horizon = H * this.povHorizonRatio() + bob * (this.pov === 'chase' ? 0.55 : 1) + pitchPx
    // cx and focal computed above for unified 3D sky & road projection
    const camX = this.camX
    const greyMix = this.rainAmt * 0.55
    const grey: RGB = [120, 128, 140]

    const skyTop = mixc(sky.top, mixc(grey, [20, 22, 30], night), greyMix)
    const skyBot = mixc(sky.bot, mixc([170, 176, 186], [36, 40, 60], night), greyMix)
    const g = ctx.createLinearGradient(0, 0, 0, horizon)
    g.addColorStop(0, css(skyTop))
    g.addColorStop(1, css(skyBot))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, horizon + 1)

    const speedFov = clamp(Math.abs(this.speed) / 200, 0, 1)
    const fovScale = this.pov === 'hood' ? 0.86 - speedFov * 0.08 : this.pov === 'chase' ? 0.92 - speedFov * 0.07 : 1 - speedFov * 0.03
    const cx = W / 2 - this.steer * W * (this.pov === 'chase' ? 0.045 : 0.03)
    const focal = Math.min(Math.max(H * 0.85, W * 0.45), W * 1.1) * fovScale
    const skySteerShift = (cx - W / 2) * 0.85

    if (night > 0.15) {
      // Subtle atmospheric midnight glow along the distant horizon
      const hg = ctx.createLinearGradient(0, horizon - H * 0.14, 0, horizon + 2)
      hg.addColorStop(0, 'rgba(30,58,110,0)')
      hg.addColorStop(0.65, `rgba(42,68,122,${0.26 * night * (1 - this.rainAmt * 0.6)})`)
      hg.addColorStop(1, `rgba(96,88,120,${0.22 * night * (1 - this.rainAmt * 0.6)})`)
      ctx.fillStyle = hg
      ctx.fillRect(0, horizon - H * 0.14, W, H * 0.14 + 2)

      // Crisp multi-tinted twinkling starfield
      const starVis = clamp((night - 0.15) * 1.15, 0, 1) * (1 - this.rainAmt * 0.9)
      if (starVis > 0.02) {
        for (let i = 0; i < this.stars.length; i++) {
          const s = this.stars[i]
          const tw = (0.45 + 0.55 * Math.sin(this.frame * 0.055 + s.x * 48 + i)) * starVis
          const starX = ((s.x * W + skySteerShift * 0.45) % W + W) % W
          const starY = s.y * horizon * 0.92
          ctx.fillStyle =
            i % 7 === 0
              ? `rgba(186,230,253,${tw})`
              : i % 11 === 0
                ? `rgba(254,240,138,${tw})`
                : `rgba(255,255,255,${tw})`
          ctx.fillRect(starX, starY, s.r * 1.15, s.r * 1.15)
        }
        // Subtle periodic shooting star across the midnight sky
        const meteorCycle = (this.frame % 620) / 620
        if (meteorCycle < 0.055) {
          const mp = meteorCycle / 0.055
          const mx0 = W * (0.25 + mp * 0.24) + skySteerShift * 0.4
          const my0 = horizon * (0.14 + mp * 0.22)
          const mg = ctx.createLinearGradient(mx0, my0, mx0 - 52, my0 - 24)
          mg.addColorStop(0, `rgba(255,255,255,${(1 - mp) * starVis * 0.9})`)
          mg.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.strokeStyle = mg
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(mx0, my0)
          ctx.lineTo(mx0 - 52, my0 - 24)
          ctx.stroke()
        }
      }
    }

    let sunScreenX = W * 0.5 + skySteerShift
    let sunScreenY = horizon * 0.35
    let sunsetAmt = 0

    const tt = this.time % 1
    if (tt < 0.62 || tt > 0.97) {
      const p = ((tt + 0.05) % 1) / 0.67
      const e = Math.sin(clamp(p, 0, 1) * Math.PI)
      const sx = W * (0.12 + 0.76 * p) + skySteerShift
      const sy = horizon - e * H * 0.3 + H * 0.02
      sunScreenX = sx
      sunScreenY = sy
      const sunset = clamp(1 - e * 1.6, 0, 1)
      sunsetAmt = sunset
      const col: RGB = mixc([255, 250, 225], [255, 140, 60], sunset)
      const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.22)
      rg.addColorStop(0, css(col, 0.55 * (1 - this.rainAmt * 0.8)))
      rg.addColorStop(1, css(col, 0))
      ctx.fillStyle = rg
      ctx.fillRect(sx - H * 0.22, sy - H * 0.22, H * 0.44, H * 0.44)
      ctx.fillStyle = css(col, 1 - this.rainAmt * 0.8)
      ctx.beginPath()
      ctx.arc(sx, sy, H * 0.035, 0, Math.PI * 2)
      ctx.fill()

      const flareStrength =
        (1 - this.rainAmt * 0.85) *
        (1 - this.fogAmt * 0.45) *
        (this.season === 'summer' ? 1.25 : this.season === 'winter' ? 0.85 : 0.65)
      if (flareStrength > 0.08) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        const streak = ctx.createLinearGradient(sx - W * 0.35, sy, sx + W * 0.35, sy)
        streak.addColorStop(0, css(col, 0))
        streak.addColorStop(0.5, css(col, 0.35 * flareStrength))
        streak.addColorStop(1, css(col, 0))
        ctx.fillStyle = streak
        ctx.fillRect(sx - W * 0.35, sy - 3, W * 0.7, 6)

        const dx = W / 2 - sx
        const dy = H * 0.52 - sy
        const rings: [number, number, string][] = [
          [0.35, 22, `rgba(255,210,120,${0.22 * flareStrength})`],
          [0.65, 38, `rgba(255,150,90,${0.14 * flareStrength})`],
          [1.15, 16, `rgba(120,220,255,${0.18 * flareStrength})`],
          [1.55, 52, `rgba(255,180,220,${0.12 * flareStrength})`],
        ]
        for (const [k, r, fill] of rings) {
          ctx.fillStyle = fill
          ctx.beginPath()
          ctx.arc(sx + dx * k, sy + dy * k, r, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
    }
    if (this.lightning > 0.01) {
      ctx.fillStyle = `rgba(220,235,255,${this.lightning * 0.35})`
      ctx.fillRect(0, 0, W, H)
    }
    if (tt > 0.6 || tt < 0.04) {
      const p = ((tt - 0.6 + 1) % 1) / 0.44
      const e = Math.sin(clamp(p, 0, 1) * Math.PI)
      const mx = W * (0.85 - 0.6 * p) + skySteerShift
      const my = horizon - e * H * 0.28 + H * 0.02
      if (night > 0.45) {
        sunScreenX = mx
        sunScreenY = my
      }
      const a = clamp(night * 1.2, 0, 1) * (1 - this.rainAmt * 0.7)
      const rg = ctx.createRadialGradient(mx, my, 0, mx, my, H * 0.12)
      rg.addColorStop(0, `rgba(220,230,255,${0.3 * a})`)
      rg.addColorStop(1, 'rgba(220,230,255,0)')
      ctx.fillStyle = rg
      ctx.fillRect(mx - H * 0.12, my - H * 0.12, H * 0.24, H * 0.24)
      ctx.fillStyle = `rgba(240,242,255,${a})`
      ctx.beginPath()
      ctx.arc(mx, my, H * 0.026, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = css(skyTop, a)
      ctx.beginPath()
      ctx.arc(mx + H * 0.011, my - H * 0.006, H * 0.023, 0, Math.PI * 2)
      ctx.fill()
    }

    // True 3D World-Space Volumetric Clouds (recede toward vanishing point, pan with steering, soft radial lobes)
    this.drawClouds3D(ctx, W, H, horizon, cx, focal, camX, camH, skyBot, night, sunsetAmt, sunScreenX, sunScreenY)

    const hillFar = mixc(sky.hill, skyBot, 0.35 + this.fogAmt * 0.4)
    const hillNear = mixc(sky.hill, [30, 40, 30], 0.3)
    for (const [col, amp, freq, par] of [
      [hillFar, 0.07, 0.006, 2],
      [mixc(hillNear, skyBot, this.fogAmt * 0.5), 0.045, 0.011, 5],
    ] as [RGB, number, number, number][]) {
      ctx.fillStyle = css(col)
      ctx.beginPath()
      ctx.moveTo(0, horizon + 1)
      const off = camX * par + this.steer * 40
      for (let x = 0; x <= W; x += 16) {
        const xx = x + off
        const y =
          horizon -
          H * amp * (0.55 + 0.3 * Math.sin(xx * freq) + 0.2 * Math.sin(xx * freq * 2.7 + 1.3) + 0.12 * Math.sin(xx * freq * 6.1))
        ctx.lineTo(x, y)
      }
      ctx.lineTo(W, horizon + 1)
      ctx.closePath()
      ctx.fill()
    }

    // Subtle distant Indian village skyline (water tower & temple silhouettes) on horizon
    ctx.fillStyle = css(mixc(hillNear, skyBot, 0.35 + this.fogAmt * 0.45), 0.7)
    const skyOff = ((camX * 6 + this.steer * 40) % W + W) % W
    for (let i = 0; i < 3; i++) {
      const bx = ((i * W * 0.38 - skyOff * 0.25) % W + W) % W
      if (i === 0) {
        // Water tower
        ctx.fillRect(bx - 3, horizon - 22, 6, 22)
        ctx.fillRect(bx - 10, horizon - 28, 20, 8)
      } else if (i === 1) {
        // Distant temple shikhara
        ctx.beginPath()
        ctx.moveTo(bx - 8, horizon)
        ctx.lineTo(bx - 4, horizon - 18)
        ctx.lineTo(bx, horizon - 24)
        ctx.lineTo(bx + 4, horizon - 18)
        ctx.lineTo(bx + 8, horizon)
        ctx.fill()
      } else {
        // Distant village cluster
        ctx.fillRect(bx - 14, horizon - 9, 12, 9)
        ctx.fillRect(bx + 2, horizon - 13, 14, 13)
      }
    }

    const grass = GRASS[this.season]
    const grassBlend = mixc(GRASS.summer, GRASS.monsoon, this.rainAmt)
    const grassCol = mixc(grassBlend, GRASS.winter, this.fogAmt)
    void grass
    const gg = ctx.createLinearGradient(0, horizon, 0, H)
    gg.addColorStop(0, css(mixc(grassCol, skyBot, 0.55)))
    gg.addColorStop(0.22, css(grassCol))
    gg.addColorStop(0.65, css(mixc(grassCol, [38, 62, 24], 0.28)))
    gg.addColorStop(1, css(mixc(grassCol, [20, 32, 14], 0.45)))
    ctx.fillStyle = gg
    ctx.fillRect(0, horizon, W, H - horizon)

    const zNear = Math.max(1.2, (camH * focal) / (H - horizon + 2))
    // Tight near plane (0.55m) for flyover parapets & deck so side walls extend off-screen without mid-air cutoffs
    const zNearWall = 0.55
    const zNearDeck = Math.max(0.85, (baseCamH * focal) / (H - horizon + 2))
    const px = (x: number, z: number) => cx + ((x - camX) * focal) / z
    const py = (z: number) => horizon + (camH * focal) / z
    const pyElev = (z: number, ey: number) => horizon + ((camH - ey) * focal) / z

    const quad = (xa: number, xb: number, z0: number, z1: number) => {
      const y0 = py(z0)
      const y1 = py(z1)
      ctx.moveTo(px(xa, z0), y0)
      ctx.lineTo(px(xb, z0), y0)
      ctx.lineTo(px(xb, z1), y1)
      ctx.lineTo(px(xa, z1), y1)
      ctx.closePath()
    }

    // Build ground-level highway Z intervals that EXCLUDE elevated ROB flyover spans (no phantom road underneath!)
    const robHoles: [number, number][] = []
    for (const rc of this.rails) {
      if (rc.type !== 'rob') continue
      const h0 = rc.worldZ - ROB_HALF - this.traveled
      const h1 = rc.worldZ + ROB_HALF - this.traveled
      if (h1 > zNear && h0 < FAR) robHoles.push([h0, h1])
    }
    robHoles.sort((a, b) => a[0] - b[0])
    const groundSpans: [number, number][] = []
    let gCur = zNear
    for (const [h0, h1] of robHoles) {
      if (h0 > gCur) groundSpans.push([gCur, Math.min(h0, FAR)])
      gCur = Math.max(gCur, h1)
    }
    if (gCur < FAR) groundSpans.push([gCur, FAR])

    const quadGround = (xa: number, xb: number, z0: number, z1: number) => {
      for (const [s0, s1] of groundSpans) {
        const a = Math.max(z0, s0)
        const b = Math.min(z1, s1)
        if (b > a) quad(xa, xb, a, b)
      }
    }

    // Gravel highway shoulders with warm earthen tone (ground-level segments only)
    const shoulderCol = mixc([164, 134, 96], [96, 86, 72], this.rainAmt * 0.6)
    ctx.fillStyle = css(mixc(shoulderCol, grassCol, 0.22))
    ctx.beginPath()
    quadGround(-9.0, 9.0, zNear, FAR)
    ctx.fill()

    // Gradient asphalt with realistic depth darkening (ground-level segments only)
    const asphaltNear: RGB = mixc([62, 64, 72], [38, 42, 50], this.rainAmt)
    const asphaltFar: RGB = mixc([102, 106, 118], [76, 82, 94], this.rainAmt)
    const roadGrad = ctx.createLinearGradient(0, horizon, 0, H)
    roadGrad.addColorStop(0, css(mixc(asphaltFar, skyBot, 0.35)))
    roadGrad.addColorStop(0.35, css(asphaltNear))
    roadGrad.addColorStop(1, css(mixc(asphaltNear, [24, 26, 32], 0.35)))
    ctx.fillStyle = roadGrad
    ctx.beginPath()
    quadGround(-7.2, 7.2, zNear, FAR)
    ctx.fill()

    // Subtle dark tire-wear tracks in all 4 lanes (ground-level segments only)
    ctx.fillStyle = `rgba(0,0,0,${0.14 + this.rainAmt * 0.1})`
    ctx.beginPath()
    for (const lx of [-5.25, -1.75, 1.75, 5.25]) {
      quadGround(lx - 0.78, lx - 0.38, zNear, 220)
      quadGround(lx + 0.38, lx + 0.78, zNear, 220)
    }
    ctx.fill()

    // Render Sideways Highway Branches (Paved Service/Link Roads & Kaccha Dirt Trails) branching off left & right
    const brFirst = Math.max(0, Math.floor((this.traveled - 120 - BRANCH_OFFSET) / BRANCH_SPACING))
    const brLast = Math.ceil((this.traveled + FAR - BRANCH_OFFSET) / BRANCH_SPACING)
    for (let k = brFirst; k <= brLast; k++) {
      const b = this.branchMeta(k)
      const bz0 = b.worldZ - this.traveled
      if (bz0 + 115 < zNear || bz0 - 14 > FAR) continue

      const stepZ = 5
      for (let dz = -6; dz < 110; dz += stepZ) {
        const zA = bz0 + dz
        const zB = bz0 + dz + stepZ
        if (zB < zNear || zA > FAR) continue
        const c0 = Math.max(zA, zNear)
        const c1 = Math.min(zB, FAR)
        const dz0 = c0 - bz0
        const dz1 = c1 - bz0

        const xC0 = this.branchCenterX(b, dz0)
        const xC1 = this.branchCenterX(b, dz1)
        const hw = b.width * 0.5
        const flare0 = dz0 < 16 ? (1 - clamp((dz0 + 6) / 22, 0, 1)) * 2.2 : 0
        const flare1 = dz1 < 16 ? (1 - clamp((dz1 + 6) / 22, 0, 1)) * 2.2 : 0

        const l0 = b.side < 0 ? xC0 - hw : Math.max(6.8, xC0 - hw - flare0)
        const r0 = b.side > 0 ? xC0 + hw : Math.min(-6.8, xC0 + hw + flare0)
        const l1 = b.side < 0 ? xC1 - hw : Math.max(6.8, xC1 - hw - flare1)
        const r1 = b.side > 0 ? xC1 + hw : Math.min(-6.8, xC1 + hw + flare1)

        // Draw trapezoid segment connecting (l0..r0 at c0) to (l1..r1 at c1)
        const drawBranchQuad = (xa0: number, xb0: number, xa1: number, xb1: number) => {
          const y0 = py(c0)
          const y1 = py(c1)
          ctx.beginPath()
          ctx.moveTo(px(xa0, c0), y0)
          ctx.lineTo(px(xb0, c0), y0)
          ctx.lineTo(px(xb1, c1), y1)
          ctx.lineTo(px(xa1, c1), y1)
          ctx.closePath()
          ctx.fill()
        }

        if (b.kind === 'paved') {
          // Gravel verge along paved branch
          ctx.fillStyle = css(mixc([155, 128, 92], grassCol, 0.25))
          drawBranchQuad(l0 - 1.1, r0 + 1.1, l1 - 1.1, r1 + 1.1)
          // Paved branch asphalt
          ctx.fillStyle = css(mixc([68, 70, 78], [42, 46, 54], this.rainAmt))
          drawBranchQuad(l0, r0, l1, r1)
          // Crisp edge lines & dashed center lane on the sideways branch
          ctx.fillStyle = 'rgba(248,250,252,0.85)'
          drawBranchQuad(l0 + 0.12, l0 + 0.28, l1 + 0.12, l1 + 0.28)
          drawBranchQuad(r0 - 0.28, r0 - 0.12, r1 - 0.28, r1 - 0.12)
          if (Math.floor(dz / stepZ) % 2 === 0 && dz > 4) {
            ctx.fillStyle = 'rgba(250,204,21,0.85)'
            drawBranchQuad(xC0 - 0.1, xC0 + 0.1, xC1 - 0.1, xC1 + 0.1)
          }
        } else {
          // Kaccha dirt/mud off-road branch trail with dark tire ruts
          const dirtCol: RGB = this.rainAmt > 0.3 ? [94, 72, 52] : [168, 126, 84]
          ctx.fillStyle = css(dirtCol, 0.92)
          drawBranchQuad(l0, r0, l1, r1)
          ctx.fillStyle = css(mixc(dirtCol, [60, 42, 26], 0.45), 0.72)
          drawBranchQuad(xC0 - 1.35, xC0 - 0.7, xC1 - 1.35, xC1 - 0.7)
          drawBranchQuad(xC0 + 0.7, xC0 + 1.35, xC1 + 0.7, xC1 + 1.35)
        }
      }

      // Secondary perpendicular sideways spur shooting far out into the horizon fields at dz = 18..34
      const sp0 = bz0 + 18
      const sp1 = bz0 + 30
      if (sp1 > zNear && sp0 < FAR) {
        const sc0 = Math.max(sp0, zNear)
        const sc1 = Math.min(sp1, FAR)
        ctx.fillStyle =
          b.kind === 'paved'
            ? css(mixc([68, 70, 78], [42, 46, 54], this.rainAmt))
            : css(this.rainAmt > 0.3 ? [94, 72, 52] : [168, 126, 84], 0.92)
        ctx.beginPath()
        if (b.side < 0) quad(-68, -12.5, sc0, sc1)
        else quad(12.5, 68, sc0, sc1)
        ctx.fill()
        if (b.kind === 'paved') {
          ctx.fillStyle = 'rgba(250,204,21,0.8)'
          ctx.beginPath()
          if (b.side < 0) quad(-68, -14, (sc0 + sc1) * 0.5 - 0.2, (sc0 + sc1) * 0.5 + 0.2)
          else quad(14, 68, (sc0 + sc1) * 0.5 - 0.2, (sc0 + sc1) * 0.5 + 0.2)
          ctx.fill()
        }
      }
    }

    // Glossy wet-road sky reflection sheen during rain/monsoon
    if (this.rainAmt > 0.08) {
      const wetGrad = ctx.createLinearGradient(0, horizon, 0, H)
      wetGrad.addColorStop(0, css(skyBot, 0.28 * this.rainAmt))
      wetGrad.addColorStop(0.5, css(skyTop, 0.14 * this.rainAmt))
      wetGrad.addColorStop(1, 'rgba(255,255,255,0.03)')
      ctx.fillStyle = wetGrad
      ctx.beginPath()
      quadGround(-7.0, 7.0, zNear, 320)
      ctx.fill()
    }

    // Crisp yellow highway edge lines (ground-level segments only)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.75)'
    ctx.beginPath()
    quadGround(-7.05, -6.88, zNear, 260)
    quadGround(6.88, 7.05, zNear, 260)
    ctx.fill()

    const seg = 6
    const first = Math.floor(this.traveled / seg)
    const count = Math.ceil(FAR / seg)
    // Lush crop & mustard field strips in perspective
    for (let k = count; k >= 0; k--) {
      const idx = first + k
      let z0 = idx * seg - this.traveled
      const z1 = z0 + seg
      if (z1 < zNear || z0 > 240) continue
      z0 = Math.max(z0, zNear)
      if (idx % 2 === 0) {
        const isMustard = Math.abs(idx) % 6 === 0 && this.season !== 'monsoon'
        ctx.fillStyle = isMustard
          ? 'rgba(234, 179, 8, 0.26)'
          : css(mixc(grassCol, [255, 255, 230], 0.11), 0.7)
        ctx.beginPath()
        quad(-65, -9.0, z0, z1)
        quad(9.0, 65, z0, z1)
        ctx.fill()
      }
      // Red/white metallic highway reflector bollards along both shoulders
      if (idx % 3 === 0 && z0 < 170) {
        const sc = focal / z0
        const by = py(z0)
        for (const bxWorld of [-8.1, 8.1]) {
          if (this.robElevationAt(z0 + this.traveled) > 0.05) continue
          if (this.isNearBranchMouth(z0 + this.traveled, bxWorld < 0 ? -1 : 1, 16)) continue
          const bx = px(bxWorld, z0)
          const bw = Math.max(1.5, 0.14 * sc)
          const bh = Math.max(4, 0.75 * sc)
          ctx.fillStyle = '#e5e7eb'
          ctx.fillRect(bx - bw / 2, by - bh, bw, bh)
          ctx.fillStyle = night > 0.25 ? '#ff3b30' : '#dc2626'
          ctx.fillRect(bx - bw / 2, by - bh * 0.85, bw, bh * 0.28)
        }
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    ctx.beginPath()
    for (let k = count; k >= 0; k--) {
      const idx = first + k
      if (idx % 2) continue
      let z0 = idx * seg - this.traveled
      const z1 = z0 + seg
      if (z1 < zNear) continue
      z0 = Math.max(z0, zNear)
      quadGround(-7.2, 7.2, z0, z1)
    }
    ctx.fill()

    ctx.fillStyle = 'rgba(245,245,240,0.9)'
    ctx.beginPath()
    quadGround(-7.05, -6.85, zNear, FAR)
    quadGround(6.85, 7.05, zNear, FAR)
    for (let k = count; k >= 0; k--) {
      const idx = first + k
      if (idx % 2) continue
      let z0 = idx * seg - this.traveled
      const z1 = z0 + seg
      if (z1 < zNear) continue
      z0 = Math.max(z0, zNear)
      quadGround(-3.58, -3.42, z0, z1)
      quadGround(3.42, 3.58, z0, z1)
    }
    ctx.fill()
    ctx.fillStyle = '#f2c230'
    ctx.beginPath()
    quadGround(-0.3, -0.15, zNear, FAR)
    quadGround(0.15, 0.3, zNear, FAR)
    ctx.fill()

    // Painted Highway Zebra Crossings, Stop Bars & Yellow Warning Rumble Strips
    const zFirstCross = Math.max(0, Math.floor((this.traveled - 12 - ZEBRA_OFFSET) / ZEBRA_SPACING))
    const zLastCross = Math.ceil((this.traveled + FAR - ZEBRA_OFFSET) / ZEBRA_SPACING)
    const zebraLanesLeft = [-6.45, -5.3, -4.15, -3.0, -1.85, -0.78]
    const zebraLanesRight = [0.78, 1.85, 3.0, 4.15, 5.3, 6.45]

    for (let k = zFirstCross; k <= zLastCross; k++) {
      const crossWorldZ = k * ZEBRA_SPACING + ZEBRA_OFFSET
      if (this.isNearRail(crossWorldZ, 12)) continue
      const cz = crossWorldZ - this.traveled
      if (cz + 7 < zNear || cz - 18 > FAR) continue

      // Yellow warning rumble strips 12-16m before crossing on driver's side
      ctx.fillStyle = 'rgba(250, 204, 21, 0.75)'
      ctx.beginPath()
      for (const rzOff of [-16, -13.5, -11]) {
        const rz0 = cz + rzOff
        const rz1 = rz0 + 0.45
        if (rz1 > zNear && rz0 < FAR) quad(-6.75, -0.45, Math.max(rz0, zNear), Math.min(rz1, FAR))
      }
      ctx.fill()

      // Solid white stop bars + crisp 12-bar zebra crossing stripes
      ctx.fillStyle = 'rgba(248, 250, 252, 0.94)'
      ctx.beginPath()
      const sb0 = cz - 2.6
      const sb1 = cz - 2.0
      if (sb1 > zNear && sb0 < FAR) quad(-6.75, -0.45, Math.max(sb0, zNear), Math.min(sb1, FAR))
      const ob0 = cz + 5.8
      const ob1 = cz + 6.4
      if (ob1 > zNear && ob0 < FAR) quad(0.45, 6.75, Math.max(ob0, zNear), Math.min(ob1, FAR))

      const zz0 = cz
      const zz1 = cz + 4.2
      if (zz1 > zNear && zz0 < FAR) {
        const clamped0 = Math.max(zz0, zNear)
        const clamped1 = Math.min(zz1, FAR)
        for (const zx of zebraLanesLeft) quad(zx - 0.32, zx + 0.32, clamped0, clamped1)
        for (const zx of zebraLanesRight) quad(zx - 0.32, zx + 0.32, clamped0, clamped1)
      }
      ctx.fill()
    }

    // Render Railway Tracks (Gravel Ballast, Sleepers & Twin Steel Rails) at every Level Crossing & beneath every ROB
    for (const rc of this.rails) {
      const rz = rc.worldZ - this.traveled
      if (rz + 10 < zNear || rz - 10 > FAR) continue
      const b0 = Math.max(rz - 3.0, zNear)
      const b1 = Math.min(rz + 3.0, FAR)
      if (b1 <= b0) continue

      // Crushed stone gravel ballast bed spanning far left & right
      ctx.fillStyle = css(mixc([102, 96, 92], [58, 56, 58], this.rainAmt * 0.6))
      ctx.beginPath()
      quad(-72, 72, b0, b1)
      ctx.fill()

      // Concrete/timber railway sleepers (ties) spaced along the track
      ctx.fillStyle = '#3f352f'
      ctx.beginPath()
      const t0 = Math.max(rz - 1.9, zNear)
      const t1 = Math.min(rz + 1.9, FAR)
      if (t1 > t0) {
        for (let sxTie = -56; sxTie <= 56; sxTie += 1.6) {
          quad(sxTie - 0.24, sxTie + 0.24, t0, t1)
        }
      }
      ctx.fill()

      // Twin metallic gleaming steel railway rails
      ctx.fillStyle = '#cbd5e1'
      ctx.beginPath()
      for (const rOff of [-0.95, 0.95]) {
        const ra0 = Math.max(rz + rOff - 0.12, zNear)
        const ra1 = Math.min(rz + rOff + 0.12, FAR)
        if (ra1 > ra0) quad(-72, 72, ra0, ra1)
      }
      ctx.fill()

      // Warning yellow/black road rumble strips before Level Crossing gates
      if (rc.type === 'gate') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.85)'
        ctx.beginPath()
        for (const wOff of [-16, -13, -10.5]) {
          const wa0 = rz + wOff
          const wa1 = wa0 + 0.55
          if (wa1 > zNear && wa0 < FAR) quad(-6.8, -0.45, Math.max(wa0, zNear), Math.min(wa1, FAR))
        }
        ctx.fill()
      }

      // If this is a Railway Overbridge (ROB), draw the Indian Railways Train passing BELOW the elevated bridge deck first!
      if (rc.type === 'rob' && rc.trainActive && rz > zNear + 0.5 && rz < FAR) {
        const ts = focal / rz
        const tsx = cx + (rc.trainX - camX) * ts
        const tsy = py(rz)
        ctx.save()
        ctx.globalAlpha = clamp(1 - (rz - 320) / 240, 0, 1)
        ctx.translate(tsx, tsy)
        ctx.scale(ts, ts)
        this.drawTrain3D(ctx, rc, ts, night)
        ctx.restore()
      }
    }

    // Elevated 3D Road Over Bridge (ROB) slices are Z-sorted inside `objs` below for true 3D occlusion!

    // Cast 3D Overbridge Shadow Bands across the highway directly beneath every flyover
    const brgFirst = Math.max(0, Math.floor((this.traveled - 18 - BRIDGE_OFFSET) / BRIDGE_SPACING))
    const brgLast = Math.ceil((this.traveled + FAR - BRIDGE_OFFSET) / BRIDGE_SPACING)
    if (night < 0.85) {
      ctx.fillStyle = `rgba(10,14,26,${0.42 * (1 - night * 0.7)})`
      ctx.beginPath()
      for (let k = brgFirst; k <= brgLast; k++) {
        const bz = k * BRIDGE_SPACING + BRIDGE_OFFSET - this.traveled
        const s0 = bz - 3.5
        const s1 = bz + 8.5
        if (s1 > zNear && s0 < FAR) {
          quad(-26, 26, Math.max(s0, zNear), Math.min(s1, FAR))
        }
      }
      ctx.fill()
    }

    // Nighttime Street-Light Pools directly on the asphalt + Reflective Highway Cat's-Eye Road Studs
    const poleSp = 38
    if (night > 0.12) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const pStart = Math.floor(this.traveled / poleSp)
      const pEnd = Math.ceil((this.traveled + 340) / poleSp)
      for (let k = pStart; k <= pEnd; k++) {
        const worldZ = k * poleSp
        if (this.isNearRail(worldZ, 2)) continue
        const z = worldZ - this.traveled
        if (z < zNear + 0.4 || z > 320) continue
        const sc = focal / z
        const sy = py(z)
        const distFade = clamp(1 - z / 320, 0, 1) * night
        for (const side of [-1, 1]) {
          if (side === -1 && (Math.abs(worldZ - this.npcZ) < 18 || Math.abs(worldZ - this.pumpZ) < 22)) continue
          const lx = px(side * 4.4, z)
          const rx = Math.max(8, sc * 4.4)
          const ry = Math.max(3, sc * 1.15)
          const pg = ctx.createRadialGradient(lx, sy, 0, lx, sy, rx)
          pg.addColorStop(0, `rgba(255,222,145,${0.34 * distFade})`)
          pg.addColorStop(0.5, `rgba(255,204,115,${0.16 * distFade})`)
          pg.addColorStop(1, 'rgba(255,190,90,0)')
          ctx.fillStyle = pg
          ctx.save()
          ctx.translate(lx, sy)
          ctx.scale(1, ry / rx)
          ctx.beginPath()
          ctx.arc(0, 0, rx, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
      }
      ctx.restore()

      // Reflective Highway Cat's-Eye Studs along center divider (amber) & outer lane lines (white/red)
      const studSp = 12
      const sStart = Math.floor(this.traveled / studSp)
      const sEnd = Math.ceil((this.traveled + 240) / studSp)
      for (let k = sStart; k <= sEnd; k++) {
        if (this.robElevationAt(k * studSp) > 0.05) continue
        const z = k * studSp - this.traveled
        if (z < zNear + 0.5 || z > 240) continue
        const sc = focal / z
        const sy = py(z)
        const a = clamp(1 - z / 240, 0, 1) * night
        const r = clamp(sc * 0.085, 1.1, 3.2)
        // Center amber cat's-eye
        ctx.fillStyle = `rgba(251,191,36,${0.92 * a})`
        ctx.fillRect(px(0, z) - r, sy - r * 0.5, r * 2, r)
        // Left shoulder red reflector & right shoulder white reflector
        ctx.fillStyle = `rgba(248,113,113,${0.82 * a})`
        ctx.fillRect(px(-6.95, z) - r * 0.8, sy - r * 0.45, r * 1.6, r * 0.9)
        ctx.fillStyle = `rgba(226,232,240,${0.78 * a})`
        ctx.fillRect(px(6.95, z) - r * 0.8, sy - r * 0.45, r * 1.6, r * 0.9)
      }
    }

    type PedInfo = {
      seed: number
      role: 'walk' | 'shop' | 'chat'
      dir: -1 | 0 | 1
      cycle: number
      side: number
    }
    const peds: PedInfo[] = []
    const objs: Obj[] = []
    const tr = this.traveled
    const tSec = this.frame / 60

    // 3D Buildings, Grocery Shops & Stationary Shops on BOTH sides of the highway + Lifelike People
    const bldSpacing = 36
    const bFirst = Math.floor(tr / bldSpacing)
    const occupiedZ: { side: number; z: number }[] = []

    for (let k = bFirst; k < bFirst + FAR / bldSpacing + 1; k++) {
      for (const side of [-1, 1]) {
        const hb = hash(k * 2.71 + side * 13.7)
        if (hb < 0.28) continue
        const worldZ = k * bldSpacing + hash(k * 5.13 + side * 3.1) * 12
        // Keep clear near NPC stall, Diesel Pump, Overbridges, Side Branches & Railway Gates / ROBs
        if (side === -1 && (Math.abs(worldZ - this.npcZ) < 38 || Math.abs(worldZ - this.pumpZ) < 42)) continue
        if (this.isNearBridge(worldZ, 28) || this.isNearBranchMouth(worldZ, side, 22) || this.isNearRail(worldZ, 8)) continue
        const z = worldZ - tr
        if (z < zNear || z > FAR) continue

        occupiedZ.push({ side, z })
        const seed = hash(k * 9.17 + side * 4.3)
        // kind 7 = 3D Building, kind 8 = 3D Grocery Shop, kind 9 = 3D Stationary Shop
        const bKind = hb < 0.56 ? 7 : hb < 0.78 ? 8 : 9
        const bx = side * (13.4 + hash(k * 3.77 + side * 8.3) * 2.8)
        objs.push({ z, kind: bKind, x: bx, a: seed, b: side })

        // Spawn people with distinct, natural behaviors around buildings and shops
        const pplCount = bKind === 7 ? 2 : 3
        for (let p = 0; p < pplCount; p++) {
          const pSeed = hash(k * 17.3 + side * 5.9 + p * 31.1)
          const footpathX = bx - side * 3.35

          if (p === 0) {
            // Continuous sidewalk walker moving smoothly along the block (never jittering in place)
            const walkDir: -1 | 1 = pSeed > 0.5 ? 1 : -1
            const walkSpeed = 1.25 + pSeed * 0.55 // realistic 1.25 - 1.8 m/s human pace
            const span = 26
            const rawPos = (tSec * walkSpeed + pSeed * span) % span
            const dz = walkDir === 1 ? rawPos - span * 0.5 : span * 0.5 - rawPos
            const pz = z + dz
            if (pz > zNear && pz < FAR) {
              const pedIdx = peds.length
              peds.push({
                seed: pSeed,
                role: 'walk',
                dir: walkDir,
                cycle: tSec * walkSpeed * 4.6 + pSeed * 10,
                side,
              })
              objs.push({ z: pz, kind: 11, x: footpathX + (pSeed - 0.5) * 0.7, a: pedIdx, b: 0 })
            }
          } else if (bKind !== 7 && p === 1) {
            // Shopper standing at the Kirana / Stationary counter browsing & gesturing
            const pz = z - 1.55 + (pSeed - 0.5) * 0.9
            if (pz > zNear && pz < FAR) {
              const pedIdx = peds.length
              peds.push({
                seed: pSeed,
                role: 'shop',
                dir: 0,
                cycle: tSec * 1.9 + pSeed * 8,
                side,
              })
              objs.push({ z: pz, kind: 11, x: bx - side * 2.85, a: pedIdx, b: 0 })
            }
          } else {
            // Two neighbors/customers standing near shop corner or entrance chatting naturally
            const pz = z + 1.8 + (p - 1.5) * 0.75
            if (pz > zNear && pz < FAR) {
              const pedIdx = peds.length
              peds.push({
                seed: pSeed,
                role: 'chat',
                dir: p === 1 ? 1 : -1,
                cycle: tSec * 2.2 + pSeed * 14,
                side,
              })
              objs.push({ z: pz, kind: 11, x: footpathX - side * 0.45, a: pedIdx, b: 0 })
            }
          }
        }
      }
    }

    const treeSpacing = 15
    const tFirst = Math.floor(tr / treeSpacing)
    for (let k = tFirst; k < tFirst + FAR / treeSpacing; k++) {
      for (const side of [-1, 1]) {
        const hs = hash(k * 1.37 + side * 9.1)
        if (hs < 0.35) continue
        const z = k * treeSpacing + hash(k * 2.3 + side) * 8 - tr
        if (z < zNear || z > FAR) continue
        // Avoid placing trees inside building/shop footprints, overbridges, or side branch roads
        const treeWorldZ = z + tr
        if (occupiedZ.some((o) => o.side === side && Math.abs(o.z - z) < 9.5)) continue
        if (this.isNearBridge(treeWorldZ, 20) || this.isNearBranchMouth(treeWorldZ, side, 16) || this.isNearRail(treeWorldZ, 6)) continue
        const x = side * (12.5 + hash(k * 4.1 + side * 3) * 14)
        objs.push({ z, kind: hs > 0.9 ? 1 : 0, x, a: hash(k * 7.3 + side), b: 0 })
      }
    }
    for (let k = Math.floor(tr / poleSp); k < (tr + FAR) / poleSp; k++) {
      const worldZ = k * poleSp
      const z = worldZ - tr
      if (z <= zNear || z > FAR) continue
      // Right-side highway street lamp (skip overbridges, branch mouths & railway zones)
      if (!this.isNearBridge(worldZ, 18) && !this.isNearBranchMouth(worldZ, 1, 14) && !this.isNearRail(worldZ, 2)) {
        objs.push({ z, kind: 2, x: 8.35, a: 0, b: 1 })
      }
      // Left-side highway street lamp
      if (
        Math.abs(worldZ - this.npcZ) >= 18 &&
        Math.abs(worldZ - this.pumpZ) >= 22 &&
        !this.isNearBridge(worldZ, 18) &&
        !this.isNearBranchMouth(worldZ, -1, 14) &&
        !this.isNearRail(worldZ, 2)
      ) {
        objs.push({ z, kind: 2, x: -8.35, a: 0, b: -1 })
      }
    }
    for (let k = Math.floor(tr / 200); k < (tr + 260) / 200; k++) {
      const z = k * 200 + 80 - tr
      if (z > zNear) objs.push({ z, kind: 3, x: -8, a: k, b: 0 })
    }
    for (let k = Math.floor(tr / 700); k < (tr + FAR) / 700 + 1; k++) {
      const z = k * 700 + 340 - tr
      if (z > zNear && z < FAR) objs.push({ z, kind: 4, x: -10.5, a: k * 700 + 340, b: 0 })
    }
    const npcRel = this.npcZ - tr
    if (npcRel > zNear && npcRel < FAR) {
      objs.push({ z: npcRel + 1.5, kind: 5, x: -11, a: this.npcIndex, b: 0 })
      objs.push({ z: npcRel, kind: 6, x: -8.4, a: this.npcIndex, b: 0 })
    }
    const pumpRel = this.pumpZ - tr
    if (pumpRel > zNear && pumpRel < FAR) {
      objs.push({ z: pumpRel, kind: 12, x: -13.2, a: 0, b: 0 })
    }

    // Zebra Crossing Signposts on both sides of the highway
    for (let k = zFirstCross; k <= zLastCross; k++) {
      const worldZ = k * ZEBRA_SPACING + ZEBRA_OFFSET
      const cz = worldZ - tr
      if (cz > zNear && cz < FAR) {
        if (Math.abs(worldZ - this.npcZ) > 12) {
          objs.push({ z: cz - 0.8, kind: 13, x: -8.35, a: k, b: -1 })
        }
        objs.push({ z: cz + 4.8, kind: 13, x: 8.35, a: k, b: 1 })
      }
    }

    // 3D Highway Overbridges (kind 14 — skip if overlapping a railway crossing/ROB)
    for (let k = brgFirst; k <= brgLast; k++) {
      const brgWorldZ = k * BRIDGE_SPACING + BRIDGE_OFFSET
      if (this.isNearRail(brgWorldZ, 25)) continue
      const bz = brgWorldZ - tr
      if (bz > zNear + 0.2 && bz < FAR) {
        objs.push({ z: bz, kind: 14, x: 0, a: k, b: 0 })
      }
    }

    // Railway Level Crossing Gates (kind 16), Trains (kind 17), & ROB Entrance Gantries (kind 18)
    for (let i = 0; i < this.rails.length; i++) {
      const rc = this.rails[i]
      if (rc.type === 'gate') {
        const zNearGate = rc.worldZ - 5.2 - tr
        const zFarGate = rc.worldZ + 5.2 - tr
        const zTrain = rc.worldZ - tr
        if (zFarGate > zNear && zFarGate < FAR) objs.push({ z: zFarGate, kind: 16, x: 0, a: i, b: 1 })
        if (rc.trainActive && zTrain > zNear && zTrain < FAR) {
          objs.push({ z: zTrain, kind: 17, x: rc.trainX, a: i, b: 0 })
        }
        if (zNearGate > zNear && zNearGate < FAR) objs.push({ z: zNearGate, kind: 16, x: 0, a: i, b: 0 })
      } else {
        // ROB entrance overhead gantry sign right at the foot of the ramp
        const zGantry = rc.worldZ - ROB_HALF - 4 - tr
        if (zGantry > zNearDeck && zGantry < FAR) objs.push({ z: zGantry, kind: 18, x: 0, a: i, b: 0 })

        // Push every 4m 3D Flyover Deck Slice (kind 19, sorted by far z1) AND Parapet/Light Slice (kind 20, sorted by near z0)
        // clipped to zNearWall (0.55m) so concrete parapets & guardrails extend continuously past the bottom/side edges!
        const centerRel = rc.worldZ - tr
        const step = 4
        for (let dz = -ROB_HALF; dz < ROB_HALF; dz += step) {
          const z1 = centerRel + dz + step
          const z0 = centerRel + dz
          if (z1 <= zNearWall || z0 >= FAR) continue
          const clampedZ0 = Math.max(z0, zNearWall)
          objs.push({ z: Math.min(z1, FAR), kind: 19, x: 0, a: i, b: dz })
          objs.push({ z: clampedZ0, kind: 20, x: 0, a: i, b: dz })
        }
      }
    }

    // Sideways Branch Exit Directional Signboards (kind 15)
    for (let k = brFirst; k <= brLast; k++) {
      const b = this.branchMeta(k)
      const sz = b.worldZ - 6 - tr
      if (sz > zNear && sz < FAR) {
        objs.push({ z: sz, kind: 15, x: b.side * 9.8, a: k, b: b.side })
      }
    }

    // Active pedestrians crossing the zebra crossings
    for (const c of this.crossers) {
      const cz = c.z - tr
      if (cz > zNear && cz < FAR) {
        const pedIdx = peds.length
        peds.push({
          seed: c.seed,
          role: c.wait > 0 ? 'chat' : 'walk',
          dir: c.dir,
          cycle: c.cycle,
          side: c.dir,
        })
        objs.push({ z: cz, kind: 11, x: c.x, a: pedIdx, b: 0 })
      }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i]
      const z = v.z - tr
      const minZ = this.robElevationAt(v.z) > 0.1 ? zNearDeck : zNear
      if (z > minZ && z < FAR) objs.push({ z, kind: 10, x: v.x, a: i, b: 0 })
    }
    objs.sort((a, b) => b.z - a.z)

    const lights: Light[] = []
    const labels: { x: number; y: number; text: string; color: string }[] = []
    const leaf = mixc(mixc(LEAF.summer, LEAF.monsoon, this.rainAmt), LEAF.winter, this.fogAmt)

    for (const o of objs) {
      if (o.kind === 19 || o.kind === 20) {
        const rc = this.rails[o.a]
        if (rc) {
          this.drawRobSlice3D(
            ctx,
            rc,
            o.b,
            o.kind === 19 ? 'deck' : 'parapet',
            zNearWall,
            FAR,
            px,
            py,
            pyElev,
            focal,
            cx,
            camX,
            night,
            lights,
            H,
          )
        }
        continue
      }
      const s = focal / o.z
      const sx = cx + (o.x - camX) * s
      const objElev = o.kind === 10 ? this.robElevationAt(this.vehicles[o.a].z) : 0
      const sy = horizon + (camH - objElev) * s
      const neverCull = o.kind === 14 || o.kind === 16 || o.kind === 17 || o.kind === 18
      if (!neverCull && (sx < -s * 18 || sx > W + s * 18)) continue
      const fade = clamp(1 - (o.z - 320) / 240, 0, 1)
      if (fade <= 0) continue
      ctx.globalAlpha = fade
      ctx.save()
      ctx.translate(sx, sy)
      ctx.scale(s, s)
      switch (o.kind) {
        case 0:
          this.drawTree(ctx, leaf, o.a)
          break
        case 1:
          this.drawPalm(ctx, leaf)
          break
        case 2:
          this.drawStreetLight(ctx, o.b || 1, night, sx, sy, s, lights)
          break
        case 3:
          this.drawMilestone(ctx, o.a, s)
          break
        case 4:
          this.drawSign(ctx, o.a, s)
          break
        case 5:
          this.drawStall(ctx, o.a, s)
          break
        case 6: {
          this.drawNpc(ctx, o.a)
          if (o.z < 140) labels.push({ x: sx, y: sy - 2.2 * s, text: NPCS[o.a].name, color: NPCS[o.a].accent })
          break
        }
        case 7:
          this.drawBuilding3D(ctx, o.x, o.a, o.b, s, night, sx, sy, lights)
          break
        case 8:
          this.drawShop3D(ctx, 'grocery', o.x, o.a, o.b, s, night, sx, sy, lights)
          break
        case 9:
          this.drawShop3D(ctx, 'stationary', o.x, o.a, o.b, s, night, sx, sy, lights)
          break
        case 11: {
          const ped = peds[o.a]
          if (ped) this.drawPedestrian(ctx, ped.seed, ped.role, ped.dir, ped.cycle, ped.side)
          break
        }
        case 12:
          this.drawFuelStation3D(ctx, o.x, s, night, sx, sy, lights)
          if (o.z < 170) labels.push({ x: sx + 1.5 * s, y: sy - 5.9 * s, text: '⛽ DIESEL & PETROL PUMP', color: '#f59e0b' })
          break
        case 13:
          this.drawZebraSign(ctx, night, sx, sy, s, lights)
          break
        case 14:
          this.drawOverbridge3D(ctx, o.a, s, night, sx, sy, lights)
          break
        case 15:
          this.drawBranchSign(ctx, o.a, s)
          break
        case 16: {
          const rc = this.rails[o.a]
          if (rc) this.drawRailwayGate3D(ctx, rc, o.b === 0, s, night, sx, sy, lights)
          break
        }
        case 17: {
          const rc = this.rails[o.a]
          if (rc) this.drawTrain3D(ctx, rc, s, night)
          break
        }
        case 18: {
          const rc = this.rails[o.a]
          if (rc) this.drawRobGantry(ctx, rc, s, night, sx, sy, lights)
          break
        }
        case 10: {
          const v = this.vehicles[o.a]
          this.drawVehicle(ctx, v, s, night)
          const isFront = v.v < 0
          const ly = isFront ? -1.0 : -1.15
          const spread = v.kind === 'car' || v.kind === 'ocar' ? 0.75 : v.kind === 'auto' ? 0.5 : 1.0
          for (const side of [-1, 1]) {
            lights.push({
              x: sx + side * spread * s,
              y: sy + ly * s,
              r: clamp(s * (isFront ? 0.55 : 0.34), 3, isFront ? 22 : 14),
              c: isFront ? '255,246,214' : '255,45,35',
              a: isFront ? 0.65 : 0.55,
            })
          }
          if (v.blinkDir !== 0 && Math.sin(this.frame * 0.38 + v.seed) > 0) {
            lights.push({
              x: sx + v.blinkDir * (spread + 0.14) * s,
              y: sy + (ly - 0.08) * s,
              r: clamp(s * 0.42, 3, 16),
              c: '255,175,20',
              a: 0.65,
            })
          }
          break
        }
      }
      ctx.restore()
    }
    ctx.globalAlpha = 1

    if (this.fogAmt > 0.02) {
      const fogCol = mixc([235, 238, 242], [70, 76, 96], night)
      const fg = ctx.createLinearGradient(0, horizon - H * 0.2, 0, H)
      fg.addColorStop(0, css(fogCol, 0))
      fg.addColorStop(0.3, css(fogCol, 0.82 * this.fogAmt))
      fg.addColorStop(0.55, css(fogCol, 0.45 * this.fogAmt))
      fg.addColorStop(1, css(fogCol, 0.2 * this.fogAmt))
      ctx.fillStyle = fg
      ctx.fillRect(0, 0, W, H)
    }

    if (this.pov !== 'chase') {
      this.drawHood(ctx, night)
      for (const b of this.birds) this.drawBird(ctx, b)
    }

    // Balanced night grading: deeper midnight sky & hills, clearer street-lit highway visibility
    const dark = (1 - sky.light) * 0.58 + this.rainAmt * 0.1
    if (dark > 0.01) {
      const ng = ctx.createLinearGradient(0, 0, 0, H)
      ng.addColorStop(0, `rgba(4,8,26,${dark * 0.95})`)
      ng.addColorStop(0.45, `rgba(6,12,34,${dark * 0.88})`)
      ng.addColorStop(1, `rgba(8,14,32,${dark * 0.62})`)
      ctx.fillStyle = ng
      ctx.fillRect(0, 0, W, H)
    }
    if (sky.phase === 'sunset' || (this.time % 1 > 0.42 && this.time % 1 < 0.75)) {
      const warm = clamp(1 - Math.abs((this.time % 1) - 0.58) / 0.12, 0, 1)
      ctx.fillStyle = `rgba(255,110,40,${warm * 0.12})`
      ctx.fillRect(0, 0, W, H)
    }

    // Soft feathered truck headlights illuminating the asphalt (no sharp hard-edged triangles!)
    if (night > 0.12) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'

      const beamSteps =
        this.pov === 'chase'
          ? [
              { z: 13.5, rx: 3.1, ry: 0.75, a: 0.32 },
              { z: 22, rx: 4.6, ry: 1.15, a: 0.26 },
              { z: 38, rx: 6.4, ry: 1.65, a: 0.18 },
              { z: 62, rx: 8.5, ry: 2.1, a: 0.11 },
            ]
          : [
              { z: 8, rx: 4.0, ry: 0.95, a: 0.34 },
              { z: 16, rx: 5.2, ry: 1.25, a: 0.28 },
              { z: 30, rx: 6.8, ry: 1.6, a: 0.2 },
              { z: 54, rx: 8.8, ry: 2.0, a: 0.12 },
            ]

      for (const st of beamSteps) {
        const sc = focal / st.z
        const by = py(st.z)
        const bx = px(camX + this.steer * 0.9, st.z)
        const radX = Math.max(24, st.rx * sc)
        const radY = Math.max(10, st.ry * sc)
        const bg = ctx.createRadialGradient(bx, by, 0, bx, by, radX)
        bg.addColorStop(0, `rgba(255,246,214,${st.a * night})`)
        bg.addColorStop(0.45, `rgba(255,236,184,${st.a * 0.52 * night})`)
        bg.addColorStop(1, 'rgba(255,228,160,0)')
        ctx.fillStyle = bg
        ctx.save()
        ctx.translate(bx, by)
        ctx.scale(1, radY / radX)
        ctx.beginPath()
        ctx.arc(0, 0, radX, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Subtle twin headlamp source cores right in front of the truck nose
      const noseZ = this.pov === 'chase' ? 11.2 : zNear + 0.8
      const noseY = this.pov === 'chase' ? py(noseZ) : this.hoodEdge(cx) + 12
      for (const side of [-1, 1]) {
        const sxBeam = this.pov === 'chase' ? px(camX + side * 0.95, noseZ) : cx + side * W * 0.26
        const sr = this.pov === 'chase' ? W * 0.055 : W * 0.14
        const sg = ctx.createRadialGradient(sxBeam, noseY, 0, sxBeam, noseY, sr)
        sg.addColorStop(0, `rgba(255,250,225,${0.26 * night})`)
        sg.addColorStop(0.5, `rgba(255,238,185,${0.1 * night})`)
        sg.addColorStop(1, 'rgba(255,230,165,0)')
        ctx.fillStyle = sg
        ctx.beginPath()
        ctx.arc(sxBeam, noseY, sr, 0, Math.PI * 2)
        ctx.fill()
      }

      // Crisp 3-stop optical bloom for street lamps, car headlights, shop signs & windows (zero whiteout blobs!)
      for (const l of lights) {
        const r = clamp(l.r * (1.7 + night * 0.75), 4, 68)
        const alpha = (l.a ?? 0.55) * night
        const rg = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r)
        rg.addColorStop(0, `rgba(${l.c},${Math.min(0.95, alpha * 1.25)})`)
        rg.addColorStop(0.26, `rgba(${l.c},${alpha * 0.42})`)
        rg.addColorStop(1, `rgba(${l.c},0)`)
        ctx.fillStyle = rg
        ctx.beginPath()
        ctx.arc(l.x, l.y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // Off-road / Kaccha dirt dust clouds & monsoon mud splashes
    if (this.dust.length > 0) {
      ctx.save()
      for (const p of this.dust) {
        const u = clamp(p.life / p.maxLife, 0, 1)
        const a = (1 - u) * (p.mud ? 0.55 : 0.42) * (1 - night * 0.45)
        const col = p.mud ? `rgba(74,52,34,${a})` : `rgba(196,158,112,${a})`
        const dg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r)
        dg.addColorStop(0, col)
        dg.addColorStop(1, 'rgba(160,120,80,0)')
        ctx.fillStyle = dg
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // Draw 3rd-Person Chase Truck projected onto the exact 3D flyover elevation & slope
    if (this.pov === 'chase') {
      const zChase = 6.0
      const chaseWorldZ = this.traveled + zChase
      const chaseElev = this.robElevationAt(chaseWorldZ)
      const chaseSlope = this.robSlopeAt(chaseWorldZ)
      const chaseGroundY = pyElev(zChase, chaseElev)
      this.drawChaseTruck(ctx, night, sky.light, chaseGroundY, chaseSlope)

      // If steering close to the flyover edge, draw closer foreground parapet slices (z < zChase) in front of truck
      if (this.isOnOrNearRob(chaseWorldZ, 12) && Math.abs(this.camX) > 4.2) {
        for (let i = 0; i < this.rails.length; i++) {
          const rc = this.rails[i]
          if (rc.type !== 'rob') continue
          const centerRel = rc.worldZ - this.traveled
          const step = 4
          for (let dz = ROB_HALF - step; dz >= -ROB_HALF; dz -= step) {
            const z0 = centerRel + dz
            const z1 = centerRel + dz + step
            if (z1 <= zNearWall || z0 >= zChase) continue
            this.drawRobSlice3D(ctx, rc, dz, 'parapet', zNearWall, zChase, px, py, pyElev, focal, cx, camX, night, lights, H)
          }
        }
      }
    }

    // Prominent Railway Gate / ROB Status Banner
    if (this.started && this.railBanner) {
      ctx.save()
      ctx.font = `900 ${Math.max(11, Math.min(15, H * 0.02))}px ui-sans-serif, system-ui, sans-serif`
      const text = this.railBanner
      const tw = ctx.measureText(text).width + 28
      const bx = W / 2
      const by = H * 0.19
      ctx.fillStyle = 'rgba(10,8,16,0.86)'
      ctx.beginPath()
      ctx.roundRect(bx - tw / 2, by - 15, tw, 30, 15)
      ctx.fill()
      ctx.strokeStyle = this.railBannerColor
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = this.railBannerColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx, by + 0.5)
      ctx.restore()
    }

    // Subtle live Off-Road / Side Highway Branch indicator pill when off the main NH-19 asphalt
    if (this.started && this.surface !== 'highway' && this.surfaceLabel && !this.railBanner) {
      ctx.save()
      ctx.font = `800 ${Math.max(10, Math.min(13, H * 0.017))}px ui-sans-serif, system-ui, sans-serif`
      const text = this.surfaceLabel
      const tw = ctx.measureText(text).width + 22
      const bx = W / 2
      const by = H * 0.145
      const accent =
        this.surface === 'branch-paved'
          ? '#38bdf8'
          : this.surface === 'branch-dirt'
            ? '#f59e0b'
            : this.surface === 'offroad'
              ? '#fb923c'
              : '#a1a1aa'
      ctx.fillStyle = 'rgba(12,10,18,0.78)'
      ctx.beginPath()
      ctx.roundRect(bx - tw / 2, by - 12, tw, 24, 12)
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = accent
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, bx, by + 0.5)
      ctx.restore()
    }

    ctx.font = `600 ${Math.max(11, Math.min(14, H * 0.018))}px ui-sans-serif, system-ui`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const lb of labels) {
      const tw = ctx.measureText(lb.text).width + 16
      const y = Math.max(H * 0.2, lb.y - 14)
      ctx.fillStyle = 'rgba(14,10,22,0.75)'
      ctx.beginPath()
      ctx.roundRect(lb.x - tw / 2, y - 11, tw, 22, 11)
      ctx.fill()
      ctx.strokeStyle = lb.color
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.fillText(lb.text, lb.x, y + 1)
    }

    if (this.rainAmt > 0.02) {
      const top = this.pov === 'cabin' ? H * 0.08 : 0
      const bottom = this.pov === 'cabin' ? H * LAYOUT.hood : H
      ctx.strokeStyle = `rgba(210,220,240,${0.35 * this.rainAmt})`
      ctx.lineWidth = 1
      ctx.beginPath()
      const n = Math.round(this.streaks.length * this.rainAmt)
      const slant = 6 + this.steer * 8
      for (let i = 0; i < n; i++) {
        const s = this.streaks[i]
        const x = s.x * W
        const y = top + s.y * (bottom - top)
        const len = (10 + this.speed * 0.15) * s.l
        ctx.moveTo(x, y)
        ctx.lineTo(x - slant * s.l, y + len)
      }
      ctx.stroke()
      for (const d of this.drops) {
        ctx.fillStyle = 'rgba(220,235,255,0.18)'
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        ctx.fillRect(d.x - d.r * 0.35, d.y - d.r * 0.45, Math.max(1, d.r * 0.4), Math.max(1, d.r * 0.4))
      }
      if (this.pov === 'cabin' && this.rainAmt > 0.18) {
        const L = this.wiperLen()
        for (const [pxv, pyv] of this.wiperPivots()) {
          const tx = pxv + Math.cos(this.wiper) * L
          const ty = pyv - Math.sin(this.wiper) * L
          ctx.strokeStyle = '#18181b'
          ctx.lineCap = 'round'
          ctx.lineWidth = 5
          ctx.beginPath()
          ctx.moveTo(pxv, pyv)
          ctx.lineTo(tx, ty)
          ctx.stroke()
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.moveTo(pxv, pyv)
          ctx.lineTo(tx, ty)
          ctx.stroke()
        }
      }
    }

    // Filmic atmospheric horizon glow & subtle edge vignette
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.75)
    vig.addColorStop(0, 'rgba(0,0,0,0)')
    vig.addColorStop(1, `rgba(8,6,14,${0.26 + night * 0.22})`)
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, W, H)
  }

  private drawClouds3D(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    horizon: number,
    cx: number,
    focal: number,
    camX: number,
    camH: number,
    skyBot: RGB,
    night: number,
    sunsetAmt: number,
    sunX: number,
    sunY: number,
  ) {
    const cloudCount = 16 + Math.round(this.rainAmt * 8)
    const zMin = 150
    const zMax = 2150
    const zSpan = zMax - zMin
    const xSpan = 2400

    type Cloud3D = {
      i: number
      wx: number
      wy: number
      wz: number
      scale3D: number
      seed: number
    }

    const list: Cloud3D[] = []
    for (let i = 0; i < cloudCount; i++) {
      const seed = hash(i * 7.13 + 2.9)
      const windSpeed = 3.5 + hash(i * 3.7) * 5.5
      // Advance in 3D Z as truck drives forward + gentle wind drift
      const rawZ = hash(i * 5.31) * zSpan - this.traveled * 0.62 - this.frame * 0.04 * windSpeed
      const wz = (((rawZ % zSpan) + zSpan) % zSpan) + zMin
      // Wide lateral sky distribution + gentle crosswind drift
      const rawX = (hash(i * 11.7) - 0.5) * xSpan + this.frame * 0.16 * (i % 2 === 0 ? 1 : -0.7)
      const wx = (((rawX + xSpan / 2) % xSpan) + xSpan) % xSpan - xSpan / 2
      // High 3D altitude above the highway
      const wy = 115 + hash(i * 19.3) * 145
      const scale3D = 85 + hash(i * 23.1) * 95
      list.push({ i, wx, wy, wz, scale3D, seed })
    }

    // Back-to-front 3D depth sorting
    list.sort((a, b) => b.wz - a.wz)

    // Base day/sunset/night/monsoon cloud colors
    const dayLit: RGB = [255, 253, 248]
    const dayMid: RGB = [232, 239, 248]
    const dayShade: RGB = [176, 194, 218]

    const sunsetLit: RGB = [255, 215, 165]
    const sunsetMid: RGB = [236, 168, 138]
    const sunsetShade: RGB = [142, 106, 138]

    const nightLit: RGB = [96, 108, 142]
    const nightMid: RGB = [52, 60, 88]
    const nightShade: RGB = [24, 28, 46]

    let litBase = mixc(dayLit, sunsetLit, sunsetAmt * 0.85)
    let midBase = mixc(dayMid, sunsetMid, sunsetAmt * 0.85)
    let shadeBase = mixc(dayShade, sunsetShade, sunsetAmt * 0.85)

    litBase = mixc(litBase, nightLit, night)
    midBase = mixc(midBase, nightMid, night)
    shadeBase = mixc(shadeBase, nightShade, night)

    // Heavy monsoon storm cloud darkening
    litBase = mixc(litBase, [156, 164, 178], this.rainAmt * 0.85)
    midBase = mixc(midBase, [108, 116, 130], this.rainAmt * 0.88)
    shadeBase = mixc(shadeBase, [58, 64, 76], this.rainAmt * 0.92)

    ctx.save()
    // Clip clouds strictly above the horizon so they never bleed below distant hills
    ctx.beginPath()
    ctx.rect(0, 0, W, horizon + 4)
    ctx.clip()

    for (const c of list) {
      const s = focal / c.wz
      const sx = cx + ((c.wx - camX * 1.45) * s)
      // Perspective sky height + subtle earth/sky curvature so far clouds sit naturally on the horizon
      const curveDrop = (c.wz / zMax) * (c.wz / zMax) * H * 0.035
      const sy = horizon - (c.wy - camH) * s + curveDrop

      const rad = c.scale3D * s
      if (sx + rad * 2.2 < 0 || sx - rad * 2.2 > W || sy - rad * 1.5 > horizon || sy + rad * 1.2 < -80) {
        continue
      }

      // Smooth fade at extreme horizon & when passing directly overhead out of windshield
      const farFade = clamp((zMax - c.wz) / 420, 0, 1)
      const nearFade = clamp((c.wz - zMin) / 110, 0, 1)
      const alpha = farFade * nearFade * (0.72 + this.rainAmt * 0.22) * (1 - this.fogAmt * 0.45)
      if (alpha < 0.02) continue

      // Aerial perspective haze blend into horizon sky color
      const haze = clamp((c.wz - 750) / 1400, 0, 0.72)
      const cLit = mixc(litBase, skyBot, haze)
      const cMid = mixc(midBase, skyBot, haze)
      const cShade = mixc(shadeBase, skyBot, haze)

      // Directional sun offset so the side facing the sun glows brighter
      const toSunX = clamp((sunX - sx) / Math.max(200, W * 0.5), -1, 1)
      const toSunY = clamp((sunY - sy) / Math.max(120, H * 0.35), -1, 1)

      // Deterministic 8-lobe 3D cumulus puff cluster (underside -> mid-body -> sunlit crown)
      const puffs: { dx: number; dy: number; r: number; tier: 'shade' | 'mid' | 'lit' }[] = [
        { dx: -0.78, dy: 0.22, r: 0.58, tier: 'shade' },
        { dx: 0.0, dy: 0.26, r: 0.68, tier: 'shade' },
        { dx: 0.82, dy: 0.2, r: 0.56, tier: 'shade' },
        { dx: -0.52, dy: 0.02, r: 0.64, tier: 'mid' },
        { dx: 0.48, dy: 0.04, r: 0.62, tier: 'mid' },
        { dx: -0.18 + toSunX * 0.14, dy: -0.22 + toSunY * 0.08, r: 0.66, tier: 'lit' },
        { dx: 0.28 + toSunX * 0.16, dy: -0.14 + toSunY * 0.08, r: 0.54, tier: 'lit' },
        { dx: -0.62 + toSunX * 0.12, dy: -0.08 + toSunY * 0.06, r: 0.46, tier: 'lit' },
      ]

      for (let p = 0; p < puffs.length; p++) {
        const pf = puffs[p]
        const jitterX = (hash(c.seed * 31 + p * 7) - 0.5) * 0.24
        const jitterY = (hash(c.seed * 47 + p * 11) - 0.5) * 0.14
        const px = sx + (pf.dx + jitterX) * rad * 1.35
        const py = sy + (pf.dy + jitterY) * rad * 0.68
        const pr = pf.r * rad * (0.92 + hash(c.seed * 19 + p) * 0.22)

        const coreCol = pf.tier === 'lit' ? cLit : pf.tier === 'mid' ? cMid : cShade
        const edgeCol = pf.tier === 'lit' ? cMid : cShade

        // Soft volumetric radial puff (feathered alpha prevents any flat "sticker on glass" look)
        const grad = ctx.createRadialGradient(
          px + toSunX * pr * 0.22,
          py - pr * 0.24 + toSunY * pr * 0.15,
          pr * 0.08,
          px,
          py,
          pr,
        )
        grad.addColorStop(0, css(coreCol, alpha * 0.92))
        grad.addColorStop(0.58, css(edgeCol, alpha * 0.68))
        grad.addColorStop(1, css(edgeCol, 0))

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.ellipse(px, py, pr * 1.28, pr * 0.82, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    ctx.restore()
  }

  private drawHood(ctx: CanvasRenderingContext2D, night: number) {
    const W = this.w
    const H = this.h
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, this.hoodEdge(x))
    ctx.lineTo(W, this.hoodEdge(W))
    ctx.lineTo(W, H)
    ctx.closePath()
    const top = this.hoodEdge(W / 2)
    const hoodBottom = this.pov === 'hood' ? H : H * LAYOUT.dash
    const hg = ctx.createLinearGradient(0, top, 0, hoodBottom)
    hg.addColorStop(0, '#ef4444')
    hg.addColorStop(0.22, '#c8102e')
    hg.addColorStop(0.65, '#8a0a1e')
    hg.addColorStop(1, '#45040f')
    ctx.fillStyle = hg
    ctx.fill()
    // Glossy metallic sky reflection highlight across hood
    const sheen = ctx.createLinearGradient(W * 0.2, top, W * 0.8, top + H * 0.08)
    sheen.addColorStop(0, 'rgba(255,255,255,0)')
    sheen.addColorStop(0.45, `rgba(255,255,255,${0.22 - night * 0.14})`)
    sheen.addColorStop(0.55, `rgba(255,240,200,${0.12 - night * 0.08})`)
    sheen.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = sheen
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#ffc93c'
    ctx.beginPath()
    for (let x = 0; x <= W; x += 20) {
      const y = this.hoodEdge(x) + H * 0.012
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.strokeStyle = '#10a39a'
    ctx.beginPath()
    for (let x = 0; x <= W; x += 20) {
      const y = this.hoodEdge(x) + H * 0.022
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let x = W * 0.1; x <= W * 0.9; x += 20) {
      const y = this.hoodEdge(x) + 1.5
      if (x === W * 0.1) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    const mx = W / 2
    const my = top + H * 0.035
    ctx.fillStyle = night > 0.4 ? '#ffe9a8' : '#d9d9de'
    ctx.beginPath()
    ctx.ellipse(mx, my, H * 0.018, H * 0.011, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c8102e'
    ctx.beginPath()
    ctx.ellipse(mx, my, H * 0.01, H * 0.006, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  private drawBird(ctx: CanvasRenderingContext2D, b: Bird) {
    const size = clamp(this.h * 0.028, 12, 26)
    const palette = [
      ['#1b1b22', '#4a4a55', '#2a2a2a'],
      ['#8a5a3a', '#e0c19a', '#e8a33c'],
      ['#2fbf4a', '#8be39a', '#e5322d'],
    ][b.kind]
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.scale(b.flip, 1)
    const flying = b.state !== 'perch'
    const flap = flying ? Math.sin(b.t * 28) : 0
    const peck = !flying && Math.sin(b.t * 2.3 + b.fx * 10) > 0.92 ? size * 0.12 : 0
    if (!flying) {
      ctx.strokeStyle = '#e8a33c'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(-size * 0.1, -size * 0.25)
      ctx.lineTo(-size * 0.12, 0)
      ctx.moveTo(size * 0.1, -size * 0.25)
      ctx.lineTo(size * 0.12, 0)
      ctx.stroke()
    }
    const by = flying ? 0 : -size * 0.5
    ctx.fillStyle = palette[0]
    ctx.beginPath()
    ctx.moveTo(-size * 0.45, by - size * 0.05)
    ctx.lineTo(-size * 0.95, by + size * 0.15)
    ctx.lineTo(-size * 0.4, by + size * 0.15)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, by, size * 0.52, size * 0.32, -0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = palette[1]
    ctx.beginPath()
    ctx.ellipse(size * 0.1, by + size * 0.1, size * 0.3, size * 0.16, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = palette[0]
    ctx.beginPath()
    ctx.arc(size * 0.45, by - size * 0.28 + peck, size * 0.24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = palette[2]
    ctx.beginPath()
    ctx.moveTo(size * 0.64, by - size * 0.32 + peck)
    ctx.lineTo(size * 0.9, by - size * 0.24 + peck)
    ctx.lineTo(size * 0.64, by - size * 0.18 + peck)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(size * 0.52, by - size * 0.33 + peck, size * 0.06, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.arc(size * 0.53, by - size * 0.33 + peck, size * 0.03, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = palette[0]
    ctx.beginPath()
    if (flying) {
      ctx.moveTo(-size * 0.2, by)
      ctx.lineTo(size * 0.2, by)
      ctx.lineTo(-size * 0.1, by - size * 0.9 * flap)
    } else {
      ctx.ellipse(-size * 0.08, by - size * 0.02, size * 0.34, size * 0.16, -0.3, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.restore()
  }

  private drawTree(ctx: CanvasRenderingContext2D, leaf: RGB, seed: number) {
    const hgt = 0.85 + seed * 0.65
    const sway = Math.sin(this.frame * 0.035 + seed * 12) * (0.1 + this.rainAmt * 0.22)
    // Grounded drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.beginPath()
    ctx.ellipse(0.4, -0.05, 2.2 * hgt, 0.35 * hgt, 0, 0, Math.PI * 2)
    ctx.fill()
    // 3D-shaded tapered trunk
    const tg = ctx.createLinearGradient(-0.32, 0, 0.32, 0)
    tg.addColorStop(0, '#784e2e')
    tg.addColorStop(0.55, '#54331b')
    tg.addColorStop(1, '#331d0e')
    ctx.fillStyle = tg
    ctx.beginPath()
    ctx.moveTo(-0.34, 0)
    ctx.lineTo(-0.2 + sway * 0.3, -2.9 * hgt)
    ctx.lineTo(0.22 + sway * 0.3, -2.9 * hgt)
    ctx.lineTo(0.34, 0)
    ctx.closePath()
    ctx.fill()
    // Deep canopy underside shadow
    ctx.fillStyle = css(mixc(leaf, [12, 24, 10], 0.45))
    ctx.beginPath()
    ctx.arc(0.15 + sway, -3.7 * hgt, 2.25 * hgt, 0, Math.PI * 2)
    ctx.arc(-1.3 + sway, -3.0 * hgt, 1.55 * hgt, 0, Math.PI * 2)
    ctx.arc(1.5 + sway, -3.1 * hgt, 1.65 * hgt, 0, Math.PI * 2)
    ctx.fill()
    // Midtone foliage clusters
    ctx.fillStyle = css(leaf)
    ctx.beginPath()
    ctx.arc(sway, -4.15 * hgt, 2.2 * hgt, 0, Math.PI * 2)
    ctx.arc(-1.45 * hgt + sway, -3.35 * hgt, 1.55 * hgt, 0, Math.PI * 2)
    ctx.arc(1.35 * hgt + sway, -3.5 * hgt, 1.6 * hgt, 0, Math.PI * 2)
    ctx.fill()
    // Sunlit top-left highlights
    ctx.fillStyle = css(mixc(leaf, [255, 250, 175], 0.28))
    ctx.beginPath()
    ctx.arc(-0.7 * hgt + sway, -4.85 * hgt, 1.2 * hgt, 0, Math.PI * 2)
    ctx.arc(0.55 * hgt + sway, -4.55 * hgt, 0.9 * hgt, 0, Math.PI * 2)
    ctx.fill()
  }

  private drawPalm(ctx: CanvasRenderingContext2D, leaf: RGB) {
    const sway = Math.sin(this.frame * 0.04) * (0.14 + this.rainAmt * 0.28)
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.beginPath()
    ctx.ellipse(0.3, -0.05, 1.8, 0.3, 0, 0, Math.PI * 2)
    ctx.fill()
    // Curved segmented trunk
    ctx.strokeStyle = '#5c3d22'
    ctx.lineWidth = 0.46
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(0.85, -4, 0.45 + sway, -8.2)
    ctx.stroke()
    ctx.strokeStyle = '#8b623d'
    ctx.lineWidth = 0.16
    ctx.beginPath()
    ctx.moveTo(-0.08, 0)
    ctx.quadraticCurveTo(0.75, -4, 0.35 + sway, -8.2)
    ctx.stroke()
    // Coconuts cluster
    ctx.fillStyle = '#4a2e14'
    ctx.beginPath()
    ctx.arc(0.35 + sway, -7.9, 0.22, 0, Math.PI * 2)
    ctx.arc(0.62 + sway, -7.85, 0.22, 0, Math.PI * 2)
    ctx.fill()
    // Layered arched palm fronds
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      ctx.strokeStyle = i % 2 === 0 ? css(leaf) : css(mixc(leaf, [220, 240, 120], 0.22))
      ctx.lineWidth = 0.36
      ctx.beginPath()
      ctx.moveTo(0.45 + sway, -8.2)
      ctx.quadraticCurveTo(
        0.45 + sway + Math.cos(a) * 1.9,
        -9.1 + Math.sin(a) * 0.5,
        0.45 + sway + Math.cos(a) * 3.3,
        -7.2 + Math.abs(Math.sin(a)) * 0.7,
      )
      ctx.stroke()
    }
  }

  private drawStreetLight(
    ctx: CanvasRenderingContext2D,
    side: number,
    night: number,
    sx: number,
    sy: number,
    s: number,
    lights: Light[],
  ) {
    const dir = -side // Arm curves inward toward the highway lanes
    const h = 9.2
    const armX = dir * 2.75
    const armY = -h - 0.15

    // Concrete foundation pedestal + yellow/black highway safety stripes
    ctx.fillStyle = '#475569'
    ctx.fillRect(-0.26, -0.55, 0.52, 0.55)
    ctx.fillStyle = '#facc15'
    ctx.fillRect(-0.18, -1.6, 0.36, 1.05)
    ctx.fillStyle = '#18181b'
    ctx.fillRect(-0.18, -1.35, 0.36, 0.24)
    ctx.fillRect(-0.18, -0.88, 0.36, 0.24)

    // Tapered metallic galvanized steel pole
    const pg = ctx.createLinearGradient(-0.14, 0, 0.14, 0)
    pg.addColorStop(0, '#cbd5e1')
    pg.addColorStop(0.55, '#64748b')
    pg.addColorStop(1, '#334155')
    ctx.fillStyle = pg
    ctx.beginPath()
    ctx.moveTo(-0.16, -1.55)
    ctx.lineTo(-0.08, -h)
    ctx.lineTo(0.08, -h)
    ctx.lineTo(0.16, -1.55)
    ctx.closePath()
    ctx.fill()

    // Curved cantilever lamp arm reaching over the highway
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 0.13
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, -h + 0.3)
    ctx.quadraticCurveTo(dir * 0.45, -h - 0.48, armX, armY)
    ctx.stroke()

    // Modern LED Street Light Fixture Housing
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.roundRect(armX - 0.46, armY - 0.14, 0.92, 0.22, 0.06)
    ctx.fill()

    // Glowing LED Lamp Panel + Soft Volumetric Downward Cone at Dusk/Night
    if (night > 0.12) {
      // Soft atmospheric light cone descending toward asphalt
      const coneG = ctx.createLinearGradient(armX, armY + 0.08, armX + dir * 0.4, -0.3)
      coneG.addColorStop(0, `rgba(255,232,165,${0.26 * night})`)
      coneG.addColorStop(0.45, `rgba(255,216,130,${0.1 * night})`)
      coneG.addColorStop(1, 'rgba(255,200,100,0)')
      ctx.fillStyle = coneG
      ctx.beginPath()
      ctx.moveTo(armX - 0.35, armY + 0.08)
      ctx.lineTo(armX + 0.35, armY + 0.08)
      ctx.lineTo(armX + dir * 0.4 + 3.4, 0)
      ctx.lineTo(armX + dir * 0.4 - 2.6, 0)
      ctx.closePath()
      ctx.fill()

      // Bright glowing LED lamp lens
      ctx.fillStyle = '#fffbeb'
      ctx.beginPath()
      ctx.ellipse(armX, armY + 0.09, 0.36, 0.09, 0, 0, Math.PI * 2)
      ctx.fill()

      if (s > 1.8) {
        lights.push({
          x: sx + armX * s,
          y: sy + (armY + 0.1) * s,
          r: clamp(s * 0.95, 5, 34),
          c: '255,228,158',
          a: 0.72,
        })
      }
    } else {
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(armX - 0.32, armY + 0.04, 0.64, 0.06)
    }
  }

  private drawRailwayGate3D(
    ctx: CanvasRenderingContext2D,
    rc: RailCrossing,
    isNear: boolean,
    s: number,
    night: number,
    sx: number,
    sy: number,
    lights: Light[],
  ) {
    const close = rc.gateClose // 0 = open upright, 1 = closed horizontally across road
    const flash = Math.sin(this.frame * 0.32) > 0
    const warningOn = rc.state !== 'open'

    // Yellow & red Indian Railways Gateman Cabin on the left side (near gate only)
    if (isNear) {
      const cxCab = -11.4
      ctx.fillStyle = 'rgba(0,0,0,0.38)'
      ctx.beginPath()
      ctx.ellipse(cxCab, 0.05, 2.2, 0.45, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fde047'
      ctx.fillRect(cxCab - 1.7, -3.1, 3.4, 3.1)
      ctx.fillStyle = '#dc2626'
      ctx.fillRect(cxCab - 1.7, -1.05, 3.4, 1.05)
      ctx.fillStyle = '#475569'
      ctx.fillRect(cxCab - 1.95, -3.35, 3.9, 0.3)
      // Cabin window
      ctx.fillStyle = night > 0.2 ? '#fef9c3' : '#1e293b'
      ctx.fillRect(cxCab - 1.1, -2.55, 2.2, 1.05)
      ctx.strokeStyle = '#78350f'
      ctx.lineWidth = 0.07
      ctx.strokeRect(cxCab - 1.1, -2.55, 2.2, 1.05)
      if (s > 2.4) {
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        textM(ctx, rc.name.split('•')[0].trim(), cxCab, -0.52, 0.26, s)
      }
      // Gateman standing outside holding red/green signal flag
      ctx.fillStyle = '#1e3a8a'
      ctx.fillRect(-9.2, -0.82, 0.16, 0.82)
      ctx.fillRect(-9.0, -0.82, 0.16, 0.82)
      ctx.fillStyle = '#f97316'
      ctx.fillRect(-9.24, -1.45, 0.44, 0.68)
      ctx.fillStyle = '#d69e72'
      ctx.beginPath()
      ctx.arc(-9.02, -1.62, 0.16, 0, Math.PI * 2)
      ctx.fill()
      // Signal flag (Red when closed, Green when open)
      ctx.strokeStyle = '#e5e7eb'
      ctx.lineWidth = 0.05
      ctx.beginPath()
      ctx.moveTo(-8.78, -1.3)
      ctx.lineTo(-8.35, -2.0)
      ctx.stroke()
      ctx.fillStyle = warningOn ? '#ef4444' : '#22c55e'
      ctx.fillRect(-8.35, -2.0, 0.55, 0.36)
    }

    // Left & Right Motorized Gate Pedestals, Crossbuck X Signs, Flashing Red Lights & Boom Arms
    for (const side of [-1, 1]) {
      const pxPost = side * 7.85
      // Concrete & steel gate winch housing
      ctx.fillStyle = '#334155'
      ctx.fillRect(pxPost - 0.38, -1.4, 0.76, 1.4)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(pxPost - 0.32, -1.2, 0.64, 0.9)
      ctx.fillStyle = '#18181b'
      ctx.fillRect(pxPost - 0.32, -0.88, 0.64, 0.24)

      // Tall Crossbuck Signal Pole with Alternating Flashing Red Lamps
      const sigX = side * 8.65
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(sigX - 0.09, -4.3, 0.18, 4.3)
      ctx.fillStyle = '#18181b'
      for (let y = -0.6; y > -3.8; y -= 0.75) ctx.fillRect(sigX - 0.09, y, 0.18, 0.3)

      // St. Andrew's Crossbuck X Sign
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 0.24
      ctx.beginPath()
      ctx.moveTo(sigX - 0.68, -4.15)
      ctx.lineTo(sigX + 0.68, -3.25)
      ctx.moveTo(sigX + 0.68, -4.15)
      ctx.lineTo(sigX - 0.68, -3.25)
      ctx.stroke()
      ctx.strokeStyle = '#dc2626'
      ctx.lineWidth = 0.08
      ctx.stroke()

      // Twin Red Railway Warning Lights (alternating left/right flash)
      ctx.fillStyle = '#18181b'
      ctx.fillRect(sigX - 0.62, -3.02, 1.24, 0.4)
      const leftLit = warningOn && flash
      const rightLit = warningOn && !flash
      ctx.fillStyle = leftLit ? '#ff2424' : '#450a0a'
      ctx.beginPath()
      ctx.arc(sigX - 0.32, -2.82, 0.14, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = rightLit ? '#ff2424' : '#450a0a'
      ctx.beginPath()
      ctx.arc(sigX + 0.32, -2.82, 0.14, 0, Math.PI * 2)
      ctx.fill()

      if (warningOn && s > 2.0) {
        const litX = sigX + (leftLit ? -0.32 : 0.32)
        lights.push({ x: sx + litX * s, y: sy - 2.82 * s, r: clamp(s * 0.9, 5, 32), c: '255,40,35', a: 0.85 })
      }

      // Rotating Yellow & Black Striped Boom Barrier Arm spanning halfway across the road (7.6m)
      ctx.save()
      ctx.translate(pxPost, -1.18)
      // When close = 1 -> angle = 0 (horizontal across road); when close = 0 -> tilted 82° upright
      const angle = (1 - close) * (Math.PI * 0.45) * side
      ctx.rotate(angle)
      const dirIn = -side
      const armLen = 7.75
      // Counterweight tail on outer side
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(-dirIn * 0.1, -0.18, -dirIn * 1.15, 0.36)
      // Main striped boom beam
      const stripes = 11
      const segW = armLen / stripes
      for (let k = 0; k < stripes; k++) {
        ctx.fillStyle = k % 2 === 0 ? '#facc15' : '#18181b'
        const x0 = dirIn * k * segW
        ctx.fillRect(Math.min(x0, x0 + dirIn * segW), -0.13, segW + 0.02, 0.26)
      }
      // Red/white safety hanging skirt under boom arm
      if (close > 0.3) {
        ctx.strokeStyle = 'rgba(239,68,68,0.8)'
        ctx.lineWidth = 0.045
        for (let k = 1; k < stripes; k += 2) {
          const sxSkirt = dirIn * k * segW
          ctx.beginPath()
          ctx.moveTo(sxSkirt, 0.13)
          ctx.lineTo(sxSkirt, 0.72)
          ctx.stroke()
        }
      }
      // Center Red STOP disc & LEDs on the boom arm
      if (warningOn) {
        ctx.fillStyle = flash ? '#ff2424' : '#991b1b'
        ctx.beginPath()
        ctx.arc(dirIn * armLen * 0.52, 0, 0.3, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 0.05
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  private drawTrain3D(ctx: CanvasRenderingContext2D, rc: RailCrossing, s: number, night: number) {
    const dir = rc.dir // 1 = moving left-to-right (loco nose on right), -1 = moving right-to-left (loco nose on left)
    const isRaj = rc.trainStyle === 'rajdhani'
    const coachCount = 7
    const locoLen = 15.5
    const coachLen = 11.2
    const gap = 0.5
    const trainH = 3.95

    ctx.save()
    // Flip horizontally if moving right-to-left so we draw nose at x = 0 and coaches trailing to negative X
    ctx.scale(dir, 1)

    // Long grounded shadow under entire train
    ctx.fillStyle = 'rgba(0,0,0,0.48)'
    ctx.fillRect(-TRAIN_LEN, -0.1, TRAIN_LEN + 0.6, 0.28)

    // ===== 1. INDIAN RAILWAYS WAP-7 / WDP-4 EXPRESS LOCOMOTIVE (x from -locoLen to 0) =====
    // Steel wheel bogies & chassis
    ctx.fillStyle = '#18181b'
    ctx.fillRect(-locoLen + 0.5, -0.78, locoLen - 1.0, 0.5)
    for (const wx of [-13.2, -11.6, -10.0, -4.6, -3.0, -1.4]) {
      ctx.fillStyle = '#09090b'
      ctx.beginPath()
      ctx.arc(wx, -0.36, 0.38, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#64748b'
      ctx.beginPath()
      ctx.arc(wx, -0.36, 0.16, 0, Math.PI * 2)
      ctx.fill()
    }
    // Front red/yellow cowcatcher (cattle guard)
    ctx.fillStyle = '#dc2626'
    ctx.beginPath()
    ctx.moveTo(-0.6, -0.82)
    ctx.lineTo(0.45, -0.22)
    ctx.lineTo(-0.6, -0.22)
    ctx.closePath()
    ctx.fill()

    // Main WAP-7 Locomotive Body (White/Light Grey with Red & Yellow Livery Band)
    const locoG = ctx.createLinearGradient(0, -trainH, 0, -0.78)
    locoG.addColorStop(0, isRaj ? '#f8fafc' : '#e2e8f0')
    locoG.addColorStop(0.55, isRaj ? '#e2e8f0' : '#cbd5e1')
    locoG.addColorStop(1, '#94a3b8')
    ctx.fillStyle = locoG
    ctx.beginPath()
    ctx.moveTo(-locoLen, -0.78)
    ctx.lineTo(-locoLen, -trainH)
    ctx.lineTo(-1.8, -trainH)
    ctx.lineTo(0.15, -2.55)
    ctx.lineTo(0.2, -0.78)
    ctx.closePath()
    ctx.fill()

    // Iconic Red & Yellow Indian Railways Waist Stripe
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(-locoLen, -2.15, locoLen + 0.12, 0.52)
    ctx.fillStyle = '#facc15'
    ctx.fillRect(-locoLen, -1.65, locoLen + 0.12, 0.14)

    // Roof Pantograph & Overhead Equipment Insulators
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 0.09
    ctx.beginPath()
    ctx.moveTo(-11.5, -trainH)
    ctx.lineTo(-10.6, -trainH - 0.85)
    ctx.lineTo(-11.8, -trainH - 1.35)
    ctx.moveTo(-12.5, -trainH - 1.35)
    ctx.lineTo(-11.1, -trainH - 1.35)
    ctx.stroke()

    // Driver Cab Windshield & Side Louvres
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.moveTo(-2.4, -3.5)
    ctx.lineTo(-1.25, -3.5)
    ctx.lineTo(-0.4, -2.45)
    ctx.lineTo(-2.4, -2.45)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#475569'
    for (let lx = -13.5; lx < -4.2; lx += 1.2) ctx.fillRect(lx, -3.25, 0.85, 0.85)

    // Bright Glowing Locomotive Headlight + Forward Cone Beam
    ctx.fillStyle = '#fffbeb'
    ctx.beginPath()
    ctx.arc(0.05, -2.7, 0.24, 0, Math.PI * 2)
    ctx.fill()
    const beamG = ctx.createLinearGradient(0.1, -2.7, 14, -2.1)
    beamG.addColorStop(0, `rgba(255,248,205,${night > 0.2 ? 0.65 : 0.25})`)
    beamG.addColorStop(1, 'rgba(255,248,205,0)')
    ctx.fillStyle = beamG
    ctx.beginPath()
    ctx.moveTo(0.1, -2.9)
    ctx.lineTo(14, -4.4)
    ctx.lineTo(14, -0.3)
    ctx.lineTo(0.1, -2.5)
    ctx.closePath()
    ctx.fill()

    if (s > 2.2) {
      ctx.save()
      ctx.scale(dir, 1) // keep text un-mirrored
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      textM(ctx, 'INDIAN RAILWAYS • WAP-7', -7.5 * dir, -1.9, 0.34, s)
      ctx.restore()
    }

    // ===== 2. 7 LHB RAJDHANI / BLUE ICF PASSENGER COACHES =====
    const bodyTop = isRaj ? '#dc2626' : '#1d4ed8'
    const bodyBot = isRaj ? '#991b1b' : '#1e3a8a'
    const stripeCol = isRaj ? '#e2e8f0' : '#93c5fd'

    for (let c = 0; c < coachCount; c++) {
      const cxEnd = -locoLen - gap - c * (coachLen + gap)
      const cxStart = cxEnd - coachLen

      // Black Accordion Vestibule Connector
      ctx.fillStyle = '#18181b'
      ctx.fillRect(cxEnd, -3.55, gap + 0.08, 2.75)

      // Coach Bogies & Wheels
      ctx.fillStyle = '#18181b'
      ctx.fillRect(cxStart + 0.4, -0.75, coachLen - 0.8, 0.42)
      for (const wx of [cxStart + 1.5, cxStart + 2.7, cxEnd - 2.7, cxEnd - 1.5]) {
        ctx.fillStyle = '#09090b'
        ctx.beginPath()
        ctx.arc(wx, -0.34, 0.34, 0, Math.PI * 2)
        ctx.fill()
      }

      // Main Coach Body with 3D Metallic Shading
      const cg = ctx.createLinearGradient(0, -trainH, 0, -0.75)
      cg.addColorStop(0, '#cbd5e1')
      cg.addColorStop(0.16, bodyTop)
      cg.addColorStop(0.75, bodyBot)
      cg.addColorStop(1, '#334155')
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.roundRect(cxStart, -trainH + 0.08, coachLen, trainH - 0.83, 0.14)
      ctx.fill()

      // Window Band Stripe
      ctx.fillStyle = stripeCol
      ctx.fillRect(cxStart + 0.08, -2.95, coachLen - 0.16, 1.02)

      // Entry Doors at Both Ends of Coach
      ctx.fillStyle = bodyBot
      ctx.fillRect(cxStart + 0.35, -3.3, 0.82, 2.48)
      ctx.fillRect(cxEnd - 1.17, -3.3, 0.82, 2.48)

      // Row of Passenger Windows (glowing warm yellow at dusk/night!)
      for (let wIdx = 0; wIdx < 7; wIdx++) {
        const wx = cxStart + 1.55 + wIdx * 1.18
        const lit = night > 0.22
        ctx.fillStyle = lit ? '#fef08a' : '#1e293b'
        ctx.beginPath()
        ctx.roundRect(wx, -2.8, 0.86, 0.72, 0.08)
        ctx.fill()
        if (!lit) {
          ctx.fillStyle = 'rgba(255,255,255,0.22)'
          ctx.fillRect(wx + 0.1, -2.74, 0.24, 0.58)
        }
      }

      // Iconic Yellow 'X' Marking on the Tail of the Last Coach
      if (c === coachCount - 1) {
        ctx.strokeStyle = '#facc15'
        ctx.lineWidth = 0.18
        ctx.beginPath()
        ctx.moveTo(cxStart + 0.15, -3.1)
        ctx.lineTo(cxStart + 0.95, -1.2)
        ctx.moveTo(cxStart + 0.95, -3.1)
        ctx.lineTo(cxStart + 0.15, -1.2)
        ctx.stroke()
      }
    }

    ctx.restore()
  }

  private drawRobSlice3D(
    ctx: CanvasRenderingContext2D,
    rc: RailCrossing,
    dz: number,
    pass: 'deck' | 'parapet',
    zNearDeck: number,
    farZ: number,
    px: (x: number, z: number) => number,
    py: (z: number) => number,
    pyElev: (z: number, ey: number) => number,
    focal: number,
    cx: number,
    camX: number,
    night: number,
    lights: Light[],
    H: number,
  ) {
    const step = 4
    const centerRel = rc.worldZ - this.traveled
    let z0 = centerRel + dz
    let z1 = centerRel + dz + step
    if (z1 <= zNearDeck || z0 >= farZ) return
    const clippedNear = z0 < zNearDeck
    z0 = Math.max(z0, zNearDeck)
    z1 = Math.min(z1, farZ)
    if (z1 <= z0) return

    const e0 = this.robElevationAt(this.traveled + z0)
    const e1 = this.robElevationAt(this.traveled + z1)
    const y0 = pyElev(z0, e0)
    const y1 = pyElev(z1, e1)
    const yg0 = py(z0)
    const yg1 = py(z1)
    const midDz = dz + step * 0.5
    const sliceIdx = Math.round((dz + ROB_HALF) / step)
    const even = sliceIdx % 2 === 0
    const y0Pad = clippedNear ? Math.max(y0, H + 2) : y0 + 0.8
    const pH = 1.18

    ctx.globalAlpha = 1

    if (pass === 'deck') {
      // 1. SOLID OCCLUDING DECK SUBSTRUCTURE / REINFORCED EARTH (RE) WALLS & BRIDGE BOX-GIRDERS
      const isOpenSpan = Math.abs(midDz) < 16
      const bot0 = isOpenSpan ? pyElev(z0, Math.max(0, e0 - 1.85)) : Math.max(yg0, y0)
      const bot1 = isOpenSpan ? pyElev(z1, Math.max(0, e1 - 1.85)) : Math.max(yg1, y1)

      ctx.fillStyle = isOpenSpan ? '#1e293b' : '#334155'
      ctx.beginPath()
      ctx.moveTo(px(-8.98, z0), y0)
      ctx.lineTo(px(8.98, z0), y0)
      ctx.lineTo(px(8.98, z1), y1)
      ctx.lineTo(px(-8.98, z1), y1)
      ctx.closePath()
      ctx.fill()

      // Left & Right Concrete Exterior Fascia / RE Retaining Wall Panels
      if (e0 > 0.08 || e1 > 0.08) {
        for (const side of [-1, 1]) {
          const wx = side * 8.95
          const wg = ctx.createLinearGradient(0, Math.min(y0, y1), 0, Math.max(bot0, bot1))
          if (isOpenSpan) {
            wg.addColorStop(0, '#94a3b8')
            wg.addColorStop(0.45, '#64748b')
            wg.addColorStop(1, '#334155')
          } else {
            wg.addColorStop(0, even ? '#cbd5e1' : '#94a3b8')
            wg.addColorStop(0.55, even ? '#94a3b8' : '#64748b')
            wg.addColorStop(1, '#475569')
          }
          ctx.fillStyle = wg
          ctx.beginPath()
          ctx.moveTo(px(wx, z0), y0)
          ctx.lineTo(px(wx, z1), y1)
          ctx.lineTo(px(wx, z1), bot1)
          ctx.lineTo(px(wx, z0), bot0)
          ctx.closePath()
          ctx.fill()

          ctx.strokeStyle = 'rgba(15,23,42,0.35)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(px(wx, z0), y0)
          ctx.lineTo(px(wx, z0), bot0)
          ctx.stroke()
        }

        // Solid front-facing concrete diaphragm under the deck edge so ground never shows through
        const maskBottom = clippedNear ? H + 4 : Math.max(bot0, y0 + 2)
        ctx.fillStyle = isOpenSpan ? '#273449' : '#3f4b5b'
        ctx.beginPath()
        ctx.moveTo(px(-8.98, z0), y0)
        ctx.lineTo(px(8.98, z0), y0)
        ctx.lineTo(px(8.98, z0), maskBottom)
        ctx.lineTo(px(-8.98, z0), maskBottom)
        ctx.closePath()
        ctx.fill()
      }

      // Heavy RCC Bridge Support Piers flanking the railway tracks at dz = -16 and dz = +12
      if (dz === -16 || dz === 12) {
        const zp = dz === -16 ? z0 : z1
        const ep = dz === -16 ? e0 : e1
        const yTopP = pyElev(zp, Math.max(0, ep - 1.5))
        const yBotP = py(zp)
        for (const pxPier of [-7.2, 0, 7.2]) {
          const pLeft = px(pxPier - 0.78, zp)
          const pRight = px(pxPier + 0.78, zp)
          const pg = ctx.createLinearGradient(pLeft, 0, pRight, 0)
          pg.addColorStop(0, '#cbd5e1')
          pg.addColorStop(0.5, '#64748b')
          pg.addColorStop(1, '#334155')
          ctx.fillStyle = pg
          ctx.fillRect(pLeft, yTopP, pRight - pLeft, Math.max(0, yBotP - yTopP))
        }
      }

      // 2. WIDE FLYOVER ASPHALT DECK (-8.55m to +8.55m with paved emergency shoulders)
      const deckNear: RGB = mixc([58, 62, 72], [38, 42, 52], this.rainAmt)
      const deckAlt: RGB = mixc([52, 56, 66], [34, 38, 48], this.rainAmt)
      ctx.fillStyle = css(even ? deckNear : deckAlt)
      ctx.beginPath()
      ctx.moveTo(px(-8.55, z0), y0Pad)
      ctx.lineTo(px(8.55, z0), y0Pad)
      ctx.lineTo(px(8.55, z1), y1)
      ctx.lineTo(px(-8.55, z1), y1)
      ctx.closePath()
      ctx.fill()

      // Subtle dark wheel tire tracks in all 4 lanes
      ctx.fillStyle = `rgba(0,0,0,${0.14 + this.rainAmt * 0.1})`
      ctx.beginPath()
      for (const lx of [-5.25, -1.75, 1.75, 5.25]) {
        ctx.moveTo(px(lx - 0.72, z0), y0Pad)
        ctx.lineTo(px(lx - 0.32, z0), y0Pad)
        ctx.lineTo(px(lx - 0.32, z1), y1)
        ctx.lineTo(px(lx - 0.72, z1), y1)
        ctx.closePath()
        ctx.moveTo(px(lx + 0.32, z0), y0Pad)
        ctx.lineTo(px(lx + 0.72, z0), y0Pad)
        ctx.lineTo(px(lx + 0.72, z1), y1)
        ctx.lineTo(px(lx + 0.32, z1), y1)
        ctx.closePath()
      }
      ctx.fill()

      // Metallic Steel Expansion Joints across the deck
      if (dz === -24 || dz === 20 || dz === -48 || dz === 44) {
        ctx.strokeStyle = '#94a3b8'
        ctx.lineWidth = Math.max(1.2, (focal / z0) * 0.12)
        ctx.beginPath()
        ctx.moveTo(px(-8.35, z0), y0)
        ctx.lineTo(px(8.35, z0), y0)
        ctx.stroke()
      }

      // Crisp White Outer Shoulder Lines (±7.25m) & Dashed Lane Dividers (±3.5m)
      ctx.fillStyle = 'rgba(248,250,252,0.9)'
      ctx.beginPath()
      for (const ex of [-7.35, 7.2]) {
        ctx.moveTo(px(ex, z0), y0Pad)
        ctx.lineTo(px(ex + 0.16, z0), y0Pad)
        ctx.lineTo(px(ex + 0.16, z1), y1)
        ctx.lineTo(px(ex, z1), y1)
        ctx.closePath()
      }
      if (even) {
        for (const lx of [-3.5, 3.5]) {
          ctx.moveTo(px(lx - 0.1, z0), y0Pad)
          ctx.lineTo(px(lx + 0.1, z0), y0Pad)
          ctx.lineTo(px(lx + 0.1, z1), y1)
          ctx.lineTo(px(lx - 0.1, z1), y1)
          ctx.closePath()
        }
      }
      ctx.fill()

      // 3. 3D RAISED CENTRAL CONCRETE MEDIAN CURB (Yellow & Black NHAI Stripes)
      const medH = 0.42
      const ym0 = pyElev(z0, e0 + medH)
      const ym1 = pyElev(z1, e1 + medH)
      const medCol = even ? '#facc15' : '#1e293b'
      const medTopCol = even ? '#fde047' : '#334155'
      ctx.fillStyle = medCol
      for (const side of [-1, 1]) {
        const mx = side * 0.34
        ctx.beginPath()
        ctx.moveTo(px(mx, z0), y0Pad)
        ctx.lineTo(px(mx, z1), y1)
        ctx.lineTo(px(mx, z1), ym1)
        ctx.lineTo(px(mx, z0), ym0)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = medTopCol
      ctx.beginPath()
      ctx.moveTo(px(-0.34, z0), ym0)
      ctx.lineTo(px(0.34, z0), ym0)
      ctx.lineTo(px(0.34, z1), ym1)
      ctx.lineTo(px(-0.34, z1), ym1)
      ctx.closePath()
      ctx.fill()
      return
    }

    // PASS === 'parapet': 4. MULTI-LAYERED 3D CONCRETE JERSEY CRASH BARRIERS + DOUBLE STEEL GUARDRAILS
    // Positioned at ±8.35m..±9.02m with full 1.1m shoulder clearance so trucks NEVER clip into walls!
    const kickH = 0.32
    const yk0 = pyElev(z0, e0 + kickH)
    const yk1 = pyElev(z1, e1 + kickH)
    const yp0 = pyElev(z0, e0 + pH)
    const yp1 = pyElev(z1, e1 + pH)
    const yr1_0 = pyElev(z0, e0 + pH + 0.3)
    const yr1_1 = pyElev(z1, e1 + pH + 0.3)
    const yr2_0 = pyElev(z0, e0 + pH + 0.58)
    const yr2_1 = pyElev(z1, e1 + pH + 0.58)

    for (const side of [-1, 1]) {
      const baseIn = side * 8.35
      const midIn = side * 8.52
      const topOut = side * 9.02

      // Lower sloped Jersey barrier kick face
      ctx.fillStyle = even ? '#64748b' : '#475569'
      ctx.beginPath()
      ctx.moveTo(px(baseIn, z0), y0Pad)
      ctx.lineTo(px(baseIn, z1), y1)
      ctx.lineTo(px(midIn, z1), yk1)
      ctx.lineTo(px(midIn, z0), yk0)
      ctx.closePath()
      ctx.fill()

      // Main upper Jersey parapet inner face
      ctx.fillStyle = even ? '#cbd5e1' : '#b8c4d4'
      ctx.beginPath()
      ctx.moveTo(px(midIn, z0), yk0)
      ctx.lineTo(px(midIn, z1), yk1)
      ctx.lineTo(px(midIn, z1), yp1)
      ctx.lineTo(px(midIn, z0), yp0)
      ctx.closePath()
      ctx.fill()

      // Vertical expansion seam line on concrete parapet
      ctx.strokeStyle = 'rgba(30,41,59,0.28)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(px(midIn, z0), y0)
      ctx.lineTo(px(midIn, z0), yp0)
      ctx.stroke()

      // Top parapet concrete coping cap
      ctx.fillStyle = '#e2e8f0'
      ctx.beginPath()
      ctx.moveTo(px(midIn, z0), yp0)
      ctx.lineTo(px(topOut, z0), yp0)
      ctx.lineTo(px(topOut, z1), yp1)
      ctx.lineTo(px(midIn, z1), yp1)
      ctx.closePath()
      ctx.fill()

      // Galvanized Steel Vertical Stanchion Posts + Double Horizontal Safety Rails atop parapet
      const railX = side * 8.74
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = Math.max(1.2, (focal / z0) * 0.08)
      ctx.beginPath()
      ctx.moveTo(px(railX, z0), yp0)
      ctx.lineTo(px(railX, z0), yr2_0)
      ctx.stroke()

      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = Math.max(1, (focal / z0) * 0.06)
      ctx.beginPath()
      ctx.moveTo(px(railX, z0), yr1_0)
      ctx.lineTo(px(railX, z1), yr1_1)
      ctx.moveTo(px(railX, z0), yr2_0)
      ctx.lineTo(px(railX, z1), yr2_1)
      ctx.stroke()

      // Reflective night delineators along inner parapet wall
      if (night > 0.18 && even) {
        const sc = focal / z0
        const r = clamp(sc * 0.08, 1.4, 3.6)
        ctx.fillStyle = side < 0 ? `rgba(248,113,113,${0.9 * night})` : `rgba(251,191,36,${0.9 * night})`
        ctx.fillRect(px(midIn, z0) - r, (yk0 + yp0) * 0.5 - r * 0.6, r * 2, r * 1.2)
      }
    }

    // 5. CURVED FLYOVER LED STREETLIGHTS MOUNTED ON PARAPET WALLS EVERY 24m
    if (dz === -48 || dz === -24 || dz === 0 || dz === 24 || dz === 48) {
      const sc = focal / z0
      const lampTopY = pyElev(z0, e0 + pH + 5.6)
      for (const side of [-1, 1]) {
        const postX = px(side * 8.76, z0)
        const armTipX = px(side * 6.2, z0)
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = Math.max(1.5, sc * 0.14)
        ctx.beginPath()
        ctx.moveTo(postX, yp0)
        ctx.lineTo(postX, lampTopY)
        ctx.lineTo(armTipX, lampTopY - sc * 0.12)
        ctx.stroke()

        ctx.fillStyle = '#1e293b'
        ctx.fillRect(armTipX - sc * 0.32, lampTopY - sc * 0.22, sc * 0.64, sc * 0.16)

        if (night > 0.12) {
          ctx.fillStyle = '#fffbeb'
          ctx.beginPath()
          ctx.arc(armTipX, lampTopY - sc * 0.06, Math.max(1.8, sc * 0.18), 0, Math.PI * 2)
          ctx.fill()

          ctx.save()
          ctx.globalCompositeOperation = 'screen'
          const poolX = px(side * 4.5, z0)
          const rx = Math.max(10, sc * 3.6)
          const ry = Math.max(4, sc * 0.95)
          const pg = ctx.createRadialGradient(poolX, y0, 0, poolX, y0, rx)
          pg.addColorStop(0, `rgba(255,228,155,${0.32 * night})`)
          pg.addColorStop(1, 'rgba(255,210,120,0)')
          ctx.fillStyle = pg
          ctx.translate(poolX, y0)
          ctx.scale(1, ry / rx)
          ctx.beginPath()
          ctx.arc(0, 0, rx, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()

          if (sc > 1.8) {
            lights.push({ x: armTipX, y: lampTopY - sc * 0.06, r: clamp(sc * 0.85, 5, 28), c: '255,232,168', a: 0.72 })
          }
        }
      }
    }
    void cx
    void camX
  }

  private drawRobGantry(
    ctx: CanvasRenderingContext2D,
    rc: RailCrossing,
    s: number,
    night: number,
    sx: number,
    sy: number,
    lights: Light[],
  ) {
    // Tall Steel Highway Overhead Arch Gantry right before the Railway Overbridge (ROB) ramp
    const h = 7.4
    for (const side of [-1, 1]) {
      const gx = side * 8.85
      ctx.fillStyle = '#94a3b8'
      ctx.fillRect(gx - 0.24, -h, 0.48, h)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(gx - 0.26, -1.5, 0.52, 1.1)
      ctx.fillStyle = '#18181b'
      ctx.fillRect(gx - 0.26, -1.1, 0.52, 0.26)
    }
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(-9.05, -h, 18.1, 0.45)

    // Large Green NHAI Directional Board announcing the Railway Overbridge (No Wait!)
    ctx.fillStyle = '#0f6a3c'
    ctx.beginPath()
    ctx.roundRect(-6.8, -h - 1.35, 13.6, 2.05, 0.18)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 0.1
    ctx.stroke()

    if (night > 0.18 && s > 1.8) {
      for (const lx of [-3.6, 3.6]) {
        lights.push({ x: sx + lx * s, y: sy - (h + 1.3) * s, r: clamp(s * 0.85, 5, 24), c: '255,250,220', a: 0.5 })
      }
    }

    if (s > 1.6) {
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      textM(ctx, rc.name, 0, -h - 0.62, 0.52, s)
      ctx.fillStyle = '#fde047'
      textM(ctx, '↑ FLYOVER OVER RAILWAY TRACKS • NO WAIT ↑', 0, -h + 0.16, 0.34, s)
    }
  }

  private drawOverbridge3D(
    ctx: CanvasRenderingContext2D,
    k: number,
    s: number,
    night: number,
    sx: number,
    sy: number,
    lights: Light[],
  ) {
    const span = 29
    const deckBot = -6.7
    const deckH = 1.45
    const deckTop = deckBot - deckH
    const railH = 0.85
    const pierX = 10.6 // Clear of main highway (-7.2..7.2) & shoulders, leaving wide span underneath!
    const depthShift = clamp(this.camX * 0.08, -1.2, 1.2)
    const depthY = -0.45

    // Sloped earthen highway embankments & concrete retaining wing walls at outer ends (±16..±29)
    for (const side of [-1, 1]) {
      const embG = ctx.createLinearGradient(0, deckBot, 0, 0)
      embG.addColorStop(0, '#64748b')
      embG.addColorStop(1, '#334155')
      ctx.fillStyle = embG
      ctx.beginPath()
      ctx.moveTo(side * 16.5, deckBot)
      ctx.lineTo(side * span, deckBot)
      ctx.lineTo(side * span, 0.2)
      ctx.lineTo(side * 18.2, 0.2)
      ctx.closePath()
      ctx.fill()
    }

    // Heavy Reinforced Concrete RCC Support Piers on Left & Right Outer Shoulders
    for (const side of [-1, 1]) {
      const px0 = side * pierX
      // Pier drop shadow on ground
      ctx.fillStyle = 'rgba(0,0,0,0.42)'
      ctx.beginPath()
      ctx.ellipse(px0, 0.05, 1.5, 0.35, 0, 0, Math.PI * 2)
      ctx.fill()

      // Concrete pier column with 3D cylindrical/fluted shading
      const pg = ctx.createLinearGradient(px0 - 0.85, 0, px0 + 0.85, 0)
      pg.addColorStop(0, '#cbd5e1')
      pg.addColorStop(0.5, '#94a3b8')
      pg.addColorStop(1, '#475569')
      ctx.fillStyle = pg
      ctx.fillRect(px0 - 0.8, deckBot + 0.55, 1.6, -(deckBot + 0.55))

      // Flared hammerhead pier cap supporting the bridge girders
      ctx.fillStyle = '#64748b'
      ctx.beginPath()
      ctx.moveTo(px0 - 1.75, deckBot)
      ctx.lineTo(px0 + 1.75, deckBot)
      ctx.lineTo(px0 + 0.95, deckBot + 0.72)
      ctx.lineTo(px0 - 0.95, deckBot + 0.72)
      ctx.closePath()
      ctx.fill()

      // Yellow & black reflective safety stripes around the pier base
      ctx.fillStyle = '#facc15'
      ctx.fillRect(px0 - 0.82, -1.8, 1.64, 1.35)
      ctx.fillStyle = '#18181b'
      ctx.fillRect(px0 - 0.82, -1.55, 1.64, 0.25)
      ctx.fillRect(px0 - 0.82, -1.0, 1.64, 0.25)
    }

    // 3D Underside Box-Girder Soffit (visible perspective depth underneath the deck)
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.moveTo(-span, deckBot)
    ctx.lineTo(span, deckBot)
    ctx.lineTo(span + depthShift, deckBot + depthY)
    ctx.lineTo(-span + depthShift, deckBot + depthY)
    ctx.closePath()
    ctx.fill()

    // Under-Bridge LED Soffit Lights illuminating the highway underneath at night
    for (const lx of [-5.2, 0, 5.2]) {
      ctx.fillStyle = night > 0.15 ? '#fef9c3' : '#64748b'
      ctx.fillRect(lx - 0.45, deckBot - 0.08, 0.9, 0.1)
      if (night > 0.15 && s > 2.0) {
        lights.push({ x: sx + lx * s, y: sy + deckBot * s, r: clamp(s * 1.15, 6, 36), c: '255,244,200', a: 0.55 })
      }
    }

    // Animated Side-Profile Vehicles Crossing on Top of the Overbridge Deck!
    const bridgeRoadY = deckTop - 0.04
    for (let v = 0; v < 3; v++) {
      const vDir = v % 2 === 0 ? 1 : -1
      const vSpd = 6.5 + hash(k * 7.1 + v * 13.3) * 5.5
      const rawX = ((this.frame * 0.016 * vSpd * vDir + hash(k * 3.9 + v * 19.7) * 56) % 56 + 56) % 56 - 28
      const isTruck = v === 0
      const vw = isTruck ? 4.4 : 2.6
      const vh = isTruck ? 1.85 : 0.98
      const col = isTruck ? '#ea580c' : v === 1 ? '#f8fafc' : '#38bdf8'

      // Wheels
      ctx.fillStyle = '#09090b'
      ctx.beginPath()
      ctx.arc(rawX - vw * 0.3, bridgeRoadY - 0.22, 0.25, 0, Math.PI * 2)
      ctx.arc(rawX + vw * 0.3, bridgeRoadY - 0.22, 0.25, 0, Math.PI * 2)
      ctx.fill()
      // Side profile body
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.roundRect(rawX - vw * 0.5, bridgeRoadY - vh - 0.2, vw, vh, 0.14)
      ctx.fill()
      // Cabin window
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(rawX + (vDir > 0 ? vw * 0.15 : -vw * 0.42), bridgeRoadY - vh - 0.04, vw * 0.26, vh * 0.45)
      // Headlight & taillight glow at night
      if (night > 0.2) {
        const frontX = rawX + vDir * vw * 0.5
        const rearX = rawX - vDir * vw * 0.5
        ctx.fillStyle = '#fef08a'
        ctx.beginPath()
        ctx.arc(frontX, bridgeRoadY - 0.5, 0.16, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ff2424'
        ctx.beginPath()
        ctx.arc(rearX, bridgeRoadY - 0.5, 0.13, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Bridge Deck Front Concrete Girder Beam
    const deckG = ctx.createLinearGradient(0, deckTop, 0, deckBot)
    deckG.addColorStop(0, '#cbd5e1')
    deckG.addColorStop(0.55, '#94a3b8')
    deckG.addColorStop(1, '#475569')
    ctx.fillStyle = deckG
    ctx.fillRect(-span, deckTop, span * 2, deckH)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 0.08
    ctx.strokeRect(-span, deckTop, span * 2, deckH)

    // Top Concrete Safety Parapet Wall & Metal Guardrails
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(-span, deckTop - railH * 0.65, span * 2, railH * 0.65)
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 0.07
    ctx.beginPath()
    ctx.moveTo(-span, deckTop - railH)
    ctx.lineTo(span, deckTop - railH)
    ctx.stroke()

    // Street Lamp Poles along the top of the overbridge deck
    for (const bx of [-12, -4, 4, 12]) {
      ctx.fillStyle = '#94a3b8'
      ctx.fillRect(bx - 0.08, deckTop - railH - 2.6, 0.16, 2.6)
      ctx.fillStyle = night > 0.15 ? '#fef08a' : '#cbd5e1'
      ctx.beginPath()
      ctx.arc(bx, deckTop - railH - 2.65, 0.22, 0, Math.PI * 2)
      ctx.fill()
      if (night > 0.15 && s > 1.8) {
        lights.push({ x: sx + bx * s, y: sy + (deckTop - railH - 2.65) * s, r: clamp(s * 0.8, 4, 24), c: '255,228,158', a: 0.6 })
      }
    }

    // Center Yellow/Black Clearance Warning Band & NHAI Green Highway Gantry Signboard
    ctx.fillStyle = '#facc15'
    ctx.fillRect(-3.6, deckBot - 0.4, 7.2, 0.4)
    ctx.fillStyle = '#18181b'
    for (let x = -3.4; x < 3.4; x += 0.9) ctx.fillRect(x, deckBot - 0.4, 0.42, 0.4)

    ctx.fillStyle = '#0f6a3c'
    ctx.beginPath()
    ctx.roundRect(-6.8, deckTop - 0.72, 13.6, 1.55, 0.14)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 0.08
    ctx.stroke()

    if (s > 1.8) {
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      textM(ctx, BRIDGE_NAMES[Math.abs(k) % BRIDGE_NAMES.length], 0, deckTop - 0.16, 0.56, s)
      ctx.fillStyle = '#fde047'
      textM(ctx, 'MAX CLEARANCE 5.5M • NH-19', 0, deckTop + 0.42, 0.3, s)
    }
  }

  private drawBranchSign(ctx: CanvasRenderingContext2D, k: number, s: number) {
    const b = this.branchMeta(k)
    const isPaved = b.kind === 'paved'
    // Dual steel signposts
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(-1.1, -3.5, 0.14, 3.5)
    ctx.fillRect(0.96, -3.5, 0.14, 3.5)

    // Board: NHAI green for paved link highway, warm earthen amber for kaccha off-road trail
    ctx.fillStyle = isPaved ? '#0f6a3c' : '#92400e'
    ctx.beginPath()
    ctx.roundRect(-2.15, -3.75, 4.3, 1.45, 0.12)
    ctx.fill()
    ctx.strokeStyle = isPaved ? '#ffffff' : '#fde047'
    ctx.lineWidth = 0.07
    ctx.stroke()

    // Yellow/Black directional chevron marker below board
    ctx.fillStyle = '#facc15'
    ctx.fillRect(-0.85, -2.15, 1.7, 0.48)
    ctx.fillStyle = '#18181b'
    const arrow = b.side < 0 ? '<<<' : '>>>'
    if (s > 2.6) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffffff'
      textM(ctx, `${b.side < 0 ? '←' : '→'} ${b.name}`, 0, -3.26, 0.34, s)
      ctx.fillStyle = '#fde047'
      textM(ctx, isPaved ? 'SIDE HIGHWAY • OPEN' : 'OFF-ROAD • KACCHA TRAIL', 0, -2.68, 0.24, s)
      ctx.fillStyle = '#18181b'
      textM(ctx, arrow, 0, -1.91, 0.28, s)
    }
  }

  private drawZebraSign(
    ctx: CanvasRenderingContext2D,
    night: number,
    sx: number,
    sy: number,
    s: number,
    lights: Light[],
  ) {
    // Striped Indian highway steel pole
    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(-0.09, -3.55, 0.18, 3.55)
    ctx.fillStyle = '#18181b'
    for (let y = -0.6; y > -3.1; y -= 0.7) ctx.fillRect(-0.09, y, 0.18, 0.32)

    // Indian IRC Blue Square Pedestrian Crossing Board
    ctx.fillStyle = '#1d4ed8'
    ctx.beginPath()
    ctx.roundRect(-0.62, -3.45, 1.24, 1.24, 0.1)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 0.06
    ctx.stroke()

    // White inner triangle
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(0, -3.3)
    ctx.lineTo(0.48, -2.38)
    ctx.lineTo(-0.48, -2.38)
    ctx.closePath()
    ctx.fill()

    // Black zebra stripes & walking silhouette inside triangle
    ctx.fillStyle = '#111114'
    for (let k = -2; k <= 2; k++) ctx.fillRect(k * 0.13 - 0.035, -2.52, 0.07, 0.1)
    ctx.beginPath()
    ctx.arc(0.02, -3.02, 0.08, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#111114'
    ctx.lineWidth = 0.075
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, -2.93)
    ctx.lineTo(-0.02, -2.72)
    ctx.lineTo(-0.14, -2.54)
    ctx.moveTo(-0.02, -2.72)
    ctx.lineTo(0.14, -2.54)
    ctx.moveTo(-0.15, -2.8)
    ctx.lineTo(0.14, -2.84)
    ctx.stroke()

    // Blinking Amber Warning Beacon on top of the post
    const blink = Math.sin(this.frame * 0.18) > 0
    ctx.fillStyle = '#27272a'
    ctx.fillRect(-0.18, -3.86, 0.36, 0.34)
    ctx.fillStyle = blink ? '#fbbf24' : '#78350f'
    ctx.beginPath()
    ctx.arc(0, -3.69, 0.13, 0, Math.PI * 2)
    ctx.fill()
    if (blink && s > 2.2) {
      lights.push({ x: sx, y: sy - 3.69 * s, r: Math.max(5, s * (0.85 + night * 0.65)), c: '251,191,36' })
    }
  }

  private drawMilestone(ctx: CanvasRenderingContext2D, k: number, s: number) {
    ctx.fillStyle = '#f5f5f0'
    ctx.fillRect(-0.3, -0.75, 0.6, 0.75)
    ctx.fillStyle = '#f2c230'
    ctx.beginPath()
    ctx.moveTo(-0.3, -0.75)
    ctx.arc(0, -0.75, 0.3, Math.PI, 0)
    ctx.closePath()
    ctx.fill()
    if (s > 30) {
      ctx.fillStyle = '#222'
      ctx.textAlign = 'center'
      textM(ctx, String(Math.floor((k * 200) / 1000) % ROUTE_KM), 0, -0.3, 0.22, s)
    }
  }

  private drawSign(ctx: CanvasRenderingContext2D, worldZ: number, s: number) {
    ctx.fillStyle = '#8a8a90'
    ctx.fillRect(-2.2, -3.2, 0.18, 3.2)
    ctx.fillRect(2.0, -3.2, 0.18, 3.2)
    ctx.fillStyle = '#0d6b3b'
    ctx.fillRect(-2.8, -5.6, 5.6, 2.6)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 0.08
    ctx.strokeRect(-2.65, -5.45, 5.3, 2.3)
    if (s > 4) {
      const km = (worldZ / 1000) % ROUTE_KM
      const next = CITIES.find((c) => c.km > km + 0.4) ?? CITIES[1]
      const dist = Math.max(1, Math.round(((next.km - km) + ROUTE_KM) % ROUTE_KM))
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      textM(ctx, next.hindi, -2.4, -4.85, 0.62, s)
      textM(ctx, next.name.toUpperCase(), -2.4, -3.85, 0.6, s)
      ctx.textAlign = 'right'
      textM(ctx, `${dist}`, 2.45, -4.35, 0.8, s)
      textM(ctx, 'KM', 2.45, -3.65, 0.36, s)
    }
  }

  private drawChaseTruck(
    ctx: CanvasRenderingContext2D,
    night: number,
    light: number,
    groundY?: number,
    rampSlope = 0,
  ) {
    const W = this.w
    const H = this.h
    const moving = Math.abs(this.speed) > 1.5
    const bounce = Math.sin(this.frame * 0.42) * (moving ? 2.2 : 0.35)
    const tx = W * 0.5 + this.steer * W * 0.036
    const tw = Math.min(285, Math.max(170, W * 0.24))
    const th = tw * 0.78
    // Keep tire contact point (ty + th * 0.22) locked to the exact 3D road/flyover elevation
    const baseGround = groundY ?? H * 0.855 + th * 0.22
    const ty = baseGround - th * 0.22 + bounce

    // 3D perspective foreshortening toward the vanishing point
    const sideSkew = -this.steer * tw * 0.22
    const roofDepthY = th * 0.34
    const roofShrink = 0.16

    ctx.save()
    if (Math.abs(rampSlope) > 0.002) {
      ctx.translate(tx, ty + th * 0.1)
      ctx.rotate(clamp(-rampSlope * 0.38, -0.07, 0.07))
      ctx.translate(-tx, -(ty + th * 0.1))
    }

    // Soft grounded ambient-occlusion shadow under truck
    const shG = ctx.createRadialGradient(tx, ty + th * 0.22, tw * 0.1, tx, ty + th * 0.22, tw * 0.68)
    shG.addColorStop(0, 'rgba(0,0,0,0.72)')
    shG.addColorStop(0.65, 'rgba(0,0,0,0.38)')
    shG.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = shG
    ctx.beginPath()
    ctx.ellipse(tx, ty + th * 0.22, tw * 0.68, th * 0.16, 0, 0, Math.PI * 2)
    ctx.fill()

    // Exhaust smoke puffs from left underbody pipe when accelerating
    if (this.keys.gas && this.started) {
      for (let k = 0; k < 3; k++) {
        const age = ((this.frame * 0.07 + k * 0.33) % 1)
        const ex = tx - tw * 0.36 - age * 26 - this.steer * 14
        const ey = ty + th * 0.12 - age * 18
        ctx.fillStyle = `rgba(180,185,195,${(1 - age) * 0.28})`
        ctx.beginPath()
        ctx.arc(ex, ey, 6 + age * 16, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Underbody chassis, differential axle & dual rear tires with tread
    ctx.fillStyle = '#18181b'
    ctx.fillRect(tx - tw * 0.38, ty + th * 0.04, tw * 0.76, th * 0.07)
    ctx.beginPath()
    ctx.arc(tx, ty + th * 0.09, tw * 0.07, 0, Math.PI * 2)
    ctx.fill()
    for (const wx of [tx - tw * 0.45, tx + tw * 0.27]) {
      const wg = ctx.createLinearGradient(wx, ty, wx + tw * 0.18, ty)
      wg.addColorStop(0, '#09090b')
      wg.addColorStop(0.45, '#27272a')
      wg.addColorStop(1, '#09090b')
      ctx.fillStyle = wg
      ctx.beginPath()
      ctx.roundRect(wx, ty - th * 0.02, tw * 0.18, th * 0.25, 4)
      ctx.fill()
      // Mudflaps
      ctx.fillStyle = '#111114'
      ctx.fillRect(wx + tw * 0.01, ty + th * 0.04, tw * 0.16, th * 0.14)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(wx + tw * 0.03, ty + th * 0.14, tw * 0.12, 2.5)
    }

    // 3D Extruded Side Body Panel (visible when steering left or right!)
    const leftX = tx - tw * 0.47
    const rightX = tx + tw * 0.47
    const topY = ty - th * 0.8
    const botY = ty - th * 0.02
    const frontLeftX = leftX + tw * roofShrink + sideSkew
    const frontRightX = rightX - tw * roofShrink + sideSkew
    const frontTopY = topY - roofDepthY
    const frontBotY = botY - roofDepthY * 0.55

    if (sideSkew < -2) {
      // Steering right -> reveal left painted side of truck
      const sg = ctx.createLinearGradient(frontLeftX, frontTopY, leftX, topY)
      sg.addColorStop(0, '#7c2d12')
      sg.addColorStop(1, '#b91c1c')
      ctx.fillStyle = sg
      ctx.beginPath()
      ctx.moveTo(leftX, topY)
      ctx.lineTo(frontLeftX, frontTopY)
      ctx.lineTo(frontLeftX, frontBotY)
      ctx.lineTo(leftX, botY)
      ctx.closePath()
      ctx.fill()
      // Side yellow stripe
      ctx.strokeStyle = '#fbbf24'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(leftX, topY + th * 0.45)
      ctx.lineTo(frontLeftX, frontTopY + (frontBotY - frontTopY) * 0.56)
      ctx.stroke()
    } else if (sideSkew > 2) {
      // Steering left -> reveal right painted side of truck
      const sg = ctx.createLinearGradient(rightX, topY, frontRightX, frontTopY)
      sg.addColorStop(0, '#b91c1c')
      sg.addColorStop(1, '#7c2d12')
      ctx.fillStyle = sg
      ctx.beginPath()
      ctx.moveTo(rightX, topY)
      ctx.lineTo(frontRightX, frontTopY)
      ctx.lineTo(frontRightX, frontBotY)
      ctx.lineTo(rightX, botY)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#fbbf24'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(rightX, topY + th * 0.45)
      ctx.lineTo(frontRightX, frontTopY + (frontBotY - frontTopY) * 0.56)
      ctx.stroke()
    }

    // 3D Forward-Receding Roof / Blue Tarpaulin with rope ties
    const tarpG = ctx.createLinearGradient(tx, frontTopY, tx, topY)
    tarpG.addColorStop(0, '#172554')
    tarpG.addColorStop(0.55, '#1d4ed8')
    tarpG.addColorStop(1, '#1e3a8a')
    ctx.fillStyle = tarpG
    ctx.beginPath()
    ctx.moveTo(leftX, topY)
    ctx.lineTo(frontLeftX, frontTopY)
    ctx.quadraticCurveTo((frontLeftX + frontRightX) / 2, frontTopY - th * 0.1, frontRightX, frontTopY)
    ctx.lineTo(rightX, topY)
    ctx.quadraticCurveTo(tx, topY - th * 0.12, leftX, topY)
    ctx.closePath()
    ctx.fill()

    // Roof rib lines & rope straps
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 1.5
    for (const f of [0.25, 0.5, 0.75]) {
      const rx1 = leftX + (rightX - leftX) * f
      const rx2 = frontLeftX + (frontRightX - frontLeftX) * f
      ctx.beginPath()
      ctx.moveTo(rx1, topY - th * 0.05)
      ctx.lineTo(rx2, frontTopY - th * 0.04)
      ctx.stroke()
    }

    // Rear Wooden/Metal Cargo Door with 3D lighting
    const bodyG = ctx.createLinearGradient(leftX, topY, rightX, botY)
    bodyG.addColorStop(0, '#c2410c')
    bodyG.addColorStop(0.5, '#ea580c')
    bodyG.addColorStop(1, '#9a3412')
    ctx.fillStyle = bodyG
    ctx.fillRect(leftX, topY, rightX - leftX, botY - topY)

    // Top wooden carrier bar + colorful Desi tassels
    ctx.fillStyle = '#991b1b'
    ctx.fillRect(leftX, topY, rightX - leftX, th * 0.1)
    ctx.fillStyle = '#fbbf24'
    ctx.fillRect(leftX, topY + th * 0.1, rightX - leftX, 3)

    // Decorative Desi border frame
    ctx.strokeStyle = '#ffc93c'
    ctx.lineWidth = 2.5
    ctx.strokeRect(leftX + tw * 0.04, topY + th * 0.14, (rightX - leftX) - tw * 0.08, (botY - topY) - th * 0.2)
    ctx.strokeStyle = '#10a39a'
    ctx.lineWidth = 1.5
    ctx.strokeRect(leftX + tw * 0.06, topY + th * 0.17, (rightX - leftX) - tw * 0.12, (botY - topY) - th * 0.26)

    // HORN OK PLEASE & Bihar Number Plate
    ctx.fillStyle = '#fef08a'
    ctx.font = `900 ${Math.max(11, Math.round(tw * 0.082))}px ui-sans-serif, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('HORN OK PLEASE', tx, topY + th * 0.36)
    ctx.fillStyle = '#ffffff'
    ctx.font = `700 ${Math.max(8, Math.round(tw * 0.048))}px ui-sans-serif, system-ui, sans-serif`
    ctx.fillText('USE DIPPER AT NIGHT', tx, topY + th * 0.5)

    // Yellow commercial number plate
    const pw = tw * 0.34
    const ph = th * 0.11
    ctx.fillStyle = '#facc15'
    ctx.fillRect(tx - pw / 2, topY + th * 0.58, pw, ph)
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = 1.2
    ctx.strokeRect(tx - pw / 2, topY + th * 0.58, pw, ph)
    ctx.fillStyle = '#111114'
    ctx.font = `800 ${Math.max(7, Math.round(tw * 0.04))}px ui-monospace, monospace`
    ctx.fillText('BR 09 TR 2026', tx, topY + th * 0.655)

    // Subtle night shading on the truck body ONLY (keeps tail lights & plate glowing brightly!)
    const bodyDark = (1 - light) * 0.52
    if (bodyDark > 0.02) {
      ctx.fillStyle = `rgba(6,10,28,${bodyDark})`
      ctx.fillRect(leftX, topY, rightX - leftX, botY - topY)
    }

    // Heavy steel rear bumper with red/white reflective tape
    ctx.fillStyle = '#27272a'
    ctx.fillRect(tx - tw * 0.5, botY - 2, tw, th * 0.1)
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#f8fafc'
      ctx.fillRect(tx - tw * 0.46 + k * (tw * 0.115), botY + th * 0.03, tw * 0.09, 3)
    }

    // Bright Glowing Tail Lights / Brake Lights / Reverse Lights
    const braking = this.keys.brake || Math.abs(this.speed) < 2
    const reversing = this.gear === 'R'
    const lightCol = reversing ? '#ffffff' : braking ? '#ff2424' : '#dc2626'
    for (const lx of [tx - tw * 0.43, tx + tw * 0.29]) {
      ctx.fillStyle = lightCol
      ctx.beginPath()
      ctx.roundRect(lx, botY - th * 0.01, tw * 0.14, th * 0.075, 3)
      ctx.fill()
      // Volumetric bloom around tail lights
      if (night > 0.15 || braking || reversing) {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        const glowR = tw * (braking ? 0.18 : 0.12)
        const lg = ctx.createRadialGradient(lx + tw * 0.07, botY + th * 0.025, 2, lx + tw * 0.07, botY + th * 0.025, glowR)
        lg.addColorStop(0, reversing ? 'rgba(255,255,255,0.85)' : 'rgba(255,40,40,0.85)')
        lg.addColorStop(1, 'rgba(255,40,40,0)')
        ctx.fillStyle = lg
        ctx.beginPath()
        ctx.arc(lx + tw * 0.07, botY + th * 0.025, glowR, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }

    ctx.restore()
  }

  private drawStall(ctx: CanvasRenderingContext2D, i: number, s: number) {
    const npc = NPCS[i]
    // Grounded 3D shadow pad
    ctx.fillStyle = 'rgba(0,0,0,0.42)'
    ctx.beginPath()
    ctx.ellipse(0.2, 0.05, 3.6, 0.55, 0, 0, Math.PI * 2)
    ctx.fill()

    // 3D Back interior wall with warm dim lighting
    const wallG = ctx.createLinearGradient(0, -2.9, 0, 0)
    wallG.addColorStop(0, '#2a1810')
    wallG.addColorStop(1, '#1a0e08')
    ctx.fillStyle = wallG
    ctx.fillRect(-2.65, -2.85, 5.3, 2.85)

    // 3D Right side wall (depth extrusion)
    ctx.fillStyle = '#3b2214'
    ctx.beginPath()
    ctx.moveTo(2.65, -2.85)
    ctx.lineTo(3.4, -2.55)
    ctx.lineTo(3.4, 0)
    ctx.lineTo(2.65, 0)
    ctx.closePath()
    ctx.fill()

    // Wooden bamboo/timber support pillars with highlight
    for (const pxp of [-2.68, 2.48]) {
      const pg = ctx.createLinearGradient(pxp, 0, pxp + 0.22, 0)
      pg.addColorStop(0, '#8b5a2b')
      pg.addColorStop(1, '#3e2412')
      ctx.fillStyle = pg
      ctx.fillRect(pxp, -2.95, 0.22, 2.95)
    }

    // Pitched corrugated tin roof with 3D shading & ribs
    const roofG = ctx.createLinearGradient(0, -3.75, 0, -2.7)
    roofG.addColorStop(0, '#c89b5a')
    roofG.addColorStop(0.55, '#8f6332')
    roofG.addColorStop(1, '#5a3a18')
    ctx.fillStyle = roofG
    ctx.beginPath()
    ctx.moveTo(-3.35, -2.72)
    ctx.lineTo(3.45, -2.72)
    ctx.lineTo(2.65, -3.72)
    ctx.lineTo(-2.55, -3.72)
    ctx.closePath()
    ctx.fill()
    // Corrugated roof ribs
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'
    ctx.lineWidth = 0.06
    for (let r = -2.4; r <= 2.4; r += 0.48) {
      ctx.beginPath()
      ctx.moveTo(r * 0.95, -3.7)
      ctx.lineTo(r * 1.25, -2.74)
      ctx.stroke()
    }

    // Scalloped red & cream awning
    for (let k = 0; k < 10; k++) {
      ctx.fillStyle = k % 2 === 0 ? '#dc2626' : '#fef3c7'
      const ax = -3.2 + k * 0.64
      ctx.fillRect(ax, -2.76, 0.64, 0.24)
      ctx.beginPath()
      ctx.arc(ax + 0.32, -2.52, 0.32, 0, Math.PI)
      ctx.fill()
    }

    // Glowing warm Edison bulb + soft radial halo
    const bulbG = ctx.createRadialGradient(0, -2.35, 0.05, 0, -2.35, 1.8)
    bulbG.addColorStop(0, 'rgba(254, 240, 138, 0.85)')
    bulbG.addColorStop(0.35, 'rgba(251, 191, 36, 0.26)')
    bulbG.addColorStop(1, 'rgba(251, 191, 36, 0)')
    ctx.fillStyle = bulbG
    ctx.beginPath()
    ctx.arc(0, -2.35, 1.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fef9c3'
    ctx.beginPath()
    ctx.arc(0, -2.35, 0.13, 0, Math.PI * 2)
    ctx.fill()

    // Hanging chips / namkeen snack packets
    const pktColors = ['#facc15', '#22c55e', '#ef4444', '#38bdf8', '#f97316']
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = pktColors[k]
      ctx.fillRect(-2.4 + k * 0.3, -2.4, 0.22, 0.34)
      ctx.fillStyle = 'rgba(255,255,255,0.45)'
      ctx.fillRect(-2.36 + k * 0.3, -2.32, 0.14, 0.08)
    }

    // 3D Wooden front counter with top ledge & plank lines
    const cntG = ctx.createLinearGradient(0, -1.2, 0, 0)
    cntG.addColorStop(0, '#9a6534')
    cntG.addColorStop(0.2, '#784820')
    cntG.addColorStop(1, '#4a2910')
    ctx.fillStyle = cntG
    ctx.fillRect(-2.6, -1.16, 5.2, 1.16)
    ctx.fillStyle = '#c48f56'
    ctx.fillRect(-2.72, -1.24, 5.44, 0.12)
    ctx.fillStyle = npc.accent
    for (let k = 0; k < 5; k++) ctx.fillRect(-2.3 + k * 1.0, -0.96, 0.52, 0.12)

    // Steaming steel/brass tea boiler + multi-wisp animated steam + glass jars + kulhads
    const potG = ctx.createLinearGradient(-1.8, -1.7, -1.15, -1.24)
    potG.addColorStop(0, '#f4f4f5')
    potG.addColorStop(0.5, '#a1a1aa')
    potG.addColorStop(1, '#52525b')
    ctx.fillStyle = potG
    ctx.fillRect(-1.75, -1.72, 0.62, 0.48)
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'
    ctx.lineWidth = 0.06
    for (let w = 0; w < 2; w++) {
      const st = Math.sin(this.frame * 0.09 + w * 2) * 0.1
      ctx.beginPath()
      ctx.moveTo(-1.55 + w * 0.22, -1.75)
      ctx.quadraticCurveTo(-1.55 + w * 0.22 + st, -2.05, -1.52 + w * 0.22 - st, -2.35)
      ctx.stroke()
    }
    // Kulhad cups & biscuit jar
    ctx.fillStyle = '#b45309'
    for (let k = 0; k < 4; k++) ctx.fillRect(-0.85 + k * 0.28, -1.44, 0.18, 0.2)
    ctx.fillStyle = 'rgba(224,242,254,0.65)'
    ctx.fillRect(0.65, -1.66, 0.36, 0.42)
    ctx.fillStyle = '#d97706'
    ctx.fillRect(0.7, -1.52, 0.26, 0.26)

    // 3D Framed Illuminated Signboard
    ctx.fillStyle = '#3b0710'
    ctx.fillRect(-2.55, -4.72, 5.1, 1.02)
    const signG = ctx.createLinearGradient(0, -4.66, 0, -3.76)
    signG.addColorStop(0, '#dc2626')
    signG.addColorStop(1, '#991b1b')
    ctx.fillStyle = signG
    ctx.fillRect(-2.45, -4.64, 4.9, 0.86)
    ctx.strokeStyle = '#ffc93c'
    ctx.lineWidth = 0.07
    ctx.strokeRect(-2.45, -4.64, 4.9, 0.86)
    if (s > 5) {
      ctx.fillStyle = '#fef08a'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      textM(ctx, npc.stall, 0, -4.2, 0.42, s)
    }
  }

  private drawNpc(ctx: CanvasRenderingContext2D, i: number) {
    const npc = NPCS[i]
    const wave = Math.sin(this.frame * 0.12) * 0.5
    const breath = Math.sin(this.frame * 0.06) * 0.025

    // Grounded drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)'
    ctx.beginPath()
    ctx.ellipse(0, 0.02, 0.46, 0.12, 0, 0, Math.PI * 2)
    ctx.fill()

    // Shoes & Shaded Legs / Pants
    ctx.fillStyle = '#18181b'
    ctx.fillRect(-0.24, -0.09, 0.2, 0.09)
    ctx.fillRect(0.04, -0.09, 0.2, 0.09)
    ctx.fillStyle = npc.bottomColor
    ctx.fillRect(-0.22, -0.92, 0.18, 0.84)
    ctx.fillRect(0.04, -0.92, 0.18, 0.84)
    ctx.fillStyle = 'rgba(0,0,0,0.14)'
    ctx.fillRect(-0.08, -0.92, 0.04, 0.84)
    ctx.fillRect(0.18, -0.92, 0.04, 0.84)

    // Shaded Torso with 3D lighting gradient
    const tg = ctx.createLinearGradient(-0.36, -1.45, 0.36, -0.55)
    tg.addColorStop(0, npc.topColor)
    tg.addColorStop(1, '#111116')
    ctx.fillStyle = npc.outfit === 'white-hoodie-black-jeans' || npc.outfit === 'chai-wala-modi' ? npc.topColor : tg
    ctx.beginPath()
    ctx.moveTo(-0.38, -0.52 + breath)
    ctx.lineTo(0.38, -0.52 + breath)
    ctx.lineTo(0.31, -1.46 + breath)
    ctx.lineTo(-0.31, -1.46 + breath)
    ctx.closePath()
    ctx.fill()

    // Outfit-specific details
    if (npc.outfit === 'traditional-saree' || npc.outfit === 'ayush-saree') {
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 0.08
      ctx.beginPath()
      ctx.moveTo(-0.28, -1.44 + breath)
      ctx.lineTo(0.32, -0.58 + breath)
      ctx.stroke()
    } else if (npc.outfit === 'chai-wala-modi') {
      const jg = ctx.createLinearGradient(-0.28, -1.44, 0.28, -0.66)
      jg.addColorStop(0, '#fb923c')
      jg.addColorStop(1, '#c2410c')
      ctx.fillStyle = jg
      ctx.fillRect(-0.29, -1.44 + breath, 0.58, 0.8)
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(-0.04, -1.44 + breath, 0.08, 0.8)
    } else if (npc.outfit.includes('hoodie')) {
      ctx.strokeStyle = npc.outfit === 'black-hoodie-white-pants' ? '#e5e7eb' : '#334155'
      ctx.lineWidth = 0.035
      ctx.beginPath()
      ctx.moveTo(-0.08, -1.4 + breath)
      ctx.lineTo(-0.09, -1.14 + breath)
      ctx.moveTo(0.08, -1.4 + breath)
      ctx.lineTo(0.09, -1.14 + breath)
      ctx.stroke()
    }

    // Arms (clapping for Ayush, waving for others)
    ctx.strokeStyle = npc.outfit.includes('hoodie') ? npc.topColor : npc.skin
    ctx.lineWidth = 0.13
    ctx.lineCap = 'round'
    if (npc.clapping) {
      const clap = Math.abs(Math.sin(this.frame * 0.32)) * 0.14
      ctx.beginPath()
      ctx.moveTo(-0.3, -1.35 + breath)
      ctx.lineTo(-0.08 - clap, -1.14 + breath)
      ctx.moveTo(0.3, -1.35 + breath)
      ctx.lineTo(0.08 + clap, -1.14 + breath)
      ctx.stroke()
      ctx.fillStyle = npc.skin
      ctx.beginPath()
      ctx.arc(-0.07 - clap, -1.14 + breath, 0.08, 0, Math.PI * 2)
      ctx.arc(0.07 + clap, -1.14 + breath, 0.08, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.moveTo(-0.3, -1.35 + breath)
      ctx.lineTo(-0.46, -0.78 + breath)
      ctx.moveTo(0.3, -1.35 + breath)
      ctx.lineTo(0.3 + Math.cos(-1.2 + wave) * 0.55, -1.35 + breath + Math.sin(-1.2 + wave) * 0.55)
      ctx.stroke()
    }

    // Neck & 3D-Shaded Head
    ctx.fillStyle = npc.skin
    ctx.fillRect(-0.07, -1.56 + breath, 0.14, 0.14)
    const hg = ctx.createRadialGradient(-0.06, -1.74 + breath, 0.03, 0, -1.69 + breath, 0.24)
    hg.addColorStop(0, '#f3cfb3')
    hg.addColorStop(0.55, npc.skin)
    hg.addColorStop(1, '#6b3e24')
    ctx.fillStyle = hg
    ctx.beginPath()
    ctx.arc(0, -1.69 + breath, 0.21, 0, Math.PI * 2)
    ctx.fill()

    // Hair
    ctx.fillStyle = npc.hair
    ctx.beginPath()
    ctx.arc(0, -1.75 + breath, 0.22, Math.PI, 0)
    ctx.fill()
    if (npc.id === 'sam' || npc.id === 'ayush') {
      ctx.fillRect(-0.23, -1.76 + breath, 0.1, 0.44)
      ctx.fillRect(0.13, -1.76 + breath, 0.1, 0.44)
    }

    // Facial details (eyes, smile, bindi, beard, glasses)
    ctx.fillStyle = '#18181b'
    ctx.beginPath()
    ctx.arc(-0.07, -1.7 + breath, 0.024, 0, Math.PI * 2)
    ctx.arc(0.07, -1.7 + breath, 0.024, 0, Math.PI * 2)
    ctx.fill()
    if (npc.outfit === 'chai-wala-modi') {
      ctx.fillStyle = '#f1f5f9'
      ctx.beginPath()
      ctx.arc(0, -1.62 + breath, 0.18, 0, Math.PI)
      ctx.fill()
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 0.022
      ctx.strokeRect(-0.13, -1.74 + breath, 0.11, 0.07)
      ctx.strokeRect(0.02, -1.74 + breath, 0.11, 0.07)
    } else {
      ctx.strokeStyle = '#6b2c1a'
      ctx.lineWidth = 0.024
      ctx.beginPath()
      ctx.arc(0, -1.63 + breath, 0.065, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
    }
    if (npc.id === 'sam' || npc.id === 'ayush') {
      ctx.fillStyle = '#dc2626'
      ctx.beginPath()
      ctx.arc(0, -1.78 + breath, 0.024, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  private drawFuelStation3D(
    ctx: CanvasRenderingContext2D,
    worldX: number,
    s: number,
    night: number,
    sx: number,
    sy: number,
    lights: Light[],
  ) {
    const w = 9.2
    const hw = w / 2
    const h = 5.1
    const dxCam = this.camX - worldX
    const sideShift = clamp(dxCam * 0.16, -2.8, 2.8)
    const depthY = -0.75

    // Wide paved concrete forecourt apron connecting seamlessly to the left highway shoulder
    ctx.fillStyle = '#64748b'
    ctx.beginPath()
    ctx.moveTo(-hw - 1.2, 0.12)
    ctx.lineTo(hw + 6.2, 0.12)
    ctx.lineTo(hw + 6.2 + sideShift * 0.5, -0.55)
    ctx.lineTo(-hw - 1.2 + sideShift * 0.5, -0.55)
    ctx.closePath()
    ctx.fill()

    // Yellow & black safety entry/exit kerb markings
    for (let k = 0; k < 10; k++) {
      ctx.fillStyle = k % 2 === 0 ? '#facc15' : '#18181b'
      ctx.fillRect(-hw - 0.8 + k * 1.45, 0.04, 1.45, 0.09)
    }

    // Back Station Office & Air/Nitrogen Kiosk
    const offW = 4.6
    const offH = 3.1
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(-hw + 0.3, -offH, offW, offH)
    ctx.fillStyle = '#1e3a8a'
    ctx.fillRect(-hw + 0.3, -offH, offW, 0.45)
    // Office tinted glass window & door
    ctx.fillStyle = night > 0.2 ? '#fef08a' : '#1e293b'
    ctx.fillRect(-hw + 0.65, -2.2, 1.8, 1.25)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-hw + 2.8, -2.2, 1.1, 2.2)
    // Free Air & Nitrogen tower on right of office
    ctx.fillStyle = '#f97316'
    ctx.fillRect(-hw + 4.35, -1.75, 0.55, 1.75)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(-hw + 4.43, -1.55, 0.39, 0.35)

    // 4 Steel Canopy Support Pillars
    for (const pxCol of [-hw + 0.6, -1.2, 1.6, hw - 0.6]) {
      const pg = ctx.createLinearGradient(pxCol, 0, pxCol + 0.34, 0)
      pg.addColorStop(0, '#f8fafc')
      pg.addColorStop(0.6, '#cbd5e1')
      pg.addColorStop(1, '#64748b')
      ctx.fillStyle = pg
      ctx.fillRect(pxCol, -h, 0.34, h)
      // Orange/Navy pillar base guard
      ctx.fillStyle = '#ea580c'
      ctx.fillRect(pxCol - 0.05, -1.1, 0.44, 1.1)
    }

    // 2 Raised Dispenser Islands with Yellow/Black Crash Bollards & Diesel/Petrol Pumps
    for (const [idx, ix] of [-2.3, 1.1].entries()) {
      // Raised concrete island
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(ix - 1.15, -0.22, 2.3, 0.22)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(ix - 1.15, -0.22, 2.3, 0.06)

      // Yellow/Black Steel Crash Bollards at island ends
      for (const bx of [ix - 0.98, ix + 0.84]) {
        ctx.fillStyle = '#facc15'
        ctx.fillRect(bx, -0.95, 0.14, 0.75)
        ctx.fillStyle = '#18181b'
        ctx.fillRect(bx, -0.78, 0.14, 0.14)
        ctx.fillRect(bx, -0.48, 0.14, 0.14)
      }

      // High-Speed Diesel & Petrol Dispenser Unit
      const isDiesel = idx === 1 // Outer lane island is High-Speed Diesel for trucks!
      const bodyCol = isDiesel ? '#1d4ed8' : '#ea580c'
      const topCol = isDiesel ? '#1e3a8a' : '#c2410c'
      ctx.fillStyle = '#f8fafc'
      ctx.beginPath()
      ctx.roundRect(ix - 0.56, -2.05, 1.12, 1.84, 0.08)
      ctx.fill()
      ctx.fillStyle = bodyCol
      ctx.fillRect(ix - 0.56, -2.05, 1.12, 0.42)
      ctx.fillRect(ix - 0.56, -0.82, 1.12, 0.6)

      // Glowing Digital Meter Display Screen
      ctx.fillStyle = '#09090b'
      ctx.fillRect(ix - 0.42, -1.52, 0.84, 0.56)
      ctx.fillStyle = night > 0.2 ? '#4ade80' : '#22c55e'
      ctx.fillRect(ix - 0.36, -1.45, 0.72, 0.16)
      ctx.fillStyle = '#fbbf24'
      ctx.fillRect(ix - 0.36, -1.22, 0.52, 0.14)

      // Coiled Black Rubber Fuel Hose & Nozzle
      ctx.strokeStyle = '#18181b'
      ctx.lineWidth = 0.07
      ctx.beginPath()
      ctx.moveTo(ix + 0.54, -1.35)
      ctx.quadraticCurveTo(ix + 0.82, -0.95, ix + 0.52, -0.62)
      ctx.stroke()
      ctx.fillStyle = topCol
      ctx.fillRect(ix + 0.48, -1.42, 0.12, 0.22)
    }

    // Uniformed Fuel Pump Attendant standing beside the Diesel Island
    ctx.fillStyle = '#ea580c'
    ctx.beginPath()
    ctx.roundRect(2.15, -1.45, 0.42, 0.7, 0.08)
    ctx.fill()
    ctx.fillStyle = '#1e3a8a'
    ctx.fillRect(2.2, -0.78, 0.14, 0.78)
    ctx.fillRect(2.38, -0.78, 0.14, 0.78)
    ctx.fillStyle = '#d69e72'
    ctx.beginPath()
    ctx.arc(2.36, -1.62, 0.16, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ea580c'
    ctx.beginPath()
    ctx.arc(2.36, -1.67, 0.17, Math.PI, 0)
    ctx.fill()

    // 3D Canopy Roof (Extruded Side + Top + Iconic Saffron & Navy Fascia)
    const wallX = sideShift > 0 ? hw + 0.3 : -hw - 0.3
    ctx.fillStyle = '#172554'
    ctx.beginPath()
    ctx.moveTo(wallX, -h - 0.95)
    ctx.lineTo(wallX + sideShift, -h - 0.95 + depthY)
    ctx.lineTo(wallX + sideShift, -h + depthY)
    ctx.lineTo(wallX, -h)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.moveTo(-hw - 0.3, -h - 0.95)
    ctx.lineTo(hw + 0.3, -h - 0.95)
    ctx.lineTo(hw + 0.3 + sideShift, -h - 0.95 + depthY)
    ctx.lineTo(-hw - 0.3 + sideShift, -h - 0.95 + depthY)
    ctx.closePath()
    ctx.fill()

    // Main Canopy Fascia (Saffron Orange Top + White Band + Deep Navy Bottom)
    ctx.fillStyle = '#f97316'
    ctx.fillRect(-hw - 0.3, -h - 0.95, w + 0.6, 0.45)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-hw - 0.3, -h - 0.5, w + 0.6, 0.12)
    ctx.fillStyle = '#1e3a8a'
    ctx.fillRect(-hw - 0.3, -h - 0.38, w + 0.6, 0.38)

    // Under-canopy bright LED ceiling panels
    for (const lx of [-2.6, 0, 2.6]) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(lx - 0.55, -h + 0.01, 1.1, 0.08)
      if (night > 0.18 && s > 2.2) {
        lights.push({ x: sx + lx * s, y: sy - (h - 0.4) * s, r: clamp(s * 1.15, 6, 36), c: '255,248,220', a: 0.38 })
      }
    }

    if (s > 3.0) {
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      textM(ctx, 'INDIAN HIGHWAY FUELS', 0, -h - 0.72, 0.34, s)
      ctx.fillStyle = '#fde047'
      textM(ctx, 'HIGH SPEED DIESEL • PETROL • 24x7', 0, -h - 0.19, 0.21, s)
    }

    // Tall Illuminated Highway Price Totem Sign at Forecourt Edge
    const tx = hw + 1.35
    ctx.fillStyle = '#1e3a8a'
    ctx.fillRect(tx - 0.75, -4.6, 1.5, 4.6)
    ctx.fillStyle = '#f97316'
    ctx.fillRect(tx - 0.75, -4.6, 1.5, 0.85)
    ctx.fillStyle = '#09090b'
    ctx.fillRect(tx - 0.62, -3.55, 1.24, 0.75)
    ctx.fillRect(tx - 0.62, -2.6, 1.24, 0.75)
    if (s > 3.5) {
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      textM(ctx, 'DIESEL', tx, -3.35, 0.16, s)
      ctx.fillStyle = '#4ade80'
      textM(ctx, '₹89.65', tx, -3.02, 0.22, s)
      ctx.fillStyle = '#ffffff'
      textM(ctx, 'PETROL', tx, -2.4, 0.16, s)
      ctx.fillStyle = '#fbbf24'
      textM(ctx, '₹104.20', tx, -2.07, 0.22, s)
    }
  }

  private drawBuilding3D(
    ctx: CanvasRenderingContext2D,
    worldX: number,
    seed: number,
    side: number,
    s: number,
    night: number,
    sx: number,
    sy: number,
    lights: Light[],
  ) {
    const floors = seed > 0.52 ? 3 : 2
    const w = 5.8 + seed * 1.5
    const h = floors * 3.0 + 0.75
    const hw = w / 2
    const dxCam = this.camX - worldX
    const sideShift = clamp(dxCam * 0.16, -2.5, 2.5)
    const depthY = -0.68

    const palettes = [
      ['#f5ebe0', '#d5bdaf', '#8d6e63', '#5d4037'], // Cream sandstone & teak
      ['#fae1dd', '#e29578', '#9e533b', '#5e2c1d'], // Terracotta plaster
      ['#edf2f4', '#8d99ae', '#4a5568', '#2b2d42'], // Modern grey-white concrete
      ['#fefae0', '#dda15e', '#9c6644', '#582f0e'], // Warm mustard ochre
      ['#e8f5e9', '#a5d6a7', '#4e7a51', '#264628'], // Mint heritage plaster
    ]
    const pal = palettes[Math.floor(seed * palettes.length) % palettes.length]

    // Ground ambient-occlusion shadow + concrete sidewalk & curb
    ctx.fillStyle = 'rgba(0,0,0,0.42)'
    ctx.beginPath()
    ctx.ellipse(sideShift * 0.25, 0.06, hw + 1.3, 0.72, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(-hw - 0.85, -0.14, w + 1.7, 0.18)
    ctx.fillStyle = '#64748b'
    ctx.fillRect(-hw - 0.85, -0.03, w + 1.7, 0.06)

    // 3D Extruded Side Wall with architectural shading, side windows & PVC drainpipe
    const wallX = sideShift > 0 ? hw : -hw
    const sg = ctx.createLinearGradient(wallX, -h, wallX + sideShift, 0)
    sg.addColorStop(0, pal[1])
    sg.addColorStop(0.6, pal[2])
    sg.addColorStop(1, pal[3])
    ctx.fillStyle = sg
    ctx.beginPath()
    ctx.moveTo(wallX, -h)
    ctx.lineTo(wallX + sideShift, -h + depthY)
    ctx.lineTo(wallX + sideShift, depthY * 0.38)
    ctx.lineTo(wallX, 0)
    ctx.closePath()
    ctx.fill()

    if (Math.abs(sideShift) > 0.35) {
      // Side cornice bands
      ctx.strokeStyle = pal[3]
      ctx.lineWidth = 0.08
      for (let fl = 1; fl <= floors; fl++) {
        const syLine = -fl * 3.0
        ctx.beginPath()
        ctx.moveTo(wallX, syLine)
        ctx.lineTo(wallX + sideShift, syLine + depthY * 0.8)
        ctx.stroke()
      }
      // Side wall windows
      for (let fl = 0; fl < floors; fl++) {
        const wy = -1.9 - fl * 2.9 + depthY * 0.45
        const wx = wallX + sideShift * 0.3
        const ww = sideShift * 0.38
        ctx.fillStyle = night > 0.25 && (fl + Math.round(seed * 10)) % 2 === 0 ? '#fef08a' : '#1e293b'
        ctx.fillRect(Math.min(wx, wx + ww), wy, Math.abs(ww), 1.1)
      }
      // Vertical PVC rainwater pipe on side wall
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 0.08
      ctx.beginPath()
      ctx.moveTo(wallX + sideShift * 0.82, -h + depthY * 0.82)
      ctx.lineTo(wallX + sideShift * 0.82, depthY * 0.3)
      ctx.stroke()
    }

    // 3D Roof Slab + Terracotta Parapet Wall
    ctx.fillStyle = pal[2]
    ctx.beginPath()
    ctx.moveTo(-hw - 0.2, -h)
    ctx.lineTo(hw + 0.2, -h)
    ctx.lineTo(hw + 0.2 + sideShift, -h + depthY)
    ctx.lineTo(-hw - 0.2 + sideShift, -h + depthY)
    ctx.closePath()
    ctx.fill()

    // Rooftop Staircase Room (Mumty), Sintex Water Tank & DishTV Antenna
    const rxOff = sideShift * 0.48
    ctx.fillStyle = pal[1]
    ctx.fillRect(hw * 0.15 + rxOff, -h - 1.35 + depthY * 0.48, 1.45, 1.35)
    ctx.fillStyle = pal[3]
    ctx.fillRect(hw * 0.1 + rxOff, -h - 1.45 + depthY * 0.48, 1.55, 0.14)
    // Black Sintex Water Tank
    ctx.fillStyle = '#18181b'
    ctx.beginPath()
    ctx.roundRect(-hw * 0.55 + rxOff, -h - 1.05 + depthY * 0.48, 0.95, 1.05, 0.12)
    ctx.fill()
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(-hw * 0.55 + rxOff, -h - 0.72 + depthY * 0.48, 0.95, 0.12)
    // Satellite Dish
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 0.06
    ctx.beginPath()
    ctx.moveTo(-hw * 0.1 + rxOff, -h + depthY * 0.48)
    ctx.lineTo(-hw * 0.1 + rxOff, -h - 0.65 + depthY * 0.48)
    ctx.stroke()
    ctx.fillStyle = '#f8fafc'
    ctx.beginPath()
    ctx.arc(-hw * 0.1 + rxOff, -h - 0.75 + depthY * 0.48, 0.32, 0.2 * Math.PI, 1.15 * Math.PI)
    ctx.fill()

    // Front Facade with subtle weathering gradient
    const fg = ctx.createLinearGradient(-hw, -h, hw, 0)
    fg.addColorStop(0, pal[0])
    fg.addColorStop(0.72, pal[1])
    fg.addColorStop(1, pal[2])
    ctx.fillStyle = fg
    ctx.fillRect(-hw, -h, w, h)

    // Subtle plaster dampness / weathering near base & below ledges
    const baseGrime = ctx.createLinearGradient(0, -0.9, 0, 0)
    baseGrime.addColorStop(0, 'rgba(30,20,10,0)')
    baseGrime.addColorStop(1, 'rgba(30,20,10,0.22)')
    ctx.fillStyle = baseGrime
    ctx.fillRect(-hw, -0.9, w, 0.9)

    // Left & Right Architectural Corner Pilasters
    for (const pxCol of [-hw, hw - 0.34]) {
      const cg = ctx.createLinearGradient(pxCol, 0, pxCol + 0.34, 0)
      cg.addColorStop(0, pal[0])
      cg.addColorStop(1, pal[2])
      ctx.fillStyle = cg
      ctx.fillRect(pxCol, -h, 0.34, h)
    }

    // Ornate Roof Parapet Railing & Cornice Molding
    ctx.fillStyle = pal[3]
    ctx.fillRect(-hw - 0.22, -h - 0.26, w + 0.44, 0.3)
    ctx.fillStyle = pal[1]
    ctx.fillRect(-hw - 0.16, -h - 0.56, w + 0.32, 0.3)
    ctx.fillStyle = pal[3]
    for (let bx = -hw + 0.2; bx < hw - 0.15; bx += 0.42) {
      ctx.fillRect(bx, -h - 0.52, 0.16, 0.24)
    }

    // Floor Divider Slabs, Drop Shadows & Recessed Balconies
    for (let fl = 1; fl < floors; fl++) {
      const ly = -fl * 3.0
      // Drop shadow cast beneath slab
      ctx.fillStyle = 'rgba(0,0,0,0.24)'
      ctx.fillRect(-hw, ly + 0.08, w, 0.22)
      ctx.fillStyle = pal[3]
      ctx.fillRect(-hw - 0.14, ly - 0.1, w + 0.28, 0.2)

      // Center Balcony Recess + Iron Grill Railing + Potted Plants
      const balW = w * 0.46
      ctx.fillStyle = 'rgba(15,23,42,0.35)'
      ctx.fillRect(-balW / 2, ly - 1.05, balW, 0.95)
      ctx.strokeStyle = '#1e293b'
      ctx.lineWidth = 0.05
      ctx.strokeRect(-balW / 2, ly - 1.05, balW, 0.95)
      for (let rx = -balW / 2 + 0.25; rx < balW / 2 - 0.15; rx += 0.32) {
        ctx.beginPath()
        ctx.moveTo(rx, ly - 1.05)
        ctx.lineTo(rx, ly - 0.1)
        ctx.stroke()
      }
      // Flower pots on balcony rail
      ctx.fillStyle = '#b45309'
      ctx.fillRect(-balW / 2 + 0.2, ly - 1.24, 0.24, 0.2)
      ctx.fillStyle = '#16a34a'
      ctx.beginPath()
      ctx.arc(-balW / 2 + 0.32, ly - 1.32, 0.18, 0, Math.PI * 2)
      ctx.fill()
    }

    // Detailed Windows with Shutters, Glass Reflections & Chajja Overhangs
    const cols = 3
    for (let fl = 0; fl < floors; fl++) {
      const wy = -2.35 - fl * 3.0
      for (let c = 0; c < cols; c++) {
        if (fl === 0 && c === 1) continue // Ground center is main entrance
        const wx = -hw + 0.85 + c * ((w - 1.7) / (cols - 1)) - 0.44
        const lit = night > 0.22 && hash(seed * 50 + fl * 7 + c * 3) > 0.3

        // Open wooden window shutters
        ctx.fillStyle = '#5c3317'
        ctx.fillRect(wx - 0.22, wy, 0.2, 1.2)
        ctx.fillRect(wx + 0.9, wy, 0.2, 1.2)

        // Window frame & glass
        ctx.fillStyle = '#271a12'
        ctx.fillRect(wx - 0.05, wy - 0.05, 0.98, 1.3)
        const wg = ctx.createLinearGradient(wx, wy, wx + 0.88, wy + 1.2)
        if (lit) {
          wg.addColorStop(0, '#fef9c3')
          wg.addColorStop(1, '#f59e0b')
        } else {
          wg.addColorStop(0, '#335c81')
          wg.addColorStop(0.5, '#1d3557')
          wg.addColorStop(1, '#0f172a')
        }
        ctx.fillStyle = wg
        ctx.fillRect(wx, wy, 0.88, 1.2)

        // Glass reflection diagonal streak & mullions
        if (!lit) {
          ctx.fillStyle = 'rgba(255,255,255,0.22)'
          ctx.beginPath()
          ctx.moveTo(wx + 0.1, wy + 0.05)
          ctx.lineTo(wx + 0.34, wy + 0.05)
          ctx.lineTo(wx + 0.16, wy + 1.15)
          ctx.lineTo(wx + 0.04, wy + 1.15)
          ctx.closePath()
          ctx.fill()
        }
        ctx.strokeStyle = '#271a12'
        ctx.lineWidth = 0.045
        ctx.strokeRect(wx, wy, 0.88, 1.2)
        ctx.beginPath()
        ctx.moveTo(wx + 0.44, wy)
        ctx.lineTo(wx + 0.44, wy + 1.2)
        ctx.moveTo(wx, wy + 0.6)
        ctx.lineTo(wx + 0.88, wy + 0.6)
        ctx.stroke()

        // Concrete Chajja sunshade + shadow cast below
        ctx.fillStyle = 'rgba(0,0,0,0.28)'
        ctx.fillRect(wx - 0.1, wy, 1.08, 0.16)
        ctx.fillStyle = pal[3]
        ctx.fillRect(wx - 0.16, wy - 0.18, 1.2, 0.16)

        // Split AC outdoor unit mounted beside an upper window
        if (fl === 1 && c === 2) {
          ctx.fillStyle = '#f1f5f9'
          ctx.fillRect(wx + 0.96, wy + 0.35, 0.56, 0.42)
          ctx.fillStyle = '#334155'
          ctx.beginPath()
          ctx.arc(wx + 1.16, wy + 0.56, 0.14, 0, Math.PI * 2)
          ctx.fill()
        }

        if (lit && s > 2.5) {
          lights.push({ x: sx + (wx + 0.44) * s, y: sy + (wy + 0.6) * s, r: clamp(s * 0.55, 3, 20), c: '254,225,135', a: 0.32 })
        }
      }
    }

    // Ground-Floor Covered Entrance Porch, Double Wooden Doors & Bougainvillea Vine
    ctx.fillStyle = '#271a12'
    ctx.fillRect(-0.68, -2.35, 1.36, 2.35)
    ctx.fillStyle = '#6b3e1e'
    ctx.fillRect(-0.6, -2.26, 0.57, 2.12)
    ctx.fillRect(0.03, -2.26, 0.57, 2.12)
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 0.035
    ctx.strokeRect(-0.52, -2.14, 0.41, 0.85)
    ctx.strokeRect(0.11, -2.14, 0.41, 0.85)
    // Porch canopy & stone steps
    ctx.fillStyle = pal[3]
    ctx.fillRect(-0.92, -2.52, 1.84, 0.18)
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(-0.88, -0.14, 1.76, 0.14)

    // Lush green bush & pink flowers at building corner
    ctx.fillStyle = '#15803d'
    ctx.beginPath()
    ctx.arc(-hw + 0.25, -0.35, 0.38, 0, Math.PI * 2)
    ctx.arc(-hw + 0.55, -0.25, 0.28, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ec4899'
    ctx.beginPath()
    ctx.arc(-hw + 0.2, -0.45, 0.08, 0, Math.PI * 2)
    ctx.arc(-hw + 0.42, -0.32, 0.07, 0, Math.PI * 2)
    ctx.fill()
    void side
  }

  private drawShop3D(
    ctx: CanvasRenderingContext2D,
    shopType: 'grocery' | 'stationary',
    worldX: number,
    seed: number,
    side: number,
    s: number,
    night: number,
    sx: number,
    sy: number,
    lights: Light[],
  ) {
    const isGrocery = shopType === 'grocery'
    const w = isGrocery ? 6.2 : 5.8
    const h = isGrocery ? 4.45 : 4.3
    const hw = w / 2
    const dxCam = this.camX - worldX
    const sideShift = clamp(dxCam * 0.16, -2.3, 2.3)
    const depthY = -0.58

    const wallMain = isGrocery ? '#f7ede2' : '#eef4f8'
    const wallMid = isGrocery ? '#e3c9a8' : '#cbd5e1'
    const wallDark = isGrocery ? '#8d5b32' : '#475569'
    const boardBg = isGrocery ? '#14532d' : '#1e3a8a'
    const boardBorder = isGrocery ? '#facc15' : '#fde047'

    // Ground ambient shadow + raised concrete shop platform & step
    ctx.fillStyle = 'rgba(0,0,0,0.44)'
    ctx.beginPath()
    ctx.ellipse(sideShift * 0.25, 0.06, hw + 1.35, 0.68, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#9ca3af'
    ctx.fillRect(-hw - 0.85, -0.18, w + 1.7, 0.22)
    ctx.fillStyle = '#6b7280'
    ctx.fillRect(-hw - 0.85, -0.05, w + 1.7, 0.08)

    // 3D Extruded Side Wall with masonry lines & wall poster
    const wallX = sideShift > 0 ? hw : -hw
    const sg = ctx.createLinearGradient(wallX, -h, wallX + sideShift, 0)
    sg.addColorStop(0, wallMid)
    sg.addColorStop(1, wallDark)
    ctx.fillStyle = sg
    ctx.beginPath()
    ctx.moveTo(wallX, -h)
    ctx.lineTo(wallX + sideShift, -h + depthY)
    ctx.lineTo(wallX + sideShift, depthY * 0.38)
    ctx.lineTo(wallX, 0)
    ctx.closePath()
    ctx.fill()

    if (Math.abs(sideShift) > 0.4) {
      // Painted advertisement mural on the side wall (classic Indian shop wall ad!)
      const mx = wallX + sideShift * 0.22
      const mw = sideShift * 0.56
      ctx.fillStyle = isGrocery ? '#b91c1c' : '#0369a1'
      ctx.fillRect(Math.min(mx, mx + mw), -2.7 + depthY * 0.45, Math.abs(mw), 1.35)
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 0.04
      ctx.strokeRect(Math.min(mx, mx + mw), -2.7 + depthY * 0.45, Math.abs(mw), 1.35)
    }

    // 3D Concrete Roof Slab & Parapet
    ctx.fillStyle = wallDark
    ctx.beginPath()
    ctx.moveTo(-hw - 0.18, -h)
    ctx.lineTo(hw + 0.18, -h)
    ctx.lineTo(hw + 0.18 + sideShift, -h + depthY)
    ctx.lineTo(-hw - 0.18 + sideShift, -h + depthY)
    ctx.closePath()
    ctx.fill()

    // Front Shop Structure with Side Pillars
    const fg = ctx.createLinearGradient(-hw, -h, hw, 0)
    fg.addColorStop(0, wallMain)
    fg.addColorStop(1, wallMid)
    ctx.fillStyle = fg
    ctx.fillRect(-hw, -h, w, h)

    // Deep Warm-Lit Interior Room
    const inW = w - 0.9
    const inH = 2.8
    const inG = ctx.createLinearGradient(0, -inH, 0, -0.8)
    inG.addColorStop(0, night > 0.2 ? '#fef9c3' : '#6b4423')
    inG.addColorStop(0.3, night > 0.2 ? '#fde047' : '#4a2e16')
    inG.addColorStop(1, '#26170b')
    ctx.fillStyle = inG
    ctx.fillRect(-inW / 2, -inH, inW, inH)

    // Ceiling Tube Light Fixture inside shop
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-inW * 0.35, -inH + 0.1, inW * 0.7, 0.07)

    // Realistic Stocked Wooden Shelving (natural muted packaging, jars, books—not flat neon blocks)
    const shelfGoods = isGrocery
      ? ['#d97706', '#b91c1c', '#15803d', '#fef3c7', '#0369a1', '#9a3412', '#eab308']
      : ['#1e3a8a', '#7f1d1d', '#14532d', '#f5f5f4', '#92400e', '#3730a3', '#b45309']

    for (let shelf = 0; shelf < 3; shelf++) {
      const syShelf = -2.42 + shelf * 0.54
      // Wooden plank + shadow underneath
      ctx.fillStyle = '#3e2212'
      ctx.fillRect(-inW / 2 + 0.08, syShelf + 0.34, inW - 0.16, 0.07)
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.fillRect(-inW / 2 + 0.08, syShelf + 0.41, inW - 0.16, 0.08)

      const itemsPerRow = isGrocery ? 8 : 11
      for (let b = 0; b < itemsPerRow; b++) {
        const bx = -inW / 2 + 0.18 + b * ((inW - 0.36) / itemsPerRow)
        if (isGrocery) {
          if (shelf === 0) {
            // Top shelf: Glass Martabaan Jars with red lids & spice contents
            ctx.fillStyle = 'rgba(224,242,254,0.65)'
            ctx.beginPath()
            ctx.roundRect(bx, syShelf + 0.04, 0.34, 0.3, 0.06)
            ctx.fill()
            ctx.fillStyle = shelfGoods[(b + Math.round(seed * 5)) % shelfGoods.length]
            ctx.fillRect(bx + 0.04, syShelf + 0.12, 0.26, 0.2)
            ctx.fillStyle = '#dc2626'
            ctx.fillRect(bx + 0.03, syShelf + 0.01, 0.28, 0.05)
          } else {
            // Lower shelves: Shaded grocery cartons & oil tins with label bands
            const col = shelfGoods[(b + shelf * 3 + Math.round(seed * 7)) % shelfGoods.length]
            const bh = 0.24 + (b % 2) * 0.05
            ctx.fillStyle = col
            ctx.fillRect(bx, syShelf + 0.34 - bh, 0.38, bh)
            ctx.fillStyle = 'rgba(255,255,255,0.55)'
            ctx.fillRect(bx + 0.05, syShelf + 0.34 - bh * 0.65, 0.28, bh * 0.28)
          }
        } else {
          // Stationary shelves: Upright & slightly tilted books, files & registers with spine labels
          const col = shelfGoods[(b + shelf * 2 + Math.round(seed * 9)) % shelfGoods.length]
          const bh = 0.28 + (b % 3) * 0.03
          ctx.fillStyle = col
          ctx.fillRect(bx, syShelf + 0.34 - bh, 0.26, bh)
          ctx.fillStyle = 'rgba(255,255,255,0.75)'
          ctx.fillRect(bx + 0.05, syShelf + 0.34 - bh + 0.05, 0.16, 0.05)
        }
      }
    }

    // Shopkeeper inside behind counter
    const skBob = Math.sin(this.frame * 0.05 + seed * 10) * 0.02
    ctx.fillStyle = isGrocery ? '#ea580c' : '#0284c7'
    ctx.beginPath()
    ctx.arc(0.45, -1.26 + skBob, 0.26, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#d69e72'
    ctx.beginPath()
    ctx.arc(0.45, -1.44 + skBob, 0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c1917'
    ctx.beginPath()
    ctx.arc(0.45, -1.48 + skBob, 0.155, Math.PI, 0)
    ctx.fill()

    // Front Display Counter & Rich Exterior Props
    if (isGrocery) {
      // Teakwood counter with steel top & weighing scale
      const cntG = ctx.createLinearGradient(0, -1.04, 0, 0)
      cntG.addColorStop(0, '#9a6534')
      cntG.addColorStop(1, '#5c3317')
      ctx.fillStyle = cntG
      ctx.fillRect(-inW / 2, -1.0, inW, 1.0)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(-inW / 2 - 0.05, -1.06, inW + 0.1, 0.08)

      // Digital Weighing Scale on counter
      ctx.fillStyle = '#334155'
      ctx.fillRect(-0.35, -1.16, 0.44, 0.1)
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(-0.4, -1.21, 0.54, 0.05)

      // Rolled-top Jute Grain Sacks (Bori) with granular dal/rice mounds
      const grainCols = ['#eab308', '#f8fafc', '#ea580c']
      for (let k = 0; k < 3; k++) {
        const kx = -hw + 0.65 + k * 0.72
        const sackG = ctx.createLinearGradient(kx - 0.3, -0.82, kx + 0.3, 0)
        sackG.addColorStop(0, '#b4833e')
        sackG.addColorStop(1, '#714b1c')
        ctx.fillStyle = sackG
        ctx.beginPath()
        ctx.roundRect(kx - 0.28, -0.82, 0.56, 0.82, 0.12)
        ctx.fill()
        // Folded burlap rim
        ctx.strokeStyle = '#d6a866'
        ctx.lineWidth = 0.06
        ctx.beginPath()
        ctx.ellipse(kx, -0.8, 0.25, 0.08, 0, 0, Math.PI * 2)
        ctx.stroke()
        // Grain mound inside
        ctx.fillStyle = grainCols[k]
        ctx.beginPath()
        ctx.ellipse(kx, -0.81, 0.21, 0.07, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      // Slanted Wooden Vegetable/Fruit Crates on right side of veranda
      ctx.fillStyle = '#78350f'
      ctx.fillRect(hw - 1.65, -0.68, 1.35, 0.68)
      ctx.strokeStyle = '#451a03'
      ctx.lineWidth = 0.04
      ctx.strokeRect(hw - 1.65, -0.68, 1.35, 0.68)
      // Shaded Tomatoes & Bananas
      ctx.fillStyle = '#dc2626'
      for (let t = 0; t < 4; t++) {
        ctx.beginPath()
        ctx.arc(hw - 1.45 + t * 0.22, -0.72, 0.11, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#facc15'
      ctx.beginPath()
      ctx.ellipse(hw - 0.55, -0.72, 0.22, 0.11, -0.2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // Stationary Shop: Angled Glass Display Showcase Counter
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(-inW / 2, -1.04, inW, 1.04)
      // Glass display window showing notebooks, geometry boxes & pens
      const glassG = ctx.createLinearGradient(-inW / 2, -0.96, inW / 2, -0.45)
      glassG.addColorStop(0, 'rgba(224,242,254,0.85)')
      glassG.addColorStop(1, 'rgba(125,211,252,0.55)')
      ctx.fillStyle = glassG
      ctx.fillRect(-inW / 2 + 0.14, -0.96, inW - 0.28, 0.48)
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = shelfGoods[k % shelfGoods.length]
        ctx.fillRect(-inW / 2 + 0.3 + k * 0.72, -0.88, 0.46, 0.3)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(-inW / 2 + 0.36 + k * 0.72, -0.82, 0.34, 0.08)
      }
      // Hanging School Backpacks with straps & front pockets on left pillar
      const bagCols = ['#dc2626', '#2563eb', '#d97706']
      for (let k = 0; k < 3; k++) {
        const by = -2.45 + k * 0.62
        ctx.fillStyle = bagCols[k]
        ctx.beginPath()
        ctx.roundRect(-hw + 0.08, by, 0.38, 0.48, 0.09)
        ctx.fill()
        ctx.fillStyle = 'rgba(0,0,0,0.22)'
        ctx.fillRect(-hw + 0.14, by + 0.22, 0.26, 0.2)
      }
      // Tall Metal Bin with Rolled Pastel Chart Papers on right
      ctx.fillStyle = '#475569'
      ctx.fillRect(hw - 0.68, -1.02, 0.48, 1.02)
      const chartCols = ['#f472b6', '#38bdf8', '#facc15', '#4ade80']
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = chartCols[k]
        ctx.fillRect(hw - 0.62 + k * 0.1, -1.42, 0.075, 0.42)
      }
    }

    // Sloped 3D Corrugated Tin Overhang Awning + Cast Shadow on Shopfront
    const awY = -inH - 0.04
    ctx.fillStyle = 'rgba(0,0,0,0.34)'
    ctx.fillRect(-inW / 2, awY, inW, 0.35)

    const awG = ctx.createLinearGradient(0, awY - 0.45, 0, awY + 0.05)
    awG.addColorStop(0, isGrocery ? '#15803d' : '#1d4ed8')
    awG.addColorStop(1, isGrocery ? '#14532d' : '#1e3a8a')
    ctx.fillStyle = awG
    ctx.beginPath()
    ctx.moveTo(-hw - 0.15, awY - 0.42)
    ctx.lineTo(hw + 0.15, awY - 0.42)
    ctx.lineTo(hw + 0.32, awY + 0.04)
    ctx.lineTo(-hw - 0.32, awY + 0.04)
    ctx.closePath()
    ctx.fill()
    // Awning corrugated ribs & trim
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 0.04
    for (let r = -hw; r <= hw; r += 0.45) {
      ctx.beginPath()
      ctx.moveTo(r, awY - 0.4)
      ctx.lineTo(r * 1.08, awY + 0.03)
      ctx.stroke()
    }
    ctx.fillStyle = boardBorder
    ctx.fillRect(-hw - 0.32, awY + 0.02, w + 0.64, 0.08)

    // Hanging snack/shampoo sachets under grocery awning
    if (isGrocery) {
      const stripCols = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#f97316']
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = stripCols[k]
        ctx.fillRect(-inW / 2 + 0.35 + k * 0.92, awY + 0.1, 0.18, 0.52)
      }
    }

    // Mounted 3D Signboard with Gooseneck Lamps
    ctx.fillStyle = '#09090b'
    ctx.fillRect(-hw + 0.08, -h + 0.1, w - 0.16, 0.98)
    const sbG = ctx.createLinearGradient(0, -h + 0.16, 0, -h + 1.0)
    sbG.addColorStop(0, boardBg)
    sbG.addColorStop(1, '#09090b')
    ctx.fillStyle = sbG
    ctx.fillRect(-hw + 0.16, -h + 0.16, w - 0.32, 0.86)
    ctx.strokeStyle = boardBorder
    ctx.lineWidth = 0.06
    ctx.strokeRect(-hw + 0.16, -h + 0.16, w - 0.32, 0.86)

    // Signboard top lamps
    for (const lx of [-hw * 0.55, hw * 0.55]) {
      ctx.fillStyle = '#e4e4e7'
      ctx.fillRect(lx - 0.08, -h - 0.06, 0.16, 0.14)
    }

    if (s > 3.2) {
      ctx.fillStyle = boardBorder
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const title = isGrocery
        ? seed > 0.5
          ? 'SHARMA KIRANA STORE'
          : 'GUPTA GENERAL STORE'
        : seed > 0.5
          ? 'VIDYA BOOK DEPOT'
          : 'MODERN STATIONARY'
      textM(ctx, title, 0, -h + 0.59, 0.34, s)
    }

    if (night > 0.2 && s > 2.5) {
      lights.push({ x: sx, y: sy - 2.4 * s, r: clamp(s * 0.95, 5, 34), c: '255,235,170', a: 0.32 })
    }
    void side
  }

  private drawPedestrian(
    ctx: CanvasRenderingContext2D,
    seed: number,
    role: 'walk' | 'shop' | 'chat',
    dir: -1 | 0 | 1,
    cycle: number,
    side: number,
  ) {
    const isWalking = role === 'walk'
    // Smooth walking cycle with asymmetric knee lift & natural weight shift
    const stride = isWalking ? Math.sin(cycle) : Math.sin(cycle) * 0.06
    const oppStride = isWalking ? Math.sin(cycle + Math.PI) : -stride
    const liftL = isWalking ? Math.max(0, Math.cos(cycle)) * 0.18 : 0
    const liftR = isWalking ? Math.max(0, Math.cos(cycle + Math.PI)) * 0.18 : 0
    const bob = isWalking ? Math.abs(Math.sin(cycle)) * 0.075 : Math.sin(cycle * 0.8) * 0.018
    const lean = isWalking ? 0.06 : 0

    // Facing direction: walkers face along their path; shoppers face the shop; chatters face each other
    const facing = isWalking ? (dir === 1 ? 1 : -1) : role === 'shop' ? side : dir || 1

    const isFemale = seed > 0.56
    const topCols = ['#1d4ed8', '#b91c1c', '#15803d', '#d97706', '#6d28d9', '#0e7490', '#be185d', '#f1f5f9']
    const botCols = ['#1e293b', '#334155', '#18181b', '#5c4033', '#1e3a8a']
    const skinCols = ['#d69e72', '#c6865c', '#b57348', '#e0ac84']
    const topCol = topCols[Math.floor(seed * topCols.length) % topCols.length]
    const botCol = botCols[Math.floor(seed * 13 * botCols.length) % botCols.length]
    const skin = skinCols[Math.floor(seed * 7 * skinCols.length) % skinCols.length]
    const hasBag = !isWalking ? seed > 0.35 : seed > 0.5
    const hasUmbrella = this.rainAmt > 0.35 && seed > 0.32

    // Grounded soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)'
    ctx.beginPath()
    ctx.ellipse(0, 0.02, 0.38, 0.11, 0, 0, Math.PI * 2)
    ctx.fill()

    // Articulated Two-Segment Legs (Thigh -> Knee -> Calf -> Shoe)
    const drawLeg = (hipX: number, swing: number, kneeLift: number, shade: number) => {
      const hipY = -0.82 + bob
      const kneeX = hipX + swing * 0.24 + facing * kneeLift * 0.35
      const kneeY = -0.44 + bob - kneeLift * 0.55
      const footX = hipX + swing * 0.42 - facing * kneeLift * 0.12
      const footY = -0.05 - kneeLift * 0.65

      ctx.strokeStyle = this.shadeHex(botCol, shade)
      ctx.lineWidth = 0.145
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(hipX, hipY)
      ctx.lineTo(kneeX, kneeY)
      ctx.lineTo(footX, footY)
      ctx.stroke()

      // Shoe/sandal
      ctx.fillStyle = '#18181b'
      ctx.beginPath()
      ctx.ellipse(footX + facing * 0.05, footY + 0.02, 0.11, 0.045, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    // Back leg first, then front leg for natural depth
    drawLeg(-0.08 * facing, oppStride, liftR, 0.78)
    drawLeg(0.08 * facing, stride, liftL, 1.0)

    // Back arm swinging in natural opposition
    const drawArm = (shoulderX: number, swing: number, gesture: number, isFront: boolean) => {
      const syArm = -1.32 + bob
      const elbowX = shoulderX + lean + swing * 0.2 + gesture * 0.16
      const elbowY = -1.04 + bob - gesture * 0.1
      const handX = shoulderX + lean + swing * 0.34 + gesture * 0.32
      const handY = -0.78 + bob - gesture * 0.28

      ctx.strokeStyle = isFront ? topCol : this.shadeHex(topCol, 0.75)
      ctx.lineWidth = 0.11
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(shoulderX + lean * 0.5, syArm)
      ctx.lineTo(elbowX, elbowY)
      ctx.stroke()

      ctx.strokeStyle = skin
      ctx.lineWidth = 0.09
      ctx.beginPath()
      ctx.moveTo(elbowX, elbowY)
      ctx.lineTo(handX, handY)
      ctx.stroke()

      return { handX, handY }
    }

    const gestureAmt =
      role === 'shop'
        ? Math.max(0, Math.sin(cycle * 1.1)) * 0.85
        : role === 'chat'
          ? Math.max(0, Math.sin(cycle * 1.4)) * 0.65
          : 0

    drawArm(-0.12 * facing, stride, 0, false)

    // Shaded Torso (Kurti/Saree or Shirt/Kurta)
    const tg = ctx.createLinearGradient(-0.24, -1.42 + bob, 0.24, -0.75 + bob)
    tg.addColorStop(0, this.shadeHex(topCol, 1.15))
    tg.addColorStop(1, this.shadeHex(topCol, 0.72))
    ctx.fillStyle = tg
    ctx.beginPath()
    if (isFemale) {
      // Flared Kurti / Saree silhouette
      ctx.moveTo(-0.2 + lean, -1.4 + bob)
      ctx.lineTo(0.2 + lean, -1.4 + bob)
      ctx.lineTo(0.3, -0.52 + bob)
      ctx.lineTo(-0.3, -0.52 + bob)
      ctx.closePath()
      ctx.fill()
      // Dupatta / Saree pallu diagonal border
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 0.055
      ctx.beginPath()
      ctx.moveTo(-0.18 + lean, -1.38 + bob)
      ctx.lineTo(0.24, -0.62 + bob)
      ctx.stroke()
    } else {
      ctx.roundRect(-0.22 + lean * 0.5, -1.4 + bob, 0.44, 0.66, 0.09)
      ctx.fill()
    }

    // Front arm + swaying shopping bag (Thaila) or Umbrella
    const frontHand = drawArm(0.12 * facing, oppStride, gestureAmt, true)
    if (hasBag && !hasUmbrella) {
      const bagCol = seed > 0.75 ? '#eab308' : seed > 0.55 ? '#dc2626' : '#16a34a'
      ctx.fillStyle = bagCol
      ctx.beginPath()
      ctx.roundRect(frontHand.handX - 0.11, frontHand.handY, 0.24, 0.3, 0.04)
      ctx.fill()
      ctx.strokeStyle = '#fef3c7'
      ctx.lineWidth = 0.025
      ctx.beginPath()
      ctx.arc(frontHand.handX + 0.01, frontHand.handY, 0.07, Math.PI, 0)
      ctx.stroke()
    }

    // Neck, 3D-Shaded Head & Hair (turned subtly toward facing direction)
    ctx.fillStyle = skin
    ctx.fillRect(-0.06 + lean, -1.5 + bob, 0.12, 0.12)
    const headX = lean * 1.1 + facing * 0.03
    const headY = -1.61 + bob
    const hg = ctx.createRadialGradient(headX - 0.04, headY - 0.05, 0.02, headX, headY, 0.19)
    hg.addColorStop(0, '#f3cfb3')
    hg.addColorStop(0.6, skin)
    hg.addColorStop(1, '#6b3e24')
    ctx.fillStyle = hg
    ctx.beginPath()
    ctx.arc(headX, headY, 0.175, 0, Math.PI * 2)
    ctx.fill()

    // Hair (bun/long hair for female, neat crop for male)
    ctx.fillStyle = '#1c1917'
    ctx.beginPath()
    ctx.arc(headX - facing * 0.02, headY - 0.04, 0.182, Math.PI * 0.92, Math.PI * 2.08)
    ctx.fill()
    if (isFemale) {
      ctx.beginPath()
      ctx.arc(headX - facing * 0.17, headY + 0.02, 0.085, 0, Math.PI * 2)
      ctx.fill()
    }

    // Open Monsoon Umbrella when raining!
    if (hasUmbrella) {
      const ux = frontHand.handX + facing * 0.06
      const uy = headY - 0.56
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 0.035
      ctx.beginPath()
      ctx.moveTo(frontHand.handX, frontHand.handY)
      ctx.lineTo(ux, uy)
      ctx.stroke()
      const umbCol = seed > 0.65 ? '#2563eb' : seed > 0.48 ? '#dc2626' : '#18181b'
      ctx.fillStyle = umbCol
      ctx.beginPath()
      ctx.arc(ux, uy + 0.14, 0.68, Math.PI, 0)
      ctx.closePath()
      ctx.fill()
    }
  }

  private shadeHex(hex: string, factor: number): string {
    const clean = hex.replace('#', '')
    const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
    if (Number.isNaN(num)) return hex
    const r = clamp(Math.round(((num >> 16) & 255) * factor), 0, 255)
    const g = clamp(Math.round(((num >> 8) & 255) * factor), 0, 255)
    const b = clamp(Math.round((num & 255) * factor), 0, 255)
    return `rgb(${r},${g},${b})`
  }

  private drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, s: number, night: number) {
    const detail = s > 4.5
    const hiDetail = s > 10
    const dxCam = this.camX - v.x
    const sideShift = clamp(dxCam * 0.14, -0.78, 0.78)
    const depthY = -0.3
    const bounce = Math.sin(this.frame * 0.34 + v.seed) * 0.028

    // Soft multi-layered ground shadow directly under chassis
    const isSmall = v.kind === 'car' || v.kind === 'ocar' || v.kind === 'auto'
    const shW = v.kind === 'auto' ? 0.92 : isSmall ? 1.2 : 1.62
    const shG = ctx.createRadialGradient(sideShift * 0.25, -0.02, 0.15, sideShift * 0.25, -0.02, shW)
    shG.addColorStop(0, 'rgba(0,0,0,0.68)')
    shG.addColorStop(0.65, 'rgba(0,0,0,0.34)')
    shG.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = shG
    ctx.beginPath()
    ctx.ellipse(sideShift * 0.25, -0.02, shW, 0.28, 0, 0, Math.PI * 2)
    ctx.fill()

    const isTurning = Math.abs(v.targetX - v.x) > 0.12
    ctx.save()
    ctx.translate(0, bounce)
    if (isTurning) ctx.rotate(v.blinkDir * 0.032)

    const lightCol = this.shadeHex(v.color, 1.18)
    const midCol = v.color
    const darkCol = this.shadeHex(v.color, 0.56)
    const deepCol = this.shadeHex(v.color, 0.36)

    const draw3DBox = (
      x: number,
      y: number,
      w: number,
      h: number,
      frontTop: string,
      frontBot: string,
      sideCol: string,
      roofCol: string,
      radius = 0.08,
    ) => {
      // 3D Extruded Side Wall
      if (Math.abs(sideShift) > 0.03) {
        const sx = sideShift > 0 ? x + w : x
        const sg = ctx.createLinearGradient(sx, y, sx + sideShift, y + h)
        sg.addColorStop(0, sideCol)
        sg.addColorStop(1, this.shadeHex(sideCol, 0.65))
        ctx.fillStyle = sg
        ctx.beginPath()
        ctx.moveTo(sx, y + radius * 0.5)
        ctx.lineTo(sx + sideShift, y + depthY)
        ctx.lineTo(sx + sideShift, y + h + depthY * 0.45)
        ctx.lineTo(sx, y + h)
        ctx.closePath()
        ctx.fill()
      }
      // 3D Extruded Roof Plane
      ctx.fillStyle = roofCol
      ctx.beginPath()
      ctx.moveTo(x + radius * 0.4, y)
      ctx.lineTo(x + w - radius * 0.4, y)
      ctx.lineTo(x + w + sideShift, y + depthY)
      ctx.lineTo(x + sideShift, y + depthY)
      ctx.closePath()
      ctx.fill()
      // Metallic Front/Rear Face with subtle panel bevel
      const g = ctx.createLinearGradient(x, y, x, y + h)
      g.addColorStop(0, frontTop)
      g.addColorStop(0.55, frontBot)
      g.addColorStop(1, sideCol)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, radius)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'
      ctx.lineWidth = 0.035
      ctx.stroke()
    }

    const drawWheel = (x: number, w: number, h: number, dual = false) => {
      const wg = ctx.createLinearGradient(x, 0, x + w, 0)
      wg.addColorStop(0, '#09090b')
      wg.addColorStop(0.45, '#2b2b33')
      wg.addColorStop(1, '#09090b')
      ctx.fillStyle = wg
      ctx.beginPath()
      ctx.roundRect(x, -h, w, h, 0.06)
      ctx.fill()
      if (dual) {
        ctx.fillStyle = '#050507'
        ctx.fillRect(x + w * 0.47, -h, w * 0.06, h)
      }
    }

    const drawGlass = (x: number, y: number, w: number, h: number, radius = 0.08) => {
      const gg = ctx.createLinearGradient(x, y, x + w, y + h)
      gg.addColorStop(0, night > 0.4 ? '#0f172a' : '#2c4c6e')
      gg.addColorStop(0.45, night > 0.4 ? '#1e293b' : '#4a759e')
      gg.addColorStop(1, '#0c1522')
      ctx.fillStyle = gg
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, radius)
      ctx.fill()
      // Diagonal sky specular glare
      ctx.fillStyle = `rgba(255,255,255,${night > 0.4 ? 0.14 : 0.26})`
      ctx.beginPath()
      ctx.moveTo(x + w * 0.12, y + 0.03)
      ctx.lineTo(x + w * 0.34, y + 0.03)
      ctx.lineTo(x + w * 0.18, y + h - 0.03)
      ctx.lineTo(x + w * 0.04, y + h - 0.03)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#0b0e14'
      ctx.lineWidth = 0.04
      ctx.strokeRect(x, y, w, h)
    }

    if (v.kind === 'truck') {
      // Same-lane Indian Desi Cargo Truck (Rear View)
      // Underbody axle & differential
      ctx.fillStyle = '#18181b'
      ctx.fillRect(-1.12, -0.58, 2.24, 0.18)
      ctx.beginPath()
      ctx.arc(0, -0.48, 0.2, 0, Math.PI * 2)
      ctx.fill()
      drawWheel(-1.26, 0.52, 0.88, true)
      drawWheel(0.74, 0.52, 0.88, true)

      // 3D Arched Blue Tarpaulin Roof
      const tarpCol = '#1e3a8a'
      ctx.fillStyle = tarpCol
      ctx.beginPath()
      ctx.moveTo(-1.3, -3.56)
      ctx.quadraticCurveTo(0, -4.08, 1.3, -3.56)
      ctx.lineTo(1.3 + sideShift, -3.56 + depthY)
      ctx.quadraticCurveTo(sideShift, -4.08 + depthY, -1.3 + sideShift, -3.56 + depthY)
      ctx.closePath()
      ctx.fill()

      // Main 3D Cargo Box
      draw3DBox(-1.3, -3.58, 2.6, 2.68, lightCol, midCol, darkCol, v.color2, 0.06)

      // Side-wall horizontal plank stripe if side is visible
      if (Math.abs(sideShift) > 0.08) {
        const sx = sideShift > 0 ? 1.3 : -1.3
        ctx.strokeStyle = '#ffc93c'
        ctx.lineWidth = 0.07
        ctx.beginPath()
        ctx.moveTo(sx, -2.2)
        ctx.lineTo(sx + sideShift, -2.2 + depthY * 0.7)
        ctx.stroke()
      }

      // Top decorative crown & colorful border frame
      ctx.fillStyle = v.color2
      ctx.fillRect(-1.3, -3.58, 2.6, 0.34)
      ctx.fillStyle = '#ffc93c'
      ctx.fillRect(-1.3, -3.25, 2.6, 0.08)
      ctx.strokeStyle = '#ffc93c'
      ctx.lineWidth = 0.06
      ctx.strokeRect(-1.18, -3.12, 2.36, 1.98)
      ctx.strokeStyle = '#10a39a'
      ctx.lineWidth = 0.035
      ctx.strokeRect(-1.1, -3.04, 2.2, 1.82)

      // Wooden cargo door vertical seam lines
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'
      ctx.lineWidth = 0.03
      for (const gx of [-0.55, 0, 0.55]) {
        ctx.beginPath()
        ctx.moveTo(gx, -3.04)
        ctx.lineTo(gx, -1.2)
        ctx.stroke()
      }

      // Steel Rear Bumper + Red/White Chevron Reflective Tape
      ctx.fillStyle = '#232329'
      ctx.fillRect(-1.36, -1.0, 2.72, 0.24)
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#f8fafc'
        ctx.fillRect(-1.26 + k * 0.32, -0.92, 0.24, 0.08)
      }

      // Mudflaps with yellow reflector strips
      ctx.fillStyle = '#111114'
      ctx.fillRect(-1.24, -0.76, 0.48, 0.32)
      ctx.fillRect(0.76, -0.76, 0.48, 0.32)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(-1.18, -0.52, 0.36, 0.05)
      ctx.fillRect(0.82, -0.52, 0.36, 0.05)

      // Classic hanging black shoe (Nazar Battu)
      ctx.strokeStyle = '#52525b'
      ctx.lineWidth = 0.03
      ctx.beginPath()
      ctx.moveTo(0, -0.76)
      ctx.lineTo(0, -0.52)
      ctx.stroke()
      ctx.fillStyle = '#111114'
      ctx.beginPath()
      ctx.ellipse(0, -0.45, 0.09, 0.14, 0.15, 0, Math.PI * 2)
      ctx.fill()

      // Multi-lens Tail Lights (Red Brake + Amber Indicator) + Glow
      for (const lx of [-1.18, 0.84]) {
        ctx.fillStyle = '#18181b'
        ctx.fillRect(lx - 0.03, -1.32, 0.4, 0.22)
        ctx.fillStyle = '#ff2424'
        ctx.fillRect(lx, -1.29, 0.22, 0.16)
        ctx.fillStyle = '#f59e0b'
        ctx.fillRect(lx + 0.23, -1.29, 0.11, 0.16)
      }
      ctx.fillStyle = `rgba(255,36,36,${0.25 + night * 0.35})`
      ctx.beginPath()
      ctx.arc(-1.05, -1.21, 0.3, 0, Math.PI * 2)
      ctx.arc(0.97, -1.21, 0.3, 0, Math.PI * 2)
      ctx.fill()

      // Yellow Commercial Number Plate
      ctx.fillStyle = '#facc15'
      ctx.fillRect(-0.42, -1.28, 0.84, 0.22)
      ctx.strokeStyle = '#18181b'
      ctx.lineWidth = 0.025
      ctx.strokeRect(-0.42, -1.28, 0.84, 0.22)

      if (detail) {
        ctx.fillStyle = '#fef08a'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        textM(ctx, 'HORN OK PLEASE', 0, -2.35, 0.29, s)
        ctx.fillStyle = '#ffffff'
        textM(ctx, 'USE DIPPER AT NIGHT', 0, -1.82, 0.16, s)
        if (hiDetail) {
          ctx.fillStyle = '#111114'
          textM(ctx, 'BR 09 GD 4120', 0, -1.17, 0.11, s)
        }
      }
    } else if (v.kind === 'car') {
      // Same-lane Modern Indian Car/SUV (Rear View)
      drawWheel(-0.92, 0.36, 0.46)
      drawWheel(0.56, 0.36, 0.46)

      // Side mirrors protruding left & right
      ctx.fillStyle = darkCol
      ctx.beginPath()
      ctx.roundRect(-1.08, -1.24, 0.18, 0.11, 0.04)
      ctx.roundRect(0.9, -1.24, 0.18, 0.11, 0.04)
      ctx.fill()

      // Lower sculpted body
      draw3DBox(-0.96, -1.14, 1.92, 0.78, lightCol, midCol, darkCol, lightCol, 0.12)

      // 3D Tapered Cabin Greenhouse + Roof
      const roofShift = sideShift * 0.75
      if (Math.abs(roofShift) > 0.04) {
        ctx.fillStyle = deepCol
        ctx.beginPath()
        if (roofShift > 0) {
          ctx.moveTo(0.76, -1.14)
          ctx.lineTo(0.56, -1.62)
          ctx.lineTo(0.56 + roofShift, -1.62 + depthY * 0.65)
          ctx.lineTo(0.76 + roofShift, -1.14 + depthY * 0.65)
        } else {
          ctx.moveTo(-0.76, -1.14)
          ctx.lineTo(-0.56, -1.62)
          ctx.lineTo(-0.56 + roofShift, -1.62 + depthY * 0.65)
          ctx.lineTo(-0.76 + roofShift, -1.14 + depthY * 0.65)
        }
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = lightCol
      ctx.beginPath()
      ctx.moveTo(-0.56, -1.62)
      ctx.lineTo(0.56, -1.62)
      ctx.lineTo(0.56 + roofShift, -1.62 + depthY * 0.65)
      ctx.lineTo(-0.56 + roofShift, -1.62 + depthY * 0.65)
      ctx.closePath()
      ctx.fill()

      // Rear pillars & cabin frame
      const cabG = ctx.createLinearGradient(0, -1.62, 0, -1.14)
      cabG.addColorStop(0, lightCol)
      cabG.addColorStop(1, midCol)
      ctx.fillStyle = cabG
      ctx.beginPath()
      ctx.moveTo(-0.78, -1.14)
      ctx.lineTo(-0.56, -1.62)
      ctx.lineTo(0.56, -1.62)
      ctx.lineTo(0.78, -1.14)
      ctx.closePath()
      ctx.fill()

      // Glossy Rear Windshield + Roof Spoiler + Third Brake Light
      drawGlass(-0.6, -1.54, 1.2, 0.36, 0.06)
      ctx.fillStyle = '#ff2424'
      ctx.fillRect(-0.18, -1.58, 0.36, 0.04)
      // Rear wiper blade
      ctx.strokeStyle = '#111114'
      ctx.lineWidth = 0.03
      ctx.beginPath()
      ctx.moveTo(0, -1.18)
      ctx.lineTo(0.24, -1.32)
      ctx.stroke()

      // Wrap-around LED Tail Lights + Chrome Trunk Strip
      ctx.fillStyle = '#e4e4e7'
      ctx.fillRect(-0.52, -1.03, 1.04, 0.04)
      ctx.fillStyle = '#ff1e24'
      ctx.beginPath()
      ctx.roundRect(-0.92, -1.08, 0.36, 0.16, 0.04)
      ctx.roundRect(0.56, -1.08, 0.36, 0.16, 0.04)
      ctx.fill()
      ctx.fillStyle = '#fde047'
      ctx.fillRect(-0.88, -0.96, 0.12, 0.04)
      ctx.fillRect(0.76, -0.96, 0.12, 0.04)

      // Black Rear Diffuser, Exhausts & White Number Plate
      ctx.fillStyle = '#18181b'
      ctx.beginPath()
      ctx.roundRect(-0.88, -0.52, 1.76, 0.17, 0.05)
      ctx.fill()
      ctx.fillStyle = '#a1a1aa'
      ctx.beginPath()
      ctx.arc(-0.62, -0.42, 0.055, 0, Math.PI * 2)
      ctx.arc(0.62, -0.42, 0.055, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(-0.3, -0.84, 0.6, 0.16)
      ctx.strokeStyle = '#27272a'
      ctx.lineWidth = 0.02
      ctx.strokeRect(-0.3, -0.84, 0.6, 0.16)
    } else if (v.kind === 'auto') {
      // Iconic Indian Yellow & Green Auto-Rickshaw (Rear View)
      drawWheel(-0.64, 0.25, 0.38)
      drawWheel(0.39, 0.25, 0.38)
      // Lower Yellow Body & Green Belt
      draw3DBox(-0.68, -1.06, 1.36, 0.72, '#fde047', '#eab308', '#ca8a04', '#166534', 0.1)
      ctx.fillStyle = '#15803d'
      ctx.fillRect(-0.68, -1.2, 1.36, 0.22)
      // Rounded Black Canvas Canopy Roof + Stitched Ribs + Rear Window
      const cg = ctx.createLinearGradient(0, -2.05, 0, -1.16)
      cg.addColorStop(0, '#27272a')
      cg.addColorStop(1, '#09090b')
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.moveTo(-0.68, -1.18)
      ctx.quadraticCurveTo(-0.68, -2.02, 0, -2.04)
      ctx.quadraticCurveTo(0.68, -2.02, 0.68, -1.18)
      ctx.closePath()
      ctx.fill()
      // Rear vinyl window cutout
      drawGlass(-0.34, -1.68, 0.68, 0.34, 0.05)
      // Engine louvres, chrome grab bar, lights & yellow plate
      ctx.fillStyle = '#18181b'
      for (let k = 0; k < 4; k++) ctx.fillRect(-0.24, -0.82 + k * 0.08, 0.48, 0.03)
      ctx.fillStyle = '#ff2424'
      ctx.beginPath()
      ctx.roundRect(-0.62, -0.74, 0.18, 0.13, 0.03)
      ctx.roundRect(0.44, -0.74, 0.18, 0.13, 0.03)
      ctx.fill()
      ctx.fillStyle = '#facc15'
      ctx.fillRect(-0.26, -0.5, 0.52, 0.14)
      ctx.strokeStyle = '#111'
      ctx.lineWidth = 0.02
      ctx.strokeRect(-0.26, -0.5, 0.52, 0.14)
    } else if (v.kind === 'otruck') {
      // Oncoming Indian Highway Truck (Front View)
      drawWheel(-1.24, 0.48, 0.82)
      drawWheel(0.76, 0.48, 0.82)

      // Protruding Truck Side Mirrors on brackets
      ctx.strokeStyle = '#52525b'
      ctx.lineWidth = 0.05
      ctx.beginPath()
      ctx.moveTo(-1.28, -2.75)
      ctx.lineTo(-1.52, -2.75)
      ctx.moveTo(1.28, -2.75)
      ctx.lineTo(1.52, -2.75)
      ctx.stroke()
      ctx.fillStyle = '#18181b'
      ctx.beginPath()
      ctx.roundRect(-1.6, -2.98, 0.14, 0.48, 0.04)
      ctx.roundRect(1.46, -2.98, 0.14, 0.48, 0.04)
      ctx.fill()

      // Main 3D Cabin Body
      draw3DBox(-1.28, -3.28, 2.56, 2.48, lightCol, midCol, darkCol, v.color2, 0.09)

      // Decorated Indian Crown / Luggage Carrier above cabin
      const crownG = ctx.createLinearGradient(0, -4.15, 0, -3.28)
      crownG.addColorStop(0, this.shadeHex(v.color2, 1.15))
      crownG.addColorStop(1, this.shadeHex(v.color2, 0.65))
      ctx.fillStyle = crownG
      ctx.beginPath()
      ctx.moveTo(-1.3, -3.28)
      ctx.quadraticCurveTo(0, -4.2, 1.3, -3.28)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#ffc93c'
      ctx.fillRect(-1.28, -3.32, 2.56, 0.09)
      if (detail) {
        ctx.fillStyle = '#fef08a'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        textM(ctx, 'ALL INDIA PERMIT', 0, -3.55, 0.2, s)
      }

      // Split Two-Pane Windshield + Center Pillar + Wipers
      drawGlass(-1.12, -3.08, 1.06, 0.94, 0.05)
      drawGlass(0.06, -3.08, 1.06, 0.94, 0.05)
      ctx.strokeStyle = '#111114'
      ctx.lineWidth = 0.04
      ctx.beginPath()
      ctx.moveTo(-0.55, -2.14)
      ctx.lineTo(-0.92, -2.55)
      ctx.moveTo(0.55, -2.14)
      ctx.lineTo(0.18, -2.55)
      ctx.stroke()

      // Chrome Slatted Radiator Grille + Emblem
      ctx.fillStyle = '#18181b'
      ctx.beginPath()
      ctx.roundRect(-0.84, -1.9, 1.68, 0.64, 0.06)
      ctx.fill()
      ctx.fillStyle = '#d4d4d8'
      for (let k = 0; k < 5; k++) ctx.fillRect(-0.76, -1.82 + k * 0.115, 1.52, 0.045)
      ctx.fillStyle = '#facc15'
      ctx.beginPath()
      ctx.ellipse(0, -1.58, 0.16, 0.1, 0, 0, Math.PI * 2)
      ctx.fill()

      // Heavy Steel Front Bumper + Safety Stripes + Number Plate
      ctx.fillStyle = '#27272a'
      ctx.fillRect(-1.35, -1.04, 2.7, 0.28)
      ctx.fillStyle = '#facc15'
      ctx.fillRect(-0.4, -0.98, 0.8, 0.17)

      // Twin Halogen Headlights + Amber Indicators
      for (const hx of [-1.02, 1.02]) {
        ctx.fillStyle = '#18181b'
        ctx.beginPath()
        ctx.arc(hx, -1.32, 0.22, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fff9db'
        ctx.beginPath()
        ctx.arc(hx, -1.32, 0.16, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#f59e0b'
      ctx.fillRect(-1.22, -1.64, 0.22, 0.12)
      ctx.fillRect(1.0, -1.64, 0.22, 0.12)
    } else if (v.kind === 'bus') {
      // Oncoming Highway AC Coach Bus (Front View)
      drawWheel(-1.22, 0.46, 0.74)
      drawWheel(0.76, 0.46, 0.74)

      // Roof AC Pod
      ctx.fillStyle = '#e5e7eb'
      ctx.beginPath()
      ctx.roundRect(-0.75, -3.65, 1.5, 0.28, 0.08)
      ctx.fill()

      // Long Coach Wing Mirrors
      ctx.strokeStyle = '#27272a'
      ctx.lineWidth = 0.05
      ctx.beginPath()
      ctx.moveTo(-1.34, -2.55)
      ctx.lineTo(-1.58, -2.85)
      ctx.moveTo(1.34, -2.55)
      ctx.lineTo(1.58, -2.85)
      ctx.stroke()
      ctx.fillStyle = '#111114'
      ctx.beginPath()
      ctx.roundRect(-1.66, -3.0, 0.14, 0.4, 0.04)
      ctx.roundRect(1.52, -3.0, 0.14, 0.4, 0.04)
      ctx.fill()

      // Main Sleek 3D Coach Body
      draw3DBox(-1.34, -3.4, 2.68, 2.66, lightCol, midCol, darkCol, '#e5e7eb', 0.14)

      // Illuminated Side Passenger Windows on 3D Extruded Side Wall!
      if (Math.abs(sideShift) > 0.08) {
        const sx = sideShift > 0 ? 1.34 : -1.34
        ctx.fillStyle = night > 0.3 ? 'rgba(254, 240, 138, 0.75)' : '#1e3247'
        ctx.beginPath()
        ctx.moveTo(sx, -2.85)
        ctx.lineTo(sx + sideShift * 0.9, -2.85 + depthY * 0.9)
        ctx.lineTo(sx + sideShift * 0.9, -1.85 + depthY * 0.7)
        ctx.lineTo(sx, -1.85)
        ctx.closePath()
        ctx.fill()
      }

      // White Coach Livery Racing Stripe
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(-1.34, -1.62, 2.68, 0.22)
      ctx.fillStyle = '#ffc93c'
      ctx.fillRect(-1.34, -1.4, 2.68, 0.07)

      // Panoramic Curved Windshield + Destination LED Board + Wipers
      drawGlass(-1.18, -3.14, 2.36, 1.36, 0.09)
      ctx.fillStyle = '#09090b'
      ctx.fillRect(-0.88, -3.1, 1.76, 0.24)
      if (detail) {
        ctx.fillStyle = '#fb923c'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        textM(ctx, 'PATNA • VARANASI', 0, -2.98, 0.15, s)
      }
      ctx.strokeStyle = '#111114'
      ctx.lineWidth = 0.035
      ctx.beginPath()
      ctx.moveTo(-0.4, -1.78)
      ctx.lineTo(-0.95, -2.35)
      ctx.moveTo(0.4, -1.78)
      ctx.lineTo(0.95, -2.35)
      ctx.stroke()

      // Roof Marker Lights
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(-1.12, -3.28, 0.06, 0, Math.PI * 2)
      ctx.arc(1.12, -3.28, 0.06, 0, Math.PI * 2)
      ctx.fill()

      // Lower Front Grille, Bumper & Bright Dual Projector Headlights
      ctx.fillStyle = '#18181b'
      ctx.beginPath()
      ctx.roundRect(-0.7, -1.24, 1.4, 0.34, 0.06)
      ctx.fill()
      ctx.fillStyle = '#fff9db'
      ctx.beginPath()
      ctx.roundRect(-1.2, -1.22, 0.38, 0.2, 0.05)
      ctx.roundRect(0.82, -1.22, 0.38, 0.2, 0.05)
      ctx.fill()
      ctx.fillStyle = '#facc15'
      ctx.fillRect(-0.34, -0.92, 0.68, 0.14)
    } else {
      // Oncoming Modern Indian Car/SUV (Front View)
      drawWheel(-0.9, 0.36, 0.44)
      drawWheel(0.54, 0.36, 0.44)

      // Side Mirrors
      ctx.fillStyle = darkCol
      ctx.beginPath()
      ctx.roundRect(-1.06, -1.2, 0.18, 0.1, 0.04)
      ctx.roundRect(0.88, -1.2, 0.18, 0.1, 0.04)
      ctx.fill()

      // Sculpted Front Hood & Bumper
      draw3DBox(-0.95, -1.12, 1.9, 0.78, lightCol, midCol, darkCol, lightCol, 0.12)

      // 3D Tapered Front Cabin & Windshield
      const roofShift = sideShift * 0.75
      ctx.fillStyle = lightCol
      ctx.beginPath()
      ctx.moveTo(-0.54, -1.56)
      ctx.lineTo(0.54, -1.56)
      ctx.lineTo(0.54 + roofShift, -1.56 + depthY * 0.65)
      ctx.lineTo(-0.54 + roofShift, -1.56 + depthY * 0.65)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = midCol
      ctx.beginPath()
      ctx.moveTo(-0.76, -1.12)
      ctx.lineTo(-0.54, -1.56)
      ctx.lineTo(0.54, -1.56)
      ctx.lineTo(0.76, -1.12)
      ctx.closePath()
      ctx.fill()
      drawGlass(-0.62, -1.48, 1.24, 0.34, 0.06)

      // Chrome Front Grille + Badge + Lower Air Dam
      ctx.fillStyle = '#18181b'
      ctx.beginPath()
      ctx.roundRect(-0.46, -0.96, 0.92, 0.24, 0.05)
      ctx.fill()
      ctx.strokeStyle = '#e4e4e7'
      ctx.lineWidth = 0.03
      ctx.stroke()
      ctx.fillStyle = '#e4e4e7'
      ctx.beginPath()
      ctx.arc(0, -0.84, 0.07, 0, Math.PI * 2)
      ctx.fill()

      // Lower bumper air intake & white license plate
      ctx.fillStyle = '#111114'
      ctx.fillRect(-0.62, -0.62, 1.24, 0.16)
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(-0.28, -0.6, 0.56, 0.13)

      // Sleek Angular LED Headlights with Crisp DRL Strip + Fog Lamps
      ctx.fillStyle = '#fff9db'
      ctx.beginPath()
      ctx.roundRect(-0.9, -1.0, 0.36, 0.16, 0.04)
      ctx.roundRect(0.54, -1.0, 0.36, 0.16, 0.04)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(-0.88, -0.98, 0.32, 0.04)
      ctx.fillRect(0.56, -0.98, 0.32, 0.04)
      ctx.fillStyle = '#fef08a'
      ctx.beginPath()
      ctx.arc(-0.74, -0.58, 0.065, 0, Math.PI * 2)
      ctx.arc(0.74, -0.58, 0.065, 0, Math.PI * 2)
      ctx.fill()
    }

    // Flashing Amber Turn Indicator when yielding sideways for the truck's horn
    if (v.blinkDir !== 0 && Math.sin(this.frame * 0.38 + v.seed) > 0) {
      const ix = v.kind === 'auto' ? 0.54 : isSmall ? 0.82 : 1.12
      const iy = v.kind === 'auto' ? -0.72 : isSmall ? -0.98 : -1.24
      const bx = v.blinkDir * ix
      ctx.fillStyle = '#fbbf24'
      ctx.beginPath()
      ctx.arc(bx, iy, isSmall ? 0.11 : 0.15, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,185,20,0.48)'
      ctx.beginPath()
      ctx.arc(bx, iy, isSmall ? 0.24 : 0.34, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }

  private drawMirrors() {
    if (this.pov !== 'cabin') return
    const sky = this.skyAt()
    const night = clamp((1 - sky.light) / 0.74, 0, 1)
    for (let side = 0; side < 2; side++) {
      const c = this.mirrors[side]
      if (!c) continue
      const rect = c.getBoundingClientRect()
      if (rect.width > 4 && rect.height > 4) {
        const tw = Math.round(rect.width * 1.5)
        const th = Math.round(rect.height * 1.5)
        if (Math.abs(c.width - tw) > 2 || Math.abs(c.height - th) > 2) {
          c.width = tw
          c.height = th
        }
      }
      if (!c.width || !c.height) continue
      const ctx = c.getContext('2d')
      if (!ctx) continue
      const w = c.width
      const h = c.height
      const hz = h * 0.42
      const g = ctx.createLinearGradient(0, 0, 0, hz)
      g.addColorStop(0, css(mixc(sky.top, [120, 128, 140], this.rainAmt * 0.5)))
      g.addColorStop(1, css(mixc(sky.bot, [170, 176, 186], this.rainAmt * 0.5)))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, hz)

      const grass = mixc(mixc(GRASS.summer, GRASS.monsoon, this.rainAmt), GRASS.winter, this.fogAmt)
      ctx.fillStyle = css(grass)
      ctx.fillRect(0, hz, w, h - hz)

      const mirrorRoadShift = clamp(-this.camX * 0.032, -0.58, 0.58) * w
      const vpx = (side === 0 ? w * 0.6 : w * 0.4) + mirrorRoadShift * 0.35
      ctx.fillStyle = '#3f3f48'
      ctx.beginPath()
      ctx.moveTo((side === 0 ? -w * 0.35 : w * 0.08) + mirrorRoadShift, h)
      ctx.lineTo((side === 0 ? w * 0.92 : w * 1.35) + mirrorRoadShift, h)
      ctx.lineTo(vpx + w * 0.06, hz)
      ctx.lineTo(vpx - w * 0.06, hz)
      ctx.closePath()
      ctx.fill()

      // Show flyover concrete parapet edge in side mirrors when driving over an ROB
      if (this.camElev > 0.25) {
        ctx.fillStyle = '#cbd5e1'
        ctx.beginPath()
        if (side === 0) {
          ctx.moveTo(-w * 0.35 + mirrorRoadShift, h)
          ctx.lineTo(-w * 0.22 + mirrorRoadShift, h)
          ctx.lineTo(vpx - w * 0.04, hz - h * 0.04)
          ctx.lineTo(vpx - w * 0.08, hz - h * 0.04)
        } else {
          ctx.moveTo(w * 1.35 + mirrorRoadShift, h)
          ctx.lineTo(w * 1.22 + mirrorRoadShift, h)
          ctx.lineTo(vpx + w * 0.04, hz - h * 0.04)
          ctx.lineTo(vpx + w * 0.08, hz - h * 0.04)
        }
        ctx.closePath()
        ctx.fill()
      }

      // Safe positive modulo so reversing smoothly scrolls mirror lines backward too
      const off = (((this.traveled / 6) % 1) + 1) % 1
      ctx.fillStyle = '#f4f4ee'
      for (let i = 0; i < 6; i++) {
        const p = (i + off) / 6
        const p2 = (i + off + 0.45) / 6
        const y1 = hz + (h - hz) * p * p
        const y2 = hz + (h - hz) * p2 * p2
        const baseX = side === 0 ? w * 0.28 : w * 0.72
        const x1 = vpx + (baseX - vpx) * p * p
        const x2 = vpx + (baseX - vpx) * p2 * p2
        ctx.beginPath()
        ctx.moveTo(x1 - 1, y1)
        ctx.lineTo(x1 + 1, y1)
        ctx.lineTo(x2 + 2.5, y2)
        ctx.lineTo(x2 - 2.5, y2)
        ctx.fill()
      }

      const treeOff = (((this.traveled / 15) % 1) + 1) % 1
      ctx.fillStyle = css(mixc(LEAF.summer, LEAF.monsoon, this.rainAmt))
      for (let i = 0; i < 4; i++) {
        const p = ((i + treeOff) / 4) ** 2
        const x = side === 0 ? vpx - (vpx + w * 0.2) * p : vpx + (w * 1.2 - vpx) * p
        const y = hz - 2 + (h - hz) * p * 0.3
        ctx.beginPath()
        ctx.arc(x, y - h * 0.14 * (0.3 + p), h * 0.05 + h * 0.18 * p, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw rear & passing vehicles clearly in the corresponding mirror
      const rearSorted = this.vehicles
        .map((v) => ({ v, dz: this.traveled - v.z }))
        .filter(({ v, dz }) => {
          if (dz < -8 || dz > 135) return false
          return side === 0 ? v.x <= this.camX + 2.2 : v.x >= this.camX - 2.2
        })
        .sort((a, b) => b.dz - a.dz)

      for (const { v, dz } of rearSorted) {
        const p = clamp(1 - Math.max(0, dz) / 135, 0.16, 1)
        const vw = w * (v.kind === 'truck' || v.kind === 'bus' || v.kind === 'otruck' ? 0.36 : 0.28) * p
        const vh = vw * (v.kind === 'truck' || v.kind === 'bus' || v.kind === 'otruck' ? 0.95 : 0.65)
        const laneOff = clamp((v.x - this.camX) / 8, -0.45, 0.45)
        const mx = vpx + laneOff * w * p + (side === 0 ? -0.14 : 0.14) * w * p
        const my = hz + (h - hz) * (0.1 + 0.78 * p * p)
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.fillRect(mx - vw * 0.55, my - 2, vw * 1.1, 4)
        ctx.fillStyle = v.color
        ctx.fillRect(mx - vw / 2, my - vh, vw, vh)
        ctx.fillStyle = '#182433'
        ctx.fillRect(mx - vw * 0.38, my - vh * 0.84, vw * 0.76, vh * 0.32)
        ctx.fillStyle = night > 0.2 ? 'rgba(255,248,200,0.98)' : 'rgba(255,255,235,0.85)'
        ctx.fillRect(mx - vw * 0.42, my - vh * 0.28, vw * 0.2, vh * 0.16)
        ctx.fillRect(mx + vw * 0.22, my - vh * 0.28, vw * 0.2, vh * 0.16)
      }

      // Truck painted cabin edge reflected on inner side of mirror
      ctx.fillStyle = '#c8102e'
      const bw = w * 0.18
      if (side === 0) ctx.fillRect(w - bw, 0, bw, h)
      else ctx.fillRect(0, 0, bw, h)
      ctx.fillStyle = '#ffc93c'
      if (side === 0) ctx.fillRect(w - bw, h * 0.5, bw, h * 0.06)
      else ctx.fillRect(0, h * 0.5, bw, h * 0.06)

      if (this.rainAmt > 0.15) {
        ctx.fillStyle = `rgba(210,230,255,${this.rainAmt * 0.35})`
        for (let d = 0; d < 8; d++) {
          const rx = (d * 37 + this.frame) % Math.max(1, w)
          const ry = (d * 53 + this.frame * 2) % Math.max(1, h)
          ctx.beginPath()
          ctx.arc(rx, ry, 1.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (this.fogAmt > 0.02) {
        ctx.fillStyle = `rgba(230,234,240,${this.fogAmt * 0.45})`
        ctx.fillRect(0, 0, w, h)
      }
      const dark = (1 - sky.light) * 0.72
      ctx.fillStyle = `rgba(6,8,30,${dark})`
      ctx.fillRect(0, 0, w, h)

      const sheen = ctx.createLinearGradient(0, 0, w, h)
      sheen.addColorStop(0, 'rgba(255,255,255,0.18)')
      sheen.addColorStop(0.45, 'rgba(255,255,255,0)')
      ctx.fillStyle = sheen
      ctx.fillRect(0, 0, w, h)
    }
  }

  private setText(key: string, el: HTMLElement | null | undefined, v: string) {
    if (!el || this.hudCache[key] === v) return
    this.hudCache[key] = v
    el.textContent = v
  }

  private updateHud() {
    const h = this.hud
    this.setText('speed', h.speed, String(Math.round(Math.abs(this.speed))))
    this.setText('rpm', h.rpmText, (this.rpm * 4).toFixed(1))
    this.setText('dist', h.distance, (this.traveled / 1000).toFixed(2))
    const hours = (6 + (this.time % 1) * 24) % 24
    const hh = Math.floor(hours)
    const mm = Math.floor((hours - hh) * 60)
    this.setText('clock', h.clock, `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`)
    const gear = this.gear
    if (h.gear && this.hudCache.gear !== gear) {
      this.hudCache.gear = gear
      h.gear.dataset.gear = gear
    }
    if (h.needle) h.needle.setAttribute('transform', `rotate(${(-120 + clamp(Math.abs(this.speed) / 200, 0, 1) * 240).toFixed(1)} 60 60)`)
    if (h.rpm) h.rpm.style.transform = `scaleX(${this.rpm.toFixed(3)})`
    if (h.fuel) h.fuel.style.transform = `scaleX(${(this.fuel / 100).toFixed(3)})`
    if (h.fuelNeedle) {
      const deg = -90 + (this.fuel / 100) * 180
      h.fuelNeedle.setAttribute('transform', `rotate(${deg.toFixed(1)} 50 50)`)
    }
    const liters = Math.round((this.fuel / 100) * 240)
    const pctInt = Math.round(this.fuel)
    this.setText('fuelL', h.fuelLiters, `${liters} L`)
    this.setText('fuelP', h.fuelPct, `${pctInt}%`)
    this.setText('fuelLC', h.fuelLitersCompact, `${liters} L`)
    this.setText('fuelPC', h.fuelPctCompact, `(${pctInt}%)`)
    this.setText('fuelR', h.fuelRange, `Range: ~${liters * 2} km`)
    const lowFuel = this.fuel < 22 ? 'true' : 'false'
    if (h.fuelWarn && this.hudCache.fuelWarn !== lowFuel) {
      this.hudCache.fuelWarn = lowFuel
      h.fuelWarn.dataset.low = lowFuel
    }
    if (h.wheel) h.wheel.style.transform = `rotate(${(this.steer * 130).toFixed(1)}deg)`
    if (h.root && this.frame % 2 === 0) h.root.style.setProperty('--sway', `${(-this.steer * 10).toFixed(1)}deg`)
    if (h.mapPath && h.mapDot && this.frame % 6 === 0) {
      if (!this.mapLen) this.mapLen = h.mapPath.getTotalLength()
      const p = ((this.traveled / 1000) % ROUTE_KM) / ROUTE_KM
      const pt = h.mapPath.getPointAtLength(p * this.mapLen)
      h.mapDot.setAttribute('cx', pt.x.toFixed(1))
      h.mapDot.setAttribute('cy', pt.y.toFixed(1))
    }
  }
}
