-- Instinct AI configuration storage (0003_instinct_settings.sql)
-- Note: publishableKey (ist_pk_...) is intentionally public-read (client-safe).
-- Never store secret keys in app_settings with is_public = true.

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  updated_by uuid references public.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_app_settings_updated_at on public.app_settings;
create trigger trg_app_settings_updated_at
before update on public.app_settings
for each row execute function private.set_updated_at();

create index if not exists idx_app_settings_updated_by on public.app_settings(updated_by);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant insert, update, delete on public.app_settings to authenticated;

drop policy if exists "app_settings_public_read" on public.app_settings;
create policy "app_settings_public_read" on public.app_settings
  for select to anon, authenticated
  using (is_public = true or private.has_min_role('admin'));

drop policy if exists "app_settings_admin_insert" on public.app_settings;
create policy "app_settings_admin_insert" on public.app_settings
  for insert to authenticated with check (private.has_min_role('admin'));

drop policy if exists "app_settings_admin_update" on public.app_settings;
create policy "app_settings_admin_update" on public.app_settings
  for update to authenticated
  using (private.has_min_role('admin'))
  with check (private.has_min_role('admin'));

drop policy if exists "app_settings_admin_delete" on public.app_settings;
create policy "app_settings_admin_delete" on public.app_settings
  for delete to authenticated using (private.has_min_role('admin'));
