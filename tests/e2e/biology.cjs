// node tests/e2e/biology.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

function watch() {
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective, e.blockedURI));
  window.narration = [];
  if ('speechSynthesis' in window) {
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = line => {
      window.narration.push([line.lang, line.text]);
      speak(line);
    };
  }
}

function inspect() {
  const canvas = document.querySelector('#stage canvas');
  const problems = [];
  if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal overflow');
  if (canvas.clientHeight < .6*innerHeight) problems.push('small stage');
  if (!canvas.ariaLabel || !canvas.width) problems.push('missing canvas label or width');
  for (const node of document.querySelectorAll('#labs, #controls, .choices, #modes, button')) {
    if (!node.checkVisibility()) continue;
    if (node.scrollWidth > node.clientWidth+1) problems.push('overflow '+(node.id || node.innerText));
    const box = node.getBoundingClientRect();
    if (box.left < 0 || box.right > innerWidth+1) problems.push('clipped '+node.innerText);
  }
  const boxes=Array.from(document.querySelectorAll('.caption, .tools button, #badges span, #hint'))
    .filter(node=>node.checkVisibility()).map(node=>[node,node.getBoundingClientRect()]);
  for (const [i,[node,a]] of boxes.entries()) {
    for (const [other,b] of boxes.slice(i+1)) {
      if (a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1)
        problems.push('overlap '+(node.id||node.innerText)+' and '+(other.id||other.innerText));
    }
  }
  if (document.documentElement.lang === 'en' && /[一-鿿]/.test(document.body.innerText.replace('中文','')))
    problems.push('untranslated text');
  if (canvas.dataset.renderer === 'webgl') {
    const gl = canvas.getContext('webgl2');
    if (!gl || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) problems.push('WebGL error');
  } else {
    const c = canvas.getContext('2d');
    const rgba = c.getImageData(0,0,canvas.width,canvas.height).data;
    let painted = 0;
    // Violet chromosome strands have similar red and blue values. Measure
    // contrast across all three channels to include the green difference.
    for (let i=0; i<rgba.length; i+=100) {
      const r=rgba[i], g=rgba[i+1], b=rgba[i+2];
      if (rgba[i+3]>30 && Math.max(r,g,b)-Math.min(r,g,b)>25) painted++;
    }
    if (painted < 100) problems.push('empty fallback ('+painted+' colored samples)');
  }
  return problems;
}

// The nucleus briefly fills the frame with a nearly neutral surface when
// zooming. Check coverage throughout the transition, then run inspect's
// full color check on the destination. At 8/s the zoom is 99% done by 600 ms.
function zoomCoverage() {
  const canvas=document.querySelector('#stage canvas'), ctx=canvas.getContext('2d');
  const start=performance.now();
  return new Promise(resolve=>{
    let minimum=Infinity;
    function frame(now) {
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let painted=0;
      for (let i=3;i<pixels.length;i+=100) if (pixels[i]>30) painted++;
      minimum=Math.min(minimum,painted);
      if (now-start<600) requestAnimationFrame(frame);
      else resolve(minimum);
    }
    requestAnimationFrame(frame);
  });
}

async function biology(send, site, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  const width = mobile ? 390 : 1440, height = mobile ? 844 : 900;
  const resize = w => send('Emulation.setDeviceMetricsOverride',{ width:w,height,mobile,deviceScaleFactor:mobile?2:1 });
  await resize(width);
  await send('Emulation.setTouchEmulationEnabled',{ enabled:mobile,maxTouchPoints:5 });
  const monitor = await send('Page.addScriptToEvaluateOnNewDocument',{ source:'('+watch+')()' });
  const read = selector => evaluate('document.querySelector('+JSON.stringify(selector)+').innerText.trim()');
  const lab = id => click('[data-lab="'+id+'"]');
  const mode = id => click('button[data-mode="'+id+'"]');
  const item = id => click('[data-item="'+id+'"]');
  const title = () => read('#title');
  async function paint(name) {
    const result=await send('Runtime.evaluate',{
      expression:'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',
      awaitPromise:true,
    });
    assert.ok(!result.exceptionDetails);
    const issues=await evaluate('('+inspect+')()');
    assert.deepEqual(issues,[],width+' '+name+' '+issues.join(', '));
    await wait('true'); // The shared harness also rejects network, page and console errors.
  }

  // Normalized coordinates on the actual canvas. Exercise pointer capture,
  // raycasting and hit shapes, including a release on a moving object.
  async function gesture(from, to) {
    const box=await evaluate('document.querySelector("canvas").getBoundingClientRect().toJSON()');
    const point=([x,y])=>({x:box.x+box.width*x,y:box.y+box.height*y});
    if (mobile) {
      await send('Input.dispatchTouchEvent',{ type:'touchStart',touchPoints:[point(from)] });
      if (to) await send('Input.dispatchTouchEvent',{ type:'touchMove',touchPoints:[point(to)] });
      await send('Input.dispatchTouchEvent',{ type:'touchEnd',touchPoints:[] });
    } else {
      await send('Input.dispatchMouseEvent',{ type:'mousePressed',button:'left',buttons:1,clickCount:1,...point(from) });
      if (to) await send('Input.dispatchMouseEvent',{ type:'mouseMoved',button:'left',buttons:1,...point(to) });
      await send('Input.dispatchMouseEvent',{ type:'mouseReleased',button:'left',buttons:0,clickCount:1,...point(to||from) });
    }
  }
  for (const renderer of ['webgl','2d']) {
    const fallback=renderer==='2d';
    await send('Storage.clearDataForOrigin',{ origin:www,storageTypes:'all' });
    await send('Emulation.setEmulatedMedia',{ features:[{
      name:'prefers-reduced-motion',value:fallback && mobile?'no-preference':'reduce',
    }] });
    let disabled;
    if (fallback) {
      disabled=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args) {
          return type.startsWith("webgl")?null:original.call(this,type,...args);
        };`});
    }
    await navigate(www+'/biology/index.html?lang=zh&screen='+width+'&pass='+renderer);
    await wait('document.querySelector("#title")?.innerText==="细胞核" && document.fonts.status==="loaded"',400);
    const checkModel=async name=>{
      if (fallback) assert.equal(await evaluate('document.querySelector("canvas").hasAttribute("data-model")'),false);
      else await wait('document.querySelector("canvas").dataset.model==='+JSON.stringify(name),400);
    };
    await checkModel('cell');
    await paint('Default animal cell');
    if (!fallback) {
      const pointer=()=>evaluate('document.querySelector("#locator path").getAttribute("d")');
      const nucleus=await pointer();
      assert.ok(nucleus);
      const nucleusPoint=await evaluate(`(() => {
        const dot=document.querySelector('#locator circle'), canvas=document.querySelector('canvas');
        return [dot.cx.baseVal.value/canvas.clientWidth,dot.cy.baseVal.value/canvas.clientHeight];
      })()`);
      await item('mitochondria');
      await paint('Highlighted mitochondria');
      assert.notEqual(await pointer(),nucleus);
      await gesture(nucleusPoint);
      assert.equal(await title(),'细胞核','the nucleus marker points at the exposed nucleus');
      await click('#reset');
    }
    await lab('tree');
    assert.equal(await evaluate('document.querySelector("canvas").dataset.renderer'),renderer);
    assert.equal(await evaluate('document.querySelector("details").open'),false);
    assert.equal(await evaluate('document.querySelectorAll("[data-item]").length'),6);
    await paint('Goldfish');
    await gesture(mobile?[.5,.21]:[.173,.56]);
    assert.equal(await title(),'蘑菇');
    await item('plant');
    assert.equal(await title(),'向日葵');
    assert.equal(await evaluate('document.querySelectorAll("#badges .yes").length'),3);
    await click('#scale');
    assert.match(await read('#eyebrow'),/1.5 m/);
    await item('virus');
    await checkModel('virus');
    assert.equal(await title(),'生命边缘');
    assert.match(await read('#eyebrow'),/100 nm/);
    await paint('Virus ruler');
    await gesture([.5,.48],[.77,.5]);
    await click('#mute');
    const count=await evaluate('narration.length');
    await item('bacteria');
    assert.equal(await evaluate('narration.length'),count);
    await click('#mute');
    await click('#listen');
    if (await evaluate('"speechSynthesis" in window'))
      assert.equal(await evaluate('narration.at(-1)[0]'),'zh-CN');

    await lab('cell');
    await checkModel('cell');
    if (!fallback) {
      await click('#section');
      assert.equal(await read('#section'),'看全貌');
    }
    await paint('Animal cell');
    assert.equal(await evaluate('document.querySelectorAll("[data-item]").length'),4);
    await gesture(mobile?[.655,.418]:[.579,.389]);
    assert.equal(await title(),'线粒体');
    await mode('plant');
    await item('chloroplast');
    assert.equal(await title(),'叶绿体');
    await item('vacuole');
    assert.match(await title(),/液泡/);
    await paint('Plant cell');
    if (!mobile) {
      await resize(960);
      await click('[data-lang=en]');
      assert.equal(await title(),'Wall & vacuole');
      await paint('English plant cell at 960px');
      await resize(width);
      await click('[data-lang=zh]');
    }
    await mode('animal');
    assert.equal(await evaluate('document.querySelector("[data-item=chloroplast]")'),null);

    await lab('dna');
    for (const [value,expected] of [[0,'细胞核'],[50,'染色体'],[100,'DNA 双螺旋']]) {
      await evaluate('(()=>{const z=document.querySelector("#zoom");z.value='+value+';z.dispatchEvent(new Event("input"))})()');
      assert.equal(await title(),expected);
      if (value===100) await checkModel('dna');
      if (fallback && mobile && value>0) {
        const coverage=await send('Runtime.evaluate',{expression:'('+zoomCoverage+')()',awaitPromise:true});
        assert.ok(!coverage.exceptionDetails && coverage.result.value>=100,'empty frame while zooming to '+expected);
      }
      await paint(expected);
    }
    await mode('pairs');
    await click('[data-base=A]');
    assert.equal(await title(),'再试一次');
    await paint('Wrong base');
    await gesture(mobile?[.383,.71]:[.45,.779],mobile?[.601,.27]:[.542,.228]);
    assert.equal(await title(),'C + ?');
    for (const base of ['G','C','A']) await click('[data-base="'+base+'"]');
    assert.equal(await title(),'配对成功！');
    await paint('All paired');
    await mode('mixer');
    assert.equal(await evaluate('document.querySelector("#listen").title'),'点一点切换小猫的毛色和耳朵，再把双亲的基因组合起来。');
    // Make both parents homozygous recessive at both loci.
    await click('[data-parent="0"][data-gene=coat]');
    await click('[data-parent="0"][data-gene=ears]');
    await click('#combine');
    assert.equal(await title(),'小猫宝宝');
    assert.match(await read('#badges'),/白毛 bb[\s\S]*折耳 ee/);
    await paint('Kitten');
    await click('[data-lang=en]');
    assert.equal(await title(),'Kitten');
    assert.match(await read('#badges'),/White bb[\s\S]*Folded ee/);
    await click('#listen');
    if (await evaluate('"speechSynthesis" in window'))
      assert.equal(await evaluate('narration.at(-1)[0]'),'en-US');
    assert.ok(await evaluate('localStorage.getItem("lucca-lang")==="en" && document.querySelector("#home").search==="?lang=en"'));
    await paint('English kitten');

    await lab('immune');
    const ready=step=>wait('document.querySelector("#defend[data-step='+step+']:enabled")',400);
    await ready('dock');
    await checkModel('virus');
    await paint('Receptor');
    await gesture(mobile?[.263,.32]:[.33,.31],[.5,.44]);
    for (const step of ['invade','antibody','macrophage']) {
      await ready(step);
      await paint(step);
      await click('#defend');
    }
    await ready('clear');
    assert.equal(await title(),'All clear!');
    await paint('Cleared');
    await click('#defend');
    await ready('dock');
    await click('summary');
    assert.ok(await evaluate('document.querySelector("details").open && document.querySelectorAll("#guide section").length===4'));
    assert.equal(await read('summary'),'Read together');
    assert.equal(await evaluate('document.querySelectorAll("#credits li a").length'),3);
    await paint('Read together');
    await click('[data-lang=zh]');
    assert.equal(await read('summary'),'一起读一读');
    await paint('共读');
    if (!fallback && !mobile) {
      const lost=await evaluate(`(()=>{
        const ext=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
        ext?.loseContext();
        return !!ext;
      })()`);
      if (lost) {
        await wait('document.querySelector("canvas").dataset.renderer==="2d"');
        await click('#defend');
        await ready('invade');
        await paint('Live context loss');
      }
    }
    if (disabled) await send('Page.removeScriptToEvaluateOnNewDocument',disabled);
    console.log('Biology',width,height,renderer,'passed');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',monitor);
}
run(biology,45000).catch(error=>{console.error(error);process.exitCode=1;});
