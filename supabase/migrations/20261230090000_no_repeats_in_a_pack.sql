-- A card appears only once in a pack. The rarity is still drawn first, so the published odds stay exact.
-- Only when a pack has already used every card of the drawn rarity can one of them come again.
create or replace function private.open_pack(grant_id uuid, album_slug text, in_locale text default 'en') returns jsonb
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
      select array_agg(p.card_id order by p.card_id) into pool from private.pack_pool(the_album) p
        where p.rarity = drawn and p.card_id not in (select c.card_id from public.pack_opening_cards c where c.opening_id = opening);
      if pool is null then
        select array_agg(p.card_id order by p.card_id) into pool from private.pack_pool(the_album) p where p.rarity = drawn;
      end if;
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
