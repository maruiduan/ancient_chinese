// Side views use screen coordinates for both drawing and interaction. Keep
// WebGL and the GLB loader off the critical path for these experiments.
export function openStage(create,host,id,next,state,progress,onChange) {
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{alpha:false})
  const scene=create(state,onChange)
  const events=new AbortController()
  const {signal}=events
  let frame=0,last,held,point
  host.append(canvas)

  function refresh() {
    if (!frame && !document.hidden && !signal.aborted) frame=requestAnimationFrame(draw)
  }
  function draw(now) {
    frame=0
    const {width:w,height:h}=canvas.getBoundingClientRect()
    if (document.hidden || !w || !h) return
    const ratio=Math.min(devicePixelRatio,2)
    const width=Math.round(w*ratio), height=Math.round(h*ratio)
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    const running=scene.tick?.(last===undefined ? 0 : Math.min(.1,(now-last)/1000))
    last=running ? now : undefined
    ctx.save()
    ctx.setTransform(width/w,0,0,height/h,0,0)
    ctx.lineCap=ctx.lineJoin='round'
    ctx.fillStyle='#f0eadd'
    ctx.fillRect(0,0,w,h)
    scene.draw(ctx,w,h)
    ctx.restore()
    if (running) refresh()
  }
  function coords(event) {
    const rect=canvas.getBoundingClientRect()
    return [event.clientX-rect.left,event.clientY-rect.top]
  }
  function down(event) {
    if (held!==undefined || event.button!==0 || !event.isPrimary) return
    held=event.pointerId
    canvas.setPointerCapture(held)
    point=coords(event)
    canvas.style.cursor='grabbing'
    scene.down(...point)
    refresh()
  }
  function move(event) {
    if (held===undefined && event.pointerType==='mouse') {
      canvas.style.cursor=scene.hover?.(...coords(event)) ?? 'grab'
    } else if (held===event.pointerId) {
      point=coords(event)
      scene.move?.(...point)
      refresh()
    }
  }
  function end(event) {
    if (held===undefined || (event && event.pointerId!==held)) return
    const cancelled=event?.type!=='pointerup'
    const id=held
    held=undefined
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    canvas.style.cursor=''
    scene.up?.(...(cancelled ? point : coords(event)),cancelled)
    refresh()
  }
  for (const [type,handler] of Object.entries({pointerdown:down,pointermove:move,
    pointerup:end,pointercancel:end,lostpointercapture:end})) {
    canvas.addEventListener(type,handler,{signal})
  }
  document.addEventListener('visibilitychange',()=>{
    last=undefined
    if (document.hidden) {
      end()
      cancelAnimationFrame(frame)
      frame=0
    } else refresh()
  },{signal})
  document.fonts.addEventListener('loadingdone',refresh,{signal})
  const observer=new ResizeObserver(refresh)
  observer.observe(host)
  // Size the interaction bounds before the controls are enabled, even if
  // the browser is too busy to deliver the first animation frame promptly.
  draw(performance.now())
  return {
    refresh,
    action(key) {
      scene.action(key)
      refresh()
    },
    dispose() {
      events.abort()
      cancelAnimationFrame(frame)
      observer.disconnect()
      scene.dispose?.()
      canvas.remove()
    }
  }
}
