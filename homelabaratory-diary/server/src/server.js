'use strict';
const http = require('http');
const path = require('path');
const { initKey } = require('./crypto');
const db = require('./db');
const routes = require('./routes');
const { json, serveStatic } = require('./http');

const PORT = Number(process.env.PORT) || 3743;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const handled = await routes.handle(req, res, url);
    if (handled === false) serveStatic(res, PUBLIC_DIR, url.pathname);
  } catch (err) {
    console.error(err);
    if (res.headersSent) return res.end();
    const status = err.status || 500;
    json(res, status, { error: err.status ? err.message : 'Внутренняя ошибка сервера' });
  }
});

async function start() {
  const secret = process.env.APP_SECRET || '';
  if (secret.length < 16) {
    console.error('Задайте APP_SECRET длиной от 16 символов. Не меняйте его после регистрации.');
    process.exit(1);
  }
  initKey(secret);
  await db.init();
  server.listen(PORT, () => console.log(`Дневник запущен на порту ${PORT}`));
}

start();
