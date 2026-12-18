-- ============================================================
-- SERVANT OS – Fix handle_new_user after user deletion
-- ============================================================

-- 1. امسح أي profile يتيم مرتبط بمستخدم محذوف
delete from public.profiles
where id not in (select id from auth.users);

-- 2. أعد إنشاء الـ trigger بشكل آمن (idempotent)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_role_id int;
begin
  select id into v_role_id from public.roles where key = 'servant' limit 1;
  if v_role_id is null then v_role_id := 3; end if;

  insert into public.profiles (id, full_name, email, role_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    v_role_id
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. امسح profiles اليتيمة تلقائياً عند حذف مستخدم
create or replace function public.handle_deleted_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  delete from public.profiles where id = old.id;
  return old;
end;
$$;

drop trigger if exists on_auth_user_deleted on auth.users;
create trigger on_auth_user_deleted
  after delete on auth.users
  for each row execute function public.handle_deleted_user();
