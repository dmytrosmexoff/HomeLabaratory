'use strict';
const crypto = require('crypto');

const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
let masterKey = null;

/** Ключ шифрования выводится из APP_SECRET. Вызывается один раз при старте. */
function initKey(secret) {
  masterKey = crypto.scryptSync(secret, 'diary-master-v1', 32);
}

function encrypt(text) {
  if (!masterKey) throw new Error('Ключ шифрования не инициализирован');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', masterKey, iv);
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
}

function decrypt(b64) {
  const buf = Buffer.from(b64, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey, buf.subarray(0, 12));
  decipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 64, SCRYPT_OPTS);
  return ['scrypt', SCRYPT_OPTS.N, salt.toString('base64'), hash.toString('base64')].join('$');
}

function verifyPassword(password, stored) {
  const [alg, n, saltB64, hashB64] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = crypto.scryptSync(String(password), Buffer.from(saltB64, 'base64'), expected.length, {
    ...SCRYPT_OPTS,
    N: Number(n)
  });
  return crypto.timingSafeEqual(expected, actual);
}

function base32Encode(buf) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(str) {
  let bits = 0, value = 0;
  const out = [];
  for (const ch of String(str).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = ((value << 5) | B32.indexOf(ch)) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(key, counter, digits = 6) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', key).update(msg).digest();
  const o = h[h.length - 1] & 0x0f;
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}

/** Код TOTP для заданного времени (мс). Нужен для проверки по эталонным векторам RFC 6238. */
function totp(secret, timeMs = Date.now(), digits = 6, step = 30) {
  return hotp(base32Decode(secret), Math.floor(timeMs / 1000 / step), digits);
}

/** Проверка кода с окном ±window шагов (по 30 секунд). */
function verifyTotp(secret, code, window = 1) {
  const c = String(code || '').replace(/\s+/g, '');
  if (!secret || !/^\d{6}$/.test(c)) return false;
  const key = base32Decode(secret);
  const counter = Math.floor(Date.now() / 30000);
  const given = Buffer.from(c);
  let ok = false;
  for (let w = -window; w <= window; w++) {
    const expected = Buffer.from(hotp(key, counter + w));
    if (crypto.timingSafeEqual(expected, given)) ok = true;
  }
  return ok;
}

function newSecret() {
  return base32Encode(crypto.randomBytes(20));
}

module.exports = {
  initKey, encrypt, decrypt, hashPassword, verifyPassword,
  base32Encode, base32Decode, hotp, totp, verifyTotp, newSecret
};
