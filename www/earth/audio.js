// Short sounds made on demand, with no recording or network dependency.
let context, output, noise, muted;
export function mute(value) {
  muted=value;
  if (output) output.gain.setTargetAtTime(muted ? 0 : 1,context.currentTime,.012);
}
export function sound(kind='tap') {
  const Audio=window.AudioContext || window.webkitAudioContext;
  if (muted || !Audio) return;
  if (!context) {
    context=new Audio();
    output=context.createGain();
    output.connect(context.destination);
    noise=context.createBuffer(1,context.sampleRate,context.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
  }
  if (context.state==='suspended') context.resume().catch(()=>{});
  const start=context.currentTime;
  const gain=context.createGain();
  gain.connect(output);
  const length={quake:.9,eruption:.86,brush:.25,water:.19,clink:.22}[kind] ?? .1;
  const rumble=kind==='quake' || kind==='eruption';
  let source;
  if (rumble || kind==='brush') {
    source=context.createBufferSource();
    source.buffer=noise;
    const filter=context.createBiquadFilter();
    filter.type='lowpass';
    filter.frequency.value=rumble ? (kind==='quake'?210:570) : 4200;
    source.connect(filter).connect(gain);
  } else {
    source=context.createOscillator();
    const [hz,end]=kind==='water' ? [390,840] : kind==='clink' ? [910,740] : [475,130];
    source.frequency.setValueAtTime(hz,start);
    source.frequency.exponentialRampToValueAtTime(end,start+length*.7);
    source.connect(gain);
  }
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(rumble ? .36 : .075,start+length*.08);
  gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  source.start(start);
  source.stop(start+length);
}
