-- User email alert preferences and delivery logs (0010_email_alerts.sql)

alter table public.users
  add column if not exists email_alerts_enabled boolean not null default false,
  add column if not exists email_alert_expiring_enabled boolean not null default true,
  add column if not exists email_alert_categories uuid[] not null default '{}'::uuid[];

create index if not exists idx_users_email_alerts_opted_in
  on public.users (id)
  where email_alerts_enabled = true;

create index if not exists idx_users_email_alert_categories_gin
  on public.users using gin (email_alert_categories)
  where email_alerts_enabled = true;

create table if not exists public.email_alert_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  recipient_email text not null,
  alert_type text not null check (alert_type in ('new_opportunity', 'expiring_soon')),
  opportunity_id uuid references public.opportunities(id) on delete set null,
  subject text not null,
  status text not null check (status in ('sent', 'simulated', 'failed')),
  error_message text,
  sent_at timestamptz not null default now()
);

create index if not exists idx_email_alert_logs_user_sent
  on public.email_alert_logs (user_id, sent_at desc);

create index if not exists idx_email_alert_logs_opportunity
  on public.email_alert_logs (opportunity_id);

create index if not exists idx_email_alert_logs_sent_at
  on public.email_alert_logs (sent_at desc);

create unique index if not exists idx_email_alert_logs_dedupe_sent
  on public.email_alert_logs (user_id, alert_type, opportunity_id)
  where user_id is not null and opportunity_id is not null and status in ('sent', 'simulated');

alter table public.email_alert_logs enable row level security;
revoke all on public.email_alert_logs from anon, authenticated;
grant select on public.email_alert_logs to authenticated;

drop policy if exists "email_alert_logs_select_own_or_admin" on public.email_alert_logs;
create policy "email_alert_logs_select_own_or_admin" on public.email_alert_logs
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_admin()
    or private.is_dev()
  );
