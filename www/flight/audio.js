// A short mechanical tap, two bubbles, a bell and a filtered air stream.
export function createAudio() {
  let ctx, master, air, filter, muted = false, lastBubble = 0
  function unlock() {
    if (muted) return
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        ctx = new Audio()
        master = ctx.createGain()
        master.gain.value = .26
        master.connect(ctx.destination)
        const source = ctx.createBufferSource()
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const samples = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
        source.buffer = buffer
        source.loop = true
        filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        air = ctx.createGain()
        air.gain.value = 0
        source.connect(filter).connect(air).connect(master)
        source.start()
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch { /* Some browsers disable audio sessions. */ }
  }
  function hit(a, b, duration, level, delay = 0, wave = 'sine') {
    if (!master || muted) return
    const osc = ctx.createOscillator(), env = ctx.createGain(), start = ctx.currentTime + delay
    osc.type = wave
    osc.frequency.setValueAtTime(a, start)
    osc.frequency.exponentialRampToValueAtTime(b, start + duration * .65)
    env.gain.setValueAtTime(.0001, start)
    env.gain.linearRampToValueAtTime(level, start + .006)
    env.gain.exponentialRampToValueAtTime(.0001, start + duration)
    osc.connect(env).connect(master)
    osc.start(start)
    osc.stop(start + duration + .01)
  }
  let mode, gain
  return {
    unlock,
    click() { hit(710, 137, .085, .29, 0, 'triangle'); hit(1380, 470, .044, .07) },
    chime() { hit(962, 970, .74, .25); hit(1446, 1450, .65, .11, .09) },
    mute(value) {
      muted = value
      if (master) master.gain.setTargetAtTime(value ? 0 : .26, ctx.currentTime, .012)
    },
    stream(kind, amount) {
      if (!air) return
      const t = ctx.currentTime
      if (kind === 'sub' && amount && !muted && t > lastBubble + .24) {
        hit(340, 730, .16, .16)
        hit(530, 1020, .11, .1, .09)
        lastBubble = t
      }
      if (mode === kind && gain === amount) return
      mode = kind
      gain = amount
      const flame = kind === 'balloon'
      filter.frequency.setTargetAtTime(flame ? 205 : 420 + amount * 600, t, .12)
      air.gain.setTargetAtTime(amount * (flame ? 1.35 : .32), t, .09)
    },
  }
}
