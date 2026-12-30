// node tests/e2e/astrophysics.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// The shared browser harness fails on exceptions, log/console errors and HTTP
// failures. Also record actual canvas label bounds, which DOM ranges cannot see.
function observe() {
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective,e.blockedURI));
  const ctx = CanvasRenderingContext2D.prototype;
  const clear = ctx.clearRect, fill = ctx.fillText;
  ctx.clearRect = function(...args) {
    this.canvas.labels = [];
    this.canvas.rendered = document.querySelector('#lab')?.dataset.mode + document.documentElement.lang;
    clear.apply(this,args);
  };
  ctx.fillText = function(text,x,y,maxWidth) {
    const m = this.measureText(text);
    const width = Math.min(maxWidth || Infinity,m.width);
    const left = x - (this.textAlign === 'right' ? width : this.textAlign === 'center' ? width/2 : 0);
    this.canvas.labels?.push({text,left,right:left+width,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent});
    fill.apply(this,arguments);
  };
}

function audit() {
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
  if (document.documentElement.scrollWidth>innerWidth || $('#labs').scrollWidth>$('#labs').clientWidth)
    issues.push('horizontal overflow');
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
  for (const id of ['#idea','#use']) {
    const copy = $(id).textContent;
    if (copy.length <= 5 || /\p{Script=Han}/u.test(copy) === en) issues.push('missing localized explanation '+id);
  }
  if ($('#reading').checkVisibility() !== $('details.explain-toggle').open) issues.push('incorrect measurement visibility');
  if (document.querySelectorAll('#reading dd').length<4 || /NaN|undefined|Infinity/.test(document.body.textContent))
    issues.push('invalid readouts');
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
  const sizes = mobile ? [[390,844]] : [[1440,900],[1180,820]];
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
      const issues=await evaluate('[...('+inspectText+')(),...('+audit+')()]');
      assert.deepEqual(issues,[],width+' '+name+' '+issues.join(', '));
    };
    const tab = id => click('[data-lab="'+id+'"]');
    const mode = i => click('#modes button:nth-child('+i+')');
    const summary = 'details.explain-toggle > summary';
    const explanations = async lang => {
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
      assert.equal(closed.summary, en ? 'Data & physics' : '数据与原理');
      assert.deepEqual(closed.visible, [false,false]);
      await click(summary);
      const expanded = await state();
      assert.equal(expanded.open, true);
      assert.deepEqual(expanded.titles, en ? ['The Physics Behind It','What Is This Used For?'] : ['背后的物理','这能用来干嘛？']);
      assert.deepEqual(expanded.visible, [true,true]);
      await check(lang+' explanations');
      await click(summary);
      assert.deepEqual(await state(), closed);
    };
    const range = (id,v) => evaluate('(()=>{const el=document.getElementById("'+id+'");el.value='+v+';el.dispatchEvent(new Event("input",{bubbles:true}))})()');
    const text = (selector,substring) => wait('document.querySelector('+JSON.stringify(selector)+').innerText.includes('+JSON.stringify(substring)+')');
    const reading = async (value,attempts) => {
      await click(summary);
      await wait('document.querySelector("#reading").checkVisibility() && document.querySelector("#reading").innerText.includes('+JSON.stringify(value)+')',attempts);
      await click(summary);
    };
    const drag = async (from,to,otherPointer=false) => {
      const box = await evaluate(`(()=>{
        const canvas=document.querySelector('canvas');
        canvas.scrollIntoView({block:'center',behavior:'instant'});
        return canvas.getBoundingClientRect().toJSON();
      })()`);
      for (let i=0;i<4;i++) {
        if (i===1 && otherPointer) await evaluate(`['pointerup','pointercancel','lostpointercapture'].forEach(type =>
          document.querySelector('canvas').dispatchEvent(new PointerEvent(type,{pointerId:9999})))`);
        const t=Math.min(1,i/2);
        const point={x:box.left+box.width*(from[0]+t*(to[0]-from[0])),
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
        await explanations(lang);
        if (mobile) {
          // Exercise wider Linux system fonts even when Chrome has a
          // different default for system-ui. Preserve the normal run above.
          await evaluate(`document.documentElement.style.setProperty('--sans','"DejaVu Sans", "Noto Sans CJK SC", sans-serif')`);
          await check(lang+' '+name+' Linux fallback');
          await evaluate('document.documentElement.style.removeProperty("--sans")');
        }
      };
      for (const id of ['orbits','stars','black-hole','eclipses-seasons','cosmic-scale']) {
        await tab(id);
        const count=await evaluate('document.querySelectorAll("#modes button").length');
        if (count) await mode(1);
        await checkMode(id);
        if (count) {
          await mode(2);
          await checkMode(id+' second');
        }
      }
    }
    if (width!==1180) {
      await tab('orbits');
      await mode(1);
      await drag([.5,.5],[.5,.5]);
      await wait('!document.querySelector("#pause").disabled');
      await click('#pause');
      await drag([.7,.5],[.4,.5],true);
      await wait('document.querySelector("#speed").valueAsNumber < 7.9');
      await click('#areas');
      await range('speed',7.9);
      await reading('Circular');
      await click('#fire');
      await wait('!document.querySelector("#pause").disabled');
      await click('#pause');
      await range('speed',5.5);
      await reading('Suborbital');
      await check('horizon');
      await range('speed',11.2);
      await reading('Escape');
      await mode(2);
      await check('Mars departure');
      const aspect = await evaluate('document.querySelector("canvas").clientHeight / document.querySelector("canvas").clientWidth');
      await drag([.5+.082*aspect,.176],[.5+.296*aspect,.355]);
      await text('#result','Aligned');
      await click('#reset');
      await drag([.3,.5],[.5,.5]);
      await wait('document.querySelector("#wait-days").valueAsNumber > 0');
      await click('#align');
      await reading('Aligned');
      await click('#fire');
      await reading('Encounter',350);
      await text('#controls','Closest pass');
      const closest = await evaluate('document.querySelector("#controls [role=status]").textContent');
      assert.match(closest, /^Closest pass [\d,]+ km$/);
      assert.ok(Number(closest.replace(/\D/g,'')) <= 577000);
      await check('Mars intercept');
      await tab('stars');
      await drag([.6,.5],[.3,.5]);
      await wait('document.querySelector("#rotation").valueAsNumber < 30');
      await drag([.5,.25],[.5,.25]);
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="He → C/O")');
      await drag([.5,.5],[.5,.5]);
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="C/O → Ne/Si")');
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
      await drag([.275,.67],[.48,.5]);
      await reading('Total lunar eclipse');
      await check('blood moon');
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
      await range('tilt',98);
      await reading('0 W/m²');
      await tab('cosmic-scale');
      await check('globe');
      const initial = await evaluate('document.querySelector("#longitude").valueAsNumber');
      await drag([.5,.4],[.5,.2]);
      await wait('document.querySelector("#longitude").valueAsNumber!=='+initial);
      await click('#larger');
      await wait('document.querySelector("canvas").labels.some(l=>l.text==="Moon orbit")');
      await click('#smaller');
      await drag([.3,.5],[.6,.5]);
      await wait('document.querySelector("#scale").valueAsNumber > 10');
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
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
}
run(testLab,60000).catch(error=>{console.error(error);process.exitCode=1;});
