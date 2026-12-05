'use strict';

const DatesView = (() => {
  const root = () => document.getElementById('view-dates');
  const NOTIFIED_KEY = 'diary.notified';

  function init() {
    root().addEventListener('submit', e => {
      if (e.target.id !== 'form-date') return;
      e.preventDefault();
      addItem(new FormData(e.target));
    });
    root().addEventListener('click', e => {
      const del = e.target.closest('[data-del-date]');
      if (del) return removeItem(del.dataset.delDate);
      if (e.target.closest('[data-notify]')) requestPermission();
    });
  }

  /** Ближайшая дата события (дни рождения и годовщины повторяются каждый год). */
  function nextOccurrence(dateKey, from = new Date()) {
    const [, m, d] = dateKey.split('-').map(Number);
    const today = startOfDay(from);
    let next = new Date(today.getFullYear(), m - 1, d);
    if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
    return next;
  }

  function describe(item) {
    const next = nextOccurrence(item.date);
    const days = Math.round((next - startOfDay(new Date())) / 86400000);
    const years = next.getFullYear() - Number(item.date.slice(0, 4));
    const when = days === 0 ? 'сегодня'
      : days === 1 ? 'завтра'
        : `через ${days} дн.`;
    return { next, days, years, when };
  }

  function kindLabel(item) {
    return item.kind === 'birthday' ? 'День рождения' : 'Годовщина';
  }

  function itemRow(it) {
    const info = it.info;
    const age = it.kind === 'birthday' ? `исполнится ${info.years}` : `${info.years} лет`;
    return `
      <div class="date-row">
        <div>
          <b>${esc(it.name)}</b>
          <div class="muted">${kindLabel(it)} · ${age} · ${info.next.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</div>
        </div>
        <div class="date-when">${info.when}</div>
        <button class="ghost small" data-del-date="${it.id}" aria-label="Удалить">✕</button>
      </div>`;
  }

  function render() {
    const items = (Store.data.dates || [])
      .map(it => ({ ...it, info: describe(it) }))
      .sort((a, b) => a.info.days - b.info.days);

    const perm = !('Notification' in window) ? 'unsupported' : Notification.permission;
    const permHtml = perm === 'granted'
      ? '<p class="muted">Включены. Работают, пока открыто приложение.</p>'
      : perm === 'unsupported'
        ? '<p class="muted">Браузер не поддерживает уведомления или адрес открыт без HTTPS.</p>'
        : '<button data-notify>Разрешить уведомления</button>';

    root().innerHTML = `
      ${card('Уведомления', permHtml)}

      ${card('Добавить дату', `
        <form id="form-date" class="stack">
          <div>
            <label for="date-name">Имя или название</label>
            <input id="date-name" name="name" required maxlength="80">
          </div>
          <div class="two">
            <div>
              <label for="date-value">Дата</label>
              <input id="date-value" name="date" type="date" required>
            </div>
            <div>
              <label for="date-kind">Тип</label>
              <select id="date-kind" name="kind">
                <option value="birthday">День рождения</option>
                <option value="anniversary">Годовщина</option>
              </select>
            </div>
          </div>
          <div class="two">
            <div>
              <label for="date-remind">Напомнить за, дней</label>
              <input id="date-remind" name="remind" type="number" min="0" max="30" value="1">
            </div>
            <div>
              <label for="date-mode">Режим</label>
              <select id="date-mode" name="daily">
                <option value="0">Один раз</option>
                <option value="1">Каждый день за неделю</option>
              </select>
            </div>
          </div>
          <button type="submit">Добавить</button>
        </form>`)}

      ${card('Ближайшие', items.length ? items.map(itemRow).join('') : '<p class="muted">Пока нет дат</p>')}
    `;
  }

  function addItem(fd) {
    const name = String(fd.get('name') || '').trim();
    if (!name || !fd.get('date')) return toast('Заполните имя и дату');
    Store.data.dates.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      name,
      date: fd.get('date'),
      kind: fd.get('kind') === 'anniversary' ? 'anniversary' : 'birthday',
      remind: Math.min(30, Math.max(0, Number(fd.get('remind')) || 0)),
      daily: fd.get('daily') === '1'
    });
    Store.save();
    render();
  }

  function removeItem(id) {
    Store.data.dates = Store.data.dates.filter(x => x.id !== id);
    Store.save();
    render();
  }

  async function requestPermission() {
    if (!('Notification' in window)) return;
    const p = await Notification.requestPermission();
    render();
    if (p === 'granted') toast('Уведомления включены');
  }

  async function notify(title, body) {
    const opts = { body, icon: '/icon-192.png', badge: '/icon-192.png', tag: title };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) return reg.showNotification(title, opts);
    } catch { /* откатываемся на обычное уведомление */ }
    new Notification(title, opts);
  }

  /**
   * Проверка каждую минуту, пока открыто приложение.
   * «Один раз»: в день, когда до события остаётся remind дней.
   * «Каждый день за неделю»: каждый день, когда до события не больше 7 дней.
   */
  function check() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const sent = JSON.parse(localStorage.getItem(NOTIFIED_KEY) || '[]');
    const today = todayKey();
    let changed = false;
    for (const it of Store.data.dates || []) {
      const info = describe(it);
      if (info.days < 0) continue;
      const due = it.daily ? info.days <= 7 : info.days === it.remind;
      const key = `${it.id}:${today}`;
      if (!due || sent.includes(key)) continue;
      notify('Напоминание', `${kindLabel(it)}: ${it.name} — ${info.when}`);
      sent.push(key);
      changed = true;
    }
    if (changed) localStorage.setItem(NOTIFIED_KEY, JSON.stringify(sent.slice(-200)));
  }

  return { init, render, check, requestPermission };
})();
