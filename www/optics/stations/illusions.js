import { T, group, box, brass, maple, bronze, oak, walnut, enamel, ring, drum, ball,
  contact, screw, rod, plane, bench, flat, texture, quad, v, tau } from '../model.js'
import { barLength, barWidth, trianglePoint, cutPoint, views, viewError, arrowPoint,
  roomPoint, robotPositions, eye, mix, clamp } from '../optics-core.js'
import { canvasRenderer } from '../canvas.js'

// Join cross sections with actual faces, including the oblique end grain.
// The two ends project onto the same line only from the magic direction.
function prism(parent,a,b,surfaces,ends) {
  for (let i=0; i<4; i++) {
    const j = (i+1)%4
    quad(parent,surfaces[i],a[i],a[j],b[j],b[i])
  }
  quad(parent,ends[0],a[3],a[2],a[1],a[0])
  quad(parent,ends[1],...b)
}

function triangle(root) {
  const l = barLength, r = barWidth/2
  const corners = [[-r,-r],[r,-r],[r,r],[-r,r]]
  const g = group(root,[0,3.55,0])
  g.rotation.x = -views.triangle.magic[1]
  const finishes = [walnut,maple,oak]
  const cut = new T.MeshStandardMaterial({color:0xba3923,roughness:.45})
  function bar(axis,lo,hi) {
    const section = p=>corners.map(([y,z])=>{
      if (p===null) return cutPoint(y,z,hi===null)
      if (axis===0) return trianglePoint([p,y,z])
      if (axis===1) return trianglePoint([z+l,p,y])
      if (axis===2) return trianglePoint([y+l,z+l,p])
      return trianglePoint([p,y+l,z+l])
    })
    const m = finishes[(axis+2)%3], n = finishes[(axis+1)%3]
    prism(g,section(lo),section(hi),[m,n,m,n],
      [lo===null ? cut : finishes[axis%3],hi===null ? cut : finishes[axis%3]])
  }
  bar(0,null,l+r)
  bar(1,r,l+r)
  bar(2,r,l+r)
  bar(3,l+r,null)
  const radius = 4.66
  contact(root,0,-.59,.15,12.2,12.2,.42)
  drum(root,walnut,[0,-.32,0],radius,.43,radius-.16,96)
  drum(root,oak,[0,-.07,0],radius-.09,.14,radius,96)
  ring(root,brass,[0,-.08,0],radius-.017,.048,true)
  ring(root,brass,[0,0,0],radius-.33,.028,true)
  for (const x of [l,3*l]) {
    const joint = trianglePoint([l,(x-l)/2,(x-l)/2])
    const p = g.localToWorld(v(...joint))
    drum(root,brass,[p.x,p.y/2,p.z],.094,p.y)
    drum(root,bronze,[p.x,.08,p.z],.31,.16,.39)
    drum(root,brass,[p.x,.21,p.z],.19,.15,.27)
  }
}

// The top is a ruled wooden surface, with thickness added below it. Its
// mirror image is computed from those very same faces, including during a turn.
function arrow(root) {
  const board = group(root,[0,0,2.03])
  bench(board,7.66,5.29)
  const object = group(root)
  const spinner = group(object,[0,1.5,2.36])
  const cherry = woodEdge(oak)
  cherry.color.set(0xc44b28)
  const bottom = woodEdge(walnut)
  function woodEdge(mat) {
    const edge = mat.clone()
    edge.side = T.DoubleSide
    return edge
  }
  const edge = woodEdge(oak)
  const xs = [-2.6,-.94,-.83,.83,.94,2.6]
  const slice = x=>{
    const back = arrowPoint(x,-1), front = arrowPoint(x,1)
    const lower = ([x,y,z])=>[x,y-.19,z]
    return [front,back,lower(back),lower(front)]
  }
  for (let i=1; i<xs.length; i++) {
    const a = slice(xs[i-1]), b = slice(xs[i])
    // Two triangles per strip would introduce a false diagonal at a twist.
    const strips = 10
    for (let j=0; j<strips; j++) {
      const line = k=>a.map((p,n)=>p.map((u,d)=>mix(u,b[n][d],k/strips)))
      const u = line(j), w = line(j+1)
      for (const [k,mat] of [cherry,edge,bottom,edge].entries()) {
        const next = (k+1)%4
        const part = quad(spinner,mat,u[k],w[k],w[next],u[next])
        const uv = part.geometry.attributes.uv
        for (let n=0; n<4; n++) uv.setX(n,.5+part.geometry.attributes.position.getX(n)/5.2)
      }
    }
    if (i===1) quad(spinner,edge,...a)
    if (i===xs.length-1) quad(spinner,edge,...b)
  }
  drum(object,walnut,[0,.11,2.36],1.02,.22,1.15,64)
  ring(object,brass,[0,.23,2.36],.96,.048,true)
  drum(object,brass,[0,.76,2.36],.119,1.13,.18)
  drum(object,bronze,[0,.31,2.36],.4,.19,.55)
  drum(object,brass,[0,1.23,2.36],.38,.17,.26)
  contact(root,0,.007,2.36,3.6,3.6)
  const w = 6.72, h = 4.6, y = 2.51
  box(root,walnut,[0,y,-.165],[w+.48,h+.43,.25],.083)
  box(root,brass,[0,y,-.053],[w+.23,h+.23,.084])
  for (const s of [-1,1]) {
    box(root,walnut,[s*3.46,.23,.04],[.6,.46,.95],.07)
    for (const j of [-1,1]) screw(root,[s*3.49,y+j*2.43,-.011],.066,true)
  }
  plane(root,flat(0xd6e5df),[0,y,0],w,h)
  const map = texture(1,1)
  const mirror = plane(root,flat(0xeffbff,{map,transparent:true,opacity:.93}),[0,y,.005],w,h)
  const painter = canvasRenderer(map.image)
  painter.size(392,268)
  const virtual = new T.Group()
  virtual.scale.z = -1
  const copy = object.clone()
  const mirroredSpinner = copy.children[object.children.indexOf(spinner)]
  virtual.add(copy)
  const camera = new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.001,15)
  camera.position.y = y
  camera.updateMatrixWorld()
  function prepare(view) {
    const direction = view.getWorldDirection(v())
    mirror.visible = direction.z < -.03
    if (!mirror.visible) return
    // Reflect in z=0, then intersect the parallel viewing rays with the
    // mirror plane. Rendering there clips the reflection to the brass frame.
    const m = camera.projectionMatrix.elements
    m[8] = -m[0]*direction.x/direction.z
    m[9] = -m[5]*direction.y/direction.z
    mirroredSpinner.rotation.y = spinner.rotation.y
    virtual.updateMatrixWorld()
    painter.render(virtual,camera)
    map.needsUpdate = true
  }
  return {spinner,prepare}
}

function robot(parent,position) {
  const bot = group(parent,position)
  for (const s of [-1,1]) {
    box(bot,walnut,[s*.2,.11,0],[.32,.22,.59])
    box(bot,oak,[s*.2,.37,0],[.25,.32,.29])
    ball(bot,brass,[s*.42,.91,0],.117)
    box(bot,maple,[s*.47,.691,0],[.19,.42,.26])
  }
  box(bot,enamel,[0,.8,0],[.72,.65,.46],.065)
  screw(bot,[0,.84,.238],.096,true)
  box(bot,maple,[0,1.47,0],[.96,.74,.69],.08)
  box(bot,walnut,[0,1.49,.34],[.75,.38,.065])
  for (const s of [-1,1]) {
    ball(bot,brass,[s*.52,1.46,0],.092,.159,.14)
    ball(bot,flat(0xfff7cc),[s*.184,1.51,.38],.085,.092,.03)
  }
  rod(bot,bronze,[0,1.83,0],[0,2,0],.033)
  ball(bot,0xc74429,[0,2.065,0],.1)
}

function room(root) {
  const house = group(root,[0,3.8,0])
  const wall = 6.1, front = 4, x = 3.45, y = 1.9
  const panel = (material,a,b,c,d)=>quad(house,material,...[a,b,c,d].map(p=>roomPoint(...p)))
  const back = (mat,l,b,r,t,depth=wall)=>panel(mat,[l,b,depth],[r,b,depth],[r,t,depth],[l,t,depth])
  const tiles = [maple,enamel]
  for (let i=0; i<12; i++) for (let j=0; j<4; j++) {
    const a = -x+i*x/6, b = a+x/6, d = front+j*(wall-front)/4, e = d+(wall-front)/4
    panel(tiles[(i+j)%2],[a,-y,d],[b,-y,d],[b,-y,e],[a,-y,e])
  }
  panel(walnut,[-x,-y-.18,front],[x,-y-.18,front],[x,-y,front],[-x,-y,front])
  back(oak,-x,-y,x,y)
  // Close the rear and underside. The side walls are cut away from outside
  // so a child can still see both figures while orbiting past a corner.
  back(walnut,x,-y-.18,-x,y,wall+.03)
  panel(walnut,[x,-y-.18,front],[-x,-y-.18,front],[-x,-y-.18,wall],[x,-y-.18,wall])
  back(0xf5e1bd,-x,-.81,x,y-.21,wall-.01)
  for (let i=-5; i<=5; i++) back(walnut,i*.59-.025,-y,i*.59+.025,-.83,wall-.025)
  for (const h of [-1.89,-.88,1.68]) back(walnut,-x,h,x,h+.115,wall-.042)
  for (const sign of [-1,1]) {
    const cx = sign*1.67
    back(walnut,cx-.75,-.42,cx+.75,1.36,wall-.065)
    for (let i=-1; i<=0; i++) for (let j=0;j<2;j++) {
      back(flat(j ? 0xa5ccd2 : 0xd0e6e1),cx+.64*i+.03,-.28+j*.74,cx+.64*i+.61,.398+j*.74,wall-.083)
    }
    back(oak,cx-.87,-.48,cx+.87,-.36,wall-.114)
    const near = sign>0 ? front : wall, far = sign>0 ? wall : front
    const side = (mat,b,t,offset)=>{
      const a = sign*(x-offset)
      panel(mat,[a,b,far],[a,b,near],[a,t,near],[a,t,far])
    }
    side(oak,-y,y,0)
    side(0xd4b792,-.8,1.69,.016)
    for (const h of [-y,-.89,1.68]) side(walnut,h,h+.125,.028)
    for (const h of [-y,y]) {
      rod(house,walnut,roomPoint(sign*x,h,front),roomPoint(sign*x,h,wall),.08)
    }
    for (const d of [front,wall]) {
      rod(house,walnut,roomPoint(sign*x,-y,d),roomPoint(sign*x,y,d),.083)
    }
  }
  for (const pos of robotPositions) robot(house,pos)
  rod(house,walnut,roomPoint(-x,y,wall),roomPoint(x,y,wall),.106)
  contact(root,-1.63,-.58,0,14,8,.27)
}

// Account for perspective foreshortening throughout the trip out of the
// peephole. All faces lie inside the projections of the eight room corners.
const roomCorners = [-3.45,3.45].flatMap(x=>[-2.08,1.9].flatMap(y=>[4,6.1].map(d=>v(...roomPoint(x,y,d)))))
function roomView(yaw,pitch) {
  const f = clamp(viewError('room',yaw,pitch)/.87,0,1)
  const distance = mix(eye,23,f)
  const center = v(-2.16*f,-.54*f,0)
  const forward = v().setFromSphericalCoords(1,Math.PI/2-pitch,yaw)
  const right = v(Math.cos(yaw),0,-Math.sin(yaw)), up = forward.clone().cross(right)
  let width = 0, height = 0
  for (const point of roomCorners) {
    const p = point.clone().sub(center)
    const scale = distance/(distance-p.dot(forward))
    width = Math.max(width,Math.abs(p.dot(right))*scale)
    height = Math.max(height,Math.abs(p.dot(up))*scale)
  }
  return {perspective:true,yaw,pitch,center:center.add(v(0,3.8,0)).toArray(),distance,
    width:width*2.19,height:height*2.15}
}

const models = {triangle,arrow,room}
const icons = [
  'M2 23 12 4h5l10 19-3 3H5Zm7-1h10l-5-10Z M2 23h7M12 4l3 5',
  'M2 18V9h12V4l12 10-12 10v-6Z',
  'M3 5h22v18H3ZM3 5l6 5h10l6-5M9 10v8l-6 5m6-5h10l6 5m-6-5v-8',
]
function build(ui,state) {
  const {t,studio,reading} = ui, {root} = studio
  const {model} = state
  const names = t(['不可能三角','翻转箭头','大小房间'],['Penrose triangle','Mirror arrow','The Ames room'])
  const tabs = t(['三角','箭头','房间'],['Triangle','Arrow','Room'])
  ui.title(names[Object.keys(models).indexOf(model)],t('拖动玩具，换个角度看','Drag the toy to look around'),model)
  ui.choose(ui.modes,'model',Object.keys(models).map((id,i)=>[id,tabs[i],icons[i]]),model,id=>{
    state.model = id
    state.pose = [...views[id].magic]
    state.spin = 0
    ui.rebuild()
  })
  const {spinner,prepare} = models[model](root) || {}
  function read() {
    const aligned = viewError(model,...state.pose)<.001
    if (reading.dataset.aligned === String(aligned) && reading.textContent) return
    reading.dataset.aligned = aligned
    reading.textContent = aligned ? t('神奇视角','Magic view') : t('自由视角','Free view')
  }
  function travel(name) {
    const [yaw,pitch] = state.pose, [target,end] = views[model][name]
    const turn = Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))
    align.disabled = name === 'magic'
    reveal.disabled = name === 'reveal'
    studio.animate('orbit',940,(t,f)=>{
      if (t===1) align.disabled = reveal.disabled = false
      state.pose = t===1 ? [target,end] : [yaw+turn*f,mix(pitch,end,f)]
      read()
    })
  }
  const align = ui.action('align',t('对齐神奇视角','Align Magic View'),'M3 11V4h7m8 0h7v7m0 6v7h-7m-8 0H3v-7M8 14a6 6 0 1 0 12 0 6 6 0 1 0-12 0',()=>travel('magic'))
  const reveal = ui.action('reveal',t('转开看真相','Spin to Reveal Truth'),'M6 8c-9 3-5 12 8 12S31 9 17 8m0-4-5 4 5 4',()=>travel('reveal'),true)
  if (spinner) {
    spinner.rotation.y = state.spin
    const turn = ui.action('turn',t('箭头转半圈','Turn arrow 180°'),'M4 18a10 10 0 1 1 20 0m-4-3 4 5 3-5',()=>{
      const from = state.spin, to = from+Math.PI
      state.spin = to%tau
      turn.disabled = true
      studio.animate('turn',930,(t,f)=>{
        spinner.rotation.y = mix(from,to,f)
        if (t===1) turn.disabled = false
      })
    })
  }
  let start
  return {
    orbit:{
      start() {
        studio.jobs.delete('orbit')
        align.disabled = reveal.disabled = false
        start = state.pose
      },
      move({dx,dy}) {
        const scale = Math.PI/Math.min(studio.width,studio.height)
        state.pose = [start[0]-dx*scale,clamp(start[1]+dy*scale,-.18,1.48)]
        studio.sync()
      },
    },
    prepare, sync:read,
    view() {
      const [yaw,pitch] = state.pose
      if (model === 'room') return roomView(yaw,pitch)
      const tilt = Math.abs(Math.sin(pitch))
      if (model === 'arrow') {
        return {yaw,pitch,center:[0,2.1,1.9],width:10.1,height:7.28+tilt*(1.75+Math.abs(Math.sin(yaw))*3.55)}
      }
      return {yaw,pitch,center:[0,2.76-tilt,0],width:10.45+2.35*Math.abs(Math.sin(yaw)),height:7.83+tilt*5.3}
    },
  }
}
export const illusions = {
  build,
  initial(previous) {
    const model = previous?.model ?? 'triangle'
    return {model,pose:[...views[model].magic],spin:0}
  },
}
