// A brief hammer attack and inharmonic, independently decaying bell modes.
let context, master
export function unlock() {
  if (!window.AudioContext) return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
  }
  if (context.state === 'suspended') context.resume().catch(()=>{})
}
export function mute(value) {
  if (master) master.gain.setTargetAtTime(value ? 0 : 1,context.currentTime,.012)
}
export function ringBell() {
  unlock()
  if (!context) return
  const start = context.currentTime
  for (const [hz,level,duration] of [[729,.14,1.64],[735,.055,1.42],[1115,.045,.95],[1975,.035,.56],[3251,.016,.18]]) {
    const oscillator = context.createOscillator(), env = context.createGain()
    oscillator.frequency.value = hz
    env.gain.setValueAtTime(0,start)
    env.gain.linearRampToValueAtTime(level,start+.004)
    env.gain.exponentialRampToValueAtTime(.0001,start+duration)
    oscillator.connect(env).connect(master)
    oscillator.start(start)
    oscillator.stop(start+duration+.01)
  }
}
