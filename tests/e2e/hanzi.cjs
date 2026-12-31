// node tests/e2e/hanzi.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

async function workshop(send, site, www, mobile) {
  const { navigate, wait, evaluate, click } = controls(send);
  const width = mobile ? 390 : 1280, height = mobile ? 844 : 800;
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: mobile ? 2 : 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const page = www + '/hanzi/index.html';
  const read = 'document.querySelector("#reading").textContent';
  const heard = 'window.words.at(-1)';
  const canvas = 'document.querySelector("#stage canvas")';
  const output = text => wait(read + '.includes(' + JSON.stringify(text) + ')');
  const pick = (key, value) => click('[data-group="' + key + '"] [data-value="' + value + '"]');
  const mode = async name => {
    await pick('mode', name);
    await wait('document.querySelector("article").dataset.mode===' + JSON.stringify(name));
  };
  const tab = async station => {
    await click('nav [data-station="' + station + '"]');
    await wait('document.querySelector("article").dataset.station===' + JSON.stringify(station));
  };
  const injection = await send('Page.addScriptToEvaluateOnNewDocument', { source:`
    window.words=[];
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      speak(line){ words.push([line.lang,line.text]);line.onstart?.(); },cancel(){}
    }});
    document.addEventListener('securitypolicyviolation', e=>console.error(e.effectiveDirective,e.blockedURI));` });
  async function layout(renderer) {
    await wait(canvas+'?.dataset.renderer==="'+renderer+'" && document.querySelector("#big")');
    const layout = await evaluate(`(()=>{
      const c=${canvas}, box=c.getBoundingClientRect();
      return [box.height >= innerHeight*.6, box.bottom <= innerHeight,
        document.documentElement.scrollWidth <= innerWidth, !!c.ariaLabel,
        !document.querySelector('#notes').open, document.querySelectorAll('nav button').length];
    })()`);
    assert.deepEqual(layout,[true,true,true,true,true,5]);
    assert.equal(await evaluate('document.querySelector("h1").textContent'),'汉字与拼音');
    assert.deepEqual(await evaluate('('+inspectText+')()'),[]);
    if (renderer==='webgl') {
      const gl=canvas+'.getContext("webgl2")';
      assert.equal(await evaluate(gl+'.isContextLost() || '+gl+'.getError()'),0);
    } else {
      await wait(`(()=>{const c=${canvas}, data=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
        let n=0;for(let i=0;i<data.length;i+=100) if(data[i+3] && data[i]-data[i+2]>50)n++;
        return n>300;})()`);
    }
  }
  // Positions are fractions of the actual canvas, independent of its DPR.
  async function drag(x,y,u,v) {
    const rect = await evaluate(canvas+'.getBoundingClientRect().toJSON()');
    for (let i=0;i<=5;i++) {
      const f=i/5;
      const point={x:rect.x+(x+(u-x)*f)*rect.width,y:rect.y+(y+(v-y)*f)*rect.height};
      if (mobile) await send('Input.dispatchTouchEvent',{
        type:i===0?'touchStart':i===5?'touchEnd':'touchMove',touchPoints:i===5?[]:[point],
      });
      else await send('Input.dispatchMouseEvent',{
        type:i===0?'mousePressed':i===5?'mouseReleased':'mouseMoved',...point,button:'left',buttons:i===5?0:1,clickCount:1,
      });
    }
  }
  async function stamp(n) {
    await click('#dip');
    await wait('!document.querySelector("#stamp").disabled');
    await click('#stamp');
    await output(n+' 枚');
  }
  await navigate(page+'?lang=zh');
  await layout('webgl');
  await click('#why');
  await wait(heard+'[0]==="zh-CN" && '+heard+'[1].includes("马铭")');
  await click('#listen');
  await wait(heard+'[1].includes("绳")');
  await output('绳结 3');
  await drag(.51,.505,.51,.65);
  await output('绳结 4');
  await click('#undo');
  await output('绳结 3');
  await click('#small');
  await click('#big');
  await output('绳结 5');
  await mode('pot');
  await click('#carve');
  await output('刻符 1');
  await mode('shell');
  await pick('bone','马');
  await click('#trace');
  await wait(`/马 · (\\d+) \\/ \\1$/.test(${read})`);
  await mode('scroll');
  await pick('surface','silk');
  await click('#unroll');
  await output('缣帛 · 100%');
  await click('#close');
  await output('缣帛 · 0%');
  await tab('evolution');
  await pick('character','鱼');
  await pick('era',3);
  await output('鱼 · 隶变');
  await click('#listen');
  await wait(heard+'[1].includes("快")');
  await mode('brush');
  assert.ok(await evaluate('document.querySelector("#reset").hidden'));
  await drag(.39,.49,.65,.54);
  await output('铭 · 1 笔');
  await click('#clean');
  await output('铭 · 0 笔');
  await tab('radicals');
  await click('#snap');
  await output('明 · míng');
  await mode('loan');
  await click('#snap');
  await wait(heard+'[0]==="en-US" && '+heard+'[1]==="coffee"');
  await output('咖啡');
  await tab('pinyin');
  await click('#practice summary');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#practice[open] a")].map(a=>a.pathname)'),
    ['/pinyin/index.html','/pinyin/reflex/index.html','/pinyin-fluency/index.html']);
  await click('#practice summary');
  await click('#merge');
  await output('东 · dōng');
  await mode('tones');
  assert.deepEqual(await evaluate('('+inspectText+')()'),[]);
  await click('#cube');
  await click('#map');
  await wait(heard+'[1]==="妈"');
  await pick('tone',2);
  await wait(heard+'[1]==="马"');
  // Simulate a cold Han slice even on hosts with CJK fonts. The type tray
  // is a canvas texture, so a later DOM font swap cannot repair its ink.
  await evaluate(`(()=>{
    const sheet=[...document.styleSheets].find(s=>s.href?.includes('/shared/print.css'));
    const rule=[...sheet.cssRules].find(r=>r.style?.src?.includes('han-13.'));
    const path=rule.style.src.split('"')[1];
    const font=new FontFace('Songti SC','url('+new URL(path,sheet.href)+'?tray)',{unicodeRange:'U+9A6C',weight:'700'});
    document.fonts.add(font);
    const proto=CanvasRenderingContext2D.prototype, fill=proto.fillText;
    proto.fillText=function(text,...args) {
      if (text==='马') {
        window.trayFont=font.status;
        proto.fillText=fill;
      }
      return fill.call(this,text,...args);
    };
  })()`);
  await tab('printing');
  assert.equal(await evaluate('window.trayFont'),'loaded');
  assert.ok(await evaluate('document.querySelector("#practice").hidden'));
  await click('#ink');
  await output('已上墨');
  await click('#press');
  await output('山水日月');
  await mode('seal');
  assert.ok(await evaluate('!document.querySelector("#reset").hidden'));
  await click('#flip');
  await wait('document.querySelector("#flip").ariaPressed==="true"');
  await stamp(1);
  await pick('style','white');
  await pick('seal','龙');
  await stamp(2);
  await click('#clean');
  await output('龙 · 0 枚');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
  console.log('Hanzi',width,'WebGL, narration and gestures passed');

  // Test both context loss on a live scene and a browser without WebGL.
  await evaluate(canvas+'.dispatchEvent(new Event("webglcontextlost",{cancelable:true}))');
  await wait(canvas+'.dataset.renderer==="2d"');
  await stamp(1);
  const disabled=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      if(type.startsWith('webgl')) return null;
      return get.call(this,type,...args);
    };`});
  await navigate(page+'?lang=zh');
  await layout('2d');
  await mode('shell');
  await drag(.45,.45,.52,.58);
  await output('山 · 1 / 2');
  await mode('scroll');
  await drag(.53,.5,.82,.5);
  await output('竹简 · 100%');
  await mode('brush');
  await click('#write');
  await output('3 笔');
  await tab('evolution');
  for (const char of '山日月马水火鱼鸟木人雨门') {
    await pick('character',char);
    const labels=await evaluate(`[...document.querySelectorAll('[data-group="era"] button')].map(button=>{
      button.click();
      return ${read};
    })`);
    assert.deepEqual(labels,['甲骨文','金文','小篆','隶变','楷书','行书'].map(era=>char+' · '+era));
  }
  await mode('brush');
  await pick('watermark','永');
  await click('#guide');
  await click('#write');
  await output('5 笔');
  await tab('radicals');
  for (const [i,char] of [...'明休林尖看'].entries()) {
    await pick('pair',i);
    if (!i) await drag(mobile ? .25 : .29,mobile ? .574 : .626,.5,.57);
    else await click('#snap');
    await output(char+' ·');
  }
  await mode('phonetic');
  for (const [key,chars] of [['青','清晴睛情蜻请'],['包','泡跑抱炮']]) {
    await pick('core',key);
    for (const [i,char] of [...chars].entries()) {
      await pick('radical',i);
      await click('#snap');
      await output(char+' ·');
      assert.equal(await evaluate(heard+'[1]'),char);
    }
  }
  await mode('loan');
  for (const [i,char] of ['咖啡','沙发','巧克力','坦克'].entries()) {
    await pick('loan',i);
    await click('#snap');
    await output(char);
  }
  await tab('pinyin');
  for (const [i,char] of ['东 · dōng','姑 · gū','同 · tóng'].entries()) {
    await pick('fanqie',i);
    await click('#merge');
    await output(char);
  }
  await mode('tones');
  for (const [family,chars] of ['妈麻马骂','八拔靶爸','狮石矢柿'].entries()) {
    await pick('family',family);
    for (const [tone,char] of [...chars].entries()) {
      await pick('tone',tone);
      await output(' · '+char);
      await wait(heard+'[1]==="'+char+'"');
    }
  }
  await tab('printing');
  await drag(.5,.52,.6,.53);
  await output('锁定');
  await pick('pressType','movable');
  await pick('slot',2);
  await pick('stock','龙');
  // The fixed printing plane scales to whichever side of the desk fits first.
  const desk=await evaluate(canvas+'.getBoundingClientRect().toJSON()');
  const unit=Math.max(7.64/desk.width,7.95/desk.height);
  const roller=.5-3.04/(desk.width*unit), row=.5+.296/(desk.height*unit);
  await drag(roller,row,1-roller,row);
  await output('已上墨');
  await drag(.5,.5-1.778/(desk.height*unit),.5,row);
  await output('马铭龙水');
  await mode('seal');
  // Use the unmarked sheet as a baseline. Depending on the aspect ratio,
  // the sampled rectangle also includes some of the red-brown wood frame.
  const pixels=`(()=>{const c=${canvas}, data=c.getContext("2d").getImageData(c.width*.51,c.height*.3,c.width*.33,c.height*.4).data;
    let red=0;for(let i=0;i<data.length;i+=4) if(data[i]>120 && data[i+1]<70 && data[i+3])red++;
    return red;})()`;
  await send('Runtime.evaluate',{expression:'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))',awaitPromise:true});
  const blank=await evaluate(pixels);
  if (mobile) {
    await drag(.23,.39,.25,.61);
    await output('已蘸泥');
    await drag(.23,.39,.66,.51);
    await output('1 枚');
  } else await stamp(1);
  // Verify the red impression really lands on the sheet and disappears on clear.
  await wait(pixels+'>'+(blank+80));
  await click('#clean');
  await wait('Math.abs('+pixels+'-'+blank+')<10');
  await click('#notes summary');
  await wait('document.querySelector("#notes").open && document.querySelector("aside").innerText.includes("古胡切")');
  await evaluate('void Object.defineProperty(window,"speechSynthesis",{value:null})');
  await click('#listen');
  await wait('!document.querySelector("#subtitle").hidden');
  assert.ok(await evaluate('performance.getEntriesByType("resource").every(r=>new URL(r.name).origin===location.origin)'));
  await send('Page.removeScriptToEvaluateOnNewDocument',disabled);
  await send('Page.removeScriptToEvaluateOnNewDocument',injection);
  if (mobile) {
    await navigate(www+'/?lang=en');
    const card='a[href="/hanzi/index.html?lang=en"]';
    await wait('document.querySelector('+JSON.stringify(card)+')');
    await click(card);
    await wait('document.querySelector("#title")?.textContent==="Memory knots"');
    assert.equal(await evaluate('document.querySelector("h1").textContent'),'Chinese Writing');
    assert.equal(await evaluate('document.querySelector("#home").getAttribute("href")'),'/?lang=en');
  }
  await wait('true');
  console.log('Hanzi',width,'context loss, Canvas, scripts, combinations and print passed');
}
run(workshop,30000).catch(error=>{console.error(error);process.exitCode=1;});
