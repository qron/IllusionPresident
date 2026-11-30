"use strict";

// IllusionPresident: configuration screen, settings and navigation.
// ES5 only (Kindle Mesquite engine): no =>, let/const, class, template literals, Function.bind, Promise.

var t = I18n.t;

// No console on the Kindle: errors are shown at the bottom of the screen.
window.onerror = function (msg, url, line) {
    var box = document.getElementById("errors");
    if (box) {
        box.style.display = "block";
        box.innerHTML += t("error") + ": " + msg + " (line " + line + ")<br>";
    }
    return false;
};

// ---------------------------------------------------------------------------
// Game settings (kept in localStorage)
// ---------------------------------------------------------------------------

var MIN_PLAYERS = 2;
var MAX_PLAYERS = 10;
var MAX_NAME_LENGTH = 10;
var STORAGE_KEY = "illusionPresident.settings";

// Rules in display order; names and help texts come from the dictionaries ("rule.<id>", "rule.<id>.info").
var RULES = [
    { id: "sameOrNothing" },
    { id: "cumulativeSet", parent: "sameOrNothing" },
    { id: "twoClosesTrick", parent: "sameOrNothing" },
    { id: "fullSetClosesTrick" },
    { id: "endingOnTwoIsScum" },
    { id: "queenOfHeartsStarts" }
];
var SPEEDS = ["fast", "normal", "slow"];

function defaultName(index) {
    return t("defaultPlayerName", { n: index + 1 });
}

function defaultSettings() {
    var names = [];
    for (var i = 0; i < MAX_PLAYERS; i++) {
        names.push("");
    }
    return {
        language: I18n.DEFAULT_LANGUAGE,
        theme: "light",
        refresh: "tricks",              // full e-ink refresh at each won trick, new round and hand-over
        players: 4,
        bots: 0,
        // One name per human seat, kept even when the number of players goes down.
        // Empty = default name, shown as a placeholder ("Player 3"): nothing to erase before typing.
        names: names,
        decks: 1,
        speed: "normal",
        rules: {
            sameOrNothing: true,
            cumulativeSet: true,
            twoClosesTrick: true,
            fullSetClosesTrick: true,
            endingOnTwoIsScum: true,
            queenOfHeartsStarts: false
        }
    };
}

function loadSettings() {
    var settings = defaultSettings();
    try {
        var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) {
            // Field by field merge: a setting added later keeps its default value.
            for (var key in settings) {
                if (saved[key] !== undefined && key !== "rules") settings[key] = saved[key];
            }
            if (SPEEDS.indexOf(settings.speed) === -1) settings.speed = "normal";
            if (THEMES.indexOf(settings.theme) === -1) settings.theme = "light";
            if (REFRESH_MODES.indexOf(settings.refresh) === -1) settings.refresh = "tricks";
            var savedRules = saved.rules || {};
            for (var rule in settings.rules) {
                if (savedRules[rule] !== undefined) settings.rules[rule] = savedRules[rule];
            }
        }
    } catch (e) {
        // Unreadable settings: start again from the defaults.
    }
    return settings;
}

function saveSettings() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
        // Storage unavailable: settings simply won't be remembered.
    }
}

var settings = loadSettings();
I18n.setLanguage(settings.language);

function humanCount() {
    return settings.players - settings.bots;
}

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

function showScreen(id) {
    Layout.apply();     // the height read at startup may have been wrong (see layout.js)
    $(".screen").addClass("hidden");
    $("#" + id).removeClass("hidden");
}

function quitApp() {
    try {
        kindle.appmgr.back();
    } catch (e) {
        window.close();
    }
}

// ---------------------------------------------------------------------------
// Configuration screen
// ---------------------------------------------------------------------------

// Fixed texts of the page: every element with data-i18n="key".
function applyStaticTexts() {
    $("[data-i18n]").each(function () {
        $(this).text(t($(this).attr("data-i18n"), { n: $(this).attr("data-n") }));
    });
}

var THEMES = ["light", "dark"];
var REFRESH_MODES = ["tricks", "off"];

function applyTheme() {
    $("body").toggleClass("theme-dark", settings.theme === "dark");
    Icons.apply();      // icons have a black and a white version
}

function esc(text) {
    return $("<div>").text(text).html();
}

// Icon followed by a text (buttons, titles); the text is escaped.
function iconText(icon, scale, text, inverted) {
    return Icons.html(icon, scale, inverted) + "<span>" + esc(text) + "</span>";
}

function choiceButton(setting, value, label, active, icon) {
    return "<div class='btn setting-choice" + (active ? " dark" : "") + "' data-setting='" + setting +
        "' data-value='" + value + "'>" + (icon ? iconText(icon, 2, label, active) : esc(label)) + "</div>";
}

// Settings dialog: language and theme. (A native <select> shows up on the Kindle but cannot be used.)
function showSettingsDialog() {
    var html = "<div class='dialog-title'>" + iconText("settings", 3, t("settings")) + "</div>";
    html += "<div class='setting-label'>" + esc(t("language")) + "</div><div class='setting-row'>";
    var list = I18n.languages();
    for (var i = 0; i < list.length; i++) {
        html += choiceButton("language", list[i].code, list[i].name, list[i].code === settings.language);
    }
    html += "</div><div class='setting-label'>" + esc(t("theme")) + "</div><div class='setting-row'>";
    html += choiceButton("theme", "light", t("themeLight"), settings.theme === "light", "sun");
    html += choiceButton("theme", "dark", t("themeDark"), settings.theme === "dark", "moon");
    html += "</div><div class='setting-label'>" + iconText("refresh", 2, t("screenRefresh")) + "</div><div class='setting-row'>";
    html += choiceButton("refresh", "tricks", t("refreshTricks"), settings.refresh === "tricks");
    html += choiceButton("refresh", "off", t("refreshOff"), settings.refresh === "off");
    html += "</div><div class='closebtn-row'><div class='btn closebtn'>" + iconText("close", 2, t("close")) + "</div></div>";
    $("#dialog-box").html(html);
    $("#dialog").removeClass("hidden");
}

// A choice applies at once; the dialog stays open (and is redrawn) so the result can be seen.
function onSettingChoice() {
    var setting = $(this).attr("data-setting");
    var value = $(this).attr("data-value");
    if (setting === "language") {
        settings.language = value;
        I18n.setLanguage(value);
        applyStaticTexts();
    } else if (setting === "theme") {
        settings.theme = value;
        applyTheme();
    } else if (setting === "refresh") {
        settings.refresh = value;
    }
    saveSettings();
    renderConfig();
    showSettingsDialog();
}

function renderConfig() {
    $("#players-value").text(settings.players);
    $("#bots-value").text(settings.bots);
    $("#players-minus").toggleClass("disabled", settings.players <= MIN_PLAYERS);
    $("#players-plus").toggleClass("disabled", settings.players >= MAX_PLAYERS);
    $("#bots-minus").toggleClass("disabled", settings.bots <= 0);
    $("#bots-plus").toggleClass("disabled", settings.bots >= settings.players);

    $("#decks .seg").each(function () {
        $(this).toggleClass("active", Number($(this).attr("data-value")) === settings.decks);
    });
    // Without bots, the bot speed is pointless.
    $("#speed, #speed-label").toggleClass("disabled", settings.bots === 0);
    $("#speed .seg").each(function () {
        $(this).toggleClass("active", $(this).attr("data-value") === settings.speed);
    });

    renderNames();
    renderRules();
}

// Fields are only rebuilt when their number changes, so as not to lose what is being typed.
function renderNames() {
    var count = humanCount();
    var container = $("#names");
    if (container.children().length !== count) {
        var html = "";
        for (var i = 0; i < count; i++) {
            html += "<div class='name'><input type='text' maxlength='" + MAX_NAME_LENGTH + "' data-index='" + i + "'></div>";
        }
        container.html(html);
        container.find("input").each(function () {
            this.value = settings.names[Number($(this).attr("data-index"))];
        });
    }
    container.find("input").each(function () {
        $(this).attr("placeholder", defaultName(Number($(this).attr("data-index"))));
    });
    var note;
    if (count === 0) note = t("noteBotsOnly");
    else if (settings.bots > 0) note = t("noteBotsRandom");
    else note = t("noteNameLength", { n: MAX_NAME_LENGTH });
    $("#names-note").text(note);
}

function renderRules() {
    var html = "";
    for (var i = 0; i < RULES.length; i++) {
        var rule = RULES[i];
        // A sub-rule is only shown when its parent rule is on.
        if (rule.parent && !settings.rules[rule.parent]) continue;
        html += "<div class='rule" + (rule.parent ? " sub" : "") + (settings.rules[rule.id] ? " on" : "") +
            "' data-action='rule' data-rule='" + rule.id + "'>" + (rule.parent ? "<span class='tree'></span>" : "") +
            Icons.html(settings.rules[rule.id] ? "box_on" : "box_off", 3) + esc(t("rule." + rule.id)) +
            "<span class='btn info' data-action='rule-info' data-rule='" + rule.id + "'>" + Icons.html("info", 2) + "</span></div>";
    }
    $("#rules").html(html);
}

function onNameInput() {
    // The Kindle keyboard may suggest a longer word: truncate to be safe.
    if (this.value.length > MAX_NAME_LENGTH) this.value = this.value.substring(0, MAX_NAME_LENGTH);
    settings.names[Number($(this).attr("data-index"))] = this.value;
    saveSettings();
}

function onConfigAction(action, el) {
    switch (action) {
        case "players-":
            if (settings.players > MIN_PLAYERS) settings.players--;
            if (settings.bots > settings.players) settings.bots = settings.players;
            break;
        case "players+":
            if (settings.players < MAX_PLAYERS) settings.players++;
            break;
        case "bots-":
            if (settings.bots > 0) settings.bots--;
            break;
        case "bots+":
            if (settings.bots < settings.players) settings.bots++;
            break;
        case "decks":
            settings.decks = Number(el.attr("data-value"));
            break;
        case "speed":
            if (settings.bots === 0) return;
            settings.speed = el.attr("data-value");
            break;
        case "settings":
            showSettingsDialog();
            return;
        case "rule-info":
            showRuleInfo(el.attr("data-rule"));
            return;
        case "rule":
            var id = el.attr("data-rule");
            settings.rules[id] = !settings.rules[id];
            break;
        case "launch":
            launchGame();
            return;
        default:
            return;
    }
    saveSettings();
    renderConfig();
}

function showRuleInfo(id) {
    var paragraphs = t("rule." + id + ".info");
    var html = "<div class='dialog-title'>" + esc(t("rule." + id)) + "</div><div class='info-text'>";
    for (var k = 0; k < paragraphs.length; k++) html += "<p>" + esc(paragraphs[k]) + "</p>";
    html += "</div><div class='closebtn-row'><div class='btn closebtn'>" + iconText("close", 2, t("close")) + "</div></div>";
    $("#dialog-box").html(html).addClass("wide");
    $("#dialog").removeClass("hidden");
}

// ---------------------------------------------------------------------------
// Starting a game
// ---------------------------------------------------------------------------

// Humans keep their declaration order, each bot is inserted at a random position.
function buildTurnOrder() {
    var order = [];
    var humans = humanCount();
    for (var i = 0; i < humans; i++) {
        var name = $.trim(settings.names[i] || "");
        order.push({ name: name || defaultName(i), bot: false });
    }
    for (var b = 0; b < settings.bots; b++) {
        var position = Math.floor(Math.random() * (order.length + 1));
        order.splice(position, 0, { bot: true });
    }
    // Bots are numbered in turn order.
    var botNumber = 0;
    for (var k = 0; k < order.length; k++) {
        order[k].id = k;
        if (order[k].bot) order[k].name = t("botName", { n: ++botNumber });
    }
    return order;
}

function launchGame() {
    if (settings.players < MIN_PLAYERS) return;
    Board.start(buildTurnOrder(), settings, function () {
        showScreen("screen-config");
    });
}

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------

$(document).on("click", "[data-action]", function (e) {
    var el = $(this);
    var action = el.attr("data-action");
    // The "i" button sits inside the rule row: don't also toggle the rule.
    e.stopPropagation();
    if (el.hasClass("disabled")) return;
    if (action === "quit") quitApp();
    else onConfigAction(action, el);
});

$(document).on("input keyup change", "#names input", onNameInput);
$(document).on("click", "#dialog-box .setting-choice", onSettingChoice);

// Close button shared by the information dialogs.
$(document).on("click", "#dialog-box .closebtn", function () {
    $("#dialog").addClass("hidden");
    $("#dialog-box").removeClass("wide");
});

applyTheme();
applyStaticTexts();
renderConfig();
