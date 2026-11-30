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
  adFreeRadio: boolean
}

class AudioEngine {
  private ctx: AudioContext | null = null
  private comp!: DynamicsCompressorNode
  private sfx!: GainNode
  private radioGain!: GainNode
  private noise!: AudioBuffer
  private engineGain: GainNode | null = null
  private engineOsc: OscillatorNode[] = []
  private engineFilter: BiquadFilterNode | null = null
  private rainGain: GainNode | null = null
  private fuelSrc: AudioBufferSourceNode | null = null
  private fuelGain: GainNode | null = null
  private trainSrc: AudioBufferSourceNode | null = null
  private trainGain: GainNode | null = null
  private trainLfo: OscillatorNode | null = null
  private revTimer: ReturnType<typeof setInterval> | null = null
  private radioTimer: ReturnType<typeof setInterval> | null = null
  private radioStep = 0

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
    adFreeRadio: false,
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
            if (this.ytPendingIndex !== null && !this.state.adFreeRadio) {
              const idx = this.ytPendingIndex
              this.ytPendingIndex = null
              this.loadTrack(idx)
            }
          },
          onError: () => {
            if (this.state.adFreeRadio) return
            this.emit({ statusText: 'Skipping blocked song…' })
            window.setTimeout(() => {
              this.emit({ statusText: null })
              this.next()
            }, 900)
          },
          onStateChange: (e) => {
            if (this.state.adFreeRadio) return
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

  /** 100% Ad-Free built-in Desi Highway Lo-Fi Radio */
  toggleAdFreeRadio() {
    const next = !this.state.adFreeRadio
    if (next) {
      if (this.ytReady && this.ytPlayer) this.ytPlayer.pauseVideo()
      this.stopProgressTimer()
      this.emit({ adFreeRadio: true, statusText: 'Ad-Free Desi Lo-Fi FM', playing: true })
      this.startAdFreeRadio()
    } else {
      this.stopAdFreeRadio()
      this.emit({ adFreeRadio: false, statusText: null, playing: false })
    }
  }

  private startAdFreeRadio() {
    const ctx = this.ensure()
    if (!ctx) return
    this.stopAdFreeRadio()
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]
    this.radioTimer = setInterval(() => {
      if (!this.ctx || !this.radioGain) return
      const t = this.ctx.currentTime + 0.02
      const note = scale[(this.radioStep * 3 + (this.radioStep % 4)) % scale.length]
      const o = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(note, t)
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(0.14 * this.state.volume, t + 0.05)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55)
      o.connect(g)
      g.connect(this.radioGain)
      o.start(t)
      o.stop(t + 0.6)

      if (this.radioStep % 2 === 0) {
        const kick = this.ctx.createOscillator()
        const kg = this.ctx.createGain()
        kick.frequency.setValueAtTime(110, t)
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.14)
        kg.gain.setValueAtTime(0.24 * this.state.volume, t)
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
        kick.connect(kg)
        kg.connect(this.radioGain)
        kick.start(t)
        kick.stop(t + 0.2)
      }
      this.radioStep++
    }, 360)
  }

  private stopAdFreeRadio() {
    if (this.radioTimer) {
      clearInterval(this.radioTimer)
      this.radioTimer = null
    }
  }

  setVolume(v: number) {
    const vol = Math.max(0, Math.min(1, v))
    if (this.ytReady && this.ytPlayer) this.ytPlayer.setVolume(Math.round(vol * 100))
    if (this.ctx && this.radioGain) this.radioGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05)
    this.emit({ volume: vol })
  }

  loadTrack(index: number) {
    if (this.state.adFreeRadio) {
      this.stopAdFreeRadio()
      this.emit({ adFreeRadio: false })
    }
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
    if (this.state.adFreeRadio) {
      this.startAdFreeRadio()
      this.emit({ playing: true })
      return
    }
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
    if (this.state.adFreeRadio) {
      this.stopAdFreeRadio()
      this.emit({ playing: false })
      return
    }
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
    if (this.state.adFreeRadio || !this.ytReady || !this.ytPlayer) return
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

      this.radioGain = ctx.createGain()
      this.radioGain.gain.value = this.state.volume
      this.radioGain.connect(this.comp)

      const len = ctx.sampleRate
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
      const nd = this.noise.getChannelData(0)
      for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  /** Relative path for GitHub Pages compatibility */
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

  /** Classic Indian truck reverse beep */
  setReverseBeep(on: boolean) {
    if (on && !this.revTimer) {
      const beep = () => {
        const ctx = this.ctx
        if (!ctx) return
        const t = ctx.currentTime + 0.01
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'square'
        o.frequency.setValueAtTime(1180, t)
        g.gain.setValueAtTime(0.08, t)
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
        o.connect(g)
        g.connect(this.sfx)
        o.start(t)
        o.stop(t + 0.24)
      }
      beep()
      this.revTimer = setInterval(beep, 650)
    } else if (!on && this.revTimer) {
      clearInterval(this.revTimer)
      this.revTimer = null
    }
  }

  /** Speaks Ayush's voice line aloud using Indian Hindi/English speech synthesis + claps */
  playAyushVoice(text: string) {
    if (typeof window === 'undefined') return
    this.ensure()
    this.playClap(0.95)
    window.setTimeout(() => this.playClap(1.0), 170)
    window.setTimeout(() => this.playClap(1.0), 340)

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = 'hi-IN'
      utter.pitch = 1.25
      utter.rate = 1.02
      utter.volume = 1
      const voices = window.speechSynthesis.getVoices()
      const indian =
        voices.find((v) => /hi[-_]?IN/i.test(v.lang)) ||
        voices.find((v) => /en[-_]?IN/i.test(v.lang)) ||
        voices.find((v) => /india|hindi/i.test(v.name))
      if (indian) utter.voice = indian
      window.setTimeout(() => window.speechSynthesis.speak(utter), 220)
    }
  }

  stopAyushVoice() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }

  /** Dynamic clapping sound for Ayush that scales in volume & sharpness with proximity */
  playClap(intensity: number) {
    const ctx = this.ctx
    if (!ctx || !this.noise) return
    const t = ctx.currentTime + 0.01
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1200 + intensity * 600
    bp.Q.value = 2.2
    const g = ctx.createGain()
    const vol = Math.min(0.65, 0.1 + intensity * 0.55)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
    src.connect(bp)
    bp.connect(g)
    g.connect(this.sfx)
    src.start(t)
    src.stop(t + 0.1)
  }

  /** Longer, scarier Indian Ghost Lore horror audio */
  playGhostScare(ghostId: GhostLore['id']) {
    const ctx = this.ensure()
    if (!ctx) return
    const t = ctx.currentTime + 0.02

    // Heavy horror boom + dissonant drone
    const sub = ctx.createOscillator()
    const subG = ctx.createGain()
    sub.type = 'sawtooth'
    sub.frequency.setValueAtTime(135, t)
    sub.frequency.exponentialRampToValueAtTime(24, t + 2.6)
    subG.gain.setValueAtTime(0.55, t)
    subG.gain.exponentialRampToValueAtTime(0.0001, t + 2.8)
    sub.connect(subG)
    subG.connect(this.sfx)
    sub.start(t)
    sub.stop(t + 2.9)

    if (ghostId === 'chudail') {
      for (let i = 0; i < 18; i++) {
        const bt = t + i * 0.11
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'triangle'
        o.frequency.setValueAtTime(3200 + (i % 5) * 480, bt)
        g.gain.setValueAtTime(0.11, bt)
        g.gain.exponentialRampToValueAtTime(0.0001, bt + 0.16)
        o.connect(g)
        g.connect(this.sfx)
        o.start(bt)
        o.stop(bt + 0.18)
      }
      const shriek = ctx.createOscillator()
      const sg = ctx.createGain()
      shriek.type = 'sawtooth'
      shriek.frequency.setValueAtTime(880, t + 0.1)
      shriek.frequency.exponentialRampToValueAtTime(2100, t + 0.7)
      shriek.frequency.exponentialRampToValueAtTime(520, t + 2.8)
      sg.gain.setValueAtTime(0.0001, t + 0.1)
      sg.gain.linearRampToValueAtTime(0.32, t + 0.25)
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 2.9)
      shriek.connect(sg)
      sg.connect(this.sfx)
      shriek.start(t + 0.1)
      shriek.stop(t + 3.0)
    } else if (ghostId === 'daayan') {
      for (let i = 0; i < 10; i++) {
        const ct = t + i * 0.22
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'sawtooth'
        o.frequency.setValueAtTime(760 - i * 38, ct)
        o.frequency.exponentialRampToValueAtTime(290, ct + 0.18)
        g.gain.setValueAtTime(0.24, ct)
        g.gain.exponentialRampToValueAtTime(0.0001, ct + 0.2)
        o.connect(g)
        g.connect(this.sfx)
        o.start(ct)
        o.stop(ct + 0.21)
      }
    } else if (ghostId === 'stree') {
      for (let i = 0; i < 4; i++) {
        const kt = t + i * 0.28
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'triangle'
        o.frequency.setValueAtTime(220, kt)
        o.frequency.exponentialRampToValueAtTime(65, kt + 0.1)
        g.gain.setValueAtTime(0.6, kt)
        g.gain.exponentialRampToValueAtTime(0.0001, kt + 0.14)
        o.connect(g)
        g.connect(this.sfx)
        o.start(kt)
        o.stop(kt + 0.16)
      }
      const flute = ctx.createOscillator()
      const fg = ctx.createGain()
      flute.type = 'sine'
      flute.frequency.setValueAtTime(620, t + 0.7)
      flute.frequency.linearRampToValueAtTime(510, t + 3.2)
      fg.gain.setValueAtTime(0.0001, t + 0.7)
      fg.gain.linearRampToValueAtTime(0.26, t + 1.0)
      fg.gain.exponentialRampToValueAtTime(0.0001, t + 3.3)
      flute.connect(fg)
      fg.connect(this.sfx)
      flute.start(t + 0.7)
      flute.stop(t + 3.4)
    } else {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 5
      bp.frequency.setValueAtTime(240, t)
      bp.frequency.exponentialRampToValueAtTime(1400, t + 1.1)
      bp.frequency.exponentialRampToValueAtTime(160, t + 3.1)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.45, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2)
      src.connect(bp)
      bp.connect(g)
      g.connect(this.sfx)
      src.start(t)
      src.stop(t + 3.3)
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

  /** Realistic diesel pump flow + motor hum while fueling */
  setRefueling(on: boolean) {
    const ctx = this.ensure()
    if (!ctx) return
    if (on && !this.fuelSrc) {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 620
      bp.Q.value = 1.6
      const g = ctx.createGain()
      g.gain.value = 0.001
      g.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.08)
      src.connect(bp)
      bp.connect(g)
      g.connect(this.sfx)
      src.start()
      this.fuelSrc = src
      this.fuelGain = g
    } else if (!on && this.fuelSrc) {
      try {
        this.fuelSrc.stop()
        this.fuelSrc.disconnect()
      } catch {}
      this.fuelSrc = null
      this.fuelGain = null
    }
  }

  /** Iconic Indian Railways level crossing metallic warning bell (ting-ting) */
  playCrossingBell(vol = 0.22) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime + 0.01
    for (const [freq, amp] of [
      [1480, 0.7],
      [2980, 0.35],
      [4420, 0.18],
    ] as [number, number][]) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(vol * amp, t)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.38)
      o.connect(g)
      g.connect(this.sfx)
      o.start(t)
      o.stop(t + 0.4)
    }
  }

  /** Classic Indian Railways dual-tone WAP-7 / WDP-4 locomotive horn blast */
  playTrainHorn(vol = 0.26) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime + 0.02
    const dur = 1.15
    for (const [freq, amp] of [
      [277.2, 0.52],
      [349.2, 0.48],
      [554.4, 0.22],
    ] as [number, number][]) {
      const o = ctx.createOscillator()
      const lp = ctx.createBiquadFilter()
      const g = ctx.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(freq, t)
      lp.type = 'lowpass'
      lp.frequency.value = 1350
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.09)
      g.gain.setValueAtTime(vol * amp * 0.92, t + dur - 0.18)
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur)
      o.connect(lp)
      lp.connect(g)
      g.connect(this.sfx)
      o.start(t)
      o.stop(t + dur + 0.05)
    }
  }

  /** Continuous rhythmic Indian Railways track rumble & chugging scaled by proximity (0..1) */
  setTrainRumble(amount: number) {
    const ctx = this.ctx
    if (!ctx || !this.noise) return
    const lvl = Math.max(0, Math.min(1, amount))
    if (lvl > 0.02 && !this.trainSrc) {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 260
      const chugGain = ctx.createGain()
      chugGain.gain.value = 0.65
      const lfo = ctx.createOscillator()
      const lfoAmp = ctx.createGain()
      lfo.type = 'sine'
      lfo.frequency.value = 5.4
      lfoAmp.gain.value = 0.35
      lfo.connect(lfoAmp)
      lfoAmp.connect(chugGain.gain)

      const master = ctx.createGain()
      master.gain.value = 0.001
      src.connect(lp)
      lp.connect(chugGain)
      chugGain.connect(master)
      master.connect(this.sfx)
      src.start()
      lfo.start()
      this.trainSrc = src
      this.trainGain = master
      this.trainLfo = lfo
    }
    if (this.trainGain) {
      this.trainGain.gain.setTargetAtTime(lvl * 0.36, ctx.currentTime, 0.12)
    }
    if (lvl <= 0.01 && this.trainSrc) {
      try {
        this.trainSrc.stop()
        this.trainSrc.disconnect()
        this.trainLfo?.stop()
        this.trainLfo?.disconnect()
      } catch {}
      this.trainSrc = null
      this.trainGain = null
      this.trainLfo = null
    }
  }

  /** Crisp metallic auto-cutoff nozzle click when tank hits 100% */
  playNozzleClick() {
    const ctx = this.ensure()
    if (!ctx) return
    const t = ctx.currentTime + 0.01
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(920, t)
    o.frequency.exponentialRampToValueAtTime(180, t + 0.07)
    g.gain.setValueAtTime(0.45, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
    o.connect(g)
    g.connect(this.sfx)
    o.start(t)
    o.stop(t + 0.1)
  }
}

export const audio = new AudioEngine()
