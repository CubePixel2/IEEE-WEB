-- Fix infinite recursion in public.users UPDATE RLS policy (0005_fix_users_rls_recursion.sql)
-- Inline subqueries against public.users inside WITH CHECK trigger RLS recursion.
-- Moving that check into a SECURITY DEFINER helper avoids recursion while keeping
-- role, subscription_status, and subscription_expires_at tamper-proof for self-updates.

create or replace function private.current_user_matches_protected_fields(
  p_role text,
  p_subscription_status text,
  p_subscription_expires_at timestamptz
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
  );
$$;

revoke all on function private.current_user_matches_protected_fields(text, text, timestamptz) from public;
grant execute on function private.current_user_matches_protected_fields(text, text, timestamptz) to authenticated;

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
      and private.current_user_matches_protected_fields(role, subscription_status, subscription_expires_at)
    )
  );
