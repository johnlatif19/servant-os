import { el, toast, loader, emptyState, statCard, openModal, confirmDialog,
         dataTable, badge, field, input, select, textarea } from './ui.js';
import { api } from './api.js';
import { state, login } from './store.js';
import { t } from './i18n.js';

/* ============================================================
   LOGIN
   ============================================================ */
export function loginPage(navigate) {
  const email = input({ type: 'email', placeholder: 'you@church.com', required: true });
  const password = input({ type: 'password', placeholder: '••••••••', required: true });
  const err = el('p', { class: 'text-sm', style: 'color:var(--danger);margin-bottom:.75rem;display:none' });

  const submit = async (e) => {
    e.preventDefault();
    err.style.display = 'none';
    try {
      await login(email.value.trim(), password.value);
      navigate('/dashboard');
    } catch (ex) {
      err.textContent = ex.message || t.loginError;
      err.style.display = 'block';
    }
  };

  return el('div', { class: 'login-page' },
    el('form', { class: 'login-card', onSubmit: submit },
      el('h1', {}, t.appName),
      el('p', {}, t.tagline),
      err,
      field(t.email, email),
      field(t.password, password),
      el('button', { class: 'btn btn-primary w-full', type: 'submit' }, t.loginBtn),
      el('p', { class: 'text-sm text-center mt-4' },
        'ليس لديك حساب؟ ',
        el('a', { href: '#/register' }, 'إنشاء حساب')
      )
    )
  );
}

/* ============================================================
   REGISTER
   ============================================================ */
export function registerPage(navigate) {
  const name = input({ placeholder: 'الاسم الكامل', required: true });
  const email = input({ type: 'email', placeholder: 'you@church.com', required: true });
  const password = input({ type: 'password', placeholder: '••••••••', required: true });
  const confirm = input({ type: 'password', placeholder: '••••••••', required: true });
  const err = el('p', { class: 'text-sm', style: 'color:var(--danger);margin-bottom:.75rem;display:none' });

  const submit = async (e) => {
    e.preventDefault();
    err.style.display = 'none';

    if (password.value.length < 8) {
      err.textContent = t.password_too_short;
      err.style.display = 'block';
      return;
    }
    if (password.value !== confirm.value) {
      err.textContent = t.passwords_mismatch;
      err.style.display = 'block';
      return;
    }

    try {
      const r = await api.register({
        full_name: name.value.trim(),
        email: email.value.trim(),
        password: password.value,
      });
      if (!r.ok) throw new Error(r.error || t.error);
      toast('تم إنشاء الحساب بنجاح. يمكنك تسجيل الدخول الآن.', 'success');
      navigate('/login');
    } catch (ex) {
      err.textContent = ex.message || t.error;
      err.style.display = 'block';
    }
  };

  return el('div', { class: 'login-page' },
    el('form', { class: 'login-card', onSubmit: submit },
      el('h1', {}, t.appName),
      el('p', {}, 'إنشاء حساب جديد'),
      err,
      field(t.full_name, name),
      field(t.email, email),
      field(t.password, password),
      field(t.confirm_password, confirm),
      el('button', { class: 'btn btn-primary w-full', type: 'submit' }, 'إنشاء الحساب'),
      el('p', { class: 'text-sm text-center mt-4' },
        'لديك حساب بالفعل؟ ',
        el('a', { href: '#/login' }, 'تسجيل الدخول')
      )
    )
  );
}

/* ============================================================
   DASHBOARD
   ============================================================ */
export async function dashboardPage() {
  const root = el('div', {}, loader());
  const res = await api.dashboard();
  root.innerHTML = '';

  if (!res.ok) {
    root.appendChild(el('p', {}, res.error || t.error));
    return root;
  }

  const s = res.data.stats || {};
  root.appendChild(el('div', { class: 'stats-grid' },
    statCard(t.total_servants, s.total_servants, '👥'),
    statCard(t.total_youth, s.total_youth, '🧑‍🎓'),
    statCard(t.upcoming_meetings, s.upcoming_meetings, '📅'),
    statCard(t.pending_tasks, s.pending_tasks, '✅'),
    statCard(t.pending_followups, s.pending_followups, '🔔'),
    statCard(t.total_present, s.total_present, '📊')
  ));

  const recent = res.data.recent_meetings || [];
  root.appendChild(el('div', { class: 'card' },
    el('h3', { class: 'mb-3' }, t.recent_meetings),
    recent.length
      ? dataTable(
          [
            { key: 'title', label: t.meeting_title },
            { key: 'meeting_date', label: t.meeting_date },
            { key: 'status', label: t.status, render: (r) =>
              badge(t[r.status] || r.status, r.status === 'completed' ? 'success' : r.status === 'cancelled' ? 'danger' : 'info') },
          ],
          recent
        )
      : emptyState()
  ));

  return root;
}

/* ============================================================
   SERVANTS
   ============================================================ */
export async function servantsPage() {
  const root = el('div', {}, loader());
  const res = await api.list('servants');
  root.innerHTML = '';

  const rows = res.data || [];

  const openForm = (row = null) => {
    const name = input({ value: row?.profiles?.full_name || '' });
    const email = input({ value: row?.profiles?.email || '', type: 'email' });
    const role = select([
      { value: 'servant', label: 'خادم' },
      { value: 'ministry_admin', label: 'مدير الخدمة' },
      { value: 'super_admin', label: 'مدير النظام' },
    ], { value: 'servant' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          if (row) {
            await api.update('servants', row.id, { notes: name.value });
            toast(t.updated, 'success');
          } else {
            const r = await api.invite({ email: email.value.trim(), full_name: name.value.trim(), role_key: role.value });
            if (!r.ok) throw new Error(r.error);
            toast('تم إرسال الدعوة', 'success');
          }
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: row ? t.edit : t.invite_servant,
      body: el('div', {},
        field(t.servant_name, name),
        row ? null : field(t.servant_email, email),
        row ? null : field(t.servant_role, role)
      ),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_servants),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.invite_servant)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'name', label: t.servant_name, render: (r) => r.profiles?.full_name || '—' },
        { key: 'email', label: t.servant_email, render: (r) => r.profiles?.email || '—' },
        { key: 'phone', label: t.servant_phone, render: (r) => r.profiles?.phone || '—' },
        { key: 'active', label: t.status, render: (r) =>
          badge(r.profiles?.is_active ? t.active : t.inactive, r.profiles?.is_active ? 'success' : 'muted') },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-secondary', onClick: () => openForm(row) }, t.edit),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('servants', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   YOUTH
   ============================================================ */
export async function youthPage() {
  const root = el('div', {}, loader());
  const [res, groupsRes, servantsRes] = await Promise.all([
    api.list('youth'),
    api.list('groups'),
    api.list('servants'),
  ]);
  root.innerHTML = '';

  const rows = res.data || [];
  const groups = groupsRes.data || [];
  const servants = servantsRes.data || [];

  const openForm = (row = null) => {
    const name = input({ value: row?.full_name || '' });
    const phone = input({ value: row?.phone || '' });
    const year = select([
      { value: '', label: '—' },
      { value: 'first_secondary', label: t.first_secondary },
      { value: 'second_secondary', label: t.second_secondary },
      { value: 'third_secondary', label: t.third_secondary },
    ], { value: row?.school_year || '' });
    const group = select([{ value: '', label: '—' }, ...groups.map((g) => ({ value: g.id, label: g.name }))],
      { value: row?.group_id || '' });
    const servant = select([{ value: '', label: '—' }, ...servants.map((s) => ({ value: s.id, label: s.profiles?.full_name || s.id }))],
      { value: row?.servant_id || '' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          const payload = {
            full_name: name.value.trim(),
            phone: phone.value.trim() || null,
            school_year: year.value,
            group_id: group.value || null,
            servant_id: servant.value || null,
          };
          const r = row ? await api.update('youth', row.id, payload) : await api.create('youth', payload);
          if (!r.ok) throw new Error(r.error);
          toast(row ? t.updated : t.created, 'success');
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: row ? t.edit : t.add,
      body: el('div', {},
        field(t.youth_name, name),
        el('div', { class: 'form-row' }, field(t.school_year, year), field(t.group, group)),
        field(t.servant_phone, phone),
        field(t.responsible_servant, servant)
      ),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_youth),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.add)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'full_name', label: t.youth_name },
        { key: 'school_year', label: t.school_year, render: (r) => t[r.school_year] || r.school_year },
        { key: 'group', label: t.group, render: (r) => r.groups?.name || '—' },
        { key: 'servant', label: t.responsible_servant, render: (r) => r.servants?.profiles?.full_name || '—' },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-secondary', onClick: () => openForm(row) }, t.edit),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('youth', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   GROUPS
   ============================================================ */
export async function groupsPage() {
  const root = el('div', {}, loader());
  const res = await api.list('groups');
  root.innerHTML = '';
  const rows = res.data || [];

  const openForm = (row = null) => {
    const name = input({ value: row?.name || '' });
    const desc = textarea({ value: row?.description || '' });
    const year = select([
      { value: '', label: '—' },
      { value: 'first_secondary', label: t.first_secondary },
      { value: 'second_secondary', label: t.second_secondary },
      { value: 'third_secondary', label: t.third_secondary },
    ], { value: row?.school_year || '' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          const payload = { name: name.value.trim(), description: desc.value.trim() || null, school_year: year.value || null };
          const r = row ? await api.update('groups', row.id, payload) : await api.create('groups', payload);
          if (!r.ok) throw new Error(r.error);
          toast(row ? t.updated : t.created, 'success');
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: row ? t.edit : t.add,
      body: el('div', {}, field(t.group, name), field(t.description, desc), field(t.school_year, year)),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_groups),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.add)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'name', label: t.group },
        { key: 'description', label: t.description, render: (r) => r.description || '—' },
        { key: 'school_year', label: t.school_year, render: (r) => t[r.school_year] || '—' },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-secondary', onClick: () => openForm(row) }, t.edit),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('groups', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   MEETINGS
   ============================================================ */
export async function meetingsPage() {
  const root = el('div', {}, loader());
  const [res, groupsRes, servantsRes] = await Promise.all([
    api.list('meetings'),
    api.list('groups'),
    api.list('servants'),
  ]);
  root.innerHTML = '';

  const rows = res.data || [];
  const groups = groupsRes.data || [];
  const servants = servantsRes.data || [];

  const openForm = (row = null) => {
    const title = input({ value: row?.title || '' });
    const topic = input({ value: row?.topic || '' });
    const date = input({ type: 'date', value: row?.meeting_date || '' });
    const time = input({ type: 'time', value: row?.meeting_time || '' });
    const location = input({ value: row?.location || '' });
    const group = select([{ value: '', label: '—' }, ...groups.map((g) => ({ value: g.id, label: g.name }))],
      { value: row?.group_id || '' });
    const responsible = select([{ value: '', label: '—' }, ...servants.map((s) => ({ value: s.id, label: s.profiles?.full_name || s.id }))],
      { value: row?.responsible_id || '' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          const payload = {
            title: title.value.trim(),
            topic: topic.value.trim() || null,
            meeting_date: date.value,
            meeting_time: time.value || null,
            location: location.value.trim() || null,
            group_id: group.value || null,
            responsible_id: responsible.value || null,
          };
          const r = row ? await api.update('meetings', row.id, payload) : await api.create('meetings', payload);
          if (!r.ok) throw new Error(r.error);
          toast(row ? t.updated : t.created, 'success');
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: row ? t.edit : t.add,
      body: el('div', {},
        field(t.meeting_title, title),
        field(t.meeting_topic, topic),
        el('div', { class: 'form-row' }, field(t.meeting_date, date), field(t.meeting_time, time)),
        field(t.location, location),
        el('div', { class: 'form-row' }, field(t.group, group), field(t.responsible_servant, responsible))
      ),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_meetings),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.add)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'title', label: t.meeting_title },
        { key: 'meeting_date', label: t.meeting_date },
        { key: 'group', label: t.group, render: (r) => r.groups?.name || '—' },
        { key: 'status', label: t.status, render: (r) =>
          badge(t[r.status] || r.status, r.status === 'completed' ? 'success' : r.status === 'cancelled' ? 'danger' : 'info') },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-secondary', onClick: () => openForm(row) }, t.edit),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('meetings', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   ATTENDANCE
   ============================================================ */
export async function attendancePage() {
  const root = el('div', {}, loader());
  const [meetingsRes, youthRes, attRes] = await Promise.all([
    api.list('meetings'),
    api.list('youth'),
    api.list('attendance'),
  ]);
  root.innerHTML = '';

  const meetings = meetingsRes.data || [];
  const youth = youthRes.data || [];
  const attendance = attRes.data || [];

  const meetingSelect = select(
    [{ value: '', label: '— اختر اجتماع —' }, ...meetings.map((m) => ({ value: m.id, label: `${m.title} (${m.meeting_date})` }))],
    {}
  );

  const tableWrap = el('div', {});

  const renderTable = () => {
    tableWrap.innerHTML = '';
    const mid = meetingSelect.value;
    if (!mid) { tableWrap.appendChild(emptyState('اختر اجتماعاً')); return; }

    const existing = new Map(attendance.filter((a) => a.meeting_id === mid).map((a) => [a.youth_id, a]));

    const rows = youth.map((y) => {
      const rec = existing.get(y.id);
      return { ...y, _status: rec?.status || '' };
    });

    tableWrap.appendChild(dataTable(
      [
        { key: 'full_name', label: t.youth_name },
        { key: 'school_year', label: t.school_year, render: (r) => t[r.school_year] || r.school_year },
        { key: 'status', label: t.status, render: (r) =>
          r._status ? badge(t[r._status] || r._status, r._status === 'present' ? 'success' : r._status === 'absent' ? 'danger' : 'warning') : '—' },
      ],
      rows,
      (row) => {
        const mk = (status, label) => el('button', {
          class: 'btn btn-sm ' + (row._status === status ? 'btn-primary' : 'btn-secondary'),
          onClick: async () => {
            const r = await api.create('attendance', { meeting_id: mid, youth_id: row.id, status });
            if (r.ok) { toast(t.updated, 'success'); window.dispatchEvent(new Event('route:refresh')); }
            else toast(r.error || t.error, 'error');
          }
        }, label);
        return [mk('present', t.present), mk('absent', t.absent), mk('excused', t.excused)];
      }
    ));
  };

  meetingSelect.addEventListener('change', renderTable);

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_attendance)
  ));

  root.appendChild(el('div', { class: 'card mb-4' },
    field(t.nav_meetings, meetingSelect)
  ));

  root.appendChild(el('div', { class: 'card' }, tableWrap));
  renderTable();

  return root;
}

/* ============================================================
   TASKS
   ============================================================ */
export async function tasksPage() {
  const root = el('div', {}, loader());
  const [res, servantsRes] = await Promise.all([api.list('tasks'), api.list('servants')]);
  root.innerHTML = '';

  const rows = res.data || [];
  const servants = servantsRes.data || [];

  const openForm = (row = null) => {
    const title = input({ value: row?.title || '' });
    const desc = textarea({ value: row?.description || '' });
    const assigned = select([{ value: '', label: '—' }, ...servants.map((s) => ({ value: s.id, label: s.profiles?.full_name || s.id }))],
      { value: row?.assigned_to || '' });
    const priority = select([
      { value: 'low', label: t.low }, { value: 'medium', label: t.medium }, { value: 'high', label: t.high },
    ], { value: row?.priority || 'medium' });
    const status = select([
      { value: 'pending', label: t.pending }, { value: 'in_progress', label: t.in_progress }, { value: 'completed', label: t.completed },
    ], { value: row?.status || 'pending' });
    const due = input({ type: 'date', value: row?.due_date || '' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          const payload = {
            title: title.value.trim(), description: desc.value.trim() || null,
            assigned_to: assigned.value || null, priority: priority.value, status: status.value,
            due_date: due.value || null,
          };
          const r = row ? await api.update('tasks', row.id, payload) : await api.create('tasks', payload);
          if (!r.ok) throw new Error(r.error);
          toast(row ? t.updated : t.created, 'success');
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: row ? t.edit : t.add,
      body: el('div', {},
        field(t.task_title, title),
        field(t.description, desc),
        el('div', { class: 'form-row' }, field(t.priority, priority), field(t.status, status)),
        el('div', { class: 'form-row' }, field(t.responsible_servant, assigned), field(t.due_date, due))
      ),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_tasks),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.add)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'title', label: t.task_title },
        { key: 'assigned', label: t.responsible_servant, render: (r) => r.servants?.profiles?.full_name || '—' },
        { key: 'priority', label: t.priority, render: (r) =>
          badge(t[r.priority] || r.priority, r.priority === 'high' ? 'danger' : r.priority === 'medium' ? 'warning' : 'muted') },
        { key: 'status', label: t.status, render: (r) =>
          badge(t[r.status] || r.status, r.status === 'completed' ? 'success' : r.status === 'in_progress' ? 'info' : 'muted') },
        { key: 'due_date', label: t.due_date, render: (r) => r.due_date || '—' },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-secondary', onClick: () => openForm(row) }, t.edit),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('tasks', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   FOLLOWUPS
   ============================================================ */
export async function followupsPage() {
  const root = el('div', {}, loader());
  const [res, youthRes, servantsRes] = await Promise.all([
    api.list('followups'), api.list('youth'), api.list('servants'),
  ]);
  root.innerHTML = '';

  const rows = res.data || [];
  const youth = youthRes.data || [];
  const servants = servantsRes.data || [];

  const openForm = (row = null) => {
    const youthSel = select([{ value: '', label: '—' }, ...youth.map((y) => ({ value: y.id, label: y.full_name }))],
      { value: row?.youth_id || '' });
    const assigned = select([{ value: '', label: '—' }, ...servants.map((s) => ({ value: s.id, label: s.profiles?.full_name || s.id }))],
      { value: row?.assigned_to || '' });
    const reason = input({ value: row?.reason || '' });
    const notes = textarea({ value: row?.notes || '' });
    const status = select([
      { value: 'pending', label: t.pending }, { value: 'completed', label: t.completed }, { value: 'overdue', label: t.overdue },
    ], { value: row?.status || 'pending' });
    const due = input({ type: 'date', value: row?.due_date || '' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          const payload = {
            youth_id: youthSel.value, assigned_to: assigned.value || null,
            reason: reason.value.trim() || null, notes: notes.value.trim() || null,
            status: status.value, due_date: due.value || null,
          };
          const r = row ? await api.update('followups', row.id, payload) : await api.create('followups', payload);
          if (!r.ok) throw new Error(r.error);
          toast(row ? t.updated : t.created, 'success');
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: row ? t.edit : t.add,
      body: el('div', {},
        el('div', { class: 'form-row' }, field(t.youth_name, youthSel), field(t.responsible_servant, assigned)),
        field(t.followup_reason, reason),
        field(t.followup_notes, notes),
        el('div', { class: 'form-row' }, field(t.status, status), field(t.due_date, due))
      ),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_followups),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.add)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'youth', label: t.youth_name, render: (r) => r.youth?.full_name || '—' },
        { key: 'assigned', label: t.responsible_servant, render: (r) => r.servants?.profiles?.full_name || '—' },
        { key: 'status', label: t.status, render: (r) =>
          badge(t[r.status] || r.status, r.status === 'completed' ? 'success' : r.status === 'overdue' ? 'danger' : 'warning') },
        { key: 'due_date', label: t.due_date, render: (r) => r.due_date || '—' },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-secondary', onClick: () => openForm(row) }, t.edit),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('followups', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   RESOURCES
   ============================================================ */
export async function resourcesPage() {
  const root = el('div', {}, loader());
  const res = await api.list('resources');
  root.innerHTML = '';
  const rows = res.data || [];

  const openForm = () => {
    const title = input({});
    const desc = textarea({});
    const type = select([
      { value: 'note', label: 'ملاحظة' },
      { value: 'link', label: 'رابط' },
      { value: 'file', label: 'ملف' },
    ], {});
    const url = input({ placeholder: 'https://...' });

    const footer = el('div', { class: 'flex gap-2' },
      el('button', { class: 'btn btn-secondary', onClick: () => m.close() }, t.cancel),
      el('button', { class: 'btn btn-primary', onClick: async () => {
        try {
          const r = await api.create('resources', {
            title: title.value.trim(), description: desc.value.trim() || null,
            type: type.value, url: url.value.trim() || null,
          });
          if (!r.ok) throw new Error(r.error);
          toast(t.created, 'success');
          m.close();
          window.dispatchEvent(new Event('route:refresh'));
        } catch (e) { toast(e.message || t.error, 'error'); }
      } }, t.save)
    );

    const m = openModal({
      title: t.add,
      body: el('div', {}, field(t.task_title, title), field(t.description, desc),
        el('div', { class: 'form-row' }, field('النوع', type), field('الرابط', url))),
      footer,
    });
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_resources),
    el('div', { class: 'page-actions' },
      el('button', { class: 'btn btn-primary', onClick: () => openForm() }, '+ ' + t.add)
    )
  ));

  root.appendChild(el('div', { class: 'card' },
    dataTable(
      [
        { key: 'title', label: t.task_title },
        { key: 'type', label: 'النوع', render: (r) => badge(r.type, 'info') },
        { key: 'url', label: 'الرابط', render: (r) => r.url ? el('a', { href: r.url, target: '_blank', rel: 'noopener' }, 'فتح') : '—' },
      ],
      rows,
      (row) => [
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!(await confirmDialog())) return;
          const r = await api.remove('resources', row.id);
          if (r.ok) { toast(t.deleted, 'success'); window.dispatchEvent(new Event('route:refresh')); }
          else toast(r.error || t.error, 'error');
        } }, t.delete),
      ]
    )
  ));

  return root;
}

/* ============================================================
   AI
   ============================================================ */
export async function aiPage() {
  const root = el('div', {});

  const prompt = textarea({ placeholder: t.ai_prompt });
  const type = select([
    { value: 'topics', label: t.ai_topics },
    { value: 'questions', label: t.ai_questions },
    { value: 'games', label: t.ai_games },
    { value: 'quiz', label: t.ai_quiz },
    { value: 'plan', label: t.ai_plan },
  ], {});
  const output = el('div', { class: 'ai-output' }, '...');
  const note = el('div', { class: 'ai-note hidden' });

  const generate = async () => {
    output.textContent = t.loading;
    note.classList.add('hidden');
    const r = await api.ai(prompt.value.trim(), type.value);
    if (!r.ok) { output.textContent = r.error || t.error; return; }
    output.textContent = r.data.content;
    if (r.data.source === 'fallback') {
      note.textContent = t.ai_fallback + ' — ' + (r.data.note || '');
      note.classList.remove('hidden');
    } else {
      note.textContent = t.ai_note;
      note.classList.remove('hidden');
    }
  };

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.ai_title)
  ));

  root.appendChild(el('div', { class: 'card' },
    el('div', { class: 'ai-grid' },
      el('div', {},
        field(t.ai_type, type),
        field(t.ai_prompt, prompt),
        el('button', { class: 'btn btn-primary', onClick: generate }, t.ai_generate)
      ),
      el('div', {}, output, note)
    )
  ));

  return root;
}

/* ============================================================
   SETTINGS
   ============================================================ */
export async function settingsPage() {
  const root = el('div', {});
  const p = state.profile || {};
  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.nav_settings)
  ));
  root.appendChild(el('div', { class: 'card' },
    field(t.full_name, input({ value: p.full_name || '', disabled: true })),
    field(t.email, input({ value: p.email || '', disabled: true })),
    field(t.phone, input({ value: p.phone || '', disabled: true })),
    field(t.role, input({ value: state.role || '', disabled: true })),
    el('button', {
      class: 'btn btn-secondary mt-4',
      onClick: () => { location.hash = '#/change-password'; }
    }, t.change_password)
  ));
  return root;
}

/* ============================================================
   CHANGE PASSWORD
   ============================================================ */
export async function changePasswordPage() {
  const root = el('div', {});
  const newPass = input({ type: 'password', placeholder: '••••••••' });
  const confirmPass = input({ type: 'password', placeholder: '••••••••' });

  root.appendChild(el('div', { class: 'page-header' },
    el('h1', { class: 'page-title' }, t.change_password)
  ));

  root.appendChild(el('div', { class: 'card' },
    field(t.new_password, newPass),
    field(t.confirm_password, confirmPass),
    el('button', { class: 'btn btn-primary', onClick: async () => {
      if (newPass.value.length < 8) {
        toast(t.password_too_short, 'error');
        return;
      }
      if (newPass.value !== confirmPass.value) {
        toast(t.passwords_mismatch, 'error');
        return;
      }
      const r = await api.changePassword(newPass.value);
      if (r.ok) {
        toast(t.password_changed, 'success');
        newPass.value = '';
        confirmPass.value = '';
      } else {
        toast(r.error || t.error, 'error');
      }
    } }, t.save)
  ));

  return root;
}
