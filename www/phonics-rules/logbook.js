export const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;

export function statusText(s) {
  if (s.due) return '待复习';
  if (s.mastered) return '已掌握';
  if (s.known) return s.override ? '家长跳过' : '小测通过';
  if (s.stage) return '复习 ' + (s.stage - 1) + '/3';
  return s.attempts ? '练习中' : '未练习';
}

export const closeButton = `<button data-close class="round" aria-label="关闭">${icon('close')}</button>`;

function chart(trend) {
  const points = trend.slice(-10);
  if (!points.length) return '<p class="empty">完成小测后，就能看到每分钟答对的题数。</p>';
  const max = Math.max(...points.map(p => p.cpm), 1);
  return `<div class="trend" role="list" aria-label="最近各轮每分钟答对题数">${points.map(({ cpm, at, total, correct }) => {
    const date = new Date(at);
    const day = (date.getMonth() + 1) + '/' + date.getDate();
    return `<div role="listitem" title="${date.toLocaleString()} · 答对 ${correct}/${total}">
      <strong>${cpm}</strong>
      <svg height="${Math.round(cpm * 76 / max) + 2}" width="14" aria-hidden="true"><rect width="14" height="100%" rx="3" fill="currentColor"/></svg>
      <small>${day}</small>
    </div>`;
  }).join('')}</div>`;
}

function controls(rule, status) {
  const rate = status.attempts ? `${Math.round(status.accuracy * 100)}% · ${status.cpm} 题/分` : '';
  const due = status.nextDue ? new Date(status.nextDue).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' 复查' : '';
  return `<div class="setting">
    <div>
      <strong>${rule.title}</strong>
      <small>${[statusText(status), rate, due].filter(Boolean).join(' · ')}</small>
    </div>
    <select aria-label="${rule.title} 的练习频率" data-control="${rule.id}">
      <option value="">自动</option>
      <option value="known" ${status.override === 'known' ? 'selected' : ''}>已会 · 跳过</option>
      <option value="focus" ${status.override === 'focus' ? 'selected' : ''}>重点</option>
    </select>
  </div>`;
}

export function parentPage(track, engine, title, stars) {
  const { total, today } = stars.summary();
  const stations = track.flatMap(g => g.rules);
  const mastered = stations.filter(r => engine.status(r.id).mastered).length;
  const ids = track.map(g => g.id);
  return `<div class="sheet-top"><h2 id="sheet-heading">家长手册 · ${title}</h2>${closeButton}</div>
    <div class="sheet-content">
      <div class="parent-stars">
        <div><small>两门课累计</small><strong>${icon('star')}${total} 星</strong>今天 +${today} 星</div>
        <div><small>${title}</small><strong>${mastered} / ${stations.length}</strong>已掌握站点</div>
      </div>
      <p>星星鼓励练习，重做答对也能得星。掌握只看独立作答和延时复查。星星不会改变开岛或复查条件。</p>
      <h3>流利度 <small>每分钟答对题数 · 最近 10 轮</small></h3>
      ${chart(engine.trend(ids))}
      <p>统计每轮独立点选的速度，重做不计入趋势。听辨和看字认读的用时会有差别，请结合题型看变化。</p>
      <div class="pair">
        <button class="action" data-test="placement">${icon('compass')}重新小测</button>
        <button class="action" data-test="transfer">${icon('spark')}迁移检查</button>
      </div>
      <details class="method">
        <summary>怎样算掌握？</summary>
        <p>小测每组抽查 2 到 4 题，遇到困难就换组。又快又准可以先跳过，之后抽查，每 30 天再测。家长选「已会」可直接跳过，选「重点」会增加练习。</p>
        <p>每站至少独立作答 6 次，统计最近 20 次。看词或拼音辨认、反过来选拼法，两个方向都要有又快又准的记录。有迁移题的站点还要快速答对新题。</p>
        <p>答对率和 5 秒内答对的比例都要达到 95%。听题从首次播放结束计时，重听不重新计时。请让孩子先读出声再点选，逐步练到一看或一听就能认出。</p>
        <p>初步达标后，依次间隔 1、3、7 天复查。全通过才算掌握。错题当场纠正，下一轮独立快速答对后移出错题本。</p>
        <p>答对得 1 星，5 秒内答对得 2 星，连续快速答对从第 3 题起每题 3 星。答错或查看答案不加星，也不扣星。</p>
        <p>完成一轮评 1 星，至少 80% 的题答对评 2 星，全部快速答对评 3 星。看过答案的题不算答对。评级不另加星。地图展示各岛快练或全岛挑战的最高评级。</p>
        <p>这里的速度是练习目标。可随时退出，已答的题会保存在本机浏览器里。</p>
      </details>
      <h3>分组练习与设置</h3>
      ${track.map(g => `<details class="rule-log">
        <summary>${g.name}<small>${g.rules.filter(r => engine.status(r.id).mastered).length} / ${g.rules.length} 已掌握</small></summary>
        ${g.rules.map(rule => controls(rule, engine.status(rule.id))).join('')}
        <button class="text-link" data-diagnose="${g.id}">只测这一组 ${icon('arrow')}</button>
      </details>`).join('')}
    </div>`;
}

export function mistakesPage(items, title) {
  return `<div class="sheet-top"><h2 id="sheet-heading">错题本 · ${title}</h2>${closeButton}</div>
    <div class="sheet-content">
    ${items.length ? `
      <button class="action primary" data-test="mistakes">${icon('repeat')}只练错题 · ${items.length} 题</button>
      <p>再独立答对一次，速度达标，就能把它从本子里划掉。</p>
      ${items.map(item => `<div class="mistake">
        <div><small>${item.prompt}</small>
          <strong>${item.word && item.word !== item.answer ? item.word + ' → ' : ''}${item.answer}</strong>
          ${item.probeKey ? `<small>${item.hint}</small>` : ''}
        </div>
        <button class="text-link" data-lesson="${item.ruleId}">看规律 ${icon('go')}</button>
      </div>`).join('')}` : '<p class="empty">这里还没有错题。答错的题会自动收在这里。</p>'}
    </div>`;
}
