'use strict';
const crypto = require('crypto');
const db = require('./db');
const auth = require('./auth');
const { hashPassword, verifyPassword, encrypt, decrypt, newSecret, verifyTotp } = require('./crypto');
const { json, send, readBody, readJson, checkOrigin } = require('./http');

const MAX_MEDIA = 200 * 1024 * 1024;
const MAX_ICON = 2 * 1024 * 1024;
const SETTINGS_KEYS = ['lat', 'lon', 'place'];
const EMPTY_STATE = { days: {}, dates: [], topics: [] };
const SETUP_TTL = 15 * 60 * 1000;

let pendingSetup = null; // { secret, expires } — секрет первичной настройки 2FA, хранится только в памяти

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const safeDecode = s => { try { return decodeURIComponent(s); } catch { return s; } };

async function status(req) {
  const st = { dbConfigured: db.hasConfig(), dbConnected: db.isConnected(), setupDone: false, loggedIn: false };
  if (st.dbConnected) {
    const pool = db.getPool();
    const [rows] = await pool.query('SELECT id FROM app_user WHERE id = 1');
    st.setupDone = rows.length > 0;
    st.loggedIn = st.setupDone && (await auth.isLoggedIn(pool, req));
  }
  return st;
}

async function requireLogin(req, res) {
  if ((await status(req)).loggedIn) return true;
  json(res, 401, { error: 'Нужен вход' });
  return false;
}

/** Управлять базой можно до настройки или после входа. */
async function canManageDb(req) {
  const st = await status(req);
  return !st.setupDone || st.loggedIn;
}

async function login(req, res, verify) {
  if (auth.isBlocked(req)) return json(res, 429, { error: 'Слишком много попыток. Подождите 15 минут' });
  const st = await status(req);
  if (!st.setupDone) return json(res, 409, { error: 'Сначала выполните настройку' });
  const pool = db.getPool();
  const [[user]] = await pool.query('SELECT totp_secret, backup_hash FROM app_user WHERE id = 1');
  if (!verify(user)) {
    auth.registerFail(req);
    return json(res, 401, { error: 'Неверные данные для входа' });
  }
  auth.clearFails(req);
  await auth.createSession(pool, req, res);
  return json(res, 200, { ok: true });
}

async function handle(req, res, url) {
  const { method } = req;
  const p = url.pathname;

  // Иконка для манифеста и iOS: из базы, если загружена, иначе — файл по умолчанию.
  if (method === 'GET' && /^\/(icon-192|icon-512|apple-touch-icon)\.png$/.test(p)) {
    if (db.isConnected()) {
      const [rows] = await db.getPool().query('SELECT mime, data FROM app_icon WHERE id = 1');
      if (rows.length) return send(res, 200, rows[0].data, { 'Content-Type': rows[0].mime, 'Cache-Control': 'no-cache' });
    }
    return false;
  }

  if (!p.startsWith('/api/')) return false;

  if (['POST', 'PUT', 'DELETE'].includes(method) && !checkOrigin(req)) {
    return json(res, 403, { error: 'Запрос отклонён' });
  }

  if (method === 'GET' && p === '/api/auth/status') return json(res, 200, await status(req));

  // База данных
  if (p === '/api/db/config') {
    if (!(await canManageDb(req))) return json(res, 401, { error: 'Нужен вход' });
    if (method === 'GET') {
      return json(res, 200, { configured: db.hasConfig(), connected: db.isConnected(), ...(db.publicConfig() || {}) });
    }
    if (method === 'POST') {
      try {
        await db.configure(await readJson(req));
      } catch (e) {
        return json(res, 400, { error: e.message });
      }
      return json(res, 200, { ok: true });
    }
  }

  if (method === 'POST' && p === '/api/db/import') {
    if (!(await canManageDb(req))) return json(res, 401, { error: 'Нужен вход' });
    const sql = (await readBody(req, MAX_MEDIA)).toString('utf8');
    try {
      return json(res, 200, { ok: true, statements: await db.importSql(sql) });
    } catch (e) {
      return json(res, e.status || 400, { error: e.message });
    }
  }

  if (method === 'GET' && p === '/api/db/export') {
    if (!(await requireLogin(req, res))) return;
    const sql = await db.exportSql();
    const name = `diary-${new Date().toISOString().slice(0, 10)}.sql`;
    return send(res, 200, Buffer.from(sql, 'utf8'), {
      'Content-Type': 'application/sql; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`
    });
  }

  // Первичная настройка и вход
  if (method === 'POST' && p === '/api/setup') {
    const st = await status(req);
    if (!st.dbConnected) return json(res, 503, { error: 'Сначала подключите базу' });
    if (st.setupDone) return json(res, 409, { error: 'Настройка уже выполнена' });
    const secret = newSecret();
    pendingSetup = { secret, expires: Date.now() + SETUP_TTL };
    return json(res, 200, { secret, otpauth: `otpauth://totp/Diary?secret=${secret}&issuer=Diary` });
  }

  if (method === 'POST' && p === '/api/setup/confirm') {
    const st = await status(req);
    if (!st.dbConnected || st.setupDone) return json(res, 409, { error: 'Настройка недоступна' });
    const body = await readJson(req);
    if (!pendingSetup || pendingSetup.expires < Date.now()) {
      return json(res, 400, { error: 'Время настройки истекло, начните заново' });
    }
    if (!verifyTotp(pendingSetup.secret, body.code)) return json(res, 400, { error: 'Неверный код из приложения' });
    const backup = String(body.backupPassword || '');
    if (backup.length < 8) return json(res, 400, { error: 'Запасной пароль: минимум 8 символов' });
    const pool = db.getPool();
    await pool.query(
      'INSERT INTO app_user (id, backup_hash, totp_secret, created_at) VALUES (1, ?, ?, ?)',
      [hashPassword(backup), encrypt(pendingSetup.secret), Date.now()]
    );
    pendingSetup = null;
    await auth.createSession(pool, req, res);
    return json(res, 200, { ok: true });
  }

  if (method === 'POST' && p === '/api/login') {
    const body = await readJson(req);
    return login(req, res, user => verifyTotp(decrypt(user.totp_secret), body.code));
  }

  if (method === 'POST' && p === '/api/login/backup') {
    const body = await readJson(req);
    return login(req, res, user => verifyPassword(body.password, user.backup_hash));
  }

  if (method === 'POST' && p === '/api/logout') {
    if (db.isConnected()) await auth.destroySession(db.getPool(), req);
    auth.clearCookie(res, req);
    return json(res, 200, { ok: true });
  }

  // Данные дневника (всё в одном JSON)
  if (p === '/api/state') {
    if (!(await requireLogin(req, res))) return;
    const pool = db.getPool();
    if (method === 'GET') {
      const [rows] = await pool.query("SELECT data FROM docs WHERE id = 'diary'");
      return json(res, 200, rows.length ? JSON.parse(rows[0].data) : EMPTY_STATE);
    }
    if (method === 'PUT') {
      const body = await readJson(req, 10 * 1024 * 1024);
      if (!isObj(body.days) || !Array.isArray(body.dates) || !Array.isArray(body.topics)) {
        return json(res, 400, { error: 'Неверный формат данных' });
      }
      await pool.query(
        "INSERT INTO docs (id, data, updated_at) VALUES ('diary', ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = VALUES(updated_at)",
        [JSON.stringify(body), Date.now()]
      );
      return json(res, 200, { ok: true });
    }
  }

  // Фото и видео
  if (p === '/api/media') {
    if (!(await requireLogin(req, res))) return;
    const pool = db.getPool();
    if (method === 'GET') {
      const [rows] = await pool.query('SELECT id, kind, mime, name, size, created_at FROM media ORDER BY created_at DESC');
      return json(res, 200, rows);
    }
    if (method === 'POST') {
      const mime = String(req.headers['content-type'] || '').split(';')[0].trim();
      if (!/^(image|video)\//.test(mime)) return json(res, 400, { error: 'Нужны фото или видео' });
      const name = safeDecode(req.headers['x-filename'] || 'file').slice(0, 255);
      const data = await readBody(req, MAX_MEDIA);
      const item = {
        id: crypto.randomBytes(12).toString('hex'),
        kind: mime.startsWith('video/') ? 'video' : 'photo',
        mime,
        name,
        size: data.length,
        created_at: Date.now()
      };
      await pool.query(
        'INSERT INTO media (id, kind, mime, name, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [item.id, item.kind, item.mime, item.name, item.size, data, item.created_at]
      );
      return json(res, 201, item);
    }
  }

  const mediaMatch = /^\/api\/media\/([a-f0-9]{24})$/.exec(p);
  if (mediaMatch) {
    if (!(await requireLogin(req, res))) return;
    const pool = db.getPool();
    const id = mediaMatch[1];
    if (method === 'GET') {
      const [rows] = await pool.query('SELECT mime, size, data FROM media WHERE id = ?', [id]);
      if (!rows.length) return json(res, 404, { error: 'Файл не найден' });
      const { mime, size, data } = rows[0];
      const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
      if (range) {
        const [, a, b] = range;
        const start = a === '' ? size - Number(b) : Number(a);
        const end = Math.min(b !== '' && a !== '' ? Number(b) : size - 1, size - 1);
        if (start > end || start < 0) {
          res.writeHead(416, { 'Content-Range': `bytes */${size}` });
          return res.end();
        }
        return send(res, 206, data.subarray(start, end + 1), {
          'Content-Type': mime,
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Accept-Ranges': 'bytes'
        });
      }
      return send(res, 200, data, { 'Content-Type': mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=86400' });
    }
    if (method === 'DELETE') {
      await pool.query('DELETE FROM media WHERE id = ?', [id]);
      return json(res, 200, { ok: true });
    }
  }

  // Иконка приложения
  if (p === '/api/icon') {
    if (method === 'GET') {
      if (!db.isConnected()) return json(res, 404, { error: 'Иконка не загружена' });
      const [rows] = await db.getPool().query('SELECT mime, data FROM app_icon WHERE id = 1');
      if (!rows.length) return json(res, 404, { error: 'Иконка не загружена' });
      return send(res, 200, rows[0].data, { 'Content-Type': rows[0].mime, 'Cache-Control': 'no-cache' });
    }
    if (method === 'PUT') {
      if (!(await requireLogin(req, res))) return;
      const mime = String(req.headers['content-type'] || '').split(';')[0].trim();
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(mime)) {
        return json(res, 400, { error: 'Нужен PNG, JPG или WebP' });
      }
      const data = await readBody(req, MAX_ICON);
      await db.getPool().query(
        'INSERT INTO app_icon (id, mime, data, updated_at) VALUES (1, ?, ?, ?) ON DUPLICATE KEY UPDATE mime = VALUES(mime), data = VALUES(data), updated_at = VALUES(updated_at)',
        [mime, data, Date.now()]
      );
      return json(res, 200, { ok: true });
    }
  }

  // Настройки приложения
  if (p === '/api/settings') {
    if (!(await requireLogin(req, res))) return;
    const pool = db.getPool();
    if (method === 'GET') {
      const [rows] = await pool.query('SELECT k, v FROM settings');
      return json(res, 200, Object.fromEntries(rows.map(r => [r.k, r.v])));
    }
    if (method === 'PUT') {
      const body = await readJson(req);
      for (const key of SETTINGS_KEYS) {
        if (!(key in body)) continue;
        await pool.query(
          'INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)',
          [key, String(body[key])]
        );
      }
      return json(res, 200, { ok: true });
    }
  }

  return json(res, 404, { error: 'Не найдено' });
}

module.exports = { handle };
