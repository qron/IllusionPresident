"use strict";

// Translations of every text displayed by the app. ES5 only.
//
// I18n.t(key, params) returns the text for the current language, falling back to English.
// A value is either a string with {placeholders}, or a function(params) for plurals and ordinals.
// To add a language: copy the "en" block, translate it, and give it a "languageName".

var I18n = (function () {
    var DEFAULT_LANGUAGE = "en";

    function plural(n, one, other) {
        return (n === 1 ? one : other).replace("{n}", n);
    }

    var LANGUAGES = {
        en: {
            languageName: "English",
            ranks: ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"],

            // Configuration screen
            quit: "Quit",
            settings: "Settings",
            theme: "Theme",
            themeLight: "Light",
            themeDark: "Dark",
            screenRefresh: "Screen refresh",
            refreshTricks: "Each trick",
            refreshOff: "Off",
            build: "build {n}",
            language: "Language",
            playersSection: "Players",
            players: "Players",
            ofWhichBots: "Bots",
            defaultPlayerName: "Player {n}",
            botName: "Bot {n}",
            noteBotsOnly: "Bots only: watch the bots play.",
            noteBotsRandom: "Bots are seated at random in the turn order when the game starts.",
            noteNameLength: "Names: {n} characters max.",
            gameSection: "Game",
            decks: "Decks",
            botSpeed: "Bots",
            speedFast: "Fast",
            speedNormal: "Normal",
            speedSlow: "Slow",
            rulesSection: "Rules",
            startGame: "Start game",
            close: "Close",

            // Rules: name and help text (one paragraph per entry)
            "rule.sameOrNothing": "... or nothing",
            "rule.sameOrNothing.info": [
                "Instead of a higher rank, you may play the same rank as the previous play. The next player must then play that rank too, or pass.",
                "If they pass, the following player plays normally: they may go higher, or start again by playing the same rank.",
                "\"... or nothing\" never ends the trick: a forced pass does not count. Play goes on, including for the author of the last play, who may play again or pass; the forced player then gets a real chance to play. The trick is only won once everyone else has passed freely.",
                "Example: A plays a 7, B plays a 7. C must play a 7 or pass. C passes: D may play an 8 or higher, or a 7 (and E must then play a 7 or pass).",
                "Without this rule: you must always play a strictly higher rank."
            ],
            "rule.cumulativeSet": "Cumulative set",
            "rule.cumulativeSet.info": [
                "When every card of a rank has been played in a row in the trick, over several plays by one or more players, the trick is closed: 4 cards with 1 deck, 8 with 2 decks. Whoever completes the set wins the trick and leads the next one.",
                "Example (2 decks, 4 players): A plays two 3s, B two 3s, C two 3s, D two 3s. All eight 3s are out: D wins the trick.",
                "Example (1 deck, 3 players): A plays a 4, B a 4, C passes (forced), A plays another 4, B passes (forced), C passes, A plays the last 4: the set is complete, A wins the trick.",
                "This rule only exists with \"... or nothing\", the only way to play the same rank several times in a row.",
                "Without this rule: the trick goes on normally."
            ],
            "rule.twoClosesTrick": "A 2 closes the trick",
            "rule.twoClosesTrick.info": [
                "Playing one or more 2s immediately wins the trick: the player leads the next one.",
                "Without this rule: the other players may answer with the same number of 2s (\"... or nothing\").",
                "This rule only exists with \"... or nothing\". Without \"... or nothing\", nobody can answer a 2 (a higher rank is required), so a 2 always closes the trick."
            ],
            "rule.fullSetClosesTrick": "A full set closes the trick",
            "rule.fullSetClosesTrick.info": [
                "Playing every card of a rank at once immediately wins the trick: 4 cards with 1 deck, 8 cards with 2 decks. The player leads the next trick.",
                "Example with 2 decks: playing four 7s does not close the trick (the others may answer with four higher cards); playing all eight 7s does.",
                "Without this rule: the other players may answer with a higher set of the same size."
            ],
            "rule.endingOnTwoIsScum": "Ending on a 2 = automatic Scum",
            "rule.endingOnTwoIsScum.info": [
                "A player who plays their last cards with one or more 2s becomes the Scum, whenever they go out, and scores 0 points.",
                "Players who go out after them move up one place (and earn 1 more point).",
                "Example with 4 players: Alice goes out first by playing a 2. She is the Scum; the next player to go out becomes President.",
                "If several players do it in the same round, the first one to end on a 2 is the Scum, the next one the Vice-Scum, and so on.",
                "Without this rule: ending on a 2 is allowed."
            ],
            "rule.queenOfHeartsStarts": "Queen of hearts starts",
            "rule.queenOfHeartsStarts.info": [
                "In the first round, the player holding the queen of hearts leads the first trick. With 2 decks: whoever holds the most.",
                "Without this rule: the first player is drawn at random.",
                "In the following rounds, the Scum of the previous round always starts."
            ],

            // Game board
            endGame: "End game",
            round: "Round {n}",
            cardCount: function (p) { return plural(p.n, "{n} card", "{n} cards"); },
            playerOut: "out",
            "role.president": "President",
            "role.vicePresident": "Vice-President",
            "role.neutral": "Neutral",
            "role.viceScum": "Vice-Scum",
            "role.scum": "Scum",
            by: "by {name}",
            hintYouOpen: "Your turn to open the trick",
            hintOpens: "{name} opens the trick",
            hintForcedYou: "{cards} or nothing: play it or pass",
            hintForced: "{cards} or nothing",
            hintYouBeat: "Play ×{count} above {rank}, or pass",
            hintTurnOf: "{name}'s turn",
            play: "Play",
            pass: "Pass",
            giveBack: "Give back",
            howMany: "How many {rank}?",
            cancel: "Cancel",
            yes: "Yes",
            no: "No",
            ok: "OK",
            endConfirm: "End the game?",

            // Events (toasts, recap)
            eventPlay: "{name} plays {cards}",
            eventPass: "{name} passes",
            eventPassForced: "{name} passes (forced)",
            eventOut: function (p) {
                var n = p.place, s = "th";
                if (n % 100 < 11 || n % 100 > 13) s = ["th", "st", "nd", "rd"][n % 10] || "th";
                return p.name + " is out (" + n + s + ")";
            },
            eventOutPenalty: "{name} ends on a 2: automatic Scum!",
            eventRoundEnd: "End of round {n}",
            eventRoundStart: "Round {n}: {name} starts",
            wonTwo: "A 2 closes the trick: {name} wins it",
            wonFullSet: "Full set of {rank}! {name} wins the trick",
            wonCumulativeSet: "Cumulative set of {rank}! {name} wins the trick",
            wonAllPassed: "Everyone passes: {name} wins the trick",

            // Hand-over screen and card exchanges
            passReader: "Pass the reader to {name}",
            myTurn: "OK, my turn",
            exchangeSubtitle: "Exchange: choose the cards to give back to {name}",
            chooseGiveBack: function (p) { return plural(p.n, "Choose {n} card", "Choose {n} cards") + " to give back to " + p.name; },
            receivedFrom: "Received from {name}",
            exchangeWith: "Exchange with {name}",
            youGave: "You gave",
            youReceived: "You received",

            // Scores
            scores: "Scores",
            points: function (p) { return plural(p.n, "{n} pt", "{n} pts"); },
            roundsCounted: function (p) {
                return plural(p.n, "{n} round counted", "{n} rounds counted") + (p.current ? " (the current round does not count)" : "");
            },
            error: "ERROR"
        },

        fr: {
            languageName: "Français",
            // Card values keep the English letters (J/Q/K/A), as printed on the card sprites.
            ranks: ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"],

            quit: "Quitter",
            settings: "Paramètres",
            theme: "Thème",
            themeLight: "Clair",
            themeDark: "Sombre",
            screenRefresh: "Rafraîchissement",
            refreshTricks: "À chaque pli",
            refreshOff: "Désactivé",
            build: "build {n}",
            language: "Langue",
            playersSection: "Joueurs",
            players: "Joueurs",
            ofWhichBots: "Dont bots",
            defaultPlayerName: "Joueur {n}",
            botName: "Bot {n}",
            noteBotsOnly: "Partie entre bots : vous regardez les bots jouer.",
            noteBotsRandom: "Les bots sont placés au hasard dans l'ordre du tour au lancement.",
            noteNameLength: "Pseudos : {n} caractères maximum.",
            gameSection: "Partie",
            decks: "Paquets",
            botSpeed: "Bots",
            speedFast: "Rapide",
            speedNormal: "Normal",
            speedSlow: "Lent",
            rulesSection: "Règles",
            startGame: "Lancer la partie",
            close: "Fermer",

            "rule.sameOrNothing": "... ou rien",
            "rule.sameOrNothing.info": [
                "Au lieu d'une valeur supérieure, on peut poser la même valeur que la combinaison précédente. Le joueur suivant doit alors poser cette valeur, ou passer.",
                "S'il passe, le joueur d'après joue normalement : il peut monter, ou relancer en posant à nouveau la même valeur.",
                "« ... ou rien » ne termine jamais le pli : une passe forcée ne compte pas. Le tour continue, y compris pour l'auteur du dernier coup, qui peut rejouer ou passer ; le joueur forcé a ensuite une vraie chance de jouer. Le pli n'est remporté que quand tous les autres ont passé librement.",
                "Exemple : A pose un 7, B pose un 7. C doit poser un 7 ou passer. C passe : D peut poser un 8 ou plus, ou un 7 (et E doit à son tour poser un 7 ou passer).",
                "Sans cette règle : il faut toujours poser une valeur strictement supérieure."
            ],
            "rule.cumulativeSet": "Série cumulée",
            "rule.cumulativeSet.info": [
                "Quand toutes les cartes d'une valeur se suivent sur le pli, posées en plusieurs fois par un ou plusieurs joueurs, le pli est fermé : 4 cartes avec 1 paquet, 8 avec 2 paquets. Celui qui complète la série remporte le pli et rejoue.",
                "Exemple (2 paquets, 4 joueurs) : A pose deux 3, B deux 3, C deux 3, D deux 3. Les huit 3 sont sortis : D remporte le pli.",
                "Exemple (1 paquet, 3 joueurs) : A pose un 4, B un 4, C passe (forcé), A rejoue un 4, B passe (forcé), C passe, A pose le dernier 4 : la série est complète, A remporte le pli.",
                "Cette règle n'existe qu'avec « ... ou rien », seule façon de poser plusieurs fois la même valeur à la suite.",
                "Sans cette règle : le pli continue normalement."
            ],
            "rule.twoClosesTrick": "Le 2 ferme le pli",
            "rule.twoClosesTrick.info": [
                "Poser un ou plusieurs 2 remporte immédiatement le pli : le joueur ouvre le pli suivant.",
                "Sans cette règle : les autres joueurs peuvent répondre en posant le même nombre de 2 (« ... ou rien »).",
                "Cette règle n'existe qu'avec « ... ou rien ». Sans « ... ou rien », personne ne peut répondre à un 2 (il faut une valeur supérieure) : le 2 ferme donc toujours le pli."
            ],
            "rule.fullSetClosesTrick": "La série complète ferme le pli",
            "rule.fullSetClosesTrick.info": [
                "Poser en une seule fois toutes les cartes d'une même valeur remporte immédiatement le pli : 4 cartes avec 1 paquet, 8 cartes avec 2 paquets. Le joueur ouvre le pli suivant.",
                "Exemple avec 2 paquets : poser quatre 7 ne ferme pas le pli (les autres peuvent répondre avec quatre cartes plus fortes) ; poser les huit 7 le ferme.",
                "Sans cette règle : les autres joueurs peuvent répondre avec une série plus forte du même nombre de cartes."
            ],
            "rule.endingOnTwoIsScum": "Finir sur un 2 = Trou du cul d'office",
            "rule.endingOnTwoIsScum.info": [
                "Un joueur qui pose ses dernières cartes avec un ou plusieurs 2 devient Trou du cul, quel que soit le moment où il sort, et marque 0 point.",
                "Les joueurs qui sortent après lui remontent d'une place (et gagnent 1 point).",
                "Exemple à 4 joueurs : Alice sort la première en posant un 2. Elle est Trou du cul ; le joueur qui sort ensuite devient Président.",
                "S'il y en a plusieurs dans la même manche, le premier à avoir fini sur un 2 est Trou du cul, le suivant Vice-trou, etc.",
                "Sans cette règle : finir sur un 2 est autorisé."
            ],
            "rule.queenOfHeartsStarts": "La dame de cœur commence",
            "rule.queenOfHeartsStarts.info": [
                "À la première manche, le joueur qui a la dame de cœur ouvre le premier pli. Avec 2 paquets : celui qui en a le plus.",
                "Sans cette règle : le premier joueur est tiré au hasard.",
                "Aux manches suivantes, c'est toujours le Trou du cul de la manche précédente qui commence."
            ],

            endGame: "Terminer la partie",
            round: "Manche {n}",
            cardCount: function (p) { return plural(p.n, "{n} carte", "{n} cartes"); },
            playerOut: "sorti",
            "role.president": "Président",
            "role.vicePresident": "Vice-président",
            "role.neutral": "Neutre",
            "role.viceScum": "Vice-trou",
            "role.scum": "Trou du cul",
            by: "par {name}",
            hintYouOpen: "À vous d'ouvrir le pli",
            hintOpens: "{name} ouvre le pli",
            hintForcedYou: "{cards} ou rien : posez-en ou passez",
            hintForced: "{cards} ou rien",
            hintYouBeat: "Posez ×{count} au-dessus de {rank}, ou passez",
            hintTurnOf: "Au tour de {name}",
            play: "Jouer",
            pass: "Passer",
            giveBack: "Rendre",
            howMany: "Combien de {rank} ?",
            cancel: "Annuler",
            yes: "Oui",
            no: "Non",
            ok: "OK",
            endConfirm: "Terminer la partie ?",

            eventPlay: "{name} joue {cards}",
            eventPass: "{name} passe",
            eventPassForced: "{name} passe (forcé)",
            eventOut: function (p) { return p.name + " est sorti (" + p.place + (p.place === 1 ? "er" : "e") + ")"; },
            eventOutPenalty: "{name} finit sur un 2 : Trou du cul d'office !",
            eventRoundEnd: "Fin de la manche {n}",
            eventRoundStart: "Manche {n} : {name} commence",
            wonTwo: "Le 2 ferme le pli : {name} le remporte",
            wonFullSet: "Série complète de {rank} ! {name} remporte le pli",
            wonCumulativeSet: "Série cumulée de {rank} ! {name} remporte le pli",
            wonAllPassed: "Tout le monde passe : {name} remporte le pli",

            passReader: "Passez la liseuse à {name}",
            myTurn: "OK, c'est mon tour",
            exchangeSubtitle: "Échange : choisissez les cartes à rendre à {name}",
            chooseGiveBack: function (p) { return plural(p.n, "Choisissez {n} carte", "Choisissez {n} cartes") + " à rendre à " + p.name; },
            receivedFrom: "Reçues de {name}",
            exchangeWith: "Échange avec {name}",
            youGave: "Vous avez donné",
            youReceived: "Vous avez reçu",

            scores: "Scores",
            points: function (p) { return plural(p.n, "{n} pt", "{n} pts"); },
            roundsCounted: function (p) {
                return plural(p.n, "{n} manche comptée", "{n} manches comptées") + (p.current ? " (la manche en cours ne compte pas)" : "");
            },
            error: "ERREUR"
        }
    };

    var current = DEFAULT_LANGUAGE;

    function setLanguage(code) {
        current = LANGUAGES[code] ? code : DEFAULT_LANGUAGE;
    }

    function getLanguage() {
        return current;
    }

    function lookup(key) {
        var value = LANGUAGES[current][key];
        return value !== undefined ? value : LANGUAGES[DEFAULT_LANGUAGE][key];
    }

    // Text for `key`, with {placeholders} replaced by `params`.
    function t(key, params) {
        var value = lookup(key);
        if (value === undefined) return key;
        if (typeof value === "function") return value(params || {});
        if (typeof value !== "string") return value;
        return value.replace(/\{(\w+)\}/g, function (match, name) {
            return params && params[name] !== undefined ? params[name] : match;
        });
    }

    function rankLabel(rank) {
        return lookup("ranks")[rank];
    }

    // [{ code, name }] for the language selector.
    function languages() {
        var list = [];
        for (var code in LANGUAGES) list.push({ code: code, name: LANGUAGES[code].languageName });
        return list;
    }

    return {
        DEFAULT_LANGUAGE: DEFAULT_LANGUAGE,
        t: t,
        rankLabel: rankLabel,
        setLanguage: setLanguage,
        getLanguage: getLanguage,
        languages: languages
    };
})();
