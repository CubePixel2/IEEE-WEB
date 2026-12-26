-- Seed file for IEEE Opportunity & Information Hub (Kerala)
-- Safe to run multiple times (idempotent on slugs / URLs).

insert into public.categories (name, slug, description, icon, color, display_order)
values
  (
    'IEEE & IEEE PES Updates',
    'ieee-pes-updates',
    'Official announcements, chapter calls, volunteer opportunities, travel grants, and updates from IEEE Kerala Section and IEEE Power & Energy Society.',
    'zap',
    '#00629B',
    1
  ),
  (
    'Emerging Technologies & Tech News',
    'emerging-tech-news',
    'Curated breakthroughs in AI, power systems, semiconductors, clean energy, robotics, and deep-tech trends relevant to engineering students.',
    'cpu',
    '#0F766E',
    2
  ),
  (
    'Scholarships',
    'scholarships',
    'Verified national, international, IEEE, and Kerala-specific scholarships, fellowships, and research funding grants for undergraduate and postgraduate students.',
    'graduation-cap',
    '#B45309',
    3
  ),
  (
    'Tech Events, Fests & Workshops',
    'tech-events-fests-workshops',
    'Hackathons, technical fests, student congresses, hands-on bootcamps, and workshops hosted across Kerala campuses and IEEE Student Branches.',
    'calendar-days',
    '#6D28D9',
    4
  )
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  color = excluded.color,
  display_order = excluded.display_order;

insert into public.data_sources (name, url, category_id, source_type, is_active, scrape_frequency)
values
  ('IEEE Kerala Section', 'https://ieeekerala.org/', (select id from public.categories where slug = 'ieee-pes-updates'), 'portal', true, 'daily'),
  ('IEEE PES Kerala Chapter', 'https://pes.ieeekerala.org/', (select id from public.categories where slug = 'ieee-pes-updates'), 'portal', true, 'daily'),
  ('IEEE LINK Kerala', 'https://ieee-link.org/', (select id from public.categories where slug = 'tech-events-fests-workshops'), 'portal', true, 'daily'),
  ('IEEE PES Scholarships', 'https://ee-scholarship.org/', (select id from public.categories where slug = 'scholarships'), 'webpage', true, 'weekly'),
  ('IEEE Spectrum News', 'https://spectrum.ieee.org/', (select id from public.categories where slug = 'emerging-tech-news'), 'webpage', true, 'daily'),
  ('Kerala Startup Mission Events', 'https://startupmission.kerala.gov.in/', (select id from public.categories where slug = 'tech-events-fests-workshops'), 'portal', true, 'daily')
on conflict (url) do nothing;
