'use strict';
const crypto = require('crypto');

const COOKIE = 'diary_session';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map();

const clientIp = req => req.socket.remoteAddress || 'unknown';
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

function isSecure(req) {
  return Boolean(req.socket.encrypted) || req.headers['x-forwarded-proto'] === 'https';
}

function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function isBlocked(req) {
  const f = fails.get(clientIp(req));
  if (!f) return false;
  if (Date.now() - f.first > WINDOW_MS) {
    fails.delete(clientIp(req));
    return false;
  }
  return f.count >= MAX_FAILS;
}

function registerFail(req) {
  const ip = clientIp(req);
  const now = Date.now();
  const f = fails.get(ip);
  if (!f || now - f.first > WINDOW_MS) fails.set(ip, { count: 1, first: now });
  else f.count += 1;
}

function clearFails(req) {
  fails.delete(clientIp(req));
}

async function createSession(pool, req, res) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  await pool.query('DELETE FROM sessions WHERE expires_at < ?', [now]);
  await pool.query(
    'INSERT INTO sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)',
    [hashToken(token), now + SESSION_MS, now]
  );
  const parts = [`${COOKIE}=${token}`, 'HttpOnly', 'SameSite=Strict', 'Path=/', `Max-Age=${SESSION_MS / 1000}`];
  if (isSecure(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function isLoggedIn(pool, req) {
  if (!pool) return false;
  const token = readCookie(req, COOKIE);
  if (!token) return false;
  const [rows] = await pool.query('SELECT expires_at FROM sessions WHERE token_hash = ?', [hashToken(token)]);
  return rows.length > 0 && Number(rows[0].expires_at) > Date.now();
}

async function destroySession(pool, req) {
  const token = readCookie(req, COOKIE);
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
}

function clearCookie(res, req) {
  const parts = [`${COOKIE}=`, 'HttpOnly', 'SameSite=Strict', 'Path=/', 'Max-Age=0'];
  if (isSecure(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

module.exports = {
  createSession, isLoggedIn, destroySession, clearCookie,
  isBlocked, registerFail, clearFails
};
