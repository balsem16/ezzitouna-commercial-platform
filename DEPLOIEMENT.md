# Lancer, tester et mettre en ligne Ezzitouna

## 1. En local

```powershell
# Backend
cd ezzitouna-backend
.\mvnw.cmd spring-boot:run

# Frontend (autre terminal)
cd ezzitouna-frontend
npm install
npm run dev
```

- Site : http://localhost:5173 · Back-office : http://localhost:5173/login · API : http://localhost:8081 · Documentation API : http://localhost:8081/swagger-ui.html
- Les tables sont créées ou complétées automatiquement au démarrage.

### Emails (réponses aux clients, retours, « Prévenez-moi », mot de passe oublié)

1. Copier `ezzitouna-backend/local.env.example` en `ezzitouna-backend/local.env` (ce fichier est ignoré par Git).
2. Y mettre une adresse **Gmail** et un **mot de passe d'application** Google (16 lettres, créé sur https://myaccount.google.com/apppasswords après avoir activé la validation en deux étapes). Jamais le mot de passe du compte.
3. Relancer le backend.

Les réponses des clients arrivent à l'adresse `app.mail.reply-to` (par défaut la boîte Outlook de l'entreprise, modifiable avec `MAIL_REPLY_TO`).
Outlook.com ne peut pas servir à l'envoi : Microsoft refuse la connexion SMTP par mot de passe.

## 2. Avec Docker (tout en une commande)

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```powershell
copy .env.example .env     # puis ouvrez .env et remplissez DB_PASSWORD et JWT_SECRET
docker compose up --build
```

- Site : http://localhost:8080 · API : http://localhost:8081
- Base de données, images et site tournent dans 3 conteneurs. Les données restent dans des volumes Docker.
- Premier compte administrateur : à créer dans la base comme avant (mot de passe en BCrypt).

## 3. Tests

```powershell
# Frontend : lint + tests Vitest
cd ezzitouna-frontend
npm run lint
npm test

# Backend : tests unitaires (sans base de données)
cd ezzitouna-backend
.\mvnw.cmd test -Dtest="PriceUtilsTest,CouponServiceTest,LoginAttemptServiceTest,TextUtilsTest,ChatbotServiceTest,AnomalyAndPricingTest"
```

`.\mvnw.cmd test` sans filtre lance aussi `EzzitounaBackendApplicationTests`, qui démarre l'application complète et a besoin de PostgreSQL.
Sur GitHub, la CI lance une base PostgreSQL temporaire : tous les tests passent à chaque push.

## 4. Notebook CRISP-DM

```powershell
cd notebooks
pip install -r requirements.txt
jupyter notebook crisp_dm_ezzitouna.ipynb
```

Le notebook lit la vraie base si elle est démarrée (variables `DB_PASSWORD`, etc.), sinon un jeu synthétique.
Il est déjà exécuté (résultats visibles sans rien installer).

## 5. GitHub

Le projet est relié à `github.com/balsem16/ezzitouna-commercial-platform`.

Méthode de travail :

1. Une branche par fonctionnalité : `git checkout -b feature/nom-de-la-fonctionnalite`
2. Des commits courts au format *Conventional Commits* : `feat(achats): ...`, `fix(stock): ...`, `docs: ...`, `test: ...`, `ci: ...`
3. Avant chaque commit, `git status` : aucun fichier `.env` ou `local.env` ne doit apparaître (le `.gitignore` les exclut).
4. `git push -u origin feature/...`, puis une *pull request* sur GitHub. On fusionne quand la CI est verte.

Pour l'Agile (jury) : une *pull request* par sprint, les tâches dans l'onglet **Projects** de GitHub.

## 6. Mise en ligne (Render)

1. Créer un compte sur https://render.com avec GitHub.
2. **New + → Blueprint**, choisir le dépôt : `render.yaml` crée la base, l'API (Docker) et le site.
3. Renseigner les valeurs demandées :
   - `DB_URL` : `jdbc:postgresql://` + l'hôte interne de la base Render + `:5432/ezzitouna_db`
   - `VITE_API_URL` : l'adresse de l'API (ex. `https://ezzitouna-api.onrender.com`)
   - `CORS_ORIGINS` et `FRONTEND_URL` : l'adresse du site (ex. `https://ezzitouna.onrender.com`)
4. Une fois en ligne, les liens des **livreurs** et les emails fonctionnent depuis n'importe quel téléphone.

À savoir : les offres gratuites ont des limites (mise en veille après inactivité, durée de vie de la base, disque non permanent :
les images envoyées peuvent disparaître au redéploiement). Vérifiez les conditions actuelles de Render avant la soutenance.
