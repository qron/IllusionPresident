"use strict";

// Adapts the layout to the screen size. style.css is drawn for the Kindle Paperwhite 3
// (1072 x 1390 px usable); on a larger screen, this script stretches what spans the width,
// fits more player boxes and hand slots per row, and spreads the extra height.
// Pixel sizes (cards, icons, buttons) never change, so the pixel art stays sharp.
// At 1072 px wide every value below equals the one in style.css. ES5 only.
// Smaller screens (older Kindles) are not supported: the layout stays at its base size.
//
// On the Paperwhite 3 the height read at startup can be wrong (1448 instead of 1390, the status
// bar not yet taken off): at 1072 px wide the height is ignored, and on larger screens the layout
// is computed again when the window size changes and at each screen change (Layout.apply()).

var Layout = (function () {
    var BASE_W = 1072;
    var BASE_H = 1390;
    var MARGIN = 30;                  // side padding of the screens
    var PBOX_OUTER = 196;             // player box: 188 px + 2 x 4 px border
    var PBOX_GAP = 8;
    var MIN_PER_ROW = 5;              // at most 10 players: never more than 2 rows
    var SLOT = 132;                   // hand slot: 116 px card + 16 px gap
    var PILE_TOP = 356;
    var TOAST_TOP = 780;
    var HAND_TOP = 890;

    var style = document.createElement("style");
    document.getElementsByTagName("head")[0].appendChild(style);
    var current = "";
    var layout = { handSlots: 8, apply: apply };

    function apply() {
        var width = Math.max(window.innerWidth || BASE_W, BASE_W);
        var height = width > BASE_W ? Math.max(window.innerHeight || BASE_H, BASE_H) : BASE_H;
        var extraH = height - BASE_H;
        var shiftX = Math.floor((width - BASE_W) / 2);    // to keep centred blocks centred
        var shiftY = Math.floor(extraH / 2);              // the pile and dialogs move down by half the extra height
        var content = width - 2 * MARGIN;

        // Player boxes: as many per row as fit, widened to fill the row.
        var perRow = Math.max(MIN_PER_ROW, Math.floor((content + PBOX_GAP) / (PBOX_OUTER + PBOX_GAP)));
        var boxWidth = Math.floor((content - (perRow - 1) * PBOX_GAP) / perRow) - 8;

        // Hand: as many slots as fit (style.css centres them).
        layout.handSlots = Math.floor((width - 16) / SLOT);

        var css = [
            ".screen { width: " + width + "px; }",
            ".half { width: " + Math.floor((content - 12) / 2) + "px; }",
            ".name { width: " + Math.floor((content - 28) / 2) + "px; }",
            ".btn.big { left: " + (216 + shiftX) + "px; }",
            "#players { width: " + content + "px; }",
            ".pbox { width: " + boxWidth + "px; }",
            ".pbox:nth-child(5n) { margin-right: " + PBOX_GAP + "px; }",
            ".pbox:nth-child(" + perRow + "n) { margin-right: 0; }",
            "#pile { top: " + (PILE_TOP + shiftY) + "px; width: " + width + "px; }",
            "#toast { left: " + (136 + shiftX) + "px; top: " + (TOAST_TOP + shiftY) + "px; }",
            "#hand-area { top: " + (HAND_TOP + extraH) + "px; width: " + width + "px; }",
            "#transition-title { margin-top: " + (360 + shiftY) + "px; }",
            "#dialog-box { left: " + (136 + shiftX) + "px; top: " + (480 + shiftY) + "px; }",
            "#dialog-box.wide { left: " + (66 + shiftX) + "px; top: " + (200 + shiftY) + "px; }"
        ].join("\n");
        if (css === current) return;
        current = css;
        while (style.firstChild) style.removeChild(style.firstChild);
        style.appendChild(document.createTextNode(css));
    }

    apply();
    window.addEventListener("resize", apply, false);
    return layout;
})();
