# Audragogie — site

Site statique (HTML, CSS, JavaScript sans dépendance) issu de la maquette validée au jalon 4.
Deux espaces reliés : **Recherche** (auteurs, concepts, thèmes, bibliographie) et
**Boîte à outils** (63 outils par phase, gabarits téléchargeables), plus le parcours projet
et la page « À compléter ».

## Ouvrir le site

Double-cliquer sur `index.html` : aucun serveur n'est nécessaire.

## Mettre à jour après un lot de vérification

Depuis le dossier qui contient `Base_auteurs.xlsx` :

```
python3 audragogie/scripts/convertir_excel.py \
  --base Base_auteurs.xlsx \
  --outils audragogie/sources/Outils.xlsx \
  --verification verification/Modifications_lot01.xlsx \
  --sortie audragogie/data

python3 audragogie/scripts/construire_site.py \
  --donnees audragogie/data --site audragogie/site
```

Le premier script lit les Excel (sans les modifier) et produit `data/`. Le second copie ces
données dans `site/data/` et régénère les 63 gabarits de `site/gabarits/` (Word et texte).
Fiches, compteurs, badges, page « À compléter » et gabarits suivent la base sans autre retouche.

Pré-requis : Python 3, `openpyxl` et `python-docx` (`pip install openpyxl python-docx`).

## Contenu

| Élément | Rôle |
| --- | --- |
| `index.html` | Squelette commun : en-tête, menu (replié sur mobile), recherche globale, pied de page |
| `assets/audragogie.css` | Habillage, contrastes AA, impression |
| `assets/audragogie.js` | Pages, filtres, parcours projet. Aucune donnée écrite dans ce fichier |
| `data/` | Copie des données générées (ne jamais modifier à la main) |
| `gabarits/` | `OUT-….docx` et `OUT-….md`, un par outil (générés) |
| `.nojekyll` | Indique à GitHub Pages de servir les fichiers tels quels |

Adresses : `#/`, `#/recherche/auteurs`, `#/recherche/auteur/AUT-025`, `#/recherche/concepts`,
`#/recherche/themes`, `#/recherche/bibliographie`, `#/outils`, `#/outils/phase/P4`,
`#/outils/outil/OUT-P1-01`, `#/parcours`, `#/a-completer`, `#/a-propos`, `#/chercher?q=…`.

## Règles de fiabilité affichées

- Niveaux A, B, C, statuts de citation et alertes recopiés de la base, en badges qui
  combinent texte et forme (jamais la couleur seule).
- Les mentions « PROPOSITION — à valider », « À VÉRIFIER », « NON TROUVÉ », « [année à vérifier] »
  et « p. [vide] » restent dans le texte et sont surlignées. Les gabarits Word et texte les gardent.

## Changements par rapport à la maquette

- Bandeau et mode zoning retirés ; habillage haute fidélité.
- Menu replié derrière un bouton « Menu » sous 768 px (point relevé au jalon 4).
- Sommaire en haut de chaque fiche outil (fiche longue, point relevé au jalon 4).
- Boutons « Télécharger le gabarit » (Word) et « Version texte » actifs.
- L'aide sous le filtre « Cours du M2 » disparaît seule quand la colonne est remplie.

## Charte graphique (17/12/2026)

Le site reprend la charte du portfolio (audreybrun-bit.github.io) pour garder une unité :
mêmes couleurs (bleu nuit `#1F3A5F`, sarcelle `#256D74`, ocre `#C8792B` et ses teintes claires),
même police (Plus Jakarta Sans, hébergée dans `assets/fonts/`, licence OFL), même en-tête,
boutons en pilule, focus à double anneau, pied de page bleu nuit, barre de lecture et bouton
« retour en haut ». Du thème neutre Storyline (fiche mémo) viennent le petit trait sous les
titres, les étapes numérotées dans des pastilles, l'état « terminé » en sarcelle avec ✓ dans le
parcours projet, et la règle « jamais la couleur seule ».

Pages ajoutées : déclaration d'accessibilité (`#/accessibilite`), mentions légales
(`#/mentions-legales`), plan du site (`#/plan-du-site`).

## Schémas visuels des fiches outils (17/12/2026)

Les fiches qui s'y prêtent ont un schéma vectoriel, placé juste après « À quoi sert cet outil ».
Il est écrit dans la colonne « Schéma » d'`Outils.xlsx` (une ligne par bloc) et dessiné par
`scripts/schemas_svg.py` lors de `construire_site.py` :

- `schemas/OUT-….svg` (écran large) et `schemas/OUT-…-etroit.svg` (téléphone), téléchargeables ;
- une image du schéma dans le gabarit Word, suivie de la version modifiable en cases
  (image produite si `cairosvg` est installé : `pip install cairosvg`).

Lignes possibles dans la cellule : `Titre :`, `Type :` (flux, cycle, frise, pyramide, entonnoir,
triangle, radial, arc, echelle), `Centre :`, `Axe :`, `Min :`, `Max :`, `Retour :`, `Légende :`.
Dans les cases, les codes de source sont retirés et « PROPOSITION » devient ◇, « À VÉRIFIER » devient ⚠ ;
le détail complet, sources comprises, est affiché sous chaque schéma.

## Contrôles

`tests/tester_site.js` (dans `audragogie/tests/`, `npm install` puis `npm test`) :
axe-core 4.14 (WCAG 2.0, 2.1, 2.2 A et AA + bonnes pratiques) sur 17 vues, absence de
défilement horizontal à 320 px, menu mobile, existence des gabarits, sommaire, erreurs JavaScript.
Résultat du 17/12/2026 : 0 problème sur 20 vues. L'audit RGAA complet avec lecteur d'écran reste prévu au jalon 6.

## Publication sur GitHub Pages

Copier le contenu de ce dossier à la racine du dépôt `audragogie`, puis dans GitHub :
Settings → Pages → Source « Deploy from a branch », branche `main`, dossier `/ (root)`.
