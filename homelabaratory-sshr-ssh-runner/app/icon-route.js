'use strict';
/*
 * Иконка приложения для Node.js (raw http и Express).
 *   GET    /api/app-icon           — текущая иконка (своя или стандартная)
 *   POST   /api/app-icon           — загрузка {data: "data:image/png;base64,..."}
 *   DELETE /api/app-icon           — вернуть стандартную
 *   GET    /manifest.webmanifest   — манифест PWA с этой иконкой
 *
 * Возвращает async (req, res) => boolean: true, если запрос обработан.
 */
const fs = require('fs');
const path = require('path');

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_RAW_BYTES = 3 * 1024 * 1024;
const PNG_PREFIX = 'data:image/png;base64,';
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function mimeOf(buf) {
  if (buf.subarray(0, 4).equals(PNG_SIG)) return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.subarray(0, 4).toString() === 'RIFF') return 'image/webp';
  return 'application/octet-stream';
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_RAW_BYTES) {
        req.destroy();
        reject(Object.assign(new Error('Файл слишком большой'), { status: 413 }));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function createIconRoute({ dataDir, defaultIcon, appName, shortName, themeColor = '#1f2937', backgroundColor = '#12161c' }) {
  const customFile = path.join(dataDir, 'app-icon.png');
  fs.mkdirSync(dataDir, { recursive: true });

  return async function iconRoute(req, res) {
    const url = req.url.split('?')[0];

    if (url === '/manifest.webmanifest' && req.method === 'GET') {
      const manifest = {
        name: appName,
        short_name: shortName || appName,
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: backgroundColor,
        theme_color: themeColor,
        icons: [{ src: '/api/app-icon', sizes: '512x512' }],
      };
      res.writeHead(200, { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(JSON.stringify(manifest));
      return true;
    }

    if (url !== '/api/app-icon') return false;

    if (req.method === 'GET') {
      const buf = fs.readFileSync(fs.existsSync(customFile) ? customFile : defaultIcon);
      res.writeHead(200, { 'Content-Type': mimeOf(buf), 'Cache-Control': 'no-cache' });
      res.end(buf);
      return true;
    }

    if (req.method === 'POST') {
      let body;
      try {
        body = JSON.parse(await readBody(req));
      } catch (e) {
        sendJson(res, e.status || 400, { error: e.status ? e.message : 'Некорректный запрос' });
        return true;
      }
      const data = typeof body.data === 'string' ? body.data : '';
      if (!data.startsWith(PNG_PREFIX)) {
        sendJson(res, 400, { error: 'Нужна картинка в формате PNG' });
        return true;
      }
      const buf = Buffer.from(data.slice(PNG_PREFIX.length), 'base64');
      if (!buf.subarray(0, 4).equals(PNG_SIG)) {
        sendJson(res, 400, { error: 'Файл повреждён' });
        return true;
      }
      if (buf.length > MAX_BYTES) {
        sendJson(res, 413, { error: 'Картинка больше 2 МБ' });
        return true;
      }
      const tmp = customFile + '.tmp';
      fs.writeFileSync(tmp, buf);
      fs.renameSync(tmp, customFile);
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (req.method === 'DELETE') {
      fs.rmSync(customFile, { force: true });
      sendJson(res, 200, { ok: true });
      return true;
    }

    sendJson(res, 405, { error: 'Метод не поддерживается' });
    return true;
  };
}

module.exports = { createIconRoute };
