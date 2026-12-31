const T=JSON.parse(document.getElementById('talks').textContent);
function progress(t){
 const saved=EN.LS.get('en.'+t.slug+'.p',{})?.done;
 const segments=Array.from({length:t.segs},(_,i)=>{
  const steps=saved && !Array.isArray(saved) && saved[i+1];
  return Array.isArray(steps) && steps.length===5 ? steps.filter(x=>x===1||x===true).length : 0;
 });
 const done=segments.reduce((a,b)=>a+b,0);
 const ticks=segments.map(n=>`<i data-steps="${n}"></i>`).join('');
 return `<div class="progress"><span class="note">已完成 ${done} / ${t.segs*5} 步</span>
  <div class="bar" aria-hidden="true">${ticks}</div></div>`;
}
document.getElementById('list').innerHTML=T.map((t,i)=>`
 <a class="item" href="${EN.esc(t.href)}">
  <span class="num">${String(i+1).padStart(2,'0')}</span>
  <div class="entry"><h3>${EN.esc(t.zh)}</h3><div class="en" lang="en">${EN.esc(t.en)}</div></div>
  <span class="duration">${t.minutes} 分钟 · ${t.segs} 段</span>
  ${progress(t)}
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
 </a>`).join('');
const n=Object.keys(EN.Vocab.all()).length;document.getElementById('vc').textContent=n||'';
