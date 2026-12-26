-- IEEE Kerala Hub: 6-Role RBAC Hierarchy Migration (0002_rbac_roles.sql)

alter table public.users drop constraint if exists users_role_check;

update public.users set role = 'tech' where role = 'editor';
update public.users
set role = 'ieee_pes_member'
where role not in ('ieee_member', 'ieee_pes_member', 'ieee_execom', 'tech', 'admin', 'dev');

alter table public.users
  alter column role set default 'ieee_pes_member',
  add constraint users_role_check check (
    role in ('ieee_member', 'ieee_pes_member', 'ieee_execom', 'tech', 'admin', 'dev')
  );

alter table public.users
  add column if not exists college text not null default '',
  add column if not exists subscription_status text not null default 'none',
  add column if not exists subscription_expires_at timestamptz,
  add column if not exists ieee_member_id text not null default '',
  add column if not exists execom_position text not null default '';

alter table public.users drop constraint if exists users_subscription_status_check;
alter table public.users
  add constraint users_subscription_status_check check (
    subscription_status in ('none', 'active', 'expired', 'pending')
  );

create or replace function private.role_rank(p_role text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_role
    when 'ieee_member' then 1
    when 'ieee_pes_member' then 2
    when 'ieee_execom' then 3
    when 'tech' then 4
    when 'admin' then 5
    when 'dev' then 6
    else 0
  end;
$$;

create or replace function private.is_mea_college(p_college text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select upper(regexp_replace(trim(coalesce(p_college, '')), '\s+', ' ', 'g')) = 'MEA ENGINEERING COLLEGE';
$$;

create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.role from public.users u where u.id = (select auth.uid());
$$;

create or replace function private.has_min_role(p_min_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users u
    where u.id = (select auth.uid())
      and private.role_rank(u.role) >= private.role_rank(p_min_role)
  );
$$;

create or replace function private.is_subscription_valid(
  p_role text,
  p_college text,
  p_sub_status text,
  p_sub_expires timestamptz
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_role in ('ieee_pes_member', 'tech', 'admin', 'dev') then true
    when p_role = 'ieee_execom' and private.is_mea_college(p_college) then true
    when p_sub_status = 'active' and (p_sub_expires is null or p_sub_expires > now()) then true
    else false
  end;
$$;

create or replace function private.current_user_can_access_portal(p_min_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users u
    where u.id = (select auth.uid())
      and private.role_rank(u.role) >= private.role_rank(p_min_role)
      and (
        p_min_role in ('ieee_pes_member', 'tech', 'admin', 'dev')
        or private.role_rank(u.role) >= private.role_rank('tech')
        or (
          p_min_role = 'ieee_execom'
          and (
            u.role <> 'ieee_execom'
            or private.is_mea_college(u.college)
            or (u.subscription_status = 'active' and (u.subscription_expires_at is null or u.subscription_expires_at > now()))
          )
        )
        or (
          p_min_role = 'ieee_member'
          and private.is_subscription_valid(u.role, u.college, u.subscription_status, u.subscription_expires_at)
        )
      )
  );
$$;

create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_min_role('tech');
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_min_role('admin');
$$;

create or replace function private.is_dev()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_min_role('dev');
$$;

revoke all on function private.role_rank(text) from public;
revoke all on function private.is_mea_college(text) from public;
revoke all on function private.current_user_role() from public;
revoke all on function private.has_min_role(text) from public;
revoke all on function private.is_subscription_valid(text, text, text, timestamptz) from public;
revoke all on function private.current_user_can_access_portal(text) from public;
revoke all on function private.is_staff() from public;
revoke all on function private.is_admin() from public;
revoke all on function private.is_dev() from public;

grant execute on function private.role_rank(text) to authenticated;
grant execute on function private.is_mea_college(text) to authenticated;
grant execute on function private.current_user_role() to authenticated;
grant execute on function private.has_min_role(text) to authenticated;
grant execute on function private.is_subscription_valid(text, text, text, timestamptz) to authenticated;
grant execute on function private.current_user_can_access_portal(text) to authenticated;
grant execute on function private.is_staff() to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_dev() to authenticated;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, email, full_name, college, role, subscription_status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'college', ''),
    'ieee_pes_member',
    'none'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

drop policy if exists "users_select_own_or_admin" on public.users;
create policy "users_select_own_or_admin" on public.users
  for select to authenticated
  using (id = (select auth.uid()) or private.has_min_role('admin'));

drop policy if exists "users_update_own_name_or_admin" on public.users;
create policy "users_update_own_name_or_admin" on public.users
  for update to authenticated
  using (
    id = (select auth.uid())
    or private.is_dev()
    or (private.is_admin() and private.role_rank(role) < private.role_rank('dev'))
  )
  with check (
    private.is_dev()
    or (private.is_admin() and private.role_rank(role) <= private.role_rank('admin'))
    or (
      id = (select auth.uid())
      and role = (select u.role from public.users u where u.id = (select auth.uid()))
      and subscription_status = (select u.subscription_status from public.users u where u.id = (select auth.uid()))
      and subscription_expires_at is not distinct from (select u.subscription_expires_at from public.users u where u.id = (select auth.uid()))
    )
  );

drop policy if exists "opportunities_admin_delete" on public.opportunities;
drop policy if exists "opportunities_tech_delete" on public.opportunities;
create policy "opportunities_tech_delete" on public.opportunities
  for delete to authenticated using (private.has_min_role('tech'));

create table if not exists public.role_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  min_role text not null default 'ieee_member' check (
    min_role in ('ieee_member', 'ieee_pes_member', 'ieee_execom', 'tech', 'admin', 'dev')
  ),
  tag text not null default 'Notice',
  is_pinned boolean not null default false,
  action_url text,
  action_label text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_role_announcements_updated_at on public.role_announcements;
create trigger trg_role_announcements_updated_at
before update on public.role_announcements
for each row execute function private.set_updated_at();

create index if not exists idx_role_announcements_min_role on public.role_announcements(min_role, is_pinned desc, created_at desc);
create index if not exists idx_role_announcements_created_by on public.role_announcements(created_by);

alter table public.role_announcements enable row level security;
revoke all on public.role_announcements from anon, authenticated;
grant select, insert, update, delete on public.role_announcements to authenticated;

drop policy if exists "role_announcements_read_by_rank" on public.role_announcements;
create policy "role_announcements_read_by_rank" on public.role_announcements
  for select to authenticated using (private.current_user_can_access_portal(min_role));

drop policy if exists "role_announcements_tech_insert" on public.role_announcements;
create policy "role_announcements_tech_insert" on public.role_announcements
  for insert to authenticated
  with check (
    private.has_min_role('tech')
    and private.role_rank(min_role) <= private.role_rank(private.current_user_role())
  );

drop policy if exists "role_announcements_tech_update" on public.role_announcements;
create policy "role_announcements_tech_update" on public.role_announcements
  for update to authenticated
  using (
    private.has_min_role('tech')
    and private.role_rank(min_role) <= private.role_rank(private.current_user_role())
  )
  with check (
    private.has_min_role('tech')
    and private.role_rank(min_role) <= private.role_rank(private.current_user_role())
  );

drop policy if exists "role_announcements_admin_delete" on public.role_announcements;
create policy "role_announcements_admin_delete" on public.role_announcements
  for delete to authenticated
  using (
    private.has_min_role('admin')
    and private.role_rank(min_role) <= private.role_rank(private.current_user_role())
  );
