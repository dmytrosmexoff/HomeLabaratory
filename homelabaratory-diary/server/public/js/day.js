'use strict';

const DayView = (() => {
  let current = todayKey();
  const root = () => document.getElementById('view-day');

  function init() {
    const el = root();
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.addEventListener('keydown', e => {
      if (e.target.id === 'new-topic' && e.key === 'Enter') {
        e.preventDefault();
        addTopic(e.target.value.trim());
      }
    });
  }

  function render() {
    const d = Store.day(current);
    const isToday = current === todayKey();
    root().innerHTML = `
      <div class="day-head">
        <button class="ghost icon" data-shift="-1" aria-label="Предыдущий день">‹</button>
        <input type="date" id="day-date" value="${current}">
        <button class="ghost icon" data-shift="1" aria-label="Следующий день">›</button>
      </div>
      <p class="muted center">${esc(formatLong(parseKey(current)))}${isToday ? ' · сегодня' : ''}</p>

      ${weatherCard(d)}

      ${card('Настроение · до трёх', `
        <div class="moods">
          ${MOODS.map(m => `<button class="mood${d.moods.includes(m.e) ? ' on' : ''}" data-mood="${m.e}" title="${m.label}" aria-label="${m.label}">${m.e}</button>`).join('')}
        </div>`)}

      ${card('Темы', `
        <div class="chips">${topicChips(d)}</div>
        <div class="add-topic">
          <input id="new-topic" placeholder="Новая тема, Enter" maxlength="40">
        </div>`)}

      ${card('Заметка', `
        <textarea id="day-note" placeholder="Как прошёл день?">${esc(d.note)}</textarea>`)}

      ${card('Фото и видео', `
        <div class="media-grid">${mediaItems(d)}</div>
        <label class="file-btn">+ Добавить
          <input type="file" id="media-input" accept="image/*,video/*" multiple class="sr-only">
        </label>`)}
    `;
  }

  function weatherCard(d) {
    const w = d.weather;
    const body = w
      ? `<span class="wx">${wxIcon(w.code)}</span> ${w.temp}°C`
      : 'Погода появится, когда задано место (Настройки → Место для погоды)';
    return card('Погода', `<p class="weather-text">${body}</p>`);
  }

  function topicChips(d) {
    const list = Store.data.topics.map(t =>
      `<button class="chip${d.topics.includes(t) ? ' on' : ''}" data-topic="${esc(t)}">${esc(t)}</button>`
    ).join('');
    return list || '<span class="muted">Добавьте первую тему ниже или в настройках</span>';
  }

  function mediaItems(d) {
    const items = d.media.map(id => {
      const m = Store.mediaById(id);
      if (!m) return '';
      const src = `/api/media/${id}`;
      const el = m.kind === 'video'
        ? `<video src="${src}" controls preload="metadata" playsinline></video>`
        : `<img src="${src}" loading="lazy" alt="${esc(m.name)}">`;
      return `<div class="media-item">${el}<button class="ghost small" data-del-media="${id}">Удалить</button></div>`;
    }).join('');
    return items || '<p class="muted">Пока пусто</p>';
  }

  function go(date) {
    current = keyOf(date);
    render();
  }

  function toggleMood(emoji) {
    const d = Store.day(current);
    let moods = d.moods.slice();
    if (moods.includes(emoji)) {
      moods = moods.filter(m => m !== emoji);
    } else if (moods.length >= 3) {
      toast('Можно выбрать не больше трёх');
      return;
    } else {
      moods.push(emoji);
    }
    Store.setDay(current, { moods });
    render();
  }

  function toggleTopic(name) {
    const d = Store.day(current);
    const topics = d.topics.includes(name) ? d.topics.filter(t => t !== name) : [...d.topics, name];
    Store.setDay(current, { topics });
    render();
  }

  function addTopic(name) {
    if (!name) return;
    if (!Store.data.topics.includes(name)) Store.data.topics.push(name);
    const d = Store.day(current);
    if (!d.topics.includes(name)) Store.setDay(current, { topics: [...d.topics, name] });
    else Store.save();
    render();
  }

  async function uploadFiles(files) {
    for (const file of files) {
      toast(`Загрузка: ${file.name}`);
      try {
        const item = await api.req('POST', '/api/media', file, {
          headers: { 'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name) }
        });
        Store.media.unshift(item);
        Store.setDay(current, { media: [...Store.day(current).media, item.id] });
      } catch (e) {
        toast('Ошибка загрузки: ' + e.message);
      }
    }
    render();
  }

  async function removeMedia(id) {
    if (!window.confirm('Удалить файл?')) return;
    try {
      await api.del(`/api/media/${id}`);
      Store.media = Store.media.filter(m => m.id !== id);
      Store.setDay(current, { media: Store.day(current).media.filter(x => x !== id) });
      render();
    } catch (e) {
      toast('Ошибка: ' + e.message);
    }
  }

  function onClick(e) {
    const shift = e.target.closest('[data-shift]');
    if (shift) return go(addDays(parseKey(current), Number(shift.dataset.shift)));
    const mood = e.target.closest('[data-mood]');
    if (mood) return toggleMood(mood.dataset.mood);
    const topic = e.target.closest('[data-topic]');
    if (topic) return toggleTopic(topic.dataset.topic);
    const del = e.target.closest('[data-del-media]');
    if (del) return removeMedia(del.dataset.delMedia);
  }

  function onInput(e) {
    if (e.target.id === 'day-note') Store.setDay(current, { note: e.target.value });
  }

  function onChange(e) {
    if (e.target.id === 'day-date' && e.target.value) return go(parseKey(e.target.value));
    if (e.target.id === 'media-input') {
      const list = [...e.target.files];
      e.target.value = '';
      uploadFiles(list);
    }
  }

  /** Погода Open-Meteo без ключа. Сохраняется в записи дня при каждом открытии приложения. */
  async function refreshWeather() {
    const { lat, lon } = Store.settings;
    if (!lat || !lon) return;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;
      const res = await fetch(url);
      const j = await res.json();
      Store.setDay(todayKey(), {
        weather: {
          temp: Math.round(j.current.temperature_2m),
          code: j.current.weather_code,
          savedAt: Date.now()
        }
      });
      if (current === todayKey()) render();
    } catch {
      /* без сети просто не обновляем погоду */
    }
  }

  return { init, render, open: key => { current = key; render(); }, refreshWeather };
})();
