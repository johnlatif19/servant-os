import { supabaseAdmin } from './supabase.js';
import { requireAuth, isAdmin } from './auth.js';
import { requireFields, badRequest } from './validate.js';

export async function authRouter(req, res, ctx) {
  const { method, query, body } = ctx;
  const action = query.action;

  // ---- GET me ----
  if (action === 'me') {
    const { profile, role } = await requireAuth(req);
    return { data: { profile, role } };
  }

  // ---- POST session (exchange token → user info) ----
  if (action === 'session' && method === 'POST') {
    const { user, profile, role } = await requireAuth(req);
    return { data: { user: { id: user.id, email: user.email }, profile, role } };
  }

  // ---- POST invite (admin only) ----
  if (action === 'invite' && method === 'POST') {
    const { role } = await requireAuth(req);
    if (!isAdmin(role)) throw { status: 403, message: 'Admin only' };

    const payload = body || {};
    requireFields(payload, ['email', 'full_name', 'role_key']);

    // 1. invite user
    const { data: invited, error: invErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      payload.email,
      { data: { full_name: payload.full_name } }
    );
    if (invErr) throw { status: 400, message: invErr.message };

    // 2. set role
    const { data: roleRow } = await supabaseAdmin
      .from('roles').select('id').eq('key', payload.role_key).single();
    if (!roleRow) throw badRequest('Invalid role_key');

    await supabaseAdmin
      .from('profiles')
      .update({ full_name: payload.full_name, role_id: roleRow.id })
      .eq('id', invited.user.id);

    // 3. if role is servant → create servants row
    if (payload.role_key === 'servant') {
      await supabaseAdmin.from('servants').insert({ profile_id: invited.user.id });
    }

    return { data: { invited: invited.user.email }, status: 201 };
  }

  throw { status: 404, message: 'Unknown auth action' };
}