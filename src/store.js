export const state = {
  user: null,
  profile: null,
  role: null,
  token: null,
};

const TOKEN_KEY = 'servant_os_token';

export function loadToken() {
  state.token = localStorage.getItem(TOKEN_KEY) || null;
  return state.token;
}

export function saveToken(token) {
  state.token = token;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

let _apiFetch = null;
export function setApiFetch(fn) { _apiFetch = fn; }
export async function apiFetch(...args) {
  if (!_apiFetch) throw new Error('apiFetch not set');
  return _apiFetch(...args);
}

export async function initAuth() {
  const token = loadToken();
  if (!token) return false;
  const res = await apiFetch('/api/index?resource=auth&action=me');
  if (!res.ok) { saveToken(null); return false; }
  state.profile = res.data.profile;
  state.role = res.data.role;
  return true;
}

export async function login(email, password) {
  const res = await apiFetch('/api/index?resource=auth&action=login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    noAuth: true,
  });
  if (!res.ok) throw new Error(res.error || 'بيانات الدخول غير صحيحة');
  state.token = res.data.access_token;
  state.user = res.data.user;
  state.profile = res.data.profile;
  state.role = res.data.role;
  saveToken(res.data.access_token);
  return state.profile;
}

export async function logout() {
  saveToken(null);
  state.user = null;
  state.profile = null;
  state.role = null;
  state.token = null;
}
