-- Learning: questions, stages, XP, the learning pack and achievements.
-- The right answer to a question lives in the private schema, which the API does not serve. Players answer
-- through answer_question and learn only whether they were right.

-- Rules, as data -------------------------------------------------------------------------------

insert into public.pack_types (code, size) values ('learning', 3);

create table public.xp_rules (
  reason text primary key,
  xp int not null check (xp > 0)
);
insert into public.xp_rules values ('new_card', 10), ('explored', 5), ('mastered', 20), ('album', 100);

-- Each achievement is reached when a number from private.metrics gets to its goal.
create table public.achievements (
  code text primary key,
  metric text not null,
  goal int not null check (goal > 0),
  position int not null unique
);
insert into public.achievements (position, code, metric, goal) values
  (1, 'first_card', 'cards', 1),
  (2, 'first_explored', 'explored', 1),
  (3, 'first_mastered', 'mastered', 1),
  (4, 'three_worlds', 'worlds_explored', 3),
  (5, 'first_bridge', 'bridges', 1),
  (6, 'first_learning_pack', 'learning_packs', 1),
  (7, 'three_worlds_mastered', 'worlds_mastered', 3),
  (8, 'first_swap', 'swaps', 1),
  (9, 'five_everywhere', 'explored_everywhere', 5),
  (10, 'ten_bridges', 'bridges', 10),
  (11, 'fifty_explored', 'explored', 50),
  (12, 'first_album', 'albums', 1),
  (13, 'album_worlds', 'album_worlds', 3);

-- Questions ------------------------------------------------------------------------------------

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  -- One question for each subject, as in the editors' tool.
  entity_id uuid not null unique references public.entities on delete cascade,
  -- The fact that answers it. Shown after a right answer.
  fact_id uuid references public.facts on delete set null
);
create index on public.questions (fact_id);

create table public.question_translations (
  question_id uuid not null references public.questions on delete cascade,
  locale public.locale not null,
  text text not null,
  -- The same order in every language.
  options text[] not null check (cardinality(options) = 3),
  primary key (question_id, locale)
);

create table private.question_answers (
  question_id uuid primary key references public.questions on delete cascade,
  correct int not null check (correct between 1 and 3)
);

-- Copies the question of a live card out of the editors' document.
create function private.write_question(card_slug text) returns void
language plpgsql set search_path = '' as $$
declare
  q jsonb;
  answer text;
  choices text[];
  the_entity uuid;
  the_question uuid;
begin
  select live_doc -> 'question' into q from public.card_drafts where slug = card_slug;
  select id into the_entity from public.entities where slug = card_slug;
  if q is null or the_entity is null then return; end if;
  answer := trim(q ->> 'correct');
  -- Alphabetical, so the order gives nothing away.
  select array_agg(o order by o collate "C") into choices
    from unnest(array[answer, trim(q #>> '{wrong,0}'), trim(q #>> '{wrong,1}')]) o;

  insert into public.questions (entity_id, fact_id)
    values (the_entity, (select id from public.facts where entity_id = the_entity and key = q ->> 'factKey'))
    on conflict (entity_id) do update set fact_id = excluded.fact_id returning id into the_question;
  insert into public.question_translations values (the_question, 'en', trim(q ->> 'text'), choices)
    on conflict (question_id, locale) do update set text = excluded.text, options = excluded.options;
  -- Other languages would now have options in another order, so they must be translated again.
  delete from public.question_translations where question_id = the_question and locale <> 'en';
  insert into private.question_answers values (the_question, array_position(choices, answer))
    on conflict (question_id) do update set correct = excluded.correct;
end $$;

-- live_doc changes only when a card is published, after its facts are written.
create function private.on_live_doc() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.write_question(new.slug);
  return null;
end $$;
create trigger write_question after insert or update of live_doc on public.card_drafts
  for each row when (new.live_doc is not null) execute function private.on_live_doc();
select private.write_question(slug) from public.card_drafts where live_doc is not null;

-- What players have done -----------------------------------------------------------------------

create table public.card_progress (
  user_id uuid not null references auth.users on delete cascade,
  entity_id uuid not null references public.entities on delete restrict,
  discovered_at timestamptz not null default now(),
  explored_at timestamptz,
  mastered_at timestamptz,
  primary key (user_id, entity_id)
);
create index on public.card_progress (entity_id);

-- One row for each question and day, however often somebody tries.
create table public.question_attempts (
  user_id uuid not null references auth.users on delete cascade,
  question_id uuid not null references public.questions on delete cascade,
  day date not null,
  wrong int not null default 0,
  -- Set on the first right answer ever. What it earned is recorded under this id.
  operation_id uuid,
  primary key (user_id, question_id, day)
);
create index on public.question_attempts (question_id);
create unique index one_right_answer on public.question_attempts (user_id, question_id) where operation_id is not null;

create table public.xp_ledger (
  user_id uuid not null references auth.users on delete cascade,
  reason text not null references public.xp_rules,
  -- The card, subject or album it was for. The key means a reward cannot be paid twice.
  reference_id uuid not null,
  amount int not null,
  operation_id uuid not null,
  at timestamptz not null default now(),
  primary key (user_id, reason, reference_id)
);

create table public.user_achievements (
  user_id uuid not null references auth.users on delete cascade,
  code text not null references public.achievements,
  operation_id uuid not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, code)
);

do $$
declare
  t text;
begin
  foreach t in array array['xp_rules', 'achievements', 'questions', 'question_translations', 'card_progress',
    'question_attempts', 'xp_ledger', 'user_achievements'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
alter table private.question_answers enable row level security;
grant select on public.questions, public.question_translations to anon, authenticated;
create policy "published" on public.questions for select to anon, authenticated
  using (exists (select 1 from public.entities e where e.id = entity_id and e.status = 'published'));
create policy "published" on public.question_translations for select to anon, authenticated
  using (exists (select 1 from public.questions q where q.id = question_id));

-- XP -------------------------------------------------------------------------------------------

create function private.add_xp(player uuid, why text, reference uuid, operation uuid) returns void
language sql set search_path = '' as $$
  insert into public.xp_ledger (user_id, reason, reference_id, amount, operation_id)
  select player, why, reference, xp, operation from public.xp_rules where reason = why
  on conflict (user_id, reason, reference_id) do nothing
$$;

-- As before, and a new card earns XP.
create or replace function private.give_card(player uuid, the_card uuid, why text, operation uuid) returns boolean
language plpgsql set search_path = '' as $$
declare
  now_have int;
begin
  insert into public.user_cards as mine (user_id, card_id, quantity) values (player, the_card, 1)
    on conflict (user_id, card_id) do update set quantity = mine.quantity + 1 returning quantity into now_have;
  insert into public.card_ledger (user_id, card_id, delta, reason, operation_id) values (player, the_card, 1, why, operation);
  if now_have = 1 then perform private.add_xp(player, 'new_card', the_card, operation); end if;
  return now_have = 1;
end $$;

create function private.on_album_completed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_xp(new.user_id, 'album', new.album_id, new.operation_id);
  return null;
end $$;
create trigger award_xp after insert on public.album_completions for each row execute function private.on_album_completed();

-- For anything collected before XP existed.
insert into public.xp_ledger (user_id, reason, reference_id, amount, operation_id, at)
  select u.user_id, r.reason, u.card_id, r.xp, gen_random_uuid(), u.first_acquired_at from public.user_cards u, public.xp_rules r where r.reason = 'new_card'
  union all
  select d.user_id, r.reason, d.album_id, r.xp, d.operation_id, d.completed_at from public.album_completions d, public.xp_rules r where r.reason = 'album';

-- Achievements ---------------------------------------------------------------------------------

-- Everything an achievement can count.
create function private.metrics(player uuid) returns table (metric text, value int)
language sql stable set search_path = '' as $$
  with seen as materialized (
    select p.entity_id, p.mastered_at is not null as mastered, (
      select a.category_id from public.cards c
      join public.album_cards ac on ac.card_id = c.id
      join public.albums a on a.id = ac.album_id
      where c.entity_id = p.entity_id order by c.created_at, a.position limit 1
    ) as world
    from public.card_progress p where p.user_id = player and p.explored_at is not null
  ), pairs as materialized (
    select distinct least(l.from_id, l.to_id), greatest(l.from_id, l.to_id), a.world <> b.world as across
    from public.entity_links l join seen a on a.entity_id = l.from_id join seen b on b.entity_id = l.to_id
  )
  select m, n::int from (values
    ('cards', (select count(*) from public.user_cards where user_id = player)),
    ('explored', (select count(*) from seen)),
    ('mastered', (select count(*) from seen where mastered)),
    ('worlds_explored', (select count(distinct world) from seen)),
    ('worlds_mastered', (select count(distinct world) from seen where mastered)),
    ('explored_everywhere', (
      select min(n) from (
        select count(s.entity_id) as n from public.categories w left join seen s on s.world = w.id
        where w.id in (select category_id from public.albums where status = 'published') group by w.id
      ) per_world
    )),
    ('bridges', (select count(*) from pairs where across)),
    ('swaps', (select count(*) from public.swaps where user_id = player)),
    ('learning_packs', (select count(*) from public.pack_grants where user_id = player and pack_type = 'learning')),
    ('albums', (select count(*) from public.album_completions where user_id = player)),
    ('album_worlds', (
      select count(distinct a.category_id) from public.album_completions d join public.albums a on a.id = d.album_id where d.user_id = player
    ))
  ) all_metrics(m, n)
$$;

create function private.unlock_achievements(player uuid, operation uuid) returns void
language sql set search_path = '' as $$
  insert into public.user_achievements (user_id, code, operation_id)
  select player, a.code, operation from public.achievements a join private.metrics(player) m using (metric) where m.value >= a.goal
  on conflict (user_id, code) do nothing
$$;

-- What one action earned. Read back from the records, so a repeated request gets the same answer.
create function private.rewards_json(player uuid, operation uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'xp', (select coalesce(sum(amount), 0) from public.xp_ledger where user_id = player and operation_id = operation),
    'achievements', (
      select coalesce(jsonb_agg(u.code order by a.position), '[]')
      from public.user_achievements u join public.achievements a using (code) where u.user_id = player and u.operation_id = operation
    )
  )
$$;

-- What the app can call ------------------------------------------------------------------------

-- Opening and swapping keep their rules. The outer functions add what the action earned.
alter function public.open_pack(uuid, text, text) set schema private;
alter function public.swap_cards(uuid, uuid, jsonb, text) set schema private;
revoke execute on function private.open_pack(uuid, text, text), private.swap_cards(uuid, uuid, jsonb, text) from authenticated;

create function public.open_pack(grant_id uuid, album_slug text, in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
  result jsonb := private.open_pack(grant_id, album_slug, in_locale);
  opening uuid := (select o.id from public.pack_openings o where o.grant_id = open_pack.grant_id);
begin
  perform private.unlock_achievements(me, opening);
  return result || jsonb_build_object('rewards', private.rewards_json(me, opening));
end $$;

create function public.swap_cards(operation_id uuid, wanted uuid, spend jsonb, in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
  result jsonb := private.swap_cards(operation_id, wanted, spend, in_locale);
begin
  perform private.unlock_achievements(me, swap_cards.operation_id);
  return result || jsonb_build_object('rewards', private.rewards_json(me, swap_cards.operation_id));
end $$;

create function private.owns(player uuid, the_entity uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.user_cards u join public.cards c on c.id = u.card_id where u.user_id = player and c.entity_id = the_entity)
$$;

create function private.mark_explored(player uuid, the_entity uuid, operation uuid) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.card_progress as p (user_id, entity_id, explored_at) values (player, the_entity, now())
    on conflict (user_id, entity_id) do update set explored_at = coalesce(p.explored_at, now());
  perform private.add_xp(player, 'explored', the_entity, operation);
end $$;

-- Somebody read a card's page: explored if they own the card, discovered if not.
create function public.visit_card(card_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
  the_entity uuid;
  operation uuid := gen_random_uuid();
begin
  select id into the_entity from public.entities where slug = card_slug and status = 'published';
  if the_entity is null then raise exception 'card_not_available'; end if;
  if private.owns(me, the_entity) then
    perform private.mark_explored(me, the_entity, operation);
    perform private.unlock_achievements(me, operation);
  else
    insert into public.card_progress (user_id, entity_id) values (me, the_entity) on conflict do nothing;
  end if;
  return private.rewards_json(me, operation);
end $$;

-- answer is the text of the chosen option, so a page that is a little out of date cannot pick the wrong one.
create function public.answer_question(question_id uuid, answer text, in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
  the_question public.questions;
  chosen int;
  operation uuid;
begin
  select q.* into the_question from public.questions q join public.entities e on e.id = q.entity_id and e.status = 'published'
    where q.id = answer_question.question_id;
  if not found then raise exception 'question_changed'; end if;
  if not private.owns(me, the_question.entity_id) then raise exception 'card_not_owned'; end if;
  select array_position(t.options, answer) into chosen from public.question_translations t
    where t.question_id = the_question.id and t.locale in (in_locale, 'en') and answer = any (t.options)
    order by (t.locale = in_locale) desc limit 1;
  if chosen is null then raise exception 'question_changed'; end if;

  select a.operation_id into operation from public.question_attempts a
    where a.user_id = me and a.question_id = the_question.id and a.operation_id is not null;

  if chosen <> (select a.correct from private.question_answers a where a.question_id = the_question.id) then
    if operation is null then
      insert into public.question_attempts as a (user_id, question_id, day, wrong) values (me, the_question.id, private.today(), 1)
        on conflict on constraint question_attempts_pkey do update set wrong = a.wrong + 1;
    end if;
    return jsonb_build_object('correct', false);
  end if;

  if operation is null then
    operation := gen_random_uuid();
    insert into public.question_attempts (user_id, question_id, day, operation_id) values (me, the_question.id, private.today(), operation)
      on conflict on constraint question_attempts_pkey do update set operation_id = excluded.operation_id;
    perform private.mark_explored(me, the_question.entity_id, operation);
    update public.card_progress p set mastered_at = coalesce(p.mastered_at, now()) where p.user_id = me and p.entity_id = the_question.entity_id;
    perform private.add_xp(me, 'mastered', the_question.entity_id, operation);
    -- The third right answer of the day earns a pack. It has no closing date, because it was earned.
    if (select count(*) from public.question_attempts a where a.user_id = me and a.day = private.today() and a.operation_id is not null) >= 3 then
      insert into public.pack_grants (user_id, pack_type, grant_key)
        select me, code, 'learning:' || private.today() from public.pack_types where code = 'learning' and active
        on conflict (user_id, grant_key) do nothing;
    end if;
    perform private.unlock_achievements(me, operation);
  end if;
  return jsonb_build_object(
    'correct', true,
    'fact', (
      select t.text from public.fact_translations t where t.fact_id = the_question.fact_id and t.locale in (in_locale, 'en')
      order by (t.locale = in_locale) desc limit 1
    ),
    'rewards', private.rewards_json(me, operation)
  );
end $$;

-- As before, with stages, XP, the learning pack and achievements.
create or replace function public.my_state(in_locale text default 'en') returns jsonb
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
    -- Learning packs come last, because they can wait and the daily pack cannot.
    'packs', (
      select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'type', g.pack_type, 'size', p.size)
        order by g.pack_type = 'learning', g.valid_on nulls first, g.created_at), '[]')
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
    ),
    'stages', (
      select coalesce(jsonb_object_agg(e.slug, case when p.mastered_at is not null then 'mastered' when p.explored_at is not null then 'explored' else 'discovered' end), '{}')
      from public.card_progress p join public.entities e on e.id = p.entity_id where p.user_id = me
    ),
    'xp', (select coalesce(sum(amount), 0) from public.xp_ledger where user_id = me),
    'rightToday', (select count(*) from public.question_attempts where user_id = me and day = private.today() and operation_id is not null),
    'learningPackToday', exists (select 1 from public.pack_grants where user_id = me and grant_key = 'learning:' || private.today()),
    'achievements', (
      select jsonb_agg(jsonb_build_object('code', a.code, 'goal', a.goal, 'value', least(m.value, a.goal), 'unlocked', u.code is not null) order by a.position)
      from public.achievements a join private.metrics(me) m using (metric)
      left join public.user_achievements u on u.code = a.code and u.user_id = me
    )
  );
end $$;

grant execute on function public.open_pack(uuid, text, text), public.swap_cards(uuid, uuid, jsonb, text),
  public.visit_card(text), public.answer_question(uuid, text, text) to authenticated;
