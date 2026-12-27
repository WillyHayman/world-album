-- Ready for people: limits, mistake reports, "download my data", "delete my account", and numbers without names.

-- Limits --------------------------------------------------------------------------------------

-- One row per player. A person never gets near the limit. A script does.
create table private.player_pace (
  user_id uuid primary key references auth.users on delete cascade,
  since timestamptz not null default now(),
  calls int not null default 1
);
alter table private.player_pace enable row level security;

-- As before, and at most 240 calls a minute. One tap can take three.
create or replace function private.player() returns uuid
language plpgsql set search_path = '' as $$
declare
  me uuid := auth.uid();
  made int;
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if not exists (select 1 from auth.users where id = me) then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  insert into private.player_pace as p (user_id) values (me)
    on conflict (user_id) do update set
      calls = case when p.since < now() - interval '1 minute' then 1 else p.calls + 1 end,
      since = case when p.since < now() - interval '1 minute' then now() else p.since end
    returning calls into made;
  if made > 240 then raise exception 'too_many'; end if;
  return me;
end $$;

-- Learning packs keep your progress ------------------------------------------------------------

-- Right answers toward the next learning pack. They stay until used, so a missed day costs nothing. At most two
-- wait at any time, so every pack still takes at least one new right answer.
create table public.learning_progress (
  user_id uuid primary key references auth.users on delete cascade,
  answers int not null default 0 check (answers between 0 and 2)
);
alter table public.learning_progress enable row level security;
insert into public.learning_progress
  select user_id, least(count(*), 2) from public.question_attempts a
  where a.day = private.today() and a.operation_id is not null
    and not exists (select 1 from public.pack_grants g where g.user_id = a.user_id and g.grant_key = 'learning:' || private.today())
  group by user_id;

create function private.count_right_answer(player uuid) returns void
language plpgsql set search_path = '' as $$
declare
  now_have int := 1 + coalesce((select answers from public.learning_progress where user_id = player), 0);
begin
  if now_have >= 3 then
    insert into public.pack_grants (user_id, pack_type, grant_key)
      select player, code, 'learning:' || private.today() from public.pack_types where code = 'learning' and active
      on conflict (user_id, grant_key) do nothing;
    -- Today's pack was earned before, so these wait for tomorrow.
    now_have := case when found then 0 else 2 end;
  end if;
  insert into public.learning_progress values (player, now_have) on conflict (user_id) do update set answers = excluded.answers;
end $$;

-- As before, but the third right answer does not have to come on the same day as the first.
create or replace function public.answer_question(question_id uuid, answer text, in_locale text default 'en') returns jsonb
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
    perform private.count_right_answer(me);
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

-- As before, with the progress toward the next learning pack.
alter function public.my_state(text) set schema private;
revoke execute on function private.my_state(text) from authenticated;
create function public.my_state(in_locale text default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  state jsonb := private.my_state(in_locale);
begin
  return state || jsonb_build_object('learningAnswers', coalesce((select answers from public.learning_progress where user_id = auth.uid()), 0));
end $$;

-- Mistakes on cards ----------------------------------------------------------------------------

create table public.card_reports (
  id uuid primary key,
  -- Null for visitors, and after somebody deletes their account.
  user_id uuid references auth.users on delete set null,
  entity_id uuid not null references public.entities on delete restrict,
  message text not null check (length(trim(message)) between 5 and 500),
  status text not null default 'open' check (status in ('open', 'fixed', 'dismissed')),
  created_at timestamptz not null default now(),
  handled_by uuid references public.staff on delete set null,
  handled_at timestamptz
);
create index on public.card_reports (status, created_at);
create index on public.card_reports (user_id);
create index on public.card_reports (entity_id);
alter table public.card_reports enable row level security;
grant select on public.card_reports to authenticated;
create policy "staff" on public.card_reports for select to authenticated using ((select public.my_staff_role()) is not null);

-- Anyone can report a mistake. The app picks report_id once, so a retry does not send it twice.
create function public.report_card(report_id uuid, card_slug text, message text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := case when auth.uid() is not null then private.player() end;
  the_entity uuid;
begin
  if exists (select 1 from public.card_reports r where r.id = report_id) then return; end if;
  select id into the_entity from public.entities where slug = card_slug and status = 'published';
  if the_entity is null then raise exception 'card_not_available'; end if;
  if length(trim(coalesce(report_card.message, ''))) not between 5 and 500 then raise exception 'report_length'; end if;
  -- Ten a day for each player. Visitors have no name to count by, so they share a hundred.
  if (select count(*) from public.card_reports r where r.user_id is not distinct from me and r.created_at > now() - interval '1 day')
    >= (case when me is null then 100 else 10 end) then
    raise exception 'too_many';
  end if;
  insert into public.card_reports (id, user_id, entity_id, message) values (report_id, me, the_entity, trim(report_card.message))
    on conflict (id) do nothing;
end $$;

create function public.handle_report(report_id uuid, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_staff('editor');
begin
  update public.card_reports set status = new_status,
    handled_by = case when new_status <> 'open' then me end, handled_at = case when new_status <> 'open' then now() end
    where id = report_id;
  if not found then raise exception 'That report no longer exists.'; end if;
end $$;

-- Your data ------------------------------------------------------------------------------------

-- Everything we hold about the player, in words where possible.
create function public.my_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
begin
  return jsonb_build_object(
    'account', (
      select jsonb_build_object('id', u.id, 'email', nullif(u.email, ''), 'guest', u.is_anonymous, 'created', u.created_at, 'last_sign_in', u.last_sign_in_at,
        'confirmed_16_or_older', (select age_confirmed_at from public.profiles where user_id = me))
      from auth.users u where u.id = me
    ),
    'cards', (
      select coalesce(jsonb_agg(jsonb_build_object('card', e.slug, 'copies', x.quantity, 'first_collected', x.first_acquired_at) order by x.first_acquired_at, e.slug), '[]')
      from public.user_cards x join public.cards c on c.id = x.card_id join public.entities e on e.id = c.entity_id where x.user_id = me
    ),
    'card_history', (
      select coalesce(jsonb_agg(jsonb_build_object('at', x.at, 'card', e.slug, 'change', x.delta, 'why', x.reason) order by x.id), '[]')
      from public.card_ledger x join public.cards c on c.id = x.card_id join public.entities e on e.id = c.entity_id where x.user_id = me
    ),
    'packs', (
      select coalesce(jsonb_agg(jsonb_build_object('type', g.pack_type, 'received', g.created_at, 'opened', g.opened_at, 'album', a.slug, 'odds', o.odds) order by g.created_at), '[]')
      from public.pack_grants g left join public.pack_openings o on o.grant_id = g.id left join public.albums a on a.id = o.album_id where g.user_id = me
    ),
    'swaps', (
      select coalesce(jsonb_agg(jsonb_build_object('at', x.at, 'received', e.slug) order by x.at), '[]')
      from public.swaps x join public.cards c on c.id = x.card_id join public.entities e on e.id = c.entity_id where x.user_id = me
    ),
    'progress', (
      select coalesce(jsonb_agg(jsonb_build_object('card', e.slug, 'discovered', p.discovered_at, 'explored', p.explored_at, 'mastered', p.mastered_at) order by p.discovered_at), '[]')
      from public.card_progress p join public.entities e on e.id = p.entity_id where p.user_id = me
    ),
    'answers', (
      select coalesce(jsonb_agg(jsonb_build_object('card', e.slug, 'day', q.day, 'wrong', q.wrong, 'right', q.operation_id is not null) order by q.day, e.slug), '[]')
      from public.question_attempts q join public.questions t on t.id = q.question_id join public.entities e on e.id = t.entity_id where q.user_id = me
    ),
    'answers_toward_next_learning_pack', coalesce((select answers from public.learning_progress where user_id = me), 0),
    'xp', (
      select coalesce(jsonb_agg(jsonb_build_object('at', x.at, 'why', x.reason, 'amount', x.amount) order by x.at), '[]') from public.xp_ledger x where x.user_id = me
    ),
    'achievements', (
      select coalesce(jsonb_agg(jsonb_build_object('achievement', x.code, 'at', x.unlocked_at) order by x.unlocked_at), '[]') from public.user_achievements x where x.user_id = me
    ),
    'finished_albums', (
      select coalesce(jsonb_agg(jsonb_build_object('album', a.slug, 'at', d.completed_at) order by d.completed_at), '[]')
      from public.album_completions d join public.albums a on a.id = d.album_id where d.user_id = me
    ),
    'reports', (
      select coalesce(jsonb_agg(jsonb_build_object('at', r.created_at, 'card', e.slug, 'message', r.message, 'status', r.status) order by r.created_at), '[]')
      from public.card_reports r join public.entities e on e.id = r.entity_id where r.user_id = me
    )
  );
end $$;

-- Removes the account and, through the foreign keys, everything that belongs to it.
create function public.delete_me() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.player();
begin
  -- Published cards must keep saying who approved them.
  if exists (select 1 from public.staff where user_id = me) then raise exception 'staff_account'; end if;
  delete from auth.users where id = me;
end $$;

-- Numbers without names ------------------------------------------------------------------------

-- How often a page was opened on a day. Nothing about who opened it.
create table public.page_views (
  day date not null,
  page text not null,
  slug text not null default '',
  views int not null default 0,
  -- Views that began a visit, which means the person came from somewhere else.
  visits int not null default 0,
  primary key (day, page, slug)
);
alter table public.page_views enable row level security;

create function public.count_view(page text, slug text default '', starts_visit boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Only real pages, so nobody can fill the table with made-up ones.
  if (case count_view.page
    when 'card' then not exists (select 1 from public.entities e where e.slug = count_view.slug and e.status = 'published')
    when 'album' then not exists (select 1 from public.albums a where a.slug = count_view.slug and a.status = 'published')
    else count_view.slug <> '' or count_view.page not in ('home', 'albums', 'search', 'collection', 'progress', 'account', 'about', 'privacy', 'terms')
  end) is not false then return; end if;
  insert into public.page_views as v values (private.today(), count_view.page, count_view.slug, 1, coalesce(starts_visit, false)::int)
    on conflict on constraint page_views_pkey do update set views = v.views + 1, visits = v.visits + excluded.visits;
end $$;

-- What happened on one day. Staff do not count as players.
create function private.numbers_for(the_day date) returns table (metric text, value int)
language sql stable set search_path = '' as $$
  with players as materialized (
    select u.id, (u.created_at at time zone 'utc')::date as joined, u.is_anonymous as guest from auth.users u
    where not exists (select 1 from public.staff s where s.user_id = u.id)
      and exists (select 1 from public.pack_grants g where g.user_id = u.id)
  ), newcomers as (select id, guest from players where joined = the_day),
  -- Everyone who comes by is given that day's pack, so the pack says who was here.
  here as materialized (select p.id, p.joined from players p join public.pack_grants g on g.user_id = p.id and g.grant_key = 'daily:' || the_day),
  opened as materialized (
    select o.user_id, o.album_id, (o.opened_at at time zone 'utc')::date as day,
      row_number() over (partition by o.user_id, o.album_id order by o.opened_at) = 1
        and row_number() over (partition by o.user_id order by o.opened_at) > 1 as another_album
    from public.pack_openings o where o.user_id in (select id from players)
  ),
  explored as (select p.user_id, (p.explored_at at time zone 'utc')::date as day from public.card_progress p where p.explored_at is not null and p.user_id in (select id from players)),
  answered as (select a.user_id, a.day, a.wrong, a.operation_id is not null as is_right from public.question_attempts a where a.user_id in (select id from players)),
  swapped as (select s.user_id, (s.at at time zone 'utc')::date as day from public.swaps s where s.user_id in (select id from players)),
  -- Read about a card before having it.
  wandered as (
    select p.user_id, (p.discovered_at at time zone 'utc')::date as day from public.card_progress p
    where p.explored_at is null or p.explored_at > p.discovered_at
  )
  select m, coalesce(n, 0)::int from (values
    ('visits', (select sum(visits) from public.page_views where day = the_day)),
    ('views', (select sum(views) from public.page_views where day = the_day)),
    ('joined', (select count(*) from newcomers)),
    ('joined_opened', (select count(*) from newcomers where id in (select user_id from opened where day = the_day))),
    ('joined_explored', (select count(*) from newcomers where id in (select user_id from explored where day = the_day))),
    ('joined_answered', (select count(*) from newcomers where id in (select user_id from answered where day = the_day and is_right))),
    ('joined_saved', (select count(*) from newcomers where not guest)),
    ('active', (select count(*) from here)),
    ('returned_1', (select count(*) from here where joined = the_day - 1)),
    ('returned_7', (select count(*) from here where joined = the_day - 7)),
    ('returned_30', (select count(*) from here where joined = the_day - 30)),
    ('packs', (select count(*) from opened where day = the_day)),
    ('explored', (select count(*) from explored where day = the_day)),
    ('right_answers', (select count(*) from answered where day = the_day and is_right)),
    ('wrong_answers', (select sum(wrong) from answered where day = the_day)),
    ('swaps', (select count(*) from swapped where day = the_day)),
    ('reports', (select count(*) from public.card_reports where (created_at at time zone 'utc')::date = the_day)),
    -- Weekly Meaningful Collectors, over the seven days that end here. See docs/ANALYTICS.md.
    ('collectors', (
      select count(*) from players p
      where p.id in (select user_id from opened where day between the_day - 6 and the_day union select user_id from swapped where day between the_day - 6 and the_day)
        and p.id in (select user_id from explored where day between the_day - 6 and the_day union select user_id from answered where day between the_day - 6 and the_day)
        and p.id in (
          select user_id from swapped where day between the_day - 6 and the_day
          union select user_id from opened where another_album and day between the_day - 6 and the_day
          union select user_id from wandered where day between the_day - 6 and the_day
        )
    ))
  ) all_numbers(m, n)
$$;

-- Finished days are written down, because guests who stop playing are deleted after 30 days.
create table public.daily_numbers (
  day date not null,
  metric text not null,
  value int not null,
  primary key (day, metric)
);
alter table public.daily_numbers enable row level security;

-- Also catches up on days that were missed.
create function private.write_daily_numbers() returns void
language sql security definer set search_path = '' as $$
  insert into public.daily_numbers
  select d.day::date, n.metric, n.value
  from generate_series(
    greatest(private.today() - 31, (select min((created_at at time zone 'utc')::date) from public.pack_grants)), private.today() - 1, interval '1 day'
  ) d(day), private.numbers_for(d.day::date) n
  where not exists (select 1 from public.daily_numbers x where x.day = d.day::date)
  on conflict do nothing
$$;
-- After midnight UTC and before unused guests are deleted.
select cron.schedule('write daily numbers', '20 0 * * *', 'select private.write_daily_numbers()');

create function public.numbers(days int default 60) returns table (day date, counts jsonb)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform private.require_staff('editor');
  perform private.write_daily_numbers();
  return query
    select x.day, jsonb_object_agg(x.metric, x.value) from public.daily_numbers x where x.day > private.today() - least(numbers.days, 400) group by x.day
    union all select private.today(), jsonb_object_agg(n.metric, n.value) from private.numbers_for(private.today()) n;
end $$;

-- How each card is doing, over the last 30 days for views and always for the rest.
create function public.card_numbers() returns table (slug text, name text, views int, explored int, mastered int, wrong int, open_reports int)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform private.require_staff('editor');
  return query
    select e.slug::text, t.name,
      coalesce((select sum(v.views) from public.page_views v where v.page = 'card' and v.slug = e.slug and v.day > private.today() - 30), 0)::int,
      (select count(*) from public.card_progress p where p.entity_id = e.id and p.explored_at is not null)::int,
      (select count(*) from public.card_progress p where p.entity_id = e.id and p.mastered_at is not null)::int,
      coalesce((select sum(a.wrong) from public.question_attempts a join public.questions q on q.id = a.question_id where q.entity_id = e.id), 0)::int,
      (select count(*) from public.card_reports r where r.entity_id = e.id and r.status = 'open')::int
    from public.entities e join public.entity_translations t on t.entity_id = e.id and t.locale = 'en'
    where e.status = 'published' order by 4 desc, 3 desc, 2;
end $$;

grant execute on function public.report_card(uuid, text, text), public.count_view(text, text, boolean) to anon, authenticated;
grant execute on function public.my_state(text), public.my_data(), public.delete_me(), public.handle_report(uuid, text),
  public.numbers(int), public.card_numbers() to authenticated;
