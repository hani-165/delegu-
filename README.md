# Portail des cours

Plateforme simple orientée vers un usage multi-espaces :

- plusieurs déléguées peuvent créer un compte et gérer leur propre espace
- les étudiants consultent et téléchargent **sans compte**
- **aucune authentification étudiant**
- l’authentification Supabase est réservée aux déléguées pour publier et gérer leur contenu

## Pages

- `index.html` : page publique de consultation et téléchargement (aucun compte requis)
- `admin.html` : espace des déléguées (inscription + connexion requises)
- `dashboard.html` et `espace-delegue.html` : redirections vers `admin.html` (anciens doublons supprimés)

## Architecture actuelle

Le site est maintenant branché sur **Supabase** :

- **Base de données Postgres** : tables `delegates`, `documents` et `announcements`
- **Supabase Storage** : stockage réel des fichiers (bucket `documents`)
- **Supabase Auth** : inscription et connexion des déléguées (email + mot de passe)
- **Supabase Realtime** : la liste des documents et des annonces se met à jour automatiquement, en direct, sur tous les appareils connectés au site

Résultat : chaque déléguée publie dans son propre espace, et chaque étudiant accède uniquement à l’espace de sa déléguée via un lien public dédié.

## Mise en place (à faire une seule fois)

### 1. Créer un projet Supabase
Sur [supabase.com](https://supabase.com), créez un nouveau projet gratuit.

### 2. Créer les tables et les règles de sécurité
Dans Supabase, ouvrez **SQL Editor** et exécutez :

```sql
create table delegates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null,
  space_name text not null,
  space_slug text not null unique,
  created_at timestamptz not null default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  delegate_id uuid not null references delegates(id) on delete cascade,
  title text not null,
  subject text not null,
  teacher text not null,
  category text not null,
  description text,
  file_path text not null,
  file_name text not null,
  file_size bigint,
  file_type text,
  created_at timestamptz not null default now()
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  delegate_id uuid not null references delegates(id) on delete cascade,
  title text not null,
  message text not null,
  date date not null,
  created_at timestamptz not null default now()
);

alter table delegates enable row level security;
alter table documents enable row level security;
alter table announcements enable row level security;

-- Lecture publique (les étudiants n'ont pas de compte)
create policy "Public read delegates" on delegates for select using (true);
create policy "Public read documents" on documents for select using (true);
create policy "Public read announcements" on announcements for select using (true);

-- Ecriture réservée à la déléguée propriétaire de son espace
create policy "Delegate create own profile"
on delegates for insert
with check (auth.uid() = user_id);

create policy "Delegate update own profile"
on delegates for update
using (auth.uid() = user_id);

create policy "Delegate delete own profile"
on delegates for delete
using (auth.uid() = user_id);

create policy "Delegate insert own documents"
on documents for insert
with check (
  exists (
    select 1
    from delegates d
    where d.id = delegate_id and d.user_id = auth.uid()
  )
);

create policy "Delegate update own documents"
on documents for update
using (
  exists (
    select 1
    from delegates d
    where d.id = delegate_id and d.user_id = auth.uid()
  )
);

create policy "Delegate delete own documents"
on documents for delete
using (
  exists (
    select 1
    from delegates d
    where d.id = delegate_id and d.user_id = auth.uid()
  )
);

create policy "Delegate insert own announcements"
on announcements for insert
with check (
  exists (
    select 1
    from delegates d
    where d.id = delegate_id and d.user_id = auth.uid()
  )
);

create policy "Delegate update own announcements"
on announcements for update
using (
  exists (
    select 1
    from delegates d
    where d.id = delegate_id and d.user_id = auth.uid()
  )
);

create policy "Delegate delete own announcements"
on announcements for delete
using (
  exists (
    select 1
    from delegates d
    where d.id = delegate_id and d.user_id = auth.uid()
  )
);
```

Si vous avez déjà les anciennes tables, ajoutez les colonnes `delegate_id` et la table `delegates` avant d’activer ces nouvelles policies.

### 3. Activer le temps réel sur les deux tables
Dans **Database > Replication**, activez la réplication (realtime) pour `documents` et `announcements`.

Activez aussi `REPLICA IDENTITY FULL` sur les deux tables, pour que les suppressions incluent le titre du document ou de l'annonce (nécessaire pour des notifications complètes) :

```sql
alter table documents replica identity full;
alter table announcements replica identity full;
```

### 4. Créer le bucket de stockage
Dans **Storage**, créez un bucket nommé exactement `documents` et cochez **Public**.

Puis, dans **SQL Editor**, exécutez :

```sql
create policy "Public read documents bucket"
on storage.objects for select
using ( bucket_id = 'documents' );

create policy "Authenticated upload documents bucket"
on storage.objects for insert
with check ( bucket_id = 'documents' and auth.role() = 'authenticated' );

create policy "Authenticated delete documents bucket"
on storage.objects for delete
using ( bucket_id = 'documents' and auth.role() = 'authenticated' );
```

### 5. Laisser les déléguées créer leurs comptes
Chaque déléguée peut utiliser le formulaire d’inscription de `admin.html`, puis créer son espace (nom + slug).

Les étudiants n’ont besoin d’aucun compte : ils utilisent un lien dédié au format `index.html?espace=VOTRE_SLUG`.

### 6. Renseigner les clés dans le projet
Ouvrez `assets/js/config.js` et remplacez les valeurs par celles de **Project Settings > API** :

```js
window.SUPABASE_CONFIG = {
  url: "https://VOTRE-PROJET.supabase.co",
  anonKey: "VOTRE_CLE_ANON_PUBLIQUE"
};
```

Utilisez bien la clé **anon public**, jamais la clé `service_role` (celle-ci ne doit jamais être utilisée côté navigateur).

## Utilisation

- Les étudiants ouvrent uniquement le lien public de leur déléguée (`index.html?espace=slug`) : recherche, filtre par matière, téléchargement direct, aucune connexion.
- Chaque déléguée ouvre `admin.html`, s’inscrit/se connecte, crée son espace, puis :
  - publie un document (titre, matière, professeur, type, description, fichier)
  - publie une annonce
  - supprime un document ou une annonce
  - change son mot de passe

## Sécurité

- La clé `anon` est publique par nature : la sécurité réelle vient des règles **Row Level Security** définies ci-dessus (lecture publique, écriture réservée à la propriétaire de chaque espace).
- Ne partagez jamais la clé `service_role`.
- Chaque compte déléguée ne peut modifier que son propre espace grâce aux policies basées sur `auth.uid()`.

## Notifications (son, vibration, navigateur)

Chaque publication, modification ou suppression déclenche automatiquement, sur toutes les pages ouvertes (site public et espace délégué) :

- une notification visuelle (toast) en bas ou en haut de l'écran
- un son court généré nativement (aucun fichier audio à héberger)
- une vibration sur les appareils compatibles (Android principalement)
- une notification système du navigateur si l'onglet n'est pas au premier plan et que la permission a été accordée

Le bouton en forme de cloche dans l'en-tête permet à chacun de couper le son/la vibration (la notification visuelle reste toujours affichée). Ce réglage est stocké localement dans le navigateur de chaque visiteur.

**Limites à connaître :**
- Safari sur iPhone/iPad ne supporte pas l'API de vibration (limitation d'Apple, pas du site).
- Le son ne peut jouer qu'après au moins une interaction de l'utilisateur avec la page (règle imposée par tous les navigateurs pour éviter les sons intempestifs).
- Les notifications système nécessitent que l'utilisateur clique une fois sur la cloche pour autoriser la permission.

## Fichiers principaux

- `assets/css/app.css`
- `assets/js/config.js` (à modifier avec vos identifiants Supabase)
- `assets/js/supabase-client.js`
- `assets/js/shared.js`
- `assets/js/notifications.js`
- `assets/js/index.js`
- `assets/js/admin.js`
