"use strict";

// President rules engine: no dependency on the UI.
// ES5 only (Kindle Mesquite engine). Loaded as-is by Node for the tests.
//
// A card: { id, rank, suit }. rank goes from 0 (the 3) to 12 (the 2), in President order.
// Functions that move the game forward (play, pass…) return a list of events
// ({ type: "play" | "pass" | "out" | "trickWon" | "roundEnd", … }) for the UI to display.

var PresidentEngine = (function () {
    var RANK_CODES = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
    var SUITS = ["S", "H", "C", "D"];
    var TWO = 12;
    var QUEEN = 9;
    var CARDS_PER_RANK_PER_DECK = 4;

    // --- Seeded randomness (mulberry32): a seed replays the same game -------------------------

    function createRng(seed) {
        var mul = Math.imul || imul;
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            var t = mul(a ^ (a >>> 15), a | 1);
            t ^= t + mul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // Math.imul may be missing on the old Kindle engine.
    function imul(a, b) {
        var ah = (a >>> 16) & 0xffff, al = a & 0xffff;
        var bh = (b >>> 16) & 0xffff, bl = b & 0xffff;
        return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0);
    }

    function shuffle(list, rng) {
        for (var i = list.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var tmp = list[i];
            list[i] = list[j];
            list[j] = tmp;
        }
        return list;
    }

    // --- Cards ---------------------------------------------------------------------------------

    function buildDeck(decks) {
        var cards = [];
        for (var d = 0; d < decks; d++) {
            for (var r = 0; r < RANK_CODES.length; r++) {
                for (var s = 0; s < SUITS.length; s++) {
                    cards.push({ id: cards.length, rank: r, suit: SUITS[s] });
                }
            }
        }
        return cards;
    }

    function compareCards(a, b) {
        return a.rank - b.rank || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || a.id - b.id;
    }

    function sortHand(hand) {
        hand.sort(compareCards);
    }

    function cardImage(card) {
        return RANK_CODES[card.rank] + card.suit;
    }

    // Number of cards of each rank: array of 13 integers.
    function countByRank(hand) {
        var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (var i = 0; i < hand.length; i++) counts[hand[i].rank]++;
        return counts;
    }

    function removeCards(hand, rank, count) {
        var taken = [];
        for (var i = hand.length - 1; i >= 0 && taken.length < count; i--) {
            if (hand[i].rank === rank) taken.unshift(hand.splice(i, 1)[0]);
        }
        return taken;
    }

    function removeCardsById(hand, ids) {
        var taken = [];
        for (var i = hand.length - 1; i >= 0; i--) {
            if (ids.indexOf(hand[i].id) !== -1) taken.unshift(hand.splice(i, 1)[0]);
        }
        return taken;
    }

    // --- Game ----------------------------------------------------------------------------------

    // players: [{ name, bot }] in turn order. options: { decks, rules, seed }.
    function createGame(players, options) {
        var rules = options.rules || {};
        var game = {
            players: [],
            decks: options.decks || 1,
            rules: {
                sameOrNothing: !!rules.sameOrNothing,
                // Sub-rule of "same or nothing": without it, two plays of the same rank cannot follow each other.
                cumulativeSet: !!(rules.sameOrNothing && rules.cumulativeSet),
                // Sub-rule of "same or nothing". Without it, nobody can ever answer a 2 (a strictly higher
                // rank is required), so a 2 always closes the trick: closing it at once only skips useless passes.
                twoClosesTrick: !rules.sameOrNothing || !!rules.twoClosesTrick,
                fullSetClosesTrick: !!rules.fullSetClosesTrick,
                endingOnTwoIsScum: !!rules.endingOnTwoIsScum,
                queenOfHeartsStarts: !!rules.queenOfHeartsStarts
            },
            rng: createRng(options.seed !== undefined ? options.seed : Math.floor(Math.random() * 4294967296)),
            round: 0,
            phase: "idle",
            ranking: null,      // ranking of the last finished round (player indices)
            history: []         // one entry per finished round: { ranking, points }
        };
        for (var i = 0; i < players.length; i++) {
            game.players.push({ id: i, name: players[i].name, bot: !!players[i].bot, hand: [], out: false, missing: 0, score: 0 });
        }
        return game;
    }

    function playerCount(game) {
        return game.players.length;
    }

    // Number of cards of one rank in the whole game: 4 per deck.
    function fullSetSize(game) {
        return CARDS_PER_RANK_PER_DECK * game.decks;
    }

    // Next player still in the round after `from` (excluded), skipping `skip` when given.
    function nextActive(game, from, skip) {
        var n = playerCount(game);
        for (var k = 1; k <= n; k++) {
            var i = (from + k) % n;
            if (!game.players[i].out && i !== skip) return i;
        }
        return -1;
    }

    function activeCount(game) {
        var count = 0;
        for (var i = 0; i < game.players.length; i++) if (!game.players[i].out) count++;
        return count;
    }

    // --- Round start ---------------------------------------------------------------------------

    function startRound(game) {
        var n = playerCount(game);
        var previous = game.ranking;
        game.round++;

        // The previous round's Scum deals; in the first round, player 1.
        game.dealer = previous ? previous[n - 1] : 0;

        var deck = shuffle(buildDeck(game.decks), game.rng);
        var i;
        for (i = 0; i < n; i++) {
            game.players[i].hand = [];
            game.players[i].out = false;
        }
        // Deal one card at a time, starting with the player after the dealer.
        for (i = 0; i < deck.length; i++) {
            game.players[(game.dealer + 1 + i) % n].hand.push(deck[i]);
        }
        var fullHand = Math.ceil(deck.length / n);
        for (i = 0; i < n; i++) {
            sortHand(game.players[i].hand);
            game.players[i].missing = fullHand - game.players[i].hand.length;
        }

        game.finishOrder = [];
        game.penaltyScums = [];     // players who went out on a 2 (with endingOnTwoIsScum)
        game.exchanges = previous ? buildExchanges(game, previous) : [];
        game.exchangeIndex = 0;
        game.firstPlayer = chooseFirstPlayer(game, previous);
        startTrick(game, game.firstPlayer);
        game.phase = game.exchanges.length ? "exchange" : "play";
    }

    function chooseFirstPlayer(game, previous) {
        var n = playerCount(game);
        if (previous) return previous[n - 1];
        if (game.rules.queenOfHeartsStarts) {
            // Whoever holds the most queens of hearts; on a tie, the first one after the dealer.
            var best = -1, bestCount = 0;
            for (var k = 1; k <= n; k++) {
                var i = (game.dealer + k) % n;
                var count = 0;
                var hand = game.players[i].hand;
                for (var c = 0; c < hand.length; c++) if (hand[c].rank === QUEEN && hand[c].suit === "H") count++;
                if (count > bestCount) {
                    best = i;
                    bestCount = count;
                }
            }
            if (best !== -1) return best;
        }
        return Math.floor(game.rng() * n);
    }

    // --- Card exchanges ------------------------------------------------------------------------

    function buildExchanges(game, ranking) {
        var n = playerCount(game);
        var list = [{ giver: ranking[n - 1], receiver: ranking[0], count: 2 }];
        if (n >= 4) list.push({ giver: ranking[n - 2], receiver: ranking[1], count: 1 });
        return list;
    }

    function currentExchange(game) {
        return game.phase === "exchange" ? game.exchanges[game.exchangeIndex] : null;
    }

    // The giver (Scum / Vice-Scum) automatically gives their best cards.
    function exchangeGive(game) {
        var ex = currentExchange(game);
        var hand = game.players[ex.giver].hand;
        ex.given = hand.splice(hand.length - ex.count, ex.count);
        game.players[ex.receiver].hand = game.players[ex.receiver].hand.concat(ex.given);
        sortHand(game.players[ex.receiver].hand);
        return ex.given;
    }

    // The receiver (President / Vice-President) gives back cards of their choice (ids).
    function exchangeReturn(game, cardIds) {
        var ex = currentExchange(game);
        if (!ex.given) throw new Error("Exchange: the cards have not been given yet");
        if (cardIds.length !== ex.count) throw new Error("Exchange: " + ex.count + " card(s) must be given back");
        ex.returned = removeCardsById(game.players[ex.receiver].hand, cardIds);
        if (ex.returned.length !== ex.count) throw new Error("Exchange: card not found");
        game.players[ex.giver].hand = game.players[ex.giver].hand.concat(ex.returned);
        sortHand(game.players[ex.giver].hand);
        game.exchangeIndex++;
        if (game.exchangeIndex >= game.exchanges.length) game.phase = "play";
        return ex.returned;
    }

    // --- Tricks --------------------------------------------------------------------------------

    function startTrick(game, leader) {
        game.trick = {
            plays: [],          // { player, rank, count, cards }
            lastPlayer: -1,
            freePassed: {},     // players who passed freely since the last play
            passed: {},         // players who passed (freely or not) since the last play, for display
            forced: -1          // player forced to play the same rank ("same or nothing")
        };
        game.turn = leader;
    }

    function topPlay(game) {
        var plays = game.trick.plays;
        return plays.length ? plays[plays.length - 1] : null;
    }

    function isLegal(game, p, rank, count) {
        if (game.phase !== "play" || p !== game.turn || game.players[p].out) return false;
        if (count < 1 || countByRank(game.players[p].hand)[rank] < count) return false;
        var top = topPlay(game);
        if (!top) return true;
        if (count !== top.count) return false;
        if (game.trick.forced === p) return rank === top.rank;
        return rank > top.rank || (game.rules.sameOrNothing && rank === top.rank);
    }

    // Every playable combination: [{ rank, count }].
    function legalPlays(game, p) {
        var result = [];
        if (game.phase !== "play" || p !== game.turn) return result;
        var counts = countByRank(game.players[p].hand);
        var top = topPlay(game);
        for (var r = 0; r < counts.length; r++) {
            if (!counts[r]) continue;
            if (!top) {
                for (var c = 1; c <= counts[r]; c++) result.push({ rank: r, count: c });
            } else if (isLegal(game, p, r, top.count)) {
                result.push({ rank: r, count: top.count });
            }
        }
        return result;
    }

    // Cards of the same rank played in a row at the end of the trick (for the cumulative set).
    function trailingSameRank(plays) {
        var last = plays[plays.length - 1];
        var total = 0, poses = 0;
        for (var i = plays.length - 1; i >= 0 && plays[i].rank === last.rank; i--) {
            total += plays[i].count;
            poses++;
        }
        return { total: total, poses: poses };
    }

    function play(game, p, rank, count) {
        if (!isLegal(game, p, rank, count)) throw new Error("Illegal play: " + game.players[p].name + " x" + count + " " + RANK_CODES[rank]);
        var trick = game.trick;
        var previous = topPlay(game);
        var cards = removeCards(game.players[p].hand, rank, count);
        trick.plays.push({ player: p, rank: rank, count: count, cards: cards });
        trick.lastPlayer = p;
        trick.freePassed = {};
        trick.passed = {};
        trick.forced = -1;

        var events = [{ type: "play", player: p, rank: rank, count: count, cards: cards }];

        if (!game.players[p].hand.length) {
            game.players[p].out = true;
            var penalty = game.rules.endingOnTwoIsScum && rank === TWO;
            if (penalty) game.penaltyScums.push(p);
            else game.finishOrder.push(p);
            events.push({ type: "out", player: p, penalty: penalty, place: penalty ? null : game.finishOrder.length });
            if (activeCount(game) <= 1) {
                endRound(game, events);
                return events;
            }
        }

        var reason = null;
        if (game.rules.twoClosesTrick && rank === TWO) reason = "two";
        else if (game.rules.fullSetClosesTrick && count >= fullSetSize(game)) reason = "fullSet";
        else if (game.rules.cumulativeSet) {
            var run = trailingSameRank(trick.plays);
            if (run.poses >= 2 && run.total >= fullSetSize(game)) reason = "cumulativeSet";
        }
        if (reason) {
            winTrick(game, p, reason, events);
            return events;
        }

        // "Same or nothing": same rank as the previous play, the next player is forced.
        if (game.rules.sameOrNothing && previous && previous.rank === rank) trick.forced = nextActive(game, p);
        advanceTurn(game, events);
        return events;
    }

    function pass(game, p) {
        if (game.phase !== "play" || p !== game.turn) throw new Error("It is not " + game.players[p].name + "'s turn");
        var trick = game.trick;
        var forced = trick.forced === p;
        if (!topPlay(game)) throw new Error("Cannot pass when opening the trick");
        // A forced pass is not a free pass: "same or nothing" never ends the trick,
        // the forced player gets a real chance to play before the trick is won.
        if (!forced) trick.freePassed[p] = true;
        trick.passed[p] = true;
        trick.forced = -1;
        var events = [{ type: "pass", player: p, forced: forced }];
        advanceTurn(game, events);
        return events;
    }

    // Player who still has to answer the last play: in the round, not its author, no free pass.
    function mustRespond(game, i) {
        var trick = game.trick;
        return !game.players[i].out && i !== trick.lastPlayer && !trick.freePassed[i];
    }

    function advanceTurn(game, events) {
        var trick = game.trick;
        var n = playerCount(game);
        var pending = false;
        for (var i = 0; i < n; i++) {
            if (mustRespond(game, i)) pending = true;
        }
        if (!pending) {
            winTrick(game, trick.lastPlayer, "allPassed", events);
            return;
        }
        // The trick goes on: next player in order, skipping those who already passed freely.
        // The author of the last play is not skipped (after a forced pass): they may play again or pass.
        var next = game.turn;
        for (var k = 0; k < n; k++) {
            next = nextActive(game, next);
            if (next === trick.lastPlayer || mustRespond(game, next)) break;
        }
        game.turn = next;
    }

    // reason: "two" | "fullSet" | "cumulativeSet" (every card of a rank, in one or several plays) | "allPassed".
    // closing: the plays that closed the trick (every same-rank play in a row for a cumulative set).
    function winTrick(game, winner, reason, events) {
        var plays = game.trick.plays;
        var closing = [];
        if (plays.length) {
            var last = plays[plays.length - 1];
            for (var i = plays.length - 1; i >= 0; i--) {
                if (plays[i].rank !== last.rank || (reason !== "cumulativeSet" && i < plays.length - 1)) break;
                closing.unshift(plays[i]);
            }
        }
        events.push({ type: "trickWon", player: winner, reason: reason, closing: closing });
        // If the winner is out, the next player still in the round opens the trick.
        startTrick(game, game.players[winner].out ? nextActive(game, winner) : winner);
    }

    // --- Round end -----------------------------------------------------------------------------

    function endRound(game, events) {
        var n = playerCount(game);
        var ranking = game.finishOrder.slice();
        for (var i = 0; i < n; i++) {
            if (!game.players[i].out) {
                game.players[i].out = true;
                ranking.push(i);
            }
        }
        // Penalty Scums last: the first one who went out on a 2 is the Scum.
        ranking = ranking.concat(game.penaltyScums.slice().reverse());

        var points = [];
        for (var pos = 0; pos < n; pos++) {
            var player = game.players[ranking[pos]];
            var value = Math.max(0, n - (pos + 1) - player.missing);
            points[ranking[pos]] = value;
            player.score += value;
        }
        game.ranking = ranking;
        game.history.push({ ranking: ranking, points: points });
        game.phase = "roundEnd";
        events.push({ type: "roundEnd", ranking: ranking, points: points });
    }

    // Role key for a position in the ranking: translated by the UI.
    function roleOf(game, position) {
        var n = playerCount(game);
        if (position === 0) return "president";
        if (position === n - 1) return "scum";
        if (n >= 4 && position === 1) return "vicePresident";
        if (n >= 4 && position === n - 2) return "viceScum";
        return "neutral";
    }

    // Overall standings: [{ player, score }] by descending score (turn order on a tie).
    function standings(game) {
        var list = [];
        for (var i = 0; i < game.players.length; i++) list.push({ player: i, score: game.players[i].score });
        list.sort(function (a, b) { return b.score - a.score || a.player - b.player; });
        return list;
    }

    return {
        RANK_CODES: RANK_CODES,
        TWO: TWO,
        createRng: createRng,
        createGame: createGame,
        startRound: startRound,
        currentExchange: currentExchange,
        exchangeGive: exchangeGive,
        exchangeReturn: exchangeReturn,
        isLegal: isLegal,
        legalPlays: legalPlays,
        play: play,
        pass: pass,
        topPlay: topPlay,
        countByRank: countByRank,
        cardImage: cardImage,
        roleOf: roleOf,
        standings: standings,
        nextActive: nextActive
    };
})();

if (typeof module !== "undefined") module.exports = PresidentEngine;
