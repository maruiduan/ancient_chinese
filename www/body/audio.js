// Short mechanical sounds only. Unlock audio during a gesture, never on load.
let context, output, muted=true;
export function mute(value) {
  muted=value;
  if (output) output.gain.value=value ? 0 : .7;
}
export function unlock() {
  const Audio=window.AudioContext || window.webkitAudioContext;
  if (!Audio || muted) return;
  if (!context) {
    context=new Audio();
    output=context.createGain();
    output.gain.value=.7;
    output.connect(context.destination);
  }
  if (context.state==='suspended') context.resume().catch(()=>{});
}
export function sound(kind='click') {
  if (!context || muted || document.hidden) return;
  const [start,end,seconds,level]={
    lub:[103,41,.135,.23], dub:[135,58,.095,.16],
    tap:[225,65,.12,.23], click:[550,190,.055,.09],
  }[kind];
  const o=context.createOscillator(), g=context.createGain(), now=context.currentTime;
  o.frequency.setValueAtTime(start,now);
  o.frequency.exponentialRampToValueAtTime(end,now+seconds*.75);
  g.gain.setValueAtTime(0,now);
  g.gain.linearRampToValueAtTime(level,now+.006);
  g.gain.exponentialRampToValueAtTime(.0001,now+seconds);
  o.connect(g).connect(output);
  o.start(now);
  o.stop(now+seconds);
}
