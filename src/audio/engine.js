// Procedural soundscape (WebAudio, no audio files): background music, shopper
// chatter, trolley rattle, checkout scanners, automatic doors, rain, wind,
// birds, thunder, plus PA announcements (chime + French speech synthesis).
// The context starts on the first user gesture (browser autoplay rules).

let ctx = null
let master = null
const bus = {}
const loops = {}
let musicTimer = null
let started = false
const listeners = new Set()

export const audioState = { enabled: true, volumes: { music: 0.35, ambience: 0.6, announcements: 0.9, sfx: 0.7 } }

export function onAnnouncement(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function noiseBuffer(type = 'pink') {
  const len = ctx.sampleRate * 2
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, last = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (type === 'brown') {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.5
    } else {
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12
    }
  }
  return buf
}

function loop(name, buffer, { filter = 'lowpass', freq = 1000, q = 0.7, channel = 'ambience' } = {}) {
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = filter
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.value = 0
  src.connect(f).connect(g).connect(bus[channel])
  src.start()
  loops[name] = { src, f, g }
}

export function startAudio() {
  if (started) return
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain()
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp).connect(ctx.destination)
    for (const k of ['music', 'ambience', 'announcements', 'sfx']) {
      bus[k] = ctx.createGain()
      bus[k].gain.value = audioState.volumes[k]
      bus[k].connect(master)
    }
    const pink = noiseBuffer('pink')
    const brown = noiseBuffer('brown')
    loop('chatter', pink, { filter: 'bandpass', freq: 520, q: 1.4 })
    loop('chatter2', pink, { filter: 'bandpass', freq: 1500, q: 2.2 })
    loop('rain', pink, { filter: 'highpass', freq: 900 })
    loop('wind', brown, { filter: 'lowpass', freq: 380 })
    loop('hum', brown, { filter: 'lowpass', freq: 120 })
    loop('cart', pink, { filter: 'bandpass', freq: 2600, q: 3, channel: 'sfx' })
    startMusic()
    started = true
  } catch {
    started = false
  }
}

export function setVolume(channel, v) {
  audioState.volumes[channel] = v
  if (bus[channel]) bus[channel].gain.setTargetAtTime(v, ctx.currentTime, 0.1)
}
export function setEnabled(on) {
  audioState.enabled = on
  if (master) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.1)
  if (!on && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

const set = (name, v, tc = 0.4) => loops[name] && loops[name].g.gain.setTargetAtTime(v, ctx.currentTime, tc)

/**
 * Called a few times per second by the scene with what the shopper hears.
 * inside: under the roof · crowd: people within 12 m · speed: trolley speed
 * rain/wind: 0–1 weather · open: store open (music on)
 */
export function updateMix({ inside, crowd, speed, rain, wind, open }) {
  if (!started || !ctx) return
  const muffle = inside ? 0.25 : 1
  set('chatter', Math.min(0.5, crowd * 0.045) * (inside ? 1 : 0.4))
  set('chatter2', Math.min(0.25, crowd * 0.02) * (inside ? 1 : 0.3))
  // amplitude-modulate chatter so it sounds like voices rather than hiss
  if (loops.chatter) loops.chatter.f.frequency.setTargetAtTime(420 + Math.random() * 380, ctx.currentTime, 0.15)
  set('rain', rain * 0.55 * muffle)
  loops.rain && loops.rain.f.frequency.setTargetAtTime(inside ? 500 : 1100, ctx.currentTime, 0.5)
  set('wind', wind * 0.45 * muffle)
  set('hum', inside ? 0.12 : 0.02)
  set('cart', Math.min(0.22, speed * 0.08), 0.08)
  musicOn = inside && open
  bus.music && bus.music.gain.setTargetAtTime(musicOn ? audioState.volumes.music : 0, ctx.currentTime, 0.8)
}

// ---- Background music: gentle pentatonic chords + arpeggio ----
let musicOn = false
const CHORDS = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
function tone(freq, t, dur, type, vol, dest) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.05)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(dest)
  o.start(t)
  o.stop(t + dur + 0.05)
}
function startMusic() {
  let bar = 0
  musicTimer = setInterval(() => {
    if (!musicOn || !ctx) return
    const t = ctx.currentTime + 0.05
    const chord = CHORDS[bar % CHORDS.length]
    for (const f of chord) tone(f / 2, t, 2.0, 'sine', 0.05, bus.music)
    for (let k = 0; k < 4; k++) tone(chord[(k + bar) % 3] * 2, t + k * 0.5, 0.45, 'triangle', 0.025, bus.music)
    bar++
  }, 2000)
}

// ---- One-shot effects ----
export function sfx(kind, vol = 1) {
  if (!started || !ctx || !audioState.enabled) return
  const t = ctx.currentTime
  const out = bus.sfx
  if (kind === 'scan') tone(1760 + Math.random() * 40, t, 0.09, 'square', 0.04 * vol, out)
  else if (kind === 'door') {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer('pink')
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(400, t)
    f.frequency.exponentialRampToValueAtTime(1800, t + 0.6)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.25 * vol, t + 0.15)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
    src.connect(f).connect(g).connect(out)
    src.start(t)
    src.stop(t + 1)
  } else if (kind === 'bird') {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    const f0 = 2600 + Math.random() * 1500
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f0 * 1.5, t + 0.08)
    o.frequency.exponentialRampToValueAtTime(f0 * 0.9, t + 0.16)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.03 * vol, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    o.connect(g).connect(bus.ambience)
    o.start(t)
    o.stop(t + 0.2)
  } else if (kind === 'thunder') {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer('brown')
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.9 * vol, t + 0.2)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5)
    src.connect(g).connect(bus.ambience)
    src.start(t)
    src.stop(t + 3.6)
  } else if (kind === 'clank') {
    tone(180, t, 0.25, 'square', 0.03 * vol, out)
    tone(260, t + 0.05, 0.2, 'square', 0.02 * vol, out)
  }
}

// ---- PA announcements ----
const queue = []
let speaking = false
function chime(t) {
  ;[523.3, 659.3, 784.0].forEach((f, i) => tone(f, t + i * 0.32, 0.9, 'sine', 0.12, bus.announcements))
}
function next() {
  if (speaking || !queue.length) return
  const text = queue.shift()
  speaking = true
  listeners.forEach((fn) => fn(text))
  if (started && ctx && audioState.enabled) chime(ctx.currentTime + 0.02)
  const done = () => {
    speaking = false
    setTimeout(next, 400)
  }
  if (audioState.enabled && 'speechSynthesis' in window && audioState.volumes.announcements > 0) {
    setTimeout(() => {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'fr-FR'
      u.rate = 1.02
      u.volume = audioState.volumes.announcements
      const fr = window.speechSynthesis.getVoices().find((v) => v.lang?.startsWith('fr'))
      if (fr) u.voice = fr
      u.onend = done
      u.onerror = done
      window.speechSynthesis.speak(u)
    }, 1000)
  } else setTimeout(done, 3500)
}
/** Store PA: chime, caption in the HUD, and French speech when available. */
export function announce(text) {
  if (queue.length > 3) queue.shift()
  queue.push(text)
  next()
}
