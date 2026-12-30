// node scripts/physics_previews.cjs www [magnet_field|gear_train|light_shadows]
// browser.cjs forces SwiftShader (512px shadow maps, 0.4 transmission scale).
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ids = ['magnet_field', 'gear_train', 'light_shadows'];
const [root, selected] = process.argv.slice(2);
if (!root || !fs.existsSync(path.join(root, 'subjects/index.html')) ||
    (selected !== undefined && !ids.includes(selected)) || process.argv.length > 4) {
  throw new Error('Usage: node scripts/physics_previews.cjs www [' + ids.join('|') + ']');
}

async function capture(id) {
  const viewport = document.querySelector('.viewport[data-model="' + id + '"]');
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
    if (frame < 4 || canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) continue;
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
}).catch(error => { console.error(error); process.exitCode = 1; });
