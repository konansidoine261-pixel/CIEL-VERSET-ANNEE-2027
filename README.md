# Ton Verset de l'Année 2027 · Élargissement Divin (CIEL)

Site de tirage de versets exclusifs : un verset par personne, jamais attribué deux fois.

- **Hébergement du site** : Vercel (gratuit, offre Hobby)
- **Base de données** : Supabase (PostgreSQL, gratuit)
- **Contenu** : `index.html` (le site), `assets/` (images, PDF), `api/` (le serveur), `supabase/` (la base)

---

## Étape 1 — Base de données Supabase

**✅ Déjà fait le 29/12/2026** sur le projet `abffnuxoijobaqdqoiob` : tables, fonctions de tirage et 535 versets installés et vérifiés.
Il reste seulement à récupérer l'adresse de connexion (point 5 ci-dessous).

<details><summary>Pour refaire l'installation sur un autre projet</summary>


1. Créez un compte sur **supabase.com**, puis **New project**.
   - Nom : `ton-verset-2027`
   - Mot de passe de la base : choisissez-en un **sans caractères spéciaux** (lettres et chiffres), notez-le.
   - Projet : **abffnuxoijobaqdqoiob** (région Irlande, eu-west-1). Le site Vercel est réglé sur Dublin (`dub1`), juste à côté.
2. Une fois le projet prêt, ouvrez **SQL Editor** → **New query**.
3. Copiez tout le contenu de `supabase/migrations/20261229150000_schema_tirage_versets.sql`, collez, cliquez **Run**. Résultat attendu : « Success ».
4. Nouvelle requête : copiez `supabase/migrations/20261229150100_catalogue_535_versets.sql`, collez, **Run**. Résultat attendu : `versets_au_catalogue = 535`.
5. Cliquez sur **Connect** (en haut) → onglet **Connection string** → **Transaction pooler**.
   Copiez l'adresse (elle commence par `postgresql://postgres.` et finit par `:6543/postgres`)
   et remplacez `[YOUR-PASSWORD]` par le mot de passe de l'étape 1. C'est votre **DATABASE_URL**.

## Étape 2 — Mettre le code sur GitHub (environ 5 min)

1. Créez un compte sur **github.com**, puis **New repository** → nom `ton-verset-2027` → **Private** → **Create repository**.
2. Cliquez sur **uploading an existing file**.
3. Glissez **tout le contenu** du dossier (`index.html`, `package.json`, `vercel.json`, et les dossiers `api`, `assets`, `supabase`).
4. Cliquez **Commit changes**.

## Étape 3 — Déployer sur Vercel (environ 5 min)

1. Créez un compte sur **vercel.com** avec **Continue with GitHub**.
2. **Add New… → Project** → importez `ton-verset-2027`.
3. Framework Preset : **Other**. Ne touchez pas aux autres réglages de build.
4. Ouvrez **Environment Variables** et ajoutez :
   | Nom | Valeur |
   |---|---|
   | `DATABASE_URL` | l'adresse copiée à l'étape 1.5 |
   | `ADMIN_PASSWORD` | un mot de passe long pour l'onglet Administration |
5. Cliquez **Deploy**. Après 1 à 2 minutes, Vercel affiche l'adresse du site (`https://ton-verset-2027.vercel.app` ou proche).

## Étape 4 — Vérifier (5 min)

1. Ouvrez `https://VOTRE-SITE.vercel.app/api/health` : vous devez voir `{"ok":true,"status":"active","total":535,"used":0}`.
2. Ouvrez le site : le bandeau jaune « mode démonstration » ne doit **plus** apparaître.
3. Faites un tirage avec votre numéro sur un téléphone, puis refaites-le sur un autre téléphone : le même verset doit revenir.
4. Onglet **Administration** → mot de passe `ADMIN_PASSWORD` → le tirage apparaît.

## Avant l'événement

- Supprimez les tirages de test : SQL Editor → contenu de `supabase/scripts/reset_avant_evenement.sql` → **Run**.
- **Supabase gratuit met le projet en pause après 7 jours sans visite.** Ouvrez le site ou le tableau de bord Supabase
  au moins une fois par semaine avant l'événement, et vérifiez `/api/health` le jour J.
- Pour une adresse personnalisée (ex. `verset.ciel-bingerville.org`) : Vercel → Project → **Settings → Domains**.

## En cas de problème

| Symptôme | Cause probable |
|---|---|
| Le bandeau « mode démonstration » reste affiché | `DATABASE_URL` absente ou fausse → Vercel → Settings → Environment Variables, puis **Redeploy** |
| `/api/health` affiche `NO_CAMPAIGN` | la migration du catalogue (`…_catalogue_535_versets.sql`) n'a pas été exécutée |
| Admin : « mot de passe pas encore configuré » | ajoutez `ADMIN_PASSWORD`, puis **Redeploy** |
| Erreur de connexion à la base | utilisez bien le **Transaction pooler** (port 6543) et le bon mot de passe |

Toute modification des variables d'environnement nécessite un **Redeploy** (Vercel → Deployments → ⋯ → Redeploy).
