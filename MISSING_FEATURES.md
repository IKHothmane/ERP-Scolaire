# MISSING_FEATURES — fonctionnalités absentes ou partielles

Références **fonctionnelles uniquement** (aucun code lu ni copié). Sources consultées le 2026-12-06 :

| Produit | Pages lues | Remarque |
|---|---|---|
| OpenEduCat | https://www.openeducat.org/ et https://www.openeducat.org/features | liste commerciale (70+/73+ modules, chiffres du site non cohérents) ; certaines fonctions sont des extensions payantes |
| Gibbon | https://gibbonedu.org/features (la page `/about/` ne contient pas de liste) | modules « cœur » activables par rôle |
| Frappe Education | https://frappe.io/education | page marketing : ne cite ni internat ni congés élèves comme modules (la liste du fichier `docs/SPEC.md`, issue du dépôt, les mentionne) |

Les licences OpenEduCat (LGPL-3, d'après son site), Gibbon (GPL-3, connaissance générale, à confirmer) et Frappe (GPL-3, d'après `THIRD_PARTY_NOTICES.md`) interdisent de reprendre leur code dans un produit vendu sous licence propriétaire : la politique de `THIRD_PARTY_NOTICES.md` reste en vigueur.

## 1. Comparaison fonctionnelle

Légende : ✅ présent et testé · 🟡 présent mais partiel / non testé / défaut connu (renvoi `AUDIT.md`) · ❌ absent · — non listé par la source.

| Domaine | ERP Scolaire | OpenEduCat | Gibbon | Frappe Educ. |
|---|---|---|---|---|
| Dossier élève, parents, code Massar | 🟡 (pas de dossier complet, pas de pièces jointes, D-08) | ✅ | ✅ profil unique | ✅ |
| Admissions / candidatures en ligne | ❌ | ✅ (admission, CRM) | ✅ formulaire public, file prioritaire | ✅ formulaires, admission multiple |
| Inscription, réinscription, passage | ❌ (D-05) | ✅ | ✅ inscription | ✅ programme, lots, promotion |
| Emploi du temps (saisie) | 🟡 (conflit au PUT, D-07 ; pas de salles) | ✅ | ✅ + réservation de salles | ✅ |
| Emploi du temps automatique | ❌ | — | — | — |
| Présences | 🟡 (D-01, F-03) | ✅ + biométrie/visage | ✅ + parents, évacuation | ✅ |
| Notes, moyennes, bulletins | 🟡 (D-04, F-04) | ✅ | ✅ Markbook, rubriques | ✅ critères, promotion |
| Examens (planning, salles) | ❌ | ✅ + OMR | ✅ évaluation formelle | ✅ planning, lieu |
| Frais, factures, reçus | 🟡 (D-02, D-03, D-14) | ✅ échéanciers, portail | ✅ échéanciers, relances, dépenses avec validation | ✅ structures, remises, calendriers |
| Paiement en ligne | ❌ | ✅ | — | ✅ (Razorpay, non pertinent au Maroc) |
| Comptabilité | 🟡 (non validée par un expert) | ✅ | 🟡 | via ERPNext |
| Paie et RH | ❌ | ✅ paie, recrutement, évaluations | ✅ contrats, recrutement | via ERPNext |
| Congés (élèves / personnel) | ❌ | ✅ | — | ✅ portail |
| Transport | 🟡 (pas de boîtier GPS) | ✅ | extension | — |
| Internat | ❌ | ✅ | — | (selon `SPEC.md`) |
| Cantine | ❌ | ✅ menus, caisse, stock | — | — |
| Santé / infirmerie | ❌ | dossier santé dans le profil | alertes médicales, besoins spécifiques | — |
| Bibliothèque | 🟡 (non testée ; pas de retards ni amendes) | ✅ codes-barres, amendes | ✅ | — |
| Portail parents | 🟡 (lecture seule partielle) | ✅ notes, présences, soldes | ✅ via Messenger/Planner | ✅ + paiement |
| Communication (SMS, WhatsApp, e-mail) | 🟡 (F-01) | ✅ + WhatsApp, e-mail | ✅ e-mail, SMS, mur de messages | — |
| Rendez-vous parents-enseignants | ❌ | ✅ rendez-vous en ligne | — | — |
| Discipline / comportement | 🟡 | — | ✅ | — |
| LMS / quiz / devoirs | 🟡 (F-05) | ✅ très complet | ✅ planificateur | — |
| Documents, signature | 🟡 (S-11, F-04) | ✅ + e-signature, transcript | — | — |
| Inventaire / achats / stocks | ❌ | ✅ | ✅ (bibliothèque) | via ERPNext |
| Anciens élèves, placement | ❌ | ✅ | — | — |
| Bourses / aides | ❌ | — | — | remises sur frais |
| Application mobile | 🟡 PWA | ✅ application | — | portail |
| Rapports, tableaux de bord | 🟡 (aucun export Excel/CSV) | ✅ | ✅ suivi graphique | ✅ |
| Multi-établissements | ❌ | ✅ | — | ✅ |
| Gestion des utilisateurs, audit | 🟡 (S-04…S-08) | ✅ | ✅ | ✅ |
| Sauvegarde / restauration | 🟡 (D-12, S-13) | hébergement | — | — |

## 2. Fonctionnalités absentes, avec le besoin marocain

Priorités détaillées dans `PRIORITIES.md`.

### Socle commercial (P0)
- Assistant d'installation : création du premier administrateur, choix de l'année, base vierge, mot de passe imposé.
- Authentification : connexion obligatoire par défaut, réinitialisation de mot de passe, verrouillage par IP, A2F optionnelle.
- Migrations de schéma versionnées et sauvegarde automatique avant migration.
- Sauvegardes : copie hors site (disque externe/dossier réseau), chiffrement, restauration depuis l'interface, rétention séparée manuel/auto.
- Clé de licence permanente hors ligne (aucun abonnement) et EULA.
- Admissions : candidature, liste d'attente, pièces à fournir, décision, création de l'élève.
- Réinscriptions et passage de classe en fin d'année, historique d'inscription par année.
- Envoi réel de messages (e-mail SMTP, SMS/WhatsApp via compte de l'école), modèles bilingues, journal d'envoi, désabonnement.

### Pédagogie et exploitation (P1)
- Génération automatique d'emploi du temps (contraintes enseignants, salles, volumes horaires de `level_subjects`).
- RH et paie marocaine : contrats, congés, CNSS, AMO, IR (barème), bulletin de paie PDF, déclarations préparées. **À faire valider par un expert-comptable.**
- Cantine : menus, inscriptions, présences au repas, facturation.
- Finances avancées : échéanciers par famille, remises fratrie, remboursements/avoirs, annulation de paiement, rapprochement de caisse, export comptable.
- Portail parents complet : bulletins, absences, justificatifs, soldes, rendez-vous, messages.
- Documents bilingues français/arabe (police arabe embarquée, sens RTL dans les PDF).
- Rendez-vous parents-enseignants (créneaux, confirmations, rappels).

### Compléments (P2)
- Santé : fiche médicale, allergies, vaccins, passages à l'infirmerie, autorisations.
- Internat : chambres, affectations, sorties, redevances.
- Stocks et achats : fournitures, fournisseurs, bons de commande, inventaire.
- Bibliothèque avancée : codes-barres, retards, amendes, réservations.
- Anciens élèves, bourses et aides (critères, décisions, impact sur facturation).
- Applications mobiles natives (au-delà de la PWA).

## 3. Ce qui est « visible mais pas réellement fonctionnel »

| Élément | Réalité |
|---|---|
| Messagerie « WhatsApp/SMS » | file d'attente seulement ; l'utilisateur clique chaque lien `wa.me` ; Twilio/Meta jamais testés (F-01) |
| Visioconférence | liens Jitsi/Zoom/Meet/Teams collés, pas d'intégration (volontaire, documenté) |
| Transport — GPS | réception de positions prête, positions de démo simulées, pas de carte intégrée |
| Comptabilité | écritures et balance réelles ; pas de bilan, TVA, exercice ; à valider par un expert |
| Signature « électronique » | cachet simple, sans valeur de signature qualifiée (documenté) |
| Arabe | menus seulement (F-06) |
| Factures : annulation, saisie manuelle ; grand livre ; justification d'absence ; résultats de classe | API prête, **aucun bouton** dans l'interface (F-07) |
| Bibliothèque, annonces, utilisateurs, années/niveaux | codés, **aucun test** automatisé |
