# Sources et licences

**Aucun code de projet tiers n'est copié dans `src/` ni `public/`.** Le code applicatif est écrit pour ce projet.

## Politique
Cet ERP est destiné à être vendu avec une licence permanente. Les licences GPL/AGPL obligent à publier le code dérivé : on n'en copie donc pas de code.

| Projet | Licence | Utilisation |
|---|---|---|
| lav_sms (4jean) | MIT | Dépôt de référence cloné dans `references/` (réutilisable avec mention de la licence) |
| skuul (yungifez) | MIT | Idem |
| tabler/tabler | MIT | Référence design (kit UI dashboard, RTL) dans `references/design/` |
| picocss/pico | MIT | Référence CSS minimaliste, `references/design/` |
| lucide-icons/lucide | ISC (+MIT) | Référence d'icônes SVG, `references/design/` |
| tailwindlabs/heroicons | MIT | Référence d'icônes SVG, `references/design/` |
| chartjs/Chart.js | MIT | Référence graphiques, `references/design/` |
| nextlevelbuilder/ui-ux-pro-max-skill | MIT | Skill/guide UI-UX, `references/design/` |
| VoltAgent/awesome-design-md | MIT | Exemples de DESIGN.md, `references/design/` |
| anthropics/skills | Apache-2.0 par skill (voir LICENSE.txt de chaque dossier) | Skill frontend-design, `references/design/` |
| frappe/education, ERPNext | GPL-3 | Liste de fonctionnalités uniquement (aucun code) |
| hrshadhin/school-management-system | AGPL-3 | Liste de fonctionnalités uniquement |
| RosarioSIS | GPL-2 | Liste de fonctionnalités uniquement |
| OpenEduCat, OCA | LGPL-3 / AGPL-3 | Liste de fonctionnalités uniquement |

Si du code MIT de `references/` est repris un jour, conserver sa notice de copyright ici.

## Dépendances d'exécution
| Paquet | Licence |
|---|---|
| express | MIT |
| pdfkit | MIT |

Aucun service externe n'est appelé par défaut. Jitsi (`meet.jit.si`) n'est utilisé que comme lien généré ; Twilio et Meta WhatsApp ne sont contactés que si `MSG_PROVIDER` est configuré.
