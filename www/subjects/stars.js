const key = 'lucca-subjects-stars-v1'
const lit = new Set()

function readStars() {
  try {
    const ids = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(ids)) for (const id of ids) if (typeof id === 'string') lit.add(id === 'newtons_cradle' ? 'newton_cradle' : id)
  } catch { /* Keep earned stars in memory if storage is unavailable. */ }
}
readStars()
export const isLit = id => lit.has(id)
export const getLitIds = () => [...lit]
export const countStars = ids => ids.filter(isLit).length
export function lightStar(id) {
  readStars()
  if (lit.has(id)) return false
  lit.add(id)
  try { localStorage.setItem(key, JSON.stringify(getLitIds())) } catch { /* Session only */ }
  return true
}

let audio
export function unlockAudio() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  try {
    if (!audio || audio.state === 'closed') audio = new Audio()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
    return audio
  } catch { /* The browser may expose AudioContext but block playback. */ }
}

export function playGentleChime(freq = 660) {
  const ctx = unlockAudio()
  if (!ctx) return
  const tone = ctx.createOscillator()
  const volume = ctx.createGain()
  const now = ctx.currentTime
  tone.frequency.value = freq
  volume.gain.setValueAtTime(0, now)
  volume.gain.linearRampToValueAtTime(.08, now + .006)
  volume.gain.exponentialRampToValueAtTime(.0001, now + (freq > 1200 ? .09 : .65))
  tone.connect(volume).connect(ctx.destination)
  tone.start()
  tone.stop(now + .7)
}
