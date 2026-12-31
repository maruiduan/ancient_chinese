'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {
  rgb, filters, screenZ, lampCenter, projectShadow, shadowHull, rad,
  reflect, direction, trace, levels, bellRadius, canPlace,
  sundial, gnomon, pinhole, holes, imageDistance,
  views, viewError, barLength, barWidth, trianglePoint, cutPoint, arrowHalfWidth, arrowPoint,
  roomPoint, eye, robotPositions,
} = require('../www/optics/optics-core.js')

function close(a,b,tol=1e-9) { assert.ok(Math.abs(a-b)<tol, a+' ≠ '+b) }
function vector(a,b) {
  assert.equal(a.length,b.length)
  a.forEach((x,i)=>close(x,b[i]))
}
const subtract = (a,b) => a.map((x,i)=>x-b[i])
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0)
const unit = a => a.map(n=>n/Math.hypot(...a))
const bits = mask => [1,2,4].map(bit=>!!(mask&bit))

test('White overlap, cyan, magenta and yellow shadows and full occlusion',()=>{
  const all = [true,true,true]
  assert.deepEqual(rgb(all),[255,255,255])
  assert.deepEqual(rgb(all,'none',[true,false,false]),[0,255,255])
  assert.deepEqual(rgb(all,'none',[false,true,false]),[255,0,255])
  assert.deepEqual(rgb(all,'none',[false,false,true]),[255,255,0])
  assert.deepEqual(rgb(all,'none',all),[0,0,0])
  assert.deepEqual(rgb([true,true,false]),[255,255,0])
  assert.deepEqual(rgb([false,false,true],'yellow'),[0,0,0])
})
test('Every lamp, blocker and filter combination passes only unblocked channels',()=>{
  const transmission = {none:7,red:1,green:2,blue:4,yellow:3}
  for (const filter of Object.keys(filters)) {
    for (let lamps=0; lamps<8; lamps++) for (let shadows=0; shadows<8; shadows++) {
      const expected = bits(lamps & ~shadows & transmission[filter]).map(on=>+on*255)
      assert.deepEqual(rgb(bits(lamps),filter,bits(shadows)),expected)
    }
  }
})
test('Point light rays pass through each corner, reverse the horizontal shift and grow on the screen',()=>{
  const corner = [.27,1.4,-.25]
  for (const x of [-3,0,3]) {
    const light = lampCenter(x)
    const projected = [...projectShadow(corner,light),screenZ]
    vector(unit(subtract(projected,light)),unit(subtract(corner,light)))
    assert.ok(projected[1]>corner[1])
    const block = {center:[0,1.4,-.25],size:[.54,.74,.52]}
    const hull = shadowHull(block,light)
    assert.ok(hull.length>=4 && hull.length<=6)
    const xs = hull.map(([u])=>u)
    assert.ok(Math.max(...xs)-Math.min(...xs) > block.size[0])
    if (x) assert.ok(xs.every(u=>x*u<0))
  }
})
test('Reflection preserves speed and tangent and flips the normal for arbitrary mirror orientations',()=>{
  vector(reflect([1,0],direction(135)),[0,-1])
  vector(reflect([.6,.8],[0,-2]),[.6,-.8])
  for (let a=0; a<=180; a+=5) for (let i=0; i<360; i+=17) {
    const tangent = direction(a), normal = direction(a+90), incoming = direction(i)
    const outgoing = reflect(incoming,normal)
    close(Math.hypot(...outgoing),1)
    close(dot(incoming,normal),-dot(outgoing,normal))
    close(dot(incoming,tangent),dot(outgoing,tangent))
    vector(reflect(outgoing,normal),incoming)
    vector(outgoing,direction(2*a-i))
  }
})
test('Four puzzles begin unsolved and admit paths through their finite mirrors to the rim of the bell',()=>{
  const solutions = [[45,45],[45,135],[45,45,135],[45,45,0]]
  assert.equal(levels.length,4)
  for (const [i,level] of levels.entries()) {
    assert.equal(trace(level).hit,false)
    for (const [, ,angle] of level.mirrors) assert.equal(angle%5,0,'A preset must match its five-degree slider')
    const plan = structuredClone(level)
    plan.mirrors.forEach((m,j)=>{m[2]=solutions[i][j]})
    const {points,bounces,hit,end} = trace(plan)
    assert.ok(hit)
    assert.equal(end,'bell')
    assert.equal(bounces.length,i===2 ? 3 : 2)
    assert.equal(points.length,bounces.length+2)
    for (const [j,b] of bounces.entries()) {
      assert.equal(b.index,j)
      vector(b.point,plan.mirrors[j].slice(0,2))
      vector(unit(subtract(points[j+1],points[j])),b.incoming)
      vector(unit(subtract(points[j+2],points[j+1])),b.outgoing)
      close(b.angle,45)
      close(Math.acos(dot(b.normal,b.outgoing))/rad,b.angle)
    }
    close(Math.hypot(...subtract(points.at(-1),plan.bell)),bellRadius)
  }
})
test('Closest blocker wins and a miss or a ray parallel to a mirror continues to the correct edge',()=>{
  const plan = {source:[-4,0],bell:[3,0],mirrors:[[0,0,0],[1,1.3,90]],walls:[]}
  assert.equal(trace(plan).end,'bell')
  const walls = [[2,0,.2,1],[-2,0,.3,1]]
  const blocked = trace({...plan,walls})
  assert.equal(blocked.end,'wall')
  vector(blocked.points[1],[-2.15,0])
  const miss = trace({...plan,bell:[3,bellRadius+.001]})
  assert.equal(miss.end,'edge')
  vector(miss.points[1],[4.9,0])
  assert.equal(trace({...plan,bell:[3,bellRadius]}).hit,true)
})
test('Parallel facing mirrors exhaust the bounce budget without repeated zero-length rays',()=>{
  const result = trace({source:[0,0],bell:[0,2],walls:[],mirrors:[[-1,0,90],[1,0,90]]},8)
  assert.equal(result.end,'limit')
  assert.equal(result.bounces.length,8)
  result.points.slice(1).forEach((p,i)=>vector(p,[i%2 ? -1 : 1,0]))
})
test('Free placement keeps dials inside the rim and out of adjacent hardware',()=>{
  const plan = levels[3]
  assert.ok(canPlace(plan,0,[.2,1.34]))
  const overlapsBellBase = [plan.bell[0]-1.75,plan.bell[1]]
  for (const point of [[0,2.8],[-4,1],plan.bell,overlapsBellBase,plan.source,plan.mirrors[1]])
    assert.ok(!canPlace(plan,0,point))
})
test('Equinox dial has symmetric hour lines, a northward noon shadow and infinite horizon limits',()=>{
  close(sundial(12).angle,0)
  close(sundial(12).length,gnomon*Math.tan(35*rad))
  for (const [hour,angle] of [[6,90],[18,-90]]) {
    const result = sundial(hour)
    assert.equal(result.length,Infinity)
    close(result.angle,angle)
    vector(result.tip(2),[Math.sign(angle)*2,0])
  }
  let previous = Infinity
  for (let i=1; i<=72; i++) {
    const morning = sundial(6+i/12), afternoon = sundial(18-i/12)
    close(morning.angle,-afternoon.angle)
    close(morning.length,afternoon.length)
    assert.ok(morning.length<previous)
    previous = morning.length
    const [x,z] = morning.tip(morning.length)
    vector(unit([-x,gnomon,-z]),morning.sun)
  }
})
test('The pinhole reverses both endpoints, increases magnification up close and blurs as the iris opens',()=>{
  for (const d of [2.18,3.3,5.1]) {
    const [small,medium,large] = holes.map(h=>pinhole(d,h))
    close(small.magnification,-imageDistance/d)
    for (const y of [-1.12,1.08]) {
      assert.ok(y*small.magnification*y<0)
      close(y+(small.magnification*y-y)*d/(d+imageDistance),0)
    }
    assert.ok(small.brightness<medium.brightness && medium.brightness<large.brightness)
    assert.ok(small.blur<medium.blur && medium.blur<large.blur)
    close(large.blur/small.blur,holes[2]/holes[0])
    close(large.brightness/small.brightness,(holes[2]/holes[0])**2)
  }
  assert.ok(Math.abs(pinhole(2.18,holes[0]).magnification)>Math.abs(pinhole(5.1,holes[0]).magnification))
  assert.throws(()=>pinhole(0,.1),RangeError)
})
test('Magic views are periodic and distinct from reveal views',()=>{
  for (const [key,{magic,reveal}] of Object.entries(views)) {
    close(viewError(key,...magic),0,1e-7)
    close(viewError(key,magic[0]+4*Math.PI,magic[1]),0,1e-7)
    assert.ok(viewError(key,...reveal)>.7)
  }
})
test('Penrose bars are perpendicular in space, with a real gap that vanishes edge-on',()=>{
  const l = barLength
  const p = [[0,0,0],[l,0,0],[l,l,0],[l,l,l]].map(trianglePoint)
  const axes = p.slice(1).map((point,i)=>subtract(point,p[i]))
  for (const [i,axis] of axes.entries()) {
    close(Math.hypot(...axis),l)
    close(dot(axis,axes[(i+1)%3]),0)
  }
  const [yaw] = views.triangle.reveal
  for (const y of [-barWidth/2,barWidth/2]) for (const z of [-barWidth/2,barWidth/2]) {
    const a = cutPoint(y,z,false), b = cutPoint(y,z,true)
    vector(a.slice(0,2),b.slice(0,2))
    close(a[0],0)
    close(b[2]-a[2],Math.sqrt(3)*l)
    assert.ok(Math.abs(Math.sin(yaw)*(b[2]-a[2]))>l)
  }
})
test('One wavy arrow has opposite silhouettes in direct and reflected views, even after a half-turn',()=>{
  const pitch = views.arrow.magic[1]
  assert.equal(arrowHalfWidth(2.6),0)
  assert.ok(arrowHalfWidth(.94)>2*arrowHalfWidth(-.94))
  for (const x of [-2.6,-.94,-.83,0,.83,.94,2.6]) for (const side of [-1,1]) {
    const [,y,z] = arrowPoint(x,side)
    const project = dz=>y*Math.cos(pitch)-dz*Math.sin(pitch)
    close(project(z),side*arrowHalfWidth(x))
    close(project(-z),-side*arrowHalfWidth(-x))
    vector(arrowPoint(-x,-side),[-x,y,-z])
  }
})
test('Ames windows project squarely from the peephole, with equal robot depths only in the reveal view',()=>{
  for (const x of [-3.45,0,3.45]) for (const y of [-1.9,1.9]) {
    const [a,b,z] = roomPoint(x,y,6.1)
    vector([a/(eye-z),b/(eye-z)],[x/6.1,y/6.1])
  }
  const [far,near] = robotPositions
  assert.ok((eye-far[2])/(eye-near[2])>1.8)
  const [yaw,pitch] = views.room.reveal
  const towards = [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]
  close(dot(towards,subtract(far,near)),0)
})

test('Optics uses the strict local policy, stylesheets, modules, and a collapsed reading panel',()=>{
  const page = fs.readFileSync(path.join(__dirname,'../www/optics/index.html'),'utf8')
  assert.doesNotMatch(page,/<style\b|\s(?:style|on\w+)=|<script(?![^>]*\bsrc=)|unsafe-inline|unsafe-eval/i)
  assert.match(page,/script-src 'self'; style-src 'self'/)
  assert.match(page,/href="\/shared\/three\/three\.module\.js"/)
  assert.match(page,/<details>/)
  assert.equal((page.match(/data-station=/g)||[]).length,4)
})
