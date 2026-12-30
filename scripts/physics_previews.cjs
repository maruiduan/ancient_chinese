// node scripts/physics_previews.cjs www [magnet_field|gear_train|light_shadows]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('../tests/e2e/browser.cjs');

function capture() {
  const viewport = document.querySelector('.viewport');
  viewport.style.width = '1120px';
  viewport.style.height = '792px';
  const canvas = viewport.querySelector('canvas');
  const output = document.createElement('canvas');
  output.width = 560;
  output.height = 396;
  const ctx = output.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  let frames = 0;
  window.thumbnail = null;
  requestAnimationFrame(function shoot() {
    // Read in the render frame, before WebGL clears the drawing buffer.
    if (canvas.width === 1120 && ++frames >= 4) {
      ctx.drawImage(canvas, 0, 0, output.width, output.height);
      if (ctx.getImageData(280, 198, 1, 1).data[3]) {
        window.thumbnail = output.toDataURL('image/webp', .9).split(',')[1];
        return;
      }
    }
    requestAnimationFrame(shoot);
  });
}

run(async (send, site, www, mobile) => {
  if (mobile) return;
  const { evaluate, wait, navigate } = controls(send);
  await send('Emulation.setDeviceMetricsOverride', { width:1320, height:900, deviceScaleFactor:1, mobile:false });
  await navigate(www + '/subjects/index.html?lang=en');
  await wait('document.querySelector("[data-hall]")');
  for (const id of ['magnet_field', 'gear_train', 'light_shadows']) {
    if (process.argv[3] && process.argv[3] !== id) continue;
    await evaluate('location.hash="#physics/' + id + '"');
    await wait('document.querySelector("fieldset:enabled")');
    await evaluate('(' + capture + ')()');
    await wait('window.thumbnail');
    const bytes = Buffer.from(await evaluate('window.thumbnail'), 'base64');
    fs.writeFileSync(path.resolve(__dirname, '../www/subjects/assets/previews', id + '.webp'), bytes);
    console.log(id, bytes.length);
  }
}).catch(error => { console.error(error); process.exitCode = 1; });
