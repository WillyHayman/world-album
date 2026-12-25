-- Two different people are needed to publish, nothing incomplete gets through, and outsiders get nowhere.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(60);

create function pg_temp.act_as(who text, aal text default 'aal2') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || who, 'aal', aal, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true)
$$;
insert into auth.users (id, email) select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 't' || n || '@example.test' from generate_series(1, 6) n;
insert into staff (user_id, name, role, active) values
  ('00000000-0000-0000-0000-000000000001', 'Writer', 'reviewer', true), ('00000000-0000-0000-0000-000000000002', 'Reviewer', 'reviewer', true),
  ('00000000-0000-0000-0000-000000000003', 'Editor', 'editor', true), ('00000000-0000-0000-0000-000000000004', 'Admin', 'admin', true),
  ('00000000-0000-0000-0000-000000000005', 'Left', 'admin', false);
-- Person 6 is an ordinary player.

create function pg_temp.doc(name text, album text, link text) returns jsonb language sql as $$
  select jsonb_build_object('name', name, 'kind', 'country', 'album', album, 'intro', 'An introduction.',
    'facts', (select jsonb_agg(jsonb_build_object('key', 'f' || n, 'text', name || ' fact ' || n, 'asOf', null,
      'sources', jsonb_build_array(jsonb_build_object('url', 'https://t.test/' || name || n, 'publisher', 'Office', 'primary', true)))) from generate_series(1, 3) n),
    'question', '{"factKey": "f1", "text": "What?", "correct": "A", "wrong": ["B", "C"]}'::jsonb,
    'links', jsonb_build_array(jsonb_build_object('to', link, 'note', 'Because'), jsonb_build_object('to', 'not-made-yet', 'note', 'Later')),
    'image', '{"path": "/art/t.svg", "credit": "Me", "licence": "Original"}'::jsonb)
$$;
create function pg_temp.confirm_all(card text, v int) returns void language sql as $$
  select check_source(card, v, f ->> 'key', s ->> 'url', true) from card_drafts, jsonb_array_elements(doc -> 'facts') f, jsonb_array_elements(f -> 'sources') s where slug = card
$$;
grant execute on function pg_temp.act_as(text, text), pg_temp.doc(text, text, text), pg_temp.confirm_all(text, int) to authenticated;
-- A card in another world to connect to.
insert into card_drafts (slug, doc) values ('t-other', '{"album": "writing-systems"}');

-- Outsiders
select pg_temp.act_as('6');
select is(my_staff_role(), null, 'a player has no staff role');
select is_empty('select 1 from card_drafts', 'players see no drafts');
select is_empty('select 1 from staff', 'players see no staff');
select is_empty('select 1 from audit_log', 'players see no history');
select throws_ok($$ select save_card('t-x', '{}', 0) $$, '42501', null, 'players cannot save');
select throws_ok($$ select import_cards('[]') $$, '42501', null, 'players cannot import');
select throws_ok($$ select * from card_problems('t-other') $$, '42501', null, 'players cannot probe drafts');
select throws_ok($$ select set_staff('t6@example.test', 'Me', 'admin', true) $$, '42501', null, 'players cannot promote themselves');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('card-art', '00000000-0000-0000-0000-000000000000.png') $$, '42501', null, 'players cannot upload');
select pg_temp.act_as('4', 'aal1');
select is(my_staff_role(), null, 'a password alone gives an admin nothing');
select is_empty('select 1 from card_drafts', 'not even reading');
select throws_ok($$ select save_card('t-x', '{}', 0) $$, '42501', null, 'or saving');
select pg_temp.act_as('5');
select throws_ok($$ select save_card('t-x', '{}', 0) $$, '42501', null, 'people who left have no access');
reset role;
set local role anon;
select throws_ok('select * from card_drafts', '42501', null, 'visitors cannot read drafts');
select throws_ok($$ select save_card('t-x', '{}', 0) $$, '42501', null, 'visitors cannot save');

-- Even staff cannot go around the functions
reset role;
select pg_temp.act_as('4');
select throws_ok($$ update card_drafts set status = 'approved' $$, '42501', null, 'admins cannot edit drafts directly');
select throws_ok($$ insert into entities (slug, kind, status) values ('t-x', 'country', 'published') $$, '42501', null, 'or write to the catalogue');
select throws_ok($$ insert into source_checks values ('t-other', 'a', 'b', 'c', true, null, auth.uid()) $$, '42501', null, 'or invent source checks');
select throws_ok($$ insert into audit_log (kind, target, action) values ('a', 'b', 'c') $$, '42501', null, 'or write history');

-- Writing
select pg_temp.act_as('1');
select is(save_card('t-one', '{"name": "One"}', 0), 1, 'an unfinished draft can be saved');
select throws_ok($$ select save_card('t-one', '{}', 0) $$, 'P0001', null, 'the same address cannot be taken twice');
select throws_ok($$ select submit_card('t-one', 1) $$, 'P0001', 'This card is not complete yet.', 'an unfinished card cannot go to review');
select cmp_ok((select count(*)::int from card_problems('t-one')), '>', 7, 'and the reasons are listed');
select is(save_card('t-one', pg_temp.doc('One', 'countries-of-the-world', 't-other'), 1), 2, 'saving raises the version');
select throws_like($$ select save_card('t-one', '{}', 1) $$, 'Someone else changed%', 'an old copy cannot overwrite a newer one');
select is_empty($$ select 1 from card_problems('t-one') where stage = 'content' $$, 'a complete card has no content problems');
select ok(exists (select 1 from save_card('t-bad', jsonb_set(pg_temp.doc('Bad', 'landmarks', 't-other'), '{facts,0,sources}', '[{"url": "https://en.wikipedia.org/wiki/X", "publisher": "A", "primary": false}]'), 0)), 'a badly sourced draft is saved');
select results_eq($$ select count(*)::int from card_problems('t-bad') where problem like 'Fact 1: %' and stage = 'content' $$, array[2], 'but a wiki and a lone source are both reported');
select lives_ok($$ select submit_card('t-one', 2) $$, 'a complete card goes to review');

-- Reviewing
select throws_ok($$ select check_source('t-one', 2, 'f1', 'https://t.test/One1', true) $$, '42501', null, 'the writer cannot confirm their own sources');
select throws_ok($$ select review_card('t-one', 2, true) $$, '42501', null, 'the writer cannot approve their own card');
select pg_temp.act_as('3');
select throws_ok($$ select review_card('t-one', 2, true) $$, '42501', null, 'an editor cannot review');
select pg_temp.act_as('2');
select throws_ok($$ select publish_card('t-one', 2) $$, 'P0001', null, 'review cannot be skipped');
select throws_ok($$ select review_card('t-one', 2, true) $$, 'P0001', 'Confirm every source before approving.', 'approval needs every source confirmed');
select throws_ok($$ select check_source('t-one', 2, 'f1', 'https://t.test/invented', true) $$, 'P0001', null, 'only sources on the card can be confirmed');
select pg_temp.confirm_all('t-one', 2);
select check_source('t-one', 2, 'f2', 'https://t.test/One2', false, 'Says something else');
select throws_ok($$ select review_card('t-one', 2, true) $$, 'P0001', null, 'a problem blocks approval');
select throws_ok($$ select review_card('t-one', 2, false, ' ') $$, 'P0001', null, 'sending back needs a reason');
select lives_ok($$ select review_card('t-one', 2, false, 'Fix fact 2') $$, 'a card can be sent back');

select pg_temp.act_as('3');
select is(save_card('t-one', jsonb_set((select doc from card_drafts where slug = 't-one'), '{facts,1,text}', '"Reworded"'), 2), 3, 'a third person helps with the wording');
select submit_card('t-one', 3);
select pg_temp.act_as('2');
select results_eq($$ select problem from card_problems('t-one') $$, array['Fact 2: nobody has confirmed Office.'], 'earlier checks stand, except for the reworded fact');
select check_source('t-one', 3, 'f2', 'https://t.test/One2', true);
select lives_ok($$ select review_card('t-one', 3, true) $$, 'a different person approves');
select isnt((select rarity from card_drafts where slug = 't-one'), null, 'approval draws a rarity');
select is_empty($$ select 1 from entities where slug = 't-one' $$, 'an approved card is still invisible');
select lives_ok($$ select publish_card('t-one', 3) $$, 'and can then be published');

reset role;
set local role anon;
select results_eq($$ select text from facts join fact_translations on id = fact_id join entities e on e.id = entity_id where slug = 't-one' order by position $$, array['One fact 1', 'Reworded', 'One fact 3'], 'visitors see the published facts');
select is((select count(*)::int from facts f join entities e on e.id = f.entity_id where slug = 't-one' and checked_at is not null), 3, 'with the date they were checked');

-- Editing a live card
reset role;
create temp table kept as select f.id from facts f join entities e on e.id = f.entity_id where slug = 't-one' and key = 'f3';
grant select on kept to authenticated;
select pg_temp.act_as('2');
select save_card('t-one', jsonb_set((select doc from card_drafts where slug = 't-one'), '{facts}', (select jsonb_agg(f order by f ->> 'key' desc) from card_drafts, jsonb_array_elements(doc -> 'facts') f where slug = 't-one')), 3);
select is((select text from facts join fact_translations on id = fact_id join entities e on e.id = entity_id where slug = 't-one' and position in (0, 1) order by position limit 1), 'One fact 1', 'editing does not touch the live card');
select submit_card('t-one', 4);
select throws_ok($$ select review_card('t-one', 4, true) $$, '42501', null, 'yesterday''s reviewer cannot approve their own change');
select pg_temp.act_as('1');
select pg_temp.confirm_all('t-one', 4);
select review_card('t-one', 4, true);
select lives_ok($$ select publish_card('t-one', 4) $$, 'a changed card is published again');
select is((select f.id from facts f join entities e on e.id = f.entity_id where slug = 't-one' and position = 1), (select id from kept), 'and its facts keep their identity');

-- Connections appear when both ends are live
select is_empty($$ select 1 from entity_links l join entities e on e.id = from_id where slug = 't-one' $$, 'a connection to an unpublished card is not shown');
select save_card('t-other', pg_temp.doc('Other', 'writing-systems', 't-one'), 1);
select submit_card('t-other', 2);
select pg_temp.act_as('2');
select pg_temp.confirm_all('t-other', 2);
select review_card('t-other', 2, true);
select publish_card('t-other', 2);
select is((select count(*)::int from entity_links l join entities a on a.id = from_id join entities b on b.id = to_id where a.slug like 't-%' and b.slug like 't-%'), 2, 'publishing the other end connects both ways');

-- Archiving
select throws_ok($$ select archive_card('t-one', 4, '') $$, 'P0001', null, 'archiving needs a reason');
select archive_card('t-one', 4, 'Serious mistake');
select is_empty($$ select 1 from entities where slug = 't-one' $$, 'an archived card disappears at once');

-- Import, people, history
select results_eq($$ select result from import_cards(jsonb_build_array(jsonb_build_object('slug', 't-new', 'doc', pg_temp.doc('New', 'landmarks', 't-other')), jsonb_build_object('slug', 't-other', 'doc', '{}'::jsonb), jsonb_build_object('slug', 'Bad Slug', 'doc', '{}'::jsonb))) $$,
  array['added', 'already exists', 'not valid'], 'import adds new cards and leaves existing ones alone');
select submit_card('t-new', 1);
select throws_ok($$ select review_card('t-new', 1, true) $$, '42501', null, 'importing is not a way around review');
select pg_temp.act_as('4');
select throws_like($$ select change_staff('00000000-0000-0000-0000-000000000004', 'editor', true) $$, 'You cannot change your own role%', 'an admin always remains');
reset role;
select throws_like('delete from audit_log', 'The history cannot be changed', 'history cannot be erased, even by the owner of the database');
select results_eq($$ select actor_name || ': ' || action from audit_log where kind = 'card' and target = 't-one' order by id $$,
  array['Writer: created', 'Writer: edited', 'Writer: sent for review', 'Reviewer: sent back', 'Editor: edited', 'Editor: sent for review', 'Reviewer: approved', 'Reviewer: published',
        'Reviewer: edited', 'Reviewer: sent for review', 'Writer: approved', 'Writer: published', 'Reviewer: archived'], 'and it tells the whole story');

-- Fifty draws always give the planned mix.
insert into albums (category_id, slug, accent) select id, 't-album', 'sky' from categories limit 1;
do $$ begin for n in 1..50 loop
  insert into card_drafts (slug, doc, rarity) values ('t-draw-' || n, '{"album": "t-album"}', private.draw_rarity('t-album'));
end loop; end $$;
select results_eq($$ select count(*)::int from card_drafts where slug like 't-draw-%' group by rarity order by rarity $$, array[22, 14, 8, 4, 2], 'fifty cards draw exactly the planned rarities');

select * from finish();
rollback;
