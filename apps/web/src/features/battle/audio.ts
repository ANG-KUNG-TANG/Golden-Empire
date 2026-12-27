let ctx: AudioContext | undefined

function tone(c: AudioContext, hz: number, end: number, volume: number, decay: number, delay = 0) {
  const t = c.currentTime + delay
  const osc = c.createOscillator(),
    gain = c.createGain()
  osc.frequency.setValueAtTime(hz, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + decay)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  osc.connect(gain).connect(c.destination)
  osc.start(t)
  osc.stop(t + decay + 0.01)
}

// Short filtered noise provides the scrape of feet, blade and shield.
function noise(
  c: AudioContext,
  hz: number,
  end: number,
  duration: number,
  volume: number,
  rise: number,
) {
  const source = c.createBufferSource()
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const filter = c.createBiquadFilter(),
    gain = c.createGain()
  const t = c.currentTime
  filter.type = 'bandpass'
  filter.Q.value = 0.85
  filter.frequency.setValueAtTime(hz, t)
  filter.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.linearRampToValueAtTime(volume, t + rise)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  source.buffer = buffer
  source.connect(filter).connect(gain).connect(c.destination)
  source.start(t)
}

export function cue(
  kind:
    | 'drums'
    | 'cannon'
    | 'volley'
    | 'move'
    | 'attack'
    | 'swing'
    | 'victory'
    | 'defeat'
    | 'select'
    | 'turn',
) {
  try {
    ctx ??= new AudioContext()
    const c = ctx
    if (c.state === 'suspended') void c.resume()
    if (kind === 'drums') {
      tone(c, 116, 42, 0.23, 0.4)
      tone(c, 135, 51, 0.24, 0.5, 0.19)
    } else if (kind === 'volley' || kind === 'cannon') {
      const gun = kind === 'cannon'
      tone(c, gun ? 110 : 180, 37, 0.22, gun ? 0.56 : 0.22)
      noise(c, gun ? 980 : 2200, 94, gun ? 0.62 : 0.31, 0.33, 0.006)
    } else if (kind === 'attack') {
      noise(c, 3700, 700, 0.19, 0.3, 0.008)
      tone(c, 200, 49, 0.22, 0.23)
      for (const f of [835, 1322, 2073, 2934]) tone(c, f, f * 0.986, 0.045, 0.33)
    } else if (kind === 'swing') noise(c, 410, 2600, 0.2, 0.14, 0.12)
    else if (kind === 'move') {
      noise(c, 850, 180, 0.145, 0.12, 0.013)
      tone(c, 118, 57, 0.075, 0.13)
    } else if (kind === 'turn') {
      tone(c, 132, 61, 0.15, 0.32)
      tone(c, 164, 72, 0.13, 0.27, 0.13)
    } else if (kind === 'select') tone(c, 720, 540, 0.045, 0.11)
    else {
      const notes = kind === 'victory' ? [294, 370, 440, 587] : [220, 165, 110]
      notes.forEach((hz, i) => {
        tone(c, hz, hz, 0.085, 0.62, i * 0.14)
        tone(c, hz * 2, hz * 2, 0.024, 0.33, i * 0.14)
      })
    }
  } catch {
    // Audio devices may be unavailable. Playback timing is independent.
  }
}
