// Create audio only inside a user gesture. A missing synthesizer, a denied
// audio session or a missing language pack must never stop the simulation.
export function createAudio() {
  let context, volume, muted = false, narrate = false
  const speech = window.speechSynthesis
  const effects = {
    coin: [[1370, 1420, .17], [2080, 2090, .23, .055]],
    pop: [[327, 755, .113]],
    chime: [[806, 812, .33], [1210, 1219, .3, .11]],
    ballot: [[480, 190, .092], [346, 154, .075, .125], [529, 221, .071, .24]],
    gavel: [[213, 68, .105, 0, 'triangle'], [807, 779, .343, .127]],
    honk: [[322, 303, .161, 0, 'triangle'], [387, 367, .171, 0, 'triangle']],
    whistle: [[1250, 1590, .168], [1500, 1490, .103, .192]],
    boat: [[348, 384, .35], [478, 491, .38, .034]],
    cheer: [[523, 523, .43], [659, 659, .45, .054], [784, 784, .51, .093]],
  }
  function sound(name) {
    if (muted) return
    try {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      if (!context) {
        context = new Audio()
        volume = context.createGain()
        volume.gain.value = .25
        volume.connect(context.destination)
      }
      if (context.state === 'suspended') context.resume().catch(() => {})
      for (const [from, to, length, delay = 0, type = 'sine'] of effects[name]) {
        const source = context.createOscillator(), gain = context.createGain()
        const start = context.currentTime+delay
        source.type = type
        source.frequency.setValueAtTime(from, start)
        source.frequency.exponentialRampToValueAtTime(to, start+length)
        gain.gain.setValueAtTime(.001, start)
        gain.gain.exponentialRampToValueAtTime(.25, start+.012)
        gain.gain.exponentialRampToValueAtTime(.001, start+length)
        source.connect(gain).connect(volume)
        source.start(start)
        source.stop(start+length+.02)
      }
    } catch { /* Audio is optional. */ }
  }

  function cancel() {
    globalThis.LuccaVoice?.stopReading()
    speech?.cancel()
  }
  return {
    sound, cancel,
    get muted() { return muted },
    mute(value) {
      muted = value
      if (muted) cancel()
      if (volume) volume.gain.value = muted ? 0 : .25
    },
    speak(text, language, manual = false, native = false) {
      if (manual) narrate = true
      if (muted || !narrate) return
      try {
        cancel()
        if (!native && globalThis.LuccaVoice?.play(text, language, {
          fallback: () => this.speak(text, language, false, true)
        })) return
        if (!speech || !window.SpeechSynthesisUtterance) return
        const line = new SpeechSynthesisUtterance(text)
        line.lang = language === 'en' ? 'en-US' : 'zh-CN'
        const voices = speech.getVoices().filter(v => v.lang.replace('_', '-') === line.lang)
        const voice = voices.find(v => v.localService) || voices[0]
        if (voice) line.voice = voice
        line.rate = .9
        line.pitch = 1.06
        speech.speak(line)
      } catch { /* No speech service on this device. */ }
    },
  }
}
