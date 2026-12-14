/**
 * Nova Pak Admin Panel — Merkezi API İstemcisi (HttpOnly Cookie + JSON + R2 Upload)
 */

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

async function request(url, options = {}) {
  const fetchOpts = {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.headers || {}),
    },
  };

  if (options.json !== undefined) {
    fetchOpts.body = JSON.stringify(options.json);
    fetchOpts.headers['Content-Type'] = 'application/json';
    delete fetchOpts.json;
  }

  let response;
  try {
    response = await fetch(url, fetchOpts);
  } catch {
    throw new Error('Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.');
  }

  let data = null;
  const ct = response.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    data = await response.json().catch(() => null);
  }

  if (response.status === 401 && !options.skipAuthRedirect) {
    if (typeof onUnauthorizedCallback === 'function') {
      onUnauthorizedCallback();
    }
  }

  if (!response.ok) {
    const message = data?.error || data?.error_message || `İstek başarısız oldu (HTTP ${response.status}).`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get(url, opts = {}) {
    return request(url, { method: 'GET', ...opts });
  },
  post(url, json, opts = {}) {
    return request(url, { method: 'POST', json, ...opts });
  },
  put(url, json, opts = {}) {
    return request(url, { method: 'PUT', json, ...opts });
  },
  del(url, opts = {}) {
    return request(url, { method: 'DELETE', ...opts });
  },
  async uploadImage(file) {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/admin/upload', {
      method: 'POST',
      body: formData,
    });
  },
};
