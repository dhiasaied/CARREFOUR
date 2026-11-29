let ctx = null
const audio = () => (ctx = ctx || new (window.AudioContext || window.webkitAudioContext)())

/** Short checkout-scanner "bip" generated with WebAudio (no audio asset to download). */
export function beep(freq = 1760, ms = 90, type = 'square', vol = 0.06) {
  try {
    const a = audio()
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, a.currentTime)
    g.gain.exponentialRampToValueAtTime(vol, a.currentTime + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + ms / 1000)
    o.connect(g).connect(a.destination)
    o.start()
    o.stop(a.currentTime + ms / 1000 + 0.02)
  } catch {
    /* audio not available */
  }
}

let siren = null
/** EAS: fast two-tone beeps. Fire: slow rising "whoop". Call stopSiren() to end. */
export function startSiren(kind = 'eas') {
  try {
    stopSiren()
    const a = audio()
    const o = a.createOscillator()
    const g = a.createGain()
    const lfo = a.createOscillator()
    const lfoGain = a.createGain()
    o.type = kind === 'fire' ? 'sawtooth' : 'square'
    o.frequency.value = kind === 'fire' ? 700 : 1400
    lfo.type = kind === 'fire' ? 'sawtooth' : 'square'
    lfo.frequency.value = kind === 'fire' ? 0.8 : 4
    lfoGain.gain.value = kind === 'fire' ? 400 : 350
    lfo.connect(lfoGain).connect(o.frequency)
    g.gain.value = 0.035
    o.connect(g).connect(a.destination)
    o.start()
    lfo.start()
    siren = { o, lfo }
  } catch {
    /* audio not available */
  }
}
export function stopSiren() {
  if (!siren) return
  try {
    siren.o.stop()
    siren.lfo.stop()
  } catch {
    /* already stopped */
  }
  siren = null
}
