# Flashcards — Application de révision

Une application web de **fiches de révision** (flashcards) pour apprendre et réviser du contenu question/réponse. Simple, rapide, et utilisable sur téléphone comme sur ordinateur.

➡️ **[Lien vers l'application démo](https://TON_PROJET.vercel.app)** (à configurer)

---

## Fonctionnalités

- Créer des cartes question/réponse
- Organiser les cartes en **decks** (paquets thématiques)
- Mode **révision** : retourner la carte, marquer "connue" ou "pas connue"
- Filtres (toutes / connues / à réviser)
- Recherche textuelle dans les cartes
- Tri par deck
- Import / Export des cartes en JSON
- Mode sombre / mode clair
- **Compte utilisateur** avec connexion email
- **Données synchronisées en ligne** (accessibles depuis n'importe quel appareil)

---

## Ce qu'on a fait — résumé pour les curieux

### Au départ

L'application existait déjà en **HTML/CSS/JavaScript pur**, mais elle stockait toutes les données dans le **localStorage** du navigateur. Conséquence : si tu changes d'appareil ou que tu vides le cache, tu perds tes cartes. Et impossible d'avoir un compte utilisateur.

### Ce qu'on a ajouté

#### 1. Un backend d'authentification avec Supabase

[Supabase](https://supabase.com) est une plateforme open-source qui fournit :
- Une **base de données PostgreSQL** (pour stocker les cartes en ligne)
- Un **système d'authentification** (pour créer un compte et se connecter)
- Des **API automatiques** (pour que l'app puisse parler à la base de données)
- Le tout avec un **plan gratuit** très généreux (500 Mo de base de données gratuit)

**Pourquoi Supabase plutôt que Firebase ?**
- C'est open-source (pas de dépendance envers un fournisseur)
- La base de données est du **vrai SQL** (PostgreSQL), plus puissant que Firebase
- On peut auto-héberger si on veut
- Le SDK JavaScript est très simple à intégrer

#### 2. Un écran de connexion / inscription

Avant, l'app s'ouvrait directement. Maintenant, elle demande de se connecter :
- **Inscription** avec un email et un mot de passe
- **Connexion** avec son compte
- Les données sont attachées au compte : chaque utilisateur ne voit que ses propres cartes

#### 3. La persistance en ligne

Avant : `localStorage` → les cartes restent sur l'appareil.
Maintenant : **base de données Supabase** → les cartes sont stockées en ligne, accessibles depuis n'importe quel navigateur où on se connecte avec son compte.

#### 4. La sécurité (Row Level Security)

On a configuré des **politiques de sécurité** au niveau de la base de données. Même si quelqu'un connaît l'URL de l'API, il ne peut pas voir ou modifier les cartes d'un autre utilisateur. C'est géré directement par PostgreSQL.

---

## Les fichiers du projet

| Fichier | Rôle |
|---|---|
| `index.html` | La page principale (structure de l'interface) |
| `style.css` | Le design (couleurs, animations, responsive) |
| `app.js` | Le cerveau de l'application (logique, actions, rendu) |
| `supabase-config.js` | La configuration de connexion à Supabase (URL et clé publique) |
| `auth.js` | L'écran de connexion / inscription |
| `schema.sql` | Le script SQL pour créer la table dans la base de données |
| `Dockerfile` | Pour déployer avec Docker (optionnel) |

---

## Comment reproduire ce projet

### 1. Créer un compte Supabase

1. Va sur [supabase.com](https://supabase.com)
2. Crée un compte (gratuit)
3. Crée un nouveau projet
4. Dans les paramètres du projet, récupère :
   - L'**URL du projet** (Settings > API > Project URL)
   - La **clé publishable** (Settings > API > API Keys)

### 2. Configurer l'application

Ouvre `supabase-config.js` et remplace les valeurs :

```js
const SUPABASE_URL = 'https://ton-projet.supabase.co';
const SUPABASE_ANON_KEY = 'ta_cle_publishable';
```

### 3. Créer la table dans la base de données

1. Dans le dashboard Supabase, va dans **SQL Editor**
2. Exécute le contenu de `schema.sql` (ça crée la table `flashcards` avec les bonnes permissions)

### 4. Activer l'authentification

1. Dans Supabase, va dans **Authentication > Sign In / Providers**
2. Vérifie que **Email** est activé
3. Décoche **Confirm email** si tu veux permettre l'inscription sans confirmation par email

### 5. Lancer l'application

Tu peux ouvrir `index.html` directement dans ton navigateur (double-clic dessus), ou utiliser un serveur local :

```bash
# Avec Python
python -m http.server 8080

# Avec Node.js
npx serve .
```

### 6. (Optionnel) Déployer en ligne sur Vercel

1. Crée un compte sur [github.com](https://github.com)
2. Crée un nouveau dépôt et upload les fichiers du projet
3. Crée un compte sur [vercel.com](https://vercel.com)
4. Importe ton dépôt GitHub
5. Vercel détecte automatiquement que c'est un site statique → déploie en 1 clic
6. Tu obtiens un lien public du style `ton-projet.vercel.app`

**Avantages de Vercel :**
- Hébergement gratuit
- HTTPS automatique (sécurisé)
- Redéploiement automatique à chaque `git push`
- Pas de configuration nécessaire pour un site statique

---

## Technologies utilisées

| Technologie | Rôle |
|---|---|
| HTML5 / CSS3 | Interface utilisateur |
| JavaScript vanilla (ES6+) | Logique applicative |
| Supabase | Backend : base de données + authentification + API |
| PostgreSQL | Base de données relationnelle |
| Nginx / Docker | Optionnel : conteneurisation et déploiement |

---

## L'IA dans ce projet

Ce projet a été réalisé avec l'aide d'**OpenCode**, un assistant de codage IA. Le rôle de l'IA a été de :
- Analyser le code existant et comprendre son fonctionnement
- Suggérer l'architecture backend (Supabase plutôt qu'autre chose)
- Écrire l'intégralité du code d'authentification et de persistance
- Guider pas à pas la configuration du projet Supabase
- Adapter le code aux évolutions récentes de l'interface Supabase
- Rédiger cette documentation

---

## Licence

MIT — libre d'utiliser, modifier et partager.
