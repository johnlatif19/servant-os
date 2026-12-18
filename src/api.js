import { state, setApiFetch } from './store.js';

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (!options.noAuth && state.token) headers.Authorization = `Bearer ${state.token}`;

  const res = await fetch(path, { ...options, headers });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok && json.ok !== false, status: res.status, ...json };
}

setApiFetch(apiFetch);

function q(params) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') s.set(k, v);
  }
  return s.toString();
}

export const api = {
  // Auth
  register: (payload) => apiFetch('/api/index?resource=auth&action=register', {
    method: 'POST', body: JSON.stringify(payload), noAuth: true,
  }),
  login: (email, password) => apiFetch('/api/index?resource=auth&action=login', {
    method: 'POST', body: JSON.stringify({ email, password }), noAuth: true,
  }),
  me: () => apiFetch('/api/index?resource=auth&action=me'),
  invite: (payload) => apiFetch('/api/index?resource=auth&action=invite', {
    method: 'POST', body: JSON.stringify(payload),
  }),
  changePassword: (new_password) => apiFetch('/api/index?resource=auth&action=change_password', {
    method: 'POST', body: JSON.stringify({ new_password }),
  }),

  // Dashboard
  dashboard: () => apiFetch('/api/index?resource=dashboard'),

  // Generic CRUD
  list: (resource, filters = {}) =>
    apiFetch(`/api/index?${q({ resource, ...filters })}`),
  get: (resource, id) =>
    apiFetch(`/api/index?${q({ resource, id })}`),
  create: (resource, payload) =>
    apiFetch(`/api/index?resource=${resource}`, {
      method: 'POST', body: JSON.stringify(payload),
    }),
  update: (resource, id, payload) =>
    apiFetch(`/api/index?${q({ resource, id })}`, {
      method: 'PATCH', body: JSON.stringify(payload),
    }),
  remove: (resource, id) =>
    apiFetch(`/api/index?${q({ resource, id })}`, { method: 'DELETE' }),

  // AI
  ai: (prompt, type) =>
    apiFetch('/api/index?resource=ai', {
      method: 'POST', body: JSON.stringify({ prompt, type }),
    }),
};
