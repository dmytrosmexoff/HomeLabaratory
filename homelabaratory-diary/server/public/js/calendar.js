'use strict';

const CalendarView = (() => {
  const now = new Date();
  let view = new Date(now.getFullYear(), now.getMonth(), 1);
  const root = () => document.getElementById('view-calendar');

  function init() {
    root().addEventListener('click', e => {
      const nav = e.target.closest('[data-nav]');
      if (nav) {
        const n = Number(nav.dataset.nav);
        view = new Date(view.getFullYear(), view.getMonth() + n, 1);
        return render();
      }
      const cell = e.target.closest('[data-key]');
      if (cell) {
        DayView.open(cell.dataset.key);
        showTab('day');
      }
    });
  }

  function render() {
    const y = view.getFullYear();
    const m = view.getMonth();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const count = new Date(y, m + 1, 0).getDate();
    const today = todayKey();

    let cells = '';
    for (let i = 0; i < offset; i++) cells += '<span class="cell empty"></span>';

    for (let n = 1; n <= count; n++) {
      const key = keyOf(new Date(y, m, n));
      const d = Store.data.days[key];
      const kinds = (d?.media || []).map(id => Store.mediaById(id)?.kind);
      cells += `
        <button class="cell${key === today ? ' today' : ''}" data-key="${key}">
          <span class="num">${n}</span>
          <span class="cell-moods">${(d?.moods || []).join('')}</span>
          <span class="cell-media">${kinds.includes('photo') ? '📷' : ''}${kinds.includes('video') ? '🎬' : ''}</span>
        </button>`;
    }

    root().innerHTML = `
      <div class="day-head">
        <button class="ghost icon" data-nav="-1" aria-label="Предыдущий месяц">‹</button>
        <h2 class="month-title">${MONTHS[m]} ${y}</h2>
        <button class="ghost icon" data-nav="1" aria-label="Следующий месяц">›</button>
      </div>
      <div class="cal-grid weekdays">${WEEKDAYS.map(w => `<span>${w}</span>`).join('')}</div>
      <div class="cal-grid">${cells}</div>`;
  }

  return { init, render };
})();
