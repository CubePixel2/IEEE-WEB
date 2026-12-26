-- Default all new signups to ieee_member and track admin role review for popup notifications (0007_default_member_role_and_notifications.sql)

alter table public.users
  alter column role set default 'ieee_member';

alter table public.users
  add column if not exists role_reviewed boolean not null default false;

-- Mark existing pre-migration accounts as already reviewed so only newly created accounts trigger popups
update public.users set role_reviewed = true where role_reviewed = false;

-- Ensure regular users cannot tamper with role_reviewed either
create or replace function private.current_user_matches_protected_fields(
  p_role text,
  p_subscription_status text,
  p_subscription_expires_at timestamptz,
  p_execom_verified boolean,
  p_role_reviewed boolean
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role = p_role
      and u.subscription_status = p_subscription_status
      and u.subscription_expires_at is not distinct from p_subscription_expires_at
      and u.execom_verified = p_execom_verified
      and u.role_reviewed = p_role_reviewed
  );
$$;

revoke all on function private.current_user_matches_protected_fields(text, text, timestamptz, boolean, boolean) from public;
grant execute on function private.current_user_matches_protected_fields(text, text, timestamptz, boolean, boolean) to authenticated;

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
      and private.current_user_matches_protected_fields(
        role,
        subscription_status,
        subscription_expires_at,
        execom_verified,
        role_reviewed
      )
    )
  );

drop function if exists private.current_user_matches_protected_fields(text, text, timestamptz, boolean);

-- Every new account starts as ieee_member with role_reviewed = false (admin assigns other roles)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (
    id,
    email,
    full_name,
    college,
    ieee_member_id,
    role,
    subscription_status,
    execom_verified,
    role_reviewed
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'college', ''),
    coalesce(trim(new.raw_user_meta_data ->> 'ieee_member_id'), ''),
    'ieee_member',
    'none',
    false,
    false
  )
  on conflict (id) do update set
    ieee_member_id = case
      when coalesce(public.users.ieee_member_id, '') = ''
        then coalesce(trim(excluded.ieee_member_id), '')
      else public.users.ieee_member_id
    end;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

-- Enable Realtime INSERT notifications on public.users (RLS strictly restricts to own row or admin/dev)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'users'
  ) then
    alter publication supabase_realtime add table public.users;
  end if;
end $$;
