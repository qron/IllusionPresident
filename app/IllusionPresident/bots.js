"use strict";

// Bot strategy: simple and predictable, never looks at other players' hands.
// - Open with its lowest rank, playing every card of that rank.
// - Follow with the lowest possible rank, without breaking a pair (or more) if it can.
// - Keep its 2s for the end of the hand.
// - With "ending on a 2 = automatic Scum", get rid of its 2s before the last cards.

var PresidentBots = (function (E) {
    var TWO = E.TWO;

    function nonTwoGroups(counts) {
        var groups = 0;
        for (var r = 0; r < TWO; r++) if (counts[r]) groups++;
        return groups;
    }

    // Returns { rank, count } to play, or null to pass.
    function choosePlay(game, p) {
        var legal = E.legalPlays(game, p);
        if (!legal.length) return null;
        var hand = game.players[p].hand;
        var counts = E.countByRank(hand);
        var top = E.topPlay(game);
        var guardTwos = game.rules.endingOnTwoIsScum && counts[TWO] > 0;

        if (!top) return chooseLead(counts, guardTwos);

        var best = null, bestCost = Infinity;
        for (var i = 0; i < legal.length; i++) {
            var option = legal[i];
            var emptiesHand = option.count === hand.length;
            // Never go out on a 2 when the rule punishes it.
            if (emptiesHand && option.rank === TWO && game.rules.endingOnTwoIsScum) continue;
            var cost = option.rank;
            if (counts[option.rank] > option.count) cost += 4;                // breaks a group
            if (option.rank === TWO) cost += hand.length > 5 ? 30 : 2;        // keep the 2s
            if (guardTwos && option.rank === TWO && nonTwoGroups(counts) <= 1) cost -= 20; // empty the 2s in time
            if (emptiesHand) cost -= 50;                                       // go out as soon as possible
            if (cost < bestCost) {
                best = option;
                bestCost = cost;
            }
        }
        // Too costly (a 2 early in the hand, for instance): better to pass.
        if (!best || bestCost >= 25) return null;
        return { rank: best.rank, count: best.count };
    }

    function chooseLead(counts, guardTwos) {
        // Only 2s and at most one group left: play the 2s first so as not to end on them.
        if (guardTwos && nonTwoGroups(counts) <= 1) return { rank: TWO, count: counts[TWO] };
        for (var r = 0; r < counts.length; r++) {
            if (counts[r] && r !== TWO) return { rank: r, count: counts[r] };
        }
        return { rank: TWO, count: counts[TWO] };
    }

    // Exchange: a receiving bot gives back its lowest cards (ids).
    function chooseReturn(game, p, count) {
        var hand = game.players[p].hand;
        var ids = [];
        for (var i = 0; i < count && i < hand.length; i++) ids.push(hand[i].id);
        return ids;
    }

    return {
        choosePlay: choosePlay,
        chooseReturn: chooseReturn
    };
})(typeof PresidentEngine !== "undefined" ? PresidentEngine : require("./engine.js"));

if (typeof module !== "undefined") module.exports = PresidentBots;
