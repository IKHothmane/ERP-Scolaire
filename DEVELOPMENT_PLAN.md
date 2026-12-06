# DEVELOPMENT_PLAN — de la démo au produit vendable

**Statut : PROPOSITION, non démarrée.** Aucune ligne de code n'est modifiée avant validation de ce plan. Références : `AUDIT.md` (constats S-/D-/F-), `PRIORITIES.md` (numéros de lignes #), `MISSING_FEATURES.md`.

## 0. Règles du projet (contraintes reçues)

1. Aucune fonctionnalité existante n'est supprimée.
2. Toutes les données et leur compatibilité sont conservées : changements de schéma **additifs** (nouvelles tables/colonnes), jamais de suppression ni de renommage destructif dans la même version ; sauvegarde automatique avant toute migration.
3. Aucun déploiement en production, aucun dépôt tiers touché, aucun service payant, aucune donnée réelle utilisée dans les tests.
4. Toute nouvelle dépendance : licence vérifiée (MIT/ISC/BSD/Apache-2.0 uniquement) et inscrite dans `THIRD_PARTY_NOTICES.md`. Objectif : **zéro nouvelle dépendance d'exécution** sauf nécessité démontrée.
5. Une fonctionnalité n'est « terminée » que si : test automatisé vert + accessible dans l'interface + migration testée + doc d'exploitation à jour (critère de sortie de `PRIORITIES.md` §3).
6. Travail sur une branche `dev` ; aucun commit/push sans accord. **Le dépôt GitHub est public : ne pas y publier `AUDIT.md` ni le code des correctifs de sécurité avant la sortie de la Phase 1** (le passer en privé est recommandé).

## 1. Décisions à prendre avant la Phase 1

| # | Décision | Recommandation |
|---|---|---|
| Q1 | Dépôt GitHub : public ou privé ? | Privé (produit vendu, audit sensible) |
| Q2 | Modèle de déploiement cible | Installation locale Windows (service) sur le PC/serveur de l'école, accès par le réseau local ; pas de cloud |
| Q3 | `node:sqlite` (intégré, expérimental) ou `better-sqlite3` (MIT, module natif) | Garder `node:sqlite` en l'encapsulant derrière `src/db.js` pour pouvoir changer ; **embarquer la version de Node** dans l'installateur |
| Q4 | Licence permanente | Clé signée (Ed25519, `node:crypto`) vérifiée hors ligne, liée au nom de l'école ; **sans** blocage des données si la clé manque (mode lecture seule) |
| Q5 | Messages sans service payant | E-mail SMTP de l'école + WhatsApp/SMS assistés (liens) par défaut ; Twilio/Meta restent optionnels avec le compte de l'école |
| Q6 | Police arabe pour les PDF | Police OFL embarquée (Noto Naskh Arabic ou Amiri) : licence libre, à ajouter aux notices |
| Q7 | Montants : `REAL` → entiers en centimes | Oui, par colonnes additives (`amount_cents`) + bascule en 2 versions |
| Q8 | Relire un expert-comptable (CGNC) et un conseil juridique (CNDP, licence) | Oui, avant la vente, hors développement |

## 2. Phase 0 — Filet de sécurité (avant tout correctif)

| Tâche | Livrable |
|---|---|
| Copie de `data/erp.sqlite` hors dépôt (jamais commitée) | sauvegarde de référence |
| Test de **contrat de routes** : liste des ~100 routes actuelles + codes de réponse | un test qui échoue si une route/fonction disparaît (règle 1) |
| Extraire les helpers de test (`login`, serveur éphémère) | `test/helpers.js` |
| Écrire d'abord les tests **rouges** des défauts reproduits (S-01, S-06, D-01, D-02, D-03, D-04, D-06, D-07, D-08, D-09) | suite `test/regressions.test.js`, marquée attendue-échec jusqu'à correction |
| Script de relevé des licences | `scripts/licenses.mjs`, exécuté en test |

Sortie : 20 tests existants verts + suite de régression rédigée.

## 3. Phase 1 — Sécurité et installation (P0 : #1, #2, #30, #34)

| Tâche | Constats | Test d'acceptation |
|---|---|---|
| Connexion obligatoire par défaut ; auto-login seulement avec `ERP_DEV=1` et jamais hors boucle locale, jamais derrière proxy | S-01 | `GET /me` sans cookie → 401 en configuration par défaut |
| Liste blanche de `Host`, contrôle d'`Origin` sur POST/PUT/DELETE, en-têtes `Secure` + HSTS (si HTTPS), `frame-ancestors` | S-02, S-05, S-12 | requête avec `Host`/`Origin` étrangers → 403 |
| Plus de seed automatique ; assistant de premier lancement (école, année, premier administrateur, mot de passe fort) ; la démo devient une commande explicite `npm run seed` | S-03, S-04 | base vide → page d'installation, aucun compte par défaut |
| Mots de passe : minimum 10, liste de mots faibles, mot de passe provisoire à changer ; purge de **toutes** les sessions au changement ; réinitialisation par l'administrateur puis par e-mail (Phase 5) | S-06, S-07 | tests dédiés |
| Limitation des tentatives par IP **et** par compte (délai progressif plutôt que verrou), `trust proxy` configurable | S-08 | 20 comptes/même IP → blocage |
| Données personnelles des enseignants limitées aux rôles utiles | S-09 | enseignant ne reçoit plus CIN/téléphone d'autrui |
| Rotation du jeton GPS, limitation de débit | S-10 | test |
| Licence permanente : clé signée hors ligne + EULA + écran « À propos » | S-15 | clé valide/invalide/absente |
| Installateur Windows : Node embarqué, service, raccourci, dossier de données hors du dossier du programme | S-04, S-14 | installation sur machine vierge (VM) |

Sortie : plus aucune faille critique ouverte ; **seulement après**, le dépôt peut être rendu public sous une forme contrôlée ou rester privé.

## 4. Phase 2 — Intégrité des données et migrations (P0 : #5–8, #12, #28, #29)

Ordre imposé : **migrations → enrollments → correctifs**.

1. **Moteur de migrations** (D-10) : table `schema_migrations` / `PRAGMA user_version`, scripts numérotés idempotents, sauvegarde automatique avant migration, verrouillage en cas d'échec avec retour arrière (restauration de la sauvegarde). Test : base de la version actuelle (fixture committée générée par `seed`) → migration → comparaison des comptages et d'un échantillon.
2. **`enrollments(student_id, year_id, class_id, status, date_in, date_out)`** (D-05), peuplée à partir de `students.class_id` ; `students.class_id` reste en lecture pour compatibilité (colonne conservée, maintenue synchronisée). Les bulletins et la facturation passent par l'inscription de l'année.
3. Correctifs, chacun avec un test de non-régression :
   - D-01 : présences par **séance** (`period`, `subject_id`, `teacher_id`) ; l'ancien appel journalier reste supporté (période 0).
   - D-02 : suppression d'élève remplacée par **archivage** (statut `radie`/suppression logique) ; suppression physique refusée s'il existe factures/paiements/notes ; clé étrangère ou verrou sur `entries.source_id` ; audit détaillé.
   - D-03 : numérotation par séquence (`sequences`) dans la même transaction ; jamais réutilisée.
   - D-04 : absences filtrées par période du semestre/année.
   - D-06/D-07 : contrôle d'appartenance sur `PUT` ; conflits classe/enseignant/**salle** vérifiés aussi à la modification.
   - D-08 : capacité (avertissement/blocage configurable) et détection de doublons (nom + naissance).
   - D-09 : une seule année courante (index unique partiel).
   - D-11 : pagination (`limit`/`offset`/total) sur toutes les listes + interface (tables paginées, recherche serveur).
   - D-12 : rétention séparée manuel/auto ; D-13 : montants en centimes (additif) ; D-14 : contre-passation au lieu de suppression, exercices et période verrouillée, annulation/remboursement de paiement ; D-15 : suppression logique des référentiels.
4. Brancher dans l'interface les routes orphelines (F-07).

Sortie : suite de régression entièrement verte ; test de migration depuis la base actuelle sans perte.

## 5. Phase 3 — Sauvegardes d'exploitation (P0 : #3)

Copie vers un 2ᵉ emplacement configurable (disque externe/dossier réseau) · chiffrement optionnel (AES-GCM, `node:crypto`) · test de restauration automatique (restaure dans une base temporaire et vérifie `integrity_check`) · restauration depuis l'interface avec confirmation et sauvegarde de l'état courant · alertes si la dernière sauvegarde a plus de 48 h · documentation de reprise après sinistre. Tests : rotation, restauration, fichier corrompu.

## 6. Phase 4 — Admissions et réinscriptions (P0 : #31, #32)

- Admissions : formulaire public (désactivable) → candidat → pièces à fournir → liste d'attente → décision → création élève + parents + inscription + facture d'inscription. Anti-spam sans service externe (jeton, limitation de débit, champ piège).
- Réinscriptions : campagne par niveau (intentions des familles, frais de réinscription, vérification des impayés de l'année précédente), **passage de classe** en masse avec décision (admis/redoublant/sortant) tirée des moyennes annuelles et validée en conseil de classe, création des `enrollments` de la nouvelle année, clôture de l'ancienne.
- Tests : cycle complet candidat → élève ; passage d'une classe de 30 élèves avec redoublants ; bulletins de l'année précédente inchangés ; idempotence.

## 7. Phase 5 — Communication opérationnelle (P0 : #14, #33, #34)

E-mail SMTP (module `node:net/tls` natif ou dépendance MIT à justifier) · file d'envoi persistante avec reprise et limitation de débit · modèles bilingues FR/AR avec variables · déclencheurs automatiques (absence non justifiée, impayé échu, bulletin disponible) avec déduplication correcte (F-02) · consentement et désabonnement · journal d'envoi · réinitialisation de mot de passe par e-mail · mode assisté WhatsApp/SMS conservé. Tests contre un serveur SMTP local simulé et un faux fournisseur HTTP (aucun envoi réel dans les tests).

## 8. Phase 6 — P1

Ordre proposé : exports Excel/CSV et rapports (#49) → documents bilingues avec police arabe (#40, #25 interface complète) → portail parents complet + rendez-vous (#39, #41) → finances avancées (#38) → emploi du temps automatique (#35, algorithme à contraintes, sans dépendance) → cantine (#37) → RH et paie marocaine (#36, barèmes CNSS/AMO/IR paramétrables par date, **validation par un expert avant mise en service**).

## 9. Phase 7 — P2

Santé (#42, données sensibles : chiffrement, accès restreint, journal de consultation) → bibliothèque avancée (#45) → internat (#43) → stocks (#44) → bourses (#47) → anciens élèves (#46) → application mobile (#48, PWA enrichie avant toute app native).

## 10. Qualité continue

- `npm test` obligatoire avant chaque fusion ; objectif : chaque route a au moins un test nominal et un test d'accès refusé.
- Tests de migration à chaque changement de schéma (fixtures de chaque version publiée).
- Accessibilité et performance (Lighthouse/axe en développement, non livrés) ; test sur 2 000 élèves/10 000 factures pour valider la pagination.
- Revue de sécurité avant chaque version (checklist issue de `AUDIT.md`).
- Documentation : guide d'installation, guide administrateur, guide de reprise, notes de version.

## 11. Définition de « module réellement fonctionnel »

Données persistées et migrées · droits par rôle testés · interface complète (création, lecture, modification, archivage) · messages d'erreur clairs en FR/AR · journal d'audit détaillé · test nominal + refus + cas limite · documentation · aucune limite silencieuse (pagination, troncature).

---

## Journal d'avancement (2026-12-06)

| Phase | État | Preuve |
|---|---|---|
| 0 — filet de sécurité (tests, contrat de routes, fixture v1) | **Fait** | `test/routes.contract.test.js`, `test/migration.test.js`, `test/fixtures/v1.sqlite` |
| 1 — sécurité (S-01 … S-10) | **Fait côté serveur**, testé | `test/security.test.js` |
| 2 — intégrité des données (D-01 … D-15) | **Fait** sauf D-13 (arrondi à 2 décimales, pas encore de montants en centimes) | `test/integrity.test.js` |
| 3 — sauvegardes, restauration, années, verrou comptable | **Fait**, testé (copie hors site, chiffrement, restauration UI code 75, alertes) | `test/backup.test.js` |
| Interface (setup, pagination, annulations, séance d'absence, sauvegardes, années, verrou, licence) | **Écrite, syntaxe vérifiée, NON testée dans un navigateur** | à vérifier manuellement |
| Licence permanente Ed25519 + lecture seule + limite d'élèves + EULA (brouillon) | **Fait**, testé (`test/license.test.js`) ; EULA à valider par un juriste | |
| Installateur / service Windows | **Non fait** (non testable dans cet environnement) | `start-local.cmd` relance sur code 75 |
| 4 — admissions, réinscriptions / passage de classe | À faire | |
| 5 — communication réelle (SMTP, file persistante, consentement, réinitialisation par e-mail, A2F) | À faire | |
| P1 / P2 (emploi du temps auto, paie CNSS/AMO/IR, cantine, PDF bilingues, portail parents…) | À faire | |
