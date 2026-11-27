const API_ROOT = '/api';

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.append(key, value);
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      credentials: 'include',
      ...options,
    });
  } catch (error) {
    throw new Error('Cannot reach the server. Make sure the Express backend is running on port 5000.');
  }

  const contentType = response.headers.get('content-type') || '';

  if (response.status === 401) {
    window.dispatchEvent(new Event('ojt:unauthorized'));
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    if (contentType.includes('application/json')) {
      const data = await response.json().catch(() => null);
      if (data && data.message) message = data.message;
    }
    throw new Error(message);
  }

  if (contentType.includes('application/json')) {
    return response.json();
  }
  return null;
}

function jsonOptions(method, data) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
}

export const api = {
  get(path, params) {
    return request(`${path}${buildQuery(params)}`);
  },
  post(path, data) {
    return request(path, jsonOptions('POST', data));
  },
  put(path, data) {
    return request(path, jsonOptions('PUT', data));
  },
  delete(path, data) {
    return request(
      path,
      data
        ? { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
        : { method: 'DELETE' }
    );
  },
  putUpload(path, formData) {
    return request(path, { method: 'PUT', body: formData });
  },
  upload(path, formData) {
    return request(path, { method: 'POST', body: formData });
  },
};

export function certificateUrl(download = false) {
  return download
    ? `${API_ROOT}/certificate?download=1`
    : `${API_ROOT}/certificate?preview=${Date.now()}`;
}
