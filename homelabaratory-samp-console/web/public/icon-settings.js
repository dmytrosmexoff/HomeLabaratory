/*
 * Настройка иконки приложения.
 * Иконка используется для PWA и значка при добавлении приложения на экран «Домой»
 * (iPhone: Поделиться → На экран «Домой»; Android: Установить / Добавить на экран).
 *
 * Подключение:
 *   <link rel="stylesheet" href="/icon-settings.css">
 *   <script src="/icon-settings.js" defer></script>
 * Блок настроек появится в элементе с id="icon-settings" (или вызовите IconSettings.mount(el)).
 */
(function () {
  'use strict';

  var API = '/api/app-icon';
  var OUT_SIZE = 512;
  var MAX_INPUT_BYTES = 15 * 1024 * 1024;

  // Обновляет ссылки на иконку в <head>, чтобы значок на экране совпадал с настройкой.
  function applyLinks(bust) {
    var href = API + (bust ? '?v=' + bust : '');
    var touch = document.querySelector('link[rel="apple-touch-icon"]');
    if (!touch) {
      touch = document.createElement('link');
      touch.rel = 'apple-touch-icon';
      document.head.appendChild(touch);
    }
    touch.href = href;

    var icon = document.querySelector('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement('link');
      icon.rel = 'icon';
      document.head.appendChild(icon);
    }
    icon.href = href;
    icon.removeAttribute('type');
  }

  // Квадратная обрезка по центру и масштаб до 512×512, результат — PNG.
  function toPngDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var side = Math.min(img.naturalWidth, img.naturalHeight);
        var sx = (img.naturalWidth - side) / 2;
        var sy = (img.naturalHeight - side) / 2;
        var canvas = document.createElement('canvas');
        canvas.width = OUT_SIZE;
        canvas.height = OUT_SIZE;
        canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, OUT_SIZE, OUT_SIZE);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Не удалось открыть изображение'));
      };
      img.src = url;
    });
  }

  function readError(response) {
    return response.json().then(function (j) { return j.error; }, function () { return ''; });
  }

  function refresh(el) {
    var bust = Date.now();
    el.querySelector('.is-preview').src = API + '?v=' + bust;
    applyLinks(bust);
  }

  function mount(el) {
    if (!el || el.dataset.iconMounted) return;
    el.dataset.iconMounted = '1';
    el.classList.add('icon-settings');
    el.innerHTML =
      '<div class="is-card">' +
        '<h3 class="is-title">Иконка приложения</h3>' +
        '<p class="is-hint">Картинка для значка на главном экране телефона. Квадратное изображение ' +
        'обрезается по центру и сохраняется как 512×512. После смены заново добавьте приложение на экран.</p>' +
        '<div class="is-row">' +
          '<img class="is-preview" alt="" src="' + API + '">' +
          '<div class="is-actions">' +
            '<label class="is-btn is-primary">Загрузить иконку' +
              '<input type="file" accept="image/*" class="is-file" hidden>' +
            '</label>' +
            '<button type="button" class="is-btn is-reset">Вернуть стандартную</button>' +
          '</div>' +
        '</div>' +
        '<p class="is-status" role="status" aria-live="polite"></p>' +
      '</div>';

    var status = el.querySelector('.is-status');
    function say(text, isError) {
      status.textContent = text;
      status.classList.toggle('is-err', !!isError);
    }

    el.querySelector('.is-file').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\//.test(file.type)) return say('Выберите файл изображения', true);
      if (file.size > MAX_INPUT_BYTES) return say('Файл больше 15 МБ', true);

      say('Сохраняю…');
      toPngDataUrl(file)
        .then(function (dataUrl) {
          return fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: dataUrl })
          });
        })
        .then(function (r) {
          if (r.ok) return null;
          return readError(r).then(function (msg) { throw new Error(msg || 'Ошибка сохранения'); });
        })
        .then(function () {
          refresh(el);
          say('Иконка сохранена.');
        })
        .catch(function (err) { say(err.message, true); });
    });

    el.querySelector('.is-reset').addEventListener('click', function () {
      say('Возвращаю стандартную…');
      fetch(API, { method: 'DELETE' })
        .then(function (r) {
          if (!r.ok) throw new Error('Не удалось сбросить иконку');
          refresh(el);
          say('Стандартная иконка возвращена.');
        })
        .catch(function (err) { say(err.message, true); });
    });
  }

  window.IconSettings = { mount: mount, applyLinks: applyLinks };

  document.addEventListener('DOMContentLoaded', function () {
    applyLinks();
    mount(document.getElementById('icon-settings'));
  });
})();
