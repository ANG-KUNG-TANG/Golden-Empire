let ctx: AudioContext | undefined
export function cue(
  kind: 'select' | 'move' | 'attack' | 'victory' | 'defeat' | 'turn' | 'morale' | 'error',
) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const notes = {
      select: [494],
      move: [220, 330],
      attack: [116, 70],
      victory: [294, 370, 440, 587],
      defeat: [220, 165, 110],
      turn: [165, 220],
      morale: [440, 554, 660],
      error: [125],
    }[kind]
    const c = ctx
    notes.forEach((hz, i) => {
      const t = c.currentTime + i * 0.095,
        osc = c.createOscillator(),
        gain = c.createGain()
      osc.type = kind === 'attack' ? 'sawtooth' : 'triangle'
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.065, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
      osc.connect(gain).connect(c.destination)
      osc.start(t)
      osc.stop(t + 0.31)
    })
  } catch {
    /* Muted environments can still play. */
  }
}
