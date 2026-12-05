'use strict';

/** Все данные дневника в памяти. Изменения сохраняются на сервер с небольшой задержкой. */
const Store = {
  data: { days: {}, dates: [], topics: [] },
  media: [],
  settings: {},

  async load() {
    const [data, media, settings] = await Promise.all([
      api.get('/api/state'),
      api.get('/api/media'),
      api.get('/api/settings')
    ]);
    this.data = data;
    this.media = media;
    this.settings = settings;
  },

  day(key) {
    return this.data.days[key] || { moods: [], topics: [], note: '', media: [] };
  },

  setDay(key, patch) {
    this.data.days[key] = { ...this.day(key), ...patch };
    this.save();
  },

  mediaById(id) {
    return this.media.find(m => m.id === id);
  },

  save: debounce(async () => {
    try {
      await api.put('/api/state', Store.data);
    } catch (e) {
      toast('Не сохранено: ' + e.message);
    }
  }, 400)
};
