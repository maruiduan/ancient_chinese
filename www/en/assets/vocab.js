const {Vocab,speak,esc,SPK,toast}=EN,$=s=>document.querySelector(s);
let queue=[],cur=null,dueTimer;
function dueLabel(ms){if(ms<=0)return '待复习';
 if(ms<36e5)return Math.ceil(ms/60e3)+' 分钟后';
 if(ms<864e5)return Math.ceil(ms/36e5)+' 小时后';
 return Math.ceil(ms/864e5)+' 天后'}
function stats(a){$('#sDue').textContent=queue.length;$('#sAll').textContent=a.length;$('#sOk').textContent=a.filter(x=>x.iv>=21).length}
function list(a,now){a.sort((x,y)=>y.added-x.added);
 $('#vlist').innerHTML=a.length?a.map(x=>'<div class="vrow"><button class="spk" aria-label="朗读 '+esc(x.w)+'" data-s="'+esc(x.w)+'">'+SPK+'</button><div class="vtext"><div class="wd" lang="en">'+esc(x.w)+'</div><div class="mn">'+esc(x.m||x.ctxzh||'')+'</div></div><span class="due">'+dueLabel(x.due-now)+'</span><button class="x" data-x="'+esc(x.w)+'" aria-label="删除">✕</button></div>').join(''):'<div class="empty">还没有生词。<br>在课文「精读」里点单词，就能加进来。<br><a href="../jobs/index.html">去学第一篇 →</a></div>';
 document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>speak(b.dataset.s));
 document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{if(confirm('从生词本删除「'+b.dataset.x+'」？')){Vocab.remove(b.dataset.x);afterEdit()}})}
function review(next){const r=$('#review');
 if(cur&&cur.w===queue[0]?.w){$('#card .note').textContent='还剩 '+queue.length+' 个';return}
 cur=queue[0];
 if(!cur){r.innerHTML=Number.isFinite(next)?'<div class="card-rv"><div class="mean">暂时没有待复习的词</div><div class="note">'+dueLabel(next)+'再来复习。</div></div>':'';return}
 r.innerHTML='<div class="card-rv" id="card"><div class="note">还剩 '+queue.length+' 个</div><div class="term"><span class="word-big" lang="en">'+esc(cur.w)+'</span><button class="spk" id="sp" aria-label="朗读 '+esc(cur.w)+'">'+SPK+'</button></div>'+(cur.ipa?'<div class="ipa" lang="en">'+esc(cur.ipa)+'</div>':'')+
 '<div id="back" hidden>'+(cur.m?'<div class="mean">'+esc(cur.m)+'</div>':'')+(cur.ex?'<div class="ex" lang="en">'+esc(cur.ex)+'<small lang="zh-CN">'+esc(cur.exzh)+'</small></div>':'')+(cur.ctx?'<div class="ctx">'+(cur.ex?'<div class="note">演讲原句</div>':'')+'<span lang="en">'+esc(cur.ctx)+'</span><br>'+esc(cur.ctxzh||'')+'</div>':'')+(!cur.m?'<div class="lookup"><a href="https://dict.youdao.com/result?word='+encodeURIComponent(cur.w)+'&lang=en" target="_blank" rel="noopener">查有道词典</a></div>':'')+'</div>'+
 '<button class="btn pri" id="flip">查看答案</button></div><div class="grade" id="grade" hidden><button class="g0" data-g="0">忘了<small>'+Vocab.nextLabel(cur,0)+'</small></button><button data-g="1">模糊<small>'+Vocab.nextLabel(cur,1)+'</small></button><button class="g2" data-g="2">记得<small>'+Vocab.nextLabel(cur,2)+'</small></button></div>';
 $('#sp').onclick=()=>speak(cur.w);if(!document.hidden)speak(cur.w);
 $('#flip').onclick=()=>{$('#back').hidden=false;$('#flip').hidden=true;$('#grade').hidden=false};
 document.querySelectorAll('#grade button').forEach(b=>b.onclick=()=>{Vocab.grade(cur.w,+b.dataset.g);afterEdit()})}
function afterEdit(){refresh();if(Vocab.temporary())toast('生词本保存失败，更改仅在当前页面暂存',4000)}
function refresh(){clearTimeout(dueTimer);
 const a=Object.values(Vocab.all()),now=Date.now();
 queue=Vocab.due(a,now);
 const next=a.reduce((d,x)=>x.due>now?Math.min(d,x.due-now):d,Infinity);
 if(Number.isFinite(next))dueTimer=setTimeout(refresh,Math.min(next,2147483647));
 stats(a);list(a,now);review(next)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
refresh();
