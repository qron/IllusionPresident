"use strict";

// Game board: display and turn sequence (humans, bots, hand-over screens).
// Relies on PresidentEngine (rules), PresidentBots (strategy) and I18n (texts). ES5 only.

var Board = (function (E, Bots, I18n) {
    var t = I18n.t;
    var TOAST_MS = 3000;
    var BOT_DELAYS = { fast: 2000, normal: 3000, slow: 4000 };

    var game = null;
    var cardTheme = "";               // "" (light) or "_dark": suffix of the card image folders
    var refreshMode = "tricks";       // "off" | "tricks": full e-ink refresh at natural pauses
    var FLASH_MS = 100;
    var onExit = null;                // callback back to the configuration screen
    var botDelay = BOT_DELAYS.normal;
    var viewer = -1;                  // human player holding the reader (-1: nobody)
    var recap = [];                   // plays since the last human action
    var selection = null;             // { rank, count } chosen in the hand
    var closed = null;                // last won trick (trickWon event), shown until the next play
    var exchangeInfo = {};            // exchanges to show the giver on their first turn: { gave, received, partner }
    var exchange = null;              // exchange being chosen by a human: { ex, given, picks: { rank: count } }
    var handPage = 0;
    var timer = null;
    var pending = null;               // next scheduled step (paused while a dialog is open)
    var toastTimer = null;

    // --- Helpers -------------------------------------------------------------------------------

    // Card image: size 2 (hand, x2) or 4 (trick pile, x4), in the current theme.
    function cardSrc(size, name) {
        return "img/cards_x" + size + cardTheme + "/" + name + ".png";
    }

    function esc(text) {
        return $("<div>").text(text).html();
    }

    // Icon followed by a text (buttons, titles); inverted on a black button.
    function iconText(icon, scale, text, inverted) {
        return Icons.html(icon, scale, inverted) + "<span>" + esc(text) + "</span>";
    }

    function name(p) {
        return game.players[p].name;
    }

    function hasHumans() {
        for (var i = 0; i < game.players.length; i++) if (!game.players[i].bot) return true;
        return false;
    }

    function describeCards(count, rank) {
        var label = I18n.rankLabel(rank);
        return count === 1 ? label : "×" + count + " " + label;
    }

    function describeEvent(e) {
        switch (e.type) {
            case "play": return t("eventPlay", { name: name(e.player), cards: describeCards(e.count, e.rank) });
            case "pass": return t(e.forced ? "eventPassForced" : "eventPass", { name: name(e.player) });
            case "out": return e.penalty ? t("eventOutPenalty", { name: name(e.player) })
                : t("eventOut", { name: name(e.player), place: e.place });
            case "trickWon": return trickWonText(e);
            case "roundEnd": return t("eventRoundEnd", { n: game.round });
            case "roundStart": return t("eventRoundStart", { n: e.round, name: name(e.player) });
        }
        return "";
    }

    var WON_KEYS = { two: "wonTwo", fullSet: "wonFullSet", cumulativeSet: "wonCumulativeSet", allPassed: "wonAllPassed" };

    function trickWonText(e) {
        var rank = e.closing.length ? I18n.rankLabel(e.closing[0].rank) : "";
        return t(WON_KEYS[e.reason] || "wonAllPassed", { name: name(e.player), rank: rank });
    }

    // Remember the last won trick, to show it until the next play.
    function absorb(events) {
        for (var i = 0; i < events.length; i++) {
            if (events[i].type === "play") closed = null;
            if (events[i].type === "trickWon") closed = events[i];
        }
    }

    // E-ink screens only redraw what changes, and traces of previous states build up (ghosting).
    // A 100 ms full-screen flash of the opposite colour (white in the dark theme, black in the light one)
    // makes the Kindle redraw the whole screen. Done at natural pauses: a won trick, a new round,
    // the board coming back after a hand-over.
    function refreshScreen() {
        if (refreshMode === "off") return;
        var flash = $("#flash").removeClass("hidden");
        setTimeout(function () { flash.addClass("hidden"); }, FLASH_MS);
    }

    function hasPause(events) {
        if (!events) return false;
        for (var i = 0; i < events.length; i++) {
            if (events[i].type === "trickWon" || events[i].type === "roundEnd") return true;
        }
        return false;
    }

    function schedule(fn, ms) {
        clearTimeout(timer);
        pending = fn;
        timer = setTimeout(function () {
            pending = null;
            fn();
        }, ms);
    }

    function pause() {
        clearTimeout(timer);
    }

    function resume() {
        if (pending) schedule(pending, botDelay);
    }

    function toast(lines) {
        if (!lines.length) return;
        var el = $("#toast");
        el.html(lines.map(esc).join("<br>")).removeClass("hidden");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.addClass("hidden"); }, TOAST_MS);
    }

    // --- Board rendering -----------------------------------------------------------------------

    function render() {
        $("#round-label").text(t("round", { n: game.round }));
        $("#btn-end").html(iconText("back", 2, t("endGame")));
        renderPlayers();
        renderPile();
        renderHand();
    }

    function renderPlayers() {
        var html = "";
        var trick = game.trick;
        for (var i = 0; i < game.players.length; i++) {
            var pl = game.players[i];
            // Role from the previous round (none in the first round).
            var role = game.ranking ? E.roleOf(game, game.ranking.indexOf(i)) : "";
            // Badge: the place and the role it gives for the next round once out, a pass icon after passing.
            var badge = "";
            if (pl.out) {
                var place = game.finishOrder.indexOf(i);
                badge = place !== -1 ? Icons.html(E.roleOf(game, place), 2) + "<span class='pplace'>" + (place + 1) + "</span>"
                    : Icons.html("scum", 2);     // ended on a 2: Scum whatever the order
            } else if (trick.passed[i]) {
                badge = Icons.html("pass", 2);
            }
            html += "<div class='pbox'>" +
                "<div class='pname" + (i === viewer ? " me" : "") + "'>" + esc(pl.name) + "</div>" +
                "<div class='prole'>" + (role ? iconText(role, 2, t("role." + role)) : "") + "</div>" +
                "<div class='pcount'>" + (pl.out ? esc(t("playerOut")) : iconText("card", 2, String(pl.hand.length))) + "</div>" +
                (badge ? "<div class='pbadge'>" + badge + "</div>" : "") +
                "</div>";
        }
        $("#players").html(html);
    }

    var PILE_CARD_WIDTH = 232;        // x4 sprites (56 x 80 cards + 2 px shadow)

    function stackHtml(cards) {
        var step = cards.length <= 4 ? 60 : (cards.length <= 6 ? 44 : 32);
        var width = PILE_CARD_WIDTH + step * (cards.length - 1);
        var html = "<div class='stack' style='width:" + width + "px'>";
        for (var i = 0; i < cards.length; i++) {
            html += "<img src='" + cardSrc(4, E.cardImage(cards[i])) + "' style='left:" + (i * step) + "px'>";
        }
        if (cards.length > 1) html += "<div class='badge'>×" + cards.length + "</div>";
        return html + "</div>";
    }

    function renderPile() {
        var top = E.topPlay(game);
        if (exchange) {
            $("#pile-cards").html(stackHtml(exchange.given));
            $("#pile-by").text(t("receivedFrom", { name: name(exchange.ex.giver) }));
            $("#pile-hint").text(t("chooseGiveBack", { n: exchange.ex.count, name: name(exchange.ex.giver) }));
            return;
        }
        if (top) {
            $("#pile-cards").html(stackHtml(top.cards));
            $("#pile-by").text(t("by", { name: name(top.player) }));
        } else if (closed && closed.closing.length) {
            // Trick just won: show what closed it (a whole cumulative set included).
            var cards = [];
            for (var i = 0; i < closed.closing.length; i++) cards = cards.concat(closed.closing[i].cards);
            $("#pile-cards").html(stackHtml(cards));
            $("#pile-by").text(trickWonText(closed));
        } else {
            $("#pile-cards").html("");
            $("#pile-by").text("");
        }
        $("#pile-hint").text(hint());
    }

    function hint() {
        var p = game.turn;
        var top = E.topPlay(game);
        var you = p === viewer;
        if (!top) return you ? t("hintYouOpen") : t("hintOpens", { name: name(p) });
        if (game.trick.forced === p) {
            return t(you ? "hintForcedYou" : "hintForced", { cards: describeCards(top.count, top.rank) });
        }
        return you ? t("hintYouBeat", { count: top.count, rank: I18n.rankLabel(top.rank) }) : t("hintTurnOf", { name: name(p) });
    }

    // Hand piles: one per rank, [{ rank, count, card }].
    function handPiles() {
        var hand = game.players[viewer].hand;
        var piles = [];
        for (var i = 0; i < hand.length; i++) {
            var last = piles[piles.length - 1];
            if (last && last.rank === hand[i].rank) last.count++;
            else piles.push({ rank: hand[i].rank, count: 1, card: hand[i] });
        }
        return piles;
    }

    // Split into pages of Layout.handSlots slots (8 on a Paperwhite 3); a card back acts as "previous" / "next".
    function paginate(total) {
        var pages = [];
        var i = 0;
        while (i < total) {
            var first = pages.length === 0;
            var room = Layout.handSlots - (first ? 0 : 1);
            var take = total - i <= room ? total - i : room - 1;
            pages.push({ start: i, count: take, prev: !first, next: i + take < total });
            i += take;
        }
        return pages;
    }

    function picked() {
        var total = 0;
        for (var r in exchange.picks) total += exchange.picks[r];
        return total;
    }

    function renderHand() {
        var showHand = viewer !== -1 && (exchange ? viewer === exchange.ex.receiver : viewer === game.turn && game.phase === "play");
        $("#hand-area").toggleClass("hidden", !showHand);
        if (!showHand) return;

        var piles = handPiles();
        var legal = exchange ? [] : E.legalPlays(game, viewer);
        var pages = paginate(piles.length);
        if (handPage >= pages.length) handPage = pages.length - 1;
        var page = pages[handPage];
        var html = "";
        if (page.prev) html += "<div class='slot nav' data-nav='-1'><img src='" + cardSrc(2, "back") + "'></div>";
        for (var k = page.start; k < page.start + page.count; k++) {
            var pile = piles[k];
            var playable = !!exchange;
            for (var l = 0; l < legal.length; l++) if (legal[l].rank === pile.rank) playable = true;
            var selected = exchange ? exchange.picks[pile.rank] > 0 : selection && selection.rank === pile.rank;
            var selCount = exchange ? exchange.picks[pile.rank] : (selection ? selection.count : 0);
            html += "<div class='slot" + (playable ? "" : " dim") + (selected ? " selected" : "") + "' data-rank='" + pile.rank + "'>" +
                "<img src='" + cardSrc(2, E.cardImage(pile.card)) + "'>" +
                (pile.count > 1 ? "<div class='badge'>×" + pile.count + "</div>" : "") +
                (selected && (exchange || selCount < pile.count) ? "<div class='badge sel'>" + selCount + "</div>" : "") +
                "</div>";
        }
        if (page.next) html += "<div class='slot nav' data-nav='1'><img src='" + cardSrc(2, "back") + "'></div>";
        $("#hand").html(html);

        if (exchange) {
            $("#btn-play").html(iconText("exchange", 3, t("giveBack"), true)).toggleClass("disabled", picked() !== exchange.ex.count);
            $("#btn-pass").addClass("hidden");
            return;
        }
        $("#btn-play").html(iconText("play", 3, t("play"), true)).toggleClass("disabled", !(selection && E.isLegal(game, viewer, selection.rank, selection.count)));
        // Passing is not allowed when opening the trick: the button is hidden rather than greyed out.
        $("#btn-pass").html(iconText("pass", 3, t("pass"))).removeClass("disabled").toggleClass("hidden", !E.topPlay(game));
    }

    // --- Player interactions -------------------------------------------------------------------

    function onSlot(el) {
        if (el.attr("data-nav")) {
            handPage += Number(el.attr("data-nav"));
            renderHand();
            return;
        }
        var rank = Number(el.attr("data-rank"));
        if (exchange) {
            // Each tap adds one card of that rank; past what is possible, the pile goes back to zero.
            var have = E.countByRank(game.players[viewer].hand)[rank];
            var current = exchange.picks[rank] || 0;
            exchange.picks[rank] = current < have && picked() < exchange.ex.count ? current + 1 : 0;
            renderHand();
            return;
        }
        if (el.hasClass("dim")) return;
        if (selection && selection.rank === rank) {
            selection = null;
            renderHand();
            return;
        }
        var top = E.topPlay(game);
        if (top) {
            selection = { rank: rank, count: top.count };
            renderHand();
            return;
        }
        // Opening the trick: choose how many cards to play when there are several.
        var available = E.countByRank(game.players[viewer].hand)[rank];
        if (available === 1) {
            selection = { rank: rank, count: 1 };
            renderHand();
            return;
        }
        var html = "<div class='dialog-title'>" + esc(t("howMany", { rank: I18n.rankLabel(rank) })) + "</div>";
        for (var c = 1; c <= available; c++) {
            html += "<div class='btn choice' data-count='" + c + "' data-rank='" + rank + "'>×" + c + "</div>";
        }
        html += "<div class='btn choice cancel' data-count='0'>" + iconText("close", 2, t("cancel")) + "</div>";
        $("#dialog-box").html(html);
        $("#dialog").removeClass("hidden");
    }

    function onDialogChoice(el) {
        $("#dialog").addClass("hidden");
        var count = Number(el.attr("data-count"));
        if (count > 0) selection = { rank: Number(el.attr("data-rank")), count: count };
        renderHand();
    }

    function onPlay() {
        if (exchange) {
            finishExchange();
            return;
        }
        if (!selection || !E.isLegal(game, viewer, selection.rank, selection.count)) return;
        var choice = selection;
        selection = null;
        humanActed(E.play(game, viewer, choice.rank, choice.count));
    }

    function onPass() {
        if (!E.topPlay(game)) return;
        selection = null;
        humanActed(E.pass(game, viewer));
    }

    function humanActed(events) {
        recap = [];
        absorb(events);
        record(events);
        nextTurn(events);
    }

    function record(events) {
        for (var i = 0; i < events.length; i++) recap.push(events[i]);
    }

    // --- Turn sequence -------------------------------------------------------------------------

    function nextTurn(lastEvents) {
        if (game.phase === "roundEnd") {
            viewer = -1;
            render();
            toast(lastEvents.map(describeEvent));
            refreshScreen();
            schedule(startRound, Math.max(botDelay, TOAST_MS));
            return;
        }
        var p = game.turn;
        if (game.players[p].bot) {
            // Bot turn: the board stays visible, with no hand at all.
            viewer = -1;
            render();
            if (lastEvents) toast(lastEvents.map(describeEvent));
            if (hasPause(lastEvents)) refreshScreen();
            schedule(botTurn, botDelay);
            return;
        }
        if (p === viewer) {
            // The same player goes on (they won the trick): no need to hand the reader over.
            render();
            if (lastEvents) toast(lastEvents.map(describeEvent));
            if (hasPause(lastEvents)) refreshScreen();
            return;
        }
        showTransition(p);
    }

    function botTurn() {
        var p = game.turn;
        var choice = Bots.choosePlay(game, p);
        var events = choice ? E.play(game, p, choice.rank, choice.count) : E.pass(game, p);
        absorb(events);
        record(events);
        nextTurn(events);
    }

    function showTransition(p, subtitle) {
        Layout.apply();
        viewer = -1;
        $("#screen-game").addClass("hidden");
        // Current trick only: ignore everything before the last won trick.
        var from = 0;
        for (var j = 0; j < recap.length; j++) if (recap[j].type === "trickWon") from = j + 1;
        var lines = [];
        for (var i = from; i < recap.length; i++) {
            // Do not remind the player of what they played themselves.
            if (recap[i].player === p && (recap[i].type === "play" || recap[i].type === "pass")) continue;
            lines.push(describeEvent(recap[i]));
        }
        $("#transition-title").text(t("passReader", { name: name(p) }));
        if (subtitle) lines = [subtitle];
        $("#transition-recap").html(lines.length ? lines.map(esc).join("<br>") : "");
        $("#transition-ok").html(iconText("confirm", 3, t("myTurn"), true));
        $("#screen-transition").removeClass("hidden").attr("data-player", p);
    }

    function onTransitionOk() {
        var p = Number($("#screen-transition").attr("data-player"));
        $("#screen-transition").addClass("hidden");
        $("#screen-game").removeClass("hidden");
        viewer = p;
        selection = null;
        handPage = 0;
        render();
        refreshScreen();
        if (!exchange && exchangeInfo[p]) showExchangeInfo(p);
    }

    function cardsHtml(cards) {
        var html = "";
        for (var i = 0; i < cards.length; i++) html += "<img src='" + cardSrc(2, E.cardImage(cards[i])) + "'>";
        return html;
    }

    function showExchangeInfo(p) {
        var info = exchangeInfo[p];
        delete exchangeInfo[p];
        $("#dialog-box").html("<div class='dialog-title'>" + iconText("exchange", 3, t("exchangeWith", { name: name(info.partner) })) + "</div>" +
            "<div class='exchange-row'><div>" + esc(t("youGave")) + "</div>" + cardsHtml(info.gave) + "</div>" +
            "<div class='exchange-row'><div>" + esc(t("youReceived")) + "</div>" + cardsHtml(info.received) + "</div>" +
            "<div class='btn closebtn'>" + iconText("confirm", 2, t("ok")) + "</div>");
        $("#dialog").removeClass("hidden");
    }

    // --- Rounds --------------------------------------------------------------------------------

    function startRound() {
        E.startRound(game);
        recap = [];
        closed = null;
        exchangeInfo = {};
        exchange = null;
        viewer = -1;
        nextExchange();
    }

    // Exchanges in order (President, then Vice-President): the giver gives their best cards,
    // the receiver gives back cards of their choice (a bot chooses alone, a human on the board).
    function nextExchange() {
        while (game.phase === "exchange") {
            var ex = E.currentExchange(game);
            var given = E.exchangeGive(game);
            if (!game.players[ex.receiver].bot) {
                exchange = { ex: ex, given: given, picks: {} };
                showTransition(ex.receiver, t("exchangeSubtitle", { name: name(ex.giver) }));
                return;
            }
            var returned = E.exchangeReturn(game, Bots.chooseReturn(game, ex.receiver, ex.count));
            noteGiver(ex, given, returned);
        }
        beginPlay();
    }

    function finishExchange() {
        if (picked() !== exchange.ex.count) return;
        // Cards given back: for each chosen rank, the first cards of that rank.
        var hand = game.players[exchange.ex.receiver].hand;
        var ids = [];
        var taken = {};
        for (var i = 0; i < hand.length; i++) {
            var r = hand[i].rank;
            if ((taken[r] || 0) < (exchange.picks[r] || 0)) {
                ids.push(hand[i].id);
                taken[r] = (taken[r] || 0) + 1;
            }
        }
        var ex = exchange.ex;
        var returned = E.exchangeReturn(game, ids);
        noteGiver(ex, exchange.given, returned);
        exchange = null;
        nextExchange();
    }

    // A human giver sees what they gave and received at the start of their first turn.
    function noteGiver(ex, given, returned) {
        if (!game.players[ex.giver].bot) exchangeInfo[ex.giver] = { gave: given, received: returned, partner: ex.receiver };
    }

    function beginPlay() {
        recap = [{ type: "roundStart", round: game.round, player: game.turn }];
        viewer = -1;
        var p = game.turn;
        if (game.players[p].bot) {
            $("#screen-transition").addClass("hidden");
            $("#screen-game").removeClass("hidden");
            render();
            toast(recap.map(describeEvent));
            refreshScreen();
            schedule(botTurn, botDelay);
        } else {
            showTransition(p);
        }
    }

    // --- End of game ---------------------------------------------------------------------------

    function askEnd() {
        pause();
        $("#dialog-box").html("<div class='dialog-title'>" + esc(t("endConfirm")) + "</div>" +
            "<div class='btn choice' data-end='yes'>" + iconText("confirm", 2, t("yes")) + "</div>" +
            "<div class='btn choice' data-end='no'>" + iconText("close", 2, t("no")) + "</div>");
        $("#dialog").removeClass("hidden");
    }

    function showScores() {
        clearTimeout(timer);
        pending = null;
        clearTimeout(toastTimer);
        var list = E.standings(game);
        var html = "";
        for (var i = 0; i < list.length; i++) {
            html += "<div class='score-row'><span class='score-name'>" + (i + 1) + ". " + esc(name(list[i].player)) +
                "</span><span class='score-pts'>" + esc(t("points", { n: list[i].score })) + "</span></div>";
        }
        $("#scores-title").html(iconText("trophy", 3, t("scores")));
        $("#scores").html(html);
        $("#scores-note").text(t("roundsCounted", { n: game.history.length, current: game.phase !== "roundEnd" }));
        $("#scores-close").html(iconText("back", 3, t("close"), true));
        $(".screen").addClass("hidden");
        $("#screen-scores").removeClass("hidden");
    }

    // --- Startup -------------------------------------------------------------------------------

    $(document).on("click", "#hand .slot", function () { onSlot($(this)); });
    $(document).on("click", "#btn-play", function () { if (!$(this).hasClass("disabled")) onPlay(); });
    $(document).on("click", "#btn-pass", function () { if (!$(this).hasClass("disabled")) onPass(); });
    $(document).on("click", "#btn-end", askEnd);
    $(document).on("click", "#transition-ok", onTransitionOk);
    $(document).on("click", "#scores-close", function () {
        $("#screen-scores").addClass("hidden");
        if (onExit) onExit();
    });
    $(document).on("click", "#dialog-box .choice", function () {
        var el = $(this);
        if (el.attr("data-end")) {
            $("#dialog").addClass("hidden");
            if (el.attr("data-end") === "yes") showScores();
            else resume();
            return;
        }
        onDialogChoice(el);
    });

    // order: [{ name, bot }] in turn order; settings: configuration screen settings.
    function start(order, settings, exitCallback) {
        Layout.apply();
        onExit = exitCallback;
        botDelay = BOT_DELAYS[settings.speed] || BOT_DELAYS.normal;
        cardTheme = settings.theme === "dark" ? "_dark" : "";
        refreshMode = settings.refresh === "off" ? "off" : "tricks";
        game = E.createGame(order, { decks: settings.decks, rules: settings.rules });
        viewer = -1;
        selection = null;
        $(".screen").addClass("hidden");
        $("#screen-game").removeClass("hidden");
        $("#toast").addClass("hidden");
        $("#dialog").addClass("hidden");
        if (!hasHumans()) $("#hand-area").addClass("hidden");
        startRound();
    }

    return { start: start };
})(PresidentEngine, PresidentBots, I18n);
