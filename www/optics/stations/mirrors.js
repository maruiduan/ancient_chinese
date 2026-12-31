import { levels, trace, canPlace, clamp, rad, mirrorRadius, bellRadius } from '../optics-core.js'

const letters = ['A','B','C']
const tau = Math.PI*2
const bronze = '#77532d', brass = '#d9ad65', ink = '#294e4b', paper = '#fffdf5'

// Draw in the same centimetres used by trace(). The two axes have the same
// scale, so equal angles at a reflection really look equal on screen.
function fill(c,color,outline,width=.035) {
  c.fillStyle = color
  c.fill()
  if (outline) {
    c.lineWidth = width
    c.strokeStyle = outline
    c.stroke()
  }
}
function circle(c,x,y,r,color,outline,width) {
  c.beginPath()
  c.arc(x,y,r,0,tau)
  fill(c,color,outline,width)
}
function slab(c,x,y,w,h,color,outline,r=.05) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  fill(c,color,outline)
}
function line(c,a,b,color,width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.stroke()
}
function board(c,{source:[x,y],walls}) {
  slab(c,-5.18,-3.38,10.36,6.83,'#937059',bronze,.14)
  slab(c,-5.18,-3.45,10.36,6.83,'#cbac84',bronze,.14)
  slab(c,-4.94,-3.13,9.88,6.26,paper,bronze,.06)
  for (let i=-9; i<=9; i++) line(c,[i/2,-3.1],[i/2,3.1],'#e2ddce',.014)
  for (let i=-6; i<=6; i++) line(c,[-4.9,i/2],[4.9,i/2],'#e2ddce',.014)
  for (const [u,v,w,h] of walls) {
    slab(c,u-w/2,v-h/2,w,h,'#98725a','#674b3b')
    for (const s of [-1,1]) {
      const a = u+s*(w/2-.22), b = v+s*(h/2-.22)
      circle(c,a,b,.084,brass,bronze)
      line(c,[a-.04,b+.04],[a+.04,b-.04],bronze,.028)
    }
  }
  slab(c,x-1.06,y-.38,.86,.76,ink,'#172e2b',.11)
  slab(c,x-.35,y-.25,.34,.5,brass,bronze)
  for (const offset of [.43,.57,.86]) line(c,[x-offset,y-.36],[x-offset,y+.36],brass,.054)
  line(c,[x-.03,y-.13],[x-.03,y+.13],'#8a3124',.09)
}

function instrument(c,[x,y,angle],active) {
  c.save()
  c.translate(x,y)
  circle(c,0,0,1.04,active ? '#eff4ed' : '#f7f0de',active ? ink : bronze,active ? .055 : .035)
  c.save()
  for (let i=0; i<36; i++) {
    line(c,[.99,0],[i%9 ? i%3 ? .94 : .89 : .82,0],active ? ink : bronze,i%9 ? .02 : .04)
    c.rotate(tau/36)
  }
  c.restore()
  c.save()
  c.rotate(-angle*rad)
  slab(c,-mirrorRadius,-.095,mirrorRadius*2,.19,'#8ec4c7',ink,.025)
  line(c,[-.72,-.028],[.72,-.028],paper,.048)
  for (const s of [-1,1]) circle(c,s*mirrorRadius,0,.091,brass,bronze)
  c.restore()
  c.restore()
}

// Prefer the lower-left rim. Move a badge clear of the ray if it crosses
// there, without covering a neighbouring dial or changing the light path.
function labels(c,plan,{points}) {
  const placed = []
  plan.mirrors.forEach(([x,y],i)=>{
    const candidates = [[-1,1],[1,1],[-1,-1],[1,-1],[0,1.4],[0,-1.4],[-1.4,0],[1.4,0]]
      .map(([dx,dy])=>[x+.88*dx,y+.88*dy])
    const free = candidates.filter(([a,b])=>
      Math.abs(a)<4.61 && Math.abs(b)<2.81 &&
      Math.hypot(a-plan.bell[0],b-plan.bell[1])>1 &&
      (a>plan.source[0]+.3 || Math.abs(b-plan.source[1])>.68) &&
      !plan.walls.some(([u,v,w,h])=>Math.abs(u-a)<w/2+.3 && Math.abs(v-b)<h/2+.3) &&
      !plan.mirrors.some(([u,v],j)=>i!==j && Math.hypot(u-a,v-b)<1.34) &&
      !placed.some(([u,v])=>Math.hypot(u-a,v-b)<.61))
    const [a,b] = free.find(([p,q])=>!points.some(([u,v],j)=>{
      if (!j) return false
      const [s,t] = points[j-1], dx = u-s, dy = v-t
      const f = clamp(((p-s)*dx+(q-t)*dy)/(dx*dx+dy*dy),0,1)
      return Math.hypot(p-s-f*dx,q-t-f*dy)<.44
    })) ?? free[0] ?? candidates[0]
    placed.push([a,b])
    c.save()
    c.translate(a,b)
    circle(c,0,0,.284,bronze,paper)
    // Use a whole-pixel font size for browsers that round text metrics.
    c.scale(.01,.01)
    c.font = 'bold 39px Georgia,serif'
    c.textAlign = 'center'
    c.fillStyle = paper
    c.fillText(letters[i],0,13)
    c.restore()
  })
}

function bell(c,[x,y],swing) {
  c.save()
  c.translate(x,y)
  circle(c,0,0,bellRadius+.215,'#f5e9ca',bronze)
  c.translate(0,-.49)
  c.rotate(swing)
  circle(c,0,0,.12,brass,bronze)
  circle(c,0,.92,.13,bronze)
  c.beginPath()
  c.moveTo(-.52,.83)
  c.bezierCurveTo(-.22,.59,-.5,.05,0,.05)
  c.bezierCurveTo(.5,.05,.22,.59,.52,.83)
  c.closePath()
  fill(c,brass,bronze,.046)
  line(c,[-.4,.7],[.4,.7],bronze,.035)
  line(c,[-.18,.29],[-.21,.55],'#fff1b9',.073)
  c.restore()
  if (!swing) return
  for (const s of [-1,1]) {
    for (const a of [-.73,-.39,.39,.73]) {
      const pt = r=>[x+s*r*Math.cos(a),y+r*Math.sin(a)]
      line(c,pt(.83),pt(1.12),'#93621b',.065)
    }
  }
}
function lightPath(c,result,adjusting) {
  const {points,bounces} = result
  const red = '#c53524'
  const bounce = bounces.find(b=>b.index===adjusting)
  if (bounce) {
    const {normal:[nx,ny],point:[x,y],angle} = bounce
    c.setLineDash([.12,.09])
    line(c,[x-nx,y-ny],[x+nx,y+ny],ink,.035)
    c.setLineDash([])
    const start = Math.atan2(ny,nx)
    for (const s of [-1,1]) {
      c.beginPath()
      c.arc(x,y,.54,start,start+s*angle*rad,s<0)
      c.strokeStyle = '#217369'
      c.lineWidth = .048
      c.stroke()
    }
  }
  for (let i=1; i<points.length; i++) {
    const [x,y] = points[i-1], [u,v] = points[i]
    line(c,[x,y],[u,v],red,.072)
    if (Math.hypot(u-x,v-y)<1.45) continue
    c.save()
    c.translate((u+x)/2,(v+y)/2)
    c.rotate(Math.atan2(v-y,u-x))
    c.beginPath()
    c.moveTo(.22,0)
    c.lineTo(-.12,.145)
    c.lineTo(-.12,-.145)
    fill(c,red)
    c.restore()
  }
  for (const {point:[x,y]} of bounces) circle(c,x,y,.085,paper,red,.048)
}

function build(ui,state) {
  const {t,element,studio,tools,reading,sync} = ui
  const {level,moving} = state, plan = state.boards[level]
  const titles = t(['潜望镜绕墙','Z 字折返','三镜迷宫','自由摆镜'],['Periscope','Zigzag','Three mirrors','Free play'])
  ui.title(titles[level],moving ? t('拖动圆盘，摆放镜子','Drag a dial to move it') : t('转动镜子，让光照到铜铃','Turn a mirror to ring the bell'))
  ui.choose(ui.section(ui.modes,t('关卡','Level')),'level',titles.map((name,i)=>[i,i+1]),level,i=>{
    state.level = i
    state.moving = false
    ui.rebuild()
  })
  if (level === 3) ui.choose(ui.modes,'move',[[false,t('转镜子','Turn')],[true,t('移镜子','Move')]],moving,value=>{
    state.moving = value
    ui.rebuild()
  })
  let adjusting, result, swing = 0
  const dialControls = plan.mirrors.map((mirror,i)=>{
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
    let angle, offset, start
    const bearing = ([x,y])=>Math.atan2(mirror[1]-y,x-mirror[0])/rad
    const drag = {
      start({point}) {
        offset = [mirror[0]-point[0],mirror[1]-point[1]]
        angle = mirror[2]
        start = Math.hypot(...offset)>.4 ? bearing(point) : null
        adjusting = i
        sync()
      },
      move({point,dx,dy}) {
        if (!moving) {
          // Follow the rim around its pivot. Near the centre, where the
          // bearing is unstable, a short swipe acts like the slider.
          const delta = start === null ? (dx-dy)*studio.unit*39 : bearing(point)-start
          set(((angle+delta)%180+180)%180)
          return
        }
        const next = [point[0]+offset[0],point[1]+offset[1]]
        if (canPlace(plan,i,next)) {
          mirror.splice(0,2,...next)
          sync()
        }
      },
      tap() { if (!moving) set((angle+5)%180) },
    }
    return {drag,update() {
      output.textContent = mirror[2]+'°'
      slider.value = mirror[2]
      slider.setAttribute('aria-valuetext',output.textContent)
    }}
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
    view:()=>({width:10.8,height:7.3}),
    pick([x,y]) {
      const i = plan.mirrors.findIndex(([u,v])=>Math.hypot(x-u,y-v)<=1.06)
      return dialControls[i]?.drag
    },
    draw(c) {
      c.lineCap = 'round'
      board(c,plan)
      plan.mirrors.forEach((m,i)=>instrument(c,m,i===adjusting))
      lightPath(c,result,adjusting)
      bell(c,plan.bell,swing)
      labels(c,plan,result)
    },
    sync() {
      dialControls.forEach(control=>control.update())
      const hit = result?.hit
      result = trace(plan)
      if (result.hit && hit===false) {
        studio.animate('bell',1160,t=>{
          swing = .69*Math.sin(t*22)*Math.exp(-t*3.3)*(1-t)
        })
        ui.ring()
      }
      reading.dataset.hit = result.hit
      const bounce = result.bounces.find(b=>b.index===adjusting)
      const angle = bounce && Math.round(bounce.angle)+'°'
      reading.textContent = result.hit ? t('叮！铜铃响啦！','Ding! You got it!') :
        angle ? t('入射 ','In ')+angle+t(' ＝ 反射 ',' = Out ')+angle :
        t('反射次数  ','Bounces  ')+result.bounces.length
      if (assist) assist.disabled = result.hit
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
