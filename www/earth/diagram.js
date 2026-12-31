// Share one paper surface across the experiments that are read in a plane.
// Scene coordinates start below the instruction and stop above the readings.
export function diagram(canvas, stage) {
  const c=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const hint=stage.querySelector('#hint');
  const reset=stage.querySelector('#reset');
  let current, readings, pointer, frame, last, top, width, height;

  function refresh() {
    if (current && !frame && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function resize() {
    if (!current) return;
    const rect=canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width=rect.width;
    top=Math.max(hint.getBoundingClientRect().bottom,reset.getBoundingClientRect().bottom)-rect.top+6;
    height=Math.max(1,readings.getBoundingClientRect().top-rect.top-top-6);
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(rect.height*ratio);
    c.setTransform(canvas.width/width,0,0,canvas.height/rect.height,0,0);
    refresh();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(hint);
  observer.observe(reset);

  function draw(now) {
    frame=0;
    if (!current || document.hidden || !width) return;
    const dt=last ? Math.min(.1,(now-last)/1000) : 0;
    c.clearRect(0,0,canvas.width,canvas.height);
    c.save();
    c.translate(0,top);
    c.beginPath();
    c.rect(0,0,width,height);
    c.clip();
    c.lineCap=c.lineJoin='round';
    current.draw(c,width,height,dt,reduced.matches);
    c.restore();
    canvas.dataset.renderer='2d';
    if (current.moving(reduced.matches)) {
      last=now;
      refresh();
    } else last=0;
  }

  function point(e) {
    const rect=canvas.getBoundingClientRect();
    return [e.clientX-rect.left,e.clientY-rect.top-top];
  }
  canvas.addEventListener('pointerdown',e=>{
    if (!current || !e.isPrimary || e.button!==0) return;
    const [x,y]=point(e);
    if (y<0 || y>height) return;
    const drag=current.grab(x,y);
    if (!drag) return;
    pointer={id:e.pointerId,x,y,drag};
    canvas.setPointerCapture(e.pointerId);
    refresh();
  });
  canvas.addEventListener('pointermove',e=>{
    if (pointer?.id!==e.pointerId) return;
    const [x,y]=point(e);
    if (!pointer.moved && Math.hypot(x-pointer.x,y-pointer.y)<4) return;
    pointer.moved=true;
    pointer.drag.move?.(x,y);
    refresh();
  });
  function release(e) {
    if (pointer?.id!==e.pointerId) return;
    if (!pointer.moved && e.type==='pointerup') pointer.drag.tap?.(...point(e));
    pointer.drag.end?.(e.type!=='pointerup');
    pointer=null;
    refresh();
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,release);
  for (const event of ['input','click']) document.addEventListener(event,refresh,true);
  reduced.addEventListener('change',refresh);
  document.fonts.addEventListener('loadingdone',refresh);
  document.addEventListener('visibilitychange',()=>{
    last=0;
    refresh();
  });
  return {
    refresh,
    show(model) {
      pointer?.drag.end?.(true);
      pointer=null;
      if (readings) observer.unobserve(readings);
      current=model;
      last=0;
      if (model) {
        readings=stage.querySelector('.readings:not([hidden])');
        observer.observe(readings);
        resize();
      }
    },
  };
}
