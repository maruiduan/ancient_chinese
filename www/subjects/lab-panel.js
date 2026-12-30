import { substances,reactions,findReaction } from './data/reactions.js'
import { pick,t,isEn } from './i18n.js'

export function renderLab(main,state) {
  const field=main.querySelector('fieldset')
  const {selected=[],discovered=[],micro}=state
  const items=selected.map(id=>substances.find(s=>s.id===id))
  const result=items.length===2 && findReaction(...selected)
  let chips=field.querySelector('.chips')
  if(!chips) {
    chips=document.createElement('div')
    chips.className='chips'
    chips.innerHTML=substances.map(s=>`<button name="${s.id}">${pick(s.name)}${s.labOnly?'&nbsp;⚠':''}</button>`).join('')
    field.prepend(chips)
  }
  for(const button of chips.children) {
    const chosen=selected.includes(button.name)
    button.setAttribute('aria-pressed',chosen)
    button.disabled=chosen || items.length===2
  }
  const toggle=field.querySelector('[name=molecules]')
  toggle.disabled=!result?.molecules
  toggle.setAttribute('aria-pressed',!!micro)
  if(micro) toggle.textContent=t('返回烧杯','Back to beaker')
  else toggle.textContent=t('🔬 放大看分子','🔬 Molecular view')
  main.querySelector('.reaction').innerHTML=`
    <small>${t('已发现','Discovered')} ${discovered.length} / ${reactions.length} ${t('种反应','reactions')}</small>
    <h2>${result?pick(result.title):t('选两种物质','Choose two substances')}</h2>
    <p>${items.map(s=>pick(s.name)+' · '+(!isEn()?s.formula:({cabbage:'Anthocyanins',soap:'Weak base',yeast:'Catalase'}[s.id]||s.formula))).join(' + ')}</p>
    ${items.some(s=>s.labOnly)?`<strong class="warning">${t('⚠ 仅限实验室。只在屏幕上尝试。','⚠ Laboratory only. Try this on screen only.')}</strong>`:''}
    ${result?.wordEquation?`<b>${pick(result.wordEquation)}</b>`:''}
    ${result?`<p>${pick(result.kidSummary)}</p>`:''}
    ${result?.realLife?`
      <h3>${t('生活里在哪见过','Where you see it')}</h3>${pick(result.realLife)}
      <h3>${t('给家长的方程式','Equation for parents')}</h3>${result.chemEquation}
      ${micro?`<p>${pick(result.molecules.caption)}</p>`:''}`:''}`
}
