-- The National Museums of Kenya gives an older date than the card did. Changes the card only where the old wording still stands.
do $$
declare
  old constant text := 'A boy who lived about 1.5 million years ago was found near Lake Turkana. Much of his skeleton was still there.';
  new constant text := 'A boy who lived more than 1.5 million years ago was found near Lake Turkana. Much of his skeleton was still there.';
begin
  update public.fact_translations set text = new where locale = 'en' and text = old;
  update public.card_drafts set doc = replace(doc::text, old, new)::jsonb where slug = 'kenya';
  update public.card_drafts set live_doc = replace(live_doc::text, old, new)::jsonb where slug = 'kenya' and live_doc is not null;
end $$;
