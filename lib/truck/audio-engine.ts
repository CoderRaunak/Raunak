import { TRACKS, type GhostLore } from './data'

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: string | HTMLElement,
        opts: {
          videoId: string
          playerVars?: Record<string, number | string>
          events?: {
            onReady?: () => void
            onError?: (e: { data: number }) => void
            onStateChange?: (e: { data: number }) => void
          }
        },
      ) => YTPlayer
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

type YTPlayer = {
  loadVideoById: (id: string) => void
  playVideo: () => void
  pauseVideo: () => void
  seekTo: (sec: number, allowSeekAhead: boolean) => void
  getCurrentTime: () => number
  getDuration: () => number
  getPlayerState: () => number
  setVolume: (vol: number) => void
}

export type MusicState = {
  trackIndex: number | null
  playing: boolean
  volume: number
  loadingKey: number
  currentTime: number
  duration: number
  statusText: string | null
}

class AudioEngine {
  private ctx: AudioContext | null = null
  private comp!: DynamicsCompressorNode
  private sfx!: GainNode
  private noise!: AudioBuffer
  private engineGain: GainNode | null = null
  private engineOsc: OscillatorNode[] = []
  private engineFilter: BiquadFilterNode | null = null
  private rainGain: GainNode | null = null

  private hornEl: HTMLAudioElement | null = null
  private koyalEl: HTMLAudioElement | null = null

  private ytPlayer: YTPlayer | null = null
  private ytReady = false
  private ytStarted = false
  private ytPendingIndex: number | null = null
  private ytTimer: ReturnType<typeof setInterval> | null = null
  private seekLockUntil = 0

  state: MusicState = {
    trackIndex: 0,
    playing: false,
    volume: 0.75,
    loadingKey: 0,
    currentTime: 0,
    duration: 0,
    statusText: null,
  }
  private listeners = new Set<() => void>()

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  getState = () => this.state
  private emit(patch: Partial<MusicState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((l) => l())
  }

  initYouTube() {
    if (typeof window === 'undefined' || this.ytPlayer) return
    let host = document.getElementById('yt-hidden-player')
    if (!host) {
      host = document.createElement('div')
      host.id = 'yt-hidden-player'
      host.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0;'
      document.body.appendChild(host)
    }

    const mount = () => {
      if (!window.YT?.Player || this.ytPlayer) return
      this.ytPlayer = new window.YT.Player('yt-hidden-player', {
        videoId: TRACKS[this.state.trackIndex ?? 0].id,
        playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => {
            this.ytReady = true
            this.ytPlayer?.setVolume(Math.round(this.state.volume * 100))
            if (this.ytPendingIndex !== null) {
              const idx = this.ytPendingIndex
              this.ytPendingIndex = null
              this.loadTrack(idx)
            }
          },
          onError: () => {
            this.emit({ statusText: 'Skipping blocked song…' })
            window.setTimeout(() => {
              this.emit({ statusText: null })
              this.next()
            }, 900)
          },
          onStateChange: (e) => {
            const YTState = window.YT?.PlayerState
            if (!YTState) return
            const playing = e.data === YTState.PLAYING
            if (playing) {
              this.ytStarted = true
              this.startProgressTimer()
              this.emit({ playing: true, statusText: null })
            } else {
              this.stopProgressTimer()
              this.emit({ playing: false })
            }
            if (e.data === YTState.ENDED) this.next()
          },
        },
      })
    }

    if (window.YT?.Player) {
      mount()
    } else {
      window.onYouTubeIframeAPIReady = mount
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script')
        tag.src = 'https://www.youtube.com/iframe_api'
        document.head.appendChild(tag)
      }
    }
  }

  private startProgressTimer() {
    this.stopProgressTimer()
    this.ytTimer = setInterval(() => {
      if (!this.ytReady || !this.ytPlayer || Date.now() < this.seekLockUntil) return
      const currentTime = this.ytPlayer.getCurrentTime() || 0
      const duration = this.ytPlayer.getDuration() || 0
      this.emit({ currentTime, duration })
    }, 250)
  }

  private stopProgressTimer() {
    if (this.ytTimer) {
      clearInterval(this.ytTimer)
      this.ytTimer = null
    }
  }

  setVolume(v: number) {
    const vol = Math.max(0, Math.min(1, v))
    if (this.ytReady && this.ytPlayer) this.ytPlayer.setVolume(Math.round(vol * 100))
    this.emit({ volume: vol })
  }

  loadTrack(index: number) {
    this.initYouTube()
    const nextIdx = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length
    this.emit({
      trackIndex: nextIdx,
      loadingKey: this.state.loadingKey + 1,
      currentTime: 0,
      duration: 0,
      statusText: null,
    })
    if (!this.ytReady || !this.ytPlayer) {
      this.ytPendingIndex = nextIdx
      return
    }
    this.ytPlayer.loadVideoById(TRACKS[nextIdx].id)
    this.ytPlayer.setVolume(Math.round(this.state.volume * 100))
  }

  play() {
    this.initYouTube()
    const idx = this.state.trackIndex ?? 0
    if (!this.ytReady || !this.ytPlayer) {
      this.ytPendingIndex = idx
      return
    }
    if (!this.ytStarted) {
      this.ytPlayer.loadVideoById(TRACKS[idx].id)
    } else {
      this.ytPlayer.playVideo()
    }
  }

  pause() {
    if (this.ytReady && this.ytPlayer) this.ytPlayer.pauseVideo()
  }

  toggle() {
    if (this.state.playing) this.pause()
    else this.play()
  }

  next() {
    this.loadTrack((this.state.trackIndex ?? -1) + 1)
  }

  prev() {
    this.loadTrack((this.state.trackIndex ?? 1) - 1)
  }

  seek(fraction: number) {
    if (!this.ytReady || !this.ytPlayer) return
    const f = Math.min(1, Math.max(0, fraction))
    const dur = this.ytPlayer.getDuration() || this.state.duration
    if (!dur) return
    const target = f * dur
    this.seekLockUntil = Date.now() + 2000
    this.emit({ currentTime: target, duration: dur })
    this.ytPlayer.seekTo(target, true)
  }

  ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null
    this.initYouTube()
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      const ctx = new Ctor()
      this.ctx = ctx
      this.comp = ctx.createDynamicsCompressor()
      this.comp.threshold.value = -14
      this.comp.ratio.value = 4
      this.comp.connect(ctx.destination)

      this.sfx = ctx.createGain()
      this.sfx.gain.value = 0.85
      this.sfx.connect(this.comp)

      const len = ctx.sampleRate
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
      const nd = this.noise.getChannelData(0)
      for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  horn() {
    if (typeof window === 'undefined') return
    if (!this.hornEl) {
      this.hornEl = new Audio('./audio/horn.mp3')
      this.hornEl.preload = 'auto'
    }
    this.hornEl.volume = 0.95
    this.hornEl.currentTime = 0
    void this.hornEl.play().catch(() => {})
  }

  playKoyal() {
    if (typeof window === 'undefined') return
    if (!this.koyalEl) {
      this.koyalEl = new Audio('./audio/koyal.mp3')
      this.koyalEl.preload = 'auto'
    }
    this.koyalEl.volume = 1
    this.koyalEl.currentTime = 0
    void this.koyalEl.play().catch(() => {})
  }

  stopKoyal() {
    if (this.koyalEl) {
      this.koyalEl.pause()
      this.koyalEl.currentTime = 0
    }
  }

  playGhostScare(ghostId: GhostLore['id']) {
    const ctx = this.ensure()
    if (!ctx) return
    const t = ctx.currentTime + 0.02

    const sub = ctx.createOscillator()
    const subG = ctx.createGain()
    sub.type = 'sawtooth'
    sub.frequency.setValueAtTime(110, t)
    sub.frequency.exponentialRampToValueAtTime(28, t + 1.2)
    subG.gain.setValueAtTime(0.45, t)
    subG.gain.exponentialRampToValueAtTime(0.0001, t + 1.4)
    sub.connect(subG)
    subG.connect(this.sfx)
    sub.start(t)
    sub.stop(t + 1.45)

    if (ghostId === 'chudail') {
      for (let i = 0; i < 12; i++) {
        const bt = t + i * 0.09
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'triangle'
        o.frequency.setValueAtTime(3400 + (i % 4) * 520, bt)
        g.gain.setValueAtTime(0.09, bt)
        g.gain.exponentialRampToValueAtTime(0.0001, bt + 0.14)
        o.connect(g)
        g.connect(this.sfx)
        o.start(bt)
        o.stop(bt + 0.16)
      }
      const shriek = ctx.createOscillator()
      const sg = ctx.createGain()
      shriek.type = 'sawtooth'
      shriek.frequency.setValueAtTime(980, t + 0.1)
      shriek.frequency.exponentialRampToValueAtTime(1750, t + 0.55)
      shriek.frequency.exponentialRampToValueAtTime(620, t + 1.2)
      sg.gain.setValueAtTime(0.0001, t + 0.1)
      sg.gain.linearRampToValueAtTime(0.22, t + 0.22)
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
      shriek.connect(sg)
      sg.connect(this.sfx)
      shriek.start(t + 0.1)
      shriek.stop(t + 1.35)
    } else if (ghostId === 'daayan') {
      for (let i = 0; i < 6; i++) {
        const ct = t + i * 0.16
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'sawtooth'
        o.frequency.setValueAtTime(680 - i * 45, ct)
        o.frequency.exponentialRampToValueAtTime(340, ct + 0.13)
        g.gain.setValueAtTime(0.18, ct)
        g.gain.exponentialRampToValueAtTime(0.0001, ct + 0.14)
        o.connect(g)
        g.connect(this.sfx)
        o.start(ct)
        o.stop(ct + 0.15)
      }
    } else if (ghostId === 'stree') {
      for (let i = 0; i < 3; i++) {
        const kt = t + i * 0.24
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'triangle'
        o.frequency.setValueAtTime(240, kt)
        o.frequency.exponentialRampToValueAtTime(75, kt + 0.08)
        g.gain.setValueAtTime(0.5, kt)
        g.gain.exponentialRampToValueAtTime(0.0001, kt + 0.1)
        o.connect(g)
        g.connect(this.sfx)
        o.start(kt)
        o.stop(kt + 0.12)
      }
      const flute = ctx.createOscillator()
      const fg = ctx.createGain()
      flute.type = 'sine'
      flute.frequency.setValueAtTime(587, t + 0.5)
      flute.frequency.linearRampToValueAtTime(554, t + 1.7)
      fg.gain.setValueAtTime(0.0001, t + 0.5)
      fg.gain.linearRampToValueAtTime(0.2, t + 0.7)
      fg.gain.exponentialRampToValueAtTime(0.0001, t + 1.8)
      flute.connect(fg)
      fg.connect(this.sfx)
      flute.start(t + 0.5)
      flute.stop(t + 1.85)
    } else {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 6
      bp.frequency.setValueAtTime(300, t)
      bp.frequency.exponentialRampToValueAtTime(1100, t + 0.6)
      bp.frequency.exponentialRampToValueAtTime(180, t + 1.6)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.35, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.65)
      src.connect(bp)
      bp.connect(g)
      g.connect(this.sfx)
      src.start(t)
      src.stop(t + 1.7)
    }
  }

  chirp() {
    const ctx = this.ctx
    if (!ctx) return
    let t = ctx.currentTime + 0.02
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.setValueAtTime(2400 + Math.random() * 400, t)
      o.frequency.exponentialRampToValueAtTime(3800, t + 0.06)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
      o.connect(g)
      g.connect(this.sfx)
      o.start(t)
      o.stop(t + 0.1)
      t += 0.09
    }
  }

  thud() {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime + 0.01
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(90, t)
    o.frequency.exponentialRampToValueAtTime(35, t + 0.3)
    g.gain.setValueAtTime(0.5, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
    o.connect(g)
    g.connect(this.sfx)
    o.start(t)
    o.stop(t + 0.4)
  }

  startEngine() {
    const ctx = this.ensure()
    if (!ctx || this.engineGain) return
    this.engineGain = ctx.createGain()
    this.engineGain.gain.value = 0.04
    this.engineFilter = ctx.createBiquadFilter()
    this.engineFilter.type = 'lowpass'
    this.engineFilter.frequency.value = 220
    this.engineFilter.connect(this.engineGain)
    this.engineGain.connect(this.sfx)
    for (const [type, mult] of [
      ['sawtooth', 1],
      ['square', 2],
    ] as [OscillatorType, number][]) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = 38 * mult
      o.connect(this.engineFilter)
      o.start()
      this.engineOsc.push(o)
    }

    const rain = ctx.createBufferSource()
    rain.buffer = this.noise
    rain.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1800
    bp.Q.value = 0.4
    this.rainGain = ctx.createGain()
    this.rainGain.gain.value = 0
    rain.connect(bp)
    bp.connect(this.rainGain)
    this.rainGain.connect(this.sfx)
    rain.start()
  }

  setEngine(rpm01: number) {
    if (!this.ctx || !this.engineGain || !this.engineFilter) return
    const t = this.ctx.currentTime
    const base = 34 + rpm01 * 62
    this.engineOsc[0].frequency.setTargetAtTime(base, t, 0.08)
    this.engineOsc[1].frequency.setTargetAtTime(base * 2, t, 0.08)
    this.engineFilter.frequency.setTargetAtTime(160 + rpm01 * 420, t, 0.1)
    this.engineGain.gain.setTargetAtTime(0.03 + rpm01 * 0.035, t, 0.1)
  }

  setRain(amount: number) {
    if (!this.ctx || !this.rainGain) return
    this.rainGain.gain.setTargetAtTime(amount * 0.07, this.ctx.currentTime, 0.3)
  }
}

export const audio = new AudioEngine()
