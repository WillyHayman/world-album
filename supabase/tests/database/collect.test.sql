-- One grant is one pack, balances always add up, and players can only reach what is theirs.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(53);

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000010' || who, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true)
$$;
create function pg_temp.pack(kind text) returns uuid language sql as $$
  select (p ->> 'id')::uuid from jsonb_array_elements(my_state() -> 'packs') p where p ->> 'type' = kind
$$;
create function pg_temp.card(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-0000000d' || lpad(n::text, 4, '0'))::uuid $$;
grant execute on function pg_temp.act_as(text), pg_temp.pack(text), pg_temp.card(int) to authenticated;

-- 1 and 2 are guests, 3 has an account, 4 is an old guest, 5 an old guest who still plays.
insert into auth.users (id, is_anonymous, created_at) select ('00000000-0000-0000-0000-00000000010' || n)::uuid, n <> 3, case when n in (4, 5) then now() - interval '40 days' else now() end from generate_series(1, 5) n;

-- 't-full' has ten cards of every rarity and is complete. 't-small' shares card 1, has only commons and misses cards.
insert into albums (slug, category_id, accent, status, size) select s, (select id from categories limit 1), 'sky', st::content_status, n from (values ('t-full', 'published', 10), ('t-small', 'published', 50), ('t-hidden', 'draft', 5), ('t-empty', 'published', 5)) v(s, st, n);
insert into album_translations select id, 'en', slug, '' from albums where slug like 't-%';
insert into images (path, credit, licence) values ('/t-collect.svg', 'x', 'x');
insert into entities (id, slug, kind, status) select pg_temp.card(n), 't-card-' || n, 'country', 'published' from generate_series(1, 12) n;
insert into entity_translations select id, 'en', slug, 'x' from entities where slug like 't-card-%';
insert into cards (id, entity_id, rarity, image_id, status, in_packs) select pg_temp.card(n), pg_temp.card(n), (enum_range(null::rarity))[1 + (n - 1) % 5], (select id from images where path = '/t-collect.svg'), case n when 11 then 'archived' else 'published' end::content_status, n <> 12 from generate_series(1, 12) n;
insert into album_cards (album_id, card_id, number) select a.id, pg_temp.card(n), n from albums a, generate_series(1, 10) n where a.slug = 't-full';
insert into album_cards (album_id, card_id, number) select a.id, pg_temp.card(n), n from albums a, unnest(array[1, 6, 11, 12]) n where a.slug = 't-small';

-- Odds
select results_eq($$ select percent from pack_odds() where album = 't-full' $$, array[55, 25, 13, 6, 1]::numeric[], 'a full album has the published odds');
select results_eq($$ select rarity::text || percent from pack_odds() where album = 't-small' $$, array['common100.00'], 'missing rarities are left out, and so are archived and retired cards');
select is_empty($$ select 1 from pack_odds() where album in ('t-hidden', 't-empty') $$, 'no odds for hidden or empty albums');
create temp table draws as select private.draw_rarity_by_odds(enum_range(null::rarity), array[55, 25, 13, 6, 1]) r from generate_series(1, 100000);
select is_empty($$ select 1 from rarity_rules left join (select r, count(*) / 1000.0 as pct from draws group by r) d on d.r = rarity where abs(coalesce(pct, 0) - weight) > 0.7 $$, '100,000 draws match the published odds');

-- No direct access
select pg_temp.act_as('1');
select throws_ok('select * from ' || t, '42501', null, 'players cannot read ' || t) from unnest(array['user_cards', 'pack_grants', 'pack_openings', 'card_ledger', 'profiles', 'album_completions', 'swaps']) t;
select throws_ok($$ insert into user_cards values (auth.uid(), pg_temp.card(5), 1) $$, '42501', null, 'players cannot give themselves cards');
select throws_ok($$ insert into pack_grants (user_id, pack_type, grant_key) values (auth.uid(), 'starter', 'free') $$, '42501', null, 'or packs');
select throws_ok($$ update rarity_rules set weight = 100 where rarity = 'legendary' $$, '42501', null, 'or change the odds');
select throws_ok($$ select private.give_card(auth.uid(), pg_temp.card(5), 'pack', gen_random_uuid()) $$, '42501', null, 'or call the inner functions');

-- Opening
select is(jsonb_array_length(my_state() -> 'packs'), 2, 'a new player has a starter pack and a daily pack');
select is(jsonb_array_length(my_state() -> 'packs'), 2, 'and asking again gives no more');
select throws_ok($$ select open_pack(pg_temp.pack('starter'), 't-hidden') $$, 'P0001', 'album_not_available', 'hidden albums cannot be opened');
select throws_ok($$ select open_pack(pg_temp.pack('starter'), 't-empty') $$, 'P0001', 'album_not_available', 'nor empty ones');
create temp table opened as select pg_temp.pack('starter') as id, null::jsonb as first;
update opened set first = open_pack(id, 't-full');
select is((select jsonb_array_length(first -> 'cards') from opened), 5, 'the starter pack has five cards');
select is(open_pack(id, 't-small'), first, 'opening it again gives the same cards, whatever album is asked for') from opened;
select is((select sum((c ->> 'quantity')::int)::int from jsonb_array_elements(my_state() -> 'cards') c), 5, 'and adds nothing');
select is((select count(*) from jsonb_array_elements((select first from opened) -> 'cards') c where (c ->> 'isNew')::boolean), (select count(*) from jsonb_array_elements(my_state() -> 'cards')), '"new" is marked once per different card');
select is(jsonb_array_length(my_state() -> 'packs'), 1, 'the opened pack is gone');
grant select on opened to authenticated;

-- 300 starter packs from t-full, which has two cards of each rarity, so a third of one rarity must repeat.
select set_config('role', 'postgres', true);
insert into auth.users (id, is_anonymous) select ('00000000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'))::uuid, true from generate_series(1, 300) n;
do $$ begin
  for n in 1 .. 300 loop
    perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'), 'role', 'authenticated')::text, true);
    perform open_pack((select (p ->> 'id')::uuid from jsonb_array_elements(my_state() -> 'packs') p where p ->> 'type' = 'starter'), 't-full');
  end loop;
end $$;
create temp table many as
  select o.id, c.rarity, count(*) as drawn, count(distinct x.card_id) as different
  from pack_openings o join pack_opening_cards x on x.opening_id = o.id join cards c on c.id = x.card_id
  where o.user_id::text like '%0000000f____' group by 1, 2;
select is((select sum(drawn) from many), 1500::numeric, '300 more starter packs are opened');
select is_empty('select 1 from many where different <> least(drawn, 2)', 'a card repeats in a pack only when its rarity has no other left');

select pg_temp.act_as('2');
select throws_ok(format('select open_pack(%L, %L)', id, 't-full'), 'P0001', 'pack_not_found', 'nobody can open or see someone else''s pack') from opened;
select is(jsonb_array_length(my_state() -> 'cards'), 0, 'or their cards');

-- Days
reset role;
insert into pack_grants (user_id, pack_type, grant_key, valid_on) values ('00000000-0000-0000-0000-000000000102', 'daily', 'daily:old', private.today() - 1);
select pg_temp.act_as('2');
select is(jsonb_array_length(my_state() -> 'packs'), 2, 'yesterday''s pack does not pile up');
reset role;
select set_config('t.old', (select id::text from pack_grants where grant_key = 'daily:old'), true);
select pg_temp.act_as('2');
select throws_ok($$ select open_pack(current_setting('t.old')::uuid, 't-full') $$, 'P0001', 'pack_expired', 'and cannot be opened');

-- Age
select pg_temp.act_as('3');
select throws_ok($$ select open_pack(pg_temp.pack('daily'), 't-full') $$, 'P0001', 'age_not_confirmed', 'an account needs its age confirmed');
select confirm_age();
select lives_ok($$ select open_pack(pg_temp.pack('daily'), 't-full') $$, 'and can then play');

-- Swaps. Player 2 gets four of card 1 and one of card 2.
reset role;
insert into user_cards (user_id, card_id, quantity) values ('00000000-0000-0000-0000-000000000102', pg_temp.card(1), 4), ('00000000-0000-0000-0000-000000000102', pg_temp.card(2), 1);
insert into card_ledger (user_id, card_id, delta, reason, operation_id) values ('00000000-0000-0000-0000-000000000102', pg_temp.card(1), 4, 'pack', gen_random_uuid()), ('00000000-0000-0000-0000-000000000102', pg_temp.card(2), 1, 'pack', gen_random_uuid());
select pg_temp.act_as('2');
create function pg_temp.swap(op int, wanted int, spend jsonb) returns jsonb language sql as $$ select swap_cards(pg_temp.card(9000 + op), pg_temp.card(wanted), spend) $$;
grant execute on function pg_temp.swap(int, int, jsonb) to authenticated;
select throws_ok($$ select pg_temp.swap(1, 6, jsonb_build_object(pg_temp.card(1), 1)) $$, 'P0001', 'wrong_price', 'paying too little is refused');
select throws_ok($$ select pg_temp.swap(1, 6, jsonb_build_object(pg_temp.card(1), 3)) $$, 'P0001', 'wrong_price', 'so is paying too much');
select throws_ok($$ select pg_temp.swap(1, 6, jsonb_build_object(pg_temp.card(1), 4, pg_temp.card(2), -2)) $$, 'P0001', null, 'negative payments are refused');
select throws_ok($$ select pg_temp.swap(1, 6, jsonb_build_object(pg_temp.card(1), 1, pg_temp.card(2), 1)) $$, 'P0001', 'not_a_duplicate', 'the last copy cannot be spent');
select throws_ok($$ select pg_temp.swap(1, 2, jsonb_build_object(pg_temp.card(1), 3)) $$, 'P0001', 'already_owned', 'only missing cards can be chosen');
select throws_ok($$ select pg_temp.swap(1, 11, jsonb_build_object(pg_temp.card(1), 2)) $$, 'P0001', 'card_not_available', 'not archived ones');
select throws_ok($$ select pg_temp.swap(1, 12, jsonb_build_object(pg_temp.card(1), 3)) $$, 'P0001', 'card_not_available', 'nor retired ones');
select lives_ok($$ select pg_temp.swap(1, 6, jsonb_build_object(pg_temp.card(1), 2)) $$, 'two duplicates buy a common card');
select lives_ok($$ select pg_temp.swap(1, 6, jsonb_build_object(pg_temp.card(1), 2)) $$, 'repeating the request succeeds');
select is((select (c ->> 'quantity')::int from jsonb_array_elements(my_state() -> 'cards') c where c ->> 'slug' = 't-card-1'), 2, 'but is paid for once');

-- Completion
reset role;
insert into user_cards (user_id, card_id, quantity) select '00000000-0000-0000-0000-000000000102', pg_temp.card(n), 1 from unnest(array[3, 4, 5, 8, 9, 10]) n;
insert into card_ledger (user_id, card_id, delta, reason, operation_id) select '00000000-0000-0000-0000-000000000102', pg_temp.card(n), 1, 'pack', gen_random_uuid() from unnest(array[3, 4, 5, 8, 9, 10]) n;
update user_cards set quantity = 4 where user_id = '00000000-0000-0000-0000-000000000102' and card_id = pg_temp.card(1);
insert into card_ledger (user_id, card_id, delta, reason, operation_id) values ('00000000-0000-0000-0000-000000000102', pg_temp.card(1), 2, 'pack', gen_random_uuid());
select pg_temp.act_as('2');
select is(my_state() -> 'completed', '[]', 'nine of ten cards is not a full album');
select is(pg_temp.swap(2, 7, jsonb_build_object(pg_temp.card(1), 3)) #>> '{completed,0,slug}', 't-full', 'the last card completes it, by swap as well');
select is(pg_temp.swap(2, 7, jsonb_build_object(pg_temp.card(1), 3)) #>> '{completed,0,slug}', 't-full', 'a retry reports it again');
select is(my_state() -> 'completed', '["t-full"]', 'it is recorded once, and an album that still misses cards is not');

-- Balances after two hundred more packs
reset role;
insert into pack_grants (user_id, pack_type, grant_key) select '00000000-0000-0000-0000-000000000102', 'daily', 'extra:' || n from generate_series(1, 200) n;
-- Far more than a person could open in a minute.
update private.player_pace set calls = -1000 where user_id = '00000000-0000-0000-0000-000000000102';
select set_config('t.ids', (select string_agg(id::text, ',') from pack_grants where grant_key like 'extra:%'), true);
select pg_temp.act_as('2');
do $$ declare g text; begin foreach g in array string_to_array(current_setting('t.ids'), ',') loop perform open_pack(g::uuid, case when random() < 0.5 then 't-full' else 't-small' end); end loop; end $$;
reset role;
select is_empty($$ select 1 from user_cards c full join (select user_id, card_id, sum(delta) as total from card_ledger group by 1, 2) l using (user_id, card_id) where c.quantity is distinct from l.total and user_id::text like '00000000-0000-0000-0000-00000000010%' $$, 'the ledger explains every card');
select is_empty($$ select 1 from pack_opening_cards where card_id in (pg_temp.card(11), pg_temp.card(12)) $$, 'archived and retired cards never came out of a pack');

-- Accounts
select is(private.before_user_created('{"user": {"is_anonymous": true}}'), '{}', 'anyone can start as a guest');
select ok(private.before_user_created('{"user": {"is_anonymous": false, "email": "a@b.test"}}') ? 'error', 'but not register an address directly');
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.card(9101), 't-admin@example.test', now()), (pg_temp.card(9102), 't-new@example.test', null);
insert into staff (user_id, name, role) values (pg_temp.card(9101), 'T', 'admin');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.card(9101), 'role', 'authenticated', 'aal', 'aal2')::text, true);
select throws_like($$ select set_staff('t-new@example.test', 'New', 'editor', true) $$, '%confirmed account%', 'an unconfirmed address cannot become staff');
update auth.users set email_confirmed_at = now() where id = pg_temp.card(9102);
select lives_ok($$ select set_staff('t-new@example.test', 'New', 'editor', true) $$, 'a confirmed one can');

-- Guests who left
insert into pack_grants (id, user_id, pack_type, grant_key) values (pg_temp.card(8001), '00000000-0000-0000-0000-000000000105', 'daily', 'x');
insert into pack_openings (grant_id, user_id, album_id, odds) select pg_temp.card(8001), '00000000-0000-0000-0000-000000000105', id, '{}' from albums where slug = 't-full';
select private.delete_unused_guests();
select results_eq($$ select right(id::text, 1) from auth.users where id::text like '00000000-0000-0000-0000-00000000010%' order by 1 $$, array['1', '2', '3', '5'], 'only guests unused for 30 days are deleted');

select * from finish();
rollback;
