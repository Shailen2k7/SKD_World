-- SKD Group website: enquiries table.
-- Run once in Supabase → SQL Editor → New query → paste → Run.

create table if not exists public.leads (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  kind        text not null default 'site_visit',  -- site_visit | updates
  name        text not null check (char_length(name) between 1 and 120),
  phone       text not null check (char_length(phone) between 6 and 30),
  interest    text check (char_length(interest) <= 200),
  message     text check (char_length(message) <= 2000),
  details     jsonb not null default '{}'::jsonb,  -- city, plot size, preferred date, etc.
  page        text check (char_length(page) <= 200),
  status      text not null default 'new'           -- new | called | visited | closed (for the team)
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- Security: the website can only ADD enquiries. Nobody can read, change
-- or delete them with the public key. The team reads them in the
-- Supabase dashboard (Table Editor → leads).
alter table public.leads enable row level security;

drop policy if exists "website can insert leads" on public.leads;
create policy "website can insert leads"
  on public.leads for insert
  to anon
  with check (status = 'new' and pg_column_size(details) < 4000);

revoke all on public.leads from anon;
grant insert (kind, name, phone, interest, message, details, page) on public.leads to anon;


-- =====================================================================
-- Plot inventory + admin panel (admin.html)
-- Run this part too (safe to re-run). Then:
--   1. Authentication → Users → Add user (email + password) for each admin.
--   2. Add their email here:  insert into public.admins(email) values ('name@example.com');
-- =====================================================================

create extension if not exists pgcrypto;

-- Who may edit plots. Only emails listed here can change anything.
create table if not exists public.admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.plots (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  project      text not null default 'yamuna' check (project in ('yamuna','anandvan')),
  sector       text check (char_length(sector) <= 40),
  location     text check (char_length(location) <= 120),       -- optional display text, e.g. "Sector 18, YEIDA"
  plot_no      text not null check (char_length(plot_no) between 1 and 40),
  size         numeric(10,2) not null check (size > 0),
  size_unit    text not null default 'sq m' check (size_unit in ('sq m','sq yd')),
  price_cr     numeric(10,2) check (price_cr is null or price_cr > 0),  -- null = price on request
  status       text not null default 'available' check (status in ('available','on_hold','sold')),
  registry     text not null default '' check (registry in ('','registered','unregistered')),
  corner       boolean not null default false,
  park_facing  boolean not null default false,
  facing       text check (char_length(facing) <= 40),
  road         text check (char_length(road) <= 40),
  features     text[] not null default '{}',
  photo_url    text check (char_length(photo_url) <= 500),
  map_url      text check (char_length(map_url) <= 500),
  notes        text check (char_length(notes) <= 2000),          -- shown to customers
  featured     boolean not null default false,
  published    boolean not null default true,
  sort         int not null default 100
);
create index if not exists plots_list_idx on public.plots (published, status, sort);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists plots_touch on public.plots;
create trigger plots_touch before update on public.plots
  for each row execute function public.touch_updated_at();

alter table public.plots enable row level security;

drop policy if exists "public reads published plots" on public.plots;
create policy "public reads published plots" on public.plots
  for select to anon, authenticated using (published or public.is_admin());

drop policy if exists "admins insert plots" on public.plots;
create policy "admins insert plots" on public.plots
  for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update plots" on public.plots;
create policy "admins update plots" on public.plots
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete plots" on public.plots;
create policy "admins delete plots" on public.plots
  for delete to authenticated using (public.is_admin());

grant select on public.plots to anon;
grant select, insert, update, delete on public.plots to authenticated;

-- Live updates on the plots page when an admin changes a plot
do $$ begin
  alter publication supabase_realtime add table public.plots;
exception when others then null; end $$;

-- Plot photos (public to view, only admins can upload)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plot-photos', 'plot-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "admins upload plot photos" on storage.objects;
create policy "admins upload plot photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'plot-photos' and public.is_admin());
drop policy if exists "admins change plot photos" on storage.objects;
create policy "admins change plot photos" on storage.objects
  for update to authenticated using (bucket_id = 'plot-photos' and public.is_admin());
drop policy if exists "admins delete plot photos" on storage.objects;
create policy "admins delete plot photos" on storage.objects
  for delete to authenticated using (bucket_id = 'plot-photos' and public.is_admin());

-- Admins can also read and update enquiries
drop policy if exists "admins read leads" on public.leads;
create policy "admins read leads" on public.leads
  for select to authenticated using (public.is_admin());
drop policy if exists "admins update leads" on public.leads;
create policy "admins update leads" on public.leads
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, update (status) on public.leads to authenticated;

-- Starting inventory (the 16 plots on the website today). Runs only if the table is empty.
insert into public.plots (project, sector, plot_no, size, price_cr, registry, corner, park_facing, facing, road, sort)
select * from (values
  ('yamuna','22D','B/247', 120,1.17,'registered',  false,false,null,null,10),
  ('yamuna','16', 'D/45',  120,1.15,'registered',  false,false,'North',null,20),
  ('yamuna','17', 'C/1245',120,1.15,'registered',  false,false,'North',null,30),
  ('yamuna','20', 'N/501', 300,1.88,'registered',  false,false,null,null,40),
  ('yamuna','20', 'K/566', 300,1.88,'unregistered',false,false,'North',null,50),
  ('yamuna','20', 'O/305', 300,2.15,'unregistered',true, false,null,null,60),
  ('yamuna','20', 'F/634', 300,2.15,'registered',  false,false,null,null,70),
  ('yamuna','20', 'H/77',  300,1.86,'unregistered',false,false,null,null,80),
  ('yamuna','20', 'H/04',  300,2.00,'',            false,false,'North-west',null,90),
  ('yamuna','18', '7C/263',300,2.40,'',            true, true, null,null,100),
  ('yamuna','18', '6D/233',300,2.40,'',            true, true, null,null,110),
  ('yamuna','18', '5D/260',300,2.18,'unregistered',false,false,null,null,120),
  ('yamuna','18', '1A/201',300,2.15,'',            false,false,'North','18 m',130),
  ('yamuna','18', '3A/188',300,2.12,'registered',  false,false,null,null,140),
  ('yamuna','18', '7D/604',120,1.26,'registered',  false,false,null,null,150),
  ('yamuna','18', '3A/331',300,2.12,'registered',  false,false,null,null,160)
) as v(project, sector, plot_no, size, price_cr, registry, corner, park_facing, facing, road, sort)
where not exists (select 1 from public.plots);
update public.plots set features = array['Green belt at back'] where plot_no = 'H/04' and features = '{}';
