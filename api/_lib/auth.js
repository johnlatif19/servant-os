import { supabaseAdmin } from './supabase.js';

/**
 * Verify Bearer token and return { user, profile, role }.
 * Throws { status, message } on failure.
 */
export async function requireAuth(req, allowedRoles = null) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw { status: 401, message: 'Missing token' };

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) throw { status: 401, message: 'Invalid token' };

  const { data: profile, error: profErr } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, email, phone, role_id, is_active, roles(key,name_ar,name_en)')
    .eq('id', userData.user.id)
    .single();

  if (profErr || !profile) throw { status: 403, message: 'Profile not found' };
  if (!profile.is_active) throw { status: 403, message: 'Account disabled' };

  const roleKey = profile.roles?.key;
  if (allowedRoles && !allowedRoles.includes(roleKey)) {
    throw { status: 403, message: 'Insufficient permissions' };
  }

  return { user: userData.user, profile, role: roleKey };
}

export function isAdmin(role) {
  return role === 'super_admin' || role === 'ministry_admin';
}