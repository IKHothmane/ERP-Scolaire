# AUDIT — ERP Scolaire (état au 2026-12-06, commit `3991dd2`)

> Rapport d'audit **sans aucune modification du code**. Les sondes ont tourné sur des bases SQLite temporaires (`ERP_DB` / `ERP_DATA_DIR` pointant vers un dossier temporaire) ; `data/erp.sqlite` n'a pas été touché.
> Document sensible : il décrit des failles exploitables dans la configuration livrée. À ne pas publier tant que les correctifs P0 ne sont pas faits (le dépôt GitHub est public).

## 1. Méthode et limites

| Élément | Fait |
|---|---|
| Lecture intégrale du code serveur (`src/*.js`, `src/modules/*.js`, `scripts/restore.js`) | oui |
| Lecture de `public/` | **partielle** : structure, pages, appels API, usage de `innerHTML` ; pas de relecture ligne à ligne des 85 Ko de JS |
| `npm test` | 20/20 verts (4 s) |
| `npm audit` | 0 vulnérabilité connue |
| Licences des 77 paquets installés (lecture de leurs `package.json`) | voir §8 |
| Sondes d'exécution sur base temporaire | 2 scripts, résultats §4 (tous reproduits) |
| Test de l'interface dans un navigateur | **non fait** : l'audit UI est statique |
| Comparaison OpenEduCat / Gibbon / Frappe | pages officielles lues (liens dans `MISSING_FEATURES.md`) |

Ce qui n'a **pas** été vérifié : comportement sous charge, Windows en service (PM2/service), Node < 24, compatibilité navigateurs, exactitude comptable CGNC (exige un expert-comptable), conformité légale (loi 09-08 / CNDP, CNSS).

## 2. Inventaire

- **Stack** : Node ≥ 22.5, Express 5.3, `node:sqlite` (module intégré), PDFKit. Front : JavaScript natif en modules ES, sans framework ni build, PWA (service worker, manifeste).
- **Taille** : ~4 000 lignes de code (serveur ≈ 2 600, front ≈ 100 Ko), 37 fichiers suivis par git.
- **Base** : 49 tables, `journal_mode=WAL`, `foreign_keys=ON`. **Aucun** système de migration (`CREATE TABLE IF NOT EXISTS` uniquement ; pas de `PRAGMA user_version`, pas de `ALTER TABLE`).
- **API** : ≈ 100 routes dédiées + CRUD générique (`mountCrud`) pour 18 ressources.
- **Rôles** : 7 (admin, directeur, secrétaire, comptable, enseignant, parent, élève) ; table `PERMS` dans `src/auth.js:62`, cloisonnement par ligne dans les routes.
- **Front** : 26 pages (`PAGES.*`) dans `app.js` et `extra.js`.
- **Données de démo** : `seed.js` (200 élèves fictifs, mot de passe commun `Demo@2026!`).

## 3. Tests existants (20) — ce qu'ils couvrent vraiment

Connexion/refus · comptage admin · cloisonnement parent · enseignant limité à ses matières · moyenne pondérée et rang · paiements (surpaiement refusé) · conflit d'emploi du temps **à la création** · appel enregistré/relu · comptabilité (équilibre, balance) · écriture auto du paiement · PDF + vérification publique · signature PNG · accusé de bulletin · discipline · e-learning (quiz) · visioconférence (liens) · messagerie (file d'attente) · transport (jeton GPS, capacité) · import CSV · sauvegarde manuelle.

**Aucun test** pour : bibliothèque/prêts, annonces, années/niveaux/matières/coefficients, classes/affectations, gestion des utilisateurs (création, désactivation, mot de passe), `PUT /school`, journal d'audit, génération de factures, annulation de facture, relances d'impayés, absences du jour, devoirs (e-learning), alertes transport, `npm run restore`, sauvegarde automatique et rotation, suppression de données (cascades), suites de scénarios de sécurité (§4).

## 4. Constats

Légende : **C** critique · **H** haut · **M** moyen · **B** bas. « Reproduit » = confirmé par exécution sur base temporaire.

### 4.1 Sécurité et installation

| ID | Sév. | Constat | Preuve |
|---|---|---|---|
| S-01 | **C** | **Connexion administrateur automatique par défaut.** Si `HOST` est local (valeur par défaut), toute requête sans session devient `admin@ecole.local`. [start-local.cmd](start-local.cmd) active aussi `DEV_AUTOLOGIN`. Aucune vérification de `Host` ni d'`Origin`. | `src/api.js:36-47`. Reproduit : `GET /api/me` sans cookie → admin ; `POST /api/backups` sans cookie avec `Origin: https://evil.example` → 201 ; `Host: evil.example` → 200. |
| S-02 | **C** | Conséquence de S-01 : une page web quelconque ouverte dans le navigateur du poste peut déclencher des écritures (requêtes « simples » sans cookie) et, par DNS rebinding, lire des données, dont `GET /api/backups/:name` = **toute la base**. Derrière un reverse proxy local (nginx → 127.0.0.1), **tous les visiteurs seraient admin**. | idem. Avec connexion obligatoire, `SameSite=Lax` réduit fortement le risque ; la correction reste : connexion active par défaut + liste blanche de `Host` + contrôle d'`Origin` sur les écritures. |
| S-03 | **C** | **Données de démonstration chargées automatiquement** sur une base vide, avec le mot de passe connu `Demo@2026!` pour les 7 rôles (dont admin). Une installation chez un client démarre avec 200 élèves fictifs. | `src/server.js:29-32`, `src/seed.js:10` |
| S-04 | **H** | Aucun assistant d'installation, aucune création du premier administrateur, aucun changement de mot de passe forcé. | absence de code |
| S-05 | **H** | Cookie de session sans attribut `Secure` ; aucun en-tête HSTS. | `src/auth.js:53` |
| S-06 | **H** | Changement de son propre mot de passe : les **autres sessions restent valides**. Seul `PUT /users/:id` (admin) purge les sessions. | `src/api.js:573-580` ; reproduit (HTTP 200 sur l'ancienne session). |
| S-07 | **M** | Politique de mot de passe : 8 caractères minimum, aucune complexité (`12345678` accepté pour un admin, reproduit). Pas de réinitialisation, pas d'e-mail de récupération, pas de A2F. | `src/api.js:549, 561, 577` |
| S-08 | **M** | Limitation des tentatives de connexion par couple `IP|e-mail` uniquement, en mémoire : 20 e-mails différents depuis la même IP → 0 blocage (reproduit). Compte bloqué par le même mécanisme (déni de service sur un compte ciblé). `req.ip` non fiable derrière un proxy (pas de `trust proxy`). | `src/api.js:21-31` |
| S-09 | **M** | Rôle `enseignant` : lecture **complète** des fiches enseignants (CIN, téléphone, e-mail) ; seuls parent et élève sont filtrés. | `src/auth.js:71`, `src/api.js:132` |
| S-10 | **M** | Jeton GPS stocké en clair, sans rotation automatique ni limitation de débit sur `/gps/ping`. | `src/modules/transport.js:11-20,89-96` |
| S-11 | **M** | Cachet numérique des documents : l'empreinte n'est calculée que sur un contenu non conservé ; la page de vérification confirme l'existence d'un code, pas l'intégrité du document présenté. | `src/modules/documents.js:21-29,58-67` |
| S-12 | **B** | CSP : `style-src 'unsafe-inline'` ; pas de `frame-ancestors` explicite (X-Frame-Options présent). Aucune utilisation de `innerHTML` côté front (le seul résultat de la recherche est un commentaire) : **point positif**. | `src/server.js:18` |
| S-13 | **B** | Sauvegardes dans `data/backups/` sur le même disque que la base, non chiffrées, restauration en ligne de commande uniquement. | `src/modules/import_backup.js:85-98`, `scripts/restore.js` |
| S-14 | **M** | Dépendance à `node:sqlite`, module intégré à Node **toujours marqué expérimental/en développement actif** dans la documentation Node 22–24 (à revérifier sur la version cible avant la vente). Exige Node ≥ 22.5 ; sous 22.5–22.12 un drapeau est nécessaire. | `package.json` (`engines`), `src/db.js:1` |
| S-15 | **M** | Aucune licence de logiciel (fichier `LICENSE`/EULA), aucun mécanisme de clé de licence, aucun installateur Windows : la vente « licence permanente » n'a pas de support technique ni juridique dans le dépôt. Dépôt actuellement **public**. | absence de fichiers |

### 4.2 Intégrité des données (défauts réels, reproduits)

| ID | Sév. | Constat | Preuve |
|---|---|---|---|
| D-01 | **C** | **L'appel d'absences efface celui des autres.** `POST /attendance/bulk` supprime toutes les absences de la classe pour la date, quel que soit l'enseignant ou la matière. Au collège/lycée, le 2ᵉ appel du jour détruit le 1ᵉʳ. Reproduit : appel A (absence élève 1) puis appel B (retard élève 2) → il ne reste que le retard. | `src/api.js:270` |
| D-02 | **C** | **Suppression d'un élève = perte en cascade des factures et paiements** (`ON DELETE CASCADE`), alors que les écritures comptables correspondantes restent (`entries.source_id` sans clé étrangère) : comptabilité incohérente et pièces justificatives perdues. Reproduit (18 factures disparues en un appel). Le journal d'audit enregistre `delete students` sans détail. | `src/db.js:101-111`, `src/modules/schema.js:90`, `src/core.js:105-113` |
| D-03 | **H** | **Numéros de facture dupliqués après suppression.** `nextNumber()` = `COUNT(*)+1`. Après D-02, la création d'une facture échoue en `UNIQUE` : reproduit, **19/19 créations refusées** après suppression d'un élève ayant 18 factures. | `src/api.js:424-428` |
| D-04 | **H** | Le bulletin compte **toutes** les absences de l'élève, sans filtre de période (une absence de 2020 apparaît sur le bulletin S1 ; reproduit). | `src/grades.js:100-104` |
| D-05 | **H** | Aucun **historique d'inscription** : `students.class_id` est le seul lien à une classe. Changer l'élève de classe/année réécrit le passé (bulletins, effectifs). Bloquant pour les réinscriptions. | `src/db.js:61-67` |
| D-06 | **H** | Un enseignant peut modifier une absence d'une classe qui n'est pas la sienne (`PUT /attendance/:id` sans contrôle). Reproduit (200 au lieu de 403). | `src/api.js:283-288` |
| D-07 | **H** | Conflit d'emploi du temps contourné par modification : la vérification n'est faite qu'à la création (`beforeInsert`) ; `PUT /timetable/:id` crée un conflit classe+enseignant (reproduit, 200). La salle n'est jamais contrôlée. | `src/api.js:137`, `src/core.js:93-104` |
| D-08 | **H** | Aucun contrôle de **capacité de classe** (reproduit : capacité 24, inscription acceptée au-delà) ; aucun contrôle de **doublon** d'élève sans code Massar (reproduit : 201/201). | `src/api.js:98-100` |
| D-09 | **M** | Pas d'unicité de l'année « courante » (reproduit : 2 années courantes). Les imports et les générations de factures supposent une seule année. | `src/db.js:19-21` |
| D-10 | **H** | **Aucune migration de schéma** : impossible de faire évoluer une base déjà installée chez un client sans script manuel. Contredit l'exigence « conserver toutes les données et leur compatibilité ». | `src/db.js`, `src/modules/schema.js` |
| D-11 | **M** | Listes tronquées **silencieusement** : `LIMIT 1000` sans pagination (`core.js:69`) ; factures `LIMIT 3000` alors que la démo en contient 3 800 (`api.js:402`) ; messagerie `LIMIT 400/300` ; PDF/rapports idem. Une école de plus de 1 000 élèves ne verrait pas tous ses élèves. | lignes citées |
| D-12 | **M** | Suppression de sauvegarde : la rotation garde 14 fichiers **tous types confondus** ; les sauvegardes manuelles sont supprimées comme les automatiques. | `src/modules/import_backup.js:95-98` |
| D-13 | **M** | Montants en `REAL` (virgule flottante) avec arrondis ponctuels : risque d'écarts de centimes cumulés. | `src/db.js:98-111` |
| D-14 | **M** | Comptabilité : écritures supprimables (annulation de facture = suppression de l'écriture, sans contre-passation) ; pas d'exercice, pas de clôture, pas de période verrouillée. Les paiements ne peuvent être ni annulés ni remboursés (aucune route). | `src/modules/accounting.js:56,117-125`, `src/api.js:465-497` |
| D-15 | **M** | `DELETE` générique sans contrôle de dépendances métier : supprimer une classe sans élève entraîne en cascade (les classes avec élèves sont protégées par clé étrangère) son emploi du temps, ses évaluations (donc les notes), ses affectations de matières et ses cours. Pas de suppression logique (archivage). | `src/core.js:105-113`, `src/db.js:51-95` |

### 4.3 Fonctionnel, communication et UX

| ID | Sév. | Constat | Preuve |
|---|---|---|---|
| F-01 | **H** | Messagerie : **aucun envoi réel** par défaut (file d'attente + liens `wa.me` à cliquer un par un). Fournisseurs Twilio/Meta codés mais **jamais testés** avec de vrais identifiants. Pas d'e-mail, pas de notifications automatiques, pas de consentement/désabonnement, pas de planification. | `src/modules/messaging.js:5-69` |
| F-02 | **M** | Détection des doublons d'absence par `LIKE '%absent%'` sur le corps du message ; relances d'impayés **sans déduplication** (une relance par clic) ; envoi groupé tronqué à 400 destinataires sans avertissement ; un parent multi-enfants n'est notifié que pour un seul. | `src/modules/messaging.js:102,119,126-136` |
| F-03 | **M** | Appel d'absences **par jour et par classe** seulement : pas de séance/matière, ni de période, donc pas d'appel par enseignant (cause de D-01). | `src/api.js:262-282` |
| F-04 | **M** | Bulletins : pas d'appréciation par matière ni de conseil de classe, pas de mention arabe, pas de bulletin par compétences (primaire). PDF en Helvetica : **aucun caractère arabe**. Décision de passage uniquement proposée à l'écran. | `src/grades.js:109-110`, `src/modules/documents.js` |
| F-05 | **M** | Quiz sans limite de tentatives ; devoirs sans fichier ; réponse d'élève réécrite et note effacée à la resoumission. | `src/modules/school_life.js:168-204` |
| F-06 | **M** | Traduction arabe : menus uniquement (≈ 40 libellés) ; le reste de l'interface, les messages d'erreur et les PDF restent en français. | `public/app.js:7-17` |
| F-07 | **B** | Routes **sans interface** (vérifié par grep + script) : annulation de facture, facture manuelle, grand livre (`/accounting/ledger`), résultats de classe (`/results`), justification d'une absence (`PUT /attendance/:id`), retrait d'un parent. Fonctionnalités donc inaccessibles aux utilisateurs. À confirmer au cas par cas : suppression de quiz/cours/incident. | `public/*.js` |
| F-08 | **B** | Pas de page « Dossier élève » complète (modale en lecture seule), pas de pièce jointe, pas de photo, pas d'export Excel/CSV des listes. | `public/app.js:174-198` |

## 5. Points solides constatés

- Cloisonnement par ligne correct sur élèves, notes, finances, discipline, e-learning (parents/élèves/enseignants), couvert par des tests.
- Mots de passe `scrypt` avec comparaison à temps constant ; jetons de session aléatoires hachés en base ; cookie `HttpOnly` ; sessions de 12 h.
- Requêtes SQL paramétrées partout (les noms de colonnes dynamiques proviennent de listes blanches dans le code).
- Aucun `innerHTML` : pas d'injection XSS par construction du DOM.
- Quiz corrigés côté serveur ; bonnes réponses jamais envoyées aux élèves.
- Import CSV en deux temps (aperçu puis validation) avec détection d'erreurs ; sauvegarde via `VACUUM INTO`.
- Écritures comptables équilibrées vérifiées à la création ; `foreign_keys=ON`.
- `npm audit` propre ; dépendances toutes permissives.

## 6. Verdict (état actuel)

L'application est une **bonne base de démonstration fonctionnelle**, pas encore un produit vendable à une école réelle. Les blocages sont, dans l'ordre : S-01/S-02/S-03 (sécurité et installation), D-10 + D-05 (évolutivité des données), D-01/D-02/D-03 (pertes ou blocages de données), F-01 (communication réelle).

## 7. Ce qui est volontairement hors audit

Conformité fiscale marocaine (TVA, CGNC), conformité CNDP, droit de la licence, accessibilité (WCAG), performances sous charge, sécurité de l'hôte Windows.

## 8. Licences des dépendances d'exécution

77 paquets (express 5.3, pdfkit 0.21 et leurs dépendances transitives) : **72 MIT, 4 ISC, 1 BSD-3-Clause**. Aucune GPL/AGPL/LGPL/MPL. Compatible avec une vente en licence permanente. Les dépôts clonés dans `references/design/` (Tabler, Pico, Lucide, Heroicons, Chart.js, etc.) sont MIT/ISC/Apache-2.0 mais **ne sont pas des dépendances** ; aucun code n'en a été copié (voir `THIRD_PARTY_NOTICES.md`). À vérifier à chaque nouvelle dépendance avec le même script de relevé.
