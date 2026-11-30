// Rules engine and bot tests, with Node: node tools/test_engine.js
// 1. Targeted scenarios for each rule (hand-made hands).
// 2. Simulation of thousands of bot games, checking invariants after every move.

var assert = require("assert");
var E = require("../app/IllusionPresident/engine.js");
var Bots = require("../app/IllusionPresident/bots.js");

var R = {};
E.RANK_CODES.forEach(function (code, i) { R[code] = i; });

var ALL_RULES = { sameOrNothing: true, cumulativeSet: true, twoClosesTrick: true, fullSetClosesTrick: true, endingOnTwoIsScum: true, queenOfHeartsStarts: false };
var NO_RULES = { sameOrNothing: false, cumulativeSet: false, twoClosesTrick: false, fullSetClosesTrick: false, endingOnTwoIsScum: false, queenOfHeartsStarts: false };

function rules(overrides) {
    var r = {};
    for (var k in NO_RULES) r[k] = NO_RULES[k];
    for (var o in overrides) r[o] = overrides[o];
    return r;
}

// Sets up a game in progress with given hands: hands = [["7", "7", "2"], …].
var nextId = 1000;
function setup(hands, ruleSet, turn) {
    var players = hands.map(function (_, i) { return { name: "P" + (i + 1), bot: false }; });
    var game = E.createGame(players, { decks: 1, rules: ruleSet, seed: 1 });
    game.round = 1;
    game.phase = "play";
    game.finishOrder = [];
    game.penaltyScums = [];
    game.exchanges = [];
    hands.forEach(function (codes, i) {
        game.players[i].hand = codes.map(function (c) { return { id: nextId++, rank: R[c], suit: "S" }; });
        game.players[i].missing = 0;
    });
    game.trick = { plays: [], lastPlayer: -1, freePassed: {}, passed: {}, forced: -1 };
    game.turn = turn || 0;
    return game;
}

function types(events) {
    return events.map(function (e) { return e.type; });
}

var tests = [];
function test(name, fn) { tests.push({ name: name, fn: fn }); }

// --- Scenarios -----------------------------------------------------------------------------

test("a higher rank is required, with the same number of cards", function () {
    var g = setup([["7", "7", "9"], ["5", "8", "8"], ["K", "K", "3"]], rules({}));
    E.play(g, 0, R["7"], 2);
    assert.ok(!E.isLegal(g, 1, R["5"], 1), "a single card on a pair");
    assert.ok(E.isLegal(g, 1, R["8"], 2));
});

test("without \"or nothing\", playing the same rank is not allowed", function () {
    var g = setup([["7", "9"], ["7", "8"], ["3", "4"]], rules({}));
    E.play(g, 0, R["7"], 1);
    assert.ok(!E.isLegal(g, 1, R["7"], 1));
});

test("\"or nothing\": the next player must play the same rank or pass", function () {
    var g = setup([["7", "Q"], ["7", "K"], ["8", "A"], ["4", "5"]], rules({ sameOrNothing: true }));
    E.play(g, 0, R["7"], 1);
    E.play(g, 1, R["7"], 1);
    assert.strictEqual(g.trick.forced, 2);
    assert.ok(!E.isLegal(g, 2, R["8"], 1), "the forced player cannot go higher");
    E.pass(g, 2);
    assert.strictEqual(g.turn, 3);
    assert.deepStrictEqual(E.legalPlays(g, 3), [], "player 4 has nothing above the 7");
});

test("\"or nothing\": after a forced pass, the next player may go higher or start again", function () {
    var g = setup([["7", "Q"], ["7", "K"], ["4", "A"], ["8", "7"]], rules({ sameOrNothing: true }));
    E.play(g, 0, R["7"], 1);
    E.play(g, 1, R["7"], 1);
    E.pass(g, 2);
    assert.ok(E.isLegal(g, 3, R["8"], 1), "may go higher");
    assert.ok(E.isLegal(g, 3, R["7"], 1), "may start again");
    E.play(g, 3, R["7"], 1);
    assert.strictEqual(g.trick.forced, 0, "started again: the next player is forced");
});

test("\"or nothing\" does not end the trick: the author plays again, then the forced player", function () {
    // A 4, B 4, C passes (forced), A passes: back to B (their 4 is on the pile), then C, free this time.
    var g = setup([["4", "3"], ["4", "K"], ["3", "A"]], rules({ sameOrNothing: true }));
    E.play(g, 0, R["4"], 1);
    E.play(g, 1, R["4"], 1);
    E.pass(g, 2);                     // forced
    var ev = E.pass(g, 0);
    assert.ok(types(ev).indexOf("trickWon") === -1, "the trick is not over");
    assert.strictEqual(g.turn, 1, "B, author of the 4, may play again or pass");
    assert.ok(E.isLegal(g, 1, R["K"], 1), "B may go higher on their own play");
    E.pass(g, 1);
    assert.strictEqual(g.turn, 2, "C now gets a real chance");
    assert.ok(E.isLegal(g, 2, R["A"], 1), "C is no longer forced");
    ev = E.pass(g, 2);
    assert.deepStrictEqual(types(ev), ["pass", "trickWon"]);
    assert.strictEqual(ev[1].player, 1, "B wins the trick with their 4");
});

test("\"or nothing\" with 4 players: the forced player gets the turn back after the author", function () {
    var g = setup([["7", "Q"], ["7", "K"], ["8", "A"], ["4", "5"]], rules({ sameOrNothing: true }));
    E.play(g, 0, R["7"], 1);
    E.play(g, 1, R["7"], 1);
    E.pass(g, 2);            // forced
    E.pass(g, 3);
    E.pass(g, 0);
    assert.strictEqual(g.turn, 1, "back to the author of the 7");
    E.pass(g, 1);
    assert.strictEqual(g.turn, 2, "then to the forced player");
    assert.ok(E.isLegal(g, 2, R["8"], 1));
    var ev = E.pass(g, 2);
    assert.deepStrictEqual(types(ev), ["pass", "trickWon"]);
    assert.strictEqual(ev[1].player, 1);
});

test("the trick ends when everyone else has passed, the winner leads", function () {
    var g = setup([["9", "3"], ["5", "4"], ["6", "4"]], rules({}));
    E.play(g, 0, R["9"], 1);
    E.pass(g, 1);
    var ev = E.pass(g, 2);
    assert.deepStrictEqual(types(ev), ["pass", "trickWon"]);
    assert.strictEqual(g.turn, 0);
    assert.strictEqual(g.trick.plays.length, 0);
});

test("a player may pass then play again in the same trick", function () {
    var g = setup([["5", "3"], ["6", "9"], ["8", "4"]], rules({}));
    E.play(g, 0, R["5"], 1);
    E.pass(g, 1);
    E.play(g, 2, R["8"], 1);
    assert.strictEqual(g.turn, 0);
    E.pass(g, 0);
    assert.strictEqual(g.turn, 1, "the player who passed may answer the new play");
    assert.ok(E.isLegal(g, 1, R["9"], 1));
});

test("without \"or nothing\", a 2 always closes the trick at once (implicit rule)", function () {
    var g = setup([["2", "3"], ["A", "4"], ["K", "5"]], rules({}));
    var ev = E.play(g, 0, R["2"], 1);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"], "nobody can answer a 2: the trick closes at once");
    assert.strictEqual(ev[1].reason, "two");
});

test("with \"or nothing\" and the rule off, a 2 can be answered by a 2", function () {
    var g = setup([["2", "3"], ["2", "4"], ["K", "5"]], rules({ sameOrNothing: true, twoClosesTrick: false }));
    var ev = E.play(g, 0, R["2"], 1);
    assert.deepStrictEqual(types(ev), ["play"], "the trick goes on");
    assert.ok(E.isLegal(g, 1, R["2"], 1), "B may answer with a 2");
});

test("a 2 closes the trick", function () {
    var g = setup([["2", "3"], ["A", "4"], ["K", "5"]], rules({ twoClosesTrick: true }));
    var ev = E.play(g, 0, R["2"], 1);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"]);
    assert.strictEqual(g.turn, 0);
});

test("full set (1 deck): 4 cards of a rank close the trick", function () {
    var g = setup([["7", "7", "7", "7", "3"], ["A", "4"]], rules({ fullSetClosesTrick: true }));
    var ev = E.play(g, 0, R["7"], 4);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"]);
    assert.strictEqual(ev[1].reason, "fullSet");
});

test("full set (2 decks): 4 cards are not enough, 8 are needed", function () {
    var g = setup([["7", "7", "7", "7", "8", "8", "8", "8", "8", "8", "8", "8", "3"], ["A", "4"]], rules({ fullSetClosesTrick: true }));
    g.decks = 2;
    var ev = E.play(g, 0, R["7"], 4);
    assert.deepStrictEqual(types(ev), ["play"], "four 7s do not close the trick with 2 decks");
    E.pass(g, 1);
    g = setup([["8", "8", "8", "8", "8", "8", "8", "8", "3"], ["A", "4"]], rules({ fullSetClosesTrick: true }));
    g.decks = 2;
    ev = E.play(g, 0, R["8"], 8);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"]);
});

test("2 players, \"or nothing\": A passes (forced), B plays again, then A gets a real chance", function () {
    var g = setup([["3", "9"], ["3", "K"]], rules({ sameOrNothing: true }));
    E.play(g, 0, R["3"], 1);
    E.play(g, 1, R["3"], 1);
    var ev = E.pass(g, 0);           // forced
    assert.deepStrictEqual(types(ev), ["pass"]);
    assert.strictEqual(g.turn, 1, "B plays again");
    E.pass(g, 1);
    assert.strictEqual(g.turn, 0, "A, free, may play");
    assert.ok(E.isLegal(g, 0, R["9"], 1));
    ev = E.pass(g, 0);
    assert.deepStrictEqual(types(ev), ["pass", "trickWon"]);
    assert.strictEqual(ev[1].player, 1);
});

test("2 players, \"or nothing\" started again: B passes (forced), A plays again", function () {
    var g = setup([["3", "3", "9"], ["3", "K"]], rules({ sameOrNothing: true }));
    E.play(g, 0, R["3"], 1);
    E.play(g, 1, R["3"], 1);
    E.play(g, 0, R["3"], 1);   // A starts again
    E.pass(g, 1);              // B forced
    assert.strictEqual(g.turn, 0, "A plays again");
    E.pass(g, 0);
    assert.strictEqual(g.turn, 1, "B gets a real chance");
    var ev = E.pass(g, 1);
    assert.deepStrictEqual(types(ev), ["pass", "trickWon"]);
    assert.strictEqual(ev[1].player, 0);
});

test("cumulative set (1 deck): two pairs of a rank in a row close the trick", function () {
    var g = setup([["7", "7", "3"], ["7", "7", "4"], ["A", "A", "5"]], rules({ sameOrNothing: true, cumulativeSet: true }));
    E.play(g, 0, R["7"], 2);
    var ev = E.play(g, 1, R["7"], 2);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"]);
    assert.strictEqual(ev[1].reason, "cumulativeSet");
    assert.strictEqual(ev[1].closing.length, 2, "both pairs of the set");
    assert.strictEqual(g.turn, 1);
});

test("cumulative set (2 decks, 4 players): all eight 3s in four pairs", function () {
    var g = setup([["3", "3", "9"], ["3", "3", "K"], ["3", "3", "Q"], ["3", "3", "J"]], rules({ sameOrNothing: true, cumulativeSet: true }));
    g.decks = 2;
    E.play(g, 0, R["3"], 2);
    assert.deepStrictEqual(types(E.play(g, 1, R["3"], 2)), ["play"], "4 cards are not enough with 2 decks");
    assert.deepStrictEqual(types(E.play(g, 2, R["3"], 2)), ["play"]);
    var ev = E.play(g, 3, R["3"], 2);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"], "all 8 are out: D closes the trick");
    assert.strictEqual(ev[1].player, 3);
});

test("cumulative set (1 deck, 3 players): A completes the set on their own play", function () {
    // A 4, B 4, C passes forced (only 3s), A 4, B passes forced, C passes, A 4: full set.
    var g = setup([["4", "4", "4", "8"], ["4", "3"], ["3", "3"]], rules({ sameOrNothing: true, cumulativeSet: true }));
    E.play(g, 0, R["4"], 1);
    E.play(g, 1, R["4"], 1);
    E.pass(g, 2);
    assert.strictEqual(g.turn, 0);
    E.play(g, 0, R["4"], 1);
    assert.strictEqual(g.trick.forced, 1);
    E.pass(g, 1);
    E.pass(g, 2);
    assert.strictEqual(g.turn, 0, "back to A, author of the last 4");
    var ev = E.play(g, 0, R["4"], 1);
    assert.deepStrictEqual(types(ev), ["play", "trickWon"]);
    assert.strictEqual(ev[1].reason, "cumulativeSet");
});

test("cumulative set ignored when \"or nothing\" is off", function () {
    var g = E.createGame([{ name: "a" }, { name: "b" }], { decks: 1, rules: { cumulativeSet: true } });
    assert.strictEqual(g.rules.cumulativeSet, false);
});

test("player out: the next trick is led by the next player still in", function () {
    var g = setup([["9"], ["5", "4"], ["6", "4"]], rules({}));
    var ev = E.play(g, 0, R["9"], 1);
    assert.ok(types(ev).indexOf("out") !== -1);
    E.pass(g, 1);
    ev = E.pass(g, 2);
    assert.strictEqual(ev[ev.length - 1].type, "trickWon");
    assert.strictEqual(g.turn, 1);
});

test("\"or nothing\": the obligation skips a player who is out", function () {
    var g = setup([["7", "Q"], ["7"], ["5", "3"], ["7", "K"]], rules({ sameOrNothing: true }));
    g.players[2].out = true;   // player 3 is already out
    g.finishOrder = [2];
    g.players[2].hand = [];
    E.play(g, 0, R["7"], 1);
    E.play(g, 1, R["7"], 1);   // player 2 goes out too
    assert.strictEqual(g.trick.forced, 3);
});

test("ending on a 2: automatic Scum, the following players move up", function () {
    var g = setup([["2"], ["3", "4"], ["5", "6"], ["7", "8"]], rules({ endingOnTwoIsScum: true }));
    E.play(g, 0, R["2"], 1);
    assert.deepStrictEqual(g.penaltyScums, [0]);
    // Finish the round: player 2 (leads), then 3, 4 is left.
    while (g.phase === "play") {
        var p = g.turn;
        var choice = Bots.choosePlay(g, p);
        if (choice) E.play(g, p, choice.rank, choice.count); else E.pass(g, p);
    }
    var ranking = g.ranking;
    assert.strictEqual(ranking[3], 0, "the penalty Scum is last");
    var pts = g.history[0].points;
    assert.strictEqual(pts[0], 0);
    assert.strictEqual(pts[ranking[0]], 3);
    assert.strictEqual(pts[ranking[1]], 2);
    assert.strictEqual(pts[ranking[2]], 1);
});

test("several penalty Scums: the first one is last in the ranking", function () {
    var g = setup([["2"], ["3", "4"], ["2", "9"], ["5", "6"], ["9", "8"]], rules({ endingOnTwoIsScum: true, twoClosesTrick: true }));
    E.play(g, 0, R["2"], 1);          // penalty #1; the 2 closes the trick, player 2 leads
    E.play(g, 1, R["3"], 1);
    E.play(g, 2, R["9"], 1);
    E.pass(g, 3);
    E.pass(g, 4);
    E.pass(g, 1);
    E.play(g, 2, R["2"], 1);          // penalty #2
    while (g.phase === "play") {
        var p = g.turn;
        var c = Bots.choosePlay(g, p);
        if (c) E.play(g, p, c.rank, c.count); else E.pass(g, p);
    }
    assert.strictEqual(g.ranking[4], 0, "first penalty = Scum");
    assert.strictEqual(g.ranking[3], 2, "second penalty = Vice-Scum");
});

test("score: penalty for missing cards, never negative", function () {
    var g = E.createGame([{ name: "a" }, { name: "b" }, { name: "c" }, { name: "d" }, { name: "e" }], { decks: 1, rules: rules({}), seed: 7 });
    E.startRound(g);
    // 52 cards for 5: 11 cards for 2 players, 10 for 3 players.
    var missing = g.players.map(function (p) { return p.missing; }).sort();
    assert.deepStrictEqual(missing, [0, 0, 1, 1, 1]);
    while (g.phase === "play") {
        var p = g.turn;
        var c = Bots.choosePlay(g, p);
        if (c) E.play(g, p, c.rank, c.count); else E.pass(g, p);
    }
    var pts = g.history[0].points;
    g.ranking.forEach(function (player, pos) {
        assert.strictEqual(pts[player], Math.max(0, 5 - (pos + 1) - g.players[player].missing));
    });
});

test("dealing: the dealer serves the next player first", function () {
    var g = E.createGame([{ name: "a" }, { name: "b" }, { name: "c" }], { decks: 1, rules: rules({}), seed: 3 });
    E.startRound(g);
    assert.strictEqual(g.dealer, 0);
    // 52 = 18 + 17 + 17: players 2 and 3 (served first) get 18 and 17, the dealer 17.
    assert.strictEqual(g.players[1].hand.length, 18);
    assert.strictEqual(g.players[0].hand.length, 17);
});

test("queen of hearts: whoever holds the most starts (2 decks)", function () {
    var g = E.createGame([{ name: "a" }, { name: "b" }, { name: "c" }], { decks: 2, rules: rules({ queenOfHeartsStarts: true }), seed: 11 });
    E.startRound(g);
    var counts = g.players.map(function (p) {
        return p.hand.filter(function (c) { return c.rank === R["Q"] && c.suit === "H"; }).length;
    });
    var max = Math.max.apply(null, counts);
    assert.strictEqual(counts[g.firstPlayer], max);
    assert.strictEqual(g.turn, g.firstPlayer);
});

test("following rounds: exchanges, and the Scum starts", function () {
    var g = E.createGame([{ name: "a" }, { name: "b" }, { name: "c" }, { name: "d" }], { decks: 1, rules: rules({}), seed: 5 });
    E.startRound(g);
    while (g.phase === "play") {
        var p = g.turn;
        var c = Bots.choosePlay(g, p);
        if (c) E.play(g, p, c.rank, c.count); else E.pass(g, p);
    }
    var ranking = g.ranking;
    E.startRound(g);
    assert.strictEqual(g.phase, "exchange");
    assert.strictEqual(g.dealer, ranking[3]);
    assert.strictEqual(g.firstPlayer, ranking[3]);
    assert.deepStrictEqual(g.exchanges.map(function (e) { return [e.giver, e.receiver, e.count]; }),
        [[ranking[3], ranking[0], 2], [ranking[2], ranking[1], 1]]);
    var giverBest = g.players[ranking[3]].hand.slice(-2);
    var given = E.exchangeGive(g);
    assert.deepStrictEqual(given, giverBest, "the Scum gives their 2 best cards");
    E.exchangeReturn(g, Bots.chooseReturn(g, ranking[0], 2));
    E.exchangeGive(g);
    E.exchangeReturn(g, Bots.chooseReturn(g, ranking[1], 1));
    assert.strictEqual(g.phase, "play");
    assert.strictEqual(g.players[ranking[3]].hand.length + g.players[ranking[0]].hand.length, 26);
});

test("3 players: a single exchange of 2 cards", function () {
    var g = E.createGame([{ name: "a" }, { name: "b" }, { name: "c" }], { decks: 1, rules: rules({}), seed: 9 });
    E.startRound(g);
    while (g.phase === "play") {
        var p = g.turn;
        var c = Bots.choosePlay(g, p);
        if (c) E.play(g, p, c.rank, c.count); else E.pass(g, p);
    }
    E.startRound(g);
    assert.strictEqual(g.exchanges.length, 1);
    assert.strictEqual(g.exchanges[0].count, 2);
});

// --- Simulation -----------------------------------------------------------------------------

function totalCards(g) {
    var n = 0;
    g.players.forEach(function (p) { n += p.hand.length; });
    return n;
}

test("simulation: 3000 bot games, random configurations", function () {
    var rng = E.createRng(2024);
    var stats = { games: 0, rounds: 0, actions: 0, penalties: 0 };
    for (var gi = 0; gi < 3000; gi++) {
        var n = 2 + Math.floor(rng() * 9);
        var decks = rng() < 0.5 ? 1 : 2;
        var ruleSet = {};
        Object.keys(ALL_RULES).forEach(function (k) { ruleSet[k] = rng() < 0.6; });
        var players = [];
        for (var i = 0; i < n; i++) players.push({ name: "B" + i, bot: true });
        var g = E.createGame(players, { decks: decks, rules: ruleSet, seed: gi });
        var rounds = 1 + Math.floor(rng() * 4);
        for (var r = 0; r < rounds; r++) {
            E.startRound(g);
            assert.strictEqual(totalCards(g), decks * 52, "every card is dealt");
            while (g.phase === "exchange") {
                var ex = E.currentExchange(g);
                E.exchangeGive(g);
                E.exchangeReturn(g, Bots.chooseReturn(g, ex.receiver, ex.count));
            }
            assert.strictEqual(totalCards(g), decks * 52, "exchanges keep every card");
            var guard = 0, played = 0;
            while (g.phase === "play") {
                if (++guard > 5000) throw new Error("infinite loop (game " + gi + ")");
                var p = g.turn;
                assert.ok(!g.players[p].out, "the player whose turn it is is still in");
                var choice = Bots.choosePlay(g, p);
                var events;
                if (choice) {
                    assert.ok(E.isLegal(g, p, choice.rank, choice.count), "the bot plays a legal move");
                    events = E.play(g, p, choice.rank, choice.count);
                    played += choice.count;
                } else {
                    assert.ok(E.topPlay(g), "the player leading the trick does not pass");
                    events = E.pass(g, p);
                }
                stats.actions++;
                events.forEach(function (e) { if (e.type === "out" && e.penalty) stats.penalties++; });
            }
            assert.strictEqual(g.phase, "roundEnd");
            var ranking = g.ranking.slice().sort(function (a, b) { return a - b; });
            assert.deepStrictEqual(ranking, players.map(function (_, k) { return k; }), "complete ranking");
            var pts = g.history[g.history.length - 1].points;
            pts.forEach(function (v) { assert.ok(v >= 0 && v <= n - 1, "points between 0 and n-1"); });
            assert.strictEqual(played + totalCards(g), decks * 52, "cards played + cards left");
            stats.rounds++;
        }
        var sum = 0;
        g.players.forEach(function (pl) { sum += pl.score; });
        var expected = 0;
        g.history.forEach(function (h) { h.points.forEach(function (v) { expected += v; }); });
        assert.strictEqual(sum, expected, "scores = sum of round points");
        stats.games++;
    }
    console.log("   " + stats.games + " games, " + stats.rounds + " rounds, " + stats.actions + " actions, " + stats.penalties + " penalty Scums");
});

// --- Run ------------------------------------------------------------------------------

var failed = 0;
tests.forEach(function (t) {
    try {
        t.fn();
        console.log("ok   " + t.name);
    } catch (e) {
        failed++;
        console.log("FAIL " + t.name + "\n     " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join("\n     ") : e));
    }
});
console.log(failed ? "\n" + failed + " test(s) failed" : "\nAll tests pass");
process.exit(failed ? 1 : 0);
