import { substances,reactions,findReaction,cpk } from './data/reactions.js'
import { pick,t,isEn } from './i18n.js'

const elements={
  H:['氢','Hydrogen'],C:['碳','Carbon'],O:['氧','Oxygen'],N:['氮','Nitrogen'],
  S:['硫','Sulfur'],Fe:['铁','Iron'],Cu:['铜','Copper'],Ag:['银','Silver'],
  Ca:['钙','Calcium'],Mg:['镁','Magnesium'],Na:['钠','Sodium'],K:['钾','Potassium'],Cl:['氯','Chlorine'],I:['碘','Iodine']
}
function legend(model) {
  const symbols=new Set(model.reactants.atoms.map(a=>a.element))
  return `<strong>${t('元素色标','Element key')} · CPK</strong>
    <div>${[...symbols].map(s=>`<span><svg width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" stroke="#453e34" fill="#${cpk[s].toString(16).padStart(6,'0')}"/></svg>
      <b>${s}</b> ${t(...elements[s])}</span>`).join('')}</div>
    ${model.species?`<b>${model.species}</b>`:''}`
}

export function renderLab(main,state) {
  const field=main.querySelector('fieldset')
  const {selected=[],discovered=[],micro}=state
  const items=selected.map(id=>substances.find(s=>s.id===id))
  const result=items.length===2 && findReaction(...selected)
  const showMicro = Boolean(micro && result?.molecules)
  let chips=field.querySelector('.chips')
  if(!chips) {
    chips=document.createElement('div')
    chips.className='chips'
    const warning=t('仅限实验室','Lab only')
    chips.innerHTML=substances.map(s=>{
      const name=pick(s.name)
      if(!s.labOnly) return `<button name="${s.id}">${name}</button>`
      return `<button name="${s.id}" aria-label="${name} · ${warning}" title="${warning}">${name}&nbsp;<svg
        aria-hidden="true" pointer-events="none" width="14" height="13" viewBox="0 0 14 13">
        <path fill="currentColor" fill-rule="evenodd" d="M7 0 14 13H0Z M6.3 4H7.7V8H6.3Z M6.3 9.5H7.7V11H6.3Z"/></svg></button>`
    }).join('')
    field.prepend(chips)
  }
  for(const button of chips.children) {
    const chosen=selected.includes(button.name)
    button.setAttribute('aria-pressed',chosen)
    button.disabled=chosen || items.length===2
  }
  chips.hidden=showMicro
  field.querySelector('.cpk')?.remove()
  if(showMicro) {
    const key=document.createElement('div')
    key.className='cpk'
    key.innerHTML=legend(result.molecules)
    field.prepend(key)
  }
  const toggle=field.querySelector('[name=molecules]')
  toggle.disabled=!result?.molecules
  toggle.setAttribute('aria-pressed',showMicro)
  if(showMicro) toggle.textContent=t('返回烧杯','Back to beaker')
  else toggle.textContent=t('放大看分子','Molecular view')
  const reaction=main.querySelector('.reaction')
  const expanded=reaction.querySelector('details')?.open
  reaction.innerHTML=`
    <small>${t('已发现','Discovered')} ${discovered.length} / ${reactions.length} ${t('种反应','reactions')}</small>
    <h2>${result?pick(result.title):t('选两种物质','Choose two substances')}</h2>
    <p>${items.map(s=>pick(s.name)+' · '+(result?.vfx?.clears && s.id==='lemon'?t('维C','Vitamin C')+' C₆H₈O₆':!isEn()?s.formula:({cabbage:'Anthocyanins',soap:'Weak base',yeast:'Catalase'}[s.id]||s.formula))).join(' + ')}</p>
    ${result?.subtitle?`<b>pH · ${pick(result.subtitle)}</b>`:''}
    ${items.some(s=>s.labOnly)?`<strong class="warning">${t('仅限实验室。只在屏幕上尝试。','Laboratory only. Try this on screen only.')}</strong>`:''}
    ${result?`<details ${expanded?'open':''}><summary>${t('发生了什么？','What happened?')}</summary>
      ${result.wordEquation?`<b>${pick(result.wordEquation)}</b>`:''}
      <p>${pick(result.kidSummary)}</p>
      ${result.realLife?`
      <h3>${t('生活里在哪见过','Where you see it')}</h3>${pick(result.realLife)}
      <h3>${t('给家长的方程式','Equation for parents')}</h3>${result.chemEquation}
      ${showMicro?`<p>${pick(result.molecules.caption)}</p>`:''}`:''}</details>`:''}`
}
