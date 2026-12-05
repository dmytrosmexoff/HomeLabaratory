'use strict';

(function () {
  const $ = id => document.getElementById(id);
  const STEPS = ['db', 'import', 'setup', 'login'];
  const show = step => STEPS.forEach(s => $('step-' + s).classList.toggle('hidden', s !== step));
  const fail = (id, msg) => { $(id).textContent = msg || ''; };

  async function prefillDb() {
    try {
      const cfg = await api.get('/api/db/config');
      if (!cfg.configured) return;
      const form = $('form-db');
      for (const k of ['host', 'port', 'user', 'database']) {
        if (cfg[k] !== undefined) form.elements[k].value = cfg[k];
      }
    } catch { /* форма останется пустой */ }
  }

  async function beginSetup() {
    fail('err-setup', '');
    try {
      const r = await api.post('/api/setup');
      $('setup-secret').textContent = r.secret;
      $('setup-link').href = r.otpauth;
      show('setup');
    } catch (err) {
      if (err.status === 409) return route();
      toast(err.message);
    }
  }

  async function route() {
    const st = await api.get('/api/auth/status');
    if (st.loggedIn) return location.replace('/');
    if (!st.dbConnected) {
      await prefillDb();
      if (st.dbConfigured) fail('err-db', 'База недоступна. Проверьте данные и попробуйте снова.');
      return show('db');
    }
    if (!st.setupDone) return show('import');
    show('login');
  }

  // Шаг 1: подключение базы
  $('form-db').addEventListener('submit', async e => {
    e.preventDefault();
    fail('err-db', '');
    try {
      await api.post('/api/db/config', Object.fromEntries(new FormData(e.target)));
      show('import');
    } catch (err) {
      fail('err-db', err.message);
    }
  });

  // Шаг 2: импорт SQL или пропуск
  $('btn-import').addEventListener('click', async () => {
    const file = $('sql-file').files[0];
    if (!file) return fail('err-import', 'Выберите .sql файл или пропустите шаг');
    fail('err-import', '');
    try {
      await api.req('POST', '/api/db/import', file, { headers: { 'Content-Type': 'text/plain' } });
      const st = await api.get('/api/auth/status');
      if (st.setupDone) show('login');
      else beginSetup();
    } catch (err) {
      fail('err-import', err.message);
    }
  });
  $('btn-skip').addEventListener('click', beginSetup);

  // Шаг 3: 2FA и запасной пароль
  $('form-setup').addEventListener('submit', async e => {
    e.preventDefault();
    fail('err-setup', '');
    const f = e.target.elements;
    if (f.backup.value !== f.backup2.value) return fail('err-setup', 'Пароли не совпадают');
    try {
      await api.post('/api/setup/confirm', { code: f.code.value, backupPassword: f.backup.value });
      location.replace('/');
    } catch (err) {
      fail('err-setup', err.message);
    }
  });

  // Вход
  $('form-login').addEventListener('submit', async e => {
    e.preventDefault();
    fail('err-login', '');
    try {
      await api.post('/api/login', { code: e.target.elements.code.value });
      location.replace('/');
    } catch (err) {
      fail('err-login', err.message);
    }
  });

  $('form-backup').addEventListener('submit', async e => {
    e.preventDefault();
    fail('err-backup', '');
    try {
      await api.post('/api/login/backup', { password: e.target.elements.password.value });
      location.replace('/');
    } catch (err) {
      fail('err-backup', err.message);
    }
  });

  $('toggle-backup').addEventListener('click', e => {
    const showBackup = $('form-backup').classList.contains('hidden');
    $('form-backup').classList.toggle('hidden', !showBackup);
    $('form-login').classList.toggle('hidden', showBackup);
    e.target.textContent = showBackup ? 'Войти кодом из приложения' : 'Войти по запасному паролю';
  });

  route().catch(err => toast(err.message));
})();
