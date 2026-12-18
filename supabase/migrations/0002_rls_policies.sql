-- ============================================================
-- SERVANT OS – Row Level Security
-- ============================================================

alter table public.profiles                  enable row level security;
alter table public.servants                  enable row level security;
alter table public.youth                     enable row level security;
alter table public.groups                    enable row level security;
alter table public.servant_group_assignments enable row level security;
alter table public.meetings                  enable row level security;
alter table public.meeting_attendance        enable row level security;
alter table public.tasks                     enable row level security;
alter table public.followups                 enable row level security;
alter table public.resources                 enable row level security;
alter table public.notifications             enable row level security;

-- Helper: is admin?
create or replace function public.is_admin()
returns boolean language sql stable as $$
  select public.current_role_key() in ('super_admin','ministry_admin');
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable as $$
  select public.current_role_key() = 'super_admin';
$$;

-- ---- PROFILES ----
create policy "profiles_self_read" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_self_update" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

create policy "profiles_admin_insert" on public.profiles
  for insert with check (public.is_admin());

-- ---- GROUPS ----
create policy "groups_read_all" on public.groups
  for select using (auth.role() = 'authenticated');

create policy "groups_admin_write" on public.groups
  for all using (public.is_admin()) with check (public.is_admin());

-- ---- SERVANTS ----
create policy "servants_read_auth" on public.servants
  for select using (auth.role() = 'authenticated');

create policy "servants_admin_write" on public.servants
  for all using (public.is_admin()) with check (public.is_admin());

-- ---- YOUTH ----
create policy "youth_admin_all" on public.youth
  for all using (public.is_admin()) with check (public.is_admin());

create policy "youth_servant_read" on public.youth
  for select using (
    exists (
      select 1 from public.servant_group_assignments sga
      join public.servants s on s.id = sga.servant_id
      where s.profile_id = auth.uid()
        and sga.group_id = youth.group_id
    )
    or servant_id in (
      select id from public.servants where profile_id = auth.uid()
    )
  );

-- ---- SERVANT_GROUP_ASSIGNMENTS ----
create policy "sga_admin_all" on public.servant_group_assignments
  for all using (public.is_admin()) with check (public.is_admin());

create policy "sga_self_read" on public.servant_group_assignments
  for select using (
    servant_id in (select id from public.servants where profile_id = auth.uid())
  );

-- ---- MEETINGS ----
create policy "meetings_admin_all" on public.meetings
  for all using (public.is_admin()) with check (public.is_admin());

create policy "meetings_servant_read" on public.meetings
  for select using (
    auth.role() = 'authenticated' and (
      group_id in (
        select sga.group_id from public.servant_group_assignments sga
        join public.servants s on s.id = sga.servant_id
        where s.profile_id = auth.uid()
      )
      or responsible_id in (select id from public.servants where profile_id = auth.uid())
    )
  );

-- ---- MEETING_ATTENDANCE ----
create policy "att_admin_all" on public.meeting_attendance
  for all using (public.is_admin()) with check (public.is_admin());

create policy "att_servant_rw" on public.meeting_attendance
  for all using (
    meeting_id in (
      select m.id from public.meetings m
      where m.group_id in (
        select sga.group_id from public.servant_group_assignments sga
        join public.servants s on s.id = sga.servant_id
        where s.profile_id = auth.uid()
      )
    )
  );

-- ---- TASKS ----
create policy "tasks_admin_all" on public.tasks
  for all using (public.is_admin()) with check (public.is_admin());

create policy "tasks_servant_own" on public.tasks
  for all using (
    assigned_to in (select id from public.servants where profile_id = auth.uid())
  );

-- ---- FOLLOWUPS ----
create policy "followups_admin_all" on public.followups
  for all using (public.is_admin()) with check (public.is_admin());

create policy "followups_servant_own" on public.followups
  for all using (
    assigned_to in (select id from public.servants where profile_id = auth.uid())
  );

-- ---- RESOURCES ----
create policy "resources_read_auth" on public.resources
  for select using (auth.role() = 'authenticated');

create policy "resources_admin_write" on public.resources
  for all using (public.is_admin()) with check (public.is_admin());

-- ---- NOTIFICATIONS ----
create policy "notif_self" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());