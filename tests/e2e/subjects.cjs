// node tests/e2e/subjects.cjs www
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

// Runs in Chrome. Measure individual lines so wrapped text and anonymous flex
// items (e.g. the page number) participate without counting parent whitespace.
function layoutIssues(width, height, lang) {
  const issues = new Set();
  const boxes = [];
  const root = document.documentElement;
  if (innerWidth !== width || innerHeight !== height || root.lang !== lang)
    issues.add('unexpected viewport or language ' + [innerWidth, innerHeight, root.lang].join(' '));
  if (root.scrollWidth > innerWidth) issues.add('page width ' + root.scrollWidth);
  const compact = document.querySelector('.viewport:is([data-model=pulley_system],[data-model=sound_waves],[data-model=seed_sprout],[data-model=inclined_plane],[data-model=buoyancy_tank],[data-model=optical_prism],[data-model=circuit_lab_v2]) .readout');
  if (compact) for (const el of [compact, document.querySelector('.hint'), document.querySelector('.bench > p')]) {
    const style = getComputedStyle(el);
    if (el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) > parseFloat(style.lineHeight) + 1)
      issues.add('wrapped text ' + el.textContent);
  }
  function record(el, rect, name, text = false) {
    if (!rect.width || !rect.height) return;
    if (rect.left < -1 || rect.right > innerWidth + 1) issues.add(name + ' outside viewport');
    for (let parent = text ? el : el.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      // A display:contents wrapper has no CSS box to clip its children.
      if (style.display === 'inline' || style.display === 'contents') continue;
      const bounds = parent.getBoundingClientRect();
      const constrain = parent.matches('button,a,label,.frame,.pill,.hint,.pager,.bar,section,details');
      if (((constrain || style.overflowX !== 'visible') &&
           (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) ||
          ((constrain || style.overflowY !== 'visible') &&
           (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1))) {
        issues.add(name + ' clips through ' + (parent.className || parent.localName));
      }
    }
    for (const other of boxes) {
      // A control contains its own text. Canvas overlays deliberately occupy
      // the stage, so only measure their bounds against each other.
      if ((!text && el.contains(other.el)) || (!other.text && other.el.contains(el))) continue;
      const b = other.rect;
      const dx = Math.min(rect.right,b.right) - Math.max(rect.left,b.left);
      const dy = Math.min(rect.bottom,b.bottom) - Math.max(rect.top,b.top);
      if (dx > 1 && dy > 1) issues.add(name + ' overlaps ' + other.name);
    }
    boxes.push({el, rect, name, text});
  }
  const selector = 'header,.bar,nav,a,button,.score,.pager,.filters,small,.star,img,svg,' +
    '.frame,.camera,.pill,.hint,meter,label,input,select,output,aside section,details,summary,.lab span,.warning';
  for (const el of document.querySelectorAll(selector)) {
    if (!el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
    const name = el.id || el.classList[0] || el.name || el.localName;
    record(el, el.getBoundingClientRect(), name);
    if (el.clientWidth && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
      issues.add(name + ' content overflows');
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode, el = node.parentElement;
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    if (!node.data.trim() || el.closest('select') || getComputedStyle(el).visibility !== 'visible') continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) record(el, rect, node.data.trim().slice(0,35), true);
  }
  return [...issues];
}

async function checkOrbit(send, evaluate, wait, hash) {
  // Let the model settle so its own animation cannot pass the drag check.
  const { x, y, step } = await evaluate(`(() => {
    savedCanvas.scrollIntoView({block:'center', behavior:'instant'});
    const rect = savedCanvas.getBoundingClientRect();
    let previous, stable = 0;
    window.stillFrame = null;
    requestAnimationFrame(function settle() {
      const frame = sample();
      stable = frame && frame === previous ? stable + 1 : 0;
      previous = frame;
      if (stable >= 4) window.stillFrame = frame;
      else requestAnimationFrame(settle);
    });
    return {x:rect.left+rect.width*.18, y:rect.top+rect.height*.17, step:rect.width*.04};
  })()`);
  await wait('window.stillFrame');
  const mouse = (type, i) => send('Input.dispatchMouseEvent', {
    type, x:x+i*step, y, button:'left', buttons:type === 'mouseReleased' ? 0 : 1,
    clickCount:type === 'mouseMoved' ? 0 : 1,
  });
  await mouse('mousePressed', 0);
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', i);
  await mouse('mouseReleased', 6);
  await evaluate(`window.afterDrag = null;
    requestAnimationFrame(() => requestAnimationFrame(() => window.afterDrag = sample()))`);
  await wait('window.afterDrag');
  assert.notEqual(await evaluate('afterDrag'), await evaluate('stillFrame'), 'OrbitControls drag ' + hash);
}

async function dragObject(send,evaluate,from,to,touch=false) {
  const rect=await evaluate(`(()=>{
    savedCanvas.scrollIntoView({block:'center',behavior:'instant'});
    const {x,y,width,height}=savedCanvas.getBoundingClientRect();
    return {x,y,width,height};
  })()`);
  for(const [type,f] of [['mousePressed',0],['mouseMoved',.5],['mouseMoved',1],['mouseReleased',1]]) {
    const x=rect.x+rect.width*(from[0]+(to[0]-from[0])*f);
    const y=rect.y+rect.height*(from[1]+(to[1]-from[1])*f);
    if(touch) {
      const phase={mousePressed:'touchStart',mouseMoved:'touchMove',mouseReleased:'touchEnd'};
      await send('Input.dispatchTouchEvent',{type:phase[type],touchPoints:type==='mouseReleased'?[]:[{x,y}]});
    } else await send('Input.dispatchMouseEvent',{
      type,button:'left',buttons:type==='mouseReleased'?0:1,x,y
    });
  }
}

// Observe the camera actually used for the frame, including its current
// orbit and zoom. Project mesh vertices, excluding invisible touch helpers,
// so a larger plinth or a label can't pass a framing assertion.
async function watchStage() {
  const T=await import('/shared/three/three.module.js');
  const previous=T.Scene.prototype.onBeforeRender;
  const size=new T.Vector2(), direction=new T.Vector3();
  T.Scene.prototype.onBeforeRender=function(renderer,scene,camera,...rest) {
    previous.call(this,renderer,scene,camera,...rest);
    if(!camera.isPerspectiveCamera || !scene.background?.isColor) return;
    window.stageSized=()=>{
      const {x,y}=renderer.getSize(size);
      return x===renderer.domElement.clientWidth && y===renderer.domElement.clientHeight;
    };
    window.stageIsWarm=scene.background.r>.6 && scene.background.r>scene.background.b;
    window.viewDirection=camera.getWorldDirection(direction);
    window.part=name=>scene.getObjectByName(name);
    window.projected=(...names)=>{
      const p=new T.Vector3(), box=new T.Box2();
      const parts=names.length ? names.map(name=>scene.getObjectByName(name)) : [scene];
      for(const part of parts) part.traverseVisible(mesh=>{
        if(!mesh.isMesh || !mesh.material.visible || mesh.material.isShadowMaterial || mesh.isInstancedMesh) return;
        const pos=mesh.geometry.attributes.position;
        for(let i=0;i<pos.count;i++) {
          p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).project(camera);
          box.expandByPoint(p);
        }
      });
      return {width:(box.max.x-box.min.x)/2,height:(box.max.y-box.min.y)/2,
        center:[.5+(box.min.x+box.max.x)/4,.5-(box.min.y+box.max.y)/4]};
    };
  };
}

async function subjects(send, guwen, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  // The stage caps simulation time per frame. Give software WebGL enough
  // frames for multi-second animations even on a busy CI runner.
  async function waitAnimation(condition) {
    const deadline=Date.now()+60000;
    while(Date.now()<deadline && !await evaluate(condition)) {
      await send('Runtime.evaluate',{expression:'new Promise(resolve=>requestAnimationFrame(resolve))',awaitPromise:true});
    }
    await wait(condition);
  }
  const resize = (width, height) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: true,
  });
  const original = mobile ? [390,844] : [1180,820];
  const lang = mobile ? 'en' : 'zh-CN';
  const local = (zh,en) => lang === 'en' ? en : zh;
  async function audit(view, narrow = false) {
    const sizes = [[390,844],[430,932],[820,1180],[1180,820]];
    if (narrow) sizes.unshift([320,760]);
    for (const size of sizes) {
      await resize(...size);
      const problems = await evaluate(`(${layoutIssues})(${size[0]},${size[1]},"${lang}")`);
      assert.deepEqual(problems, [], [view, lang, size.join('x')].join(' '));
    }
    await resize(...original);
  }
  await resize(...original);
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await navigate(www + '/subjects/index.html?lang=' + (mobile ? 'en' : 'zh'));
  await wait('document.querySelector(".menu-title a")');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),local('基础物理','Basic Physics'));
  assert.equal(await evaluate('document.querySelectorAll(".card").length'),24);
  await evaluate(`window.addEventListener('securitypolicyviolation', e =>
    console.error('CSP', e.effectiveDirective, e.blockedURI))`);
  await send('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  let stars = 0;
  const { HALLS } = await import('../../www/subjects/data/halls.js');
  const halls = HALLS.filter(h => h.available);
  assert.equal(halls.find(h=>h.id==='physics').exhibits.length,24);
  const totalExhibits = halls.reduce((total,h) => total + h.exhibits.length, 0);
  for(const route of ['physics/doppler_siren','physics/newton_cradle','physics/eye_lens_focus',
    'chemistry/density_rainbow','chemistry/lemon_battery']) {
    await evaluate('location.hash='+JSON.stringify(route));
    await wait('location.hash==="#'+route.split('/')[0]+'" && document.querySelector(".card")');
  }
  await evaluate("location.hash='tree'");
  await wait('document.querySelector("[data-hall]")');
  await audit('#tree');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".hall-card"), a => a.dataset.hall)'),
    ['physics','chemistry','biology']);
  assert(await evaluate(`[...document.querySelectorAll(".hall-card")].every(a=>
    a.getBoundingClientRect().bottom<=innerHeight && a.querySelector('svg'))`));
  assert.equal(await evaluate('document.querySelector("[data-hall=biology] h2").textContent'), local('植物生长','Plant Growth'));
  if (mobile) {
    assert.equal(await evaluate('document.querySelector("[data-hall=biology] p").textContent'), 'How seeds sprout');
    assert(await evaluate(`[...document.querySelectorAll(".hall-card")].every(card=>{
      const style=getComputedStyle(card);
      return style.borderTopColor===style.borderRightColor && style.borderLeftColor===style.color;
    })`));
  }
  for (const {id:hall, rooms, exhibits} of halls) {
    const hallCount = exhibits.length;
    await click('[data-hall="' + hall + '"]');
    await wait('document.querySelectorAll(".card").length === ' + hallCount);
    // Ask Chrome to fetch the previews beyond its lazy-loading threshold.
    await evaluate('document.querySelectorAll(".card img").forEach(img=>img.loading="eager")');
    await wait('[...document.querySelectorAll(".card img")].every(img=>img.complete)');
    assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".card img"),img=>img.naturalWidth)'),
      Array(hallCount).fill(560), hall + ' live stage previews');
    assert.ok(await evaluate(`[...document.querySelectorAll('.card img')].every(img=>{
      const ctx=document.createElement('canvas').getContext('2d');
      ctx.drawImage(img,0,0,48,32);
      const pixels=new Uint32Array(ctx.getImageData(0,0,48,32).data.buffer);
      return img.naturalHeight===396 && new Set(pixels).size>150;
    })`), hall + ' thumbnails contain rendered scenes');
    await audit('#' + hall);
    assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("[data-room]"), b => b.dataset.room)'),
      ['', ...rooms.map(room => room.id)]);
    for (const {id:filter} of rooms) {
      await click('[data-room="' + filter + '"]');
      assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".card"), a=>a.hash)'),
        exhibits.filter(e => e.room === filter).map(e => '#' + hall + '/' + e.id));
      await audit('#' + hall + '/' + filter);
    }
    if (hall==='physics') {
      await click('[data-room="circuits"]');
      assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".card"), a=>a.hash)'), ['#physics/circuit_board','#physics/magnet_field','#physics/circuit_lab_v2','#physics/coil_crane','#physics/motor_dynamo']);
    }
    await click('[data-room=""]');
    if (!stars) assert.deepEqual(await evaluate(`performance.getEntriesByType('resource')
      .filter(r => /[.]glb|cannon-es|stage[.]js|three[.]module/.test(r.name)).map(r => r.name)`), []);

    const ids = await evaluate('Array.from(document.querySelectorAll(".card"), a => a.hash)');
    if (hall==='physics') {
      const {exceptionDetails}=await send('Runtime.evaluate',{expression:'('+watchStage+')()',awaitPromise:true});
      assert(!exceptionDetails,exceptionDetails?.exception?.description);
    }
    for (const hash of ids) {
      console.log('Checking',hash);
      await evaluate('window.projected = window.stageSized = window.viewDirection = null');
      await click('a[href="' + hash + '"]');
      await wait('document.querySelector("fieldset:enabled") && document.querySelector("canvas")');
      await evaluate(`(() => {
        window.savedCanvas = document.querySelector('canvas');
        const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
        window.sample = () => {
          ctx.drawImage(savedCanvas,0,0,96,72);
          const pixels = new Uint32Array(ctx.getImageData(0,0,96,72).data.buffer);
          return new Set(pixels).size > 10 && pixels.reduce((a,b)=>Math.imul(a^b,16777619),1);
        };
        window.beforeFrame = null;
        requestAnimationFrame(()=>window.beforeFrame = sample());
      })()`);
      const {id,renderer}=exhibits.find(e=>hash.endsWith('/'+e.id));
      const flat=renderer==='flat';
      await wait('beforeFrame && savedCanvas.getContext("'+(flat?'2d':'webgl2')+'")');
      await audit(hash);
      // The two phone sizes have nearly identical aspect ratios. Wait for
      // ResizeObserver to restore both logical dimensions before picking.
      if (flat) await wait('Math.abs(savedCanvas.width-savedCanvas.clientWidth)<=1 && Math.abs(savedCanvas.height-savedCanvas.clientHeight)<=1');
      else await wait('window.projected && stageSized()');
      if (/gear_train|magnet_field/.test(hash)) assert.ok(await evaluate('viewDirection.y < -.9999'), hash+' opens directly overhead');
      const center=name=>evaluate('projected('+JSON.stringify(name)+').center');
      const beakerHeight=hash.endsWith('chem_lab') && await evaluate('projected("BeakerGlass").height');
      const wave4=/pulley_system|sound_waves|seed_sprout/.test(hash);
      const wave5=/inclined_plane|buoyancy_tank|optical_prism|circuit_lab_v2/.test(hash);
      const workshop=wave4 || wave5 || /magnet_field|gear_train|light_shadows/.test(hash);
      if(renderer) {
        assert.ok(await evaluate('savedCanvas.width<=savedCanvas.clientWidth+1 && savedCanvas.height<=savedCanvas.clientHeight+1'));
        if(!flat) {
          assert.ok(await evaluate('stageIsWarm'));
          const {width,height}=await evaluate('projected()');
          assert.ok(width>.6 && width<1 && height>.52 && height<1,hash+' working size '+[width,height]);
        }
        await require('./physics.cjs').interact(send,id,mobile);
      } else if(mobile || workshop) {
        assert.ok(await evaluate('savedCanvas.width<=savedCanvas.clientWidth && savedCanvas.height<=savedCanvas.clientHeight'),
          hash+' software drawing buffer exceeds the viewport');
        const subjects={
          prism_rainbow:['FlashlightGroup','PrismGroup','ScreenGroup'],
          marble_coaster:['Handle_0','Marble','FinishGate','FinishFlag'],
          lever_balance:['LeverBeam','FulcrumGroup'],
          circuit_board:['BatteryPack','KnifeSwitch','BulbGlass_0','BulbGlass_1','Post_0_2','Post_1_2'],
          pulley_hoist:['TopBeam','Post_-165','Post_165','CargoCrate','PullHandle'],
          buoyancy_tank:['WaterTank','SpecimenTray','Obj_wood','Obj_iron'],
          inclined_plane:['Ramp','Protractor','SlidingFoot'],
          optical_prism:['CrystalPrism','WhiteScreen','BenchLamp','ConvexLens'],
          circuit_lab_v2:['CellHolder','BrassSwitch','Socket1','Socket2'],
          magnet_field:['MagnetA','MagnetB','Compass0','Compass1','Clip0','Clip1','Clip2'],
          gear_train:['AxleA','AxleB'],
          light_shadows:['ScreenFrame','LampStand','Cat'],
          pulley_system:['Gantry','CargoCrate','ForceGauge'],
          sound_waves:['Soundbox','TuningFork'],
          seed_sprout:['Terrarium','LampArm','WateringCan'],
          flame_colors:['SaltTray','WireLoop','BellJar','BunsenBurner'],
          chem_lab:['BeakerGroup','ReagentShelf']
        };
        const names=subjects[hash.split('/')[1]];
        // The plank starts level. Measure after the heavier end dips, even
        // if SwiftShader has only delivered a few frames during the audit.
        if(hash.endsWith('lever_balance')) {
          await waitAnimation('projected("Weight_4kg").center[1]-projected("Weight_1kg").center[1]>.14');
        }
        const checkFit=async()=>{
          const {width,height,center:[x,y]}=await evaluate('projected(...'+JSON.stringify(names)+')');
          assert.ok(width>(wave4 || wave5 ? .70 : workshop ? .68 : .65) && width<.85 && height>.25,hash+' size '+[width,height]);
          assert.ok(x-width/2>.03 && x+width/2<.97 && y-height/2>.13 && y+height/2<.85,
            hash+' framing '+[x,y,width,height]);
          if(workshop) {
            // Include the bench, rail ends and field lines in the clearance
            // check, but keep the size check specific to the working parts.
            const gaps=await evaluate(`(()=>{
              const canvas=savedCanvas.getBoundingClientRect();
              const {width,height,center:[x,y]}=projected();
              return [(x-width/2)*canvas.width,(1-x-width/2)*canvas.width,
                canvas.top+(y-height/2)*canvas.height-document.querySelector('.pill').getBoundingClientRect().bottom,
                document.querySelector('.camera').getBoundingClientRect().top-canvas.top-(y+height/2)*canvas.height];
            })()`);
            assert.ok(Math.min(...gaps)>=4,hash+' bench clearance in px (left, right, top, bottom) '+gaps);
          }
        };
        await checkFit();
        if(workshop) {
          for(const size of [[390,844],[820,1180],[1180,820],[1366,768]]) {
            if(size[0]===original[0]) continue;
            await resize(...size);
            await wait('stageSized()');
            await checkFit();
          }
          await resize(...original);
          await wait('stageSized()');
        }
      }
      if (/pulley_hoist|chem_lab/.test(hash)) {
        await checkOrbit(send, evaluate, wait, hash);
        await click('#reset');
        await evaluate('window.beforeFrame = null; requestAnimationFrame(() => window.beforeFrame = sample())');
        await wait('beforeFrame');
      }
      const cannon = 'performance.getEntriesByType("resource").filter(e=>e.name.endsWith("/cannon-es.js")).length';
      if (hash.endsWith('prism_rainbow')) {
        assert.equal(await evaluate(cannon),0);
        const angle=await evaluate('Number(savedCanvas.dataset.angle)');
        await dragObject(send,evaluate,[.5,.44],[.38,.44]);
        await wait('Number(savedCanvas.dataset.angle)<'+angle);
      }
      if (hash.endsWith('marble_coaster')) {
        assert.equal(await evaluate(cannon),1);
        const start=await evaluate('Number(savedCanvas.dataset.marbleX)');
        assert.ok(Math.abs(start+2.2)<.01);
        const handle=await center('HandleRing_1');
        await dragObject(send,evaluate,handle,[handle[0],handle[1]+.09],mobile);
        await wait('Number(savedCanvas.dataset.heights.split(",")[1])<1.2');
        await click('[name=release]');
        await wait('Number(savedCanvas.dataset.marbleX)>'+ (start+.25));
      }
      if (hash.endsWith('lever_balance')) {
        await wait('document.querySelector(".readout").textContent.includes("4kg×3 = 12")');
        await dragObject(send,evaluate,await center('FulcrumHandle'),[.59,.6],mobile);
        await wait('document.querySelector(".readout").textContent.includes("4kg×4 = 16")');
        await click('[name=reset]');
        await wait('document.querySelector(".readout").textContent.includes("4kg×3 = 12")');
        await click('[name=balance]');
        await wait('/平衡啦|Balanced/.test(document.querySelector(".hint").textContent)');
      }
      if (hash.endsWith('circuit_board')) {
        const current = amps => wait('document.querySelector(".readout").textContent.endsWith("· '+amps+' A")');
        await current(0);
        const blade=await center('SwitchBase');
        await dragObject(send,evaluate,blade,blade);
        await current(.25);
        const bulb=await center('BulbGlass_0');
        await dragObject(send,evaluate,bulb,[.63,.46]);
        await current(0);
        await click('[name=parallel]');
        await current(.5);
        const parked=await center('BulbGlass_0');
        await dragObject(send,evaluate,parked,parked);
        await current(1);
        await dragObject(send,evaluate,bulb,await center('Post_1_1'),mobile);
        await current(.25);
        await click('[name=short]');
        await wait('/短路啦|Short circuit/.test(document.querySelector(".readout.danger")?.textContent)');
        await click('[name=power]');
        await current(0);
        assert.equal(await evaluate('!!document.querySelector(".danger")'),false);
      }
      const readout='document.querySelector(".readout").textContent';
      const hud=(text,hint)=>wait(readout+'==='+JSON.stringify(text)+
        ' && document.querySelector(".hint").textContent==='+JSON.stringify(hint));
      const tapPart=async name=>{
        const p=await center(name);
        await dragObject(send,evaluate,p,p,mobile);
      };
      const checkButton=async (name,pressed,label)=>{
        assert.deepEqual(await evaluate(`(()=>{
          const button=document.querySelector('button[name="${name}"]');
          return [button.ariaPressed,button.textContent];
        })()`),[String(pressed),label],name);
      };
      const checkRange=async (name,value,unit='%')=>{
        assert.deepEqual(await evaluate(`(()=>{
          const slider=document.querySelector('input[name="${name}"]');
          return [slider.valueAsNumber,slider.nextElementSibling.value];
        })()`),[value,value+unit],name);
      };
      const select = (name,value) => evaluate(`(()=>{
        const el=document.querySelector('select[name="${name}"]');
        el.value="${value}";
        el.dispatchEvent(new Event('input',{bubbles:true}));
      })()`);
      const slide = (name,value) => evaluate(`(()=>{
        const input=document.querySelector('input[name="${name}"]');
        input.value=${value};
        input.dispatchEvent(new Event('input',{bubbles:true}));
      })()`);
      if(hash.endsWith('pulley_system')) {
        const modes=['fixed','movable','tackle2','tackle4'];
        const checkMode=async mode=>assert.deepEqual(
          await evaluate('Array.from(document.querySelectorAll("fieldset button[aria-pressed]"),b=>[b.name,b.ariaPressed])'),
          modes.map(name=>[name,String(name===mode)]));
        assert.equal(await evaluate('document.querySelectorAll("fieldset select").length'),0);
        await checkMode('fixed');
        await hud(local('12 N · 绳 0.00 m · 高 0.00 m','12 N · Rope 0.00 m · Lift 0.00 m'),local('1× 力','1× force'));
        const grip=await center('PullHandle');
        await dragObject(send,evaluate,grip,[grip[0],grip[1]+.11],mobile);
        await wait('/12 N.*1[.]00 m.*1[.]00 m/.test('+readout+')');
        await checkRange('lift',100,' cm');
        const fixed=await evaluate('part("CoilSpring").scale.y');
        await click('[name=movable]');
        await checkMode('movable');
        await hud(local('6 N · 绳 2.00 m · 高 1.00 m','6 N · Rope 2.00 m · Lift 1.00 m'),local('半力·2×绳','½ force · 2× rope'));
        const movable=await evaluate('part("CoilSpring").scale.y');
        assert(movable<fixed);
        await slide('lift',0);
        await wait('/6 N.*0[.]00 m/.test('+readout+')');
        const low=await center('PullHandle');
        await dragObject(send,evaluate,low,[low[0],low[1]-.16],mobile);
        await wait('document.querySelector("[name=lift]").valueAsNumber>50');
        await click('[name=tackle2]');
        await checkMode('tackle2');
        await slide('lift',50);
        await wait('/6 N.*1[.]00 m.*0[.]50 m/.test('+readout+') && part("UpperA").visible');
        await click('[name=tackle4]');
        await checkMode('tackle4');
        await hud(local('3 N · 绳 2.00 m · 高 0.50 m','3 N · Rope 2.00 m · Lift 0.50 m'),local('¼力·4×绳','¼ force · 4× rope'));
        assert(await evaluate('part("LowerB").visible && part("CoilSpring").scale.y<'+movable));
        await click('[name=fixed]');
        await checkMode('fixed');
        await checkRange('lift',50,' cm');
        await click('[name=tackle4]');
        await click('[name=reset]');
        await checkMode('fixed');
        await checkRange('lift',0,' cm');
        await wait('/12 N.*0[.]00 m/.test('+readout+') && !part("RunningBlock").visible');
      }
      if(hash.endsWith('sound_waves')) {
        const checkSound=enabled=>checkButton('sound',enabled,local('声音','Sound'));
        const hint=local('短弦=高音','Short = High');
        const idle=local('点弦 / 音叉','Tap string / fork');
        await checkSound(true);
        await hud(idle,hint);
        if(mobile) {
          const tine=await center('TineR');
          await dragObject(send,evaluate,tine,[tine[0]-.18,tine[1]],true);
          assert.equal(await evaluate('document.querySelector("[name=fork]").ariaPressed'),'false');
        }
        for(const [i,hz] of [262,330,392,523].entries()) {
          await tapPart('String'+(i+1));
          await hud(['C4','E4','G4','C5'][i]+' · '+hz+' Hz · '+local('慢波','Slow'),hint);
        }
        await click('[name=sound]');
        await checkSound(false);
        for(const [i,note] of ['C4','E4','G4','C5'].entries()) {
          await click('[name=pluck'+(i+1)+']');
          await wait(readout+'.includes("'+note+'")');
        }
        await tapPart('TineR');
        await hud('A4 · 440 Hz · '+local('音叉','Fork'),hint);
        assert.equal(await evaluate('document.querySelector("[name=fork]").ariaPressed'),'true');
        await click('[name=sound]');
        await checkSound(true);
        const t=await evaluate('part("TineR").rotation.z');
        await wait('part("TineR").rotation.z!=='+t);
        await click('[name=fork]');
        await wait('!part("TineR").rotation.z && document.querySelector("[name=fork]").ariaPressed==="false"');
        await hud(idle,hint);
        await click('[name=fork]');
      }
      if(hash.endsWith('seed_sprout')) {
        const oxygen='part("OxygenBubbles").visible';
        const day='document.querySelector("[name=day]").valueAsNumber';
        const checkPlay=playing=>checkButton('play',playing,playing?local('暂停','Pause'):local('延时播放','Play time-lapse'));
        assert(await evaluate(day+'===1 && !part("Stem").visible && !'+oxygen));
        await hud(local('第 1 天 · 阳 80% · 水 80%','Day 1 · Sun 80% · Water 80%'),local('喝水','Soak'));
        const bean=await center('Bean');
        await dragObject(send,evaluate,bean,[bean[0]+.2,bean[1]],mobile);
        await checkPlay(false);
        await tapPart('Bean');
        await checkPlay(true);
        await waitAnimation(day+'>1 && part("PrimaryRoot").visible');
        await tapPart('Terrarium');
        await checkPlay(false);
        await checkRange('day',await evaluate(day),local(' 天',' d'));
        await slide('day',6);
        await wait('part("Stem").visible && part("LateralRoot0").visible && !'+oxygen);
        await slide('day',7);
        await wait(oxygen+' && '+readout+'.includes("O₂")');
        await slide('day',14);
        await wait('part("Leaf4").visible && '+oxygen);
        const y=await evaluate('part("Oxygen0").position.y');
        await wait('part("Oxygen0").position.y!=='+y);
        const lit=await evaluate('part("SunBulb").material.emissiveIntensity');
        const damp=await evaluate('part("Topsoil").children[0].material.color.r');
        await tapPart('SunBulb');
        await checkRange('sunlight',100);
        await wait('part("SunBulb").material.emissiveIntensity>'+lit);
        await tapPart('SunBulb');
        await checkRange('sunlight',0);
        await hud(local('第 14 天 · 阳 0% · 水 80% · 缺光','Day 14 · Sun 0% · Water 80% · No sun'),local('缺光','Dark'));
        assert(await evaluate('!'+oxygen+' && !part("Sunbeams").visible'));
        await tapPart('SunBulb');
        await checkRange('sunlight',80);
        await wait(oxygen+' && part("Sunbeams").visible');
        await tapPart('WateringCan');
        await checkRange('water',100);
        await wait('part("Topsoil").children[0].material.color.r<'+damp);
        await tapPart('WateringCan');
        await checkRange('water',0);
        await hud(local('第 14 天 · 阳 80% · 水 0% · 缺水','Day 14 · Sun 80% · Water 0% · No water'),local('缺水','Dry'));
        assert(await evaluate('!'+oxygen+' && !part("WaterDrops").visible && !part("PrimaryRoot").visible'));
        await tapPart('WateringCan');
        await checkRange('water',80);
        await hud(local('第 14 天 · 阳 80% · 水 80% · 吐 O₂','Day 14 · Sun 80% · Water 80% · O₂!'),local('吐 O₂','O₂'));
        assert(await evaluate(oxygen+' && part("WaterDrops").visible'));
        await slide('sunlight',100);
        await slide('water',0);
        await hud(local('第 14 天 · 阳 100% · 水 0% · 缺水','Day 14 · Sun 100% · Water 0% · No water'),local('缺水','Dry'));
        await audit(hash+' dry',true);
        await click('[name=reset]');
        await wait(day+'===1 && part("WaterDrops").visible && !'+oxygen);
        await slide('day',13);
        await click('[name=play]');
        await waitAnimation(day+'===14 && document.querySelector("[name=play]").ariaPressed==="false" && '+oxygen);
        await click('[name=reset]');
      }
      if(hash.endsWith('magnet_field')) {
        assert.ok(await evaluate('part("Field").visible && part("FieldLines").geometry.drawRange.count>0'));
        await dragObject(send,evaluate,await center('Clip0'),await center('PoleAS'),mobile);
        await wait('/吸住|Stuck/.test(document.querySelector(".hint").textContent)');
        await dragObject(send,evaluate,await center('Compass1'),await center('PoleBN'),mobile);
        await wait('Math.abs(part("Compass1").position.x-1.71)>.35');
        for(const [key,name] of [['clips','Clip0'],['compasses','Compass1'],['field','Field']]) {
          await click('[name='+key+']');
          await wait('!part("'+name+'").visible');
        }
        await click('[name=reset]');
        await wait('part("Compass1").visible && part("Clip0").visible && part("Field").visible');
        const a=await center('MagnetA');
        const gap='(part("MagnetB").position.x-part("MagnetA").position.x)';
        await dragObject(send,evaluate,a,[a[0]+.08,a[1]],mobile);
        await waitAnimation(gap+'<2.14');
        await click('[name=flip]');
        await waitAnimation(gap+'>2.95 && part("PoleBN").position.x>0');
        await wait('/相斥|repel/.test('+readout+')');
        await click('[name=reset]');
        await wait('part("PoleBN").position.x<0');
        const b=await center('MagnetB');
        await dragObject(send,evaluate,b,[b[0]-.085,b[1]],mobile);
        await waitAnimation(gap+'<2.14 && part("MagnetB").position.x<1.2');
      }
      if(hash.endsWith('gear_train')) {
        const [x,y]=await center('GearA');
        await dragObject(send,evaluate,[x+.12,y],[x,y-.14],mobile);
        await wait('part("GearA").rotation.y>1 && part("GearB").rotation.y< -1');
        const turns=await evaluate(readout+'.match(/[0-9]+[.][0-9]+/g).map(Number)');
        assert.ok(Math.abs(turns[0]*2-turns[1])<.02,'B turns twice for each turn of A');
        await click('[name=idler]');
        await select('driver','8');
        await select('driven','24');
        await click('[name=auto]');
        await waitAnimation('part("GearA").rotation.y<-.4 && part("GearB").rotation.y<-.1 && part("GearMiddle").rotation.y>.7');
        await click('[name=auto]');
        assert.ok(await evaluate('part("AxleMiddle").visible && part("GearA8").visible && part("GearB24").visible'));
        await wait('document.querySelector(".hint").textContent.includes("3 ∶ 1")');
        await audit(hash+' with idler');
        await click('[name=reset]');
        await wait('!part("AxleMiddle").visible && part("GearA16").visible && part("GearB8").visible');
      }
      if(hash.endsWith('light_shadows')) {
        const head=await center('LampHead');
        const initial=await evaluate('projected("ShadowCat")');
        await dragObject(send,evaluate,head,[head[0]+.08,head[1]-.12],mobile);
        await wait('part("LampStand").position.z<1.35 && part("LampHead").position.y>1.3');
        assert.ok(await evaluate('projected("ShadowCat").width')>initial.width,'closer lamp enlarges the silhouette');
        await click('[name=noon]');
        await waitAnimation('part("LampHead").position.y>2.31');
        assert.ok(await evaluate('projected("ShadowCat").height')<initial.height*.78,'short noon shadow');
        await click('[name=evening]');
        await waitAnimation('part("LampStand").position.x>1.54');
        assert.ok(initial.center[0]>.5 && await evaluate('projected("ShadowCat").center[0]')<.5,'evening reverses shadow');
        for(const figure of ['Robot','Pine']) {
          await select('figure',figure);
          await wait('part("Shadow'+figure+'").visible && !part("Cat").visible && !part("ShadowCat").visible');
        }
        await click('[name=reset]');
        await wait('part("Cat").visible && part("ShadowCat").visible && part("LampStand").position.x< -1.54');
      }
      if (hash.endsWith('pulley_hoist')) {
        // Start just outside the brass, where a near miss used to orbit the camera.
        await dragObject(send,evaluate,mobile?[.562,.402]:[.55,.38],[.56,.70],mobile);
        await wait('/10 N.*1[.]00 m/.test('+readout+')');
        await click('[name=double]');
        await wait('/5 N.*0[.]00 m.*0[.]00 m/.test('+readout+')');
        await dragObject(send,evaluate,mobile?[.617,.402]:[.595,.38],[.60,.79],mobile);
        await wait('/5 N.*2[.]00 m.*1[.]00 m/.test('+readout+')');
        await click('[name=lower]');
        await waitAnimation('/5 N.*0[.]00 m.*0[.]00 m/.test('+readout+')');
        await click('[name=pull]');
        await waitAnimation('/5 N.*1[.]00 m.*0[.]50 m/.test('+readout+')');
      }
      if (wave5) {
        const {question,tryPrompt}=exhibits.find(e=>hash.endsWith(e.id));
        const language=mobile?'en':'zh';
        assert(await evaluate('stageIsWarm && !document.querySelector("details").open'),hash);
        if(mobile) assert(await evaluate('savedCanvas.clientHeight >= innerHeight*.6'),hash);
        // Headless Chrome need not have any OS voices. Observe exactly what
        // the exhibit requests, including nested SVG taps and cancellation.
        await evaluate(`window.speechLog=[];
          Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
            speak(u){ speechLog.push([u.text,u.lang]); }, cancel(){ speechLog.push('cancel'); }
          }});
          Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,
            value:class { constructor(text){ this.text=text; } }});
          document.querySelector('#listen path').dispatchEvent(new MouseEvent('click',{bubbles:true}));`);
        assert.deepEqual(await evaluate('speechLog'),[[question[language]+' '+tryPrompt[language],local('zh-CN','en-US')]]);
      }
      if (hash.endsWith('buoyancy_tank')) {
        await dragObject(send,evaluate,await center('Obj_wood'),await center('WaterTank'),mobile);
        await waitAnimation('/[+]34 mL/.test('+readout+') && part("Obj_wood").position.x<0');
        await checkButton('wood',true,local('木块','Wood'));
        await tapPart('Obj_iron');
        await waitAnimation('part("Obj_iron").position.y<.52 && part("GravityArrow").scale.y>part("BuoyancyArrow").scale.y');
        await click('[name=ice]');
        await waitAnimation('/[+]73 mL/.test('+readout+')');
        await tapPart('Obj_duck');
        await waitAnimation('part("Ripple").visible && part("Bubbles").visible');
        await click('[name=clay_ball]');
        await waitAnimation('part("Obj_clay_ball").position.y<.57 && /24 mL.*0[.]40 > .*0[.]24 N/.test('+readout+')');
        const level=await evaluate('part("WaterSurface").position.y');
        await click('[name=clay_boat]');
        await waitAnimation('/41 mL.*0[.]40 = .*0[.]40 N/.test('+readout+')');
        assert(await evaluate('part("WaterSurface").position.y>'+level+' && part("Obj_clay_boat").position.y>1.95'));
        await click('[name=salt]');
        await waitAnimation('/33 mL.*0[.]40 = .*0[.]40 N/.test('+readout+')');
        await click('[name=tray]');
        await wait('!part("GravityArrow").parent.visible && '+readout+'.includes("1250 mL")');
      }
      if (hash.endsWith('inclined_plane')) {
        const handle=await center('RampGrip');
        await dragObject(send,evaluate,handle,[handle[0],handle[1]+.14],mobile);
        await wait('Number(savedCanvas.dataset.angle)<28');
        await checkRange('angle',await evaluate('Number(savedCanvas.dataset.angle)'),'°');
        await slide('angle',25);
        await click('[name=sandpaper]');
        await tapPart('WeightedBlock');
        await wait('/0[.]65.*(静止|Stuck)/.test('+readout+')');
        await click('[name=ice]');
        await waitAnimation('part("WeightedBlock").position.x<1');
        await click('[name=wood]');
        await slide('angle',50);
        await click('[name=pull]');
        await waitAnimation('part("SpringScale").visible && part("WeightedBlock").position.x>3.3');
        const force=await evaluate('parseFloat('+readout+'.split(" ").at(-2))');
        await slide('angle',10);
        await wait('parseFloat('+readout+'.split(" ").at(-2))<'+force);
        await checkRange('angle',10,'°');
        await click('[name=release]');
        await wait('!part("SpringScale").visible && part("WeightedBlock").position.x>4');
      }
      if (hash.endsWith('optical_prism')) {
        const prism=await center('PrismGripRing'), width=await evaluate('part("Spectrum6").scale.x');
        await dragObject(send,evaluate,prism,[prism[0]+.22,prism[1]],mobile);
        await wait('Number(savedCanvas.dataset.angle)>40 && part("Spectrum6").scale.x<'+width);
        await checkRange('angle',await evaluate('Number(savedCanvas.dataset.angle)'),'°');
        const lamp=await center('BenchLamp');
        await dragObject(send,evaluate,lamp,[lamp[0]-.06,lamp[1]],mobile);
        await wait('document.querySelector("[name=lamp]").valueAsNumber<42');
        await slide('angle',34);
        await click('[name=lens]');
        await waitAnimation('part("FocalSpot").visible && !part("Spectrum0").visible');
        await checkButton('lens',true,local('移开透镜','Remove lens'));
        await tapPart('LensGlass');
        await wait('!part("FocalSpot").visible && part("Spectrum6").visible');
        await checkButton('lens',false,local('加凸透镜','Convex lens'));
      }
      if (hash.endsWith('circuit_lab_v2')) {
        const beads='part("CurrentBeads").count';
        const current=amps=>wait(readout+'.endsWith("· '+amps+' A")');
        await current(.25);
        await tapPart('BrassSwitch');
        await current(0);
        assert.equal(await evaluate(beads),0);
        await click('[name=power]');
        await current(.25);
        await tapPart('BulbGlass1');
        await waitAnimation('part("Bulb1").position.y>1.2 && !'+beads);
        await current(0);
        await checkButton('unscrew',true,local('拧紧 1 号灯泡','Tighten bulb 1'));
        await click('[name=parallel]');
        await current(.5);
        assert(await evaluate(beads+' > 0 && part("ParallelWire").visible && !part("SeriesWire").visible'));
        assert(await evaluate('!part("BulbGlass1").material.emissiveIntensity && part("BulbGlass2").material.emissiveIntensity>0'));
        await click('[name=unscrew]');
        await current(1);
        await click('[name=series]');
        await current(.25);
        await click('[name=parallel]');
        await current(1);
      }
      if (hash.endsWith('flame_colors')) {
        const dish=await center('SaltMound_Cu');
        await dragObject(send,evaluate,await center('WireTipLoop'),dish,mobile);
        await wait('/铜|Copper/.test('+readout+')');
        await dragObject(send,evaluate,dish,mobile?[.388,.447]:[.396,.426],mobile);
        await wait('/烟花|Fireworks/.test('+readout+')');
        await dragObject(send,evaluate,mobile?[.722,.362]:[.707,.305],[.71,.64],mobile);
        await waitAnimation('/火灭了|Out/.test(document.querySelector(".hint").textContent)');
        await click('[name=cover]');
        await wait('/罩住|Cover/.test(document.querySelector(".hint").textContent)');
        await click('[name=K]');
        await waitAnimation('/(烟花|Fireworks).*(钾|Potassium)/.test('+readout+')');
      }
      if (hash.endsWith('chem_lab')) {
        const {substances}=await import('../../www/subjects/data/reactions.js');
        const labels=await evaluate(`Array.from(document.querySelectorAll('.chips button'),b=>b.ariaLabel)`);
        assert.deepEqual(labels,substances.map(s=>s.labOnly ?
          s.name[mobile?'en':'zh']+' · '+(mobile?'Lab only':'仅限实验室') : null));
        await dragObject(send,evaluate,await center('vinegar'),await center('BeakerGlass'),mobile);
        await wait('document.querySelector("[name=vinegar]").getAttribute("aria-pressed")==="true"');
        await click('[name=clear]');
        // Keep the repeated pours within SwiftShader's frame budget. The drag
        // above and the layout assertions below use the full viewport.
        if (!mobile) await resize(440,844);
        await click('[name=vinegar]');
        await click('[name=baking_soda]');
        await waitAnimation('savedCanvas.dataset.reacting==="true"');
        await waitAnimation('projected("BeakerGlass").height>.63');
        await wait('/CO₂|二氧化碳/.test(document.querySelector(".reaction").textContent)');
        await audit(hash + ' macro reaction');
      }
      const language = await evaluate('document.documentElement.lang');
      const values = await evaluate(`(() => {
        for (const el of document.querySelectorAll('fieldset input, select')) {
          if (el.type === 'checkbox') el.click();
          else {
            el.value = el.options ? el.options[el.options.length-1].value :
              el.value === el.max ? el.min : el.max;
            el.dispatchEvent(new Event('input', { bubbles:true }));
          }
        }
        return Array.from(document.querySelectorAll('fieldset input, select'), el => [el.value, el.checked]);
      })()`);
      await evaluate(`window.changed = false;
        requestAnimationFrame(function check(){
          const frame = sample();
          if (frame && frame !== beforeFrame) window.changed = true;
          else requestAnimationFrame(check);
        })`);
      await wait('window.changed');
      if(hash.endsWith('chem_lab')){
        // From a high orbit, opening the wider molecular shot must not
        // carry the camera over the pole to the back of the stage.
        await dragObject(send,evaluate,[.2,.18],[.2,.8]);
        await waitAnimation('viewDirection.y<-.96 && viewDirection.z<0');
        await click('[name=molecules]');
        await wait('document.querySelector("[name=molecules]").getAttribute("aria-pressed")==="true"');
        await wait('/Reactants|反应物/.test(document.querySelector(".readout").textContent)');
        assert.ok(await evaluate('viewDirection.z<0'),'Molecular view stays on the front of the stage');
        await click('#reset');
        assert.equal(await evaluate('document.querySelectorAll(".cpk circle").length'),3);
        assert(await evaluate('document.querySelector(".cpk").textContent.includes("CO₂")'));
        await audit(hash + ' molecular');
        if (!mobile) await resize(1180,820);
        assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
        if (!mobile) {
          await resize(820,1180);
          assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
          await resize(1180,820);
        }
        await click('[name=molecules]');
        assert.equal(await evaluate('document.querySelector(".cpk")'), null);
        await click('[name=clear]');
        await waitAnimation('Math.abs(projected("BeakerGlass").height-'+beakerHeight+')<.01');
        if (!mobile) {
          await resize(440,844);
          // Clearing directly from molecular view used to leave the silver tree black.
          await click('[name=iron_nail]');
          await click('[name=cuso4]');
          await wait('savedCanvas.dataset.reacting==="true"');
          await click('[name=molecules]');
          await wait('document.querySelector(".cpk") && /Reactants|反应物/.test(document.querySelector(".readout").textContent)');
          assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('.cpk circle'), c=>c.getAttribute('fill')).slice(0,2)`),
            ['#7d92ab','#d96a36']);
          await click('[name=clear]');
          await wait('savedCanvas.dataset.reacting==="false"');
          await click('[name=copper_wire]');
        }
        await click('[name=agno3]');
        if (!mobile) {
          await wait('savedCanvas.dataset.reacting==="true"');
          await evaluate(`window.silverFrames=[];
            requestAnimationFrame(function check(){
              silverFrames.push(sample());
              if(silverFrames.length<12) requestAnimationFrame(check);
            })`);
          await wait('silverFrames.length===12');
          assert(await evaluate('silverFrames.every(Boolean) && new Set(silverFrames).size>1'));
          await resize(1180,820);
        }
        assert.ok(await evaluate('document.querySelector(".warning")'));
      }
      await audit(hash + ' interacted',wave4 || wave5);
      await click('#lang');
      assert.notEqual(await evaluate('document.documentElement.lang'), language, hash);
      assert(await evaluate('savedCanvas === document.querySelector("canvas")'), hash);
      assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('fieldset input, select'),
        el => [el.value, el.checked])`), values, hash);
      assert.ok(await evaluate('!document.querySelector(".why").open && !document.querySelector(".lab").checkVisibility()'));
      await click('.why summary');
      await click('#reveal');
      assert.equal(await evaluate('document.querySelector(".score").textContent'), '★ ' + (++stars) + ' / ' + totalExhibits);
      await click('#lang');
      assert.ok(await evaluate('document.querySelector(".why").open && document.querySelector(".lab").checkVisibility()'));
      await audit(hash + ' expanded');
      if (!flat) await click('#reset');
      const fits = 'document.documentElement.scrollWidth <= innerWidth && document.querySelector(".viewport").offsetHeight >= ';
      assert(await evaluate(fits + 320), hash);
      if (!mobile) {
        await resize(820, 1180);
        assert(await evaluate(fits + 420), hash);
        await evaluate('window.portraitFrame=null;requestAnimationFrame(()=>requestAnimationFrame(()=>window.portraitFrame=sample()))');
        await wait('window.portraitFrame');
        await resize(1180, 820);
      }
      console.log('Layout passed', lang, hash, wave4 || wave5 ? 'at all five sizes' : 'at all four sizes');
      if(wave5) {
        assert.equal(await evaluate('speechLog.at(-1)'),'cancel');
        await click('#listen');
        const answer=exhibits.find(e=>hash.endsWith(e.id)).answer;
        assert.deepEqual(await evaluate('speechLog.at(-1)'),[local(answer.zh,answer.en),local('zh-CN','en-US')]);
      }
      await click('.pager a');
      await wait('document.querySelector(".card") && !document.querySelector("canvas")');
      if(wave5) {
        assert.equal(await evaluate('speechLog.at(-1)'),'cancel');
        await evaluate('delete window.speechSynthesis; delete window.SpeechSynthesisUtterance');
      }
    }
    await click('main a[href="#tree"]');
    await wait('document.querySelector("[data-hall]")');
    assert.equal(await evaluate(`document.querySelector("[data-hall=${hall}] strong").textContent`), `★ ${hallCount} / ${hallCount}`);
  }
  await evaluate("location.hash='chemistry/soda_volcano'");
  await wait('location.hash==="#chemistry/chem_lab" && document.querySelector("fieldset:enabled")');
  await evaluate("location.hash='chemistry/states_molecules'");
  await wait('location.hash==="#chemistry" && document.querySelector(".card")');
  await evaluate("location.hash='tree'");
  await wait('document.querySelector("[data-hall]")');
  await send('Page.reload');
  await wait('document.querySelector(".score")?.textContent === "★ ' + totalExhibits + ' / ' + totalExhibits + '"');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("[data-hall] strong"), e=>e.textContent)'),
    halls.map(({exhibits}) => `★ ${exhibits.length} / ${exhibits.length}`));
  console.log('Science Halls passed', mobile ? 'phone' : 'tablet');
}

// A full-size SwiftShader render can block a DevTools request on a busy runner.
module.exports={layoutIssues,dragObject,watchStage};
if (require.main===module) run(subjects,90000).catch(error => { console.error(error); process.exitCode = 1; });
