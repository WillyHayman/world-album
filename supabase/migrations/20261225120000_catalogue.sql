-- The public catalogue: worlds, albums, cards, facts, sources and connections.
-- See docs/DATABASE.md. Visitors can read published content only and can write nothing.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create type public.content_status as enum ('draft', 'in_review', 'approved', 'published', 'archived');
create type public.entity_kind as enum ('company', 'country', 'landmark', 'language', 'writing_system');
create type public.rarity as enum ('common', 'uncommon', 'rare', 'epic', 'legendary');

create domain public.slug as text check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(value) <= 80);
create domain public.locale as text check (value ~ '^[a-z]{2}(-[A-Z]{2})?$');

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories on delete restrict,
  slug public.slug not null unique,
  position int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  check (parent_id <> id)
);

create table public.category_translations (
  category_id uuid not null references public.categories on delete cascade,
  locale public.locale not null,
  name text not null check (length(name) between 1 and 60),
  description text not null check (length(description) <= 200),
  primary key (category_id, locale)
);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  credit text not null check (credit <> ''),
  licence text not null check (licence <> ''),
  source_url text check (source_url like 'https://%'),
  created_at timestamptz not null default now()
);

create table public.entities (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  kind public.entity_kind not null,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.entity_translations (
  entity_id uuid not null references public.entities on delete cascade,
  locale public.locale not null,
  name text not null check (length(name) between 1 and 40),
  intro text not null check (length(intro) between 1 and 160),
  primary key (entity_id, locale)
);

create table public.entity_links (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.entities on delete cascade,
  to_id uuid not null references public.entities on delete cascade,
  position int not null default 0,
  unique (from_id, to_id),
  check (from_id <> to_id)
);
create index on public.entity_links (to_id);

create table public.entity_link_translations (
  link_id uuid not null references public.entity_links on delete cascade,
  locale public.locale not null,
  note text not null check (length(note) between 1 and 80),
  primary key (link_id, locale)
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.entities on delete restrict,
  edition text not null default 'first',
  rarity public.rarity,
  image_id uuid not null references public.images on delete restrict,
  status public.content_status not null default 'draft',
  -- Unchecked content shown for testing. Pages carry a notice. See refuse_preview_content().
  is_preview boolean not null default false,
  created_at timestamptz not null default now(),
  unique (entity_id, edition),
  constraint published_cards_have_rarity check (status <> 'published' or is_preview or rarity is not null)
);
create index on public.cards (image_id);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories on delete restrict,
  slug public.slug not null unique,
  accent text not null check (accent in ('butter', 'rose', 'mint', 'sky', 'apricot')),
  position int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);
create index on public.albums (category_id);

create table public.album_translations (
  album_id uuid not null references public.albums on delete cascade,
  locale public.locale not null,
  title text not null check (length(title) between 1 and 60),
  description text not null check (length(description) <= 200),
  primary key (album_id, locale)
);

create table public.album_cards (
  album_id uuid not null references public.albums on delete cascade,
  card_id uuid not null references public.cards on delete restrict,
  number int not null check (number > 0),
  required boolean not null default true,
  primary key (album_id, card_id),
  unique (album_id, number)
);
create index on public.album_cards (card_id);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  url text not null unique check (url like 'https://%'),
  publisher text not null check (publisher <> ''),
  is_primary boolean not null,
  found_at date not null,
  opened_at date
);

create table public.facts (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.entities on delete cascade,
  position int not null,
  -- A year, a month or a day: '2026', '2026-07' or '2026-07-01'.
  as_of text check (as_of ~ '^\d{4}(-\d{2}){0,2}$'),
  checked_at date,
  status public.content_status not null default 'draft',
  unique (entity_id, position)
);

create table public.fact_translations (
  fact_id uuid not null references public.facts on delete cascade,
  locale public.locale not null,
  text text not null check (length(text) between 1 and 140),
  primary key (fact_id, locale)
);

create table public.fact_sources (
  fact_id uuid not null references public.facts on delete cascade,
  source_id uuid not null references public.sources on delete restrict,
  position int not null default 0,
  primary key (fact_id, source_id)
);
create index on public.fact_sources (source_id);

-- Refused everywhere unless the session opts in, which only the local seed file does.
create function private.refuse_preview_content() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_preview and coalesce(current_setting('app.allow_preview', true), '') <> 'on' then
    raise exception 'Unchecked preview cards are not allowed in this database';
  end if;
  return new;
end $$;
create trigger refuse_preview_content before insert or update on public.cards
  for each row execute function private.refuse_preview_content();

-- Row level security. Subqueries below are themselves filtered by these policies,
-- so anything attached to hidden content is hidden with it.
do $$
declare
  t text;
begin
  foreach t in array array[
    'categories', 'category_translations', 'images', 'entities', 'entity_translations', 'entity_links',
    'entity_link_translations', 'cards', 'albums', 'album_translations', 'album_cards', 'sources', 'facts',
    'fact_translations', 'fact_sources'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
end $$;

create policy "published" on public.categories for select to anon, authenticated using (status = 'published');
create policy "published" on public.entities for select to anon, authenticated using (status = 'published');
create policy "published" on public.cards for select to anon, authenticated
  using (status = 'published' and exists (select 1 from public.entities e where e.id = entity_id));
create policy "published" on public.albums for select to anon, authenticated
  using (status = 'published' and exists (select 1 from public.categories c where c.id = category_id));
create policy "published" on public.facts for select to anon, authenticated
  using (status = 'published' and exists (select 1 from public.entities e where e.id = entity_id));

create policy "with parent" on public.category_translations for select to anon, authenticated
  using (exists (select 1 from public.categories c where c.id = category_id));
create policy "with parent" on public.entity_translations for select to anon, authenticated
  using (exists (select 1 from public.entities e where e.id = entity_id));
create policy "with parent" on public.album_translations for select to anon, authenticated
  using (exists (select 1 from public.albums a where a.id = album_id));
create policy "with parent" on public.fact_translations for select to anon, authenticated
  using (exists (select 1 from public.facts f where f.id = fact_id));
create policy "with both ends" on public.entity_links for select to anon, authenticated
  using (
    exists (select 1 from public.entities e where e.id = from_id)
    and exists (select 1 from public.entities e where e.id = to_id)
  );
create policy "with parent" on public.entity_link_translations for select to anon, authenticated
  using (exists (select 1 from public.entity_links l where l.id = link_id));
create policy "with both ends" on public.album_cards for select to anon, authenticated
  using (
    exists (select 1 from public.albums a where a.id = album_id)
    and exists (select 1 from public.cards c where c.id = card_id)
  );
create policy "with card" on public.images for select to anon, authenticated
  using (exists (select 1 from public.cards c where c.image_id = images.id));
create policy "with fact" on public.fact_sources for select to anon, authenticated
  using (exists (select 1 from public.facts f where f.id = fact_id));
create policy "with fact" on public.sources for select to anon, authenticated
  using (exists (select 1 from public.fact_sources fs where fs.source_id = sources.id));

-- Runs with the caller's own rights, so the policies above decide what it can find.
create function public.search_catalogue(term text, in_locale text default 'en')
returns table (type text, slug text, name text, description text, kind public.entity_kind, image text)
language sql stable security invoker set search_path = '' as $$
  with q as (
    select lower(extensions.unaccent('extensions.unaccent', left(trim(term), 60))) as t
  ),
  items as (
    select 'card' as type, e.slug::text as slug, t.name, t.intro as description, e.kind,
      (select i.path from public.cards c join public.images i on i.id = c.image_id
       where c.entity_id = e.id order by c.created_at limit 1) as image
    from public.entities e
    join lateral (
      select * from public.entity_translations x where x.entity_id = e.id and x.locale in (in_locale, 'en')
      order by (x.locale = in_locale) desc limit 1
    ) t on true
    where exists (select 1 from public.cards c where c.entity_id = e.id)
    union all
    select 'album', a.slug::text, t.title, t.description, null, null
    from public.albums a
    join lateral (
      select * from public.album_translations x where x.album_id = a.id and x.locale in (in_locale, 'en')
      order by (x.locale = in_locale) desc limit 1
    ) t on true
  ),
  scored as (
    select items.*,
      case
        when n.name = q.t then 4
        when starts_with(n.name, q.t) then 3
        when position(q.t in n.name) > 0 then 2
        when length(q.t) >= 4 and extensions.similarity(n.name, q.t) >= 0.35 then 1 + extensions.similarity(n.name, q.t)
        when length(q.t) >= 3 and position(q.t in n.description) > 0 then 1
        else 0
      end as score
    from items, q,
      lateral (select lower(extensions.unaccent('extensions.unaccent', items.name)) as name,
                      lower(extensions.unaccent('extensions.unaccent', items.description)) as description) n
    where length(q.t) >= 2
  )
  select type, slug, name, description, kind, image
  from scored where score > 0
  order by score desc, type desc, name
  limit 30
$$;
grant execute on function public.search_catalogue(text, text) to anon, authenticated;
