-- Student success stories / testimonials (0011_success_stories.sql)

create table if not exists public.success_stories (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  college text not null,
  achievement text not null default '',
  quote text not null,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_success_stories_published_order
  on public.success_stories (is_published, is_featured desc, display_order asc, created_at desc);

alter table public.success_stories enable row level security;
revoke all on public.success_stories from anon, authenticated;
grant select on public.success_stories to anon, authenticated;
grant insert, update, delete on public.success_stories to authenticated;

drop policy if exists "success_stories_select_public_or_admin" on public.success_stories;
create policy "success_stories_select_public_or_admin" on public.success_stories
  for select to anon, authenticated
  using (
    is_published = true
    or private.is_admin()
    or private.is_dev()
  );

drop policy if exists "success_stories_insert_admin" on public.success_stories;
create policy "success_stories_insert_admin" on public.success_stories
  for insert to authenticated
  with check (private.is_admin() or private.is_dev());

drop policy if exists "success_stories_update_admin" on public.success_stories;
create policy "success_stories_update_admin" on public.success_stories
  for update to authenticated
  using (private.is_admin() or private.is_dev())
  with check (private.is_admin() or private.is_dev());

drop policy if exists "success_stories_delete_admin" on public.success_stories;
create policy "success_stories_delete_admin" on public.success_stories
  for delete to authenticated
  using (private.is_admin() or private.is_dev());

-- Placeholder starter stories (editable or removable from /admin/stories)
insert into public.success_stories (student_name, college, achievement, quote, is_featured, is_published, display_order)
select * from (values
  ('Ananya Nair', 'CET Trivandrum', 'Scholarship', 'I found the IEEE PES scholarship call a week before the deadline here and secured full funding for my final year project.', true, true, 1),
  ('Arjun Menon', 'CUSAT Kochi', 'Internship', 'No more digging through noisy WhatsApp forwards—the verified listings helped me land my summer embedded systems internship.', true, true, 2),
  ('Fathima Sherin', 'MEA Engineering College', 'Flagship Event', 'Our entire student branch team registered early for TECHSORTIUM after seeing the deadline countdown right on the card.', true, true, 3),
  ('Rohan Krishnan', 'NIT Calicut', 'Hackathon Winner', 'Discovered a 36-hour statewide AI hackathon through the hub. Our team built a grid-monitoring prototype and finished first.', true, true, 4),
  ('Devika Raj', 'TKM College of Engineering', 'IEEE PES Grant', 'The weekly digest kept me ahead of every chapter call. I received a travel grant to present my power systems poster.', false, true, 5),
  ('Nikhil Thomas', 'MEC Ernakulam', 'Tech Role', 'Clean summaries and direct official links saved hours of searching and led me straight to a graduate power electronics role.', false, true, 6)
) as seed(student_name, college, achievement, quote, is_featured, is_published, display_order)
where not exists (select 1 from public.success_stories limit 1);
