# ERP Scolaire — primaire, collège, lycée (Maroc)

ERP de gestion d'écoles privées marocaines. Node.js 22.5+ (SQLite intégré), aucune dépendance native, aucun service payant.

## Lancer
```
npm install
npm run seed -- --reset      # données de démonstration FICTIVES (200 élèves, 150 parents, 20 enseignants, 5 personnels, 12 classes)
npm start                    # http://localhost:4100   (PORT=... pour un autre port ; le port 3000 est volontairement évité)
```
Pour l'instant, **la connexion est désactivée** : `npm start` ouvre directement l'application en administrateur (uniquement tant que le serveur écoute en local). Pour réactiver l'écran de connexion : `REQUIRE_LOGIN=1` (PowerShell : `$env:REQUIRE_LOGIN=1`).
Sans cette variable, l'écran de connexion est actif (mots de passe hachés scrypt, sessions HttpOnly, limitation des essais).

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

Changer ces mots de passe avant tout usage réel.

## Ce qui fonctionne (testé : `npm test`, 20 tests)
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
| Sauvegardes | sauvegarde quotidienne automatique (14 conservées), sauvegarde manuelle, téléchargement, `npm run restore -- <fichier>` | copier aussi les sauvegardes hors de l'ordinateur |
| Application mobile | PWA : installable depuis le navigateur (manifeste, icônes, coque en cache hors ligne), interface adaptée au téléphone | pas d'application native Android / iOS pour les magasins |

### Messagerie réelle (optionnel)
Variables d'environnement : `MSG_PROVIDER=twilio|meta`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`, `META_WA_TOKEN`, `META_WA_PHONE_ID`. Ces services sont payants ou soumis à validation : ils ne sont pas activés ici.

## Sauvegarde et restauration
`npm run restore -- backup-AAAA-MM-JJ-HH-MM-auto.sqlite` (serveur arrêté). Le fichier est vérifié ; l'état actuel est conservé dans `data/backups/avant-restauration-*.sqlite`. `NO_AUTO_BACKUP=1` désactive la sauvegarde automatique.

## Pas encore fait
Internat, santé (infirmerie), cantine détaillée, RH / paie marocaine (CNSS, AMO, IR), budgets, anciens élèves, bourses, génération automatique d'emploi du temps, bulletin par compétences (primaire), applications natives.
