import * as T from '../../shared/three/three.module.js'

// Capture phase lets OrbitControls own the entire gesture for background hits.
export function bindDrag({canvas,camera,controls,getGrabbables}) {
  const caster = new T.Raycaster(), pointer = new T.Vector2()
  const events = new AbortController()
  let held, start, highlight
  function context(event) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height)
    caster.setFromCamera(pointer,camera)
    return {event,camera,pointer,ray:caster.ray,raycaster:caster,width:rect.width,height:rect.height,
      dx:event.clientX-(start?.clientX ?? event.clientX),dy:event.clientY-(start?.clientY ?? event.clientY)}
  }
  function hit(ctx) {
    const items=getGrabbables()
    for (const intersection of caster.intersectObjects(items.map(i=>i.object))) {
      let o=intersection.object
      while (o && o.visible) {
        const item=items.find(i=>i.object===o)
        if (item) {
          ctx.hit=intersection
          return item
        }
        o=o.parent
      }
    }
  }
  function down(e) {
    if (held || e.button!==0 || !e.isPrimary || !controls.enabled) return
    const ctx=context(e)
    held=hit(ctx)
    if (!held) return
    e.stopImmediatePropagation()
    start=e
    controls.enabled=false
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor='grabbing'
    const mesh=ctx.hit.object, original=mesh.material
    if (original?.emissive) {
      const lit=original.clone()
      lit.emissive.add(new T.Color(0x825424))
      mesh.material=lit
      highlight=()=>{ mesh.material=original; lit.dispose() }
    }
    held.onStart?.(ctx)
  }
  function move(e) {
    if (held) {
      if (e.pointerId===start.pointerId) held.onDrag(context(e))
    } else if (!e.buttons && e.pointerType==='mouse') {
      const item=hit(context(e))
      canvas.style.cursor=item ? item.cursor || 'grab' : ''
    }
  }
  function end(e) {
    if (!held || e.pointerId!==start.pointerId) return
    e.stopImmediatePropagation()
    const item=held, ctx=context(e)
    highlight?.()
    held=start=highlight=null
    controls.enabled=true
    canvas.style.cursor=''
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    item.onEnd?.({...ctx,cancelled:e.type!=='pointerup'})
  }
  for (const [name,fn] of Object.entries({pointerdown:down,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end}))
    canvas.addEventListener(name,fn,{capture:true,signal:events.signal})
  return ()=>{ events.abort(); highlight?.(); canvas.style.cursor=''; controls.enabled=true }
}
