# ERP Scolaire — primaire, collège, lycée (Maroc)

ERP de gestion d'écoles privées marocaines. Node.js 22.5+ (SQLite intégré), aucune dépendance native, aucun service payant.

## Lancer
```
npm install
npm start                    # http://localhost:4100 (PORT=... pour un autre port) — ou start-local.cmd sous Windows
```
**Première utilisation** : base vide → un assistant d'installation (depuis l'ordinateur qui héberge le logiciel, ou avec `ERP_SETUP_TOKEN`) crée l'établissement, l'année scolaire et le compte administrateur. Aucun compte ni donnée de démonstration n'est créé automatiquement.

**Démonstration / développement** : `npm run seed -- --reset` charge des données FICTIVES (200 élèves…), ou `ERP_DEMO=1` au démarrage. `start-dev.cmd` (`ERP_DEV=1`) ouvre l'application en administrateur, boucle locale uniquement : **jamais avec de vraies données**.

**Réseau** : le serveur n'accepte que les noms d'hôte connus (localhost, nom et IP de la machine) ; ajouter les autres avec `ALLOWED_HOSTS=ecole.exemple`. Derrière HTTPS : `ERP_HTTPS=1` (cookie Secure + HSTS), et `TRUST_PROXY=1` si proxy.

## Comptes de démonstration (mot de passe : `Demo@2026!`)
| Rôle | E-mail |
|---|---|
| Administrateur | admin@ecole.local |
| Directeur | directeur@ecole.local |
| Secrétaire | secretaire@ecole.local |
| Comptable | comptable@ecole.local |
| Enseignant | voir la liste des enseignants (prenom.nom@ecole.local) |
| Parent | parent1@exemple.ma … parent10@exemple.ma |
| Élève | voir Utilisateurs (eleve<ID>@ecole.local) |

Ces comptes n'existent qu'après `npm run seed` ou `ERP_DEMO=1`. Ne jamais les conserver pour un usage réel.

## Ce qui fonctionne (testé : `npm test`, 60 tests)
**Socle** : établissement et années · cycles et niveaux (1AP→6AP, 1AC→3AC, TC, 1BAC, 2BAC) · classes, filières · élèves (code Massar) · parents · enseignants et personnel · matières et coefficients · emploi du temps avec détection des conflits · absences et retards · évaluations, moyennes pondérées sur 20, rang, mention, bulletins · frais en MAD, factures, paiements partiels, impayés · bibliothèque · annonces · 7 rôles avec cloisonnement par ligne · journal d'audit · interface FR / AR (menus).

**Modules ajoutés**
| Module | Contenu | Limites |
|---|---|---|
| Transport | lignes, arrêts, véhicules, chauffeurs, abonnements (contrôle de capacité), échéances assurance / visite / permis, positions GPS (`POST /api/gps/ping`, en-tête `x-gps-token`, jeton par véhicule) | aucun boîtier GPS n'est fourni ; positions de démo simulées ; pas de carte intégrée (lien OpenStreetMap) |
| Discipline | incidents par type et gravité, sanctions, suivi, visibilité limitée (parent : ses enfants ; enseignant : ses classes) | |
| E-learning | cours, leçons (texte + lien vidéo https), quiz corrigés côté serveur (les bonnes réponses ne sont jamais envoyées à l'élève), devoirs, rendus, notation | pas d'envoi de fichiers |
| SMS / WhatsApp | modèles (absence, impayé, réunion), envoi groupé, absents du jour, relances d'impayés, historique | mode `outbox` par défaut : file d'attente + liens `wa.me`, **rien n'est envoyé**. Twilio et Meta WhatsApp Cloud API sont codés mais **non testés** (aucun identifiant) |
| Visioconférence | réunions planifiées ; lien Jitsi généré automatiquement ; liens Zoom / Meet / Teams collés et vérifiés (https + domaine) | pas d'intégration API des services |
| Comptabilité | plan comptable simplifié (35 comptes, inspiré du CGNC), écritures automatiques (facture, paiement, dépense), écritures manuelles équilibrées, balance, grand livre, compte de produits et charges | **à faire valider par un expert-comptable** ; pas de bilan ni de TVA |
| Documents | PDF natifs : bulletin, attestation de scolarité, reçu de paiement ; signature manuscrite de la direction ; numéro et empreinte de vérification, page publique `/verify.html` ; accusé de lecture du bulletin par le parent (mot de passe ressaisi) | « cachet numérique simple », **pas une signature électronique qualifiée** ; texte PDF en police latine (pas d'arabe) |
| Import Massar | CSV (séparateur détecté, colonnes reconnues par alias), simulation puis validation, mise à jour par code Massar, création des parents | pas de lecture directe d'Excel : enregistrer en CSV |
| Sauvegardes | automatique quotidienne + manuelle + avant chaque migration, rotation par type, vérification d'intégrité, copie hors site (`BACKUP_COPY_DIR` ou page Sauvegardes) chiffrable (`BACKUP_PASSPHRASE`, AES-256-GCM), alertes, restauration depuis l'interface (mot de passe + « RESTAURER ») | le serveur redémarre après restauration : utiliser `start-local.cmd` (relance sur code 75) ou un service qui relance |
| Application mobile | PWA : installable depuis le navigateur (manifeste, icônes, coque en cache hors ligne), interface adaptée au téléphone | pas d'application native Android / iOS pour les magasins |

### Messagerie réelle (optionnel)
Variables d'environnement : `MSG_PROVIDER=twilio|meta`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`, `META_WA_TOKEN`, `META_WA_PHONE_ID`. Ces services sont payants ou soumis à validation : ils ne sont pas activés ici.

## Sauvegarde et restauration
Page **Sauvegardes** (administrateur) : état, alertes (aucune sauvegarde récente / aucune copie hors site), téléchargement, restauration. En ligne de commande, serveur arrêté : `npm run restore -- <fichier.sqlite | fichier.sqlite.enc>` (`BACKUP_PASSPHRASE` pour une copie chiffrée) ; l'état actuel est conservé dans `data/backups/avant-restauration-*.sqlite`. Conservation : `BACKUP_KEEP_AUTO` (14), `BACKUP_KEEP_MANUAL` (30), `BACKUP_KEEP_MIGRATION` (10). `NO_AUTO_BACKUP=1` désactive la sauvegarde automatique.

## Licence (vente avec licence permanente)
Licence hors ligne signée Ed25519, sans abonnement ni serveur de licence.
- **Éditeur** : `npm run license:keygen -- <dossier-secret-hors-dépôt>` (une seule fois ; la clé publique `src/license-public.pem` est alors embarquée et la licence devient obligatoire), puis `npm run license:issue -- --key <license-private.pem> --customer "École X" [--max-students N] [--support-until AAAA-MM-JJ]`. Conserver la clé privée hors du dépôt et la sauvegarder.
- **Client** : page **Licence** (administrateur). Sans licence : 30 jours d'évaluation puis **lecture seule** (consultation et sauvegardes restent possibles).
- Ce mécanisme encadre l'usage honnête ; il n'est pas inviolable (le code s'exécute chez le client). Trame de contrat : `EULA.fr.md` (à faire valider par un juriste).

## Pas encore fait
Internat, santé (infirmerie), cantine détaillée, RH / paie marocaine (CNSS, AMO, IR), budgets, anciens élèves, bourses, génération automatique d'emploi du temps, bulletin par compétences (primaire), applications natives.
