# IllusionPresident

*[English version](README.md)*

Le jeu de cartes **Président** (aussi appelé Trou du cul) pour **Kindle jailbreakée**, en « passe et joue » : une seule liseuse passe de main en main, avec des bots pour compléter la table ou jouer à leur place.

Construit sur la base d'[IllusionChess](https://github.com/penguins184/IllusionChess) : une app web exécutée par Mesquite, le moteur web de la Kindle, installée et lancée par un scriptlet.

**[Télécharger la dernière version](https://github.com/qron/IllusionPresident/releases/latest)** (voir [Installation sur la Kindle](#installation-sur-la-kindle)).

| Configuration | Plateau | Fin d'un pli | Thème sombre |
|---|---|---|---|
| <img src="docs/captures/fr/configuration.png" alt="Configuration" width="200"> | <img src="docs/captures/fr/board.png" alt="Plateau" width="200"> | <img src="docs/captures/fr/end-of-trick.png" alt="Série cumulée" width="200"> | <img src="docs/captures/fr/board-dark.png" alt="Thème sombre" width="200"> |

## Pourquoi ce jeu ?

Adolescent, je jouais au Président avec une bande d'amis. Je me souviens surtout d'un été où nous passions nos journées dans un parc, à enchaîner les parties du matin au soir. J'ai depuis perdu ces amis de vue, mais j'en garde de très bons souvenirs… même si beaucoup d'entre nous trichaient allègrement pour gagner : une carte subtilisée pour la partie suivante par-ci, une main discrètement vidée dans une poche par-là.

J'ai créé cette app en souvenir de ces parties, et pour qu'il soit enfin impossible de tricher.

## Fonctionnalités

- **2 à 10 joueurs**, humains et bots mélangés (les bots sont placés au hasard dans l'ordre du tour), ou **partie entre bots** à regarder.
- **1 ou 2 paquets** (combinaisons jusqu'à ×8).
- **Variantes** activables, chacune avec sa fiche explicative (bouton « i ») :
  - « … ou rien » (qui ne termine jamais le pli), avec ses sous-règles **Série cumulée** et **Le 2 ferme le pli** (sans « … ou rien », le 2 ferme toujours le pli) ;
  - la série complète ferme le pli (4 cartes avec 1 paquet, 8 avec 2) ;
  - finir sur un 2 = Trou du cul d'office ;
  - la dame de cœur commence.
- **Passe et joue** : un écran de transition masque le jeu entre deux joueurs humains et résume les coups joués pendant le passage de la liseuse.
- **Échanges de cartes** entre manches : le Président (et le Vice-président) choisit les cartes à rendre ; le Trou du cul (et le Vice-trou) voit en privé ce qu'il a donné et reçu.
- **Score** par manche (nombre de joueurs − place, pénalité pour les cartes manquantes à la distribution), **tableau des scores** en fin de partie.
- Interface en **anglais** (par défaut) et en **français**, avec un **thème clair ou sombre**, au choix dans le dialogue Paramètres ; ajouter une langue se fait dans `i18n.js`.
- Réglages et pseudos **mémorisés** entre deux lancements.
- Interface pensée pour l'**e-ink** : pas d'animation, pagination de la main au lieu du défilement, cartes pixel art agrandies sans lissage.

Les règles détaillées et toutes les décisions de conception sont dans [`docs/Brief.md`](docs/Brief.md).

## Installation sur la Kindle

Prérequis : une Kindle jailbreakée (voir [kindlemodding.org](https://kindlemodding.org)) capable de lancer des scriptlets.

1. Télécharger `IllusionPresident-<version>.zip` depuis la [dernière version publiée](https://github.com/qron/IllusionPresident/releases/latest) et le décompresser (ou générer l'app soi-même : `python3 tools/build.py`, résultat dans `build/documents/`).
2. Brancher la Kindle en USB et copier dans son dossier `documents` :
   - `IllusionPresident.sh`
   - le dossier `IllusionPresident/`
3. Éjecter la Kindle et ouvrir **Illusion President** dans la bibliothèque.

Sur macOS, `tools/deploy.sh` fait le build et la copie d'un coup (Kindle montée en `/Volumes/Kindle`).

**Mise à jour** : le bouton Accueil de la Kindle met l'app en pause sans la fermer ; après avoir copié une nouvelle version, **redémarrer la Kindle** pour la charger. Le numéro de build est affiché à côté du titre sur l'écran de configuration.

**Testé sur** : Kindle Paperwhite 3 (2015), firmware 5.12.4, jailbreak WinterBreak2.

**Autres modèles** : la mise en page s'adapte aux écrans plus grands (plus d'emplacements dans la main et de cadres de joueurs par ligne, hauteur répartie ; les cartes et les icônes gardent leur taille pour que le pixel art reste net). Elle n'a été **testée que virtuellement**, dans un navigateur d'ordinateur à la taille de l'écran, pour la Paperwhite 5 (1236 × 1648), la Paperwhite 2024, les Oasis 2/3 et la Colorsoft (1264 × 1680) et la Scribe (1860 × 2480). Les modèles à la résolution de la Paperwhite 3 (1072 × 1448 : Paperwhite 4, Voyage, Oasis 1, Kindle 2022/2024) ont la même mise en page que la Paperwhite 3. Les modèles plus anciens à petit écran (Paperwhite 1/2, Kindle d'entrée de gamme jusqu'en 2019) ne sont pas pris en charge. Les retours sur d'autres modèles sont bienvenus : ouvrir une issue en précisant le modèle et le firmware.

## Skill Claude Code : développer des homebrews Kindle

Le dépôt contient une skill [Claude Code](https://claude.com/claude-code), [`.claude/skills/kindle-homebrew-dev`](.claude/skills/kindle-homebrew-dev/SKILL.md), qui rassemble ce qu'on a appris sur le **développement d'homebrews Mesquite** en construisant cette app : structure d'une app et scriptlet de lancement, `config.xml`, taille de l'écran, ce que supporte le moteur web de la Kindle (mesuré), comportements du système à connaître, contraintes de l'e-ink, images et polices, méthode de test et pièges. Elle fournit aussi des modèles de scriptlet et de `config.xml`, et une page de test pour mesurer l'écran. Le jailbreak lui-même n'en fait pas partie (voir [kindlemodding.org](https://kindlemodding.org)).

- **Dans ce dépôt**, Claude Code charge la skill automatiquement.
- **Pour vos propres projets**, copiez le dossier `kindle-homebrew-dev` dans `~/.claude/skills/` (ou dans le dossier `.claude/skills/` de votre projet).

La skill est rédigée en anglais. Les mesures viennent d'une Paperwhite 3 et sont signalées comme telles : à revérifier sur un autre modèle.

## Développement

```
app/IllusionPresident/
├── index.html, style.css
├── engine.js     règles du jeu (sans affichage, testé sous Node)
├── bots.js       stratégie des bots
├── board.js      plateau : affichage et enchaînement des tours
├── script.js     écran de configuration, navigation
├── i18n.js       dictionnaires de tous les textes affichés (en, fr)
├── layout.js     adapte la mise en page aux écrans plus grands que celui de la Paperwhite 3
├── icons.js      icônes pixel art, dans la couleur du thème
├── img/          cards_x2/ (main) et cards_x4/ (pile), avec ombre portée ;
│                 icons_x2/ (32 px) et icons_x3/ (48 px) ; *_dark : versions thème sombre
├── js/           jQuery 3.7.1 et polyfill (repris d'IllusionChess)
└── assets/       police et sa licence
sprites/          planche de cartes de KereneL (kerenel/) ; cards/ et icons/ sont générés par les outils (non versionnés)
tools/
├── build.py          assemble l'app (config.xml, scriptlet, numéro de build)
├── deploy.sh         build + copie sur la Kindle (macOS)
├── cut_sprites.py    découpe la planche : les 52 cartes, le dos bleu et l'ombre (Pillow)
├── scale_sprites.py  ombre portée + agrandissement ×2 / ×4 des cartes sans lissage, clair et sombre (Pillow)
├── dark_cards.py     version thème sombre des cartes (Pillow, numpy)
├── make_icons.py     dessine les icônes de l'interface (pixel art 16 × 16) et les agrandit ×2 / ×3 (Pillow)
├── make_icon.py      couverture affichée dans la bibliothèque Kindle (Pillow)
├── test_engine.js    tests du moteur et simulation de milliers de parties entre bots
└── templates/        modèles du scriptlet et du config.xml
docs/             brief de conception et captures
.claude/skills/   skill Claude Code pour développer des homebrews Kindle
```

```bash
node tools/test_engine.js                 # tests du moteur de règles
python3 tools/cut_sprites.py              # découper la planche de cartes
python3 tools/scale_sprites.py            # régénérer les cartes de l'app (×2, ×4, clair et sombre)
python3 tools/make_icons.py               # régénérer les icônes (×2, ×3, clair et sombre)
python3 tools/build.py                    # assembler l'app dans build/
```

Contraintes du moteur web de la Kindle, mesurées sur la Paperwhite 3 : **JavaScript ES5 uniquement**, flexbox seulement en `display: -webkit-box`, pas de `border-radius`, `calc()`, `vw`, `Function.bind`, `Promise`, ni d'événements tactiles (utiliser `click`). Écran utile de **1072 × 1390 px** sans la barre d'outils. Plus de détails dans [`docs/Brief.md`](docs/Brief.md).

## Contribuer

Les issues et les pull requests sont les bienvenues : signalements de bugs, variantes de règles, traductions, améliorations. Les retours depuis **d'autres modèles de Kindle** sont particulièrement précieux, puisque seule la Paperwhite 3 a pu être testée sur un vrai appareil : indiquez le modèle et le firmware utilisés, ce qui fonctionne ou non, et joignez si possible une photo de l'écran.

## En chiffres

IllusionPresident a été construit en une seule conversation avec [Claude Code](https://claude.com/claude-code) (Claude Opus 5.5), du premier brief jusqu'aux icônes. Chiffres tirés du journal de la conversation, du 28 novembre 2026 (16 h) au 30 novembre (minuit) :

| | |
|---|---|
| Durée | 2 jours, environ **9 h 20** de session active (pauses de plus de 15 min exclues) |
| Messages de l'auteur | **86** (environ 38 000 caractères tapés) |
| Réponses de Claude (appels API) | **420** |
| Temps de travail de Claude | environ **1 h 55** (somme des tours) |
| Temps de réflexion de Claude | environ **27 min** (124 000 tokens de réflexion) |
| Tokens générés | **536 000** (réflexion comprise) |
| Tokens lus | **208 millions**, dont 206,6 millions depuis le cache (toute la conversation est relue à chaque étape) |
| Appels d'outils | **419** : 271 commandes shell, 73 lectures de fichiers, 65 écritures ou modifications, 7 pages web, 3 sous-agents |
| Images examinées | **60** (captures de l'app, aperçus des sprites, photos) |
| Compactages du contexte | 1 |
| Builds déployés sur la Kindle | **10**, plus une douzaine d'apps de test (écran, clavier, images, rafraîchissement…) |
| Tests automatiques | 29 tests de règles et une simulation de 3 000 parties de bots, ~490 captures dans Chrome |
| Code | environ 2 700 lignes pour l'app (JS, CSS, HTML) et 1 300 lignes d'outils (Python, Node, shell) |
| Images de l'app | 308 PNG (52 cartes + dos en 4 tailles/thèmes, 24 icônes en 4 versions) |

## Remerciements

IllusionPresident n'existerait pas sans **[IllusionChess](https://github.com/penguins184/IllusionChess)**, le jeu d'échecs pour Kindle de **Penguins184**, lui-même issu de KChess de **HackerDude**. C'est en jouant à IllusionChess sur une Kindle jailbreakée qu'est née l'idée de ce projet, et c'est de lui que nous sommes partis :

- le principe d'une **app web exécutée par Mesquite** et installée par un **scriptlet**, basé sur ILLUSION, le scriptlet de Penguins184 pour créer facilement des applications Mesquite ;
- le **scriptlet** qui copie l'app dans `/var/local/mesquite`, la déclare dans `appreg.db` et la lance, ainsi que le **`config.xml`** : les nôtres en sont directement adaptés ;
- **jQuery** et le **polyfill**, déjà préparés pour le vieux moteur web de la Kindle.

Le nom **IllusionPresident** est d'ailleurs un clin d'œil à IllusionChess.

Un grand merci à Penguins184 et à HackerDude d'avoir ouvert la voie et partagé leur travail.

Merci aussi à **drawsgood** pour **[8Bit Deck Card Assets](https://drawsgood.itch.io/8bit-deck-card-assets)** : ces cartes (payantes) ont été les premières utilisées dans le projet, pour tester l'affichage sur l'écran e-ink et construire les premières versions, avant le passage aux cartes gratuites de KereneL. Elles ne sont pas incluses dans ce dépôt.

## Crédits

- [IllusionChess](https://github.com/penguins184/IllusionChess) — Penguins184 (avec KChess de HackerDude) : base du scriptlet et du `config.xml` (voir les remerciements ci-dessus).
- [jQuery](https://jquery.com) 3.7.1 (licence MIT) et polyfill issu de polyfill.io (licence MIT), repris d'IllusionChess.
- Police [**NF Pixels**](https://github.com/sgigou/NF-Pixels) — Steve Gigou, licence SIL Open Font License 1.1 (`app/IllusionPresident/assets/NFPixels-OFL`).
- [**FREE Pixel Art Playing Cards**](https://kerenel.itch.io/pixelart-cards) de KereneL — sprites des cartes, licence CC0 (domaine public). Merci !

## Licence

Le code d'IllusionPresident est publié sous [licence MIT](LICENSE). Les éléments tiers listés ci-dessus gardent leur propre licence : NF Pixels (SIL OFL 1.1), cartes de KereneL (CC0), jQuery et le polyfill (MIT).
