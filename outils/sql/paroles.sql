-- Paroles complètes rangées dans le compte (page paroles.html), à exécuter
-- une fois dans Supabase (SQL Editor), après acces-claude.sql.
--
-- - Seul le compte propriétaire lit ses paroles (règle RLS) ; personne ne
--   peut les lire sans être connecté à ce compte.
-- - Claude dépose les textes avec deposer_paroles, qui n'accepte que le
--   jeton de acces_claude (en-tête x-claude-token) et ne fait rien d'autre.
-- - Pour tout effacer : delete from public.paroles;

create table if not exists public.paroles (
  user_id uuid not null references auth.users on delete cascade,
  titre text not null check (length(titre) between 1 and 200),
  texte text not null check (length(texte) <= 30000),
  maj timestamptz not null default now(),
  primary key (user_id, titre)
);
alter table public.paroles enable row level security;
drop policy if exists "lire ses paroles" on public.paroles;
create policy "lire ses paroles" on public.paroles for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.paroles from anon, authenticated;
grant select on public.paroles to authenticated;

-- Dépose (ou remplace) une chanson ; renvoie le nombre de chansons du compte
create or replace function public.deposer_paroles(p_titre text, p_texte text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  u uuid;
  total integer;
begin
  select a.user_id into u from public.acces_claude a
  where a.jeton = (current_setting('request.headers', true)::jsonb ->> 'x-claude-token');
  if u is null then
    raise exception 'jeton refusé' using errcode = '42501';
  end if;
  insert into public.paroles (user_id, titre, texte) values (u, p_titre, p_texte)
  on conflict (user_id, titre) do update set texte = excluded.texte, maj = now();
  select count(*) into total from public.paroles where user_id = u;
  return total;
end $$;
revoke execute on function public.deposer_paroles(text, text) from public;
grant execute on function public.deposer_paroles(text, text) to anon, authenticated;
