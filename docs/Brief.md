# IllusionPresident — Brief

Jeu de cartes **Président** pour Kindle jailbreakée (Paperwhite 3, écran 1072 × 1448 px à 300 ppp, e-ink, portrait).

**Principe : jeu « passe et joue », avec des bots possibles.** Une seule liseuse passe de main en main entre les joueurs humains, et chacun ne doit voir que ses propres cartes : des écrans de transition masquent le jeu entre deux tours. Les bots jouent automatiquement. Une partie peut se jouer uniquement entre humains, en mélangeant humains et bots, ou **uniquement avec des bots** (mode spectateur).

## Base technique

- Même structure que [IllusionChess](https://github.com/penguins184/IllusionChess) : une app web (HTML / CSS / JS) exécutée par **Mesquite**, le moteur web de la Kindle.
  - `IllusionPresident.sh` : scriptlet qui copie l'app dans `/var/local/mesquite/`, la déclare dans `appreg.db`, puis la lance.
  - `IllusionPresident/` : l'app (`config.xml`, `index.html`, `style.css`, `script.js`, `js/`, `img/`, `assets/`).
- Contraintes :
  - JavaScript **ES5** uniquement (`var`, `function`, pas de `=>`, `class`, template literals…).
  - Les `<button>` natifs sont difficiles à styler : utiliser des éléments cliquables stylés.
  - E-ink : pas d'animations, fort contraste, grandes zones tactiles.
  - Pas de console sur la Kindle : prévoir un affichage des erreurs à l'écran.
- Résultats des tests sur la Kindle (firmware 5.12.4) :
  - **1 px CSS = 1 px écran**, page de 1072 px de large (le `devicePixelRatio` de 1,79 annoncé n'est pas appliqué).
  - **Pas de barre d'outils** : `configureSearchBar = none` dans `config.xml`. Seule la barre d'état de la Kindle reste visible en haut. **Zone utile : 1072 × 1390 px.**
  - `html, body { overflow: hidden; }` : pas de barre de défilement.
  - Les dimensions annoncées au chargement peuvent être fausses (1448 de haut avec la barre d'outils) : mettre en page en CSS (hauteurs à 100 %), sans se fier aux valeurs JS du chargement.
  - **Bouton Quitter** obligatoire (il n'y a plus de barre d'outils) : `kindle.appmgr.back()` fonctionne (tout comme `kindle.appmgr.start("app://com.lab126.booklet.home")` et `window.close()`).
  - Parcourir l'objet `kindle` avec `for…in` lève une erreur (« Static value property defined with NULL getProperty callback ») : ne pas l'énumérer.
  - **Clavier** : le clavier de la Kindle s'ouvre sur un `<input type="text">` (au toucher ou via `focus()`), accepte accents et symboles, et `maxlength="10"` est respecté. Il se ferme en touchant l'écran en dehors. Les suggestions du clavier affichent tout le texte tapé, mais le champ reste limité à 10 caractères. Par sécurité, tronquer aussi en JS.
  - **Compatibilité du moteur web** (test « compatibilité ») :
    - Flexbox : seulement l'**ancienne syntaxe** `display: -webkit-box` (pas `flex` ni `-webkit-flex`).
    - Non supportés : `border-radius`, `calc()`, unités `vw`, `image-rendering: pixelated`, `Function.prototype.bind`, événements tactiles (`touchstart`), `requestAnimationFrame`, `Promise`.
    - Supportés : `transform`, `box-shadow`, `position: fixed`, `rem`, `JSON`, `forEach` / `map` / `filter`, `Object.keys`, `classList`, `querySelectorAll`, `localStorage`.
    - **Toucher** : utiliser l'événement `click` uniquement, il est réactif. Ajouter `-webkit-user-select: none` pour éviter les sélections de texte en touchant vite.
    - **Timers** (`setTimeout`) précis : 4 à 80 ms de retard au maximum.
  - Le test a eu du mal à se lancer (une fois rien, une fois « Application Error ») : à surveiller.
  - **`localStorage` persiste**, y compris après un redémarrage de la Kindle : on peut y mémoriser les réglages de la configuration.
  - **Le bouton Home de la Kindle met l'app en pause** sans la fermer : en revenant (même via le scriptlet), la page reprend dans son état, sans rechargement. Une partie en cours survit donc à un passage par l'accueil, mais pas à un redémarrage.
  - **Pas de défilement horizontal au doigt** : il marche mais il est laborieux et inversé. Utiliser la pagination.
  - **Identifiants d'app sans tiret** : un tiret dans l'identifiant a bloqué le lancement (gestionnaire d'applications figé, redémarrage nécessaire).

## Langues

- **Code en anglais** : noms de variables, fonctions, identifiants de règles, commentaires, messages d'erreur, tests et outils.
- **Tous les textes affichés** viennent de dictionnaires (`app/IllusionPresident/i18n.js`) : boutons, titres, notes, noms et fiches des règles, messages de jeu, rôles, valeurs des cartes (J/Q/K/A dans toutes les langues pour l'instant, comme sur les sprites ; une langue peut définir les siennes).
- **Anglais par défaut**, français disponible. La langue se choisit dans le dialogue **Settings / Paramètres** (bouton en haut à droite de l'écran de configuration), et elle est mémorisée. Le menu déroulant natif (`<select>`) a été essayé : il ne fonctionne pas sur la Kindle.
- Ajouter une langue : copier le bloc `en` du dictionnaire, le traduire et lui donner un `languageName` ; elle apparaît automatiquement dans le menu.
- Les réglages enregistrés par les premières versions (identifiants de règles en français, vitesses « rapide » / « lent ») sont convertis automatiquement.

## Thème

- **Clair** (par défaut) ou **sombre**, au choix dans le dialogue **Settings / Paramètres** (avec la langue), mémorisé.
- Thème sombre : toutes les couleurs de l'app (noir et blanc purs) sont échangées par un bloc CSS dédié (classe `theme-dark` sur `<body>` ; pas de variables CSS sur la Kindle).
- Cartes sombres générées par `tools/dark_cards.py` (appelé par `tools/scale_sprites.py`) : luminosité de chaque couleur inversée en gardant sa teinte, couleurs vives (cœurs, carreaux) gardées claires pour l'e-ink, **yeux des figures conservés** (sinon les personnages regardent ailleurs). Dossiers `img/cards_x2_dark/` et `img/cards_x4_dark/`.

## Rémanence de l'écran (ghosting)

- L'e-ink ne redessine que ce qui change : des traces s'accumulent au fil du jeu, surtout en thème sombre.
- **Flash de 100 ms de la couleur opposée au thème** (blanc en sombre, noir en clair), en plein écran : il force un rafraîchissement complet. Validé au test « Screen refresh ».
- Déclenché aux **pauses naturelles** : pli remporté, fin de manche, début de manche, retour au plateau après un écran de transition.
- Option dans **Settings / Paramètres** : « Screen refresh » / « Rafraîchissement » : **À chaque pli** (par défaut) | **Désactivé**.
- `kindle.dev.setSensitivity(true, n)` rafraîchit aussi l'écran, mais beaucoup trop souvent (même à 50) : écarté.

## Autres modèles de Kindle

- La mise en page est dessinée pour la Paperwhite 3 (zone utile 1072 × 1390). `layout.js` l'adapte aux écrans plus grands en injectant une feuille de style calculée d'après la taille de la fenêtre :
  - ce qui occupe la largeur s'étire (barre du haut, sections, règles, colonnes de la configuration) ;
  - les tailles en pixels ne changent pas (cartes, icônes, boutons : le pixel art reste net), on adapte leur **nombre** : cadres des joueurs par ligne (élargis pour remplir la ligne), emplacements de la main (8 sur PW3, 9 sur PW5 et PW 2024, 13 sur Scribe) ;
  - la hauteur supplémentaire se répartit : main et boutons ancrés en bas, pile, toast, dialogues et écran de transition descendus de la moitié.
- La main est centrée sur le plateau (sur tous les écrans).
- Sur PW3, la hauteur lue au démarrage peut être fausse (1448 au lieu de 1390) : à 1072 px de large, la hauteur est ignorée (mise en page identique au pixel près à la version d'origine) ; sur les écrans plus larges, la mise en page est recalculée au redimensionnement et à chaque changement d'écran.
- **Testé virtuellement** (Chrome à la taille de l'écran) : PW5 1236 × 1648, PW 2024 / Oasis 2-3 / Colorsoft 1264 × 1680, Scribe 1860 × 2480. Les modèles à 1072 × 1448 (PW4, Voyage, Oasis 1, Kindle 2022/2024) ont la mise en page de la PW3.
- Non pris en charge : écrans plus petits (PW1/PW2 758 × 1024, Kindle d'entrée de gamme jusqu'en 2019 600 × 800), qui demanderaient une mise en page compacte et des cartes plus petites.

## Sprites

- Source : [FREE Pixel Art Playing Cards](https://kerenel.itch.io/pixelart-cards) de KereneL, licence **CC0**. Planche `sprites/kerenel/updated-card-2026.png` : 15 colonnes × 6 lignes de cartes de **56 × 80 px**.
  - Colonnes 3 à 15 : A, 2 à 10, J, Q, K. Lignes : cœur, pique, carreau, trèfle, puis variantes à fort contraste carreau **orange** et trèfle **bleu**.
  - Colonne 1 : 4 jokers et 2 jokers « Bianca » (non utilisés). Colonne 2 : carte vide, ombre, 4 dos (rouge, bleu, orange, vert).
- Découpage par `tools/cut_sprites.py` dans `sprites/cards/` : seulement ce qui sert, `<valeur><couleur>.png` (`A 2 … 10 J Q K` × `H S D C`), `back.png` (dos bleu) et `shadow.png` (ombre portée). Les variantes, les autres dos et les jokers restent sur la planche.
- Les cartes ont **leur propre bordure** : pas de contour ajouté.
- Agrandissement sans lissage par `tools/scale_sprites.py` : **×2 = 116 × 164** avec l'ombre portée (main, 8 emplacements centrés), **×4 = 232 × 328** (pile du pli).
- Anciennes cartes (62 × 86, payantes) retirées du projet.
- Choix validés sur l'e-ink : jeu **standard** (carreaux rouges, trèfles noirs ; variantes orange et bleue non utilisées) et **dos bleu**. Seules les 52 cartes et `back.png` sont copiées dans l'app.

## Icônes

- Pixel art **16 × 16** dessiné dans `tools/make_icons.py` (une grille de caractères par icône : `#` noir, `+` gris, `.` transparent). Sources dans `sprites/icons/`.
- Agrandies sans lissage : **×2 = 32 px** à côté du texte (traits de 4 px, comme les bordures de l'app) et **×3 = 48 px** sur les boutons principaux. Versions blanches (`*_dark`) pour le thème sombre et les boutons noirs. Insérées par `icons.js`.
- Emplacements : +/− ; Jouer (play), Passer (croix en négatif dans un carré), Rendre (échange) ; « i » des règles (sans cercle, le bouton est encadré) ; cases à cocher des règles ; Paramètres (curseurs), soleil/lune, rafraîchissement ; Quitter, Terminer la partie et la sortie des scores (flèche gauche) ; Fermer/Annuler/Non (croix) ; OK/Oui/« C'est mon tour » (coche) ; humain et bot devant les compteurs de la configuration ; trophée des scores ; échange dans le dialogue d'échange.
- Cadres des joueurs : icône + nom du rôle de la manche précédente, petite carte + nombre de cartes, et en bas à droite l'icône Passer, ou l'icône du rôle gagné + la place une fois sorti (poubelle pour un Trou du cul d'office).
- Rôles : Président = couronne pleine, Vice-président = couronne en contour, Neutre = visage neutre, Vice-trou = poubelle en contour, Trou du cul = poubelle pleine.

## Navigation

1. **Configuration de la partie** : écran affiché au lancement de l'app. Bouton **Quitter**, nombre de joueurs et de bots, pseudos des humains, paquets, vitesse des bots, règles. Chaque règle a un bouton **« i »** qui ouvre sa description (effet, exemples, et ce qui se passe sans la règle).
2. **Début de manche** : distribution, puis échanges de cartes à partir de la 2e manche.
3. **Plateau de jeu** : tours des joueurs humains et des bots.
4. **Écrans de transition** : passage de la liseuse d'un joueur humain à un autre.
5. **Tableau des scores** : s'affiche **uniquement** quand on termine la partie, pas à chaque manche. Un bouton **Fermer** en dessous ramène à l'écran de configuration.

## Plateau de jeu

Disposition, de haut en bas :

### En haut à gauche : bouton « Terminer la partie »
- Il demande une **confirmation** (« Terminer la partie ? Oui / Non »), puis ouvre le tableau des scores.

### En haut à droite : numéro de la manche

### En haut : encarts des joueurs
- Un encart par joueur (y compris celui qui tient la liseuse, dont le **pseudo est en négatif**), avec :
  - son pseudo ;
  - son **rôle** pour la manche (issu de la manche précédente : aucun à la première manche) ;
  - son **nombre de cartes en main**.
- Encarts dans **l'ordre fixe du tour** (5 par ligne, 2 lignes au-delà de 5 joueurs), pour limiter les changements d'affichage sur l'e-ink.
- Le tour en cours n'est pas indiqué : c'est forcément le joueur qui tient la liseuse.
- Badges :
  - **✕** : le joueur a passé.
  - **Numéro de place** : le joueur est sorti (1 = Président, 2 = Vice-président, etc.).

### Au milieu : pile du pli
- Une ligne d'aide indique quoi faire (ouvrir le pli, poser ×N au-dessus d'une valeur, « 7 ou rien »…).
- Les toasts s'affichent dans cette zone.
- Les cartes de la dernière combinaison jouée sont **empilées avec un léger décalage**, pour qu'on voie la valeur et la couleur de chacune. Cartes agrandies **×3** (186 × 258 px).
- Quand un pli est remporté, la pile continue de montrer **ce qui l'a fermé** jusqu'au coup suivant, avec la raison : « Le 2 ferme le pli », « Série complète de 7 ! », « Série cumulée de 7 ! » (toutes les cartes de la série), « Tout le monde passe ».
- Un **badge** indique le nombre de cartes : ×2, ×3…
- En dessous : le pseudo du **dernier joueur** à avoir joué.

### En bas : main du joueur
- **Une pile par valeur**, triées dans l'ordre du Président (3 → 2), avec un badge ×N. Une main compte au maximum 13 piles, quel que soit le nombre de paquets.
- **Toutes les piles restent affichées**, pour garder une vue d'ensemble de la main. Les piles **injouables** sont en **opacité réduite**.
- **Sélection** : toucher une pile la sélectionne ou la désélectionne. La pile sélectionnée est **décalée vers le haut**.
  - **Le pli est déjà ouvert** : le nombre de cartes est imposé, il est sélectionné automatiquement.
  - **Le joueur ouvre le pli** : il touche d'abord une pile, puis un **dialogue** lui propose ×1, ×2, ×3… selon le nombre de cartes qu'il a de cette valeur. S'il n'a qu'une carte de cette valeur, pas de dialogue. Le dialogue n'apparaît **que** pour ouvrir un pli.
- Sous la main, deux boutons :
  - **Jouer** : grisé et inactif tant que la sélection n'est pas une combinaison valide.
  - **Passer** : masqué quand le joueur ouvre le pli (il doit jouer).
- Ce système s'applique à **tous** les tours, même quand le nombre de cartes est imposé : ça évite de jouer par erreur en touchant une pile.
- **Pagination à 8 emplacements** (dos de carte compris), **validée par le test « défilement »** : le défilement au doigt est laborieux et inversé, la pagination est fluide (13 valeurs = 2 pages) :
  - Un **dos de carte** en dernière position sert de bouton « suivant », un autre en première position de bouton « précédent ».
  - S'il ne reste qu'une pile à afficher, elle remplace le dos « suivant ».
  - Taille d'une carte : **124 × 172 px** (sprite agrandi ×2), soit environ 10,5 × 14,6 mm sur l'écran. 8 cartes + 7 espaces de 6 px + bordures tiennent dans 1072 px.

## Tours de jeu

### Tour d'un joueur humain
- Il joue ou passe avec les boutons **Jouer** / **Passer**.
- Ensuite :
  - **Le joueur suivant est un humain** : un **écran de transition** masque tout le plateau, indique à qui c'est le tour, et un bouton **OK** lance son tour.
    - L'écran de transition **récapitule les coups joués** depuis le précédent joueur humain (son coup et ceux des bots qui ont suivi), pour que le joueur qui prend la liseuse sache ce qui s'est passé pendant qu'on la lui passait.
    - Uniquement les coups du **pli en cours** (rien des plis précédents), et **jamais les échanges de cartes** (information privée).
    - Si le précédent joueur humain est le joueur qui reprend la liseuse (un seul humain avec des bots), on n'affiche pas son propre coup : seulement ceux des bots.
  - **Le joueur suivant est un bot** : on passe directement au tour du bot.

### Tour d'un bot
- Écran spécifique : le plateau de jeu **sans la main du bot**.
- Un **délai** permet de voir ce que le bot joue, ou s'il passe.
- Ensuite, écran de transition si le joueur suivant est un humain. Sinon, on enchaîne avec le bot suivant.
- **Délai réglable** dans la configuration : lent / normal / rapide (réglage grisé quand il n'y a aucun bot). Au test, 2,5 s est le minimum confortable (0,8 s est trop rapide) ; le délai paraît un peu plus court que prévu à cause du rafraîchissement de l'e-ink. **Rapide 2 s, normal 3 s (par défaut), lent 4 s.**
- **Partie uniquement avec des bots** : jamais d'écran de transition, la partie se déroule seule jusqu'à ce qu'on la termine.

### Toasts
Des messages courts s'affichent **3 secondes** (durée validée au test), et un nouveau toast remplace le précédent. Ils indiquent :
- le début du tour d'un joueur ;
- ce qu'il a joué, ou qu'il a passé.

## Début de manche

### Distribution (automatique)
- Distribution « naturelle » : une carte à chaque joueur à tour de rôle, dans le sens du tour, jusqu'à épuisement du paquet.
- **Donneur** : le Trou du cul de la manche précédente. La distribution commence par le joueur suivant. À la première manche, le donneur est le joueur 1.
- Les derniers servis peuvent avoir une carte de moins. Ils jouent normalement, mais prennent une **pénalité de −1 point par carte manquante** sur leur score de manche.
- Cette pénalité ne change rien aux **rôles** (Président, Vice-président…).

### Premier joueur de la manche
- À partir de la 2e manche : le **Trou du cul** de la manche précédente.
- À la 1re manche :
  - si l'option **« La dame de cœur commence »** est activée dans la configuration : le joueur qui a la dame de cœur. Avec 2 paquets, celui qui en a **le plus** ; en cas d'égalité, le premier dans le sens du tour à partir du donneur ;
  - sinon : un joueur **au hasard**.

### Échanges de cartes (à partir de la 2e manche)
- Le Trou du cul donne automatiquement ses meilleures cartes au Président, qui lui en rend autant de son choix (de même pour Vice-trou et Vice-président).
- **Pas d'écran d'échange dédié.** Déroulement :
  1. Pour chaque échange (Président, puis Vice-président) dont le receveur est humain : **écran de transition** (« Passez la liseuse à … — Échange : choisissez les cartes à rendre à … »), puis le **plateau en mode échange** : la pile montre les cartes reçues, le joueur touche ses piles pour choisir les cartes à rendre (chaque toucher ajoute une carte de la valeur, un badge indique le nombre), et le bouton **Rendre** s'active quand le compte est bon.
  2. Puis la manche commence (le Trou du cul joue en premier). Chaque **donneur** humain (Trou du cul, Vice-trou) voit, au début de son premier tour, un **dialogue privé** avec les cartes données et reçues.
- Un bot receveur rend ses plus petites cartes, sans écran.

## Joueurs et paquets

- **10 joueurs maximum**.
- Chaque joueur se définit un **pseudo** dans la configuration (**10 caractères maximum**).
- Parmi les joueurs, on choisit combien sont des **bots** : 0 par défaut, au maximum tous.
- **Ordre du tour** : les humains gardent leur ordre de déclaration dans la configuration, et les bots sont **placés aléatoirement** parmi eux au lancement de la partie. Un bot peut donc être en première position.
- Les bots reçoivent un pseudo automatique (« Bot 1 », « Bot 2 »…).
- Les pseudos en double sont acceptés : ils ne servent pas d'identifiant (chaque joueur a un identifiant interne).
- Un bot doit savoir **tout faire** : ouvrir un pli (choisir la valeur et le nombre de cartes), suivre, passer, et choisir les cartes à rendre lors des échanges.
- **1 ou 2 paquets** de 52 cartes mélangés ensemble.
  - Avec 2 paquets, on peut avoir jusqu'à 8 cartes de même valeur, et jouer des combinaisons de ×1 à ×8.

## Score

- Chaque manche rapporte des points selon l'ordre de sortie des joueurs :
  **points = nombre de joueurs − position dans la manche − cartes manquantes à la distribution**
  - Exemple à 4 joueurs : Président 3 pts, Vice-président 2 pts, Vice-trou 1 pt, Trou du cul 0 pt.
  - **Pas de score de manche négatif** : un résultat inférieur à 0 est ramené à 0.
- **Trou du cul d'office** (si la règle est active) : le joueur qui finit sur un 2 marque 0 point, et tous ceux qui sortent après lui gagnent +1 point (ils remontent d'une place). Les rôles suivent ce classement corrigé, y compris pour les échanges de cartes de la manche suivante.
- Si on termine la partie pendant une manche, **cette manche n'est pas comptée**.
- **Tableau des scores** : classement de tous les joueurs selon leur total de points. En cas d'égalité, les joueurs s'affichent simplement à la suite, chacun avec ses points.

## Règles du Président (rappel)

- Tout le paquet est distribué.
- Ordre : 3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < V < D < R < As < 2. Les couleurs ne comptent pas.
- Le joueur qui ouvre le pli pose une ou plusieurs cartes de même valeur. Les suivants posent le même nombre de cartes, de valeur supérieure, ou passent.
- Quand tout le monde passe, le dernier à avoir joué remporte le pli et rejoue.
- Le premier à vider sa main est Président, le dernier Trou du cul.
- Un joueur qui a passé peut **rejouer plus tard dans le même pli** (pas de règle « éliminé du pli après avoir passé »).
- **On peut toujours passer**, même avec un coup jouable.
- **Fin du pli** : le pli est remporté par l'auteur du dernier coup quand **tous les autres joueurs encore en jeu ont passé librement** depuis ce coup.
  - **« … ou rien » ne termine jamais le pli** : une passe forcée ne compte pas comme une passe libre. Le tour continue dans l'ordre, **y compris pour l'auteur du dernier coup**, qui peut rejouer (même sur son propre coup) ou passer. Le joueur forcé retrouve ensuite la main, libre cette fois : il peut monter (le jeu reprend normalement) ou passer.
  - Exemple (3 joueurs) : A 4, B 4, C forcé passe, A passe → B (son 4 est sur la pile) joue ou passe → s'il passe, C joue ou passe → s'il passe, B remporte le pli avec son 4.
  - Exemple (2 joueurs) : A 3, B 3, A forcé passe → B joue ou passe → s'il passe, A (libre) joue ou passe → s'il passe, B remporte le pli.
- **Joueur sorti** :
  - si le pli se termine après sa sortie, c'est le **joueur suivant encore en jeu** qui ouvre le pli suivant ;
  - si l'obligation « … ou rien » tombe sur un joueur sorti, elle passe au **joueur suivant encore en jeu**.
- **Fin de manche** : dès qu'il ne reste **qu'un joueur** avec des cartes. Il est classé dernier sans jouer (au-dessus des éventuels Trous du cul d'office).
- **Rôles** : Président, Vice-président, Neutre(s), Vice-trou, Trou du cul. À 2 ou 3 joueurs, pas de Vice-président ni de Vice-trou.
- **Échanges** (à partir de la 2e manche) : Trou du cul ↔ Président, **2 cartes** ; à partir de 4 joueurs, en plus Vice-trou ↔ Vice-président, **1 carte**. Les Neutres n'échangent pas. Un Trou du cul d'office échange comme un Trou du cul.

## Variantes (options de la configuration)

Valeurs par défaut provisoires, à affiner pendant les tests.

- **« … ou rien »** *(actif par défaut)* :
  - Un joueur peut poser **la même valeur** que la combinaison précédente (au lieu d'une valeur supérieure).
  - Le joueur **suivant uniquement** doit alors poser cette valeur, ou passer.
  - S'il passe, le joueur d'après joue normalement : il peut poser une valeur supérieure, ou **relancer** la chaîne en posant à nouveau la même valeur.
  - Exemple : A pose un 7, B pose un 7 → C doit poser un 7 ou passer. C passe → D peut poser un 8 ou plus, ou un 7 (et E doit alors poser un 7 ou passer).
- **Le 2 ferme le pli** *(sous-règle de « … ou rien », active par défaut)* : jouer un ou plusieurs 2 remporte immédiatement le pli, et le joueur rejoue.
  - Affichée, indentée sous « … ou rien », seulement quand celle-ci est active. Désactivée : on peut répondre à un 2 par le même nombre de 2.
  - **Sans « … ou rien », la règle est implicite** : personne ne peut répondre à un 2 (il faut une valeur supérieure), donc le 2 ferme toujours le pli, immédiatement.
- **La série complète ferme le pli** *(actif par défaut ; anciennement « Le carré ferme le pli »)* : poser **en une fois toutes les cartes d'une valeur** remporte immédiatement le pli : **4 cartes avec 1 paquet, 8 avec 2 paquets**. Avec 2 paquets, un carré (4 cartes) ne ferme donc pas le pli. Message : « Série complète de 7 ! ».
- **Série cumulée** *(actif par défaut ; anciennement « Carré cumulé »)* : quand **toutes les cartes d'une valeur se suivent** sur le pli (4 avec 1 paquet, 8 avec 2 paquets), posées en plusieurs fois par un ou plusieurs joueurs, le pli est fermé. Celui qui complète la série le remporte et rejoue.
  - Exemple (2 paquets, 4 joueurs) : A 2×3, B 2×3, C 2×3, D 2×3 → les huit 3 sont sortis, D remporte le pli.
  - Exemple (1 paquet, 3 joueurs) : A 4, B 4, C forcé passe, A 4, B forcé passe, C passe, A 4 → série complète, A remporte le pli.
  - Ne peut se produire qu'en posant plusieurs fois la même valeur, donc **uniquement si « … ou rien » est actif**.
  - C'est une **sous-règle** de « … ou rien » : dans la configuration, l'option n'est **affichée que si « … ou rien » est actif**, **indentée** sous celle-ci.
- **Finir sur un 2 = Trou du cul d'office** *(actif par défaut)* : un joueur qui pose son ou ses derniers 2 pour sortir devient Trou du cul, et les joueurs qui sortent après lui remontent d'une place (voir Score).
  - Plusieurs Trous du cul d'office dans la même manche : le **premier** à avoir fini sur un 2 est Trou du cul, le deuxième Vice-trou, etc.
- **La dame de cœur commence** la première manche *(inactif par défaut)* (voir Premier joueur de la manche).
