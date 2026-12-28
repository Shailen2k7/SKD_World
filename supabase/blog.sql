-- =====================================================================
-- SKD Group CRM: Blog
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Needs schema.sql, crm.sql and team.sql first. Safe to run again.
-- It only adds to the database: nothing is changed or deleted.
-- =====================================================================

-- ---------- 1. Posts ----------
create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  title        text not null check (char_length(title) between 1 and 160),
  excerpt      text not null default '' check (char_length(excerpt) <= 400),
  category     text not null default '' check (char_length(category) <= 40),
  author       text not null default 'SKD Group' check (char_length(author) <= 80),
  cover_url    text not null default '' check (cover_url = '' or cover_url ~ '^(https://|assets/)'),
  cover_alt    text not null default '' check (char_length(cover_alt) <= 250),
  cover_art    boolean not null default false,   -- computer-made picture: shows "Artist's impression" on it
  body         jsonb not null default '[]' check (jsonb_typeof(body) = 'array' and octet_length(body::text) <= 400000),
  minutes      int not null default 1 check (minutes between 1 and 999),
  status       text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,                 -- a later date and time = the post shows by itself from then on
  featured     boolean not null default false,
  seo_title    text not null default '' check (char_length(seo_title) <= 160),
  seo_desc     text not null default '' check (char_length(seo_desc) <= 400),
  created_by   text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  constraint posts_live_has_date check (status = 'draft' or published_at is not null)
);
create index if not exists posts_live_idx on public.posts (published_at desc) where status = 'published';
alter table public.posts enable row level security;
revoke all on public.posts from anon, authenticated;

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

-- ---------- 2. Who can do what ----------
-- Visitors see published posts only. The team writes and edits drafts.
-- Only the main admin publishes, changes a live post or deletes.
drop policy if exists "everyone reads live posts" on public.posts;
create policy "everyone reads live posts" on public.posts for select to anon, authenticated
  using (status = 'published' and published_at <= now());
drop policy if exists "team reads all posts" on public.posts;
create policy "team reads all posts" on public.posts for select to authenticated using (public.is_admin());
drop policy if exists "team adds posts" on public.posts;
create policy "team adds posts" on public.posts for insert to authenticated
  with check (public.is_admin() and (public.my_role() = 'owner' or (status = 'draft' and not featured)));
drop policy if exists "team edits posts" on public.posts;
create policy "team edits posts" on public.posts for update to authenticated
  using (public.is_admin() and (public.my_role() = 'owner' or status = 'draft'))
  with check (public.is_admin() and (public.my_role() = 'owner' or (status = 'draft' and not featured)));
drop policy if exists "main admin deletes posts" on public.posts;
create policy "main admin deletes posts" on public.posts for delete to authenticated using (public.my_role() = 'owner');

grant select (id, created_at, updated_at, slug, title, excerpt, category, author, cover_url, cover_alt, cover_art, body, minutes, status, published_at, featured, seo_title, seo_desc) on public.posts to anon;
grant select, delete on public.posts to authenticated;
grant insert (slug, title, excerpt, category, author, cover_url, cover_alt, cover_art, body, minutes, status, published_at, featured, seo_title, seo_desc) on public.posts to authenticated;
grant update (slug, title, excerpt, category, author, cover_url, cover_alt, cover_art, body, minutes, status, published_at, featured, seo_title, seo_desc) on public.posts to authenticated;

-- ---------- 3. Blog photos (everyone can see them, only the team can add) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-photos', 'blog-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;
drop policy if exists "team uploads blog photos" on storage.objects;
create policy "team uploads blog photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'blog-photos' and public.is_admin());

notify pgrst, 'reload schema';

select 'Blog is ready' as result;
