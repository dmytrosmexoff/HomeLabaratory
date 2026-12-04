'use strict';
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const { Client, utils } = require('ssh2');

const DATA = process.env.DATA_DIR || '/data';
fs.mkdirSync(DATA, { recursive: true });
const SETTINGS_FILE = path.join(DATA, 'settings.json');
const JOBS_FILE = path.join(DATA, 'jobs.json');
const BOOT_FILE = path.join(DATA, 'boot.json');
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

// ---------- состояние ----------
let settings = {
  host: 'host.docker.internal', port: 22, username: 'umbrel',
  authType: 'password', password: '', privateKey: '', publicKey: '',
  stopOnError: true, timeout: 0,
  startup: [], startupEnabled: true, startupDelay: 15, startupOnlyBoot: true,
  sudoPassword: '', autoSudo: true, autoYes: false,
  ...readJson(SETTINGS_FILE, {}),
};
const nid = () => crypto.randomBytes(5).toString('hex');
if (!Array.isArray(settings.startup)) settings.startup = [];
for (const x of settings.startup) if (!x.id) x.id = nid();
if (typeof settings.ignoreErrors !== 'boolean') settings.ignoreErrors = settings.stopOnError === false;
let jobs = readJson(JOBS_FILE, []);
let nextId = jobs.reduce((m, j) => Math.max(m, j.id), 0) + 1;
let paused = false;
let active = null; // { job, conn, stream, finish }

for (const j of jobs) {
  if (j.status === 'running') {
    j.status = 'failed'; j.prompt = null;
    j.output += '\n[приложение было перезапущено во время выполнения]\n';
  }
}

const saveSettings = () => fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), { mode: 0o600 });
let saveTimer;
const saveJobs = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => fs.writeFile(JOBS_FILE, JSON.stringify(jobs), () => {}), 400);
};

// ---------- http + websocket ----------
const app = express();

// Иконка приложения (загрузка в настройках, PWA-манифест). Подключено до express.json, чтобы не читать тело дважды.
const { createIconRoute } = require('./icon-route');
const iconRoute = createIconRoute({
  dataDir: DATA,
  defaultIcon: path.join(__dirname, 'public', 'default-icon.png'),
  appName: 'SSH Runner',
  shortName: 'SSH Runner',
  themeColor: '#6aa6ff',
  backgroundColor: '#12161c',
});
app.use(async (req, res, next) => {
  try { if (await iconRoute(req, res)) return; next(); } catch (e) { next(e); }
});
app.use(express.json({ limit: '1mb' }));
const VERSION = readJson(path.join(__dirname, 'package.json'), {}).version || '?';
app.use(express.static(path.join(__dirname, 'public'), { etag: false, setHeaders: (res) => res.setHeader('Cache-Control', 'no-store') }));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const broadcast = (o) => {
  const s = JSON.stringify(o);
  for (const c of wss.clients) if (c.readyState === 1) c.send(s);
};

const meta = (j) => ({
  id: j.id, cmd: j.cmd, status: j.status, code: j.code, created: j.created,
  started: j.started, finished: j.finished, prompt: j.prompt, promptText: j.promptText,
  size: j.output.length, auto: !!j.auto,
});
const pubSettings = () => ({
  host: settings.host, port: settings.port, username: settings.username,
  authType: settings.authType, hasPassword: !!settings.password, hasKey: !!settings.privateKey,
  publicKey: settings.publicKey, ignoreErrors: settings.ignoreErrors, timeout: settings.timeout,
  hasSudo: !!settings.sudoPassword, autoSudo: settings.autoSudo, autoYes: settings.autoYes,
});
const sendState = () => broadcast({ type: 'state', paused });

// ---------- вывод ----------
const clean = (s) => s
  .replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g, '')
  .replace(/\x1b\][^\x07]*(\x07|\x1b\\)/g, '')
  .replace(/\r\n/g, '\n').replace(/\r/g, '\n');

function append(j, raw) {
  const t = clean(raw);
  if (!t) return;
  j.output += t;
  if (j.output.length > 200000) j.output = '[… начало обрезано …]\n' + j.output.slice(-190000);
  broadcast({ type: 'out', id: j.id, text: t, len: j.output.length });
  saveJobs();
}

// запросы подтверждения / пароля
const YN = /(\[y\/n\]|\(y\/n\)|\[yes\/no\]|\(yes\/no[^)]*\)\??|continue\?)\s*:?\s*$/i;
const SECRET = /(password|passphrase|пароль)[^\n]*:\s*$/i;
function autoReply(j, p, last, n) {
  if (!active || active.job !== j || !active.stream) return false;
  j.cnt = j.cnt || {};
  let text, note;
  if (p === 'yesno' && settings.autoYes) {
    if ((j.cnt.y = (j.cnt.y || 0) + 1) > 100) return false;
    text = /yes\/no/i.test(last) ? 'yes' : 'y'; note = 'отправлен ответ «да»';
  } else if (p === 'secret' && settings.autoSudo && settings.sudoPassword && /\[sudo\]/i.test(last)) {
    if ((j.cnt.s = (j.cnt.s || 0) + 1) > 2) return false; // неверный пароль: дальше отвечает человек
    text = settings.sudoPassword; note = 'введён сохранённый пароль sudo';
  } else return false;
  j.ans = { n, t: last.trim() };
  active.stream.write(text + '\n');
  append(j, '\n[SSH Runner: ' + note + ']\n');
  return true;
}

function detect(j) {
  const lines = j.output.split('\n');
  const last = lines.pop();
  const p = YN.test(last) ? 'yesno' : SECRET.test(last) ? 'secret' : null;
  if (p && j.ans && j.ans.n === lines.length && j.ans.t === last.trim()) return; // уже отвечали на этот запрос
  if (p && autoReply(j, p, last, lines.length)) return;
  if (p !== j.prompt) {
    j.prompt = p; j.promptText = p ? last.trim().slice(-200) : '';
    broadcast({ type: 'job', job: meta(j) });
  }
}

// ---------- очередь ----------
const connOpts = (extra = {}) => {
  const o = { host: settings.host, port: +settings.port || 22, username: settings.username, readyTimeout: 15000, ...extra };
  if (!o.password && settings.authType === 'key') o.privateKey = settings.privateKey;
  else if (!o.password) o.password = settings.password;
  return o;
};

function tick() {
  if (active || paused) return;
  const job = jobs.find((j) => j.status === 'queued');
  if (job) runJob(job);
}

function runJob(job) {
  const conn = new Client();
  let timer = null, done = false;
  job.status = 'running'; job.started = Date.now();
  broadcast({ type: 'job', job: meta(job) });

  const finish = (status, code) => {
    if (done) return;
    done = true; clearTimeout(timer);
    job.status = status; job.code = code; job.finished = Date.now(); job.prompt = null;
    try { conn.end(); } catch {}
    active = null;
    trim(); saveJobs();
    broadcast({ type: 'job', job: meta(job) });
    // ручная остановка всегда ставит очередь на паузу, ошибка - только если ошибки не игнорируются
    if (status === 'cancelled' || (status === 'failed' && !settings.ignoreErrors)) { paused = true; sendState(); }
    tick();
  };
  active = { job, conn, stream: null, finish };

  if (+settings.timeout > 0) {
    timer = setTimeout(() => { job.timedOut = true; append(job, '\n[превышен таймаут]\n'); stopActive(); }, settings.timeout * 1000);
  }

  conn.on('ready', () => {
    conn.exec(job.cmd, { pty: { term: 'xterm' } }, (err, stream) => {
      if (err) { append(job, '[SSH] ' + err.message + '\n'); return finish('failed', null); }
      if (job.cancel) { stream.close(); return finish('cancelled', null); }
      stream.setEncoding('utf8');
      active.stream = stream;
      stream.on('data', (d) => { append(job, d); detect(job); });
      stream.on('close', (code) => finish(code === 0 ? 'done' : job.timedOut ? 'failed' : job.cancel ? 'cancelled' : 'failed', code ?? null));
    });
  });
  conn.on('error', (e) => { append(job, '[SSH] ' + e.message + '\n'); finish('failed', null); });
  conn.connect(connOpts());
}

function stopActive() {
  const a = active;
  if (!a) return;
  a.job.cancel = true;
  try { a.stream && a.stream.write('\x03'); } catch {}
  setTimeout(() => {
    if (active === a) { append(a.job, '\n[прервано принудительно]\n'); a.finish(a.job.timedOut ? 'failed' : 'cancelled', null); }
  }, 3000);
}

function trim() {
  const fin = jobs.filter((j) => j.status !== 'queued' && j.status !== 'running');
  if (fin.length > 150) {
    const drop = new Set(fin.slice(0, fin.length - 150).map((j) => j.id));
    jobs = jobs.filter((j) => !drop.has(j.id));
  }
}

// ---------- ssh-хелпер для проверки и установки ключа ----------
function sshExec(opts, cmd) {
  return new Promise((resolve) => {
    const c = new Client();
    let out = '';
    c.on('ready', () => {
      c.exec(cmd, (e, s) => {
        if (e) { c.end(); return resolve({ ok: false, out: e.message }); }
        s.on('data', (d) => (out += d));
        s.stderr.on('data', (d) => (out += d));
        s.on('close', (code) => { c.end(); resolve({ ok: code === 0, out: out.trim() }); });
      });
    });
    c.on('error', (e) => resolve({ ok: false, out: e.message }));
    c.connect(opts);
  });
}

// ---------- API ----------
app.get('/api/state', (q, r) => r.json({ version: VERSION, settings: pubSettings(), startup: pubStartup(), paused, jobs: jobs.map(meta) }));

app.get('/api/jobs/:id', (q, r) => {
  const j = jobs.find((x) => x.id == q.params.id);
  j ? r.json({ output: j.output }) : r.sendStatus(404);
});

function enqueue(cmds, auto) {
  for (const cmd of cmds) {
    jobs.push({ id: nextId++, cmd, status: 'queued', code: null, output: '', prompt: null, promptText: '', created: Date.now(), auto: !!auto });
  }
  saveJobs(); broadcast({ type: 'reload' }); tick();
}

app.post('/api/jobs', (q, r) => {
  const lines = String(q.body.commands || '').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  enqueue(lines);
  r.json({ added: lines.length });
});

app.delete('/api/jobs/:id', (q, r) => {
  const j = jobs.find((x) => x.id == q.params.id);
  if (!j || j.status === 'running') return r.sendStatus(400);
  jobs = jobs.filter((x) => x !== j);
  saveJobs(); broadcast({ type: 'reload' }); r.json({ ok: true });
});

app.post('/api/queue/clear', (q, r) => {
  jobs = jobs.filter((j) => j.status !== 'queued');
  saveJobs(); broadcast({ type: 'reload' }); r.json({ ok: true });
});
app.post('/api/logs/clear', (q, r) => {
  jobs = jobs.filter((j) => j.status === 'queued' || j.status === 'running');
  saveJobs(); broadcast({ type: 'reload' }); r.json({ ok: true });
});
app.post('/api/ignore', (q, r) => {
  settings.ignoreErrors = !!q.body.value;
  saveSettings(); broadcast({ type: 'opts', ignoreErrors: settings.ignoreErrors });
  r.json({ ignoreErrors: settings.ignoreErrors });
});
app.post('/api/pause', (q, r) => { paused = true; sendState(); r.json({ paused }); });
app.post('/api/resume', (q, r) => { paused = false; sendState(); tick(); r.json({ paused }); });
app.post('/api/stop', (q, r) => { stopActive(); r.json({ ok: !!active }); });

app.post('/api/answer', (q, r) => {
  if (!active || !active.stream) return r.status(400).json({ ok: false });
  active.stream.write(String(q.body.text ?? '') + '\n');
  active.job.prompt = null; active.job.promptText = '';
  broadcast({ type: 'job', job: meta(active.job) });
  r.json({ ok: true });
});

app.post('/api/settings', (q, r) => {
  const b = q.body || {};
  if (b.host && String(b.host).trim()) settings.host = String(b.host).trim();
  settings.port = Math.min(65535, Math.max(1, +b.port || 22));
  if (b.username && String(b.username).trim()) settings.username = String(b.username).trim();
  settings.authType = b.authType === 'key' ? 'key' : 'password';
  if (b.password) settings.password = String(b.password);
  if (b.privateKey && String(b.privateKey).trim()) {
    settings.privateKey = String(b.privateKey).replace(/\r\n/g, '\n').trim() + '\n';
    settings.publicKey = '';
  }
  if (b.sudoPassword) settings.sudoPassword = String(b.sudoPassword);
  if (b.clearSudo) settings.sudoPassword = '';
  settings.autoSudo = !!b.autoSudo;
  settings.autoYes = !!b.autoYes;
  settings.timeout = Math.max(0, +b.timeout || 0);
  saveSettings(); r.json(pubSettings());
});

app.post('/api/keygen', (q, r) => {
  const k = utils.generateKeyPairSync('ed25519', { comment: 'ssh-runner' });
  settings.privateKey = k.private; settings.publicKey = k.public.trim(); settings.authType = 'key';
  saveSettings(); r.json(pubSettings());
});

app.post('/api/install-key', async (q, r) => {
  const pw = String(q.body.password || '');
  if (!settings.publicKey) return r.json({ ok: false, out: 'Сначала сгенерируйте ключ.' });
  if (!pw) return r.json({ ok: false, out: 'Введите пароль пользователя.' });
  const pub = settings.publicKey;
  const cmd = `mkdir -p ~/.ssh && chmod 700 ~/.ssh && touch ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && (grep -qxF '${pub}' ~/.ssh/authorized_keys || echo '${pub}' >> ~/.ssh/authorized_keys)`;
  const res = await sshExec({ host: settings.host, port: +settings.port || 22, username: settings.username, password: pw, readyTimeout: 10000 }, cmd);
  r.json({ ok: res.ok, out: res.ok ? 'Ключ установлен на хост.' : res.out });
});

app.post('/api/test', async (q, r) => {
  const res = await sshExec(connOpts({ readyTimeout: 10000 }), 'echo "подключено: $(whoami)@$(hostname)"');
  r.json(res);
});

// ---------- автозапуск ----------
let startupStatus = { state: 'idle', text: '' };
const setStartup = (state, text) => { startupStatus = { state, text }; broadcast({ type: 'startup', status: startupStatus }); };
const pubStartup = () => ({
  list: settings.startup, enabled: settings.startupEnabled, delay: settings.startupDelay,
  onlyBoot: settings.startupOnlyBoot, status: startupStatus,
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const enabledCmds = () => settings.startup.filter((x) => x.enabled).map((x) => x.cmd);

async function startupRoutine() {
  if (!settings.startupEnabled || !enabledCmds().length) return;
  setStartup('wait', 'Жду запуска сервера и SSH…');
  await sleep(settings.startupDelay * 1000);
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    const r = await sshExec(connOpts({ readyTimeout: 10000 }), 'cat /proc/sys/kernel/random/boot_id');
    if (r.ok) {
      const id = r.out.trim();
      const last = readJson(BOOT_FILE, {}).bootId;
      if (settings.startupOnlyBoot && id === last) {
        return setStartup('skip', 'Сервер не перезагружался, автозапуск пропущен.');
      }
      fs.writeFileSync(BOOT_FILE, JSON.stringify({ bootId: id }));
      const cmds = enabledCmds();
      enqueue(cmds, true);
      return setStartup('done', 'Команды автозапуска поставлены в очередь: ' + cmds.length + '.');
    }
    await sleep(5000);
  }
  setStartup('fail', 'Не удалось подключиться по SSH за 10 минут. Проверьте настройки подключения.');
}

app.post('/api/startup', (q, r) => {
  const b = q.body || {};
  if (Array.isArray(b.list)) {
    settings.startup = b.list.map((x) => ({ id: String(x.id || nid()), cmd: String(x.cmd || '').trim(), enabled: x.enabled !== false })).filter((x) => x.cmd);
  }
  if ('enabled' in b) settings.startupEnabled = !!b.enabled;
  if ('delay' in b) settings.startupDelay = Math.min(600, Math.max(0, +b.delay || 0));
  if ('onlyBoot' in b) settings.startupOnlyBoot = !!b.onlyBoot;
  saveSettings(); r.json(pubStartup());
});
app.post('/api/startup/add', (q, r) => {
  const lines = String(q.body.cmd || '').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  for (const cmd of lines) if (!settings.startup.some((x) => x.cmd === cmd)) settings.startup.push({ id: nid(), cmd, enabled: true });
  saveSettings(); r.json(pubStartup());
});
app.post('/api/startup/delete', (q, r) => {
  const b = q.body || {};
  if (b.all) settings.startup = [];
  else {
    const ids = new Set([].concat(b.id ?? []).map(String));
    settings.startup = settings.startup.filter((x) => !ids.has(x.id));
  }
  saveSettings(); r.json(pubStartup());
});
app.post('/api/startup/run', (q, r) => {
  const cmds = enabledCmds();
  enqueue(cmds, true); r.json({ added: cmds.length });
});

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'state', paused }));
  ws.send(JSON.stringify({ type: 'startup', status: startupStatus }));
});

server.listen(+process.env.PORT || 3000, () => { console.log('SSH Runner запущен'); tick(); startupRoutine(); });
