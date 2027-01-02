-- Allow Tech Content Studio staff (tech, admin, dev) to manage success stories (0012_stories_tech_access.sql)

drop policy if exists "success_stories_select_public_or_admin" on public.success_stories;
create policy "success_stories_select_public_or_admin" on public.success_stories
  for select to anon, authenticated
  using (
    is_published = true
    or private.is_staff()
  );

drop policy if exists "success_stories_insert_admin" on public.success_stories;
create policy "success_stories_insert_admin" on public.success_stories
  for insert to authenticated
  with check (private.is_staff());

drop policy if exists "success_stories_update_admin" on public.success_stories;
create policy "success_stories_update_admin" on public.success_stories
  for update to authenticated
  using (private.is_staff())
  with check (private.is_staff());

drop policy if exists "success_stories_delete_admin" on public.success_stories;
create policy "success_stories_delete_admin" on public.success_stories
  for delete to authenticated
  using (private.is_staff());
