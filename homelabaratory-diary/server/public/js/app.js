'use strict';

function showTab(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  const views = {
    day: DayView,
    calendar: CalendarView,
    stats: StatsView,
    dates: DatesView,
    settings: SettingsView
  };
  views[name].render();
  window.scrollTo(0, 0);
}

(async function boot() {
  let status;
  try {
    status = await api.get('/api/auth/status');
  } catch {
    status = { loggedIn: false };
  }
  if (!status.loggedIn) return location.replace('/auth.html');

  try {
    await Store.load();
  } catch (e) {
    if (e.status === 401) return location.replace('/auth.html');
    return toast(e.message);
  }

  document.getElementById('today-label').textContent =
    new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  DayView.init();
  CalendarView.init();
  StatsView.init();
  DatesView.init();
  SettingsView.init();

  document.querySelector('.tabbar').addEventListener('click', e => {
    const btn = e.target.closest('button[data-tab]');
    if (btn) showTab(btn.dataset.tab);
  });

  showTab('day');
  DayView.refreshWeather();
  DatesView.check();
  setInterval(() => DatesView.check(), 60 * 1000);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
})();
