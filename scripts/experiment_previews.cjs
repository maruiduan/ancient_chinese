// node scripts/experiment_previews.cjs www [experiment_id]
// Use the same camera, lighting, drag models and artwork as the live lessons.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('../tests/e2e/browser.cjs');
const [root, selected] = process.argv.slice(2);

async function capture(id) {
  const viewport = document.querySelector('.viewport[data-model="' + id + '"]');
  const canvas = viewport.querySelector('canvas');
  const output = document.createElement('canvas');
  output.width = 560;
  output.height = 396;
  const ctx = output.getContext('2d', {willReadFrequently:true});
  ctx.imageSmoothingQuality = 'high';
  const frame = window.requestAnimationFrame.bind(window);
  const click = key => document.querySelector('fieldset [name="' + key + '"]').click();

  // Frame the experiment itself without the translated instructions and
  // scoreboards. Keep numbers and units engraved on the apparatus.
  // Logical viewport width, height and the crop's x, y, width.
  const detail = {
    force_cart: [470, 536, 52, 125, 366],
    falling_race: [620, 548, 0, 55, 620],
    ice_steam: [560, 450, 0, 54, 560],
    lens_focus: [560, 500, 0, 60, 560],
    water_pressure: [560, 396, 0, 0, 560],
    rail_brake: [640, 730, 168, 118, 460]
  };
  const flat = viewport.dataset.renderer === 'flat';
  const [w,h,x,y,width] = flat ? detail[id] : [560,396,0,0,560];
  if (flat) {
    const c = canvas.getContext('2d');
    const text = c.fillText.bind(c);
    c.fillText = (label,...args) => {
      if (/^[−\d.]+(?: (?:m\/s|kg|cm|kPa|s))?$/.test(label)) text(label,...args);
    };
  }
  const resize = scale => {
    viewport.style.width = scale*w + 'px';
    viewport.style.height = scale*h + 'px';
  };
  resize(flat ? 2 : .5);
  // Use fixed animation steps so slow software WebGL captures the same
  // raised box and lit lamp. Read during the render frame before GL clears.
  let now = await new Promise(frame);
  window.requestAnimationFrame = callback => frame(() => callback(now));
  // Drain the last callback queued on the native clock before freezing it.
  now = await new Promise(frame);
  if (id === 'coil_crane') { click('power'); click('lift'); }
  if (id === 'motor_dynamo') click('flick');
  if (id === 'screw_jack') click('turn');
  if (id === 'falling_race') click('drop');
  const steps = {coil_crane:9, motor_dynamo:2, screw_jack:11, falling_race:5};
  const count = steps[id] || 0;
  for (let i = 0; i < count; i++) {
    now += 100;
    await new Promise(frame);
  }
  if (!flat) resize(2);
  for (let i = 0; i < 90; i++) {
    await new Promise(frame);
    if (canvas.width !== w*2 || canvas.height !== h*2 || !viewport.isConnected) continue;
    ctx.clearRect(0,0,560,396);
    ctx.drawImage(canvas,2*x,2*y,2*width,2*width*396/560,0,0,560,396);
    const rgba = ctx.getImageData(0,0,560,396).data;
    if (rgba[3] && new Set(new Uint32Array(rgba.buffer)).size > 500) {
      window.requestAnimationFrame = frame;
      return output.toDataURL('image/webp', .91).split(',')[1];
    }
  }
  throw new Error('No rendered frame for ' + id);
}

async function generate(send, _, www, mobile) {
  if (mobile) return;
  const { PHYSICS } = await import('../www/subjects/data/physics.js');
  const ids = PHYSICS.filter(e => e.renderer).map(e => e.id);
  if (!root || path.resolve(root) !== path.resolve(__dirname, '../www') ||
      selected && !ids.includes(selected) || process.argv.length > 4) {
    throw new Error('Usage: node scripts/experiment_previews.cjs www [' + ids.join('|') + ']');
  }
  const { evaluate, wait, navigate } = controls(send);
  const list = selected ? [selected] : ids;
  await send('Emulation.setDeviceMetricsOverride', {width:1360,height:900,deviceScaleFactor:1,mobile:false});
  await navigate(www + '/subjects/index.html?lang=en#physics/' + list[0]);
  for (const id of list) {
    if (id !== list[0]) await evaluate('location.hash="#physics/' + id + '"');
    await wait('document.querySelector(".viewport[data-model=' + id + '] canvas") && document.querySelector("fieldset:enabled")', 600);
    const {result, exceptionDetails} = await send('Runtime.evaluate', {
      expression: '(' + capture + ')(' + JSON.stringify(id) + ')', awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    const bytes = Buffer.from(result.value, 'base64');
    fs.writeFileSync(path.join(root, 'subjects/assets/previews', id + '.webp'), bytes);
    console.log(id, bytes.length);
  }
}

run(generate, 180000)
  .catch(error => { console.error(error); process.exitCode = 1; });
