import { T, bench, group, mesh, box, brass, walnut, oak, bronze, enamel, drum, ring, rod,
  ball, lathe, screw, tube, contact, flat, glass, clear, texture, sample, tau, halo } from '../model.js'
import { levels, trace, canPlace, clamp, rad, mirrorRadius, bellRadius } from '../optics-core.js'

const beamY = .83, pitch = 53*rad
const letters = ['A','B','C']

function instrument(root,letter) {
  const base = group(root)
  contact(base,0,.005,0,2.47,2.47)
  drum(base,walnut,[0,.138,0],1,.256,1.06,64)
  ring(base,brass,[0,.235,0],.995,.042,true)
  const map = texture(384,384,(c,w)=>{
    c.fillStyle = '#f2d59c'
    c.fillRect(0,0,w,w)
    c.translate(w/2,w/2)
    c.fillStyle = '#6a401b'
    for (let i=0; i<72; i++) {
      c.fillRect(-1.6,138+(i%9 ? i%3 ? 29 : 17 : 0),3.2,i%9 ? i%3 ? 20 : 32 : 49)
      c.rotate(tau/72)
    }
  })
  mesh(base,new T.CircleGeometry(.958,64),flat(0xffffff,{map}),[0,.272,0]).rotation.x = -Math.PI/2
  // Keep each dial's identifier on its front rim, clear of the moving mirror.
  const label = texture(128,128,c=>{
    c.fillStyle = '#f2d59c'
    c.fillRect(0,0,128,128)
    c.fillStyle = '#70401e'
    c.beginPath()
    c.arc(64,64,58,0,tau)
    c.fill()
    c.fillStyle = '#fff6da'
    c.font = 'bold 88px Georgia,serif'
    c.textAlign = 'center'
    c.fillText(letter,64,94)
  })
  const badge = mesh(base,new T.CircleGeometry(.25,40),
    flat(0xffffff,{map:label,transparent:true,depthTest:false,depthWrite:false}),[-.43,.25,.89])
  badge.rotation.x = -pitch
  badge.renderOrder = 1
  const dial = group(base)
  drum(dial,brass,[0,.32,0],.21,.08)
  const shine = texture(128,128,c=>{
    c.fillStyle = '#abcdd3'
    c.fillRect(0,0,128,128)
    c.fillStyle = '#e5f6f4'
    for (const [x,w] of [[-45,38],[5,9],[57,18]]) {
      c.beginPath()
      c.moveTo(x,128); c.lineTo(x+65,0); c.lineTo(x+65+w,0); c.lineTo(x+w,128); c.fill()
    }
  })
  const silver = flat(0xffffff,{map:shine})
  box(dial,brass,[0,beamY,0],[mirrorRadius*2,1,.17])
  for (const s of [-1,1]) {
    box(dial,silver,[0,beamY,s*.088],[1.5,.84,.02],.005)
    box(dial,bronze,[s*.77,1.35,0],[.095,.07,.2])
  }
  box(dial,enamel,[0,1.35,0],[1.36,.054,.082])
  return {base,dial}
}

function emitter(root,[x,z]) {
  const g = group(root,[x,0,z])
  contact(g,-.45,.002,0,1.58,1.42)
  box(g,walnut,[-.48,.14,0],[1.28,.28,1.04],.08)
  box(g,brass,[-.48,.41,0],[.6,.32,.67])
  for (const [color,offset,r,h] of [[enamel,-.62,.373,.88],[brass,-.97,.41,.15],[brass,-.27,.41,.16],
    [bronze,-.12,.27,.19],[brass,-.05,.28,.087],[flat(0xff481f),0,.19,.033]]) {
    drum(g,color,[offset,beamY,0],r,h).rotation.z = Math.PI/2
  }
  for (const t of [-.54,-.64,-.74]) ring(g,brass,[t,beamY,0],.374,.017).rotation.y = Math.PI/2
}

function bell(root,[x,z],studio,sideMount) {
  const stand = group(root,[x,0,z])
  contact(stand,0,.006,0,2.2,2)
  drum(stand,walnut,[0,.11,0],.72,.21,.77)
  ring(stand,brass,[0,.205,0],.67,.042,true)
  const support = tube(stand,bronze,[[0,.13,-.68],[0,1.9,-.68],[0,2.13,-.5],[0,2.15,-.19],[0,2.04,0],[0,1.92,0]],.071)
  // The third puzzle approaches from behind the bell.
  if (sideMount) support.rotation.y = -Math.PI/2
  const hinge = group(stand,[0,1.89,0])
  ring(hinge,brass,[0,-.075,0],.135,.048)
  lathe(hinge,brass,[0,0,0],[[0,-1.27],[.55,-1.27],[.6,-1.23],[.55,-1.17],[bellRadius,beamY-1.89],
    [.409,-.88],[.39,-.61],[.36,-.43],[.25,-.32],[.105,-.27],[.1,-.19],[0,-.18]])
  ring(hinge,bronze,[0,-1.124,0],.515,.021,true)
  ring(hinge,bronze,[0,-.59,0],.392,.026,true)
  ball(hinge,bronze,[0,-1.34,0],.142)
  const dust = group(stand,[0,1.21,0])
  const bits = sample(17,(_,i)=>ball(dust,flat(i%2 ? 0xffee98 : 0xe1870d),[0,0,0],.08))
  const glow = halo(dust,0xffc639,[0,0,0],2.98,2.98,.57)
  dust.visible = false
  return ([dx,dz])=>{
    const axis = new T.Vector3(-dz,0,dx).normalize()
    studio.animate('bell',1540,t=>{
      hinge.quaternion.setFromAxisAngle(axis,.65*Math.sin(t*24)*Math.exp(-t*3.9)*(1-t))
      const u = Math.min(1,t*1.85)
      dust.visible = u<1
      glow.material.opacity = .54*(1-u)
      bits.forEach((bit,i)=>{
        const a = i*2.4, r = (.4+u)*(i%3*.23+.9)
        bit.position.set(r*Math.cos(a),.18+Math.sin(a)*r+u*(1.4-u*1.65),r*Math.sin(i*1.47))
        bit.scale.setScalar((1-u)*(.055+i%4*.017))
      })
    })
  }
}

function lightPath(root,result,adjusting) {
  clear(root)
  for (let i=1; i<result.points.length; i++) {
    const [x,z] = result.points[i-1], [u,w] = result.points[i]
    const a = [x,beamY,z], b = [u,beamY,w]
    rod(root,flat(0xff351e),a,b,.044)
    rod(root,glass(0xff4a12,.22),a,b,.083)
    ball(root,flat(0xffdf82),b,.088)
  }
  const bounce = result.bounces.find(b=>b.index === adjusting)
  if (!bounce) return
  const {normal:[nx,nz],point:[x,z],angle} = bounce
  const normalPoint = r => [x+nx*r,beamY+.045,z+nz*r]
  for (let n=-5; n<6; n++) rod(root,flat(0x155c62),normalPoint(n*.2),normalPoint(n*.2+.106),.022)
  const start = Math.atan2(nz,nx)
  if (angle>.1) for (const s of [-1,1]) {
    tube(root,flat(0xfff7ca),sample(14,t=>{
      const a = start+s*t*angle*rad
      return [x+.62*Math.cos(a),beamY+.04,z+.62*Math.sin(a)]
    }),.024)
  }
}

function build(ui,state) {
  const {t,element,studio,tools,reading,sync} = ui, {root} = studio
  const {level,moving} = state, plan = state.boards[level]
  const titles = t(['潜望镜绕墙','Z 字折返','三镜迷宫','自由摆镜'],['Periscope','Zigzag','Three mirrors','Free play'])
  ui.title(titles[level],moving ? t('拖动圆盘，摆放镜子','Drag a dial to move it') : t('转动镜子，让光敲响铜铃','Turn a mirror to ring the bell'))
  ui.choose(ui.section(ui.modes,t('选择关卡','Level')),'level',titles.map((name,i)=>[i,i+1]),level,i=>{
    state.level = i
    state.moving = false
    ui.rebuild()
  })
  if (level === 3) ui.choose(ui.modes,'move',[[false,t('转镜子','Turn')],[true,t('移镜子','Move')]],moving,value=>{
    state.moving = value
    ui.rebuild()
  })
  bench(root,10.5,6.8)
  emitter(root,plan.source)
  const swing = bell(root,plan.bell,studio,level===2)
  for (const [x,z,w,d] of plan.walls) {
    box(root,walnut,[x,.6,z],[w,1.2,d],.065)
    box(root,oak,[x,1.225,z],[w+.05,.09,d+.05])
    for (const sign of [-1,1]) screw(root,[x+sign*(w/2-.18),1.28,z+sign*(d/2-.18)])
  }
  const rays = group(root)
  let adjusting, hit = trace(plan).hit
  const dialControls = plan.mirrors.map((mirror,i)=>{
    const {base,dial} = instrument(root,letters[i])
    const set = value => {
      mirror[2] = clamp(Math.round(value/5)*5,0,180)
      adjusting = i
      sync()
    }
    const row = element(tools,'div','dial')
    const label = element(row,'label')
    label.htmlFor = 'mirror-'+i
    element(label,'b','',letters[i])
    const output = element(label,'output')
    const minus = element(row,'button','','−')
    const name = t('镜子 ','Mirror ')+letters[i]
    const slider = ui.range(row,label.htmlFor,name,0,180,5,mirror[2],set)
    const plus = element(row,'button','','+')
    for (const [button,sign] of [[minus,-1],[plus,1]]) {
      ui.label(button,name+(sign === -1 ? ' −5°' : ' +5°'))
      button.onclick = ()=>set((mirror[2]+sign*5+180)%180)
    }
    let angle, origin
    base.userData.drag = {
      start(p) {
        const {x,z} = p.onTable(0)
        origin = [mirror[0]-x,mirror[1]-z]
        angle = mirror[2]
        adjusting = i
        sync()
      },
      move(p) {
        if (!moving) {
          const next = angle+(p.dx-p.dy)*studio.unit*39
          set((next%180+180)%180)
          return
        }
        const spot = p.onTable(0)
        const next = [spot.x+origin[0],spot.z+origin[1]]
        if (canPlace(plan,i,next)) {
          mirror.splice(0,2,...next)
          sync()
        }
      },
      tap() { if (!moving) set((angle+5)%180) },
    }
    return ()=>{
      base.position.set(mirror[0],0,mirror[1])
      dial.rotation.y = mirror[2]*rad
      output.textContent = mirror[2]+'°'
      slider.value = mirror[2]
      slider.setAttribute('aria-valuetext',output.textContent)
    }
  })
  let assist
  if (level<3) {
    assist = ui.action('assist',t('帮我转一面','Help turn one'),'M4 13a10 10 0 1 1 3 8M4 4v9h9',()=>{
      const target = [[45,45],[45,135],[45,45,135]][level]
      const i = plan.mirrors.findIndex((m,i)=>m[2]!==target[i])
      if (i < 0) return
      plan.mirrors[i][2] = target[i]
      adjusting = i
      sync()
    })
  }
  return {
    view:()=>({width:11.42,height:7.38,center:[0,.48,0],pitch}),
    sync() {
      dialControls.forEach(update=>update())
      const result = trace(plan)
      lightPath(rays,result,adjusting)
      if (result.hit && !hit) {
        swing(result.bounces.at(-1)?.outgoing ?? [1,0])
        ui.ring()
      }
      hit = result.hit
      reading.dataset.hit = hit
      const bounce = result.bounces.find(b=>b.index===adjusting)
      const angle = bounce && Math.round(bounce.angle)+'°'
      reading.textContent = hit ? t('叮！铜铃响啦！','Ding! You got it!') :
        angle ? t('入射 ','In ')+angle+t(' ＝ 反射 ',' = Out ')+angle :
        t('反射次数  ','Bounces  ')+result.bounces.length
      if (assist) assist.disabled = hit
    },
  }
}
export const mirrors = {
  build,
  initial(previous) {
    const level = previous?.level ?? 0
    const boards = previous?.boards ?? structuredClone(levels)
    if (previous) boards[level] = structuredClone(levels[level])
    return {level,moving:false,boards}
  },
}
