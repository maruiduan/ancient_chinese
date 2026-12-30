// node tests/e2e/astrophysics.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// The shared browser harness fails on exceptions, log/console errors and HTTP
// failures. Also record actual canvas label bounds, which DOM ranges cannot see.
function observe() {
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective,e.blockedURI));
  // Inspect GL before compositing discards its default framebuffer. Require
  // real draw calls and lit pixels as well as the DOM gauges in every scene.
  for (const name of ['WebGLRenderingContext','WebGL2RenderingContext']) {
    const proto = window[name]?.prototype;
    if (!proto) continue;
    const clear = proto.clear, draw = proto.drawElements, arrays = proto.drawArrays;
    proto.drawElements = function(...args) {
      this.canvas.meshDraws++;
      return draw.apply(this,args);
    };
    // The glowing trail draws one point per sample. Count even frames
    // without a draw so a vanished trail cannot pass unnoticed.
    proto.drawArrays = function(mode,first,count) {
      const trail = this.canvas.trail;
      if (trail && mode===this.POINTS) trail[trail.length-1] = count;
      return arrays.apply(this,arguments);
    };
    proto.clear = function(...args) {
      const c = this.canvas;
      c.trail?.push(0);
      c.meshDraws = 0;
      const key = document.querySelector('#lab')?.dataset.mode + document.documentElement.lang;
      if (c.rendered !== key || c.sampleWidth !== c.width || c.sampleHeight !== c.height) {
        queueMicrotask(() => {
          const data = new Uint8Array(c.width*c.height*4);
          this.readPixels(0,0,c.width,c.height,this.RGBA,this.UNSIGNED_BYTE,data);
          let bright = 0, dark = 0;
          for (let i=0;i<data.length;i+=28) {
            if (Math.max(data[i],data[i+1],data[i+2])>140) bright++;
            if (data[i]+data[i+1]+data[i+2]<160) dark++;
          }
          c.lit = bright>100 && dark>100 && this.getError()===this.NO_ERROR;
          c.sampleWidth = c.width;
          c.sampleHeight = c.height;
          c.rendered = key;
        });
      }
      return clear.apply(this,args);
    };
  }
  if (window.AudioContext) {
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function() {
      window.tones++;
      return create.call(this);
    };
    window.tones = 0;
  }
  if (window.speechSynthesis) {
    speechSynthesis.speak = utterance => {
      window.spoken = {lang:utterance.lang, text:utterance.text};
      utterance.onend?.();
    };
  }
  const ctx = CanvasRenderingContext2D.prototype;
  const clear = ctx.clearRect, fill = ctx.fillText, ellipse = ctx.ellipse;
  ctx.clearRect = function(...args) {
    this.canvas.labels = [];
    this.canvas.rendered = document.querySelector('#lab')?.dataset.mode + document.documentElement.lang;
    if (this.canvas.surface) {
      this.canvas.yaw = document.querySelector('#rotation').valueAsNumber;
      this.canvas.surface = {};
    }
    clear.apply(this,args);
  };
  ctx.ellipse = function(x,y) {
    // The seeded surface keeps each granule's latitude between rotations.
    if (this.canvas.surface && x) {
      const {a,c,e} = this.getTransform();
      this.canvas.surface[y] = a*x+c*y+e;
    }
    ellipse.apply(this,arguments);
  };
  ctx.fillText = function(text,x,y,maxWidth) {
    const m = this.measureText(text);
    const width = Math.min(maxWidth || Infinity,m.width);
    const left = x - (this.textAlign === 'right' ? width : this.textAlign === 'center' ? width/2 : 0);
    this.canvas.labels?.push({text,left,right:left+width,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent});
    fill.apply(this,arguments);
  };
}

function audit(viewportWidth) {
  const $ = s => document.querySelector(s);
  const c = $('canvas'), issues = [];
  const box = c.getBoundingClientRect();
  const en = document.documentElement.lang === 'en';
  if (Math.abs(c.width-box.width*devicePixelRatio)>1 || Math.abs(c.height-box.height*devicePixelRatio)>1)
    issues.push('stale backing resolution '+c.width+'×'+c.height+' vs '+box.width+'×'+box.height+' @'+devicePixelRatio);
  if (!c.ariaLabel || !c.matches('[role=img]')) issues.push('missing canvas description');
  if (innerWidth === 390 && box.height < 320) issues.push('small mobile canvas');
  if (innerWidth === 390 && innerHeight === 844) {
    const actions = document.querySelectorAll('#controls .primary');
    if (!actions.length) issues.push('missing primary action');
    for (const action of actions) {
      if (!action.checkVisibility() || action.disabled) issues.push('unavailable primary action');
      const clearance = innerHeight - (action.getBoundingClientRect().bottom + scrollY);
      if (clearance < 24) issues.push((action.innerText || action.ariaLabel)+' has '+clearance.toFixed(1)+'px below it, expected at least 24px');
    }
  }
  if (!$('#modes').matches('[role=group]') || $('#modes').ariaLabel !== (en ? 'Experiment modes' : '实验模式'))
    issues.push('missing localized mode group');
  // Mobile Chrome can expand innerWidth to accommodate overflowing content.
  if (document.documentElement.scrollWidth>viewportWidth) issues.push('horizontal overflow');
  for (const node of document.querySelectorAll('#labs,#controls,#tools,#reading')) {
    if (node.checkVisibility() && node.scrollWidth>node.clientWidth+1) issues.push('overflow in '+node.id);
  }
  for (const node of document.querySelectorAll('button,a,input,select,summary')) {
    const rect = node.getBoundingClientRect();
    if (!node.checkVisibility()) continue;
    if (rect.height<44 || rect.width<44) issues.push('touch target '+(node.id || node.innerText));
    if (!(node.ariaLabel || node.innerText.trim())) issues.push('missing accessible name '+node.id);
  }
  const cue = $('#hint').textContent.trim();
  if (!cue || (en ? cue.split(/\s+/).length > 5 : cue.length > 10)) issues.push('invalid cue '+cue);
  if ($('#controls p')) issues.push('paragraph in controls');
  if (!$('#result').checkVisibility() || !$('#result').textContent.trim()) issues.push('missing visible feedback');
  const continuous = ['seasons','lens','laser'].includes($('#lab').dataset.mode);
  if ($('#result').ariaLive !== (continuous ? 'off' : 'polite') || $('.range output:not([aria-live=off])'))
    issues.push('incorrect live feedback');
  for (const id of ['#idea','#use']) {
    const copy = $(id).textContent;
    if (copy.length <= 5 || /\p{Script=Han}/u.test(copy) === en) issues.push('missing localized explanation '+id);
  }
  if ($('#reading').checkVisibility() !== $('details.explain-toggle').open) issues.push('incorrect measurement visibility');
  if (document.querySelectorAll('#reading dd').length<4 || /NaN|undefined|Infinity/.test(document.body.textContent))
    issues.push('invalid readouts');
  if ($('#listen')) {
    if ($('#stage').dataset.renderer!=='webgl' || !c.lit || !(c.meshDraws>0))
      issues.push('missing 3D render '+c.meshDraws);
    if (!$('#sound') || $('.instruments').querySelectorAll('b').length!==2)
      issues.push('missing instruments');
    if ($('#lab').dataset.mode==='exoplanet') {
      const curve = $('#curve');
      if (!curve.labels?.some(l=>l.text==='100.0%') || !curve.labels.some(l=>l.text.includes('ΔF')))
        issues.push('missing light curve');
      for (const a of curve.labels || []) {
        if (a.left< -1 || a.right>curve.clientWidth+1 || a.top< -1 || a.bottom>curve.clientHeight+1)
          issues.push('clipped curve label '+a.text);
      }
    }
    return issues;
  }
  const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let color=0, ink=0;
  for (let i=0;i<pixels.length;i+=28) {
    if (pixels[i]>100 || pixels[i+1]>120 || pixels[i+2]>150) color++;
    if (pixels[i]===17 && pixels[i+1]===21 && pixels[i+2]===33) ink++;
  }
  if (color<60 || ink<100 || !c.labels?.length) issues.push('empty simulation');
  for (const [i,a] of c.labels.entries()) {
    if (a.left< -1 || a.top < -1 || a.right>box.width+1 || a.bottom>box.height+1) issues.push('clipped '+a.text);
    for (const b of c.labels.slice(i+1)) {
      if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)
        issues.push('overlapping canvas labels '+a.text+' / '+b.text);
    }
  }
  return issues;
}

async function testLab(send,_,base,mobile) {
  const { evaluate,wait,click,navigate } = controls(send);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  const sizes = mobile ? [[390,844],[320,640]] : [[1440,900],[1180,820]];
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  for (const [width,height] of sizes) {
    // A hash-only navigation deliberately preserves the selected sub-mode.
    // Start each device with a fresh document and the default cannon.
    await navigate('about:blank');
    await wait('location.href==="about:blank"');
    await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:mobile?2:1});
    const check = async name => {
      console.log(width, name);
      await wait('document.fonts.status==="loaded" && document.querySelector("#reading dd")?.textContent');
      await wait('document.querySelector("canvas").rendered===document.querySelector("#lab").dataset.mode+document.documentElement.lang');
      // Expanding the cards may add a scrollbar and resize only the width.
      await wait(`(() => {
        const canvas = document.querySelector('canvas'), rect = canvas.getBoundingClientRect();
        return Math.abs(canvas.width - rect.width * devicePixelRatio) < 1 &&
          Math.abs(canvas.height - rect.height * devicePixelRatio) < 1;
      })()`);
      const issues=await evaluate('[...('+inspectText+')(),...('+audit+')('+width+')]');
      assert.deepEqual(issues,[],width+' '+name+' '+issues.join(', '));
    };
    const tab = async id => {
      await click('[data-lab="'+id+'"]');
      await wait('document.querySelector("#lab").dataset.active==='+JSON.stringify(id));
    };
    const mode = i => click('#modes button:nth-child('+i+')');
    const summary = 'details.explain-toggle > summary';
    const explanations = async (lang,name) => {
      const en = lang === 'en';
      const state = () => evaluate(`(() => {
        const details = document.querySelector('details.explain-toggle');
        const cards = [...details.querySelectorAll('section')];
        return {
          open: details.open,
          summary: details.querySelector('summary').innerText,
          titles: cards.map(card => card.querySelector('h3').textContent),
          visible: cards.map(card => card.checkVisibility() && card.querySelector('p').checkVisibility()),
          below: details.getBoundingClientRect().top >= document.querySelector('#controls').getBoundingClientRect().bottom,
        };
      })()`);
      const closed = await state();
      assert.equal(closed.open, false);
      assert.equal(closed.below, true);
      const exhibit = await evaluate('!!document.querySelector("#listen")');
      assert.equal(closed.summary, exhibit ? (en ? 'Science Note' : '科学小秘密') : (en ? 'Data & physics' : '数据与原理'));
      assert.deepEqual(closed.visible, [false,false]);
      await click(summary);
      const expanded = await state();
      assert.equal(expanded.open, true);
      assert.deepEqual(expanded.titles, en ? ['The Physics Behind It','What Is This Used For?'] : ['背后的物理','这能用来干嘛？']);
      assert.deepEqual(expanded.visible, [true,true]);
      await check(name+' expanded');
      if (width===320) {
        await evaluate('document.documentElement.style.fontSize="200%"');
        await check(name+' expanded 200% text');
        await evaluate('document.documentElement.style.fontSize=""');
      }
      await click(summary);
      assert.deepEqual(await state(), closed);
    };
    const range = (id,v) => evaluate('(()=>{const el=document.getElementById("'+id+'");el.value='+v+';el.dispatchEvent(new Event("input",{bubbles:true}))})()');
    const text = (selector,substring) => wait('document.querySelector('+JSON.stringify(selector)+').innerText.includes('+JSON.stringify(substring)+')');
    const reading = async (value,attempts=1000) => {
      await click(summary);
      await wait('document.querySelector("#reading").checkVisibility() && document.querySelector("#reading").innerText.includes('+JSON.stringify(value)+')',attempts);
      await click(summary);
    };
    const drag = async (from,to,{otherPointer,via}={}) => {
      const box = await evaluate(`(()=>{
        const canvas=document.querySelector('canvas');
        canvas.scrollIntoView({block:'center',behavior:'instant'});
        return canvas.getBoundingClientRect().toJSON();
      })()`);
      for (let i=0;i<4;i++) {
        if (i===1 && otherPointer) await evaluate(`['pointerup','pointercancel','lostpointercapture'].forEach(type =>
          document.querySelector('canvas').dispatchEvent(new PointerEvent(type,{pointerId:9999})))`);
        const t=Math.min(1,i/2);
        const point=i===1 && via ? {x:box.left+box.width*from[0]+via[0],y:box.top+box.height*from[1]+via[1]} :
          {x:box.left+box.width*(from[0]+t*(to[0]-from[0])),
            y:box.top+box.height*(from[1]+t*(to[1]-from[1]))};
        if (mobile) await send('Input.dispatchTouchEvent',{
          type:['touchStart','touchMove','touchMove','touchEnd'][i],touchPoints:i===3?[]:[point],
        });
        else await send('Input.dispatchMouseEvent',{
          type:['mousePressed','mouseMoved','mouseMoved','mouseReleased'][i],...point,
          button:'left',buttons:i===3?0:1,clickCount:1,
        });
      }
    };
    for (const lang of ['zh','en']) {
      await navigate(base+'/astrophysics/index.html?lang='+lang+'#orbits');
      await wait('document.querySelector("#speed") && document.querySelector("canvas").labels?.length');
      await text('h1',lang==='zh'?'天体物理实验室':'Astrophysics Lab');
      const checkMode = async name => {
        await check(lang+' '+name);
        await explanations(lang,lang+' '+name);
        if (mobile) {
          // Exercise wider Linux system fonts even when Chrome has a
          // different default for system-ui. Preserve the normal run above.
          await evaluate(`document.documentElement.style.setProperty('--sans','"DejaVu Sans", "Noto Sans CJK SC", sans-serif')`);
          await check(lang+' '+name+' Linux fallback');
          await explanations(lang,lang+' '+name+' Linux fallback');
          await evaluate('document.documentElement.style.removeProperty("--sans")');
        }
      };
      for (const id of ['orbits','stars','black-hole','eclipses-seasons','cosmic-scale','rocket','slingshot','exoplanet']) {
        await tab(id);
        const count=await evaluate('document.querySelectorAll("#modes button").length');
        if (count) await mode(1);
        await checkMode(id);
        if (await evaluate('document.querySelector("#listen")?.disabled===false')) {
          assert.equal(await evaluate('document.querySelector("#listen").ariaPressed'),'false');
          await click('#listen');
          const voice = await evaluate('window.spoken');
          assert.equal(voice.lang,lang==='zh' ? 'zh-CN' : 'en-US');
          assert.equal(/\p{Script=Han}/u.test(voice.text),lang==='zh');
        }
        if (count) {
          await mode(2);
          await checkMode(id+' second');
        }
      }
    }
    if (width===1440 || width===390) {
      const pick = key => click('.presets [data-value="'+key+'"]');
      const ended = word => wait('document.querySelector(".banner").textContent.includes('+JSON.stringify(word)+')',1000);
      await tab('rocket');
      await click('#sound');
      assert.equal(await evaluate('document.querySelector("#sound").ariaPressed'),'false');
      await click('#sound');
      await drag([.35,.5],[.65,.5]);
      for (const n of [1,2,3]) {
        await click('.stages [data-value="'+n+'"]');
        assert.equal(await evaluate('document.querySelector(".stages [aria-pressed=true]").dataset.value'),String(n));
      }
      await range('fuel',65);
      await range('pitch',11);
      await click('#fire');
      await wait('document.querySelector("progress").value>0');
      await range('fuel',100);
      await range('pitch',18);
      const tones = await evaluate('window.tones');
      await evaluate('document.querySelector("canvas").trail=[]');
      await click('#fire');
      await ended('Touchdown');
      await check('powered impact');
      assert.equal(await evaluate('window.tones'),tones,'unexpected separation sound on impact');
      const frames = await evaluate('document.querySelector("canvas").trail.length');
      await send('Runtime.evaluate',{expression:'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))',awaitPromise:true});
      assert.equal(await evaluate('document.querySelector("canvas").trail.length'),frames,'still animating after impact');
      await evaluate('delete document.querySelector("canvas").trail');
      await click('#reset');
      await wait('document.querySelector("#fuel").value==="72"');
      for (const [preset,outcome] of [['fall','Touchdown'],['orbit','In orbit'],['escape','Escaped']]) {
        await pick(preset);
        await ended(outcome);
        if (preset==='fall') assert.equal(await evaluate('window.tones'),tones+1,'expected one real stage separation');
        await check(outcome);
      }
      await tab('slingshot');
      await pick('free');
      await drag([.25,.62],[.44,.46]);
      assert.ok(await evaluate('document.querySelector("#speed").valueAsNumber>21 && document.querySelector("#angle").valueAsNumber>10'));
      await range('speed',20);
      await range('angle',7);
      await click('.targets [data-value="both"]');
      await click('#fire');
      await text('#result','In flight');
      await click('#reset');
      await wait('document.querySelector("#speed").value==="21"');
      for (const [preset,outcome,sign] of [['boost','Speed boost',1],['brake','Gravity brake',-1]]) {
        if (sign<0) await click('.targets [data-value="saturn"]');
        await pick(preset);
        await ended(outcome);
        assert.ok(sign*await evaluate('Number(document.querySelector(".instruments div:last-child b").textContent)')>4);
        await check(outcome);
      }
      await click('.targets [data-value="both"]');
      await evaluate('document.querySelector("canvas").trail=[];document.querySelector(".presets [data-value=boost]").click()');
      await ended('Speed boost');
      const trail = await evaluate('document.querySelector("canvas").trail');
      await evaluate('delete document.querySelector("canvas").trail');
      const started = trail.findIndex(n=>n>1);
      assert.ok(started>=0 && trail.slice(started).every(n=>n>1 && n<=512),'broken Jupiter–Saturn trail');
      await reading('295270 km');
      await check('Jupiter–Saturn tour');
      await tab('exoplanet');
      for (const size of [1,3.9,11.2]) {
        await pick(size);
        await ended('Exoplanet discovered!');
        assert.equal(await evaluate('document.querySelector("#radius").valueAsNumber'),size);
        await wait('document.querySelector("#curve").labels.some(l=>l.text.startsWith("ΔF") && !l.text.includes("0.000%"))');
      }
      await click('#play');
      await check('transit dip');
      await range('radius',8);
      await range('distance',7);
      await range('tilt',28);
      await text('#result','No transit');
      await wait('document.querySelector("#curve").labels.some(l=>l.text.includes("0.000%")) && !document.querySelector(".banner").textContent');
      await drag([.4,.62],[.55,.45]);
      assert.ok(await evaluate('document.querySelector("#tilt").valueAsNumber>28'));
      await check('flat curve');
      await click('#reset');
      await wait('document.querySelector("#tilt").valueAsNumber===3');
      await tab('orbits');
      await mode(1);
      await drag([.5,.5],[.5,.5]);
      await wait('!document.querySelector("#pause").disabled');
      await click('#pause');
      await drag([.7,.5],[.4,.5],{otherPointer:true});
      await wait('document.querySelector("#speed").valueAsNumber < 7.9');
      assert.ok(await evaluate('document.querySelector("#areas").disabled && !document.querySelector("#reading.six")'));
      await range('speed',7.9);
      await reading('10.68 × 10⁶ km²');
      await click('#areas');
      await reading('Circular');
      assert.equal(await evaluate('document.querySelectorAll("#reading dd").length'),4);
      await click('#fire');
      await wait('!document.querySelector("#pause").disabled');
      await click('#pause');
      await range('speed',5.5);
      await reading('Suborbital');
      await check('horizon');
      await range('speed',11.2);
      await reading('Escape');
      await click('#areas');
      await reading('Area per sector');
      await mode(2);
      await check('Mars departure');
      const [w,h] = await evaluate('(()=>{const c=document.querySelector("canvas");return [c.clientWidth,c.clientHeight]})()');
      const orbit = Math.min(w-54,h-76)/3.84;
      const marsPoint = (a,extra=0) => [.5+(1.524*orbit+extra)*Math.cos(a)/w,.5-(1.524*orbit+extra)*Math.sin(a)/h];
      // Start at the outside of the coral ring and drag onto the gold target.
      await drag(marsPoint(1.338,Math.max(22,orbit*.15+6)+2),marsPoint(.454));
      await text('#result','Aligned');
      await click('#reset');
      await drag([.3,.5],[.5,.5]);
      await wait('document.querySelector("#wait-days").valueAsNumber > 0');
      await click('#align');
      await reading('Aligned');
      await click('#fire');
      await text('#hint','Drag to change date');
      // Each rendered frame advances at most four days, including on software GPU runners.
      await reading('Encounter',1500);
      await text('#controls','Closest pass');
      const closest = await evaluate('document.querySelector("#controls [role=status]").textContent');
      assert.match(closest, /^Closest pass [\d,]+ km$/);
      assert.ok(Number(closest.replace(/\D/g,'')) <= 577000);
      await check('Mars intercept');
      await text('#hint','Drag Mars');
      // At the encounter Mars is on the far side. Moving it to twelve o'clock
      // must set its departure angle, independent of horizontal drag distance.
      await drag(marsPoint(2.838),marsPoint(Math.PI/2));
      assert.ok(await evaluate('document.querySelector("#wait-days").valueAsNumber>700'));
      await text('#result','Off target');
      assert.equal(await evaluate('document.querySelector("#controls [role=status]").textContent'),'');
      await tab('stars');
      await drag([.6,.5],[.3,.5]);
      await wait('document.querySelector("#rotation").valueAsNumber < 30');
      await drag([.5,.25],[.5,.25]);
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="He → C/O")');
      await drag([.5,.5],[.5,.5]);
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="C/O → Ne/Si")');
      await evaluate('document.querySelector("canvas").surface={}');
      const surface = async yaw => {
        await range('rotation',yaw);
        await wait('document.querySelector("canvas").yaw==='+yaw);
        return evaluate('document.querySelector("canvas").surface');
      };
      for (const [yaw,delta] of [[-58,10],[58,-10]]) {
        const before = await surface(yaw), after = await surface(yaw+delta);
        const seen = Object.keys(before).filter(y=>y in after);
        assert.ok(seen.length>20 && seen.every(y=>(after[y]-before[y])*delta>0),'granules moved against rotation at '+yaw);
      }
      await evaluate('delete document.querySelector("canvas").surface');
      await range('mass',25);
      await range('age',94);
      await reading('Si → Fe');
      await click(summary);
      await click('.shells button:first-child');
      await text('#idea','Hydrogen nuclei');
      await click(summary);
      await range('age',97);
      await reading('Supernova');
      await click('#play');
      await reading('Black hole');
      await range('mass',8);
      await reading('Neutron star');
      await range('mass',1);
      await reading('White dwarf');
      await tab('black-hole');
      await check('laser gesture');
      await drag([.12,.35],[.12,.46]);
      await text('#result','Captured');
      await range('impact',2.6);
      await text('#result','Loop ·');
      await drag([.8,.6],[.5,.5]);
      await reading('0.218');
      if (await evaluate('document.querySelector("#play").ariaLabel==="Play"')) await click('#play');
      await wait('document.querySelector(".clock b").innerText!==document.querySelector(".clock:last-child b").innerText');
      await click('#play');
      await wait('document.querySelector("#play").ariaLabel==="Play"');
      await click(summary);
      await range('hole-mass',50);
      await text('#reading','147.7');
      await click(summary);
      await tab('eclipses-seasons');
      await mode(1);
      await click('.row.presets [data-value="0"]');
      await reading('Total solar eclipse');
      await range('moon-angle',360);
      assert.equal(await evaluate('document.querySelector(".presets [aria-pressed=true]")?.dataset.value'),'0');
      await range('inclination',.25);
      await reading('Partial solar eclipse');
      await range('inclination',0);
      await check('solar eclipse');
      await drag([.7,.5],[.74,.5]);
      await text('#result','Partial solar eclipse');
      const partial = await evaluate('document.querySelector("#moon-angle").value');
      await drag([.75,.5],[.75,.5]);
      assert.equal(await evaluate('document.querySelector("#moon-angle").value'),partial);
      await drag([.275,.67],[.48,.5]);
      await reading('Total lunar eclipse');
      await check('blood moon');
      await drag([.7,.5],[.8,.5]);
      await text('#result','Partial lunar eclipse');
      await range('moon-angle',359);
      await click('#play');
      await text('#result','Total solar eclipse');
      await text('#play','Play');
      await mode(2);
      await check('summer solstice');
      await click('#play');
      await wait('document.querySelector("#earth-angle").valueAsNumber>90');
      await drag([.8,.6],[.8,.4]);
      await wait('document.querySelector("#tilt").valueAsNumber>23.5');
      await drag([.12,.5],[.45,.5]);
      await wait('document.querySelector("#earth-angle").value==="270"');
      await range('tilt',49.5);
      const ground = async title => {
        await wait('document.querySelector("canvas").labels.some(l=>l.text==='+JSON.stringify(title)+')');
        return evaluate(`(() => {
          const c=document.querySelector('canvas');
          const pixels=c.getContext('2d').getImageData(c.width*.56,c.height*.74+4*devicePixelRatio,c.width*.42,16*devicePixelRatio);
          return pixels.data.reduce((sum,n)=>sum+n,0);
        })()`);
      };
      const lowSun = await ground('0.5°');
      await drag([.8,.6],[.8,.5]);
      assert.ok(await evaluate('document.querySelector("#tilt").valueAsNumber<40'));
      await range('tilt',98);
      await reading('0 W/m²');
      assert.equal(lowSun,await ground('Below horizon'),'light leaked below the ground');
      for (const [angle,tilt] of [[0,23.5],[180,23.5],[0,0]]) {
        await range('tilt',tilt);
        await range('earth-angle',angle);
        await drag([.8,.6],[.8,.5]);
        assert.ok(await evaluate('parseFloat(document.querySelector("#reading dd").textContent)>50'));
      }
      await tab('cosmic-scale');
      await check('globe');
      const initial = await evaluate('document.querySelector("#longitude").valueAsNumber');
      await drag([.5,.4],[.5,.2]);
      await wait('document.querySelector("#longitude").valueAsNumber!=='+initial);
      await range('scale',7.105);
      await click('#larger');
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="Moon orbit")');
      await range('scale',8.585);
      await click('#smaller');
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="Earth")');
      await drag([.3,.5],[.6,.5],{via:[5,7]});
      await wait('document.querySelector("#scale").valueAsNumber > 10');
      await range('scale',0);
      assert.ok(await evaluate('document.querySelector("#smaller").disabled'));
      await drag([.2,.3],[.2,.3]);
      assert.equal(await evaluate('document.querySelector("#scale").value'),'0');
      await range('scale',27);
      assert.ok(await evaluate('document.querySelector("#larger").disabled'));
      await range('scale',7.105);
      await click(summary);
      await click('.milestones button:last-child');
      await click(summary);
      await wait('document.querySelector("canvas").labels.some(l=>l.text.includes("93 billion"))');
      await check('universe');
      await text('#pulse','Send light');
      await click('#pulse');
      await tab('stars');
      await tab('cosmic-scale');
      await text('#pulse','Relaunch');
      await reading('100.0%');
      await tab('stars');
      await tab('cosmic-scale');
      await text('#pulse','Relaunch');
      await evaluate('document.querySelector("select").value=5;document.querySelector("select").dispatchEvent(new Event("change",{bubbles:true}))');
      await reading('100,000 yr');
      await text('#pulse','Send light');
      await click('#pulse');
      await click('[data-lang=zh]');
      await reading('10 万年');
      await text('#pulse','再发射');
      await click('#reset');
      await reading('1.28 秒');
      await text('#pulse','发射光束');
      await drag([.5,.9],[.5,.9]);
      await text('#pulse','再发射');
    }
    console.log('Astrophysics',width,height,'both languages checked');
  }
  // Force context creation to fail on a fresh document and exercise the
  // same controls, telemetry and live graph with only the 2D renderer.
  const fallback = await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type.startsWith('webgl') ? null : get.call(this,type,...args);
    };
    Object.defineProperty(window,'speechSynthesis',{value:undefined});
  `});
  // The previous lab may be at this same URL with a different hash.
  await navigate('about:blank');
  await wait('location.href==="about:blank"');
  await navigate(base+'/astrophysics/index.html?lang=en#rocket');
  await wait('document.querySelector("#listen")?.disabled');
  for (const id of ['rocket','slingshot','exoplanet']) {
    await click('[data-lab="'+id+'"]');
    await wait('document.querySelector("canvas").rendered==='+JSON.stringify(id+'en'));
    assert.equal(await evaluate('document.querySelector("#stage").dataset.renderer'),'2d');
    assert.ok(await evaluate(`(() => {
      const c = document.querySelector('canvas');
      const data = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return data.filter((v,i)=>i%4===0 && v>150).length>200 &&
        document.documentElement.scrollWidth<=innerWidth;
    })()`));
    await click('.presets button:first-child');
    if (id==='exoplanet') await wait('document.querySelector("#curve").labels.some(l=>l.text.includes("0.052%"))');
    else await wait('parseFloat(document.querySelector(".instruments b").textContent)>'+ (id==='rocket' ? 0 : 21));
    console.log('2D fallback',id);
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:fallback.identifier});
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
}
run(testLab,60000).catch(error=>{console.error(error);process.exitCode=1;});
