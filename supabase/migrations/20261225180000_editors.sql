-- The editors' side. Staff work on a copy of each card (card_drafts). Publishing copies it into the
-- public catalogue in one step, so live cards never change half-way and drafts never reach the public tables.
-- Nobody writes to these tables directly: every change goes through a function that checks the rules.

-- The three worlds and six albums of the first release.
insert into public.categories (id, slug, position, status) values
  ('bb152b3c-10ff-4e67-ee91-7023d5be9a7f', 'companies', 0, 'published'),
  ('fa45c87e-84ae-6693-8096-219f1b538dc7', 'countries', 1, 'published'),
  ('50f082b2-f75d-2ff9-bb5c-47b3bcda1c9c', 'languages', 2, 'published');
insert into public.category_translations (category_id, locale, name, description) values
  ('bb152b3c-10ff-4e67-ee91-7023d5be9a7f', 'en', 'Companies and technology', 'Where big ideas started small.'),
  ('fa45c87e-84ae-6693-8096-219f1b538dc7', 'en', 'Countries and places', 'Flags, borders and the landmarks inside them.'),
  ('50f082b2-f75d-2ff9-bb5c-47b3bcda1c9c', 'en', 'Languages and scripts', 'How the world speaks and writes.');
insert into public.albums (id, category_id, slug, accent, position, status) values
  ('7fa3c6d6-5aa0-22ce-9a7b-a262861aafec', 'bb152b3c-10ff-4e67-ee91-7023d5be9a7f', 'technology-giants', 'mint', 0, 'published'),
  ('18e2bb31-0dcc-1518-d949-cd8a6332367a', 'bb152b3c-10ff-4e67-ee91-7023d5be9a7f', 'startup-unicorns', 'sky', 1, 'published'),
  ('3c04c70f-4368-b3b6-1988-f2e1ac81bf8e', 'fa45c87e-84ae-6693-8096-219f1b538dc7', 'countries-of-the-world', 'butter', 2, 'published'),
  ('e27bf76c-ac2a-3a58-b00c-514b7d8a90c7', 'fa45c87e-84ae-6693-8096-219f1b538dc7', 'landmarks', 'rose', 3, 'published'),
  ('6907eaea-1392-1555-4fd1-07a9df7fb746', '50f082b2-f75d-2ff9-bb5c-47b3bcda1c9c', 'languages-of-the-world', 'apricot', 4, 'published'),
  ('20784f0b-8049-29db-11fe-cf63047a091a', '50f082b2-f75d-2ff9-bb5c-47b3bcda1c9c', 'writing-systems', 'butter', 5, 'published');
insert into public.album_translations (album_id, locale, title, description) values
  ('7fa3c6d6-5aa0-22ce-9a7b-a262861aafec', 'en', 'Technology Giants', 'The companies behind the things you use every day.'),
  ('18e2bb31-0dcc-1518-d949-cd8a6332367a', 'en', 'Startup Unicorns', 'Young private companies valued at over a billion dollars.'),
  ('3c04c70f-4368-b3b6-1988-f2e1ac81bf8e', 'en', 'Countries of the World', 'Every one has a story its flag does not tell.'),
  ('e27bf76c-ac2a-3a58-b00c-514b7d8a90c7', 'en', 'Landmarks', 'Places people cross the world to stand in front of.'),
  ('6907eaea-1392-1555-4fd1-07a9df7fb746', 'en', 'Languages of the World', 'Tones, borrowed words and surprising family ties.'),
  ('20784f0b-8049-29db-11fe-cf63047a091a', 'en', 'Writing Systems', 'The many ways people turned sound into marks.');

create type public.staff_role as enum ('editor', 'reviewer', 'admin');

create table public.staff (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  role public.staff_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.card_drafts (
  slug public.slug primary key,
  doc jsonb not null check (jsonb_typeof(doc) = 'object' and length(doc::text) < 40000),
  status public.content_status not null default 'draft',
  version int not null default 1,
  rarity public.rarity,
  ai_assisted boolean not null default false,
  -- Everyone who changed this version. None of them may check its sources or approve it.
  contributors uuid[] not null default '{}',
  review_note text check (length(review_note) <= 1000),
  reviewed_by uuid,
  reviewed_at timestamptz,
  -- The version visitors see, or null if it was never published.
  live_doc jsonb,
  published_at timestamptz,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

create table public.source_checks (
  slug public.slug not null references public.card_drafts on delete cascade,
  fact_key text not null,
  url text not null,
  -- The wording that was checked. If the fact is reworded, the check no longer counts.
  fact_text text not null,
  ok boolean not null,
  note text check (length(note) <= 500),
  checked_by uuid not null,
  checked_at timestamptz not null default now(),
  primary key (slug, fact_key, url)
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_name text,
  kind text not null,
  target text not null,
  action text not null,
  before jsonb,
  after jsonb
);
create index on public.audit_log (kind, target, id desc);

-- Facts keep their identity when a card is published again.
alter table public.facts add column key public.slug not null;
alter table public.facts add unique (entity_id, key);

-- Who is asking ------------------------------------------------------------------------------

-- The caller's role. Null unless they are active staff who passed two-factor sign-in in this session.
create function public.my_staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.staff
  where user_id = auth.uid() and active and auth.jwt() ->> 'aal' = 'aal2'
$$;

create function private.require_staff(minimum public.staff_role) returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if public.my_staff_role() is null or public.my_staff_role() < minimum then
    raise exception 'You do not have permission to do this.' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

-- History ------------------------------------------------------------------------------------

create function private.write_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  old_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  any_row jsonb := coalesce(new_row, old_row);
begin
  insert into public.audit_log (actor_id, actor_name, kind, target, action, before, after)
  values (
    auth.uid(), (select name from public.staff where user_id = auth.uid()), tg_argv[0],
    coalesce(any_row ->> 'slug', any_row ->> 'user_id', any_row ->> 'id'),
    coalesce(nullif(current_setting('app.action', true), ''), lower(tg_op)), old_row, new_row
  );
  return null;
end $$;
create trigger audit after insert or update or delete on public.card_drafts
  for each row execute function private.write_audit('card');
create trigger audit after insert or update or delete on public.source_checks
  for each row execute function private.write_audit('source');
create trigger audit after insert or update or delete on public.staff
  for each row execute function private.write_audit('staff');
create trigger audit after update on public.albums for each row execute function private.write_audit('album');

create function private.refuse_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'The history cannot be changed';
end $$;
create trigger keep_history before update or delete or truncate on public.audit_log
  for each statement execute function private.refuse_change();

-- What still stands between a card and publication ---------------------------------------------

create function private.content_problems(card_slug text) returns setof text
language plpgsql stable set search_path = '' as $$
declare
  d jsonb;
  live jsonb;
  f jsonb;
  s jsonb;
  n int := 0;
  world uuid;
  label text;
begin
  select doc, live_doc into d, live from public.card_drafts where slug = card_slug;
  select category_id into world from public.albums where slug = d ->> 'album';

  if coalesce(length(trim(d ->> 'name')), 0) not between 1 and 40 then return next 'Add a name of up to 40 characters.'; end if;
  if coalesce(length(trim(d ->> 'intro')), 0) not between 1 and 160 then return next 'Add an introduction of up to 160 characters.'; end if;
  if coalesce(d ->> 'kind', '') <> all (enum_range(null::public.entity_kind)::text[]) then return next 'Choose what kind of card this is.'; end if;
  if world is null then return next 'Choose an album.'; end if;
  if live is not null and live ->> 'album' is distinct from d ->> 'album' then
    return next 'A published card cannot move to another album.';
  end if;

  if jsonb_array_length(coalesce(d -> 'facts', '[]')) not between 3 and 5 then return next 'Write three to five facts.'; end if;
  if (select count(*) <> count(distinct x ->> 'key') from jsonb_array_elements(d -> 'facts') x) then
    return next 'Two facts share the same key.';
  end if;
  for f in select * from jsonb_array_elements(coalesce(d -> 'facts', '[]')) loop
    n := n + 1;
    label := format('Fact %s: ', n);
    if coalesce(f ->> 'key', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then return next label || 'its key is missing.'; end if;
    if coalesce(length(trim(f ->> 'text')), 0) not between 1 and 140 then return next label || 'write up to 140 characters.'; end if;
    if f ->> 'asOf' !~ '^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$' then return next label || 'write the date as 2026, 2026-07 or 2026-07-01.'; end if;
    for s in select * from jsonb_array_elements(coalesce(f -> 'sources', '[]')) loop
      if coalesce(s ->> 'url', '') !~ '^https://[^\s/]+\.[^\s]+$' then return next label || 'every source needs a full https:// address.'; end if;
      if s ->> 'url' ~* 'wiki(pedia|wand)|fandom' then return next label || 'use the source behind the wiki, not the wiki.'; end if;
      if coalesce(trim(s ->> 'publisher'), '') = '' then return next label || 'every source needs a publisher.'; end if;
    end loop;
    if not exists (select 1 from jsonb_array_elements(coalesce(f -> 'sources', '[]')) x where (x -> 'primary') = 'true')
      and (select count(distinct lower(trim(x ->> 'publisher'))) from jsonb_array_elements(coalesce(f -> 'sources', '[]')) x) < 2 then
      return next label || 'add one official source, or two from different publishers.';
    end if;
  end loop;

  if coalesce(length(trim(d #>> '{question,text}')), 0) not between 1 and 120 then return next 'Write a question of up to 120 characters.'; end if;
  if (select count(distinct lower(trim(a))) from unnest(array[d #>> '{question,correct}', d #>> '{question,wrong,0}', d #>> '{question,wrong,1}']) a where trim(a) <> '') <> 3 then
    return next 'The question needs one right answer and two different wrong ones.';
  end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(d -> 'facts', '[]')) x where x ->> 'key' = d #>> '{question,factKey}') then
    return next 'Choose the fact that answers the question.';
  end if;

  if (select count(distinct x ->> 'to') from jsonb_array_elements(coalesce(d -> 'links', '[]')) x where x ->> 'to' <> card_slug) < 2
    or jsonb_array_length(coalesce(d -> 'links', '[]')) > 8 then
    return next 'Connect it to between two and eight other cards.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(coalesce(d -> 'links', '[]')) x
    where coalesce(length(trim(x ->> 'note')), 0) not between 1 and 80 or coalesce(x ->> 'to', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or x ->> 'to' = card_slug
  ) or (select count(*) <> count(distinct x ->> 'to') from jsonb_array_elements(d -> 'links') x) then
    return next 'Each connection needs a different card and a reason of up to 80 characters.';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(d -> 'links', '[]')) x
    join public.card_drafts other on other.slug = x ->> 'to'
    join public.albums a on a.slug = other.doc ->> 'album'
    where a.category_id <> world
  ) then
    return next 'Connect it to at least one existing card from another world.';
  end if;

  if coalesce(d #>> '{image,path}', '') !~ '^(/art/[a-z0-9-]+\.svg|[0-9a-f-]{36}\.(webp|png|jpg))$' then return next 'Add an image.'; end if;
  if coalesce(trim(d #>> '{image,credit}'), '') = '' or coalesce(trim(d #>> '{image,licence}'), '') = '' then
    return next 'The image needs a credit and a licence.';
  end if;
end $$;

-- Every fact and source must be confirmed, as currently worded, by someone who did not write this version.
create function private.source_problems(card_slug text) returns setof text
language sql stable set search_path = '' as $$
  select format('Fact %s: %s', f.n, case when c.ok = false then 'a source has a problem: ' else 'nobody has confirmed ' end || (s ->> 'publisher') || '.')
  from public.card_drafts d,
    jsonb_array_elements(d.doc -> 'facts') with ordinality f(fact, n),
    jsonb_array_elements(f.fact -> 'sources') s
    left join lateral (
      select ok from public.source_checks c
      where c.slug = d.slug and c.fact_key = f.fact ->> 'key' and c.url = s ->> 'url'
        and c.fact_text = f.fact ->> 'text' and not c.checked_by = any (d.contributors)
    ) c on true
  where d.slug = card_slug and c.ok is distinct from true
$$;

create function public.card_problems(card_slug text) returns table (stage text, problem text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_staff('editor');
  return query select 'content', p from private.content_problems(card_slug) p
    union all select 'sources', p from private.source_problems(card_slug) p;
end $$;

-- Writing ------------------------------------------------------------------------------------

create function private.lock_card(card_slug text, seen_version int) returns public.card_drafts
language plpgsql set search_path = '' as $$
declare
  card public.card_drafts;
begin
  select * into card from public.card_drafts where slug = card_slug for update;
  if not found then raise exception 'This card does not exist.'; end if;
  if card.version <> seen_version then
    raise exception 'Someone else changed this card while you had it open. Copy your changes, then reload the page.';
  end if;
  return card;
end $$;

-- seen_version 0 creates a new card. Returns the new version.
create function public.save_card(card_slug text, new_doc jsonb, seen_version int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('editor');
  card public.card_drafts;
begin
  if seen_version = 0 then
    perform set_config('app.action', 'created', true);
    insert into public.card_drafts (slug, doc, contributors, updated_by) values (card_slug, new_doc, array[me], me)
      on conflict (slug) do nothing;
    if not found then raise exception 'A card with this address already exists.'; end if;
    return 1;
  end if;

  card := private.lock_card(card_slug, seen_version);
  if card.doc = new_doc and card.status <> 'archived' then return card.version; end if;
  perform set_config('app.action', case when card.status = 'archived' then 'reopened' else 'edited' end, true);
  update public.card_drafts set
    doc = new_doc, status = 'draft', version = version + 1,
    contributors = case when me = any (contributors) then contributors else contributors || me end,
    -- Rarity belongs to a place in an album, so an unpublished card that moves draws again.
    rarity = case when live_doc is null and doc ->> 'album' is distinct from new_doc ->> 'album' then null else rarity end,
    reviewed_by = null, reviewed_at = null, updated_by = me, updated_at = now()
  where slug = card_slug;
  return card.version + 1;
end $$;

-- Adds many new drafts at once and never touches a card that exists. The importer counts as their author.
create function public.import_cards(cards jsonb) returns table (slug text, result text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('editor');
  c jsonb;
begin
  if jsonb_typeof(cards) <> 'array' or jsonb_array_length(cards) > 500 then
    raise exception 'Import a list of up to 500 cards.';
  end if;
  perform set_config('app.action', 'imported', true);
  for c in select * from jsonb_array_elements(cards) loop
    slug := c ->> 'slug';
    begin
      insert into public.card_drafts as d (slug, doc, ai_assisted, contributors, updated_by)
        values (c ->> 'slug', c -> 'doc', coalesce((c ->> 'aiAssisted')::boolean, false), array[me], me)
        on conflict on constraint card_drafts_pkey do nothing;
      result := case when found then 'added' else 'already exists' end;
    exception when check_violation or not_null_violation then
      result := 'not valid';
    end;
    return next;
  end loop;
end $$;

create function public.submit_card(card_slug text, seen_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('editor');
  card public.card_drafts := private.lock_card(card_slug, seen_version);
begin
  if card.status <> 'draft' then raise exception 'Only a draft can be sent for review.'; end if;
  if exists (select 1 from private.content_problems(card_slug)) then
    raise exception 'This card is not complete yet.';
  end if;
  perform set_config('app.action', 'sent for review', true);
  update public.card_drafts set status = 'in_review', review_note = null, updated_by = me, updated_at = now()
  where slug = card_slug;
end $$;

create function private.require_reviewer(card public.card_drafts) returns uuid
language plpgsql stable set search_path = '' as $$
declare
  me uuid := private.require_staff('reviewer');
begin
  if card.status <> 'in_review' then raise exception 'This card is not waiting for review.'; end if;
  if me = any (card.contributors) then
    raise exception 'You wrote or changed this version, so someone else must review it.' using errcode = '42501';
  end if;
  return me;
end $$;

create function public.check_source(card_slug text, seen_version int, in_fact_key text, in_url text, in_ok boolean, in_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  card public.card_drafts := private.lock_card(card_slug, seen_version);
  me uuid := private.require_reviewer(card);
  wording text;
begin
  select f ->> 'text' into wording
  from jsonb_array_elements(card.doc -> 'facts') f, jsonb_array_elements(f -> 'sources') s
  where f ->> 'key' = in_fact_key and s ->> 'url' = in_url limit 1;
  if wording is null or in_ok is null then raise exception 'That source is not on this card.'; end if;
  perform set_config('app.action', case when in_ok then 'confirmed a source' else 'found a problem' end, true);
  insert into public.source_checks (slug, fact_key, url, fact_text, ok, note, checked_by)
  values (card_slug, in_fact_key, in_url, wording, in_ok, nullif(trim(in_note), ''), me)
  on conflict (slug, fact_key, url) do update set
    fact_text = excluded.fact_text, ok = excluded.ok, note = excluded.note, checked_by = excluded.checked_by, checked_at = now();
end $$;

-- 50 places in an album: 22 common, 14 uncommon, 8 rare, 4 epic, 2 legendary. Each card draws one that is
-- still free, so nobody chooses and the finished album always has the planned mix.
create function private.draw_rarity(album_slug text) returns public.rarity
language plpgsql set search_path = '' as $$
declare
  drawn public.rarity;
begin
  perform 1 from public.albums where slug = album_slug for update;
  select p.r into drawn
  from (values ('common'::public.rarity, 22), ('uncommon', 14), ('rare', 8), ('epic', 4), ('legendary', 2)) p(r, places),
    generate_series(1, p.places) place
  where place > (select count(*) from public.card_drafts d where d.doc ->> 'album' = album_slug and d.rarity = p.r)
  order by random() limit 1;
  return coalesce(drawn, 'common');
end $$;

create function public.review_card(card_slug text, seen_version int, approve boolean, note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  card public.card_drafts := private.lock_card(card_slug, seen_version);
  me uuid := private.require_reviewer(card);
begin
  if approve then
    if exists (select 1 from private.content_problems(card_slug)) or exists (select 1 from private.source_problems(card_slug)) then
      raise exception 'Confirm every source before approving.';
    end if;
  elsif coalesce(trim(note), '') = '' then
    raise exception 'Say what needs to change.';
  end if;
  perform set_config('app.action', case when approve then 'approved' else 'sent back' end, true);
  update public.card_drafts set
    status = case when approve then 'approved'::public.content_status else 'draft' end,
    rarity = case when approve then coalesce(rarity, private.draw_rarity(doc ->> 'album')) else rarity end,
    review_note = nullif(trim(note), ''), reviewed_by = me, reviewed_at = now(), updated_by = me, updated_at = now()
  where slug = card_slug;
end $$;

-- Publishing ---------------------------------------------------------------------------------

create function private.write_links(from_slug text, only_to text default null) returns void
language sql set search_path = '' as $$
  with made as (
    insert into public.entity_links (from_id, to_id, position)
    select source.id, target.id, l.n
    from public.card_drafts d
    join public.entities source on source.slug = d.slug,
      jsonb_array_elements(d.live_doc -> 'links') with ordinality l(link, n)
      join public.entities target on target.slug = l.link ->> 'to'
    where d.slug = from_slug and (only_to is null or target.slug = only_to)
    on conflict (from_id, to_id) do nothing
    returning id, from_id, to_id
  )
  insert into public.entity_link_translations (link_id, locale, note)
  select made.id, 'en', l ->> 'note'
  from made
  join public.entities target on target.id = made.to_id
  join public.card_drafts d on d.slug = from_slug,
    jsonb_array_elements(d.live_doc -> 'links') l
  where l ->> 'to' = target.slug
$$;

create function public.publish_card(card_slug text, seen_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('reviewer');
  card public.card_drafts := private.lock_card(card_slug, seen_version);
  d jsonb := card.doc;
  the_entity uuid;
  the_image uuid;
  the_card uuid;
  the_album uuid;
  other text;
begin
  if card.status <> 'approved' then raise exception 'Only an approved card can be published.'; end if;
  if exists (select 1 from private.content_problems(card_slug)) or exists (select 1 from private.source_problems(card_slug)) then
    raise exception 'Something changed since the approval. Send the card back for review.';
  end if;

  insert into public.entities (slug, kind, status) values (card_slug, (d ->> 'kind')::public.entity_kind, 'published')
    on conflict (slug) do update set kind = excluded.kind, status = 'published' returning id into the_entity;
  insert into public.entity_translations (entity_id, locale, name, intro) values (the_entity, 'en', trim(d ->> 'name'), trim(d ->> 'intro'))
    on conflict (entity_id, locale) do update set name = excluded.name, intro = excluded.intro;

  insert into public.images (path, credit, licence) values (d #>> '{image,path}', d #>> '{image,credit}', d #>> '{image,licence}')
    on conflict (path) do update set credit = excluded.credit, licence = excluded.licence returning id into the_image;
  insert into public.cards (entity_id, rarity, image_id, status) values (the_entity, card.rarity, the_image, 'published')
    on conflict (entity_id, edition) do update set rarity = excluded.rarity, image_id = excluded.image_id, status = 'published', is_preview = false
    returning id into the_card;

  -- Locking the album keeps two cards published together from taking the same number.
  select id into the_album from public.albums where slug = d ->> 'album' for update;
  insert into public.album_cards (album_id, card_id, number)
    select the_album, the_card, coalesce(max(number), 0) + 1 from public.album_cards where album_id = the_album
    on conflict (album_id, card_id) do nothing;

  -- Facts keep their row when their key stays, so later slices can refer to them.
  delete from public.facts where entity_id = the_entity and key not in (select f ->> 'key' from jsonb_array_elements(d -> 'facts') f);
  update public.facts set position = -position - 1 where entity_id = the_entity;
  insert into public.facts (entity_id, key, position, as_of, checked_at, status)
    select the_entity, f.fact ->> 'key', f.n, f.fact ->> 'asOf',
      (select min(c.checked_at)::date from public.source_checks c where c.slug = card_slug and c.fact_key = f.fact ->> 'key'
        and c.url in (select s ->> 'url' from jsonb_array_elements(f.fact -> 'sources') s)), 'published'
    from jsonb_array_elements(d -> 'facts') with ordinality f(fact, n)
    on conflict (entity_id, key) do update set position = excluded.position, as_of = excluded.as_of, checked_at = excluded.checked_at, status = 'published';
  insert into public.fact_translations (fact_id, locale, text)
    select facts.id, 'en', trim(f ->> 'text') from jsonb_array_elements(d -> 'facts') f
    join public.facts on facts.entity_id = the_entity and facts.key = f ->> 'key'
    on conflict (fact_id, locale) do update set text = excluded.text;

  insert into public.sources (url, publisher, is_primary, found_at, opened_at)
    select distinct on (s ->> 'url') s ->> 'url', trim(s ->> 'publisher'), coalesce((s ->> 'primary')::boolean, false), current_date,
      (select max(c.checked_at)::date from public.source_checks c where c.url = s ->> 'url' and c.ok)
    from jsonb_array_elements(d -> 'facts') f, jsonb_array_elements(f -> 'sources') s
    on conflict (url) do update set publisher = excluded.publisher, is_primary = excluded.is_primary, opened_at = excluded.opened_at;
  delete from public.fact_sources using public.facts where facts.id = fact_id and facts.entity_id = the_entity;
  insert into public.fact_sources (fact_id, source_id, position)
    select facts.id, sources.id, min(s.n) from jsonb_array_elements(d -> 'facts') f
    join public.facts on facts.entity_id = the_entity and facts.key = f ->> 'key',
      jsonb_array_elements(f -> 'sources') with ordinality s(source, n)
      join public.sources on sources.url = s.source ->> 'url'
    group by facts.id, sources.id;

  perform set_config('app.action', 'published', true);
  update public.card_drafts set status = 'published', live_doc = doc, published_at = now(), contributors = '{}', updated_by = me, updated_at = now()
  where slug = card_slug;

  -- Its own connections, then those of live cards that were waiting for this one.
  delete from public.entity_links where from_id = the_entity;
  perform private.write_links(card_slug);
  for other in select w.slug from public.card_drafts w where w.slug <> card_slug and w.live_doc -> 'links' @> jsonb_build_array(jsonb_build_object('to', card_slug)) loop
    perform private.write_links(other, card_slug);
  end loop;
end $$;

-- Takes a card off the site at once. One person is enough, because hiding a mistake should be fast.
create function public.archive_card(card_slug text, seen_version int, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('reviewer');
  card public.card_drafts := private.lock_card(card_slug, seen_version);
begin
  if card.status = 'archived' then raise exception 'This card is already archived.'; end if;
  if coalesce(trim(reason), '') = '' then raise exception 'Say why you are archiving it.'; end if;
  update public.entities set status = 'archived' where slug = card_slug;
  update public.cards set status = 'archived' from public.entities e where e.id = entity_id and e.slug = card_slug;
  perform set_config('app.action', 'archived', true);
  update public.card_drafts set status = 'archived', review_note = trim(reason), updated_by = me, updated_at = now() where slug = card_slug;
end $$;

create function public.save_album(album_slug text, world_slug text, in_title text, in_description text, in_accent text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  the_album uuid;
  the_world uuid;
begin
  perform private.require_staff('admin');
  select id into the_world from public.categories where slug = world_slug;
  if the_world is null then raise exception 'Choose a world.'; end if;
  perform set_config('app.action', 'edited', true);
  insert into public.albums (slug, category_id, accent, status, position)
    values (album_slug, the_world, in_accent, 'published', (select coalesce(max(position), 0) + 1 from public.albums))
    on conflict (slug) do update set category_id = excluded.category_id, accent = excluded.accent returning id into the_album;
  insert into public.album_translations (album_id, locale, title, description) values (the_album, 'en', trim(in_title), trim(in_description))
    on conflict (album_id, locale) do update set title = excluded.title, description = excluded.description;
end $$;

create function public.set_staff(email text, staff_name text, new_role public.staff_role, is_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('admin');
  person uuid;
begin
  select id into person from auth.users u where lower(u.email) = lower(trim(set_staff.email));
  if person is null then raise exception 'Nobody has an account with that email yet. Create the account in Supabase first.'; end if;
  -- So there is always at least one admin.
  if person = me then raise exception 'You cannot change your own role. Ask another admin.'; end if;
  perform set_config('app.action', case when is_active then 'gave access as ' || new_role else 'removed access' end, true);
  insert into public.staff (user_id, name, role, active) values (person, trim(staff_name), new_role, is_active)
    on conflict (user_id) do update set name = excluded.name, role = excluded.role, active = excluded.active;
end $$;

create function public.change_staff(person uuid, new_role public.staff_role, is_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('admin');
begin
  if person = me then raise exception 'You cannot change your own role. Ask another admin.'; end if;
  perform set_config('app.action', case when is_active then 'gave access as ' || new_role else 'removed access' end, true);
  update public.staff set role = new_role, active = is_active where user_id = person;
end $$;

-- Access -------------------------------------------------------------------------------------

alter table public.staff enable row level security;
alter table public.card_drafts enable row level security;
alter table public.source_checks enable row level security;
alter table public.audit_log enable row level security;
grant select on public.staff, public.card_drafts, public.source_checks, public.audit_log to authenticated;
create policy "staff" on public.staff for select to authenticated using ((select public.my_staff_role()) is not null);
create policy "staff" on public.card_drafts for select to authenticated using ((select public.my_staff_role()) is not null);
create policy "staff" on public.source_checks for select to authenticated using ((select public.my_staff_role()) is not null);
create policy "staff, and admins for people" on public.audit_log for select to authenticated
  using ((select public.my_staff_role()) = 'admin' or (kind <> 'staff' and (select public.my_staff_role()) is not null));

grant execute on function public.my_staff_role(), public.card_problems(text), public.save_card(text, jsonb, int),
  public.import_cards(jsonb), public.submit_card(text, int), public.check_source(text, int, text, text, boolean, text),
  public.review_card(text, int, boolean, text), public.publish_card(text, int), public.archive_card(text, int, text),
  public.save_album(text, text, text, text, text), public.set_staff(text, text, public.staff_role, boolean),
  public.change_staff(uuid, public.staff_role, boolean) to authenticated;

-- Uploaded artwork. Files are public once someone has the address, so addresses are random and cannot be listed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('card-art', 'card-art', true, 2097152, array['image/webp', 'image/png', 'image/jpeg']);
create policy "staff add card art" on storage.objects for insert to authenticated
  with check (bucket_id = 'card-art' and name ~ '^[0-9a-f-]{36}\.(webp|png|jpg)$' and (select public.my_staff_role()) is not null);
create policy "staff see card art" on storage.objects for select to authenticated
  using (bucket_id = 'card-art' and (select public.my_staff_role()) is not null);
