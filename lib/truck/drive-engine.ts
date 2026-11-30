import { audio } from './audio-engine'
import { CITIES, GHOSTS, NPCS, PHASES, ROUTE_KM, SEASONS, type Gear, type GhostLore, type Phase, type PovMode, type Season } from './data'

export const LAYOUT = { horizon: 0.42, hood: 0.625, dash: 0.7 }

const CAM_H = 2.2
const FAR = 560
const LANES_SAME = [-5.25, -1.75]
const LANES_ONCOMING = [1.75, 5.25]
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
  { top: [5, 7, 26], bot: [24, 30, 72], light: 0.26, hill: [16, 18, 42] },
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
type Vehicle = { x: number; z: number; v: number; kind: Kind; color: string; color2: string; seed: number }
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
type Light = { x: number; y: number; r: number; c: string }
type Obj = { z: number; kind: number; x: number; a: number; b: number }

export type HudRefs = {
  speed?: HTMLElement | null
  rpm?: HTMLElement | null
  rpmText?: HTMLElement | null
  fuel?: HTMLElement | null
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
  private nightScaresEnabled = true
  private scareTimer = 26
  private pov: PovMode = 'cabin'
  private gear: Gear = '1'
  private clapTimer = 0

  private vehicles: Vehicle[] = []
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
    this.npcState = 'idle'
    if (!this.started) this.startDriving()
    if (this.speed < 45) this.speed = 45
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
    const gearMax: Record<Gear, number> = { R: -32, N: 0, '1': 28, '2': 54, '3': 82, '4': 110, '5': 138 }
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
        this.speed = Math.min(top, this.speed + 26 * dt)
      } else if (brake) {
        if (this.speed > 0.8) {
          this.speed = Math.max(0, this.speed - 48 * dt)
        } else {
          // Seamless Back-to-Reverse when stopped!
          this.setGear('R')
          this.speed = Math.max(gearMax.R, this.speed - 22 * dt)
        }
      } else {
        this.speed = Math.max(0, this.speed - 6 * dt)
      }
    }
    audio.setReverseBeep(this.started && this.gear === 'R' && this.speed < -0.5)

    if (this.speed > 92 && this.speed > prevSpeed) this.scareBirds()

    const ms = this.speed / 3.6
    const lateral = this.npcState === 'approach' || this.npcState === 'stopped' ? 0 : 1
    const steerDir = this.speed < 0 ? -1 : 1
    this.camX += this.steer * steerDir * dt * 7.5 * clamp(Math.abs(this.speed) / 45, 0, 1) * lateral
    this.camX = clamp(this.camX, -6.4, 6.4)
    if (Math.abs(this.camX) > 6.1 && this.speed > 5) this.shake = Math.max(this.shake, 0.15)
    this.traveled += ms * dt
    this.fuel = Math.max(6, this.fuel - (ms * dt) / 1000 * 1.4)

    const gearSpan = 24
    const target =
      this.speed < 0.5 ? 0.1 : 0.22 + 0.68 * ((this.speed % gearSpan) / gearSpan) + (gas ? 0.06 : 0)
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

    if (this.started && this.lastPhase === 'night' && this.nightScaresEnabled) {
      this.scareTimer -= dt
      if (this.scareTimer <= 0) {
        this.triggerJumpscare()
        this.scareTimer = 28 + Math.random() * 32
      }
    }

    this.updateVehicles(dt)
    this.updateBirds(dt)
    this.updateRain(dt)

    const sky = this.skyAt()
    if (sky.phase !== this.lastPhase) {
      this.lastPhase = sky.phase
      this.cb.onPhase(sky.phase)
    }
  }

  private updateVehicles(dt: number) {
    const tr = this.traveled
    for (const v of this.vehicles) v.z += v.v * dt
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
        })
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
    const camH = this.povCamH()
    const horizon = H * this.povHorizonRatio() + bob * (this.pov === 'chase' ? 0.55 : 1)
    const speedFov = clamp(Math.abs(this.speed) / 135, 0, 1)
    const fovScale = this.pov === 'hood' ? 0.86 - speedFov * 0.06 : this.pov === 'chase' ? 0.92 - speedFov * 0.05 : 1
    const cx = W / 2 - this.steer * W * (this.pov === 'chase' ? 0.045 : 0.03)
    const focal = Math.min(Math.max(H * 0.85, W * 0.45), W * 1.1) * fovScale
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

    if (night > 0.2) {
      ctx.fillStyle = `rgba(255,255,255,${(night - 0.2) * (1 - this.rainAmt) * 0.9})`
      for (const s of this.stars) {
        const tw = 0.6 + 0.4 * Math.sin(this.frame * 0.05 + s.x * 40)
        ctx.globalAlpha = tw
        ctx.fillRect(s.x * W, s.y * horizon * 0.95, s.r, s.r)
      }
      ctx.globalAlpha = 1
    }

    const tt = this.time % 1
    if (tt < 0.62 || tt > 0.97) {
      const p = ((tt + 0.05) % 1) / 0.67
      const e = Math.sin(clamp(p, 0, 1) * Math.PI)
      const sx = W * (0.12 + 0.76 * p)
      const sy = horizon - e * H * 0.3 + H * 0.02
      const sunset = clamp(1 - e * 1.6, 0, 1)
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
      const mx = W * (0.85 - 0.6 * p)
      const my = horizon - e * H * 0.28 + H * 0.02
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

    // Volumetric 3D-shaded multi-puff clouds with sunlit top rim & shaded underside
    const cloudTop = mixc(mixc([255, 252, 246], [78, 84, 110], night), [158, 164, 176], this.rainAmt)
    const cloudBot = mixc(mixc([195, 212, 232], [32, 36, 56], night), [88, 94, 108], this.rainAmt)
    const clouds = 7 + Math.round(this.rainAmt * 5)
    for (let i = 0; i < clouds; i++) {
      const speed = 5 + hash(i) * 8
      const x = ((hash(i * 3.3) * W * 1.6 - (this.traveled * 0.018 + this.frame * 0.022) * speed * 0.2) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3
      const y = horizon * (0.12 + hash(i * 5.1) * 0.52)
      const s = (0.65 + hash(i * 2.2)) * H * 0.052
      const alpha = 0.68 + this.rainAmt * 0.26
      const cg = ctx.createLinearGradient(x, y - s * 0.9, x, y + s * 0.75)
      cg.addColorStop(0, css(cloudTop, alpha))
      cg.addColorStop(1, css(cloudBot, alpha * 0.92))
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.ellipse(x, y, s * 2.35, s * 0.72, 0, 0, Math.PI * 2)
      ctx.ellipse(x - s * 1.15, y + s * 0.14, s * 1.4, s * 0.62, 0, 0, Math.PI * 2)
      ctx.ellipse(x + s * 1.25, y + s * 0.12, s * 1.5, s * 0.64, 0, 0, Math.PI * 2)
      ctx.ellipse(x - s * 0.25, y - s * 0.34, s * 1.25, s * 0.66, 0, 0, Math.PI * 2)
      ctx.ellipse(x + s * 0.55, y - s * 0.22, s * 1.05, s * 0.54, 0, 0, Math.PI * 2)
      ctx.fill()
    }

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
    const px = (x: number, z: number) => cx + ((x - camX) * focal) / z
    const py = (z: number) => horizon + (camH * focal) / z

    const quad = (xa: number, xb: number, z0: number, z1: number) => {
      const y0 = py(z0)
      const y1 = py(z1)
      ctx.moveTo(px(xa, z0), y0)
      ctx.lineTo(px(xb, z0), y0)
      ctx.lineTo(px(xb, z1), y1)
      ctx.lineTo(px(xa, z1), y1)
      ctx.closePath()
    }

    // Gravel highway shoulders with warm earthen tone
    const shoulderCol = mixc([164, 134, 96], [96, 86, 72], this.rainAmt * 0.6)
    ctx.fillStyle = css(mixc(shoulderCol, grassCol, 0.22))
    ctx.beginPath()
    quad(-9.0, 9.0, zNear, FAR)
    ctx.fill()

    // Gradient asphalt with realistic depth darkening
    const asphaltNear: RGB = mixc([62, 64, 72], [38, 42, 50], this.rainAmt)
    const asphaltFar: RGB = mixc([102, 106, 118], [76, 82, 94], this.rainAmt)
    const roadGrad = ctx.createLinearGradient(0, horizon, 0, H)
    roadGrad.addColorStop(0, css(mixc(asphaltFar, skyBot, 0.35)))
    roadGrad.addColorStop(0.35, css(asphaltNear))
    roadGrad.addColorStop(1, css(mixc(asphaltNear, [24, 26, 32], 0.35)))
    ctx.fillStyle = roadGrad
    ctx.beginPath()
    quad(-7.2, 7.2, zNear, FAR)
    ctx.fill()

    // Subtle dark tire-wear tracks in all 4 lanes
    ctx.fillStyle = `rgba(0,0,0,${0.14 + this.rainAmt * 0.1})`
    ctx.beginPath()
    for (const lx of [-5.25, -1.75, 1.75, 5.25]) {
      quad(lx - 0.78, lx - 0.38, zNear, 220)
      quad(lx + 0.38, lx + 0.78, zNear, 220)
    }
    ctx.fill()

    // Glossy wet-road sky reflection sheen during rain/monsoon
    if (this.rainAmt > 0.08) {
      const wetGrad = ctx.createLinearGradient(0, horizon, 0, H)
      wetGrad.addColorStop(0, css(skyBot, 0.28 * this.rainAmt))
      wetGrad.addColorStop(0.5, css(skyTop, 0.14 * this.rainAmt))
      wetGrad.addColorStop(1, 'rgba(255,255,255,0.03)')
      ctx.fillStyle = wetGrad
      ctx.beginPath()
      quad(-7.0, 7.0, zNear, 320)
      ctx.fill()
    }

    // Crisp yellow highway edge lines
    ctx.fillStyle = 'rgba(250, 204, 21, 0.75)'
    ctx.beginPath()
    quad(-7.05, -6.88, zNear, 260)
    quad(6.88, 7.05, zNear, 260)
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
      quad(-7.2, 7.2, z0, z1)
    }
    ctx.fill()

    ctx.fillStyle = 'rgba(245,245,240,0.9)'
    ctx.beginPath()
    quad(-7.05, -6.85, zNear, FAR)
    quad(6.85, 7.05, zNear, FAR)
    for (let k = count; k >= 0; k--) {
      const idx = first + k
      if (idx % 2) continue
      let z0 = idx * seg - this.traveled
      const z1 = z0 + seg
      if (z1 < zNear) continue
      z0 = Math.max(z0, zNear)
      quad(-3.58, -3.42, z0, z1)
      quad(3.42, 3.58, z0, z1)
    }
    ctx.fill()
    ctx.fillStyle = '#f2c230'
    ctx.beginPath()
    quad(-0.3, -0.15, zNear, FAR)
    quad(0.15, 0.3, zNear, FAR)
    ctx.fill()

    const objs: Obj[] = []
    const tr = this.traveled
    const treeSpacing = 15
    const tFirst = Math.floor(tr / treeSpacing)
    for (let k = tFirst; k < tFirst + FAR / treeSpacing; k++) {
      for (const side of [-1, 1]) {
        const hs = hash(k * 1.37 + side * 9.1)
        if (hs < 0.35) continue
        const z = k * treeSpacing + hash(k * 2.3 + side) * 8 - tr
        if (z < zNear || z > FAR) continue
        const x = side * (12 + hash(k * 4.1 + side * 3) * 14)
        objs.push({ z, kind: hs > 0.9 ? 1 : 0, x, a: hash(k * 7.3 + side), b: 0 })
      }
    }
    const poleSp = 45
    for (let k = Math.floor(tr / poleSp); k < (tr + FAR) / poleSp; k++) {
      const z = k * poleSp - tr
      if (z > zNear) objs.push({ z, kind: 2, x: 9.6, a: 0, b: 0 })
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
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i]
      const z = v.z - tr
      if (z > zNear && z < FAR) objs.push({ z, kind: 10, x: v.x, a: i, b: 0 })
    }
    objs.sort((a, b) => b.z - a.z)

    const lights: Light[] = []
    const labels: { x: number; y: number; text: string; color: string }[] = []
    const leaf = mixc(mixc(LEAF.summer, LEAF.monsoon, this.rainAmt), LEAF.winter, this.fogAmt)

    for (const o of objs) {
      const s = focal / o.z
      const sx = cx + (o.x - camX) * s
      const sy = horizon + camH * s
      if (sx < -s * 14 || sx > W + s * 14) continue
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
          this.drawPole(ctx)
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
        case 10: {
          const v = this.vehicles[o.a]
          this.drawVehicle(ctx, v, s)
          const isFront = v.v < 0
          const ly = isFront ? -1.0 : -1.15
          const spread = v.kind === 'car' || v.kind === 'ocar' ? 0.75 : v.kind === 'auto' ? 0.5 : 1.0
          for (const side of [-1, 1]) {
            lights.push({
              x: sx + side * spread * s,
              y: sy + ly * s,
              r: Math.max(3, s * (isFront ? 0.9 : 0.45)),
              c: isFront ? '255,240,200' : '255,40,30',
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

    const dark = (1 - sky.light) * 0.78 + this.rainAmt * 0.12
    if (dark > 0.01) {
      ctx.fillStyle = `rgba(6,8,30,${dark})`
      ctx.fillRect(0, 0, W, H)
    }
    if (sky.phase === 'sunset' || (this.time % 1 > 0.42 && this.time % 1 < 0.75)) {
      const warm = clamp(1 - Math.abs((this.time % 1) - 0.58) / 0.12, 0, 1)
      ctx.fillStyle = `rgba(255,110,40,${warm * 0.12})`
      ctx.fillRect(0, 0, W, H)
    }

    // Realistic twin headlight beams projected onto the road (no harsh horizontal cutoff!)
    if (night > 0.15) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const farZ = 65
      const farY = py(farZ)
      const nearZ = this.pov === 'chase' ? 11.5 : zNear + 0.5
      const nearY = this.pov === 'chase' ? py(nearZ) : this.hoodEdge(cx) + 18

      for (const side of [-1, 1]) {
        const startX = this.pov === 'chase' ? px(camX + side * 0.95, nearZ) : cx + side * W * (this.pov === 'hood' ? 0.24 : 0.28)
        const endX = px(camX + side * 2.6, farZ)
        const spreadNear = this.pov === 'chase' ? W * 0.035 : W * 0.14
        const spreadFar = W * 0.14

        const beam = ctx.createLinearGradient(startX, nearY, endX, farY)
        beam.addColorStop(0, `rgba(255,244,205,${(this.pov === 'chase' ? 0.42 : 0.34) * night})`)
        beam.addColorStop(0.45, `rgba(255,236,180,${0.2 * night})`)
        beam.addColorStop(1, 'rgba(255,232,165,0)')
        ctx.fillStyle = beam
        ctx.beginPath()
        ctx.moveTo(startX - spreadNear, nearY)
        ctx.lineTo(startX + spreadNear, nearY)
        ctx.lineTo(endX + spreadFar, farY)
        ctx.lineTo(endX - spreadFar, farY)
        ctx.closePath()
        ctx.fill()
      }

      // Soft central road illumination pool
      const poolY = this.pov === 'chase' ? py(16) : nearY - H * 0.08
      const poolR = W * 0.34
      const pool = ctx.createRadialGradient(cx, poolY, 0, cx, poolY, poolR)
      pool.addColorStop(0, `rgba(255,238,188,${0.18 * night})`)
      pool.addColorStop(1, 'rgba(255,238,188,0)')
      ctx.fillStyle = pool
      ctx.fillRect(cx - poolR, poolY - poolR, poolR * 2, poolR * 2)

      for (const l of lights) {
        const r = l.r * (2.5 + night * 2)
        const rg = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r)
        rg.addColorStop(0, `rgba(${l.c},${0.85 * night})`)
        rg.addColorStop(1, `rgba(${l.c},0)`)
        ctx.fillStyle = rg
        ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2)
      }
      ctx.restore()
    }

    // Draw 3rd-Person Chase Truck AFTER the road headlights & night wash so it has true 3D lighting & glowing tail lights
    if (this.pov === 'chase') {
      this.drawChaseTruck(ctx, night, sky.light)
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

  private drawPole(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#6d6d72'
    ctx.fillRect(-0.12, -9, 0.24, 9)
    ctx.fillRect(-1.4, -8.6, 2.8, 0.15)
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

  private drawChaseTruck(ctx: CanvasRenderingContext2D, night: number, light: number) {
    const W = this.w
    const H = this.h
    const moving = Math.abs(this.speed) > 1.5
    const bounce = Math.sin(this.frame * 0.42) * (moving ? 2.2 : 0.35)
    const tx = W * 0.5 + this.steer * W * 0.065
    const ty = H * 0.855 + bounce
    const tw = Math.min(295, Math.max(175, W * 0.25))
    const th = tw * 0.78

    // 3D perspective foreshortening toward the vanishing point
    const sideSkew = -this.steer * tw * 0.22
    const roofDepthY = th * 0.34
    const roofShrink = 0.16

    ctx.save()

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

  private drawVehicle(ctx: CanvasRenderingContext2D, v: Vehicle, s: number) {
    const detail = s > 5
    // True 3D perspective extrusion offset based on horizontal camera angle
    const dxCam = this.camX - v.x
    const sideShift = clamp(dxCam * 0.14, -0.75, 0.75)
    const depthY = -0.28

    // Grounded 3D ambient-occlusion shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)'
    ctx.beginPath()
    ctx.ellipse(sideShift * 0.35, -0.05, v.kind === 'car' || v.kind === 'ocar' ? 1.15 : 1.5, 0.24, 0, 0, Math.PI * 2)
    ctx.fill()

    const draw3DBox = (x: number, y: number, w: number, h: number, frontCol: string, sideCol: string, roofCol: string) => {
      // 3D Extruded Side Wall
      if (Math.abs(sideShift) > 0.04) {
        const sx = sideShift > 0 ? x + w : x
        ctx.fillStyle = sideCol
        ctx.beginPath()
        ctx.moveTo(sx, y)
        ctx.lineTo(sx + sideShift, y + depthY)
        ctx.lineTo(sx + sideShift, y + h + depthY * 0.5)
        ctx.lineTo(sx, y + h)
        ctx.closePath()
        ctx.fill()
      }
      // 3D Extruded Roof Plane
      ctx.fillStyle = roofCol
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + w, y)
      ctx.lineTo(x + w + sideShift, y + depthY)
      ctx.lineTo(x + sideShift, y + depthY)
      ctx.closePath()
      ctx.fill()
      // Front/Rear Face with 3D metallic lighting gradient
      const g = ctx.createLinearGradient(x, y, x + w, y + h)
      g.addColorStop(0, frontCol)
      g.addColorStop(1, sideCol)
      ctx.fillStyle = g
      ctx.fillRect(x, y, w, h)
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'
      ctx.lineWidth = 0.04
      ctx.strokeRect(x, y, w, h)
    }

    ctx.fillStyle = '#111114'
    if (v.kind === 'truck') {
      ctx.fillRect(-1.22, -0.85, 0.48, 0.85)
      ctx.fillRect(0.74, -0.85, 0.48, 0.85)
      draw3DBox(-1.28, -3.6, 2.56, 2.75, v.color, '#3b1518', v.color2)
      ctx.fillStyle = '#ffc93c'
      ctx.fillRect(-1.28, -3.28, 2.56, 0.1)
      ctx.fillStyle = '#232328'
      ctx.fillRect(-1.34, -1.0, 2.68, 0.24)
      // Glowing 3D tail-lights
      ctx.fillStyle = '#ff2a1f'
      ctx.fillRect(-1.16, -1.32, 0.3, 0.2)
      ctx.fillRect(0.86, -1.32, 0.3, 0.2)
      ctx.fillStyle = 'rgba(255,40,30,0.35)'
      ctx.beginPath()
      ctx.arc(-1.01, -1.22, 0.32, 0, Math.PI * 2)
      ctx.arc(1.01, -1.22, 0.32, 0, Math.PI * 2)
      ctx.fill()
      if (detail) {
        ctx.fillStyle = '#fff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        textM(ctx, 'HORN OK PLEASE', 0, -2.25, 0.3, s)
        ctx.fillStyle = '#ffe9a8'
        textM(ctx, 'USE DIPPER AT NIGHT', 0, -1.75, 0.17, s)
      }
    } else if (v.kind === 'car') {
      ctx.fillRect(-0.88, -0.42, 0.36, 0.42)
      ctx.fillRect(0.52, -0.42, 0.36, 0.42)
      draw3DBox(-0.92, -1.16, 1.84, 0.82, v.color, '#27272f', '#d4d4d8')
      // 3D Cabin Greenhouse
      ctx.fillStyle = v.color
      ctx.beginPath()
      ctx.moveTo(-0.74, -1.16)
      ctx.lineTo(-0.54, -1.56)
      ctx.lineTo(0.54, -1.56)
      ctx.lineTo(0.74, -1.16)
      ctx.closePath()
      ctx.fill()
      // Glossy rear glass with specular streak
      ctx.fillStyle = '#182433'
      ctx.beginPath()
      ctx.moveTo(-0.62, -1.19)
      ctx.lineTo(-0.46, -1.48)
      ctx.lineTo(0.46, -1.48)
      ctx.lineTo(0.62, -1.19)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.fillRect(-0.36, -1.44, 0.24, 0.22)
      // Tail lights + glow
      ctx.fillStyle = '#ff2a1f'
      ctx.fillRect(-0.88, -1.04, 0.28, 0.14)
      ctx.fillRect(0.6, -1.04, 0.28, 0.14)
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(-0.26, -0.74, 0.52, 0.15)
    } else if (v.kind === 'auto') {
      ctx.fillRect(-0.62, -0.36, 0.26, 0.36)
      ctx.fillRect(0.36, -0.36, 0.26, 0.36)
      draw3DBox(-0.66, -1.12, 1.32, 0.8, '#f2c230', '#165b30', '#1c1c20')
      ctx.fillStyle = '#141418'
      ctx.beginPath()
      ctx.moveTo(-0.66, -1.12)
      ctx.quadraticCurveTo(0, -2.02, 0.66, -1.12)
      ctx.fill()
      ctx.fillStyle = '#ff2a1f'
      ctx.fillRect(-0.56, -0.6, 0.16, 0.12)
      ctx.fillRect(0.4, -0.6, 0.16, 0.12)
    } else if (v.kind === 'otruck') {
      ctx.fillRect(-1.2, -0.8, 0.45, 0.8)
      ctx.fillRect(0.75, -0.8, 0.45, 0.8)
      draw3DBox(-1.26, -3.25, 2.52, 2.48, v.color, '#2c1215', v.color2)
      ctx.fillStyle = '#24425e'
      ctx.fillRect(-1.08, -3.05, 2.16, 0.95)
      ctx.fillStyle = 'rgba(255,255,255,0.28)'
      ctx.fillRect(-1.0, -3.0, 0.62, 0.85)
      ctx.fillStyle = '#d4d4d8'
      ctx.fillRect(-0.74, -1.78, 1.48, 0.55)
      ctx.fillStyle = '#fff6d6'
      ctx.beginPath()
      ctx.arc(-1.0, -1.0, 0.18, 0, Math.PI * 2)
      ctx.arc(1.0, -1.0, 0.18, 0, Math.PI * 2)
      ctx.fill()
    } else if (v.kind === 'bus') {
      ctx.fillRect(-1.2, -0.7, 0.45, 0.7)
      ctx.fillRect(0.75, -0.7, 0.45, 0.7)
      draw3DBox(-1.32, -3.35, 2.64, 2.65, v.color, '#1f2937', '#e5e7eb')
      ctx.fillStyle = '#f5f5f0'
      ctx.fillRect(-1.32, -1.6, 2.64, 0.25)
      ctx.fillStyle = '#1e3247'
      ctx.fillRect(-1.16, -3.12, 2.32, 1.32)
      ctx.fillStyle = '#ffc93c'
      ctx.fillRect(-0.9, -3.3, 1.8, 0.2)
      ctx.fillStyle = '#fff6d6'
      ctx.beginPath()
      ctx.arc(-1.0, -1.0, 0.17, 0, Math.PI * 2)
      ctx.arc(1.0, -1.0, 0.17, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.fillRect(-0.86, -0.4, 0.36, 0.4)
      ctx.fillRect(0.5, -0.4, 0.36, 0.4)
      draw3DBox(-0.92, -1.12, 1.84, 0.82, v.color, '#27272f', '#d4d4d8')
      ctx.fillStyle = '#24374c'
      ctx.beginPath()
      ctx.moveTo(-0.62, -1.12)
      ctx.lineTo(-0.46, -1.44)
      ctx.lineTo(0.46, -1.44)
      ctx.lineTo(0.62, -1.12)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#fff6d6'
      ctx.fillRect(-0.86, -0.95, 0.3, 0.15)
      ctx.fillRect(0.56, -0.95, 0.3, 0.15)
    }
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

      const vpx = side === 0 ? w * 0.6 : w * 0.4
      ctx.fillStyle = '#3f3f48'
      ctx.beginPath()
      ctx.moveTo(side === 0 ? -w * 0.35 : w * 0.08, h)
      ctx.lineTo(side === 0 ? w * 0.92 : w * 1.35, h)
      ctx.lineTo(vpx + w * 0.06, hz)
      ctx.lineTo(vpx - w * 0.06, hz)
      ctx.closePath()
      ctx.fill()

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
    if (h.needle) h.needle.setAttribute('transform', `rotate(${(-120 + clamp(this.speed / 140, 0, 1) * 240).toFixed(1)} 60 60)`)
    if (h.rpm) h.rpm.style.transform = `scaleX(${this.rpm.toFixed(3)})`
    if (h.fuel) h.fuel.style.transform = `scaleX(${(this.fuel / 100).toFixed(3)})`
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
