// Only start audio in response to a gesture. The captions also cover devices
// with speech synthesis installed but no matching Chinese voice.
let context,noise,captionTimer,last;
const caption=document.querySelector('#subtitle');
export function quiet() {
  globalThis.LuccaVoice?.stopReading();
  last=null;
  try { window.speechSynthesis?.cancel(); } catch {}
  clearTimeout(captionTimer);
  caption.hidden=true;
}
globalThis.addEventListener?.('lucca:guide',quiet);
export function speak(words,lang='zh-CN',native=false) {
  quiet();
  if (!native && globalThis.LuccaVoice?.play(words,lang,{
    fallback:()=>speak(words,lang,true)
  })) return;
  const show=()=>{
    caption.textContent=words;
    caption.hidden=false;
    clearTimeout(captionTimer);
    captionTimer=setTimeout(()=>caption.hidden=true,Math.max(1600,words.length*165));
  };
  try {
    const synth=window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return show();
    const line=last=new SpeechSynthesisUtterance(words);
    line.lang=lang;
    line.rate=.84;
    line.pitch=1.08;
    line.onerror=()=>{ if (line===last) show(); };
    line.onstart=()=>{ if (line===last) clearTimeout(captionTimer); };
    captionTimer=setTimeout(()=>{ if (last===line) show(); },850);
    synth.speak(line);
  } catch { show(); }
}

function ready() {
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state==='suspended') context.resume().catch(()=>{});
    if (!noise) {
      noise=context.createBuffer(1,context.sampleRate,context.sampleRate);
      const data=noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    }
    return true;
  } catch { return false; }
}

// Pitch samples are evenly spaced along the rail. Map pitch height to
// semitones so the sound and marble share one contour.
export function glide(heights,duration) {
  if (!ready()) return;
  const t=context.currentTime, source=context.createOscillator(),gain=context.createGain();
  source.type='triangle';
  heights.forEach((h,i)=>source.frequency.exponentialRampToValueAtTime(182*2**(.83*h),t+duration*i/(heights.length-1)));
  gain.gain.setValueAtTime(.001,t);
  gain.gain.linearRampToValueAtTime(.12,t+.04);
  gain.gain.setTargetAtTime(.0001,t+duration-.06,.035);
  source.connect(gain).connect(context.destination);
  source.start();source.stop(t+duration+.12);
}
export function sound(name) {
  if (!ready()) return;
  const now=context.currentTime;
  function hit(from,to,duration,volume,delay=0,type='sine') {
    const t=now+delay, gain=context.createGain();
    let source,freq;
    if (type==='noise') {
      source=context.createBufferSource();
      source.buffer=noise;
      const filter=context.createBiquadFilter();
      filter.type='bandpass';filter.Q.value=1.4;
      source.connect(filter).connect(gain);
      freq=filter.frequency;
    } else {
      source=context.createOscillator();
      source.type=type;
      source.connect(gain);
      freq=source.frequency;
    }
    freq.setValueAtTime(from,t);
    freq.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(volume,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    gain.connect(context.destination);
    source.start(t);source.stop(t+duration+.01);
  }
  const scrape=(f,g,d,a=.2,t=0)=>hit(f,g,d,a,t,'noise');
  switch (name) {
    case 'rope': scrape(460,2150,.34,.38);hit(227,96,.28,.12,.08,'triangle');break;
    case 'clay': scrape(890,290,.33,.4);hit(330,203,.09,.13);break;
    case 'bone': scrape(5200,930,.2,.3);hit(1890,1630,.13,.08);hit(750,590,.1,.09);break;
    case 'scroll':
      scrape(2100,530,.67,.24);
      for (let i=0;i<8;i++) hit(390+i*21,255,.078,.08,i*.055,'triangle');
      break;
    case 'snap': hit(387,105,.12,.26);hit(1047,1046,.5,.09,.045);hit(1569,1569,.42,.04,.045);break;
    case 'brush': scrape(2900,640,.3,.13);break;
    case 'roll': scrape(440,1770,.67,.47);scrape(750,240,.38,.28,.23);break;
    case 'stamp': hit(160,37,.47,.42);hit(89,43,.41,.18,.03);scrape(860,94,.3,.65);break;
    case 'lock': hit(115,84,.29,.085,0,'sawtooth');break;
    default: hit(573,279,.135,.15,0,'triangle');scrape(2000,420,.09);
  }
}
