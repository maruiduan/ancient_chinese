/* 各篇文章共用：进度条、吸顶目录、字号，以及几个小工具 */
(function(){
"use strict";
if (location.hostname === 'lucca.top' || location.hostname === 'www.lucca.top') {
  window._hmt = window._hmt || [];
  const hm = document.createElement('script');
  hm.async = true;
  hm.src = 'https://hm.baidu.com/hm.js?2ecc4596fa3468da1fb9070fe3d84634';
  document.head.appendChild(hm);
}
document.getElementById('y').textContent = new Date().getFullYear();
if (!document.getElementById('art')) return;

const $=s=>document.querySelector(s);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// 可复现的伪随机数（mulberry32）
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
// 概率条：items=[{w,p,note}]
function bars(box,items,opt){
  opt=opt||{};box.innerHTML='';
  items.forEach(a=>{
    const r=el(opt.onPick?'button':'div','cand'+(a.hi?' pick':''));
    r.innerHTML='<span class="w"></span><span class="bar"><span></span></span><span class="p"></span>';
    r.querySelector('.w').textContent=a.w;r.querySelector('.p').textContent=a.label!=null?a.label:(a.p*100).toFixed(a.p<.1?1:0)+'%';
    if(a.color)r.querySelector('.bar span').style.background=a.color;
    if(opt.onPick)r.onclick=()=>opt.onPick(a);
    box.append(r);
    const s=r.querySelector('.bar span');const v=Math.max(.004,Math.min(1,a.scale!=null?a.scale:a.p));
    if(reduce)s.style.transform='scaleX('+v+')';else requestAnimationFrame(()=>requestAnimationFrame(()=>s.style.transform='scaleX('+v+')'));
  });
}
function onVisible(node,cb,th){if(!('IntersectionObserver' in window)){cb(true);return;}new IntersectionObserver(es=>es.forEach(e=>cb(e.isIntersecting)),{threshold:th||.3}).observe(node);}
// 每次换例子都同步更新选中状态和实验结果。
function choices(selector,labels,onPick,initial=0){
  const box=$(selector);
  const buttons=labels.map((label,i)=>{
    const button=el('button',null,label);
    button.onclick=()=>pick(i);
    box.append(button);
    return button;
  });
  function pick(index){
    buttons.forEach((button,i)=>{
      button.classList.toggle('on',i===index);
      button.setAttribute('aria-pressed',String(i===index));
    });
    onPick(labels[index],index);
  }
  pick(initial);
}
// 画布在手机上会缩小到原宽的一半左右，坐标轴文字尽量保持 13px。
function chartFont(canvas){
  const size=Math.max(14,Math.min(24,Math.round(13*canvas.width/canvas.clientWidth)));
  return size+'px '+getComputedStyle(document.documentElement).getPropertyValue('--sans');
}
window.AI={$,el,reduce,rng,bars,onVisible,choices,chartFont};

const prog=$('#progress');
if(prog){let pt=false;addEventListener('scroll',()=>{if(pt)return;pt=true;requestAnimationFrame(()=>{pt=false;const h=document.documentElement;prog.style.transform='scaleX('+(h.scrollTop/Math.max(1,h.scrollHeight-h.clientHeight))+')';});},{passive:true});}
// Storage is optional (private browsing / disabled storage must not break the page).
const art=$('#art');let storedFs=null;
try{storedFs=localStorage.getItem('ai-fs');}catch(e){}
if(art){
  const clamp=v=>Math.max(14,Math.min(22,v));
  // 未选字号时跟随 CSS 的窄屏/宽屏排版。保留原来以 16px 为基准的存储值。
  let fs=Number(storedFs);
  fs=storedFs&&Number.isFinite(fs)?clamp(fs):null;
  function applySize(){art.style.fontSize=fs/16+'rem';}
  if(fs!==null)applySize();
  function resize(delta){
    const current=fs??(matchMedia('(min-width:720px)').matches?19:18);
    fs=clamp(current+delta);
    applySize();
    try{localStorage.setItem('ai-fs',String(fs));}catch(e){}
  }
  if($('#fs-m'))$('#fs-m').onclick=()=>resize(-1);
  if($('#fs-p'))$('#fs-p').onclick=()=>resize(1);
}

(function(){
  const toc=$('#toc'),bar=$('#sbar'),cur=$('#sb-cur'),sheet=$('#sheet'),list=$('#sheet-list');
  if(!toc||!bar)return;
  if(innerWidth>=560||location.hash==='#toc')toc.open=true;
  toc.querySelectorAll('a').forEach(a=>{const li=el('li');const b=a.cloneNode(true);b.onclick=()=>close();li.append(b);list.append(li);});
  let hideTimer=null,showFrame=null,isOpen=false,previousOverflow='',previousFocus=null;
  const wrap=$('.wrap'),first=$('#sheet-x'),last=list.querySelector('li:last-child a')||first;
  function syncFocus(){
    bar.toggleAttribute('inert',isOpen||!bar.classList.contains('show'));
    wrap.toggleAttribute('inert',isOpen);
    sheet.toggleAttribute('inert',!isOpen);
  }
  const open=()=>{
    clearTimeout(hideTimer);cancelAnimationFrame(showFrame);
    if(!isOpen){previousOverflow=document.body.style.overflow;previousFocus=document.activeElement;}
    isOpen=true;sheet.hidden=false;document.body.style.overflow='hidden';syncFocus();
    showFrame=requestAnimationFrame(()=>{if(isOpen){sheet.classList.add('show');first.focus();}});
  };
  const close=()=>{
    if(!isOpen)return;
    isOpen=false;cancelAnimationFrame(showFrame);sheet.classList.remove('show');
    document.body.style.overflow=previousOverflow;syncFocus();
    if(previousFocus&&previousFocus.isConnected)previousFocus.focus({preventScroll:true});
    hideTimer=setTimeout(()=>{if(!isOpen)sheet.hidden=true;},reduce?0:180);
  };
  $('#sb-toc').onclick=open;$('#sheet-x').onclick=close;$('#sheet-bg').onclick=close;
  addEventListener('keydown',e=>{
    if(!isOpen)return;
    if(e.key==='Escape')close();
    if(e.key==='Tab'&&(!sheet.contains(document.activeElement)||document.activeElement===(e.shiftKey?first:last))){
      e.preventDefault();(e.shiftKey?last:first).focus();
    }
  });
  const heads=[...document.querySelectorAll('article h2[id]')];
  let ticking=false;
  function upd(){ticking=false;
    const show=toc.getBoundingClientRect().bottom<0;
    bar.classList.toggle('show',show);bar.setAttribute('aria-hidden',!show);syncFocus();
    let c=null;for(const h of heads){if(h.getBoundingClientRect().top<90)c=h;else break;}
    cur.textContent=c?c.textContent.replace(/^\d+|^参考/,'').trim():'';
    list.querySelectorAll('a').forEach(a=>a.classList.toggle('cur',!!c&&a.getAttribute('href')==='#'+c.id));
  }
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(upd);}},{passive:true});upd();
})();
})();
