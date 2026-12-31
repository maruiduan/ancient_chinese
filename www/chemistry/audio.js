// Short mechanical transients. Create the audio graph on the first gesture.
let ctx, volume, muted;
export function mute(value) {
  muted=value;
  if (volume) volume.gain.value=muted?0:1;
}

export function sound(kind='wood') {
  const Audio=window.AudioContext || window.webkitAudioContext;
  if (!Audio || muted) return;
  if (!ctx) {
    ctx=new Audio();
    volume=ctx.createGain();
    volume.connect(ctx.destination);
  }
  if (ctx.state==='suspended') ctx.resume().catch(()=>{});
  function envelope(source,start,length,level) {
    const gain=ctx.createGain();
    source.connect(gain).connect(volume);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  }
  function tap(from,to,length,level,offset=0,type='sine') {
    const o=ctx.createOscillator(),start=ctx.currentTime+offset;
    o.type=type;
    o.frequency.setValueAtTime(from,start);
    o.frequency.exponentialRampToValueAtTime(to,start+length*.64);
    envelope(o,start,length,level);
    o.start(start);o.stop(start+length);
  }
  if (kind==='whoosh' || kind==='fizz') {
    const fizz=kind==='fizz', duration=fizz?1.8:.7;
    const noise=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    noise.buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
    const data=noise.buffer.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i]=2*Math.random()-1;
    filter.type='bandpass';
    filter.frequency.setValueAtTime(fizz?4000:250,ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(fizz?2100:950,ctx.currentTime+duration*.45);
    noise.connect(filter);envelope(filter,ctx.currentTime,duration,fizz?.14:.44);noise.start();
    if (fizz) for (let i=0;i<36;i++) {
      const f=260+Math.random()*780;
      tap(f,f*2.1,.07+Math.random()*.05,.045,Math.random()*1.5);
    }
  } else if (kind==='glass') {
    tap(1710,1660,.33,.07);tap(2800,2800,.21,.028);tap(580,1110,.12,.065,.22);
  } else if (kind==='snap' || kind==='done') {
    tap(1150,210,.07,.14);
    tap(1045,1045,.28,.064,.04);
    if (kind==='done') {tap(1568,1568,.39,.062,.13);tap(2093,2093,.44,.03,.23)}
  } else {
    tap(538,201,.095,.14,0,'triangle');tap(1050,552,.045,.04);
  }
}
