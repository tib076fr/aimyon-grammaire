-- Accès en LECTURE SEULE de Claude à la liste « Mes mots », à exécuter
-- une fois dans Supabase (SQL Editor). Remplacez VOTRE_EMAIL avant.
--
-- - La table acces_claude n'a aucune règle RLS : personne ne peut la lire
--   ni l'écrire par l'API, seule la fonction ci-dessous s'en sert.
-- - La fonction ne renvoie que la liste « Mes mots » (mots et notes) du
--   compte lié, et seulement si la requête porte le bon jeton dans
--   l'en-tête « x-claude-token ».
-- - Pour couper l'accès : delete from public.acces_claude;

create table if not exists public.acces_claude (
  jeton text primary key default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  user_id uuid not null references auth.users on delete cascade
);
alter table public.acces_claude enable row level security;
revoke all on public.acces_claude from anon, authenticated;

create or replace function public.mots_pour_claude()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((p.donnees -> 'valeurs' ->> 'aimyon-grammaire:mes-mots')::jsonb, '[]'::jsonb)
  from public.acces_claude a
  join public.progression p on p.user_id = a.user_id
  where a.jeton = (current_setting('request.headers', true)::jsonb ->> 'x-claude-token')
$$;
revoke execute on function public.mots_pour_claude() from public;
grant execute on function public.mots_pour_claude() to anon, authenticated;

-- Crée le jeton et l'affiche (à copier dans le formulaire sécurisé de Claude)
insert into public.acces_claude (user_id)
select id from auth.users where email = 'VOTRE_EMAIL'
returning jeton;
