import { supabaseAdmin } from './supabase.js';
import { requireAuth, isAdmin } from './auth.js';
import { requireFields, badRequest } from './validate.js';
import { rateLimit, clientIp } from './rateLimit.js';

export async function authRouter(req, res, ctx) {
  const { method, query, body } = ctx;
  const action = query.action;

  // ---------- POST login ----------
  if (action === 'login' && method === 'POST') {
    const ip = clientIp(req);
    const email = String(body?.email || '').toLowerCase().trim();
    const password = String(body?.password || '');

    if (!email || !password) throw badRequest('Missing email or password');

    const rl = rateLimit(`login:${ip}:${email}`, { max: 5, windowMs: 5 * 60_000 });
    if (!rl.allowed) {
      throw { status: 429, message: `محاولات كثيرة. حاول بعد ${rl.retryAfter} ثانية.` };
    }

    const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });
    if (error || !data?.session) throw { status: 401, message: 'بيانات الدخول غير صحيحة' };

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, phone, role_id, is_active, roles(key)')
      .eq('id', data.user.id)
      .single();

    if (!profile?.is_active) throw { status: 403, message: 'الحساب معطّل' };

    return {
      data: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        user: { id: data.user.id, email: data.user.email },
        profile: {
          id: profile.id, full_name: profile.full_name, email: profile.email,
          phone: profile.phone, role_id: profile.role_id, is_active: profile.is_active,
        },
        role: profile.roles?.key,
      },
    };
  }

  // ---------- GET me ----------
  if (action === 'me') {
    const { profile, role } = await requireAuth(req);
    return { data: { profile, role } };
  }

  // ---------- POST change_password ----------
  if (action === 'change_password' && method === 'POST') {
    const { user } = await requireAuth(req);
    const new_password = String(body?.new_password || '');
    if (new_password.length < 8) throw badRequest('كلمة المرور يجب أن تكون 8 أحرف على الأقل');

    const rl = rateLimit(`chpw:${user.id}`, { max: 3, windowMs: 10 * 60_000 });
    if (!rl.allowed) throw { status: 429, message: 'محاولات كثيرة. حاول لاحقاً.' };

    const { error } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      password: new_password,
    });
    if (error) throw { status: 400, message: error.message };

    return { data: { changed: true } };
  }

  // ---------- POST invite ----------
  if (action === 'invite' && method === 'POST') {
    const { role } = await requireAuth(req);
    if (!isAdmin(role)) throw { status: 403, message: 'Admin only' };

    const payload = body || {};
    requireFields(payload, ['email', 'full_name', 'role_key']);

    const { data: invited, error: invErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      payload.email,
      { data: { full_name: payload.full_name } }
    );
    if (invErr) throw { status: 400, message: invErr.message };

    const { data: roleRow } = await supabaseAdmin
      .from('roles').select('id').eq('key', payload.role_key).single();
    if (!roleRow) throw badRequest('Invalid role_key');

    await supabaseAdmin
      .from('profiles')
      .update({ full_name: payload.full_name, role_id: roleRow.id })
      .eq('id', invited.user.id);

    if (payload.role_key === 'servant') {
      await supabaseAdmin.from('servants').insert({ profile_id: invited.user.id });
    }

    return { data: { invited: invited.user.email }, status: 201 };
  }

  throw { status: 404, message: 'Unknown auth action' };
}
