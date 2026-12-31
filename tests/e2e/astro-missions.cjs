// ASTRO_SHOTS=/path/to/shots node tests/e2e/astro-missions.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

const shots = process.env.ASTRO_SHOTS;
const meshes = new Set(['falcon','starship','docking','apollo','webb','rovers']);
const scenarios = {
  // Action, followed by an observable change, in each scene.
  falcon: ['#touchdown', '#mission', '944'],
  starship: ['[data-value="1"]', '#starship-motion', '32'],
  docking: ['#align', '#dock:enabled'],
  apollo: ['[data-value="58"]', '#apollo-time','58'],
  thrust: ['[data-value="true"]', '#tilt-from-up','60'],
  webb: ['#webb-next', '#deployment'],
  relay: ['#direct', '#result'],
  rovers: ['[data-value="zhurong"]', '[data-value="zhurong"][aria-pressed=true]'],
  voyager: ['#next-stop', 'select','1'],
  nightsky: ['#sky-trails', '#sky-trails[aria-pressed=true]'],
  comet: ['[data-value="eros"]', '[data-value="eros"][aria-pressed=true]'],
};

function observe() {
  // Capture before Chrome discards the frame buffer. Sample once per mount.
  for (const name of ['WebGLRenderingContext','WebGL2RenderingContext']) {
    const proto = window[name]?.prototype;
    if (!proto) continue;
    const clear = proto.clear, draw = proto.drawElements;
    proto.drawElements = function(...args) {
      this.canvas.draws++;
      return draw.apply(this,args);
    };
    proto.clear = function(...args) {
      const canvas = this.canvas;
      canvas.draws = 0;
      const key = document.querySelector('#lab').dataset.active;
      if (key !== canvas.rendered) queueMicrotask(()=>{
        const w=canvas.width, h=canvas.height, pixels=new Uint8Array(w*h*4);
        this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,pixels);
        const colors=new Set();
        for (let i=0;i<pixels.length;i+=68)
          colors.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
        canvas.rendered = key;
        canvas.lit = colors.size>15 && canvas.draws>5 && this.getError()===this.NO_ERROR;
      });
      return clear.apply(this,args);
    };
  }
  const proto = CanvasRenderingContext2D.prototype, clear = proto.clearRect, fill = proto.fillText;
  proto.clearRect = function(...args) {
    if (this.canvas.parentNode?.id==='stage') {
      this.canvas.rendered=document.querySelector('#lab').dataset.active;
      this.canvas.labels=[];
    }
    return clear.apply(this,args);
  };
  proto.fillText = function(text,x,y,maxWidth) {
    const m=this.getTransform();
    if (this.canvas.labels && !m.b && !m.c && m.a>0 && m.d>0) {
      const metric=this.measureText(text);
      const width=Math.min(maxWidth||Infinity,metric.width);
      const start=x-(this.textAlign==='center'?width/2:this.textAlign==='right'?width:0);
      const px=this.canvas.clientWidth/this.canvas.width, py=this.canvas.clientHeight/this.canvas.height;
      this.canvas.labels.push({text,left:(start*m.a+m.e)*px,right:((start+width)*m.a+m.e)*px,
        top:((y-metric.actualBoundingBoxAscent)*m.d+m.f)*py,bottom:((y+metric.actualBoundingBoxDescent)*m.d+m.f)*py});
    }
    return fill.apply(this,arguments);
  };
}

function audit(width) {
  const $ = selector=>document.querySelector(selector);
  const errors = inspectText();
  const canvas=$('#stage canvas'), {width:w,height:h}=canvas.getBoundingClientRect();
  if (w<300 || h<310 || canvas.width>2*w+1 || canvas.height>2*h+1) errors.push('canvas dimensions');
  if (document.documentElement.scrollWidth>width) errors.push('page overflow');
  for (const node of document.querySelectorAll('#controls,#reading,#lab,#topics,#labs,.row,button')) {
    if (node.checkVisibility() && node.scrollWidth>node.clientWidth+1) errors.push('overflow '+node.innerText);
  }
  for (const node of document.querySelectorAll('button,input,select,a,summary')) {
    if (!node.checkVisibility()) continue;
    const rect=node.getBoundingClientRect();
    if (rect.width<44 || rect.height<44) errors.push('touch target '+(node.id || node.innerText));
    if (!node.ariaLabel && !node.innerText.trim()) errors.push('unnamed control '+node.id);
  }
  if (!$('#hint').textContent || !$('#result').textContent || !canvas.matches('.interactive')) errors.push('missing feedback');
  if (document.querySelectorAll('#reading dd').length<4 || /undefined|NaN|Infinity/.test(document.body.innerText))
    errors.push('readouts');
  if (document.documentElement.lang==='en' && /\p{Script=Han}/u.test($('main').innerText)) errors.push('untranslated');
  if ($('#stage').dataset.renderer==='webgl') {
    if (!canvas.lit) errors.push('blank WebGL');
  } else {
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    if (new Set(pixels.filter((_,i)=>i%68===0)).size<25) errors.push('blank canvas');
    for (const [i,a] of canvas.labels.entries()) {
      if (a.left< -2 || a.top< -2 || a.right>w+2 || a.bottom>h+2) errors.push('clipped '+a.text);
      for (const b of canvas.labels.slice(i+1)) {
        if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)
          errors.push('canvas overlap '+a.text+' / '+b.text);
      }
    }
  }
  return errors;
}

async function exercise(send,_,base,mobile) {
  const { evaluate,wait,navigate,click } = controls(send);
  const [width,height]=mobile ? [390,844] : [1280,800];
  const issues=[];
  await send('Storage.clearDataForOrigin',{origin:base,storageTypes:'local_storage'});
  const probe = await send('Page.addScriptToEvaluateOnNewDocument',{
    source:'('+observe+')(); window.inspectText='+inspectText+';window.audit='+audit,
  });
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:mobile?3:1});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:2});
  const url=base+'/astrophysics/index.html';
  assert.equal((await fetch(url)).status,200);
  const check = async label=>{
    const errors=await evaluate('audit('+width+')');
    for (const error of errors) issues.push(width+' '+label+' '+error);
    if (errors.length) console.log(label,errors);
  };
  const ready = id=>wait(`document.querySelector('#lab')?.dataset.active==='${id}' &&
    document.querySelector('#stage canvas')?.rendered==='${id}' && document.fonts.status==='loaded'`,500);
  const shot = async id=>{
    if (!shots) return;
    fs.mkdirSync(shots,{recursive:true});
    const {data}=await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width,height,scale:1/(mobile?3:1)}});
    fs.writeFileSync(path.join(shots,id+'-'+width+'.png'),Buffer.from(data,'base64'));
  };
  const frame = ()=>send('Runtime.evaluate',{expression:'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))',awaitPromise:true});
  const input = (selector,value)=>evaluate(`(()=>{const e=document.querySelector('${selector}');e.value=${value};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const gesture = async (x,y,dx=0,dy=0)=>{
    const rect=await evaluate('document.querySelector("#stage canvas").getBoundingClientRect().toJSON()');
    for (let i=0;i<4;i++) {
      const t=Math.min(1,i/2);
      const point={x:rect.x+rect.width*(x+t*dx),y:rect.y+rect.height*(y+t*dy)};
      if (mobile) await send('Input.dispatchTouchEvent',{type:['touchStart','touchMove','touchMove','touchEnd'][i],touchPoints:i===3?[]:[point]});
      else await send('Input.dispatchMouseEvent',{type:['mousePressed','mouseMoved','mouseMoved','mouseReleased'][i],...point,button:'left',buttons:i===3?0:1});
    }
    await frame();
  };
  await navigate(url+'?lang=zh#falcon');
  await ready('falcon');
  assert.equal(await evaluate('document.querySelectorAll("[data-star]").length'),0);
  for (const [id,[action,selector,value]] of Object.entries(scenarios)) {
    if (id==='webb') await click('#topics [data-section=explore]');
    else if (id!=='falcon') await click('[data-lab="'+id+'"]');
    await ready(id);
    assert.equal(await evaluate('document.querySelector("#stage").dataset.renderer'),meshes.has(id)?'webgl':'2d');
    assert.ok(await evaluate('!document.querySelector("details").open && document.querySelector("#note").innerText.includes("家长")'));
    await frame();
    await check(id);
    await shot(id);
    if (id==='falcon') {
      await gesture(.3,.5,.17,0);
      await wait('document.querySelector("#result").innerText.includes("分开")');
      await shot('falcon-separation');
    }
    if (id==='starship') {
      await gesture(.5,.2,0,.21);
      await wait('document.querySelector("#starship-motion").valueAsNumber>50');
    }
    if (id==='apollo') {
      await click('#inside');
      await frame();
      await shot('apollo-eagle');
    }
    const initial=await evaluate('document.querySelector("#result").innerText');
    await click('#controls '+action);
    await frame();
    await wait(`document.querySelector('${selector}')${value?'?.value==="'+value+'"':''}`);
    if (id==='webb') await wait('Number(document.querySelector("#deployment").value)>0');
    if (id==='relay') assert.notEqual(await evaluate('document.querySelector("#result").innerText'),initial);
    if (id==='starship') {
      await shot('starship-hot-stage');
      await click('#controls [data-value="2"]');
      await input('#starship-motion',100);
    }
    if (id==='falcon') {
      await shot('falcon-approach');
      await input('#mission',1000);
    }
    if (id==='thrust') await click('#controls [data-value="90"]');
    if (id==='docking') {
      await click('#dock');
      await wait('document.querySelector("#result").innerText.includes("成功")',3000);
      await shot('dragon-docked');
      await click('#controls [data-value="1"]');
    }
    if (id==='relay') {
      await input('#relay-offset',13000);
      await click('#send');
      await wait('document.querySelector("#result").innerText.includes("到家")',3000);
    }
    if (id==='apollo') {
      await shot('apollo-turn');
      await input('#apollo-time',100);
    }
    if (id==='webb') await input('#deployment',200);
    if (id==='voyager') await click('#aim-earth');
    await frame();
    await check(id+' action');
    await shot(id+'-action');
    if (id==='webb') await input('#deployment',320);
    if (id==='thrust') await click('#test-flight');
    if (id==='rovers') await click('#controls [data-value="turn"]');
    if (id==='voyager') await click('#send-signal');
    if (id==='nightsky') {
      const [x,y]=await evaluate(`(() => {
        const c=document.querySelector("#stage canvas"), label=c.labels.find(l=>l.text==="天狼星");
        return [(label.left+label.right)/2/c.clientWidth,(label.top+label.bottom)/2/c.clientHeight];
      })()`);
      await gesture(x,y);
      await wait('document.querySelector("#result").innerText.includes("天狼星")');
    }
    await wait(`document.querySelector('[data-lab="${id}"][data-star]')`,3000);
    if (['voyager','rovers','webb','thrust','nightsky'].includes(id)) await shot(id+'-discovery');
    await click('details summary');
    await check(id+' parent');
    await click('details summary');
    console.log(width,id,'OK');
  }
  // A real gesture on a freshly selected station, including mobile pointer capture.
  await click('#topics [data-section=flight]');
  await ready('thrust');
  await click('#reset');
  await wait('document.querySelector("#throttle")?.checkVisibility()');
  await gesture(.24,.32,0,.16);
  await wait('document.querySelector("#throttle").valueAsNumber<1');
  // Exercise localized fallbacks with context creation unavailable.
  const fallback=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type.startsWith("webgl")?null:getContext.call(this,type,...args);
    };
  `});
  await navigate(url+'?lang=en#falcon');
  await ready('falcon');
  assert.equal(await evaluate('document.querySelectorAll("[data-star]").length'),Object.keys(scenarios).length);
  for (const id of Object.keys(scenarios)) {
    if (id==='webb') await click('#topics [data-section=explore]');
    else await click('[data-lab="'+id+'"]');
    await ready(id);
    assert.equal(await evaluate('document.querySelector("#stage").dataset.renderer'),'2d');
    await click('details summary');
    await check(id+' en');
  }
  await click('#topics [data-section=basics]');
  await ready('orbits');
  for (const {identifier} of [probe,fallback]) await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  assert.deepEqual(issues,[]);
}
run(exercise,180000,['--disable-gpu-compositing']).catch(error=>{console.error(error);process.exitCode=1;});
