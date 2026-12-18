import { supabaseAdmin } from './supabase.js';
import { requireAuth, isAdmin } from './auth.js';
import { pick, requireFields, badRequest } from './validate.js';

/**
 * Generic CRUD handler factory.
 *
 * config = {
 *   table: 'servants',
 *   select: '*',                       // default select
 *   writable: ['full_name','phone'],   // fields allowed on insert/update
 *   required: ['full_name'],           // required on insert
 *   adminOnly: true,                   // only admins can write
 *   ownerField: null,                  // if set, servant can only see own rows
 *   filters: ['group_id','school_year'] // query params allowed as filters
 * }
 */
export function crudHandler(config) {
  return async function (req, res, ctx) {
    const { method, query, body } = ctx;
    const id = query.id;

    // ---- LIST / GET ----
    if (method === 'GET') {
      let q = supabaseAdmin.from(config.table).select(config.select || '*');

      // filters
      for (const f of config.filters || []) {
        if (query[f] !== undefined && query[f] !== '') {
          q = q.eq(f, query[f]);
        }
      }

      if (id) {
        q = q.eq('id', id).single();
      } else {
        q = q.order('created_at', { ascending: false });
      }

      const { data, error } = await q;
      if (error) throw { status: 400, message: error.message };
      return { data };
    }

    // ---- WRITE (POST / PATCH / DELETE) ----
    if (config.adminOnly && !isAdmin(ctx.role)) {
      throw { status: 403, message: 'Admin only' };
    }

    if (method === 'POST') {
      const payload = pick(body || {}, config.writable);
      if (config.required) requireFields(payload, config.required);
      const { data, error } = await supabaseAdmin
        .from(config.table)
        .insert(payload)
        .select()
        .single();
      if (error) throw { status: 400, message: error.message };
      return { data, status: 201 };
    }

    if (method === 'PATCH') {
      if (!id) throw badRequest('Missing id');
      const payload = pick(body || {}, config.writable);
      const { data, error } = await supabaseAdmin
        .from(config.table)
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw { status: 400, message: error.message };
      return { data };
    }

    if (method === 'DELETE') {
      if (!id) throw badRequest('Missing id');
      const { error } = await supabaseAdmin
        .from(config.table)
        .delete()
        .eq('id', id);
      if (error) throw { status: 400, message: error.message };
      return { data: { deleted: true } };
    }

    throw { status: 405, message: 'Method not allowed' };
  };
}