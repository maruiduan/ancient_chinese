import { unlockAudio } from '../stars.js'

// Short mechanical transients and air/water noise share the hall's context.
// Noise goes through a moving band-pass so each surface has its own timbre.
function noise(ctx,duration) {
  const data=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
  const channel=data.getChannelData(0)
  for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1
  const source=ctx.createBufferSource()
  source.buffer=data
  return source
}

function strike(ctx,start,end,duration,level,delay=0,hiss=false) {
  const now=ctx.currentTime+delay, volume=ctx.createGain()
  const source=hiss?noise(ctx,duration):ctx.createOscillator()
  const sound=hiss?ctx.createBiquadFilter():source
  if(hiss) {
    sound.type='bandpass'
    source.connect(sound)
  }
  sound.frequency.setValueAtTime(start,now)
  sound.frequency.exponentialRampToValueAtTime(end,now+duration)
  volume.gain.setValueAtTime(0,now)
  volume.gain.linearRampToValueAtTime(level,now+.004)
  volume.gain.exponentialRampToValueAtTime(.0001,now+duration)
  sound.connect(volume).connect(ctx.destination)
  source.start(now)
  source.stop(now+duration)
}

export function splash() {
  const ctx=unlockAudio()
  if(!ctx) return
  strike(ctx,2400,330,.46,.34,0,true)
  strike(ctx,250,85,.19,.12)
  for(const [i,f] of [390,620,490,790].entries()) strike(ctx,f,1.94*f,.103,.055,.07+i*.073)
}

export function click(kind) {
  const ctx=unlockAudio()
  if(!ctx) return
  if(kind==='lens') {
    strike(ctx,1550,1550,.44,.045)
    strike(ctx,2700,2300,.18,.022,.015)
  } else if(kind==='thread') {
    for(let i=0;i<4;i++) strike(ctx,700+i*170,320,.056,.05,.074*i)
  } else if(kind==='switch') {
    strike(ctx,315,67,.14,.16)
    strike(ctx,2310,1710,.16,.05,.034)
  }
  strike(ctx,3200,410,.075,.22,0,true)
}

// One loop per moving block. Stop it at contact, on reset and on navigation.
export function friction() {
  let source,filter,gain
  return (speed,mu)=>{
    if(!speed && !source) return
    const ctx=source?.context || unlockAudio()
    if(!ctx) return
    const now=ctx.currentTime
    if(!speed) {
      gain.setTargetAtTime(0,now,.009)
      source.stop(now+.045)
      source=null
      return
    }
    if(!source) {
      source=noise(ctx,.42)
      source.loop=true
      filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      const volume=ctx.createGain()
      gain=volume.gain
      gain.value=0
      source.connect(filter).connect(volume).connect(ctx.destination)
      source.start()
    }
    filter.frequency.setTargetAtTime((mu<.1?2450:mu<.5?430:1200)+speed*165,now,.035)
    gain.setTargetAtTime((.051+.27*mu)*Math.min(1,speed),now,.03)
  }
}
