// The two halls share one drawing surface for sections, maps and timelines.
// Keep all drawing and input in CSS pixels, even on a high-density screen.
function element(tag,text='') {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
}

export function fieldGuide(t) {
  const details=document.querySelector('details');
  const oldLabel=details.querySelector('summary span');
  const label=element('span');
  oldLabel.after(label);
  const controls=element('div');
  controls.className='row field-controls';
  const section=element('section');
  section.className='field-note';
  let close,previous;

  function note(title,...paragraphs) {
    section.replaceChildren(element('h3',title),...paragraphs.map(p=>element('p',p)));
    return section;
  }
  return function select(active) {
    close?.();
    close=null;
    if (previous!==active) details.open=false;
    previous=active;
    label.hidden=!active;
    oldLabel.hidden=!!active;
    controls.remove();
    section.remove();
    details.toggleAttribute('data-field',!!active);
    if (!active) return;
    label.textContent=t('家长一起读','For parents');
    section.replaceChildren();
    controls.replaceChildren();
    document.querySelector('#controls').append(controls);
    details.append(section);
    return {t,controls,note, onClose(fn) { close=fn; }};
  };
}

export async function illustrate({stage,guide,s,sound,caption},load) {
  stage?.mount(null);
  const host=document.querySelector('#stage');
  const {t,controls,note}=guide;
  const canvas=element('canvas');
  canvas.id='plate';
  canvas.dataset.renderer='2d';
  canvas.setAttribute('role','img');
  const ctx=canvas.getContext('2d');
  const feedback=element('output');
  feedback.id='result';
  feedback.setAttribute('role','status');
  host.prepend(canvas);
  host.append(feedback);
  host.setAttribute('data-plate','');

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const events=new AbortController();
  const {signal}=events;
  let scene,frame,last=0,pointer;
  function request() {
    if (!document.hidden && !signal.aborted) frame ||= requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    if (!scene || document.hidden) return;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const ratio=Math.min(devicePixelRatio,2);
    const width=Math.round(w*ratio), height=Math.round(h*ratio);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    const dt=last ? Math.min(.08,(now-last)/1000) : 0;
    ctx.setTransform(width/w,0,0,height/h,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    const playing=scene.draw(ctx,w,h,dt,reduced.matches);
    ctx.restore();
    last=playing?now:0;
    if (playing) request();
  }
  function button(text,action,primary=false) {
    const node=element('button',text);
    if (primary) node.className='primary';
    node.addEventListener('click',action);
    controls.append(node);
    return node;
  }
  function slider(label,min,max,step,value,change) {
    const input=element('input');
    Object.assign(input,{type:'range',min,max,step,value});
    input.setAttribute('aria-label',label);
    input.addEventListener('input',()=>change(input.valueAsNumber));
    controls.append(input);
    return input;
  }
  function status(text) {
    if (feedback.textContent!==text) feedback.textContent=text;
  }
  function point(method,e) {
    const rect=canvas.getBoundingClientRect();
    scene?.[method]?.(e.clientX-rect.left,e.clientY-rect.top);
    request();
  }
  function cancel() {
    if (pointer===undefined) return;
    pointer=undefined;
    scene?.cancel?.();
    request();
  }
  canvas.onpointerdown=e=>{
    if (e.button!==0 || !e.isPrimary || pointer!==undefined) return;
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    point('down',e);
  };
  canvas.onpointermove=e=>{ if (pointer===e.pointerId) point('move',e); };
  canvas.onpointerup=e=>{
    if (pointer!==e.pointerId) return;
    pointer=undefined;
    point('up',e);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{ if (e.pointerId===pointer) cancel(); };
  const resize=new ResizeObserver(request);
  resize.observe(canvas);
  for (const type of ['click','input']) controls.addEventListener(type,request,{signal,capture:true});
  reduced.addEventListener('change',request,{signal});
  document.fonts.addEventListener('loadingdone',request,{signal});
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if (document.hidden) cancel();
    else request();
  },{signal});
  guide.onClose(()=>{
    events.abort();
    cancel();
    cancelAnimationFrame(frame);
    resize.disconnect();
    canvas.remove();
    feedback.remove();
    host.removeAttribute('data-plate');
  });

  // The user may already have changed language or station during the import.
  const build=await load;
  if (signal.aborted) return;
  scene=build({s,t,controls,note,button,slider,sound,request,status,
    caption(title,hint,voice=hint) {
      caption(title,hint,voice);
      canvas.setAttribute('aria-label',title+' · '+hint);
    },
  });
  // A touch can arrive as soon as the controls appear. Lay out the targets now.
  cancelAnimationFrame(frame);
  draw(performance.now());
}
