import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'

const tones=[
  {name:'C4',hz:261.63,color:0xba3020},
  {name:'E4',hz:329.63,color:0x144cb0},
  {name:'G4',hz:392,color:0x007252},
  {name:'C5',hz:523.25,color:0x702686},
  {name:'A4',hz:440}
]
const tau=Math.PI*2

// All voices share the site's gesture-unlocked context. Release only this
// exhibit's oscillators when switching notes, muting or leaving the hall.
function instrument() {
  const voices=new Set()
  function silence() {
    for(const {tone,volume} of voices) {
      const now=tone.context.currentTime
      volume.gain.cancelScheduledValues(now)
      volume.gain.setTargetAtTime(0,now,.006)
      tone.stop(now+.03)
    }
    voices.clear()
  }
  function strike({hz},fork) {
    silence()
    const ctx=unlockAudio()
    if(!ctx) return
    const now=ctx.currentTime
    function voice(type,multiple,level,duration) {
      const tone=ctx.createOscillator(), volume=ctx.createGain()
      const item={tone,volume}
      voices.add(item)
      tone.onended=()=>{
        voices.delete(item)
        tone.disconnect()
        volume.disconnect()
      }
      tone.type=type
      tone.frequency.value=hz*multiple
      volume.gain.setValueAtTime(0,now)
      volume.gain.linearRampToValueAtTime(level,now+.008)
      tone.connect(volume).connect(ctx.destination)
      tone.start(now)
      if(duration) {
        volume.gain.exponentialRampToValueAtTime(.0001,now+duration)
        tone.stop(now+duration+.02)
      }
    }
    if(fork) voice('sine',1,.075)
    else {
      voice('triangle',1,.164,3.1)
      voice('sine',2,.045,1.18)
    }
  }
  return {silence,strike}
}

function makeString(parent,i) {
  const length=3.36-.56*i
  const wire=new T.CylinderGeometry(.023,.023,length,10,64,true)
  wire.rotateZ(-Math.PI/2)
  const points=wire.attributes.position, original=points.array.slice()
  points.setUsage(T.DynamicDrawUsage)
  const string=new T.Mesh(wire,new T.MeshStandardMaterial({color:tones[i].color,metalness:.22,roughness:.29}))
  string.name='String'+(i+1)
  string.position.set(-2.36+length/2,.711,1.44-i*.6)
  string.castShadow=true
  parent.add(string)
  const hit=new T.Mesh(new T.BoxGeometry(length+.12,.24,.49),new T.MeshBasicMaterial({visible:false}))
  hit.position.copy(string.position)
  parent.add(hit)
  function vibrate(time,w) {
    const fundamental=.177*Math.sin(w*time), harmonic=.031*Math.sin(2*w*time)*Math.exp(-2*time)
    const decay=Math.exp(-1.14*time)
    for(let j=0;j<points.count;j++) {
      const phase=Math.PI*(original[j*3]/length+.5)
      // The bridge and nut are nodes of both standing waves.
      const offset=(fundamental*Math.sin(phase)+harmonic*Math.sin(2*phase))*decay
      points.setY(j,original[j*3+1]+.47*offset)
      points.setZ(j,original[j*3+2]-.88*offset)
    }
    points.needsUpdate=true
  }
  return {hit,vibrate}
}

function airColumn(root) {
  const columns=49, rows=4, depth=3
  const air=new T.InstancedMesh(new T.SphereGeometry(.042,10,8),
    new T.MeshStandardMaterial({transparent:true,opacity:.78,depthWrite:false,roughness:.36}),
    columns*rows*depth)
  air.name='AirParticles'
  air.frustumCulled=false
  air.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(air)
  const matrix=new T.Matrix4(), color=new T.Color()
  const amber=new T.Color(0xe5952c), copper=new T.Color(0xa02e09)
  return (time,omega,fromFork)=>{
    // Distance is measured from the sounding end. Each air parcel oscillates
    // along the column, while the pulse travels at the same speed for all notes.
    const speed=3.25, wavelength=tau*speed/omega
    let index=0
    for(let i=0;i<columns;i++) {
      const distance=i*.106, age=time-distance/speed
      const envelope=T.MathUtils.smoothstep(age,0,.18)*(fromFork?1:Math.exp(-.88*Math.max(age,0)))
      const dx=.123*wavelength*envelope*Math.sin(omega*age)
      const compression=envelope*Math.cos(omega*age)
      const x=fromFork?2.23-distance-dx:-2.57+distance+dx
      color.copy(amber).lerp(copper,.24+.73*compression)
      const size=.91+.24*compression
      for(let row=0;row<rows;row++) for(let layer=0;layer<depth;layer++) {
        matrix.makeScale(size,size,size).setPosition(x,1.04+.186*row,-1.26-.206*layer)
        air.setMatrixAt(index,matrix)
        air.setColorAt(index++,color)
      }
    }
    air.instanceMatrix.needsUpdate=air.instanceColor.needsUpdate=true
  }
}

export function soundWaves(root,node,state,onChange) {
  const hud={}, audio=instrument(), wave=airColumn(root)
  const strings=tones.slice(0,4).map((_,i)=>makeString(node('Soundbox'),i))
  const left=node('TineL'), right=node('TineR')
  const forkHit=new T.Mesh(new T.BoxGeometry(.96,1.87,.61),new T.MeshBasicMaterial({visible:false}))
  forkHit.position.y=1.49
  node('TuningFork').add(forkHit)
  let current=-1, time=0, moving=false
  function action(key) {
    if(key==='sound') {
      state.sound=!state.sound
      onChange(key)
      if(!state.sound) audio.silence()
      else if(state.fork) audio.strike(tones[4],true)
      return
    }
    if(strings[current]) strings[current].vibrate(0,0)
    state.fork=key==='fork' && !state.fork
    onChange('fork')
    current=key==='fork'?(state.fork?4:-1):Number(key.slice(-1))-1
    time=0
    moving=true
    if(state.sound && current>=0) audio.strike(tones[current],state.fork)
    else audio.silence()
  }
  const targets=[...strings.map(s=>s.hit),forkHit].map((object,i)=>{
    const play=()=>action(i===4?'fork':'pluck'+(i+1))
    // Touch browsers unlock Web Audio on pointerup. Ignore cancelled taps.
    return {object,cursor:'pointer',onDrag(){},
      onStart({event}={}) { if(event?.pointerType!=='touch') play() },
      onEnd({cancelled,event}) { if(!cancelled && event.pointerType==='touch') play() }}
  })
  function update(dt) {
    const tone=tones[current]
    if(moving) {
      time+=dt
      const omega=tau*1.42*(tone?.hz??261.63)/261.63
      const ringing=state.fork || (tone && time<4.7)
      if(strings[current]) strings[current].vibrate(ringing?time:0,omega)
      left.rotation.z=state.fork?.05*Math.sin(time*omega):0
      right.rotation.z=-left.rotation.z
      wave(ringing?time:0,omega,state.fork)
      moving=ringing
    }
    hud.text=(tone ? (state.fork?t('音叉 ','Fork '):t('弦 ','String ')+(current+1)+'   ')+tone.name+
      '   ·   '+Math.round(tone.hz)+' Hz   ·   '+t('波长 ','Wavelength ')+(343/tone.hz).toFixed(2)+' m'
      :t('点一根弦，看看空气怎么动。','Tap a string to see the air move.'))+'\n'+
      (state.fork?t('小球来回动，声波向外传。','Air wiggles back and forth. Sound travels out.'):
        t('弦越短，振动越快，声音越高！','Shorter strings vibrate faster. Pitch rises!'))
    hud.hint=state.sound?t('音越高，波长越短','Higher pitch, shorter waves'):t('已静音','Muted')
  }
  wave(0,tau,false)
  return {hud,action,update,getGrabbables:()=>targets,dispose:audio.silence,
    fov:29,polarRange:[.24,1.31],view:[7.90,5.69,.49,.085,1.13,0,.04],
    portrait:[7.75,5.86,.57,.045,1.28,0,.03]}
}
