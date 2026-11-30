"use strict";

// Interface icons: 16 x 16 pixel art scaled x2 (32 px, next to text) or x3 (48 px, main buttons)
// by tools/make_icons.py. Black icons for the light theme, white ones (folders *_dark) for the dark theme.
// On a black button (inverted), the opposite set is used. ES5 only.

var Icons = (function () {
    function isDark() {
        return (" " + document.body.className + " ").indexOf(" theme-dark ") !== -1;
    }

    // name: icon file; scale: 2 or 3; inverted: true on a button drawn in the opposite colours.
    function html(name, scale, inverted) {
        var white = isDark() !== !!inverted;
        return "<img class='icon icon" + scale + "' src='img/icons_x" + scale + (white ? "_dark" : "") + "/" + name + ".png'>";
    }

    // Static icons of the page: <span data-icon="name" data-scale="2" data-inverted="1">.
    function apply() {
        var spots = document.querySelectorAll("[data-icon]");
        for (var i = 0; i < spots.length; i++) {
            var el = spots[i];
            el.innerHTML = html(el.getAttribute("data-icon"), Number(el.getAttribute("data-scale")) || 2,
                el.getAttribute("data-inverted") === "1");
        }
    }

    return { html: html, apply: apply };
})();
