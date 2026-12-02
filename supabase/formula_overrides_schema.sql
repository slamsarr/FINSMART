-- ====================================================================
-- FINSMART – Table des surcharges de formules (Super-Administrateur)
-- Optionnel : à exécuter dans Supabase Dashboard > SQL Editor
-- Permet la synchronisation cloud des formules modifiées par l'administrateur
-- ====================================================================

create table if not exists public.app_formula_overrides (
  id text primary key default 'default',
  payload jsonb not null default '{"version":1,"engine":{},"metrics":{}}'::jsonb,
  updated_by text,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.app_formula_overrides enable row level security;

-- Tous les utilisateurs connectés peuvent LIRE les formules actives pour leurs calculs
drop policy if exists "formula_overrides_read_authenticated" on public.app_formula_overrides;
create policy "formula_overrides_read_authenticated"
  on public.app_formula_overrides
  for select
  to authenticated
  using (true);

-- Seuls les Super-Administrateurs peuvent CRÉER, MODIFIER ou SUPPRIMER des formules
drop policy if exists "formula_overrides_write_admin" on public.app_formula_overrides;
create policy "formula_overrides_write_admin"
  on public.app_formula_overrides
  for all
  to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

insert into public.app_formula_overrides (id, payload)
values ('default', '{"version":1,"engine":{},"metrics":{}}'::jsonb)
on conflict (id) do nothing;
