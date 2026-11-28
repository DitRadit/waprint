const BASE = `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/api`;
const TOKEN_KEY = 'waprint_token';

export const auth = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

async function request(path, options = {}) {
  const token = typeof window === 'undefined' ? null : auth.get();
  const headers = {
    ...(typeof options.body === 'string' && { 'Content-Type': 'application/json' }),
    ...(token && { Authorization: `Bearer ${token}` }),
  };
  const res = await fetch(BASE + path, { ...options, headers });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error ?? 'Periksa kembali isian Anda'), { fields: body.errors, status: res.status });
  return body;
}

const json = (method, data) => ({ method, body: JSON.stringify(data) });

export const api = {
  login: (credentials) => request('/auth/login', json('POST', credentials)),
  pricing: () => request('/orders/pricing'),
  placeOrder: (formData) => request('/orders', { method: 'POST', body: formData }),
  track: (code) => request(`/orders/${code}`),
  pay: (code) => request(`/orders/${code}/pay`, { method: 'POST' }),
  schema: () => request('/schema'),
  list: (name) => request(`/${name}`),
  create: (name, data) => request(`/${name}`, json('POST', data)),
  update: (name, id, data) => request(`/${name}/${id}`, json('PUT', data)),
  remove: (name, id) => request(`/${name}/${id}`, { method: 'DELETE' }),
  async downloadDocument(id, fileName) {
    const res = await fetch(`${BASE}/print-jobs/${id}/file`, { headers: { Authorization: `Bearer ${auth.get()}` } });
    if (!res.ok) throw new Error('Dokumen tidak tersedia');
    const href = URL.createObjectURL(await res.blob());
    Object.assign(document.createElement('a'), { href, download: fileName }).click();
    URL.revokeObjectURL(href);
  },
};