// node scripts/wave4_previews.cjs www [pulley_system|sound_waves|seed_sprout]
// browser.cjs forces SwiftShader (512px shadow maps, 0.4 transmission scale).
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ids = ['pulley_system', 'sound_waves', 'seed_sprout'];
const [root, selected] = process.argv.slice(2);
if (!root || !fs.existsSync(path.join(root, 'subjects/index.html')) ||
    (selected !== undefined && !ids.includes(selected)) || process.argv.length > 4) {
  throw new Error('Usage: node scripts/wave4_previews.cjs www [' + ids.join('|') + ']');
}

async function capture(id) {
  const viewport = document.querySelector('.viewport[data-model="' + id + '"]');
  function set(name,value) {
    const input = document.querySelector('fieldset [name="'+name+'"]');
    input.value = value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  if (id === 'pulley_system') {
    document.querySelector('[name=tackle4]').click();
    set('lift',56);
    // Keep the universal weight on the crate. The other badge is translated.
    const {Scene} = await import('/shared/three/three.module.js');
    const render = Scene.prototype.onBeforeRender;
    Scene.prototype.onBeforeRender = function (...args) {
      render.apply(this,args);
      this.traverse(o => { if (o.isSprite && o.parent.name !== 'CargoCrate') o.visible=false; });
      Scene.prototype.onBeforeRender = render;
    };
  }
  if (id === 'seed_sprout') set('day',14);
  viewport.style.minHeight = '0';
  if (id === 'sound_waves') {
    // Let the compression front cross the column before supersampling.
    viewport.style.width = '280px';
    viewport.style.height = '198px';
    document.querySelector('[name=sound]').click();
    document.querySelector('[name=fork]').click();
    let last = performance.now(), elapsed = 0;
    while (elapsed < 1.9) {
      const now = await new Promise(requestAnimationFrame);
      elapsed += Math.min(.15, (now-last)/1000);
      last = now;
    }
  }
  viewport.style.width = '1120px';
  viewport.style.height = '792px';
  const canvas = viewport.querySelector('canvas');
  const output = document.createElement('canvas');
  output.width = 560;
  output.height = 396;
  const ctx = output.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  for (let frame = 1; frame <= 120; frame++) {
    await new Promise(requestAnimationFrame);
    if (!viewport.isConnected || !viewport.contains(canvas)) throw new Error('Exhibit changed during capture');
    // Read in the render frame, before WebGL clears the drawing buffer.
    if (frame < 3 || canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) continue;
    ctx.drawImage(canvas, 0, 0, output.width, output.height);
    if (ctx.getImageData(280, 198, 1, 1).data[3]) {
      return output.toDataURL('image/webp', .9).split(',')[1];
    }
  }
  throw new Error('No full-resolution frame for ' + id + ' after 120 frames');
}

const { run, controls } = require('../tests/e2e/browser.cjs');
run(async (send, site, _www, mobile) => {
  if (mobile) return;
  const { evaluate, wait, navigate } = controls(send);
  await send('Emulation.setDeviceMetricsOverride', { width:1320, height:900, deviceScaleFactor:1, mobile:false });
  await navigate(site + '/subjects/index.html?lang=en');
  await wait('document.querySelector("[data-hall]")');
  for (const id of selected ? [selected] : ids) {
    const hall = id === 'seed_sprout' ? 'biology' : 'physics';
    await evaluate('location.hash="#' + hall + '/' + id + '"');
    await wait('document.querySelector(".viewport[data-model=' + id + '] canvas") && document.querySelector("fieldset:enabled")');
    const {result, exceptionDetails} = await send('Runtime.evaluate', {
      expression: '(' + capture + ')(' + JSON.stringify(id) + ')', awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    const bytes = Buffer.from(result.value, 'base64');
    fs.writeFileSync(path.join(root, 'subjects/assets/previews', id + '.webp'), bytes);
    console.log(id, bytes.length);
  }
}, 180000).catch(error => { console.error(error); process.exitCode = 1; });
