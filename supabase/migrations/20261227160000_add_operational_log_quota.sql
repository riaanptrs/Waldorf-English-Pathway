
-- Strictly service-only quota budget for sanitized operational events.
create table public.operational_log_quota (
  quota_day date not null,
  quota_subject text not null,
  event_count integer not null default 0 check (event_count between 0 and 1000),
  primary key(quota_day,quota_subject)
);
alter table public.operational_log_quota enable row level security;
revoke all on public.operational_log_quota from public, anon, authenticated;
grant select,insert,update,delete on public.operational_log_quota to service_role;
create function public.reserve_operational_log_quota(p_user_id uuid,p_count integer)
returns boolean language plpgsql security invoker set search_path=pg_catalog as $$
declare d date := (clock_timestamp() at time zone 'UTC')::date; total integer; per_user integer;
begin
  if current_user <> 'service_role' or p_user_id is null or p_count is null or p_count not between 1 and 5 then return false; end if;
  perform pg_advisory_xact_lock(hashtext('operational-log-quota'), (d-date '2000-01-01'));
  delete from public.operational_log_quota where quota_day<d-1;
  select event_count into total from public.operational_log_quota where quota_day=d and quota_subject='global';
  select event_count into per_user from public.operational_log_quota where quota_day=d and quota_subject=p_user_id::text;
  if coalesce(total,0)+p_count>1000 or coalesce(per_user,0)+p_count>40 then return false; end if;
  insert into public.operational_log_quota(quota_day,quota_subject,event_count)
  values(d,'global',p_count),(d,p_user_id::text,p_count)
  on conflict(quota_day,quota_subject) do update set event_count=public.operational_log_quota.event_count+excluded.event_count;
  return true;
end; $$;
revoke all on function public.reserve_operational_log_quota(uuid,integer) from public,anon,authenticated;
grant execute on function public.reserve_operational_log_quota(uuid,integer) to service_role;
comment on table public.operational_log_quota is 'Daily abuse/cost counters only; service role access, no client policies; old rows pruned on next reservation.';
