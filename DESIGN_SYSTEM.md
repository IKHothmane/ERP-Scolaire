# Système de design · ERP Scolaire

Le layout et le tableau de bord partagent `public/workspace.css`, les composants DOM de `public/workspace.js` et les contrôles métier de `public/style.css`. L’application garde son routeur par fragment, Express et SQLite.

## Fondations

| Usage | Valeur |
| --- | --- |
| Accent, focus, graphiques | `#183E65` |
| Texte principal | `#17212E` |
| Texte secondaire | `#667085` |
| Fond de travail | `#F8F9FB` |
| Surfaces et navigation | `#FFFFFF` |
| Bordures | `#E0E4E9` |
| Sélection | `#EAF0F6` |
| Rayon | 6 px |
| Typographie | Inter en français, IBM Plex Sans Arabic en arabe |
| Icônes | Lucide monochrome, trait courant, boîte de 18 px |

Le bleu exprime un lien, une sélection ou une série de données. Les couleurs métier accompagnent un libellé explicite de statut. La présentation compacte utilise des espacements de 6 à 16 px entre éléments et des marges de 10 à 24 px selon la largeur disponible. Les titres de page sont à 26 px, les titres de panneau à 14 px et les libellés opérationnels à 11–13 px.

## Assembler une page

- Le cadre `.erp-shell` fournit la navigation, la barre d’outils et la zone principale. Ajouter un module à `NAV` avec ses rôles, puis le placer dans un groupe de `public/workspace.js` et sécuriser son API côté serveur.
- Utiliser `.ui-button` pour les commandes secondaires, `.icon-button` avec un nom accessible pour les commandes à icône, et `.ui-link` pour les destinations. Utiliser un lien vers une route métier disponible pour approfondir un indicateur.
- Composer les panneaux avec un en-tête, un corps et, si nécessaire, un lien métier. Utiliser `.data-rows` pour les couples libellé–valeur et `.empty-state` lorsque la source est vide. Conserver la valeur zéro lorsqu’elle est établie.
- Donner un nom accessible aux graphiques et fournir leurs valeurs dans une liste consultable. Afficher l’unité, le périmètre de dates et la source de calcul.
- Utiliser les propriétés CSS logiques, des libellés traduits et la direction du document. Garder les identifiants et formats techniques lisibles dans les deux sens.
- La grille du tableau de bord passe de trois à deux colonnes jusqu’à 900 px et à une colonne jusqu’à 600 px. La navigation devient un tiroir sur mobile. Les boîtes de dialogue natives gèrent le focus et Échap.

## Données et permissions

- Les filtres de classe et de cycle s’appuient sur les inscriptions de l’année sélectionnée. L’effectif du personnel actif et les prêts en cours sont des données d’établissement. Le sélecteur global ouvre la vue du tableau de bord pour l’année choisie.
- Les encaissements mensuels agrègent les paiements valides par date de paiement. Le recouvrement rapporte les paiements des factures émises sur la période à leur montant net. Les prévisions suivent les soldes ouverts d’après leurs échéances connues.
- La réussite utilise les moyennes de bulletins et le seuil de 10/20. La présence utilise les effectifs constatés à l’enregistrement de l’appel. Le taux couvre les appels enregistrés avec cet effectif, dont le nombre est affiché. Les anciens relevés restent disponibles dans les totaux d’absences et de retards.
- Le calendrier affiche les bornes scolaires, les réunions auxquelles le rôle a accès et les prochains soldes à encaisser pour les comptes autorisés. Les tâches administratives sont issues du suivi des factures et des prêts.
- Les filtres, favoris, préférences de navigation et widgets masqués sont enregistrés dans le navigateur par compte. Le classeur Excel reprend les indicateurs exportables de la vue filtrée et l’impression PDF suit les panneaux visibles.
- La recherche indexe les modules autorisés et interroge les dossiers élèves via l’API existante lorsque le rôle y a accès. Les notifications affichent les annonces de l’audience du compte.

## Ressources et licences

Les fichiers d’avis distribués dans `public/vendor` accompagnent chaque dépendance intégrée. Les polices, icônes et scripts sont servis depuis l’ERP. Les licences MIT et ISC autorisent l’usage commercial sous conservation des mentions. La licence SIL OFL 1.1 autorise la distribution des polices avec le logiciel sous ses conditions, dont la conservation de l’avis et les restrictions relatives aux noms réservés en cas de modification.

Le verrou npm vérifié liste 77 dépendances serveur sous MIT (72), ISC (4) et BSD-3-Clause (1). Conserver les avis des paquets distribués avec l’installateur. Le script existant d’émission de licences prévoit une licence permanente et utilise `max_students: 0` lorsque le plafond est omis.

| Ressource | Version | Licence |
| --- | --- | --- |
| Inter, distribution Fontsource | 5.3.1 | SIL OFL 1.1 |
| IBM Plex Sans Arabic, distribution Fontsource | 5.3.1 | SIL OFL 1.1 |
| Géométrie Lucide | 0.468.0 | ISC et mentions MIT de Feather |
| Chart.js | 4.6.2 | MIT |
| fflate | 0.8.3 | MIT |

## Validation

`npm test` exécute les tests serveur, dont la vue filtrée, les permissions et les appels. Lancer `node test/dashboard.browser.mjs` avec Playwright et Chromium disponibles. Pour une installation locale existante, renseigner `PLAYWRIGHT_MODULE` et `CHROMIUM_PATH`. Fournir `AXE_SCRIPT` pour vérifier le contraste avec axe-core. Les captures utilisent une base de démonstration temporaire et sont écrites dans `artifacts/dashboard`.

## Références de conception

- Navigation par groupes, favoris et recherche. [Linear](https://linear.app/) · [SaaSFrame](https://www.saasframe.io/patterns)
- Structure des panneaux, filtres et listes. [Untitled UI](https://www.untitledui.com/react/components/dashboards) · [Mobbin](https://mobbin.com/) · [Refero](https://refero.design/)
- Lecture des flux financiers et terminologie des métiers scolaires. [Stripe](https://stripe.com/) · [Veracross](https://www.veracross.com/)
