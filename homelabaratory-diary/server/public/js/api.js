'use strict';

const api = {
  async req(method, url, body, opts = {}) {
    const init = { method, credentials: 'same-origin', headers: { ...(opts.headers || {}) } };
    if (body !== undefined) {
      if (body instanceof Blob || typeof body === 'string') {
        init.body = body;
      } else {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
    }
    const res = await fetch(url, init);
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const data = isJson ? await res.json() : await res.text();
    if (!res.ok) {
      const err = new Error(data && data.error ? data.error : `Ошибка ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  },
  get: url => api.req('GET', url),
  post: (url, body) => api.req('POST', url, body),
  put: (url, body) => api.req('PUT', url, body),
  del: url => api.req('DELETE', url)
};
