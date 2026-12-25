-- Nothing is reachable through the API unless a later migration grants it on purpose.

-- Holds data players must never read directly, such as quiz answers.
-- It is not listed in the API schemas, and the API roles cannot use it.
create schema if not exists private;
revoke all on schema private from public;

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
-- Postgres lets everyone run new functions. That default is global, so it is removed globally.
alter default privileges for role postgres
  revoke execute on functions from public;
