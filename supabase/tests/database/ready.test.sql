-- Limits, mistake reports, download, deletion, carried-over answers, and numbers without names.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

create function pg_temp.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-0000000003' || lpad(n::text, 2, '0'))::uuid $$;
create function pg_temp.act_as(n int, aal text default 'aal1') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(n), 'role', 'authenticated', 'aal', aal)::text, true), set_config('role', 'authenticated', true)
$$;
create function pg_temp.act_as_visitor() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true)
$$;
create function pg_temp.n(what text, d date default (now() at time zone 'utc')::date) returns int language sql as $$
  select value from private.numbers_for(d) where metric = what
$$;
create function pg_temp.e(n int) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-0000000f' || lpad(n::text, 4, '0'))::uuid $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- A clean slate for the counts. Everything is rolled back at the end.
delete from daily_numbers;
delete from page_views;
delete from card_reports;
delete from auth.users u where not exists (select 1 from staff s where s.user_id = u.id);

insert into auth.users (id, email, is_anonymous, email_confirmed_at, created_at) select pg_temp.u(n), case when n = 9 then 't-ready-staff@example.test' end, n <> 9, now(), now() from generate_series(1, 9) n;
insert into staff (user_id, name, role) values (pg_temp.u(9), 'Reader', 'editor');

insert into categories (slug) values ('t-ready');
insert into albums (slug, category_id, accent, status, position) select 't-ready-' || n, (select id from categories where slug = 't-ready'), 'sky', 'published', n from generate_series(1, 2) n;
insert into images (path, credit, licence) values ('/t-ready.svg', 'x', 'x');
insert into entities (id, slug, kind, status) select pg_temp.e(n), 't-ready-' || n, 'country', case n when 9 then 'archived' else 'published' end::content_status from generate_series(1, 9) n;
insert into entity_translations select id, 'en', slug, 'x' from entities where slug like 't-ready-%';
insert into cards (id, entity_id, rarity, image_id, status) select pg_temp.e(n), pg_temp.e(n), 'common', (select id from images where path = '/t-ready.svg'), 'published' from generate_series(1, 9) n;
insert into album_cards (album_id, card_id, number) select (select id from albums where slug = 't-ready-' || 1 + (n > 7)::int), pg_temp.e(n), n from generate_series(1, 8) n;
insert into facts (entity_id, key, position, status) select pg_temp.e(n), 'f', 1, 'published' from generate_series(1, 8) n;
insert into fact_translations select id, 'en', 'Because.' from facts where entity_id in (select pg_temp.e(n) from generate_series(1, 8) n);
insert into card_drafts (slug, doc, live_doc) select 't-ready-' || n, d, d from generate_series(1, 8) n, lateral (select '{"question": {"factKey": "f", "text": "Which?", "correct": "B", "wrong": ["C", "A"]}}'::jsonb) x(d);
create function pg_temp.right_answer(n int) returns void language sql as $$ select answer_question((select id from questions where entity_id = pg_temp.e(n)), 'B') $$;
create function pg_temp.toward() returns int language sql as $$ select (my_state() ->> 'learningAnswers')::int $$;
create function pg_temp.learning_packs() returns int language sql as $$ select count(*)::int from jsonb_array_elements(my_state() -> 'packs') p where p ->> 'type' = 'learning' $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- Closed tables
select throws_ok('select * from ' || t, '42501', null, 'visitors and players cannot read ' || t) from unnest(array['learning_progress', 'page_views', 'daily_numbers']) t, lateral (select pg_temp.act_as(1)) x;
select is_empty('select * from card_reports', 'players see no reports');
select throws_ok($$ insert into page_views values (now()::date, 'home', '', 999, 999) $$, '42501', null, 'nobody writes numbers directly');
select throws_ok($$ select private.my_state('en') $$, '42501', null, 'the inner state is closed');
select throws_ok($$ select numbers() $$, '42501', null, 'players cannot read the numbers');
select throws_ok($$ select card_numbers() $$, '42501', null, 'or how cards do');
select throws_ok($$ select handle_report(gen_random_uuid(), 'fixed') $$, '42501', null, 'or handle reports');
select pg_temp.act_as_visitor();
select throws_ok('select my_data()', '42501', null, 'visitors have no data to download');
select throws_ok('select delete_me()', '42501', null, 'or to delete');
select throws_ok('select * from card_reports', '42501', null, 'and cannot read reports');
reset role;

-- Right answers carry over
insert into user_cards (user_id, card_id, quantity) select pg_temp.u(1), pg_temp.e(n), 1 from generate_series(1, 8) n;
select pg_temp.act_as(1);
select pg_temp.right_answer(1), pg_temp.right_answer(1);
select is(pg_temp.toward(), 1, 'a right answer counts once');
select pg_temp.right_answer(2);
reset role;
update question_attempts set day = day - 1 where user_id = pg_temp.u(1);
select pg_temp.act_as(1);
select is(pg_temp.toward(), 2, 'and still counts the next day');
select is(pg_temp.learning_packs(), 0, 'two are not enough');
select pg_temp.right_answer(3);
select is(pg_temp.learning_packs(), 1, 'the third earns the pack, on whatever day it comes');
select is(pg_temp.toward(), 0, 'and starts a new count');
select pg_temp.right_answer(4), pg_temp.right_answer(5), pg_temp.right_answer(6), pg_temp.right_answer(7);
select is(pg_temp.learning_packs(), 1, 'one pack a day at most');
select is(pg_temp.toward(), 2, 'up to two extra answers wait for tomorrow');
reset role;
update pack_grants set grant_key = 'learning:before' where user_id = pg_temp.u(1) and pack_type = 'learning';
select pg_temp.act_as(1);
select pg_temp.right_answer(8);
select is(pg_temp.learning_packs(), 2, 'so one new answer earns the next pack');

-- Reports
select lives_ok($$ select report_card(pg_temp.e(101), 't-ready-1', ' This is out of date. ') $$, 'players can report a mistake');
select lives_ok($$ select report_card(pg_temp.e(101), 't-ready-1', 'This is out of date.') $$, 'a retry is fine');
select throws_ok($$ select report_card(gen_random_uuid(), 't-ready-1', '   no  ') $$, 'P0001', 'report_length', 'but it has to say something');
select throws_ok($$ select report_card(gen_random_uuid(), 't-ready-1', null) $$, 'P0001', 'report_length', 'nothing is not something');
select throws_ok($$ select report_card(gen_random_uuid(), 't-ready-1', repeat('x', 501)) $$, 'P0001', 'report_length', 'within reason');
select throws_ok($$ select report_card(gen_random_uuid(), 't-ready-9', 'Not there') $$, 'P0001', 'card_not_available', 'about a card that is on the site');
select report_card(gen_random_uuid(), 't-ready-2', 'Another one') from generate_series(1, 9);
select throws_ok($$ select report_card(gen_random_uuid(), 't-ready-2', 'Eleventh') $$, 'P0001', 'too_many', 'ten a day');
select pg_temp.act_as_visitor();
select lives_ok($$ select report_card(pg_temp.e(102), 't-ready-1', 'From a visitor') $$, 'visitors can report too');
reset role;
select results_eq($$ select user_id, message from card_reports where id in (pg_temp.e(101), pg_temp.e(102)) order by id $$, $$ values (pg_temp.u(1), 'This is out of date.'), (null::uuid, 'From a visitor') $$, 'and each is kept once, trimmed');
select pg_temp.act_as(9);
select throws_ok($$ select handle_report(pg_temp.e(101), 'fixed') $$, '42501', null, 'staff need two-factor sign-in');
select pg_temp.act_as(9, 'aal2');
select is((select count(*)::int from card_reports), 11, 'staff see every report');
select handle_report(pg_temp.e(101), 'fixed');
select results_eq($$ select status, handled_by from card_reports where id = pg_temp.e(101) $$, $$ values ('fixed', pg_temp.u(9)) $$, 'and close them under their own name');
select throws_ok($$ select handle_report(pg_temp.e(101), 'nonsense') $$, '23514', null, 'with a known outcome');
select throws_ok($$ select delete_me() $$, 'P0001', 'staff_account', 'staff cannot delete themselves out of the history');
reset role;

-- Download and deletion
select pg_temp.act_as(1);
select is(jsonb_array_length(my_data() -> 'cards'), 8, 'the download has the cards');
select is(jsonb_array_length(my_data() -> 'answers'), 8, 'the answers');
select is(jsonb_array_length(my_data() -> 'reports'), 10, 'and the reports');
select is(my_data()::text like '%"B"%', false, 'but not the right options');
reset role;
-- Any table that points at a person must be covered by deletion, now and later.
select is_empty($$
  select conrelid::regclass, confdeltype from pg_constraint
  where contype = 'f' and confrelid = 'auth.users'::regclass and connamespace in ('public'::regnamespace, 'private'::regnamespace)
    and confdeltype not in ('c', 'n') and conrelid <> 'public.staff'::regclass
$$, 'every table that points at a person lets go when the person leaves');
select pg_temp.act_as(2);
select open_pack((my_state() #>> '{packs,0,id}')::uuid, 't-ready-1');
select pg_temp.act_as(1);
select lives_ok('select delete_me()', 'players can delete themselves');
select throws_ok('select my_state()', '42501', 'not_signed_in', 'and are gone at once');
reset role;
select is((select count(*)::int from auth.users where id = pg_temp.u(1)), 0, 'with their account');
select is((select sum(n)::int from (
  select count(*) n from user_cards where user_id = pg_temp.u(1) union all select count(*) from pack_grants where user_id = pg_temp.u(1)
  union all select count(*) from question_attempts where user_id = pg_temp.u(1) union all select count(*) from xp_ledger where user_id = pg_temp.u(1)
  union all select count(*) from learning_progress where user_id = pg_temp.u(1) union all select count(*) from card_reports where user_id = pg_temp.u(1)
) x), 0, 'and everything that was theirs');
select is((select count(*)::int from card_reports), 11, 'the reports stay, without a name');
select is((select count(*)::int from user_cards where user_id = pg_temp.u(2)) > 0, true, 'nobody else loses anything');

-- Page counts
select pg_temp.act_as_visitor();
select count_view('home', '', true), count_view('home'), count_view('card', 't-ready-1'), count_view('home', null, null);
select count_view('card', 'made-up'), count_view('album', 't-ready-2'), count_view('nonsense'), count_view('home', 'x'), count_view(null);
reset role;
select results_eq($$ select page, slug, views, visits from page_views order by page $$, $$ values ('album', 't-ready-2', 1, 0), ('card', 't-ready-1', 1, 0), ('home', '', 2, 1) $$, 'only real pages are counted');

-- Numbers: player 3 joined eight days ago and came back, player 4 joined today and did it all, 9 is staff.
update auth.users set created_at = now() - interval '8 days' where id = pg_temp.u(3);
insert into pack_grants (user_id, pack_type, grant_key, valid_on, created_at) select pg_temp.u(3), 'daily', 'daily:' || d, d, d from unnest(array[private.today() - 8, private.today() - 7, private.today() - 1]) d;
select pg_temp.act_as(3);
select my_state();
select pg_temp.act_as(4);
select open_pack((my_state() #>> '{packs,0,id}')::uuid, 't-ready-2');
select visit_card('t-ready-1');
select pg_temp.right_answer(8);
select pg_temp.act_as(9);
select my_state();
reset role;
select is(pg_temp.n('joined'), 2, 'newcomers are counted, without staff or people who never played');
select is(pg_temp.n('joined_opened'), 2, 'who opened a pack');
select is(pg_temp.n('joined_answered'), 1, 'who answered');
select is(pg_temp.n('active'), 3, 'who came by');
select is(pg_temp.n('returned_1', private.today() - 7), 1, 'who returned the next day');
select is(pg_temp.n('returned_7', private.today() - 1), 1, 'who returned after a week');
select is(pg_temp.n('returned_1'), 0, 'and who did not');
select is(pg_temp.n('collectors'), 1, 'opening packs alone does not make a collector');
select is(pg_temp.n('visits'), 1, 'visits');
select private.write_daily_numbers();
select is((select count(distinct day)::int from daily_numbers), 8, 'every finished day is written down');
delete from auth.users where id = pg_temp.u(3);
select private.write_daily_numbers();
select pg_temp.act_as(9, 'aal2');
select is((select sum((counts ->> 'returned_1')::int)::int from numbers()), 1, 'and stays when the player leaves');
select is((select open_reports from card_numbers() where slug = 't-ready-2'), 9, 'staff see how cards do');
select is((select explored from card_numbers() where slug = 't-ready-8'), 1, 'and who read them');
reset role;

-- The limit
select pg_temp.act_as(5);
select my_state();
reset role;
update private.player_pace set calls = 240 where user_id = pg_temp.u(5);
select pg_temp.act_as(5);
select throws_ok('select my_state()', 'P0001', 'too_many', 'a script is slowed down');
reset role;
update private.player_pace set since = now() - interval '61 seconds' where user_id = pg_temp.u(5);
select pg_temp.act_as(5);
select lives_ok('select my_state()', 'and can go on after a minute');
reset role;

select * from finish();
rollback;
