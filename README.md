<div align="center">

# Ezzitouna Commercial

**Plateforme e-commerce et de gestion commerciale, avec des modules d'intelligence artificielle**

Boutique en ligne avec paiement à la livraison dans les 24 gouvernorats, et back-office complet : commandes, stock, achats, retours et pilotage par la donnée.

[![CI](https://github.com/balsem16/ezzitouna-commercial-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/balsem16/ezzitouna-commercial-platform/actions/workflows/ci.yml)
![Java 17](https://img.shields.io/badge/Java-17-007396?logo=openjdk&logoColor=white)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

<img src="docs/screenshots/boutique.png" alt="Page d'accueil de la boutique Ezzitouna" width="100%">

</div>

---

## Sommaire

- [Le projet](#le-projet)
- [Du stage d'été à la plateforme complète](#du-stage-dété-à-la-plateforme-complète)
- [Fonctionnalités](#fonctionnalités)
- [Intelligence artificielle et data science](#intelligence-artificielle-et-data-science)
- [Aperçu](#aperçu)
- [Architecture](#architecture)
- [Démarrage rapide](#démarrage-rapide)
- [Structure du dépôt](#structure-du-dépôt)
- [Qualité et tests](#qualité-et-tests)
- [Sécurité](#sécurité)
- [Documentation](#documentation)
- [Auteur](#auteur)

## Le projet

Ezzitouna Commercial est une entreprise tunisienne d'importation et de distribution. La plateforme couvre tout le parcours :

1. le client commande en ligne, sans compte s'il le souhaite, et paie à la livraison ;
2. l'équipe traite la commande, l'affecte à un livreur et suit le stock ;
3. les achats fournisseurs, les retours et le service client sont gérés au même endroit ;
4. les modules d'IA aident à décider : quoi commander, quelles commandes appeler avant l'envoi, quels clients relancer.

Le volet data science suit la démarche **CRISP-DM**, documentée dans le [notebook](notebooks/crisp_dm_ezzitouna.ipynb).

## Du stage d'été à la plateforme complète

**Phase 1 : stage d'été 2026, entreprise Ezzitouna (Bizerte)**

Le projet est né pendant mon stage d'été. J'y ai développé la première version de la plateforme :

- boutique en ligne : catalogue, collections, promotions, panier, passage de commande et avis clients ;
- back-office : produits, catégories, mouvements de stock, suivi des commandes et tableau de bord ;
- première version de la personnalisation de la boutique ;
- comptes administrateur et super administrateur, journal d'activité ;
- authentification sécurisée (Spring Security, JWT) ;
- React, Java 17, Spring Boot, PostgreSQL, Git et GitHub.

**Phase 2 : évolution personnelle après le stage**

À la fin du stage, j'ai continué à faire évoluer le projet de mon côté, en appliquant ce que j'étudie en cycle ingénieur Data Science et IA, et en ajoutant ce qui manquait pour un vrai usage :

- **amélioration de l'existant** : corrections, refonte du design, tableau de bord et personnalisation du site enrichis ;
- **IA et data science** : prévision des ventes, score de risque, segmentation RFM, analyse des avis, assistant en français et en darija, recherche intelligente, suggestions d'achat, avec une démarche CRISP-DM ;
- **parcours client complet** : espace client, suivi et retours en ligne, favoris, codes promo ;
- **gestion de l'entreprise** : achats fournisseurs, retours, livreurs, notifications, réponses par email ;
- **qualité** : tests automatisés, intégration continue, Docker.

Le détail de chaque version est dans [CHANGEMENTS_COMMANDES.md](CHANGEMENTS_COMMANDES.md).

## Fonctionnalités

### Boutique (clients)

- Catalogue, recherche tolérante aux fautes et à la darija (« zit » → huile), offres du moment
- Panier, codes promo, commande sans compte ou avec un espace client
- Livraison configurable (frais, seuil de gratuité, délai)
- Suivi de commande par référence + téléphone, annulation, bon de commande PDF
- Demande de retour en ligne pendant 14 jours après la livraison
- Favoris, alerte « Prévenez-moi » quand un produit revient en stock
- Avis produits, formulaire de contact, assistant conversationnel en français et en darija
- Site installable sur téléphone (PWA), aperçu de partage pour les réseaux sociaux

### Administration

- **Commandes** : prise en charge, étapes de préparation, affectation d'un livreur, notes, factures et exports PDF / Excel
- **Stock** : réceptions, casse, inventaire, historique, produits à réapprovisionner
- **Achats** : fournisseurs, bons d'achat, réception (le stock augmente automatiquement), quantités proposées par l'IA
- **Retours** : examen, réception du colis avec remise en stock, remboursement, échange ou avoir
- **Clients** : messages avec réponse par email, modération des avis
- **Marketing** : codes promo, promotions suggérées
- **Pilotage** : tableau de bord, rapport PDF, AI Insights
- **Site** : logo, bannière, couleur, coordonnées, frais de livraison
- Recherche rapide `Ctrl + K`, notifications (nouvelles commandes, retours, messages)

### Rôles

| Rôle | Accès |
|---|---|
| Client | Boutique, espace client, suivi et retours |
| Administrateur | Back-office complet |
| Super administrateur | En plus : comptes administrateurs, journal d'activité, historique global |
| Livreur | Lien personnel sur téléphone : livraisons du jour, itinéraire, confirmation |

## Intelligence artificielle et data science

Les modèles tournent dans le backend (Java, sans service externe) et sont expliqués dans l'interface.

| Module | Question métier | Méthode |
|---|---|---|
| Prévision des ventes | Combien allons-nous vendre ? | Régression linéaire + saisonnalité hebdomadaire, intervalle de confiance, backtest (WAPE) |
| Risque d'annulation | Quelle commande appeler avant l'envoi ? | Régression logistique (descente de gradient, L2) sur 8 variables, règles expertes si l'historique est trop court |
| Segmentation clients | Qui relancer, qui fidéliser ? | RFM (Récence, Fréquence, Montant) par quintiles |
| Stock et achats | Quoi commander, et combien ? | Vitesse de vente sur 30 jours + 20 % de stock de sécurité, moins les commandes en cours, plus les clients en attente |
| Recommandations | Quels produits proposer ? | Hybride : filtrage collaboratif item-item (cosinus), contenu, popularité |
| Analyse des avis | Que pensent les clients ? | NLP lexical français + darija, gestion de la négation, mots-clés |
| Assistant client | Répondre 24 h / 24 | Classification d'intention TF-IDF + k plus proches voisins, extraction d'entités |
| Recherche intelligente | Trouver malgré les fautes | Levenshtein, trigrammes, IDF, synonymes français / darija / anglais |
| Anomalies | Repérer fraudes et erreurs | z-score robuste (médiane / MAD) + signaux métier |
| Promotions suggérées | Écouler le stock dormant | Couverture de stock + élasticité-prix |

## Aperçu

### Côté client

| | |
|---|---|
| ![Catalogue](docs/screenshots/collection.png) | ![Panier](docs/screenshots/panier.png) |
| **Catalogue** : filtres par rayon, prix et disponibilité, recherche qui comprend les fautes et la darija, favoris. | **Panier** : quantités, frais de livraison calculés, et produits souvent achetés ensemble proposés par l'IA. |
| ![Confirmation de commande](docs/screenshots/commande.png) | ![Espace client](docs/screenshots/compte.png) |
| **Confirmation** : référence de commande, récapitulatif, bon de commande en PDF, lien de suivi. | **Espace client** : historique des commandes avec leur avancement, bon PDF, recommander en un clic. |
| ![Contact](docs/screenshots/contact.png) | <img src="docs/screenshots/Assistant%20Ezzitouna.png" alt="Assistant Ezzitouna" width="300"> |
| **Contact** : formulaire relié au back-office, téléphone, WhatsApp et carte. | **Assistant Ezzitouna** : répond en français et en darija sur les produits, les prix, la livraison et le suivi. |

### Côté administration

| | |
|---|---|
| ![Tableau de bord](docs/screenshots/tableau%20de%20bord.png) | ![AI Insights](docs/screenshots/ai%20insights.png) |
| **Tableau de bord** : chiffre d'affaires, commandes du jour, panier moyen, taux d'annulation, ventes sur 30 jours, rapport PDF. | **AI Insights** : prévision des ventes avec intervalle de confiance, segmentation clients, stock, avis, risque, anomalies. |
| ![Avis clients](docs/screenshots/avis%20clients.png) | ![Messages](docs/screenshots/message.png) |
| **Avis clients** : note moyenne, sentiment détecté, avis masqués ou affichés sur le site. | **Messages** : demandes du formulaire de contact, réponse envoyée au client par email. |
| ![Codes promo](docs/screenshots/codes_promo.png) | ![Livreurs](docs/screenshots/livreur.png) |
| **Codes promo** : remise en % ou en DT, minimum d'achat, période de validité, nombre d'utilisations. | **Livreurs** : chaque livreur reçoit un lien personnel pour voir et confirmer ses livraisons sur téléphone. |

![Personnalisation du site](docs/screenshots/personalisation.png)

**Personnalisation** : logo, image d'accueil, couleur principale (tout le site s'adapte), coordonnées et frais de livraison, sans toucher au code.

## Architecture

```mermaid
flowchart LR
    C["Client<br/>navigateur ou téléphone"] --> F
    A["Équipe<br/>back-office"] --> F
    L["Livreur<br/>lien personnel"] --> F
    F["Frontend<br/>React + Vite"] -- "REST + JWT" --> B["Backend<br/>Spring Boot"]
    B --> D[("PostgreSQL")]
    B --> IA["Modules IA<br/>prévision, risque, RFM, NLP..."]
    B -- SMTP --> M["Emails<br/>clients"]
    N["Notebook CRISP-DM<br/>Python"] -. "étude et évaluation" .-> D
```

| Couche | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Bootstrap, Axios, jsPDF |
| Backend | Java 17, Spring Boot 4, Spring Security (JWT, BCrypt), Spring Data JPA, Spring Mail, springdoc (Swagger) |
| Base de données | PostgreSQL 16 |
| Data science | Python, pandas, scikit-learn, Jupyter |
| Outils | Docker Compose, GitHub Actions, JUnit, Vitest, ESLint |

## Démarrage rapide

**Prérequis** : Java 17, Node.js 20, PostgreSQL 16 avec une base `ezzitouna_db`.

```powershell
# 1. Backend (http://localhost:8081)
cd ezzitouna-backend
copy local.env.example local.env   # optionnel : emails (voir le fichier)
.\mvnw.cmd spring-boot:run

# 2. Frontend (http://localhost:5173), dans un autre terminal
cd ezzitouna-frontend
npm install
npm run dev
```

Les tables sont créées automatiquement au premier démarrage.
Le back-office est sur `http://localhost:5173/login`.

**Avec Docker** (base, API et site en une commande) :

```powershell
copy .env.example .env   # puis remplir DB_PASSWORD et JWT_SECRET
docker compose up --build
```

Tous les détails (emails, tests, mise en ligne) : **[DEPLOIEMENT.md](DEPLOIEMENT.md)**.

## Structure du dépôt

```
ezzitouna-commercial-platform/
├── ezzitouna-backend/          API Spring Boot
│   └── src/main/java/com/ezzitouna/backend/
│       ├── ai/                 modules d'intelligence artificielle
│       ├── purchase/           fournisseurs et bons d'achat
│       ├── returns/            retours clients
│       ├── stockalert/         alertes « Prévenez-moi »
│       ├── coupon/ courier/ customer/ notification/ contact/ account/ auth/
│       └── controller/ service/ entity/ repository/ security/
├── ezzitouna-frontend/         application React
│   └── src/ pages/ components/ hooks/ utils/ routes/
├── notebooks/                  étude CRISP-DM (Python)
├── docs/screenshots/           captures du README
├── .github/workflows/ci.yml    intégration continue
├── docker-compose.yml          lancement complet avec Docker
└── render.yaml                 mise en ligne sur Render
```

## Qualité et tests

- **Intégration continue** : à chaque push, GitHub Actions lance les tests backend (avec une base PostgreSQL), le lint, les tests et le build du frontend, puis construit les images Docker.
- **Backend** : tests unitaires JUnit (prix, codes promo, anti brute-force, IA) et test de démarrage de l'application.
- **Frontend** : tests Vitest (commandes, livraison, retours, PDF), ESLint sans erreur.

```powershell
cd ezzitouna-frontend; npm run lint; npm test
cd ezzitouna-backend; .\mvnw.cmd test
```

## Sécurité

- Authentification JWT avec rôles (client, administrateur, super administrateur)
- Mots de passe chiffrés avec BCrypt, blocage après plusieurs tentatives échouées
- Réinitialisation du mot de passe par email
- Secrets hors du code : `local.env` et `.env`, ignorés par Git
- Suivi et retours publics protégés par le couple référence + téléphone

## Documentation

- [DEPLOIEMENT.md](DEPLOIEMENT.md) : lancer, tester et mettre en ligne
- [CHANGEMENTS_COMMANDES.md](CHANGEMENTS_COMMANDES.md) : détail de chaque version
- [Notebook CRISP-DM](notebooks/crisp_dm_ezzitouna.ipynb) : compréhension des données, modèles, évaluation
- Documentation de l'API (Swagger) : `http://localhost:8081/swagger-ui.html`

## Auteur

**Balsam Khlil** · élève ingénieure en Data Science et Intelligence Artificielle

[GitHub](https://github.com/balsem16) · [LinkedIn](https://www.linkedin.com/in/balsam-khlil-635301439)
