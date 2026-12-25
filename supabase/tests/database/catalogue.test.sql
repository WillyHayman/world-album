-- Visitors see published content and nothing else, and can change nothing.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(31);

insert into categories (id, slug, status) values
  ('00000000-0000-0000-0000-0000000000c1', 't-open', 'published'), ('00000000-0000-0000-0000-0000000000c2', 't-shut', 'draft');
insert into category_translations select id, 'en', slug, '' from categories where slug like 't-%';
insert into images (id, path, credit, licence) values
  ('00000000-0000-0000-0000-0000000000f1', '/t-open.svg', 'x', 'x'), ('00000000-0000-0000-0000-0000000000f2', '/t-shut.svg', 'x', 'x');
insert into entities (id, slug, kind, status) values
  ('00000000-0000-0000-0000-0000000000e1', 't-open', 'country', 'published'), ('00000000-0000-0000-0000-0000000000e2', 't-shut', 'country', 'approved');
insert into entity_translations values
  ('00000000-0000-0000-0000-0000000000e1', 'en', 'Zyxopenland', 'Has a café'), ('00000000-0000-0000-0000-0000000000e2', 'en', 'Zyxshutland', 'Hidden');
insert into cards (id, entity_id, rarity, image_id, status) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e1', 'rare', '00000000-0000-0000-0000-0000000000f1', 'published'),
  -- Wrongly published card of an unpublished subject: must still be hidden.
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000e2', 'rare', '00000000-0000-0000-0000-0000000000f2', 'published');
insert into albums (id, category_id, slug, accent, status) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 't-open', 'sky', 'published'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000c2', 't-shut', 'sky', 'published');
insert into album_translations select id, 'en', 'Zyx ' || slug, '' from albums where slug like 't-%';
insert into album_cards (album_id, card_id, number) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1', 1), ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d2', 2);
insert into sources (id, url, publisher, is_primary, found_at) values
  ('00000000-0000-0000-0000-000000000051', 'https://t.test/open', 't', true, now()), ('00000000-0000-0000-0000-000000000052', 'https://t.test/shut', 't', true, now());
insert into facts (id, entity_id, key, position, status) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000e1', 'a', 0, 'published'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000e1', 'b', 1, 'in_review');
insert into fact_translations select id, 'en', 't fact ' || position from facts where id::text like '00000000-%b_';
insert into fact_sources values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000051'), ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000052');
insert into entity_links (id, from_id, to_id) values
  ('00000000-0000-0000-0000-000000000071', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2');
insert into entity_link_translations values ('00000000-0000-0000-0000-000000000071', 'en', 't leads to a secret');

set local role anon;
select results_eq($$ select slug::text from categories where slug like 't-%' $$, array['t-open'], 'categories: published only');
select results_eq($$ select name from category_translations where name like 't-%' $$, array['t-open'], 'category text follows');
select results_eq($$ select slug::text from entities where slug like 't-%' $$, array['t-open'], 'entities: published only');
select results_eq($$ select name from entity_translations where name like 'Zyx%' $$, array['Zyxopenland'], 'entity text follows');
select results_eq($$ select count(*)::int from cards where id::text like '00000000-%d_' $$, array[1], 'a card needs a published subject');
select results_eq($$ select path from images where path like '/t-%' $$, array['/t-open.svg'], 'images follow their card');
select results_eq($$ select slug::text from albums where slug like 't-%' $$, array['t-open'], 'an album needs a published world');
select results_eq($$ select title from album_translations where title like 'Zyx%' $$, array['Zyx t-open'], 'album text follows');
select results_eq($$ select number from album_cards where album_id::text like '00000000-%a_' $$, array[1], 'hidden cards are not listed in albums');
select results_eq($$ select text from fact_translations where text like 't fact%' $$, array['t fact 0'], 'unreviewed facts are hidden');
select results_eq($$ select url from sources where url like 'https://t.test%' $$, array['https://t.test/open'], 'sources of hidden facts are hidden');
select is_empty($$ select 1 from fact_sources where fact_id::text like '00000000-%b2' $$, 'and so is the link to them');
select is_empty($$ select 1 from entity_links where id::text like '00000000-%71' $$, 'connections to hidden subjects are hidden');
select is_empty($$ select 1 from entity_link_translations where note like 't leads%' $$, 'and so is their wording');

select results_eq($$ select slug from search_catalogue('zyxopen') where type = 'card' $$, array['t-open'], 'search finds by start of name');
select results_eq($$ select slug from search_catalogue('zyxopemland') where type = 'card' $$, array['t-open'], 'search forgives a typo');
select results_eq($$ select slug from search_catalogue('CAFE') where slug like 't-%' $$, array['t-open'], 'search ignores accents and case');
select is_empty($$ select 1 from search_catalogue('zyxshutland') where slug = 't-shut' $$, 'search never reveals hidden content');
select is_empty($$ select 1 from search_catalogue('%') $$, 'wildcards and single letters find nothing');
select is_empty($$ select 1 from search_catalogue('  ') $$, 'blank search finds nothing');

select throws_ok($$ insert into entities (slug, kind, status) values ('t-hack', 'country', 'published') $$, '42501', null, 'visitors cannot add');
select throws_ok($$ update cards set rarity = 'legendary' $$, '42501', null, 'visitors cannot change');
select throws_ok($$ delete from facts $$, '42501', null, 'visitors cannot delete');
set local role authenticated;
select is_empty($$ select 1 from entities where slug = 't-shut' $$, 'signed-in players see no more than visitors');
select throws_ok($$ update entities set status = 'published' $$, '42501', null, 'signed-in players cannot publish');

reset role;
select throws_ok($$ insert into cards (entity_id, edition, image_id, status) values
  ('00000000-0000-0000-0000-0000000000e1', 'x', '00000000-0000-0000-0000-0000000000f1', 'published') $$, '23514', null, 'publishing needs a rarity');
select throws_ok($$ insert into sources (url, publisher, is_primary, found_at) values ('javascript:alert(1)', 'x', true, now()) $$, '23514', null, 'only https sources');
select throws_ok($$ insert into entities (slug, kind) values ('Bad Slug', 'country') $$, '23514', null, 'slugs are clean');
select throws_ok($$ delete from entities where slug = 't-open' $$, '23503', null, 'a subject with a card cannot be deleted');

set local app.allow_preview = '';
select throws_like($$ update cards set is_preview = true where id::text like '00000000-%d1' $$, '%not allowed in this database%', 'preview cards are refused by default');
set local app.allow_preview = 'on';
select lives_ok($$ update cards set is_preview = true where id::text like '00000000-%d1' $$, 'the local seed can allow them');

select * from finish();
rollback;
