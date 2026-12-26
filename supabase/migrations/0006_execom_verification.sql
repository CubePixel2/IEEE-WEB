-- Require explicit admin/dev verification for MEA Engineering College IEEE Execom fee waiver (0006_execom_verification.sql)

alter table public.users
  add column if not exists execom_verified boolean not null default false;

create or replace function private.current_user_matches_protected_fields(
  p_role text,
  p_subscription_status text,
  p_subscription_expires_at timestamptz,
  p_execom_verified boolean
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
  );
$$;

revoke all on function private.current_user_matches_protected_fields(text, text, timestamptz, boolean) from public;
grant execute on function private.current_user_matches_protected_fields(text, text, timestamptz, boolean) to authenticated;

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
        execom_verified
      )
    )
  );

drop function if exists private.current_user_matches_protected_fields(text, text, timestamptz);

-- Fail-closed subscription check: require execom_verified = true for MEA Execom waiver
drop function if exists private.is_subscription_valid(text, text, text, timestamptz);
create or replace function private.is_subscription_valid(
  p_role text,
  p_college text,
  p_sub_status text,
  p_sub_expires timestamptz,
  p_execom_verified boolean default false
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_role in ('ieee_pes_member', 'tech', 'admin', 'dev') then true
    when p_role = 'ieee_execom'
      and coalesce(p_execom_verified, false) = true
      and private.is_mea_college(p_college) then true
    when p_sub_status = 'active' and (p_sub_expires is null or p_sub_expires > now()) then true
    else false
  end;
$$;

revoke all on function private.is_subscription_valid(text, text, text, timestamptz, boolean) from public;
grant execute on function private.is_subscription_valid(text, text, text, timestamptz, boolean) to authenticated;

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
            or (u.execom_verified = true and private.is_mea_college(u.college))
            or (u.subscription_status = 'active' and (u.subscription_expires_at is null or u.subscription_expires_at > now()))
          )
        )
        or (
          p_min_role = 'ieee_member'
          and private.is_subscription_valid(
            u.role,
            u.college,
            u.subscription_status,
            u.subscription_expires_at,
            u.execom_verified
          )
        )
      )
  );
$$;
