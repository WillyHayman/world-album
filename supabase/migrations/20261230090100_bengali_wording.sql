-- Not everyone who was killed was a student. Changes the card only where the old wording still stands.
do $$
declare
  old constant text := 'International Mother Language Day, 21 February, honours students killed in Dhaka in 1952 defending the Bengali language.';
  new constant text := 'International Mother Language Day, 21 February, honours people, many of them students, killed in Dhaka in 1952 defending Bengali.';
begin
  update public.fact_translations set text = new where locale = 'en' and text = old;
  update public.card_drafts set doc = replace(doc::text, old, new)::jsonb where slug = 'bengali';
  update public.card_drafts set live_doc = replace(live_doc::text, old, new)::jsonb where slug = 'bengali' and live_doc is not null;
end $$;
