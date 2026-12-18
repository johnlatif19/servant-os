-- ============================================================
-- SERVANT OS – Initial Schema
-- PostgreSQL / Supabase
-- ============================================================

-- Enable UUID
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. ROLES (reference table)
-- ============================================================
create table public.roles (
  id          serial primary key,
  key         text unique not null,          -- 'super_admin' | 'ministry_admin' | 'servant'
  name_ar     text not null,
  name_en     text not null,
  created_at  timestamptz not null default now()
);

insert into public.roles (key, name_ar, name_en) values
  ('super_admin',    'مدير النظام',   'Super Admin'),
  ('ministry_admin', 'مدير الخدمة',   'Ministry Admin'),
  ('servant',        'خادم',          'Servant');

-- ============================================================
-- 2. PROFILES (extends auth.users)
-- ============================================================
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  email       text unique not null,
  phone       text,
  role_id     int  not null references public.roles(id) default 3,
  is_active   boolean not null default true,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index idx_profiles_role on public.profiles(role_id);
create index idx_profiles_active on public.profiles(is_active);

-- Auto-create profile on auth.users insert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    3
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- 3. GROUPS (youth groups)
-- ============================================================
create table public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  school_year text check (school_year in ('first_secondary','second_secondary','third_secondary')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger trg_groups_updated
  before update on public.groups
  for each row execute function public.set_updated_at();

-- ============================================================
-- 4. SERVANTS (extra ministry data linked to profiles)
-- ============================================================
create table public.servants (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null unique references public.profiles(id) on delete cascade,
  notes       text,
  joined_at   date default current_date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index idx_servants_profile on public.servants(profile_id);

create trigger trg_servants_updated
  before update on public.servants
  for each row execute function public.set_updated_at();

-- ============================================================
-- 5. YOUTH (no login accounts in v1)
-- ============================================================
create table public.youth (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  phone          text,
  school_year    text not null check (school_year in ('first_secondary','second_secondary','third_secondary')),
  group_id       uuid references public.groups(id) on delete set null,
  servant_id     uuid references public.servants(id) on delete set null,
  notes          text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index idx_youth_group   on public.youth(group_id);
create index idx_youth_servant on public.youth(servant_id);
create index idx_youth_year    on public.youth(school_year);
create index idx_youth_name    on public.youth using gin (to_tsvector('simple', full_name));

create trigger trg_youth_updated
  before update on public.youth
  for each row execute function public.set_updated_at();

-- ============================================================
-- 6. SERVANT_GROUP_ASSIGNMENTS
-- ============================================================
create table public.servant_group_assignments (
  id          uuid primary key default gen_random_uuid(),
  servant_id  uuid not null references public.servants(id) on delete cascade,
  group_id    uuid not null references public.groups(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (servant_id, group_id)
);

create index idx_sga_servant on public.servant_group_assignments(servant_id);
create index idx_sga_group   on public.servant_group_assignments(group_id);

-- ============================================================
-- 7. MEETINGS
-- ============================================================
create table public.meetings (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  topic         text,
  meeting_date  date not null,
  meeting_time  time,
  location      text,
  group_id      uuid references public.groups(id) on delete set null,
  responsible_id uuid references public.servants(id) on delete set null,
  notes         text,
  status        text not null default 'scheduled' check (status in ('scheduled','completed','cancelled')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index idx_meetings_date   on public.meetings(meeting_date);
create index idx_meetings_group  on public.meetings(group_id);
create index idx_meetings_status on public.meetings(status);

create trigger trg_meetings_updated
  before update on public.meetings
  for each row execute function public.set_updated_at();

-- ============================================================
-- 8. MEETING_ATTENDANCE
-- ============================================================
create table public.meeting_attendance (
  id          uuid primary key default gen_random_uuid(),
  meeting_id  uuid not null references public.meetings(id) on delete cascade,
  youth_id    uuid not null references public.youth(id) on delete cascade,
  status      text not null default 'present' check (status in ('present','absent','excused')),
  notes       text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (meeting_id, youth_id)
);

create index idx_att_meeting on public.meeting_attendance(meeting_id);
create index idx_att_youth   on public.meeting_attendance(youth_id);
create index idx_att_status  on public.meeting_attendance(status);

create trigger trg_att_updated
  before update on public.meeting_attendance
  for each row execute function public.set_updated_at();

-- ============================================================
-- 9. TASKS
-- ============================================================
create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  assigned_to  uuid references public.servants(id) on delete set null,
  created_by   uuid references public.profiles(id) on delete set null,
  priority     text not null default 'medium' check (priority in ('low','medium','high')),
  status       text not null default 'pending' check (status in ('pending','in_progress','completed','cancelled')),
  due_date     date,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_tasks_assigned on public.tasks(assigned_to);
create index idx_tasks_status   on public.tasks(status);
create index idx_tasks_due      on public.tasks(due_date);

create trigger trg_tasks_updated
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ============================================================
-- 10. FOLLOWUPS
-- ============================================================
create table public.followups (
  id           uuid primary key default gen_random_uuid(),
  youth_id     uuid not null references public.youth(id) on delete cascade,
  assigned_to  uuid references public.servants(id) on delete set null,
  created_by   uuid references public.profiles(id) on delete set null,
  reason       text,
  notes        text,
  status       text not null default 'pending' check (status in ('pending','completed','overdue')),
  due_date     date,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_followups_youth    on public.followups(youth_id);
create index idx_followups_assigned on public.followups(assigned_to);
create index idx_followups_status   on public.followups(status);
create index idx_followups_due      on public.followups(due_date);

create trigger trg_followups_updated
  before update on public.followups
  for each row execute function public.set_updated_at();

-- ============================================================
-- 11. RESOURCES
-- ============================================================
create table public.resources (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  type        text not null default 'file' check (type in ('file','link','note')),
  url         text,
  file_path   text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger trg_resources_updated
  before update on public.resources
  for each row execute function public.set_updated_at();

-- ============================================================
-- 12. NOTIFICATIONS
-- ============================================================
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  body        text,
  type        text not null default 'info',
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

create index idx_notif_user on public.notifications(user_id, is_read);

-- ============================================================
-- 13. Helper: get current user role
-- ============================================================
create or replace function public.current_role_key()
returns text
language sql stable security definer set search_path = public
as $$
  select r.key
  from public.profiles p
  join public.roles r on r.id = p.role_id
  where p.id = auth.uid()
  limit 1;
$$;