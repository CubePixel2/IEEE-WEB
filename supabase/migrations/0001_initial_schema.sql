-- IEEE Opportunity & Information Hub (Kerala)
-- Reproducible initial schema migration with strict RLS & Data API grants.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  icon text not null default 'sparkles',
  color text not null default '#00629B',
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_users_updated_at
before update on public.users
for each row execute function private.set_updated_at();

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users u
    where u.id = (select auth.uid()) and u.role = 'admin'
  );
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users u
    where u.id = (select auth.uid()) and u.role in ('admin', 'editor')
  );
$$;

revoke all on function private.is_admin() from public;
revoke all on function private.is_staff() from public;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_staff() to authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'editor'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null unique,
  category_id uuid references public.categories(id) on delete set null,
  source_type text not null default 'webpage' check (source_type in ('webpage', 'rss', 'portal', 'social')),
  is_active boolean not null default true,
  scrape_frequency text not null default 'daily' check (scrape_frequency in ('hourly', 'daily', 'weekly', 'manual')),
  last_scraped_at timestamptz,
  last_status text not null default 'never' check (last_status in ('never', 'success', 'error', 'running')),
  last_error text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_data_sources_updated_at
before update on public.data_sources
for each row execute function private.set_updated_at();

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null,
  full_content text not null default '',
  source_url text,
  source_name text,
  image_url text,
  category_id uuid not null references public.categories(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'pending', 'published', 'rejected')),
  is_featured boolean not null default false,
  deadline date,
  event_date date,
  location text,
  organizer text,
  tags text[] not null default '{}',
  content_hash text,
  view_count integer not null default 0,
  published_at timestamptz,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  fts tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(organizer, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(location, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(full_content, '')), 'D')
  ) stored
);

create trigger trg_opportunities_updated_at
before update on public.opportunities
for each row execute function private.set_updated_at();

create table if not exists public.verification_queue (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references public.opportunities(id) on delete set null,
  data_source_id uuid references public.data_sources(id) on delete set null,
  title text not null,
  raw_content text not null default '',
  ai_summary text not null default '',
  edited_summary text,
  source_url text not null,
  source_name text,
  suggested_category_id uuid references public.categories(id) on delete set null,
  ai_confidence numeric(4,3) check (ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)),
  ai_tags text[] not null default '{}',
  deadline date,
  event_date date,
  location text,
  organizer text,
  content_hash text,
  is_duplicate boolean not null default false,
  duplicate_of_id uuid references public.opportunities(id) on delete set null,
  duplicate_reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_notes text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_verification_queue_updated_at
before update on public.verification_queue
for each row execute function private.set_updated_at();

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (position('@' in email) > 1),
  full_name text not null default '',
  college text not null default '',
  is_active boolean not null default true,
  whatsapp_number text,
  whatsapp_opt_in boolean not null default false,
  unsubscribe_token uuid not null default gen_random_uuid(),
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table if not exists public.pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  trigger_type text not null default 'manual' check (trigger_type in ('manual', 'cron', 'single_url')),
  status text not null default 'running' check (status in ('running', 'completed', 'failed')),
  sources_scanned integer not null default 0,
  items_found integer not null default 0,
  items_queued integer not null default 0,
  duplicates_flagged integer not null default 0,
  error_message text,
  started_by uuid references public.users(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.newsletter_logs (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  recipient_count integer not null default 0,
  opportunity_ids uuid[] not null default '{}',
  status text not null default 'sent' check (status in ('sent', 'simulated', 'failed')),
  error_message text,
  sent_at timestamptz not null default now()
);

alter table public.categories enable row level security;
alter table public.users enable row level security;
alter table public.data_sources enable row level security;
alter table public.opportunities enable row level security;
alter table public.verification_queue enable row level security;
alter table public.subscribers enable row level security;
alter table public.pipeline_runs enable row level security;
alter table public.newsletter_logs enable row level security;
