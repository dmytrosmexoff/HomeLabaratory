'use strict';

const StatsView = (() => {
  let period = 'week';
  let anchor = startOfDay(new Date());
  const root = () => document.getElementById('view-stats');
  const PERIODS = { week: 'Неделя', month: 'Месяц', season: 'Сезон', year: 'Год' };

  function init() {
    root().addEventListener('click', e => {
      const p = e.target.closest('[data-period]');
      if (p) {
        period = p.dataset.period;
        return render();
      }
      const n = e.target.closest('[data-nav]');
      if (n) {
        anchor = shiftAnchor(Number(n.dataset.nav));
        render();
      }
    });
  }

  function shiftAnchor(n) {
    const y = anchor.getFullYear();
    const m = anchor.getMonth();
    if (period === 'week') return addDays(anchor, 7 * n);
    if (period === 'month') return new Date(y, m + n, 1);
    if (period === 'season') return new Date(y, m + 3 * n, 1);
    return new Date(y + n, 0, 1);
  }

  /** Границы периода: [начало, конец] включительно. */
  function range() {
    const y = anchor.getFullYear();
    const m = anchor.getMonth();
    if (period === 'week') {
      const s = mondayOf(anchor);
      return [s, addDays(s, 6)];
    }
    if (period === 'month') return [new Date(y, m, 1), new Date(y, m + 1, 0)];
    if (period === 'year') return [new Date(y, 0, 1), new Date(y, 11, 31)];
    // Сезоны: зима (дек–фев), весна, лето, осень
    const idx = Math.floor(((m + 1) % 12) / 3);
    const startYear = idx === 0 && m <= 1 ? y - 1 : y;
    const startMonth = [11, 2, 5, 8][idx];
    return [new Date(startYear, startMonth, 1), new Date(startYear, startMonth + 3, 0)];
  }

  function entriesIn(start, end) {
    const s = keyOf(start);
    const e = keyOf(end);
    return Object.entries(Store.data.days)
      .filter(([k]) => k >= s && k <= e)
      .map(([, d]) => d);
  }

  function summarize(list) {
    const moods = {};
    const topics = {};
    let scoreSum = 0, scoreN = 0, photos = 0, videos = 0, entries = 0;
    for (const d of list) {
      const has = (d.moods?.length || 0) || d.note?.trim() || d.topics?.length || d.media?.length;
      if (has) entries++;
      for (const m of d.moods || []) {
        moods[m] = (moods[m] || 0) + 1;
        scoreSum += MOOD_BY[m]?.score || 0;
        scoreN++;
      }
      for (const t of d.topics || []) topics[t] = (topics[t] || 0) + 1;
      for (const id of d.media || []) {
        const kind = Store.mediaById(id)?.kind;
        if (kind === 'video') videos++;
        else if (kind === 'photo') photos++;
      }
    }
    return { entries, moods, topics, photos, videos, avg: scoreN ? scoreSum / scoreN : null };
  }

  function weeksCompare() {
    const base = mondayOf(anchor);
    const rows = [];
    for (let i = 3; i >= 0; i--) {
      const s = addDays(base, -7 * i);
      const sum = summarize(entriesIn(s, addDays(s, 6)));
      rows.push({ label: fmtShort(s), count: sum.entries, avg: sum.avg });
    }
    const max = Math.max(1, ...rows.map(r => r.count));
    return rows.map(r => `
      <div class="bar-row">
        <span class="bar-label">${r.label}</span>
        <div class="bar"><i style="width:${(r.count / max) * 100}%"></i></div>
        <b>${r.count}${r.avg != null ? ` · ${r.avg.toFixed(1)}` : ''}</b>
      </div>`).join('');
  }

  function bars(items) {
    if (!items.length) return '<p class="muted">Нет данных за период</p>';
    const max = Math.max(...items.map(i => i[1]));
    return items.map(([label, v]) => `
      <div class="bar-row">
        <span class="bar-label">${esc(label)}</span>
        <div class="bar"><i style="width:${(v / max) * 100}%"></i></div>
        <b>${v}</b>
      </div>`).join('');
  }

  function stat(value, label) {
    return `<div class="stat"><b>${value}</b><span class="muted">${label}</span></div>`;
  }

  function render() {
    const [s, e] = range();
    const sum = summarize(entriesIn(s, e));
    const seg = Object.entries(PERIODS).map(([k, v]) =>
      `<button class="${k === period ? 'on' : ''}" data-period="${k}">${v}</button>`).join('');

    root().innerHTML = `
      <div class="seg">${seg}</div>
      <div class="day-head">
        <button class="ghost icon" data-nav="-1" aria-label="Назад">‹</button>
        <span class="range">${fmtShort(s)} — ${fmtShort(e)} ${e.getFullYear()}</span>
        <button class="ghost icon" data-nav="1" aria-label="Вперёд">›</button>
      </div>

      ${card('Сводка', `
        <div class="stats-grid">
          ${stat(sum.entries, 'записей')}
          ${stat(sum.avg == null ? '—' : sum.avg.toFixed(1), 'средний балл')}
          ${stat(sum.photos, 'фото')}
          ${stat(sum.videos, 'видео')}
        </div>`)}

      ${card('Настроение', bars(Object.entries(sum.moods).map(([k, v]) => [`${k} ${MOOD_BY[k]?.label || ''}`, v])))}

      ${card('Темы', bars(Object.entries(sum.topics).sort((a, b) => b[1] - a[1]).slice(0, 8)))}

      ${card('Сравнение недель', weeksCompare())}
    `;
  }

  return { init, render };
})();
