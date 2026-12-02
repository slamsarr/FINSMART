-- ====================================================================
-- FINSMART – Attribution des privilèges Super-Administrateur
-- Compte : slamsarr@gmail.com
-- À exécuter dans : Supabase Dashboard > SQL Editor > New query
-- ====================================================================

-- 1. Ajouter l'email dans la liste permanente des administrateurs autorisés
insert into public.app_admins (email)
values ('slamsarr@gmail.com')
on conflict (email) do nothing;

-- 2. Activer immédiatement le rôle Super-Administrateur sur le profil existant
update public.profiles
set is_admin = true
where lower(email) = lower('slamsarr@gmail.com');

-- 3. Vérification du statut
select id, nom_complet, email, is_admin, credits_balance
from public.profiles
where lower(email) = lower('slamsarr@gmail.com');
