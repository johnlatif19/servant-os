-- Already seeded in 0001. This file is a placeholder for future role seeds.
-- Add a helper view for dashboard stats:
create or replace view public.v_dashboard_stats as
select
  (select count(*) from public.servants)                                   as total_servants,
  (select count(*) from public.youth where is_active)                      as total_youth,
  (select count(*) from public.meetings where meeting_date >= current_date) as upcoming_meetings,
  (select count(*) from public.tasks where status = 'pending')             as pending_tasks,
  (select count(*) from public.followups where status in ('pending','overdue')) as pending_followups,
  (select count(*) from public.meeting_attendance where status = 'present') as total_present;