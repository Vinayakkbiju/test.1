/**
 * KEY WEAR Admin — CSRF-aware API Client
 */
(function (global) {
  'use strict';

  const AdminAPI = (global.KWAdminAPI = {});
  let csrfToken = '';

  AdminAPI.setCsrfToken = function (token) {
    csrfToken = token || '';
  };

  AdminAPI.request = async function (path, options) {
    const opts = Object.assign({ method: 'GET', credentials: 'same-origin' }, options || {});
    const headers = new Headers(opts.headers || {});
    if (!(opts.body instanceof FormData) && opts.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (opts.method && opts.method.toUpperCase() !== 'GET' && csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
    opts.headers = headers;

    const res = await fetch(path, opts);
    const contentType = res.headers.get('Content-Type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      if (res.status === 401 && !path.includes('/api/admin/login') && !path.includes('/api/admin/setup')) {
        global.location.href = '/admin/login.html';
      }
      const msg = (data && data.error && data.error.message) || 'Request failed';
      const err = new Error(msg);
      err.status = res.status;
      err.code = data && data.error && data.error.code;
      throw err;
    }
    return data;
  };

  AdminAPI.get = function (path) {
    return AdminAPI.request(path, { method: 'GET' });
  };

  AdminAPI.post = function (path, body) {
    return AdminAPI.request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body || {})
    });
  };

  AdminAPI.put = function (path, body) {
    return AdminAPI.request(path, {
      method: 'PUT',
      body: JSON.stringify(body || {})
    });
  };

  AdminAPI.del = function (path) {
    return AdminAPI.request(path, { method: 'DELETE' });
  };

  AdminAPI.uploadImage = async function (file, folder) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder || 'general');
    return AdminAPI.post('/api/admin/media/upload', fd);
  };
})(window);
