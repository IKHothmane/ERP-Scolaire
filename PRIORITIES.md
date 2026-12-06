# PRIORITIES — matrice des fonctionnalités et priorités

Règle d'application : **une fonctionnalité n'est « testée » que si un test automatisé de `test/*.js` la couvre ; « terminée » que si, en plus, elle est accessible dans l'interface et sans défaut ouvert** (renvois `AUDIT.md`).

Statuts : **T** existante et testée · **P** existante mais partielle (ou non testée) · **A** absente · **R** présente avec risque ou défaut avéré.
Priorités : **P0** (bloque la vente) · **P1** · **P2**. « — » = aucune action nécessaire.

## 1. Matrice : existant

| # | Fonctionnalité | Statut | Test couvrant | Constats | Priorité |
|---|---|---|---|---|---|
| 1 | Connexion, sessions, cloisonnement des rôles | **R** | « login… », « parent ne voit… » | S-01 S-02 S-05 S-06 S-07 S-08 S-09 | **P0** |
| 2 | Installation, premier démarrage, licence | **R** | aucun | S-03 S-04 S-15 D-10 | **P0** |
| 3 | Sauvegarde / restauration | **R** | « sauvegarde… » (manuelle seulement) | D-12 S-13 ; restauration non testée | **P0** |
| 4 | Journal d'audit | **P** | aucun | D-02 (suppressions sans détail) | **P0** |
| 5 | Élèves (CRUD, Massar, parents) | **R** | « admin voit 200 élèves » | D-02 D-05 D-08 D-11 F-08 | **P0** |
| 6 | Années scolaires, niveaux, matières, coefficients | **P** | aucun | D-09 D-15 | **P0** |
| 7 | Classes et affectations enseignants | **P** | partiel (« enseignant ne note que… ») | D-08 D-15 | **P0** |
| 8 | Absences et retards | **R** | « absences : appel… » | **D-01** D-04 D-06 F-03 F-07 | **P0** |
| 9 | Notes, évaluations, moyennes, rang | **T** | « bulletin : moyenne pondérée… », « enseignant ne note… » | aucun défaut ; `/results` sans interface (F-07) | P1 |
| 10 | Bulletins (écran, PDF, accusé parent) | **R** | « PDF… », « accusé… » | D-04 F-04 S-11 | P1 |
| 11 | Emploi du temps (saisie, vue) | **R** | « conflit enseignant refusé » (création seulement) | D-07 ; pas de salles | P1 |
| 12 | Frais, factures, paiements, reçus | **R** | « paiements… », « PDF… » | D-02 **D-03** D-13 D-14 F-07 ; génération/annulation non testées | **P0** |
| 13 | Impayés et relances | **P** | aucun | F-02 | P0 |
| 14 | Messagerie SMS/WhatsApp | **P** | « messagerie… » (file seulement) | F-01 F-02 | **P0** |
| 15 | Annonces | **P** | aucun | — | P1 |
| 16 | Import CSV Massar | **T** | « import CSV… » | pas de lecture Excel ; doublons (D-08) | P0 |
| 17 | Comptabilité (plan, écritures, balance, résultat) | **R** | « comptabilité… », « paiement ⇒ écriture… » | D-02 D-14 ; validation expert | P1 |
| 18 | Documents PDF + vérification publique | **R** | « PDF… » | S-11 F-04 (pas d'arabe) | P1 |
| 19 | Signature manuscrite de la direction | **T** | « signature… » | cachet simple, non qualifié (documenté) | — |
| 20 | Discipline | **T** | « discipline… » | suppression d'incident sans interface (à confirmer) | P2 |
| 21 | E-learning (cours, quiz, devoirs) | **P** | « e-learning… » (quiz seulement) ; devoirs non testés | F-05 | P2 |
| 22 | Visioconférence (liens) | **T** | « visioconférence… » | pas d'API (volontaire) | — |
| 23 | Transport, abonnements, alertes | **P** | « transport… » (alertes non testées) | S-10 ; pas de boîtier GPS | P2 |
| 24 | Bibliothèque et prêts | **P** | aucun | pas de retards ni amendes | P2 |
| 25 | Interface FR/AR | **P** | aucun | F-06 | P1 |
| 26 | PWA mobile | **P** | aucun | pas de test hors ligne | P2 |
| 27 | Tableau de bord | **P** | « admin voit 200 élèves » (compteurs) | pas d'export | P1 |

## 2. Matrice : absent

| # | Fonctionnalité | Statut | Priorité | Dépendances |
|---|---|---|---|---|
| 28 | Migrations de schéma versionnées | **A** | **P0** | aucune (premier chantier) |
| 29 | Historique d'inscription par année (`enrollments`) | **A** | **P0** | 28 |
| 30 | Assistant d'installation + licence permanente + EULA | **A** | **P0** | 28 |
| 31 | Admissions (candidature, liste d'attente, décision) | **A** | **P0** | 28, 29 |
| 32 | Réinscriptions et passage de classe | **A** | **P0** | 28, 29 |
| 33 | Communication opérationnelle (e-mail, SMS/WhatsApp réels, absences automatiques, journal) | **A** | **P0** | 14 |
| 34 | Réinitialisation de mot de passe, A2F | **A** | **P0** | 1, 33 |
| 35 | Emploi du temps automatique | **A** | P1 | 11, 29 |
| 36 | RH et paie marocaine (CNSS, AMO, IR) | **A** | P1 | 28 ; validation expert |
| 37 | Cantine | **A** | P1 | 12 |
| 38 | Finances avancées (avoirs, remboursements, remises fratrie, caisse) | **A** | P1 | 12, 17 |
| 39 | Portail parents complet | **A** | P1 | 1, 33 |
| 40 | Documents bilingues FR/AR | **A** | P1 | 18, 25 |
| 41 | Rendez-vous parents-enseignants | **A** | P1 | 33, 39 |
| 42 | Santé / infirmerie | **A** | P2 | 28 |
| 43 | Internat | **A** | P2 | 12 |
| 44 | Stocks et achats | **A** | P2 | 17 |
| 45 | Bibliothèque avancée | **A** | P2 | 24 |
| 46 | Anciens élèves | **A** | P2 | 29 |
| 47 | Bourses et aides | **A** | P2 | 38 |
| 48 | Applications mobiles natives | **A** | P2 | 39 |
| 49 | Exports Excel/CSV, rapports | **A** | P1 | — |

## 3. Priorité P0 — critère de sortie

Un module P0 est terminé quand : (a) les constats listés sont corrigés et chacun a un test de non-régression, (b) l'interface expose la fonction, (c) `npm test` est vert, (d) la migration depuis une base de la version précédente est testée sans perte, (e) la documentation d'exploitation est à jour.

## 4. Ordre de traitement des défauts critiques

1. S-01, S-02, S-03 (exposition et installation).
2. D-01, D-02, D-03 (perte ou blocage de données).
3. D-10 puis D-05 (migrations puis historique d'inscription), préalables des réinscriptions.
4. F-01 (communication réelle).
5. D-04, D-06, D-07, D-08, D-09, D-11, D-12.
