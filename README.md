# Fashion E-commerce By S!mpleCode

**A modern e-commerce platform built with Next.js, PostgreSQL and Drizzle ORM.**

Developed and presented by **S!mpleCode – Digital Solutions & Software Development**.

---

# 🇫🇷 Documentation française

## 1. Présentation

Fashion E-commerce est une plateforme de commerce électronique conçue pour présenter et gérer une boutique en ligne spécialisée dans la vente de vêtements, chaussures et accessoires.

Ce projet démontre la conception d'une application web moderne intégrant un catalogue de produits, une gestion des utilisateurs, des commandes et une interface d'administration.

## 2. Fonctionnalités

- Catalogue et consultation des produits.
- Gestion des catégories, images et variantes.
- Panier et processus de commande.
- Authentification et gestion des rôles.
- Interface d'administration.
- Gestion des stocks et des commandes.
- Stockage des images avec ImageKit.
- Base de données PostgreSQL.

## 3. Technologies utilisées

| Domaine | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styles | Tailwind CSS |
| Backend | Next.js API |
| Base de données | PostgreSQL |
| ORM | Drizzle ORM |
| Authentification | Auth.js |
| Validation | Zod |
| Images | ImageKit |
| Conteneurisation | Docker |

## 4. Prérequis

Avant de commencer, installer :

- Node.js
- npm
- Git
- Docker Desktop
- PostgreSQL (ou utiliser Docker)

## 5. Installation

Cloner le dépôt :

```bash
git clone https://github.com/USERNAME/fashion-ecommerce-public.git
cd fashion-ecommerce-public
```

Installer les dépendances :

```bash
npm install
```

## 6. Configuration des variables d'environnement

Créer les fichiers locaux à partir du modèle :

```bash
cp .env.example .env
cp .env.example .env.local
```

Sous Windows PowerShell, utiliser :

```powershell
Copy-Item .env.example .env
Copy-Item .env.example .env.local
```

Configurer les variables suivantes.

**Dans `.env` :**

```env
POSTGRES_USER=fashion_user
POSTGRES_PASSWORD=your_local_password
POSTGRES_DB=fashion_store
POSTGRES_PORT=5433
```

**Dans `.env.local` :**

```env
DATABASE_URL=postgresql://fashion_user:your_local_password@localhost:5433/fashion_store

AUTH_SECRET=your_generated_secret

IMAGEKIT_PUBLIC_KEY=your_public_key
IMAGEKIT_PRIVATE_KEY=your_private_key
NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_imagekit_id
```

Remplacer les valeurs d'exemple par tes propres paramètres.

Ne jamais publier `.env` ou `.env.local`.

## 7. Démarrer PostgreSQL avec Docker

```bash
docker compose up -d
```

Vérifier le conteneur :

```bash
docker compose ps
```

## 8. Initialiser la base de données

Exécuter les migrations existantes :

```bash
npm run db:migrate
```

Ajouter les catégories de démonstration :

```bash
npm run db:seed-categories
```

Créer le premier compte propriétaire :

```bash
npm run db:create-owner
```

Le script demande le nom, l'adresse e-mail et le mot de passe. Aucun compte administrateur par défaut n'est fourni.

## 9. Lancer l'application

```bash
npm run dev
```

Ouvrir :

http://localhost:3000

## 10. Scripts disponibles

| Commande | Description |
|---|---|
| `npm run dev` | Démarrer le serveur de développement |
| `npm run build` | Construire l'application |
| `npm run start` | Démarrer en production |
| `npm run lint` | Vérifier le code |
| `npm run db:generate` | Générer de nouvelles migrations |
| `npm run db:migrate` | Appliquer les migrations |
| `npm run db:studio` | Ouvrir Drizzle Studio |
| `npm run db:create-owner` | Créer le premier propriétaire |
| `npm run db:seed-categories` | Ajouter les catégories de démonstration |

## 11. Sécurité

- Ne jamais publier les fichiers `.env` et `.env.local`.
- Ne jamais partager les clés privées ImageKit.
- Utiliser des mots de passe robustes.
- Configurer les variables d'environnement avant le déploiement.
- Ne pas utiliser les identifiants de démonstration en production.

## 12. Crédits

**S!mpleCode**  
Digital Solutions & Software Development.

Nous concevons des applications web, mobiles et des solutions numériques adaptées aux besoins des entreprises.

- GitHub : [Lien officiel à ajouter]
- LinkedIn : [Lien officiel à ajouter]
- Email : [Adresse professionnelle à ajouter]
- Website : [Site officiel à ajouter]

---

# 🇬🇧 English Documentation

## 1. Overview

Fashion E-commerce is an online shopping platform designed to showcase and manage a store specializing in clothing, shoes and accessories.

This project demonstrates the development of a modern web application featuring product catalog management, user authentication, order management and an administration interface.

## 2. Features

- Product catalog and browsing.
- Category, image and product variant management.
- Shopping cart and checkout process.
- Authentication and role management.
- Administration interface.
- Inventory and order management.
- Image storage with ImageKit.
- PostgreSQL database integration.

## 3. Technology Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js API |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Authentication | Auth.js |
| Validation | Zod |
| Image storage | ImageKit |
| Containerization | Docker |

## 4. Requirements

Install the following tools:

- Node.js
- npm
- Git
- Docker Desktop
- PostgreSQL (or use Docker)

## 5. Installation

Clone the repository:

```bash
git clone https://github.com/USERNAME/fashion-ecommerce-public.git
cd fashion-ecommerce-public
```

Install dependencies:

```bash
npm install
```

## 6. Environment Configuration

Create local environment files:

```bash
cp .env.example .env
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item .env.example .env.local
```

Configure your database credentials, Auth.js secret and ImageKit keys as described in the French documentation above.

Never publish `.env` or `.env.local`.

## 7. Start PostgreSQL

```bash
docker compose up -d
```

Check the container:

```bash
docker compose ps
```

## 8. Database Initialization

Apply the existing migrations:

```bash
npm run db:migrate
```

Seed demonstration categories:

```bash
npm run db:seed-categories
```

Create the first owner account:

```bash
npm run db:create-owner
```

The script interactively requests the owner's name, email address and password. No default administrator account is provided.

## 9. Run the Application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## 10. Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build the application |
| `npm run start` | Start production server |
| `npm run lint` | Run code checks |
| `npm run db:generate` | Generate new migrations |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run db:create-owner` | Create the first owner |
| `npm run db:seed-categories` | Seed demonstration categories |

## 11. Security

- Never publish `.env` or `.env.local`.
- Keep ImageKit private keys confidential.
- Use strong passwords.
- Configure environment variables before deployment.
- Do not use demonstration credentials in production.

## 12. Credits

**S!mpleCode**  
Digital Solutions & Software Development.

We build web applications, mobile applications and digital solutions tailored to business needs.

- GitHub: [Add official link]
- LinkedIn: [Add official link]
- Email: [Add professional email]
- Website: [Add official website]

---

## License

No open-source license has been selected yet. All rights are reserved unless otherwise stated. Public availability of this repository does not automatically grant permission to reuse its code or assets.