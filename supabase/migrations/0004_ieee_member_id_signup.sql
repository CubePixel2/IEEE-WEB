-- Persist ieee_member_id from Supabase Auth signup metadata into public.users.
-- Never trusts user_metadata for role or subscription_status.

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, full_name, college, ieee_member_id, role, subscription_status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'college', ''),
    coalesce(trim(new.raw_user_meta_data ->> 'ieee_member_id'), ''),
    'ieee_pes_member',
    'none'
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
