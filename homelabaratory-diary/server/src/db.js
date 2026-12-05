'use strict';
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { encrypt, decrypt } = require('./crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'db.enc');

/** Таблицы, которые попадают в экспорт и разрешены при импорте. */
const DATA_TABLES = ['app_user', 'docs', 'settings', 'media', 'app_icon'];

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS app_user (
     id TINYINT PRIMARY KEY,
     backup_hash VARCHAR(255) NOT NULL,
     totp_secret TEXT NOT NULL,
     created_at BIGINT NOT NULL
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash CHAR(64) PRIMARY KEY,
     expires_at BIGINT NOT NULL,
     created_at BIGINT NOT NULL
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS docs (
     id VARCHAR(64) PRIMARY KEY,
     data LONGTEXT NOT NULL,
     updated_at BIGINT NOT NULL
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS settings (
     k VARCHAR(64) PRIMARY KEY,
     v TEXT NOT NULL
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS media (
     id CHAR(24) PRIMARY KEY,
     kind VARCHAR(10) NOT NULL,
     mime VARCHAR(100) NOT NULL,
     name VARCHAR(255) NOT NULL,
     size BIGINT NOT NULL,
     data LONGBLOB NOT NULL,
     created_at BIGINT NOT NULL
   ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS app_icon (
     id TINYINT PRIMARY KEY,
     mime VARCHAR(100) NOT NULL,
     data MEDIUMBLOB NOT NULL,
     updated_at BIGINT NOT NULL
   ) DEFAULT CHARSET=utf8mb4`
];

const LINE_RE = /^(DELETE FROM|INSERT INTO) `(\w+)`/;

let pool = null;

const hasConfig = () => fs.existsSync(CONFIG_FILE);
const isConnected = () => pool !== null;

function readConfig() {
  if (!hasConfig()) return null;
  return JSON.parse(decrypt(fs.readFileSync(CONFIG_FILE, 'utf8')));
}

function publicConfig() {
  const c = readConfig();
  if (!c) return null;
  return { host: c.host, port: c.port, user: c.user, database: c.database };
}

function makePool(c) {
  return mysql.createPool({
    host: c.host,
    port: Number(c.port) || 3306,
    user: c.user,
    password: c.password,
    database: c.database,
    charset: 'utf8mb4',
    connectionLimit: 5,
    waitForConnections: true,
    multipleStatements: false,
    connectTimeout: 5000
  });
}

async function applySchema(p) {
  for (const sql of SCHEMA) await p.query(sql);
}

/** Проверяет подключение, создаёт таблицы и сохраняет конфиг в зашифрованный файл. */
async function configure(input) {
  const cfg = {
    host: String(input.host || '').trim(),
    port: Number(input.port) || 3306,
    user: String(input.user || '').trim(),
    password: String(input.password || ''),
    database: String(input.database || '').trim()
  };
  if (!cfg.host || !cfg.user || !cfg.database) throw new Error('Заполните хост, пользователя и имя базы');

  const candidate = makePool(cfg);
  try {
    await applySchema(candidate);
  } catch (e) {
    await candidate.end().catch(() => {});
    throw new Error('Не удалось подключиться к базе: ' + e.message);
  }
  if (pool) await pool.end().catch(() => {});
  pool = candidate;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, encrypt(JSON.stringify(cfg)), { mode: 0o600 });
}

/** Подключается к сохранённой базе при старте. Если базы нет, сервер покажет экран подключения. */
async function init() {
  if (!hasConfig()) return;
  try {
    const candidate = makePool(readConfig());
    await applySchema(candidate);
    pool = candidate;
  } catch (e) {
    console.error('База недоступна:', e.message);
  }
}

function getPool() {
  if (!pool) throw Object.assign(new Error('База не подключена'), { status: 503 });
  return pool;
}

/** Экспорт: DELETE + INSERT для каждой таблицы. Одна строка = одна команда. */
async function exportSql() {
  const p = getPool();
  const out = [`-- Дневник: экспорт ${new Date().toISOString()}`];
  for (const t of DATA_TABLES) {
    out.push(`DELETE FROM \`${t}\`;`);
    const [rows] = await p.query(`SELECT * FROM \`${t}\``);
    for (const row of rows) {
      const cols = Object.keys(row).map(c => `\`${c}\``).join(', ');
      const vals = Object.values(row).map(v => mysql.escape(v)).join(', ');
      out.push(`INSERT INTO \`${t}\` (${cols}) VALUES (${vals});`);
    }
  }
  return out.join('\n') + '\n';
}

/** Импорт: каждая строка должна начинаться с разрешённой команды, всё выполняется в транзакции. */
async function importSql(text) {
  const p = getPool();
  const statements = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('--')) continue;
    const m = LINE_RE.exec(line);
    if (!m || !DATA_TABLES.includes(m[2])) {
      throw Object.assign(new Error('Недопустимая строка в файле: ' + line.slice(0, 60)), { status: 400 });
    }
    statements.push(line.replace(/;$/, ''));
  }
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    for (const s of statements) await conn.query(s);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  return statements.length;
}

module.exports = {
  DATA_TABLES, hasConfig, isConnected, publicConfig, configure, init,
  getPool, exportSql, importSql
};
