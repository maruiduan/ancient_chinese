// node scripts/wave5_previews.cjs www [inclined_plane|buoyancy_tank|optical_prism|circuit_lab_v2]
// browser.cjs forces SwiftShader (512px shadow maps, 0.4 transmission scale).
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ids = ['inclined_plane', 'buoyancy_tank', 'optical_prism', 'circuit_lab_v2'];
const [root, selected] = process.argv.slice(2);
if (!root || !fs.existsSync(path.join(root, 'subjects/index.html')) ||
    (selected !== undefined && !ids.includes(selected)) || process.argv.length > 4) {
  throw new Error('Usage: node scripts/wave5_previews.cjs www [' + ids.join('|') + ']');
}

async function capture(id) {
  const viewport = document.querySelector('.viewport[data-model="' + id + '"]');
  function set(name,value) {
    const input = document.querySelector('fieldset [name="'+name+'"]');
    input.value = value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const frame = window.requestAnimationFrame.bind(window);
  viewport.style.minHeight = '0';
  viewport.style.width = '280px';
  viewport.style.height = '198px';
  if (id === 'optical_prism') set('angle',34);
  if (id === 'circuit_lab_v2') document.querySelector('[name=parallel]').click();
  if (id === 'inclined_plane' || id === 'buoyancy_tank') {
    const tank = id === 'buoyancy_tank';
    // Advance the live scene by the same amount even on slow renderers.
    // Hold the duck's first rebound or the loaded scale during resize.
    let now = await new Promise(frame);
    window.requestAnimationFrame = callback => frame(() => callback(now));
    now = await new Promise(frame);
    document.querySelector(tank ? '[name=duck]' : '[name=pull]').click();
    for (let i = 0; i < (tank ? 6 : 18); i++) {
      now += 150;
      await new Promise(frame);
    }
    if (tank) {
      const {Scene} = await import('/shared/three/three.module.js');
      const render = Scene.prototype.onBeforeRender;
      Scene.prototype.onBeforeRender = function (...args) {
        render.apply(this,args);
        this.traverse(o => { if (o.userData.caption) o.visible=false; });
        Scene.prototype.onBeforeRender = render;
      };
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
  for (let i = 1; i <= 120; i++) {
    await new Promise(frame);
    if (!viewport.isConnected || !viewport.contains(canvas)) throw new Error('Exhibit changed during capture');
    // Read in the render frame, before WebGL clears the drawing buffer.
    if (i < 3 || canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) continue;
    ctx.drawImage(canvas, 0, 0, output.width, output.height);
    if (ctx.getImageData(280, 198, 1, 1).data[3]) {
      window.requestAnimationFrame = frame;
      return output.toDataURL('image/webp', .9).split(',')[1];
    }
  }
  throw new Error('No full-resolution frame for ' + id + ' after 120 frames');
}

const { run, controls } = require('../tests/e2e/browser.cjs');
run(async (send, _site, www, mobile) => {
  if (mobile) return;
  const { evaluate, wait, navigate } = controls(send);
  await send('Emulation.setDeviceMetricsOverride', { width:1320, height:900, deviceScaleFactor:1, mobile:false });
  await navigate(www + '/subjects/index.html?lang=en');
  await wait('document.querySelector("[data-hall]")');
  for (const id of selected ? [selected] : ids) {
    await evaluate('location.hash="#physics/' + id + '"');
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
