import { crudHandler } from './handlers.js';
import { authRouter } from './authRoutes.js';
import { supabaseAdmin } from './supabase.js';
import { requireAuth, isAdmin } from './auth.js';
import { generateAI } from './ai/provider.js';

// ---- CRUD configs ----
const servants = crudHandler({
  table: 'servants',
  select: '*, profiles(id,full_name,email,phone,is_active,role_id)',
  writable: ['profile_id', 'notes', 'joined_at'],
  required: ['profile_id'],
  adminOnly: true,
});

const youth = crudHandler({
  table: 'youth',
  select: '*, groups(id,name), servants(id,profiles(full_name))',
  writable: ['full_name', 'phone', 'school_year', 'group_id', 'servant_id', 'notes', 'is_active'],
  required: ['full_name', 'school_year'],
  adminOnly: false, // servants can add/update within their scope (RLS enforces)
  filters: ['group_id', 'servant_id', 'school_year', 'is_active'],
});

const groups = crudHandler({
  table: 'groups',
  writable: ['name', 'description', 'school_year', 'is_active'],
  required: ['name'],
  adminOnly: true,
});

const assignments = crudHandler({
  table: 'servant_group_assignments',
  writable: ['servant_id', 'group_id'],
  required: ['servant_id', 'group_id'],
  adminOnly: true,
});

const meetings = crudHandler({
  table: 'meetings',
  select: '*, groups(id,name), servants(id,profiles(full_name))',
  writable: ['title', 'topic', 'meeting_date', 'meeting_time', 'location', 'group_id', 'responsible_id', 'notes', 'status'],
  required: ['title', 'meeting_date'],
  adminOnly: true,
  filters: ['group_id', 'status'],
});

const attendance = crudHandler({
  table: 'meeting_attendance',
  select: '*, youth(id,full_name), meetings(id,title,meeting_date)',
  writable: ['meeting_id', 'youth_id', 'status', 'notes', 'recorded_by'],
  required: ['meeting_id', 'youth_id', 'status'],
  adminOnly: false,
  filters: ['meeting_id', 'youth_id', 'status'],
});

const tasks = crudHandler({
  table: 'tasks',
  select: '*, servants(id,profiles(full_name))',
  writable: ['title', 'description', 'assigned_to', 'created_by', 'priority', 'status', 'due_date', 'completed_at'],
  required: ['title'],
  adminOnly: false,
  filters: ['assigned_to', 'status', 'priority'],
});

const followups = crudHandler({
  table: 'followups',
  select: '*, youth(id,full_name), servants(id,profiles(full_name))',
  writable: ['youth_id', 'assigned_to', 'created_by', 'reason', 'notes', 'status', 'due_date', 'completed_at'],
  required: ['youth_id'],
  adminOnly: false,
  filters: ['youth_id', 'assigned_to', 'status'],
});

const resources = crudHandler({
  table: 'resources',
  writable: ['title', 'description', 'type', 'url', 'file_path', 'uploaded_by'],
  required: ['title', 'type'],
  adminOnly: true,
});

const notifications = crudHandler({
  table: 'notifications',
  writable: ['user_id', 'title', 'body', 'type', 'is_read'],
  required: ['user_id', 'title'],
  adminOnly: false,
  filters: ['user_id', 'is_read'],
});

// ---- Dashboard ----
async function dashboardHandler(req, res, ctx) {
  const { data, error } = await supabaseAdmin.from('v_dashboard_stats').select('*').single();
  if (error) throw { status: 400, message: error.message };

  const { data: recent } = await supabaseAdmin
    .from('meetings')
    .select('id,title,meeting_date,status')
    .order('created_at', { ascending: false })
    .limit(5);

  return { data: { stats: data, recent_meetings: recent || [] } };
}

// ---- AI ----
async function aiHandler(req, res, ctx) {
  if (ctx.method !== 'POST') throw { status: 405, message: 'POST only' };
  const { prompt, type } = ctx.body || {};
  if (!prompt) throw { status: 400, message: 'Missing prompt' };
  const result = await generateAI({ prompt, type: type || 'general' });
  return { data: result };
}

// ---- Resource map ----
const map = {
  auth: authRouter,
  dashboard: dashboardHandler,
  servants,
  youth,
  groups,
  assignments,
  meetings,
  attendance,
  tasks,
  followups,
  resources,
  notifications,
  ai: aiHandler,
};

export async function dispatch(req, res, ctx) {
  const resource = ctx.query.resource;
  const handler = map[resource];
  if (!handler) throw { status: 404, message: `Unknown resource: ${resource}` };
  return await handler(req, res, ctx);
}