# Changements – module Commandes (Ezzitouna)

## Corrections importantes (bugs)

| Problème | Correction |
|---|---|
| Le mot de passe (hash) de l'admin était renvoyé dans `GET /orders` | `password` en `WRITE_ONLY` dans `User` |
| Les promotions s'affichaient sur la fiche produit mais le panier/commande facturait le prix normal | Prix effectif (promo) calculé côté serveur (`PriceUtils`) et dans le panier |
| La livraison (7 DT) n'était pas incluse dans le total enregistré | `subtotal` + `shippingFee` + `total` enregistrés |
| Le stock n'était jamais déduit après une commande | Stock déduit à la confirmation (`EN_PREPARATION`), remis si annulée — visible dans *Stock Management* |
| Un client pouvait envoyer `status`, `total`, `admin` dans le JSON | Nouveau DTO `OrderRequest` : seuls `productId` + `quantity` sont acceptés |
| Annulation avec la raison fixe "Aucune raison" | Modal avec raison obligatoire |
| On pouvait passer de `LIVREE` à n'importe quoi / revenir en arrière | Transitions contrôlées : EN_ATTENTE → EN_PREPARATION → EXPEDIEE → LIVREE (+ ANNULEE) |
| N'importe quel admin pouvait changer le statut d'une commande prise par un autre | Seul l'admin responsable (ou SUPER_ADMIN) |
| N'importe quel admin pouvait supprimer une commande | Suppression réservée au SUPER_ADMIN |
| `POST/PUT/DELETE /order-items` modifiaient une commande sans recalculer le total | Endpoints retirés (lecture seule) |
| Le panier se vidait au rafraîchissement | Panier sauvegardé (localStorage) |
| `import "./Sidebar.css"` alors que le fichier s'appelle `sidebar.css` (build cassé hors Windows) | Corrigé |
| `setLoading is not defined` sur la page d'accueil | Corrigé |
| Erreur `@PreAuthorize` renvoyée en 400 | Renvoyée en 403 |

## Nouvelles fonctionnalités

- **Référence de commande** (ex : `EZ-261209-7KQ2M`) donnée au client.
- **Suivi de commande client** : page `/suivi-commande` (référence + téléphone) avec timeline.
- **Devis serveur** `POST /orders/quote` : le checkout affiche les vrais prix et bloque si stock insuffisant.
- **Checkout** : validation téléphone tunisien, gouvernorat, remarque de livraison, paiement à la livraison, infos client pré-remplies.
- **Page admin Commandes** refaite : statistiques, filtres par statut, "Mes commandes", recherche, boutons d'étape suivante, libérer une commande, détails complets, **impression du bon de livraison**, actualisation auto (30 s).
- **Historique admin** (`OrderHistory.jsx` existait mais n'était pas routé) : `/orders/history` + lien dans la sidebar.
- Prix unitaire et nom du produit **figés** dans chaque ligne de commande.
- Notifications (toasts) sur tout le site.

## Nouveaux endpoints

| Méthode | URL | Accès |
|---|---|---|
| POST | `/orders/quote` | public |
| GET | `/orders/track?reference=&telephone=` | public |
| PUT | `/orders/{id}/release` | admin responsable / SUPER_ADMIN |
| PUT | `/orders/{id}/status` | accepte maintenant un body JSON `{status, cancellationReason}` (les anciens `?status=` marchent toujours) |

## Configuration (`application.properties`)

```
app.order.shipping-fee=7.0
app.order.free-shipping-threshold=0   # ex : 200 => livraison gratuite dès 200 DT
```

## Base de données

Rien à faire : `ddl-auto=update` ajoute les colonnes. Au démarrage, les anciennes
commandes reçoivent une référence et un sous-total. Voir `database/migration_commandes.sql`.

## À tester

1. `cd ezzitouna-backend && mvnw spring-boot:run`
2. `cd ezzitouna-frontend && npm run dev`
3. Ajouter un produit en promo au panier → checkout → vérifier le total.
4. Admin : Prendre → Confirmer & préparer (stock baisse) → Expédiée → Livrée.
5. Annuler une commande en préparation → le stock revient.
6. `/suivi-commande` avec la référence et le téléphone.


---

# Version 2 – améliorations supplémentaires

## Sécurité

| Avant | Maintenant |
|---|---|
| Un admin **désactivé** pouvait toujours se connecter | Connexion refusée si le compte est désactivé |
| Messages "Email incorrect" / "Mot de passe incorrect" (on devinait les emails existants) | Message unique "Email ou mot de passe incorrect" |
| Mot de passe DB et clé JWT écrits en dur | Lisibles depuis des variables d'environnement (`DB_PASSWORD`, `JWT_SECRET`, `DB_URL`, `DB_USERNAME`), avec les anciennes valeurs par défaut |
| `System.out.println` de l'email / rôle au login, logs SQL et logs axios très bavards | Supprimés (SQL : `SHOW_SQL=true` pour les réactiver) |
| Token expiré : l'admin restait sur une page qui ne chargeait rien | Redirection vers le login avec "Votre session a expiré" |
| Le payload JWT était affiché dans la console | Supprimé |

## Commandes

- **Annulation par le client** depuis `/suivi-commande` (tant que la commande est EN_ATTENTE).
- **Anti-spam** : maximum 3 commandes en attente par numéro de téléphone (`app.order.max-pending-per-phone`).
- **Note interne admin** sur chaque commande (invisible pour le client) — icône 📝 dans la liste.
- **Notification "Nouvelle commande reçue"** (toast + bip) et **badge** du nombre de commandes non assignées dans la sidebar.
- **Export CSV / Excel** des commandes en cours et de l'historique.
- On sait qui a annulé (`cancelledBy` : `CLIENT` ou nom de l'admin).
- Recherche dans l'historique par référence et téléphone.

## Tableau de bord (refait)

CA total, CA du mois, commandes du jour, en attente, non assignées, panier moyen,
clients uniques, taux d'annulation, graphique des ventes sur 30 jours, répartition
par statut, dernières commandes, meilleures ventes (annulations exclues) et stock faible.
(Avant, "Clients" comptait en fait les comptes admin.)

## Site client

- Sélecteur de **quantité** sur la fiche produit, et le bloc "Avis" est passé sous le bouton "Ajouter au panier".
- Vraie page **404** et page **403** (au lieu d'un renvoi vers le dashboard).
- Pages chargées à la demande (le site s'ouvre plus vite).
- URL du backend configurable : copier `ezzitouna-frontend/.env.example` en `.env`.

## Nouveaux endpoints

| Méthode | URL | Accès |
|---|---|---|
| POST | `/orders/track/cancel` `{reference, telephone, reason}` | public |
| GET | `/orders/summary` | admin |
| PUT | `/orders/{id}/note` `{adminNote}` | admin |


---

# Version 3 – Data Science & IA

Nouveau package backend `com.ezzitouna.backend.ai` (Java pur, aucune librairie à installer)
et nouvelle page admin **AI Insights** (`/insights`).

| Module | Technique | Où le voir |
|---|---|---|
| Recommandations produits | Filtrage collaboratif item-item (similarité cosinus) + contenu (catégorie, prix) + popularité | Fiche produit « Les clients ont aussi aimé », panier « Complétez votre commande » |
| Tendances | Ventes récentes pondérées par décroissance exponentielle (demi-vie ~7 j) | Page d'accueil « Tendances du moment » |
| Prévision des ventes | Régression linéaire + saisonnalité hebdomadaire, intervalle de confiance 95 %, backtest (WAPE / MAE) | AI Insights → Prévision |
| Segmentation clients | RFM (Récence, Fréquence, Montant) par quintiles → Champions, Fidèles, Nouveaux, À risque… | AI Insights → Clients (+ export CSV) |
| Stock intelligent | Vitesse de vente 30 j, date de rupture prévue, quantité à commander (stock de sécurité 20 %) | AI Insights → Stock |
| Analyse de sentiment | NLP lexical français + darija, gestion de la négation, mots-clés | Fiche produit « Résumé IA des avis », AI Insights → Avis |
| Risque d'annulation | Régression logistique (descente de gradient, L2) entraînée sur l'historique ; règles expertes si < 20 commandes | Badge « Risque x % » dans Commandes, AI Insights → Risque |

## Endpoints

Publics : `GET /ai/recommendations/product/{id}`, `POST /ai/recommendations/cart`, `GET /ai/trending`, `GET /ai/reviews/product/{id}`

Admin : `GET /ai/forecast?days=14`, `GET /ai/customers`, `GET /ai/stock`, `GET /ai/orders/risk`, `GET /ai/reviews`

## Design

- Police Poppins, couleurs et ombres unifiées (`index.css`), boutons et champs arrondis.
- Nouvelle carte produit réutilisable (`components/ProductCard.jsx`) avec ajout rapide au panier.
- Correction : le bouton « Nos offres » de l'accueil menait vers une page 404.

## Pour la soutenance (PFA)

Chaque module explique son modèle directement dans l'interface (encadré violet en bas de chaque onglet).
Les données de prévision sont « commandes non annulées » ; le chiffre d'affaires du dashboard reste « commandes livrées ».


---

# Version 4 – Nouveau design « Premium nature »

Identité visuelle : l'olivier (vert olive, or de l'huile) et la médina tunisienne
(blanc de chaux, arcs des portes de Sidi Bou Saïd).

- **Typographie** : Marcellus (titres), Manrope (texte), Reem Kufi pour « الزيتونة ».
- **Couleurs** dans `src/index.css` (variables `--olive`, `--gold`, `--lin`…). Bootstrap
  (`btn-success`, alertes, formulaires, tableaux) suit automatiquement la marque.
- **Site client refait** : barre de navigation (menu mobile qui fonctionne), accueil, collection
  (filtres dans l'URL, tri, pagination), offres, fiche produit, pied de page.
- **Espace admin** : barre latérale olive avec sections, barre du haut avec titre de page,
  la barre de navigation du site n'apparaît plus dans l'admin.
- **Connexion** : page en deux colonnes.
- **Contenu retiré** car inventé : faux avis clients (Ahmed, Sara, Mohamed), faux chiffres
  (« +2000 clients satisfaits »), formulaires newsletter et contact qui n'envoyaient rien.
  Remplacés par de vraies données (nombre de produits, rayons) et des liens d'appel / WhatsApp / email.
- La couleur principale choisie dans « Personnalisation » n'est plus utilisée (le logo, la bannière
  et les coordonnées, si).

---

# Version 5 : notifications, contact, personnalisation, PDF, nouveau design

## Notifications (admin et super admin)
- Cloche en haut de l'administration : nouvelle commande, annulation par le client, stock faible (≤ 5) ou en rupture, nouveau message de contact, nouvel avis.
- Vérification toutes les 20 s, son, toast cliquable, et notification du navigateur (même onglet en arrière-plan) si l'admin l'autorise.
- Table `notifications` créée automatiquement. Endpoints : `GET /notifications`, `GET /notifications/summary?lastSeenId=`, `DELETE /notifications/{id}` (admin).

## Contact (page d'accueil et page `/contact`)
- Formulaire de contact : le message arrive dans **Admin → Messages** (lu / non lu, répondre par email, appel, WhatsApp).
- Anti-spam : 3 messages par heure maximum par téléphone ou email.
- Les boutons Appeler / Email / WhatsApp utilisent la personnalisation ; si une valeur est invalide (ex : email « ezz »), une valeur par défaut est utilisée pour que les liens marchent toujours.
- Bouton WhatsApp flottant sur tout le site client.
- Table `contact_messages`. Endpoints : `POST /contact` (public), `GET /contact`, `GET /contact/unread-count`, `PUT /contact/{id}/read`, `DELETE /contact/{id}` (admin).

## Personnalisation (corrigée)
- Fonctionnait mal : erreur si la table était vide, changements invisibles sans recharger, couleur ignorée, carte Google Maps cassée si on collait tout l'`<iframe>`.
- Maintenant : configuration créée automatiquement, `PUT /customization` sans id, validation (couleur `#RRGGBB`, email, téléphone, liens), extraction du lien depuis un `<iframe>`.
- Nouvelle page : logo et bannière par glisser-déposer avec aperçu, 8 couleurs proposées + couleur libre, **aperçu en direct sur tout le site**, barre « Enregistrer / Annuler ».
- La couleur choisie colore tout le site (boutons, menus, fonds sombres).
- Envoi d'images limité à PNG, JPG, WEBP, GIF (pas de SVG) ; lecture des images protégée contre `../`.

## Export PDF
- Bon de commande PDF : client (page de confirmation et suivi) et admin (avec zones de signature livreur / client).
- Liste des commandes en cours et historique en PDF.
- Rapport d'activité du tableau de bord en PDF.
- AI Insights : segmentation clients (RFM) et prévisions de stock en PDF.
- Logo de la personnalisation dans l'en-tête ; bibliothèques `jspdf` et `jspdf-autotable` chargées seulement au clic.

## Mon compte
- Page `/account` : informations et changement de mot de passe (mot de passe actuel requis, 8 caractères minimum avec lettres et chiffres, indicateur de solidité).

## Design
- Page d'accueil refaite : héros nuit d'olivier avec motif zellige, trois portes de Sidi Bou Saïd (bannière + produits), chiffres réels, rayons illustrés, « Commander en trois temps », vrais avis clients (`GET /reviews/latest`), bloc contact avec formulaire.
- Administration : style commun appliqué aussi aux anciennes pages (Produits, Catégories, Stock, Administrateurs, Journal, Historique) ; Produits et Catégories traduits en français.

## Sécurité
- `DELETE /reviews/**` réservé aux admins (avant : public).

## Email : répondre aux clients depuis l'admin

Avant, « Répondre par email » ouvrait le logiciel de messagerie du PC (lent, et l'adresse d'envoi dépendait de chaque admin).
Maintenant, la réponse s'écrit dans **Admin → Messages** et part directement depuis le serveur :

- réponses rapides (produit disponible, commande en gros, livraison, suivi) en un clic ;
- l'admin n'attend pas : la réponse est enregistrée tout de suite et l'email part en arrière-plan ;
- statut visible : « Envoi en cours », « Email envoyé » ou « Échec » avec la raison ;
- email aux couleurs d'Ezzitouna, avec le message d'origine du client en bas ;
- client sans email : bouton WhatsApp qui ouvre la conversation avec la réponse déjà écrite.

Endpoints : `POST /contact/{id}/reply` `{ "message": "..." }`, `GET /contact/mail-status` (admin).

### Configuration (une seule fois)

Le backend a besoin d'un compte email. Avec Gmail :

1. Activer la validation en deux étapes sur le compte Google.
2. Créer un **mot de passe d'application** : https://myaccount.google.com/apppasswords (16 lettres).
3. Avant de lancer le backend (PowerShell, dans `ezzitouna-backend`) :
   ```
   $env:MAIL_USERNAME="votre.adresse@gmail.com"
   $env:MAIL_PASSWORD="abcdefghijklmnop"
   .\mvnw.cmd spring-boot:run
   ```
Sans ces variables, la réponse est enregistrée mais l'email ne part pas (un avertissement s'affiche dans Messages).
Autre fournisseur : définir aussi `MAIL_HOST` et `MAIL_PORT`.
Ne jamais écrire le mot de passe dans `application.properties` ni le mettre sur GitHub.

---

# Version 6 : codes promo, livreurs, facture, sécurité, Swagger

## Codes promo
- Admin → **Codes promo** : pourcentage ou montant fixe, achat minimum, dates, nombre max d'utilisations.
- Le client saisit le code au checkout ; la remise est vérifiée et calculée **par le serveur** (`POST /orders/quote` avec `couponCode`).
- Remise visible partout : confirmation, suivi, bon de commande, facture. Table `coupons`, colonnes `orders.discount` et `orders.coupon_code`.

## Livreurs
- Admin → **Livreurs** : chaque livreur a un **lien personnel secret** (sans mot de passe), à envoyer par WhatsApp.
- Sur son téléphone, il voit ses livraisons (adresse, itinéraire Google Maps, appel du client, montant à encaisser), confirme **« Livrée et payée »** ou signale un problème (client absent…).
- L'admin affecte le livreur dans le détail d'une commande. Notification quand c'est livré ou en cas de problème.
- « Nouveau lien » rend l'ancien inutilisable (lien perdu, livreur parti). Un livreur désactivé ne peut plus ouvrir son lien.
- ⚠️ En local, le lien commence par `http://localhost:5173` : il ne marche pas sur le téléphone du livreur. Il faut que le site soit en ligne (voir déploiement).
- Endpoints : `/couriers` (admin), `PUT /orders/{id}/courier`, `/delivery/{token}` (public, lien secret).

## Facture PDF
- Bouton **Facture** dans le détail d'une commande (Commandes et Historique) : numéro `FAC-2026-00012`, prix HT, TVA, TTC.
- Taux de TVA : 19 % (taux normal en Tunisie) dans `utils/pdf.js` (`TVA_RATE`). À vérifier avec votre comptable selon vos produits.

## Emails automatiques au client
- Si le client a laissé un email : commande reçue, confirmée, expédiée, livrée ou annulée, avec le détail et un bouton « Suivre ma commande ».
- Nécessite la configuration email (`MAIL_USERNAME` / `MAIL_PASSWORD`).

## Sécurité
- **Mot de passe oublié** (page de connexion) : lien par email valable 30 min, utilisable une seule fois (seul un hash est stocké).
- **Anti brute-force** : 5 mauvais mots de passe pour un email (ou 20 pour une même adresse IP) → blocage 15 minutes.

## Documentation de l'API (Swagger)
- `http://localhost:8081/swagger-ui.html` (lien « Documentation API » dans le menu super admin).
- Toutes les routes y sont listées et testables.

## Variable optionnelle
- `FRONTEND_URL` : adresse du site utilisée dans les emails (par défaut `http://localhost:5173`).

---

# Version 7 : modules IA (assistant, recherche, prix, anomalies)

| Module | Méthode | Où le voir |
|---|---|---|
| **Assistant client (chatbot)** | NLP : TF-IDF (mots + bigrammes + trigrammes de caractères) + k plus proches voisins (k = 3, cosinus), seuil de confiance, extraction d'entités (référence, téléphone, produits). Répond en **français ou en darija** selon le client. | Bulle en bas à droite du site |
| **Recherche intelligente** | Tolérance aux fautes (Levenshtein, trigrammes), synonymes français / darija / anglais (« zit zitoun » → huile d'olive), pondération IDF et par champ. | Recherche de la page Collection |
| **Promotions suggérées** | Couverture de stock sur 60 jours + règles, effet estimé avec une élasticité-prix de -1,5. Bouton « Appliquer » = promotion de 14 jours. | AI Insights → Promotions suggérées |
| **Détection d'anomalies** | Non supervisée : z-score robuste (médiane / MAD) sur le montant et les quantités + signaux métier (rafale de commandes, adresse partagée, nuit…). | AI Insights → Anomalies |

- **Évaluation de l'assistant** : AI Insights → Assistant client → « Évaluer le modèle » (leave-one-out sur les phrases d'exemple, exactitude par intention). Les questions non comprises sont listées pour enrichir les exemples (`ChatbotService.TRAINING`) : c'est la boucle CRISP-DM.
- Le suivi de commande par le chatbot demande la référence **et** le téléphone (même règle que la page Suivi).
- Anti-abus : 30 messages par minute et par adresse IP.
- Endpoints : `GET /ai/search?q=`, `POST /ai/chat` (publics) ; `GET /ai/pricing`, `/ai/anomalies?days=30`, `/ai/chat/stats`, `/ai/chat/evaluate` (admin).

---

# Version 8 : Docker, tests, notebook CRISP-DM, mise en ligne

- **Docker** : `docker compose up --build` lance PostgreSQL + backend + site (`docker-compose.yml`, `.env.example`, Dockerfiles).
- **Tests** : 25 tests JUnit (prix, codes promo, anti brute-force, NLP, chatbot, anomalies, promotions) et 11 tests Vitest (contact, TVA, PDF, prix).
- **Notebook CRISP-DM** : `notebooks/crisp_dm_ezzitouna.ipynb`, les 6 phases avec métriques (prévision, AUC du risque, silhouette RFM, anomalies, exactitude du chatbot).
- **Mise en ligne** : `render.yaml` + guide `DEPLOIEMENT.md`. Le port (`PORT`) et les sites autorisés (`CORS_ORIGINS`) sont configurables.
- `.gitignore` à la racine (secrets, `node_modules`, `target`…), `README.md`.

---

# Version 9 : compte client

- **Inscription / connexion** : `/compte/connexion` (lien « Mon compte » dans le menu). Le compte reste **facultatif** : on peut toujours commander sans compte.
- **Mon compte** (`/compte`) : toutes les commandes avec leur avancement, **Recommander** en un clic, bon PDF, annulation tant que la commande est « en attente », profil (coordonnées pré-remplies au checkout) et mot de passe.
- Une commande passée en étant connecté est rattachée au compte (`orders.customer_id`). Les anciennes commandes ne sont pas rattachées automatiquement (un numéro de téléphone ne prouve pas l'identité).
- **Sécurité** : les clients sont dans une table séparée (`customers`) avec le rôle `CLIENT`. Toutes les routes qui ne sont pas publiques ou réservées aux clients sont maintenant **réservées aux administrateurs** (avant : « tout utilisateur connecté »). Un client ne peut donc jamais accéder à l'administration. Anti brute-force aussi sur la connexion client.
- Le lien « Espace administration » est passé dans le pied de page.
- Endpoints : `POST /customer/auth/register`, `POST /customer/auth/login` (publics) ; `GET/PUT /customer/me`, `PUT /customer/password`, `GET /customer/orders`, `POST /customer/orders/{reference}/cancel` (client connecté).

# Version 10 : éléments qui étaient seulement décoratifs

## Frais de livraison réglables
- Le site affichait « 7 DT » en dur. Les frais, le seuil de livraison gratuite et le délai se règlent maintenant dans **Personnalisation > Livraison**.
- Le serveur calcule les frais de chaque commande avec ces réglages (`CustomizationService.shippingFor`). Valeurs par défaut : 7 DT, pas de livraison gratuite, « 24 à 72 h ».
- Mis à jour partout : panier (barre « Plus que X DT pour la livraison gratuite »), commande, fiche produit, accueil, assistant IA (FR et darija), modèle de réponse dans Messages.
- Nouvelles colonnes `shipping_fee`, `free_shipping_threshold`, `delivery_delay` dans `customization` (créées automatiquement).

## Avis clients : page de modération
- Nouvelle page admin **Avis clients** (`/avis`) : tous les avis avec note, sentiment détecté, filtres (visibles, masqués, négatifs) et recherche.
- Masquer / afficher un avis (`PUT /admin/reviews/{id}/approved`) et suppression (`DELETE /admin/reviews/{id}`). Un avis masqué disparaît de la fiche produit et de l'accueil.
- La notification « Nouvel avis » ouvre cette page.

## Page Stock refaite
- Plus d'adresse `localhost` en dur : la page passe par l'instance `api` (token, URL de production).
- Choix du produit dans une liste (avec le stock actuel), aperçu « stock avant → après », blocage si le stock deviendrait négatif.
- **Inventaire** = on saisit le stock compté et l'écart est calculé (avant, la quantité saisie écrasait le stock sans trace claire).
- Indicateurs (entrées et sorties sur 30 jours, produits à réapprovisionner), filtres, export Excel, libellés en français.
- Le serveur renvoie des objets simples (produit, admin, stock après) : plus d'erreur 500 due au chargement paresseux d'Hibernate.

# Version 11 : finitions « pro »

## Qualité et intégration continue
- **CI GitHub Actions** (`.github/workflows/ci.yml`) : à chaque push, GitHub lance les tests JUnit du backend, le lint, les tests Vitest et le build du frontend, puis construit les images Docker. Badge dans le README.
- Plus aucune erreur de lint dans le frontend (les anciennes pages Produits, Catégories, Historique, Administrateurs, Journal ont été corrigées) ; suppression des `console.log` qui affichaient des données d'utilisateurs.
- Nouveaux tests Vitest sur le calcul des frais de livraison (16 tests au total).
- Les erreurs « 404 / 409 / 429 » du serveur gardent leur vrai statut et un message lisible.

## « Prévenez-moi quand il revient »
- Sur un produit en rupture, le client laisse son email. Dès que le produit revient en stock (par n'importe quel moyen), il reçoit **un seul** email avec le lien du produit. Vérification toutes les 2 minutes (`app.stock-alert.check-ms`).
- Sans compte email configuré, les demandes sont gardées et partent dès que l'email est configuré.
- Page Stock : « 3 clients en attente » sur les produits à réapprovisionner (triés en premier). Notification admin quand des clients sont prévenus.
- Endpoints : `POST /stock-alerts` (public), `GET /admin/stock-alerts` (admin). Nouvelle table `stock_alerts` (créée automatiquement).

## Favoris
- Cœur sur chaque produit et sur la fiche produit, page **Mes favoris** (`/favoris`) avec « Tout ajouter au panier », compteur dans le menu. Enregistrés sur l'appareil (pas besoin de compte).

## Recherche rapide de l'administration (Ctrl+K)
- `Ctrl+K` (ou `⌘K`) ou le bouton « Rechercher » en haut : commandes en cours (référence, nom, téléphone, ville), produits et pages. Navigation au clavier.
- Une commande s'ouvre directement ; un produit ouvre la page Stock avec ce produit sélectionné.

## SEO et application installable
- Titre de l'onglet par page (le nom du produit sur sa fiche).
- Aperçu de partage (Facebook, WhatsApp, LinkedIn) : `og-image.png`.
- Icônes et `manifest.webmanifest` : le site peut être **installé** sur téléphone ou ordinateur comme une application. `robots.txt` exclut l'administration des moteurs de recherche.
- Le `favicon.svg`, référencé mais absent, a été ajouté.

# Version 12 : achats et fournisseurs

## Page Achats (`/achats`, menu Catalogue)
- **Fournisseurs** : nom, contact, téléphone, email, adresse, délai de livraison habituel, notes. Un fournisseur qui a des bons ne se supprime pas : on le désactive.
- **Bons d'achat** : `BROUILLON` → `ENVOYE` → `RECU` (ou `ANNULE`). Référence automatique `BA-AAMMJJ-001`.
  - Lignes produit, quantité, prix d'achat HT (facultatif) ; un produit saisi deux fois est regroupé.
  - Date de livraison prévue : saisie ou calculée avec le délai du fournisseur. Badge **En retard** si elle est dépassée.
  - Export **PDF** du bon et email pré-rempli au fournisseur.
- **Réception** : on saisit ce qui est réellement arrivé (livraison partielle possible). Chaque ligne crée un mouvement de stock « Entrée » avec la référence du bon : le stock augmente tout seul et les clients « Prévenez-moi » sont avertis.
- **À commander (IA)** : quantités proposées = besoin calculé par l'IA de stock (vitesse de vente sur 30 jours + 20 % de sécurité) − quantités déjà commandées et pas encore reçues + clients en attente sur un produit en rupture. On coche, on ajuste, et le bon est créé avec le dernier fournisseur et le dernier prix connus.
- Indicateurs : bons en attente, bons en retard, montant reçu ce mois, produits à commander.

## Technique
- Nouveau paquet `purchase` (tables `suppliers`, `purchase_orders`, `purchase_order_lines`, créées automatiquement).
- Endpoints admin : `/admin/suppliers`, `/admin/purchases`, `/admin/purchases/{id}/send|receive|cancel`, `/admin/purchases/suggestions`.
- CI : la base PostgreSQL est lancée dans GitHub Actions pour que le test de démarrage de l'application (`@SpringBootTest`) passe.

# Version 13 : retours clients

## Côté client (page « Suivi de commande »)
- Sur une commande **livrée**, le client peut demander un retour pendant **14 jours** (`app.returns.window-days`) : produits et quantités, raison (défectueux, abîmé, erreur, ne convient pas, autre), précisions.
- Impossible de retourner plus que ce qui a été commandé (les demandes déjà faites sont déduites, sauf les refus).
- Le client voit ses demandes et leur statut ; il reçoit un email à chaque étape si son email est connu.

## Côté administration (page **Retours**, menu Ventes)
- Cycle : `DEMANDE` → `ACCEPTE` → `RECU` → `CLOTURE` (remboursement, échange ou avoir), `REFUSE` possible avant réception (motif obligatoire, envoyé au client).
- **Réception du colis** : pour chaque produit, « revendable » = remis en stock (mouvement « Retour client » avec la référence du retour), sinon il n'est pas remis en stock.
- Clôture : montant proposé = valeur des produits retournés (plafonné à la valeur + frais de livraison).
- **Saisir un retour** pour un client au téléphone (référence + téléphone), créé directement « accepté », même hors délai.
- Analyse : produits les plus retournés et répartition des raisons, montant remboursé ce mois, unités remises en stock.
- Notification admin à chaque nouvelle demande ; recherche Ctrl+K « retours ».

## Technique
- Paquet `returns` (tables `return_requests`, `return_lines`, créées automatiquement).
- Public : `GET /returns/track?reference=&telephone=`, `POST /returns` (vérification référence + téléphone, comme le suivi).
- Admin : `/admin/returns`, `/admin/returns/{id}/accept|refuse|receive|close`.
- Tests Vitest sur l'analyse des retours (19 tests au total).
