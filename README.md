<div align="center">

<img src="public/brand/icone.svg" alt="" height="72">

# CRA Manager

**Comptes rendus d'activité, congés, clients et missions, dans une seule application.**

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

</div>

CRA Manager remplace les fichiers et les e-mails échangés chaque mois entre les salariés d'une entreprise et leur direction. Le salarié complète son mois, signe et envoie. L'administrateur voit ce qui attend une décision et valide.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Rôles](#rôles)
- [Architecture](#architecture)
- [Démarrage rapide](#démarrage-rapide)
- [Configuration](#configuration)
- [Mise en production](#mise-en-production)
- [Première utilisation](#première-utilisation)
- [Sécurité et données](#sécurité-et-données)
- [Commandes](#commandes)
- [Structure du projet](#structure-du-projet)

## Fonctionnalités

| Domaine | Ce que fait l'application |
| --- | --- |
| **Comptes rendus d'activité** | Saisie par journée, demi-journée ou en heures. Le mois se complète en un clic, congés et jours fériés déjà en place. Signature, envoi, validation ou retour avec motif, puis verrouillage. |
| **PDF** | Version complète pour l'entreprise, ou version limitée à un client. Le document validé est figé. |
| **Congés et absences** | Demande avec décompte et solde avant envoi, justificatif, validation par l'administrateur. Une absence validée apparaît d'elle-même dans le CRA. |
| **Calendrier d'équipe** | Vue par mois ou par semaine, filtrée par salarié, client ou mission. |
| **Clients et missions** | Contacts, dates, taux journalier, bon de commande, jours vendus et salariés affectés. |
| **Salariés** | Invitation par e-mail, temps partiel, soldes de départ, départ et conservation des données. |
| **Paramètres** | Pour chacun : profil, mot de passe, double authentification, appareils connectés, export de ses données. Pour l'administrateur : coordonnées, logo, mentions légales, date limite des CRA, conservation et journal d'activité. |

## Rôles

| Rôle | Accès |
| --- | --- |
| **Salarié** | Ses CRA, ses congés et le calendrier de l'équipe. Le motif d'absence d'un collègue ne lui est jamais communiqué. |
| **Administrateur** | Toute la gestion. Un dirigeant n'est pas compté parmi les salariés : ni CRA, ni congés, ni calendrier. |
| **Administrateur et salarié** | Les deux, avec la case « Fait aussi partie des salariés » sur sa fiche. |

## Architecture

```mermaid
flowchart LR
  N[Navigateur] -->|HTTPS| C[Caddy]
  C --> A[Application Next.js]
  A --> P[(PostgreSQL)]
  A -->|SMTP| M[Service d'e-mail]
  S[Sauvegarde quotidienne] --> P
```

| Couche | Technologies |
| --- | --- |
| Interface | Next.js 16 (App Router), React 19, Tailwind CSS 4, Radix UI |
| Serveur | Actions serveur Next.js, validation Zod, droits contrôlés côté serveur |
| Données | PostgreSQL 17, Drizzle ORM ; justificatifs et PDF stockés en base |
| Authentification | Better Auth, appelé uniquement depuis le serveur |
| Documents | React PDF, sans navigateur sur le serveur |
| Production | Docker Compose, HTTPS automatique avec Caddy |

## Démarrage rapide

**Prérequis :** Node.js 22 ou plus, [pnpm](https://pnpm.io/fr/installation) et Docker.

```sh
pnpm install
cp .env.example .env
```

Dans `.env`, pour un poste de développement :

```dotenv
APP_URL=http://localhost:3000
DATABASE_URL=postgres://cra:cra@127.0.0.1:5441/cra
SMTP_URL=smtp://127.0.0.1:1031
# Résultat de : openssl rand -base64 32
AUTH_SECRET=
```

Puis :

```sh
pnpm services     # PostgreSQL et boîte e-mail de test
pnpm db:migrate   # crée ou met à jour la base
pnpm dev
```

| Adresse | Contenu |
| --- | --- |
| http://localhost:3000 | L'application |
| http://127.0.0.1:8031 | Les e-mails envoyés en développement |

Pour partir d'un jeu de données fictif plutôt que d'une base vide (dix salariés, quatre clients, six mois de CRA et de congés), lancer `pnpm db:demo` : avant la première inscription, il crée aussi une administratrice ; juste après, il s'ajoute autour du compte administrateur déjà créé. Il est refusé dès que la base contient un salarié ou un client.

## Configuration

| Variable | Rôle | Production | Développement |
| --- | --- | :---: | :---: |
| `DOMAINE` | Nom de domaine, sans `https://` | Requis | |
| `APP_URL` | Adresse publique, sans barre finale | Requis | Requis |
| `AUTH_SECRET` | Protège les sessions et chiffre les clés de double authentification | Requis | Requis |
| `POSTGRES_PASSWORD` | Mot de passe de la base, lettres et chiffres seulement | Requis | |
| `SMTP_URL` | Service d'envoi des e-mails | Requis | Requis |
| `MAIL_FROM` | Expéditeur des e-mails | Requis | Requis |
| `DATABASE_URL` | Adresse de la base ; calculée par `compose.yml` en production | | Requis |
| `TEST_ADMINS` | Administrateurs d'essai, ignorés hors de `localhost` | | Facultatif |

> [!IMPORTANT]
> Le fichier `.env` n'est jamais versionné. Conserver `AUTH_SECRET` en lieu sûr, en dehors du serveur.

## Mise en production

**Prérequis :** un serveur Linux avec Docker (2 vCPU, 4 Go de mémoire, 40 Go de disque), les ports 80 et 443 ouverts et un nom de domaine qui pointe vers lui.

```sh
# Copier les sources sur le serveur, puis depuis leur dossier :
cp .env.example .env        # renseigner chaque ligne
docker compose up -d --build
```

Le certificat HTTPS est obtenu automatiquement et la base est mise à jour à chaque démarrage. `https://<domaine>/api/sante` répond `200` quand l'application et la base fonctionnent.

Mise à jour, restauration, export et dépannage : **[guide d'exploitation](docs/02-exploitation.md)**.

## Première utilisation

1. Ouvrir l'application. Tant qu'aucun compte n'existe, elle propose de créer celui de l'administrateur. Un e-mail de validation part aussitôt : le compte n'est actif qu'une fois son lien confirmé (24 heures). L'envoi des e-mails doit donc être réglé avant cette étape. Rien reçu ou adresse mal saisie : recommencer l'inscription remplace le compte en attente.
2. Vérifier les **Paramètres** (coordonnées, logo), puis, dans **Congés**, les types d'absence et les jours fériés.
3. Créer les **Clients et missions**.
4. Ajouter les **Salariés** avec leur solde de départ. Chacun reçoit son invitation par e-mail.

> [!WARNING]
> La première personne inscrite devient administratrice. Créer ce compte dès la mise en ligne, avant de partager l'adresse. L'inscription se ferme ensuite.

## Sécurité et données

- **Mots de passe** hachés, 8 caractères au minimum ; ceux qui sont trop faciles à deviner sont refusés.
- **Blocage** de 15 minutes après 5 échecs de connexion.
- **Sessions** fermées après 30 minutes d'inactivité, et au plus tard après 12 heures.
- **Double authentification** facultative, à activer dans Paramètres, « Mot de passe et sécurité ».
- **Journal** des actions sensibles, enregistré en base.
- **Sauvegarde** complète chaque nuit, conservée 30 jours. Elle reste sur le serveur : la recopier ailleurs.
- **Données personnelles** : export par salarié, durée de conservation réglable et effacement après un départ.

## Commandes

| Commande | Effet |
| --- | --- |
| `pnpm dev` | Lance l'application en développement |
| `pnpm build` | Compile la version de production |
| `pnpm typecheck` | Contrôle les types |
| `pnpm services` | Démarre la base et la boîte e-mail de test |
| `pnpm db:generate` | Prépare une migration après un changement du schéma |
| `pnpm db:migrate` | Applique les migrations |
| `pnpm db:demo` | Remplit une base vide, ou qui n'a que son compte administrateur, de données fictives |
| `pnpm admin:create <prénom> <nom> <e-mail>` | Invite un administrateur par e-mail |

## Structure du projet

```text
.
├── src
│   ├── app           Écrans et routes
│   ├── components    Composants d'interface
│   ├── domain        Règles métier : dates, jours fériés, congés, CRA
│   └── server        Base, droits, opérations, PDF, e-mails
├── drizzle           Migrations de la base
├── scripts           Migration, création d'administrateur, démonstration
├── docker            HTTPS, sauvegarde, restauration, export
├── docs              Guide d'exploitation
├── public            Pictogramme par défaut
├── compose.yml       Services de production
└── compose.dev.yml   Services de développement
```
