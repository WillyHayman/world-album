-- Collecting: packs, inventory, swaps and album completion.
-- Players have no direct access to any of these tables, not even to read. Everything goes through the four
-- functions at the end, which take the player from the session and never from a parameter.
-- Errors are short codes. The app turns them into sentences in the player's language.

create extension if not exists pg_cron;

-- The rules, as data --------------------------------------------------------------------------

create table public.pack_types (
  code text primary key,
  size int not null check (size between 1 and 10),
  active boolean not null default true
);
insert into public.pack_types (code, size) values ('starter', 5), ('daily', 3);

create table public.rarity_rules (
  rarity public.rarity primary key,
  weight numeric not null check (weight > 0),
  swap_price int not null check (swap_price > 0)
);
insert into public.rarity_rules values ('common', 55, 2), ('uncommon', 25, 3), ('rare', 13, 4), ('epic', 6, 6), ('legendary', 1, 8);

-- An editor can retire a card from packs. Its page stays.
alter table public.cards add column in_packs boolean not null default true;
-- How many cards the finished album has. Until they all exist, nobody can complete it.
alter table public.albums add column size int not null default 50 check (size > 0);

-- What players have ---------------------------------------------------------------------------

create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  age_confirmed_at timestamptz not null default now()
);

create table public.pack_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  pack_type text not null references public.pack_types,
  -- 'starter' or 'daily:2026-12-26'. Unique per player, which is what makes one pack a day true.
  grant_key text not null,
  -- The only day it can be opened, in UTC. Null means any day.
  valid_on date,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  unique (user_id, grant_key)
);

create table public.pack_openings (
  id uuid primary key default gen_random_uuid(),
  grant_id uuid not null unique references public.pack_grants on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  album_id uuid not null references public.albums on delete restrict,
  -- The odds as they were at that moment.
  odds jsonb not null,
  opened_at timestamptz not null default now()
);
create index on public.pack_openings (user_id, opened_at);

create table public.pack_opening_cards (
  opening_id uuid not null references public.pack_openings on delete cascade,
  position int not null,
  card_id uuid not null references public.cards on delete restrict,
  was_new boolean not null,
  primary key (opening_id, position)
);

create table public.user_cards (
  user_id uuid not null references auth.users on delete cascade,
  card_id uuid not null references public.cards on delete restrict,
  quantity int not null check (quantity > 0),
  first_acquired_at timestamptz not null default now(),
  primary key (user_id, card_id)
);
create index on public.user_cards (card_id);

-- Every change to user_cards, so a balance can always be explained or rebuilt.
create table public.card_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  card_id uuid not null references public.cards on delete restrict,
  delta int not null check (delta <> 0),
  reason text not null check (reason in ('pack', 'swap')),
  operation_id uuid not null,
  at timestamptz not null default now()
);
create index on public.card_ledger (user_id, card_id);

create table public.swaps (
  user_id uuid not null references auth.users on delete cascade,
  operation_id uuid not null,
  card_id uuid not null references public.cards on delete restrict,
  spent jsonb not null,
  at timestamptz not null default now(),
  primary key (user_id, operation_id)
);

create table public.album_completions (
  user_id uuid not null references auth.users on delete cascade,
  album_id uuid not null references public.albums on delete restrict,
  operation_id uuid not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, album_id)
);

do $$
declare
  t text;
begin
  foreach t in array array['pack_types', 'rarity_rules', 'profiles', 'pack_grants', 'pack_openings', 'pack_opening_cards',
    'user_cards', 'card_ledger', 'swaps', 'album_completions'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
grant select on public.rarity_rules to anon, authenticated;
create policy "everyone" on public.rarity_rules for select to anon, authenticated using (true);

-- Helpers ------------------------------------------------------------------------------------

create function private.today() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'utc')::date
$$;

-- The signed-in player. Holds a lock until the end of the transaction, so one player's requests happen one at
-- a time: double clicks, two tabs and replays cannot race each other.
create function private.player() returns uuid
language plpgsql set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if not exists (select 1 from auth.users where id = me) then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  return me;
end $$;

-- An unpredictable number from 0 up to, but not including, 1.
create function private.chance() returns double precision
language sql volatile set search_path = '' as $$
  select ('x' || encode(extensions.gen_random_bytes(6), 'hex'))::bit(48)::bigint / 281474976710656.0::double precision
$$;

-- Cards a pack for this album can contain.
create function private.pack_pool(the_album uuid) returns table (card_id uuid, rarity public.rarity)
language sql stable set search_path = '' as $$
  select c.id, c.rarity
  from public.album_cards ac
  join public.albums a on a.id = ac.album_id and a.status = 'published'
  join public.cards c on c.id = ac.card_id and c.status = 'published' and c.in_packs and c.rarity is not null
  join public.entities e on e.id = c.entity_id and e.status = 'published'
  where ac.album_id = the_album
$$;

-- The real odds for an album. A rarity it does not have yet is left out and the others share its chance.
create function private.album_odds(the_album uuid) returns table (rarity public.rarity, percent numeric)
language sql stable set search_path = '' as $$
  select r.rarity, 100 * r.weight / sum(r.weight) over ()
  from public.rarity_rules r
  where r.rarity in (select p.rarity from private.pack_pool(the_album) p)
  order by r.rarity
$$;

create function private.draw_rarity_by_odds(rarities public.rarity[], percents numeric[]) returns public.rarity
language plpgsql volatile set search_path = '' as $$
declare
  roll double precision := private.chance() * 100;
begin
  for i in 1 .. array_length(rarities, 1) loop
    roll := roll - percents[i];
    if roll < 0 then return rarities[i]; end if;
  end loop;
  return rarities[1];
end $$;

-- Adds one card and says whether it was new.
create function private.give_card(player uuid, the_card uuid, why text, operation uuid) returns boolean
language plpgsql set search_path = '' as $$
declare
  now_have int;
begin
  insert into public.user_cards as mine (user_id, card_id, quantity) values (player, the_card, 1)
    on conflict (user_id, card_id) do update set quantity = mine.quantity + 1 returning quantity into now_have;
  insert into public.card_ledger (user_id, card_id, delta, reason, operation_id) values (player, the_card, 1, why, operation);
  return now_have = 1;
end $$;

-- Records every album that the player has just finished. An album counts once all its cards exist, and
-- cards that were archived since are not needed.
create function private.complete_albums(player uuid, operation uuid) returns void
language sql set search_path = '' as $$
  insert into public.album_completions (user_id, album_id, operation_id)
  select player, a.id, operation
  from public.albums a
  join public.album_cards ac on ac.album_id = a.id
  join public.cards c on c.id = ac.card_id
  left join public.user_cards mine on mine.card_id = c.id and mine.user_id = player
  where a.status = 'published'
    and exists (
      select 1 from public.card_ledger l join public.album_cards x on x.card_id = l.card_id
      where l.operation_id = operation and l.user_id = player and x.album_id = a.id
    )
  group by a.id
  having count(*) >= a.size and count(*) filter (where c.status = 'published' and ac.required and mine.card_id is null) = 0
  on conflict (user_id, album_id) do nothing
$$;

create function private.card_json(the_card uuid, in_locale text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'slug', e.slug, 'name', t.name, 'kind', e.kind, 'rarity', c.rarity, 'image', i.path)
  from public.cards c
  join public.entities e on e.id = c.entity_id
  join public.images i on i.id = c.image_id
  join lateral (
    select x.name from public.entity_translations x where x.entity_id = e.id and x.locale in (in_locale, 'en')
    order by (x.locale = in_locale) desc limit 1
  ) t on true
  where c.id = the_card
$$;

create function private.completed_json(player uuid, operation uuid, in_locale text) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', a.slug, 'title', t.title)), '[]')
  from public.album_completions done
  join public.albums a on a.id = done.album_id
  join lateral (
    select x.title from public.album_translations x where x.album_id = a.id and x.locale in (in_locale, 'en')
    order by (x.locale = in_locale) desc limit 1
  ) t on true
  where done.user_id = player and done.operation_id = operation
$$;

-- What the app can call ------------------------------------------------------------------------

create function public.pack_odds() returns table (album text, rarity public.rarity, percent numeric)
language sql stable security definer set search_path = '' as $$
  select a.slug, o.rarity, round(o.percent, 2) from public.albums a, private.album_odds(a.id) o
  where a.status = 'published' order by a.position, o.rarity
$$;

-- Everything the app needs to know about the player. Asking for it also hands out today's pack.
create function public.my_state(in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
begin
  insert into public.pack_grants (user_id, pack_type, grant_key, valid_on)
  select me, code, key, day
  from (values ('starter', 'starter', null), ('daily', 'daily:' || private.today(), private.today())) g(code, key, day)
  join public.pack_types using (code)
  where active
  on conflict (user_id, grant_key) do nothing;

  return jsonb_build_object(
    'guest', (select is_anonymous from auth.users where id = me),
    'ageConfirmed', exists (select 1 from public.profiles where user_id = me),
    'nextPackAt', to_char(private.today() + 1, 'YYYY-MM-DD"T00:00:00Z"'),
    'packs', (
      select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'type', g.pack_type, 'size', p.size) order by g.valid_on nulls first), '[]')
      from public.pack_grants g join public.pack_types p on p.code = g.pack_type
      where g.user_id = me and g.opened_at is null and (g.valid_on is null or g.valid_on = private.today())
    ),
    'cards', (
      select coalesce(jsonb_agg(private.card_json(mine.card_id, in_locale) || jsonb_build_object(
        'quantity', mine.quantity,
        'archived', c.status <> 'published',
        'albums', (select coalesce(jsonb_agg(a.slug), '[]') from public.album_cards ac join public.albums a on a.id = ac.album_id where ac.card_id = c.id)
      ) order by mine.first_acquired_at desc, c.id), '[]')
      from public.user_cards mine join public.cards c on c.id = mine.card_id where mine.user_id = me
    ),
    'completed', (
      select coalesce(jsonb_agg(a.slug), '[]') from public.album_completions d join public.albums a on a.id = d.album_id where d.user_id = me
    )
  );
end $$;

create function public.confirm_age() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
begin
  insert into public.profiles (user_id) values (me) on conflict do nothing;
end $$;

-- Opening the same pack again returns the same cards, so a lost answer can simply be asked for again.
create function public.open_pack(grant_id uuid, album_slug text, in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
  pack public.pack_grants;
  opening uuid;
  the_album uuid;
  rarities public.rarity[];
  percents numeric[];
  pool uuid[];
  drawn public.rarity;
  picked uuid;
begin
  select * into pack from public.pack_grants g where g.id = open_pack.grant_id and g.user_id = me;
  if not found then raise exception 'pack_not_found'; end if;

  if pack.opened_at is null then
    if pack.valid_on < private.today() then raise exception 'pack_expired'; end if;
    -- Guests may try the game. An account needs its age confirmation.
    if not exists (select 1 from auth.users u where u.id = me and u.is_anonymous)
      and not exists (select 1 from public.profiles p where p.user_id = me) then
      raise exception 'age_not_confirmed';
    end if;
    select a.id into the_album from public.albums a where a.slug = album_slug and a.status = 'published';
    select array_agg(o.rarity), array_agg(o.percent) into rarities, percents from private.album_odds(the_album) o;
    if rarities is null then raise exception 'album_not_available'; end if;

    insert into public.pack_openings (grant_id, user_id, album_id, odds)
      select pack.id, me, the_album, jsonb_object_agg(o.rarity, round(o.percent, 4)) from private.album_odds(the_album) o
      returning id into opening;
    for n in 1 .. (select size from public.pack_types where code = pack.pack_type) loop
      drawn := private.draw_rarity_by_odds(rarities, percents);
      select array_agg(p.card_id order by p.card_id) into pool from private.pack_pool(the_album) p where p.rarity = drawn;
      picked := pool[1 + floor(private.chance() * array_length(pool, 1))::int];
      insert into public.pack_opening_cards values (opening, n, picked, private.give_card(me, picked, 'pack', opening));
    end loop;
    update public.pack_grants set opened_at = now() where id = pack.id;
    perform private.complete_albums(me, opening);
  else
    select o.id into opening from public.pack_openings o where o.grant_id = pack.id;
  end if;

  return jsonb_build_object(
    'cards', (select jsonb_agg(private.card_json(c.card_id, in_locale) || jsonb_build_object('isNew', c.was_new) order by c.position)
              from public.pack_opening_cards c where c.opening_id = opening),
    'completed', private.completed_json(me, opening, in_locale)
  );
end $$;

-- Trades duplicates for one chosen card the player does not have. spend is {"card id": how many}.
-- The app picks operation_id once per attempt, so a retry cannot pay twice.
create function public.swap_cards(operation_id uuid, wanted uuid, spend jsonb, in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
  price int;
  item record;
  total int := 0;
begin
  if not exists (select 1 from public.swaps s where s.user_id = me and s.operation_id = swap_cards.operation_id) then
    select r.swap_price into price
    from public.cards c join public.rarity_rules r on r.rarity = c.rarity
    where c.id = wanted and exists (
      select 1 from public.album_cards ac, private.pack_pool(ac.album_id) p where ac.card_id = wanted and p.card_id = wanted
    );
    if price is null then raise exception 'card_not_available'; end if;
    if exists (select 1 from public.user_cards where user_id = me and card_id = wanted) then raise exception 'already_owned'; end if;
    if jsonb_typeof(spend) is distinct from 'object' then raise exception 'wrong_price'; end if;

    for item in select key::uuid as card, value as amount from jsonb_each(spend) loop
      if jsonb_typeof(item.amount) <> 'number' or item.amount::numeric not between 1 and 100 or item.amount::numeric % 1 <> 0 then
        raise exception 'wrong_price';
      end if;
      -- One copy always stays.
      update public.user_cards set quantity = quantity - item.amount::int
        where user_id = me and card_id = item.card and quantity > item.amount::int;
      if not found then raise exception 'not_a_duplicate'; end if;
      insert into public.card_ledger (user_id, card_id, delta, reason, operation_id)
        values (me, item.card, -item.amount::int, 'swap', swap_cards.operation_id);
      total := total + item.amount::int;
    end loop;
    if total <> price then raise exception 'wrong_price'; end if;

    perform private.give_card(me, wanted, 'swap', swap_cards.operation_id);
    insert into public.swaps (user_id, operation_id, card_id, spent) values (me, swap_cards.operation_id, wanted, spend);
    perform private.complete_albums(me, swap_cards.operation_id);
  end if;
  return jsonb_build_object('completed', private.completed_json(me, swap_cards.operation_id, in_locale));
end $$;

grant execute on function public.pack_odds() to anon, authenticated;
grant execute on function public.my_state(text), public.confirm_age(), public.open_pack(uuid, text, text),
  public.swap_cards(uuid, uuid, jsonb, text) to authenticated;

-- Guests who stop playing -----------------------------------------------------------------------

create function private.delete_unused_guests() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users u
  where u.is_anonymous and u.created_at < now() - interval '30 days'
    and not exists (select 1 from public.pack_openings o where o.user_id = u.id and o.opened_at > now() - interval '30 days')
$$;
select cron.schedule('delete unused guests', '17 3 * * *', 'select private.delete_unused_guests()');

-- Who can create an account ----------------------------------------------------------------------

-- Supabase Auth asks this before it creates a user. The public can only create guests, and a guest becomes an
-- account by confirming an email. Otherwise anyone could register somebody else's address with a password of
-- their own and wait for that person to be given access.
create function private.before_user_created(event jsonb) returns jsonb
language sql stable set search_path = '' as $$
  select case when (event #>> '{user,is_anonymous}')::boolean then '{}'::jsonb
    else '{"error": {"http_code": 403, "message": "Start as a guest, then add your email."}}' end
$$;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.before_user_created(jsonb) to supabase_auth_admin;

-- As before, but the account must have confirmed its email.
create or replace function public.set_staff(email text, staff_name text, new_role public.staff_role, is_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('admin');
  person uuid;
begin
  select id into person from auth.users u where lower(u.email) = lower(trim(set_staff.email)) and u.email_confirmed_at is not null;
  if person is null then raise exception 'Nobody has a confirmed account with that email yet. Create the account in Supabase first.'; end if;
  -- So there is always at least one admin.
  if person = me then raise exception 'You cannot change your own role. Ask another admin.'; end if;
  perform set_config('app.action', case when is_active then 'gave access as ' || new_role else 'removed access' end, true);
  insert into public.staff (user_id, name, role, active) values (person, trim(staff_name), new_role, is_active)
    on conflict (user_id) do update set name = excluded.name, role = excluded.role, active = excluded.active;
end $$;
