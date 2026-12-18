import { setCors, handlePreflight } from './_lib/cors.js';
import { requireAuth } from './_lib/auth.js';
import { dispatch } from './_lib/router.js';

export default async function handler(req, res) {
  setCors(res);
  if (handlePreflight(req, res)) return;

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const query = Object.fromEntries(url.searchParams.entries());

    let body = null;
    if (['POST', 'PATCH', 'PUT'].includes(req.method)) {
      body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    }

    const ctx = { method: req.method, query, body, role: null };

    // Public resources (no auth): none — auth handled inside authRouter
    if (query.resource === 'auth' && (query.action === 'me' || query.action === 'session')) {
      // requireAuth called inside
    } else {
      const auth = await requireAuth(req);
      ctx.role = auth.role;
      ctx.profile = auth.profile;
    }

    const result = await dispatch(req, res, ctx);
    return res.status(result.status || 200).json({ ok: true, ...result });
  } catch (err) {
    const status = err.status || 500;
    const message = err.message || 'Internal error';
    return res.status(status).json({ ok: false, error: message });
  }
}