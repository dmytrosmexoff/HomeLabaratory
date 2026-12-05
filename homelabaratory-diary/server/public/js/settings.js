'use strict';

const SettingsView = (() => {
  const root = () => document.getElementById('view-settings');

  function init() {
    const el = root();
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('keydown', e => {
      if (e.target.id === 'new-topic-setting' && e.key === 'Enter') {
        e.preventDefault();
        addTopic(e.target.value.trim());
      }
    });
  }

  async function render() {
    let cfg = {};
    try { cfg = await api.get('/api/db/config'); } catch { /* база может быть недоступна */ }

    const s = Store.settings;
    const topics = Store.data.topics || [];
    const perm = !('Notification' in window) ? 'unsupported' : Notification.permission;
    const place = s.lat ? `${Number(s.lat).toFixed(2)}, ${Number(s.lon).toFixed(2)}` : 'не задано';
    const notifHtml = perm === 'granted'
      ? '<p class="muted">Разрешены</p>'
      : perm === 'unsupported'
        ? '<p class="muted">Не поддерживаются этим браузером или адресом без HTTPS</p>'
        : '<button data-notify>Разрешить уведомления</button>';

    root().innerHTML = `
      ${card('Иконка приложения', `
        <div class="icon-row">
          <img class="icon-preview" src="/api/icon?v=${Date.now()}" alt="">
          <div>
            <label class="file-btn" for="icon-input">Загрузить изображение</label>
            <input id="icon-input" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only">
            <p class="muted">PNG, JPG или WebP, квадрат, до 2 МБ. Чтобы новая иконка появилась на экране телефона, переустановите приложение.</p>
          </div>
        </div>`)}

      ${card('Темы', `
        <div class="chips">
          ${topics.map(t => `<span class="chip">${esc(t)}<button class="chip-x" data-remove-topic="${esc(t)}" aria-label="Удалить тему">✕</button></span>`).join('') || '<span class="muted">Тем пока нет</span>'}
        </div>
        <input id="new-topic-setting" placeholder="Новая тема, Enter" maxlength="40">`)}

      ${card('Место для погоды', `
        <p class="muted">Сейчас: ${place}</p>
        <button data-locate>Определить по геолокации</button>`)}

      ${card('Уведомления', notifHtml)}

      ${card('База данных', `
        <p class="muted">${cfg.database ? `${esc(cfg.user)}@${esc(cfg.host)} / ${esc(cfg.database)}` : 'Не подключена'}</p>
        <div class="row">
          <a class="btn" href="/api/db/export">Скачать SQL-экспорт</a>
          <label class="file-btn" for="sql-import">Импорт SQL</label>
          <input id="sql-import" type="file" accept=".sql,text/plain" class="sr-only">
        </div>
        <p class="muted">Импорт заменяет все данные дневника.</p>`)}

      <div class="stack">
        <button class="danger" data-logout>Выйти</button>
      </div>
    `;

    const preview = root().querySelector('.icon-preview');
    preview.addEventListener('error', () => { preview.src = '/icon-512.png'; });
  }

  function addTopic(name) {
    if (!name) return;
    if (!Store.data.topics.includes(name)) {
      Store.data.topics.push(name);
      Store.save();
    }
    render();
  }

  function removeTopic(name) {
    Store.data.topics = Store.data.topics.filter(t => t !== name);
    Store.save();
    render();
  }

  function locate() {
    if (!navigator.geolocation) return toast('Геолокация недоступна');
    navigator.geolocation.getCurrentPosition(async pos => {
      const lat = String(pos.coords.latitude);
      const lon = String(pos.coords.longitude);
      try {
        await api.put('/api/settings', { lat, lon });
        Store.settings.lat = lat;
        Store.settings.lon = lon;
        toast('Место сохранено');
        DayView.refreshWeather();
        render();
      } catch (e) {
        toast('Не сохранено: ' + e.message);
      }
    }, () => toast('Не удалось определить место'), { timeout: 10000 });
  }

  async function uploadIcon(file) {
    if (file.size > 2 * 1024 * 1024) return toast('Файл больше 2 МБ');
    try {
      await api.req('PUT', '/api/icon', file, { headers: { 'Content-Type': file.type } });
      toast('Иконка сохранена');
      render();
    } catch (e) {
      toast('Ошибка: ' + e.message);
    }
  }

  async function importSql(file) {
    if (!window.confirm('Импорт заменит все данные дневника. Продолжить?')) return;
    try {
      const r = await api.req('POST', '/api/db/import', file, { headers: { 'Content-Type': 'text/plain' } });
      toast(`Загружено команд: ${r.statements}`);
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      toast('Ошибка импорта: ' + e.message);
    }
  }

  async function logout() {
    try { await api.post('/api/logout'); } catch { /* всё равно уходим на вход */ }
    location.replace('/auth.html');
  }

  function onClick(e) {
    const rm = e.target.closest('[data-remove-topic]');
    if (rm) return removeTopic(rm.dataset.removeTopic);
    if (e.target.closest('[data-locate]')) return locate();
    if (e.target.closest('[data-notify]')) return DatesView.requestPermission().then(render);
    if (e.target.closest('[data-logout]')) return logout();
  }

  function onChange(e) {
    if (e.target.id === 'icon-input' && e.target.files[0]) return uploadIcon(e.target.files[0]);
    if (e.target.id === 'sql-import' && e.target.files[0]) return importSql(e.target.files[0]);
  }

  return { init, render };
})();
