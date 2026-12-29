-- User bookmarks (saved opportunities) with strict owner-only RLS (0009_bookmarks_table.sql)

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint bookmarks_user_opportunity_unique unique (user_id, opportunity_id)
);

create index if not exists idx_bookmarks_user_created on public.bookmarks(user_id, created_at desc);
create index if not exists idx_bookmarks_opportunity on public.bookmarks(opportunity_id);

alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from anon, authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

drop policy if exists "bookmarks_select_own" on public.bookmarks;
create policy "bookmarks_select_own" on public.bookmarks
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "bookmarks_insert_own" on public.bookmarks;
create policy "bookmarks_insert_own" on public.bookmarks
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "bookmarks_delete_own" on public.bookmarks;
create policy "bookmarks_delete_own" on public.bookmarks
  for delete to authenticated
  using (user_id = (select auth.uid()));
