-- Guards that every later migration must keep passing.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(8);

select is_empty(
  $$ select c.relname from pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'every public table has row level security'
);

select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace) and p.prosecdef
       and not coalesce(p.proconfig, '{}') @> array['search_path=""'] $$,
  'every security definer function has an empty search_path'
);

select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon cannot use the private schema');
select ok(not has_schema_privilege('authenticated', 'private', 'usage'), 'players cannot use the private schema');

create table public.probe (id int);
create function public.probe_fn() returns int language sql as 'select 1';

select ok(not has_table_privilege('anon', 'public.probe', 'select, insert, update, delete'), 'new tables are closed to anon');
select ok(not has_table_privilege('authenticated', 'public.probe', 'select, insert, update, delete'), 'new tables are closed to players');
select ok(not has_function_privilege('anon', 'public.probe_fn()', 'execute'), 'new functions are closed to anon');
select ok(not has_function_privilege('authenticated', 'public.probe_fn()', 'execute'), 'new functions are closed to players');

select * from finish();
rollback;
