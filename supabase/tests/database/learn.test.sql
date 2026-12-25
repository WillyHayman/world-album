-- Answers stay secret, rewards are paid once, and three right answers a day earn one pack.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(45);

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000020' || who, 'role', 'authenticated')::text, true), set_config('role', 'authenticated', true)
$$;
create function pg_temp.e(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-0000000e' || lpad(n::text, 4, '0'))::uuid $$;
create function pg_temp.q(n int) returns uuid language sql stable as $$ select id from questions where entity_id = pg_temp.e(n) $$;
create function pg_temp.answer(n int, a text) returns jsonb language sql as $$ select answer_question(pg_temp.q(n), a) $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, is_anonymous) select ('00000000-0000-0000-0000-00000000020' || n)::uuid, true from generate_series(1, 3) n;

-- Six cards in three worlds, two in each. 't-learn-1' holds cards 1 and 2 and is full with those.
insert into categories (slug) select 't-world-' || n from generate_series(1, 3) n;
insert into albums (slug, category_id, accent, status, size, position) select 't-learn-' || n, (select id from categories where slug = 't-world-' || n), 'sky', 'published', case n when 1 then 2 else 50 end, n from generate_series(1, 3) n;
insert into album_translations select id, 'en', slug, '' from albums where slug like 't-learn-%';
insert into images (path, credit, licence) values ('/t-learn.svg', 'x', 'x');
insert into entities (id, slug, kind, status) select pg_temp.e(n), 't-learn-' || n, 'country', case n when 7 then 'archived' else 'published' end::content_status from generate_series(1, 7) n;
insert into entity_translations select id, 'en', slug, 'x' from entities where slug like 't-learn-%';
insert into cards (id, entity_id, rarity, image_id, status) select pg_temp.e(n), pg_temp.e(n), 'common', (select id from images where path = '/t-learn.svg'), 'published' from generate_series(1, 7) n;
insert into album_cards (album_id, card_id, number) select (select id from albums where slug = 't-learn-' || (n + 1) / 2), pg_temp.e(n), n from generate_series(1, 6) n;
insert into facts (entity_id, key, position, status) select pg_temp.e(n), 'f', 1, 'published' from generate_series(1, 7) n;
insert into fact_translations select id, 'en', 'Because of this.' from facts where entity_id in (select pg_temp.e(n) from generate_series(1, 7) n);
insert into entity_links (from_id, to_id, position) values (pg_temp.e(1), pg_temp.e(2), 1), (pg_temp.e(1), pg_temp.e(3), 2), (pg_temp.e(3), pg_temp.e(1), 1);
insert into card_drafts (slug, doc, live_doc) select 't-learn-' || n, d, d from generate_series(1, 7) n, lateral (select '{"question": {"factKey": "f", "text": "Which?", "correct": "B right", "wrong": ["C", "A"]}}'::jsonb) x(d);

-- Questions
select results_eq($$ select options from question_translations where question_id = pg_temp.q(1) $$, $$ values (array['A', 'B right', 'C']) $$, 'publishing a card writes its question, in alphabetical order');
select is((select correct from private.question_answers where question_id = pg_temp.q(1)), 2, 'and keeps the answer apart');
select isnt((select fact_id from questions where id = pg_temp.q(1)), null, 'with the fact behind it');
select set_config('t.q', pg_temp.q(1)::text, true);
update card_drafts set live_doc = jsonb_set(live_doc, '{question,correct}', '"Z right"') where slug = 't-learn-1';
select is((select correct from private.question_answers where question_id = pg_temp.q(1)), 3, 'a changed answer is updated');
select is(pg_temp.q(1)::text, current_setting('t.q'), 'on the same question, so progress survives');
update card_drafts set live_doc = doc where slug = 't-learn-1';

set local role anon;
select is((select count(*)::int from questions where entity_id in (pg_temp.e(1), pg_temp.e(7))), 1, 'visitors can read questions of published cards only');
select throws_ok('select * from private.question_answers', '42501', null, 'but no answers');
select throws_ok($$ select answer_question(gen_random_uuid(), 'x') $$, '42501', null, 'and cannot answer');
reset role;

-- Player 1 has cards 1 to 6 except 2.
insert into user_cards (user_id, card_id, quantity) select '00000000-0000-0000-0000-000000000201', pg_temp.e(n), 1 from unnest(array[1, 3, 4, 5, 6]) n;
select pg_temp.act_as('1');
select throws_ok('select * from private.question_answers', '42501', null, 'players cannot read answers either');
select throws_ok('select * from ' || t, '42501', null, 'players cannot read ' || t) from unnest(array['card_progress', 'question_attempts', 'xp_ledger', 'user_achievements']) t;
select throws_ok($$ insert into xp_ledger values (auth.uid(), 'album', gen_random_uuid(), 9999, gen_random_uuid()) $$, '42501', null, 'or give themselves XP');
select throws_ok($$ insert into user_achievements values (auth.uid(), 'album_worlds', gen_random_uuid()) $$, '42501', null, 'or achievements');
select throws_ok($$ select private.add_xp(auth.uid(), 'album', gen_random_uuid(), gen_random_uuid()) $$, '42501', null, 'or call the inner functions');
select throws_ok($$ select private.open_pack(gen_random_uuid(), 'x', 'en') $$, '42501', null, 'including the old way to open packs');

-- Stages
select is((visit_card('t-learn-2') ->> 'xp')::int, 0, 'reading a card you do not have earns nothing');
select is(my_state() #>> '{stages,t-learn-2}', 'discovered', 'but it is discovered');
select is((visit_card('t-learn-1') ->> 'xp')::int, 5, 'exploring your own card earns 5');
select is((visit_card('t-learn-1') ->> 'xp')::int, 0, 'once');
select is(my_state() #>> '{stages,t-learn-1}', 'explored', 'and it is explored');
select throws_ok($$ select visit_card('t-learn-7') $$, 'P0001', 'card_not_available', 'archived cards are not there');

-- Answering
select throws_ok($$ select pg_temp.answer(2, 'B right') $$, 'P0001', 'card_not_owned', 'only cards you own can be mastered');
select throws_ok($$ select pg_temp.answer(1, 'An old option') $$, 'P0001', 'question_changed', 'an option that no longer exists is not a wrong answer');
select is(pg_temp.answer(1, 'A'), '{"correct": false}', 'a wrong answer says nothing else');
select is((my_state() ->> 'xp')::int, 5, 'and costs nothing');
select set_config('t.first', pg_temp.answer(1, 'B right')::text, true);
select is((current_setting('t.first')::jsonb #>> '{rewards,xp}')::int, 20, 'mastering earns 20');
select is(current_setting('t.first')::jsonb ->> 'fact', 'Because of this.', 'and shows the fact');
select is(pg_temp.answer(1, 'B right')::text, current_setting('t.first'), 'a repeated request gets the same answer');
select is((my_state() ->> 'xp')::int, 25, 'and is paid once');
select is(pg_temp.answer(3, 'B right') #>> '{rewards,xp}', '25', 'answering before reading counts as exploring too');
select is(pg_temp.answer(3, 'B right') #> '{rewards,achievements}', '["first_bridge"]', 'two connected cards from different worlds are a bridge, counted once for both directions');

-- The learning pack
select is(my_state() ->> 'learningPackToday', 'false', 'two right answers are not enough');
select pg_temp.answer(4, 'B right');
select is((select string_agg(p ->> 'type', ',') from jsonb_array_elements(my_state() -> 'packs') p), 'starter,daily,learning', 'the third earns a learning pack, which waits behind the daily one');
select pg_temp.answer(5, 'B right');
select pg_temp.answer(6, 'B right');
select is((select count(*)::int from jsonb_array_elements(my_state() -> 'packs') p where p ->> 'type' = 'learning'), 1, 'one a day at most');
select is((select a ->> 'unlocked' from jsonb_array_elements(my_state() -> 'achievements') a where a ->> 'code' = 'three_worlds_mastered'), 'true', 'mastering in three worlds is an achievement');
reset role;
update question_attempts set day = day - 1 where user_id = '00000000-0000-0000-0000-000000000201';
update pack_grants set grant_key = 'learning:before', created_at = now() - interval '1 day' where user_id = '00000000-0000-0000-0000-000000000201' and pack_type = 'learning';
select pg_temp.act_as('1');
select is(my_state() ->> 'rightToday', '0', 'a new day starts from zero');
select is((select count(*)::int from jsonb_array_elements(my_state() -> 'packs') p where p ->> 'type' = 'learning'), 1, 'and an earned pack is still there');

-- Packs and albums. Only album 1 is opened, so this ends with card 2 and a full album.
do $$ declare p record; begin
  for p in select (x ->> 'id')::uuid as id from jsonb_array_elements(my_state() -> 'packs') x loop perform open_pack(p.id, 't-learn-1'); end loop;
end $$;
reset role;
insert into pack_grants (id, user_id, pack_type, grant_key) select pg_temp.e(100 + n), '00000000-0000-0000-0000-000000000201', 'daily', 'extra:' || n from generate_series(1, 20) n;
select pg_temp.act_as('1');
do $$ begin for n in 101 .. 120 loop perform open_pack(('00000000-0000-0000-0000-0000000e' || lpad(n::text, 4, '0'))::uuid, 't-learn-1'); end loop; end $$;
reset role;
select results_eq($$ select reason, count(*)::int, sum(amount)::int from xp_ledger where user_id = '00000000-0000-0000-0000-000000000201' group by reason order by reason $$,
  $$ values ('album', 1, 100), ('explored', 5, 25), ('mastered', 5, 100), ('new_card', 1, 10) $$, 'after 23 packs, every reward was paid exactly once');
select ok(exists (select 1 from user_achievements where user_id = '00000000-0000-0000-0000-000000000201' and code = 'first_album'), 'and the album is an achievement');

-- A new player
select pg_temp.act_as('2');
select is((select o #>> '{rewards,achievements}' from open_pack((my_state() #>> '{packs,0,id}')::uuid, 't-learn-3') o), '["first_card"]', 'the first pack is the first achievement');
select is((my_state() ->> 'xp')::int, 10 * jsonb_array_length(my_state() -> 'cards'), 'every new card earns 10');
select is(jsonb_array_length(my_state() -> 'achievements'), 13, 'all achievements are listed, reached or not');
select is(my_state() -> 'stages', '{}', 'nobody sees another player''s stages');

select * from finish();
rollback;
