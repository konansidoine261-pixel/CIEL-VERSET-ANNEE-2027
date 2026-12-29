-- À exécuter UNE SEULE FOIS, juste avant l'ouverture officielle, pour effacer les tirages de test.
-- Attention : supprime tous les participants et toutes les attributions.
truncate public.verse_assignments, public.participants, public.audit_log restart identity;
update public.campaigns set status = 'active' where year = 2027;
select (select count(*) from public.bible_verses where is_enabled) as versets_disponibles;
