import { getLang, t, localizeDiscipline } from '../i18n.js'
import { ALL_CARDS } from '../data/catalogue.js'
import { DISCIPLINES } from '../data/disciplines.js'

const activityLabels = {
  math: ['数学实验', 'Math Labs'],
  physics: ['基础物理', 'Basic Physics'],
  chemistry: ['分子与化学', 'Molecules & Chemistry'],
  biology: ['细胞与遗传', 'Cells & Genetics'],
  medicine: ['看看心脏', 'Explore the heart'],
  astronomy: ['星空天文', 'Astronomy'],
  geography: ['山和雨', 'Mountains and rain'],
  engineering: ['桥梁承重', 'Test a bridge'],
  language: ['汉字与拼音', 'Chinese Writing'],
  history: ['历史长河', 'River of Time'],
  philosophy: ['谁来决定', 'Who decides?'],
  art: ['音乐与节拍', 'Music & Rhythm'],
  economics: ['分金币', 'Share the coins'],
}

export function mount(root, ui) {
  root.innerHTML = `<section class="intro"><h2>${t("历史中的学科", "Subjects in history")}</h2>
    <p>${t("选一门学科，看看古人怎么做。", "Choose a subject to see how people used it in the past.")}</p></section>
    <div class="subject-grid">${DISCIPLINES.map(localizeDiscipline).map((s) => {
      const cards = ALL_CARDS.filter((c) => c.disciplines.includes(s.id)).sort(
        (a, b) => b.yearsAgo - a.yearsAgo,
      )
      // Sample across the available history, including the oldest and latest examples.
      const n = Math.min(4, cards.length)
      const examples = Array.from(
        { length: n },
        (_, i) => cards[Math.round((i * (cards.length - 1)) / Math.max(n - 1, 1))],
      )
      const [page, station] = s.futureUrl.split('#')
      const href = page + '?lang=' + getLang() + (station ? '#' + station : '')
      return `<article class="panel subject" style="--tone:${s.color}">
        <h2>${s.name}</h2>
        <h3>${s.hook}</h3>
        <div class="row">${examples.map(ui.chip).join('')}</div>
        <details><summary>${t('了解更多', 'Learn more')}</summary>
          <span class="badge">${s.grade1Map}</span>
          <p>${s.whatItStudies}</p><p>${s.howItChangedHistory}</p>
          <p class="try"><b>${t("今天试一试", "Try it today")}</b>　${s.todayUse}</p>
        </details>
        <div class="row actions">
          <button data-subject="${s.id}">${t("看时间线", "Timeline")}</button>
          <a class="primary" href="${href}">${t(...activityLabels[s.id])} →</a>
        </div>
      </article>`
    }).join('')}</div>`
}
