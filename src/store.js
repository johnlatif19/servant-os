import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});

console.log('URL:', import.meta.env.VITE_SUPABASE_URL);
console.log('KEY:', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

export const state = {
  user: null,
  profile: null,
  role: null,
  token: null,
};

export async function initAuth() {
  const { data } = await supabase.auth.getSession();
  const session = data?.session;
  if (session) {
    state.user = session.user;
    state.token = session.access_token;
    await loadProfile();
  }
  return !!session;
}

export async function loadProfile() {
  const res = await apiFetch('/api/index?resource=auth&action=me');
  if (res.ok) {
    state.profile = res.data.profile;
    state.role = res.data.role;
  }
  return state.profile;
}

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  state.user = data.user;
  state.token = data.session.access_token;
  await loadProfile();
  return state.profile;
}

export async function logout() {
  await supabase.auth.signOut();
  state.user = null;
  state.profile = null;
  state.role = null;
  state.token = null;
}

// apiFetch is defined in api.js, but store needs it → circular import avoided
// by lazy import inside function
let _apiFetch = null;
export function setApiFetch(fn) { _apiFetch = fn; }
export async function apiFetch(...args) {
  if (!_apiFetch) throw new Error('apiFetch not set');
  return _apiFetch(...args);
}
