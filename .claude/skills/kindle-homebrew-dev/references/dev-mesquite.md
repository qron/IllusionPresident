# Developing a Mesquite homebrew (Kindle web app)

Reference examples: **IllusionChess** (github.com/penguins184/IllusionChess) and **IllusionPresident** (President card game, built on the same base).

## Contents
1. Structure and launch
2. config.xml
3. Screen and layout
4. What the engine supports (measured)
5. System behaviours to know about
6. E-ink: rendering and interactions
7. Development and testing method
8. Pitfalls met
9. Graphics and files

## 1. Structure and launch

```
documents/
├── MyApp.sh           scriptlet: installs and launches the app
└── MyApp/             the app: config.xml, index.html, style.css, *.js, img/, assets/
```

The scriptlet (template: `assets/templates/launcher.sh`):
1. copies `/mnt/us/documents/MyApp` to `/var/local/mesquite/MyApp` (`/mnt/us` = the root seen over USB);
2. registers the app in `/var/local/appreg.db` (sqlite3): `handlerIds`, properties `lipcId`, `command` (`/usr/bin/mesquite -l <ID> -c file://<folder>/`), `supportedOrientation`;
3. launches it: `lipc-set-prop com.lab126.appmgrd start app://<ID>`.

**How the app appears in the Kindle library** comes from the scriptlet's header comments: `# Name:` is the title (bold; a long single word gets hyphenated across two lines), `# Author:` the author line, and `# Icon: data:image/png;base64,…` an embedded PNG used as the cover (as KOReader does). A build step can generate the cover and inline it in base64 on that single line.

**The app identifier must not contain a hyphen**: `app.mygame.test.fullscreen`, not `…full-screen`. With a hyphen, the app stayed on "opening…" and the whole application manager froze (restart required).

Deleting an app's files from `documents` does not remove its copy in `/var/local/mesquite` nor its registration: harmless (a few KB), and out of reach from the computer.

## 2. config.xml

Template: `assets/templates/config.xml` (taken from IllusionChess). Useful points:
- `<kindle:asset key="configureSearchBar" value="none" />`: **no toolbar** (home, back, search); only the Kindle status bar stays. `system` shows the toolbar (≈ 160 px at the top).
- `internetRequired` set to `no` for an offline app.
- `LocalStorageQuota`: `localStorage` works and **persists after a restart**.
- Unofficial documentation: kindlemodding.org → "WAFs & Mesquite" (incomplete: many "TODO"s).

## 3. Screen and layout

Measured on a Paperwhite 3, firmware 5.12.4 (measure again on another model with `assets/screen-test.html`, in a test app with and without the toolbar):
- **1 CSS px = 1 screen px**: the page is 1072 px wide (the reported `devicePixelRatio`, 1.79, is not applied).
- **Usable area without the toolbar: 1072 × 1390**; with the toolbar: ~1072 × 1285.
- Dimensions read in JS **at load time** can be wrong (1448 high while the toolbar takes part of it): lay out in CSS (`height: 100%`, absolute positions), do not rely on `innerHeight` at startup.
- `html, body { overflow: hidden; }` removes the scrollbar.
- Physical size: 300 ppi, i.e. ~9 cm wide. A 124 px card is ~1 cm wide.
- **Other models**: most recent Kindles are also 300 ppi (a pixel has the same physical size), only the resolution changes: Paperwhite 5 1236 × 1648; Paperwhite 2024, Oasis 2/3, Colorsoft 1264 × 1680; Scribe 1860 × 2480; Paperwhite 4, Voyage, Oasis 1, Kindle 2022/2024 1072 × 1448 like the PW3. Older ones are smaller and less dense (Paperwhite 1/2 758 × 1024, basic Kindles up to 2019 600 × 800). To support them, keep pixel sizes (pixel art stays sharp) and adapt counts and positions: IllusionPresident's `layout.js` injects a stylesheet computed from the window size, ignores the height at the base width (it can be wrong at startup, see above) and computes again on `resize` and at each screen change. Test each size in Chrome (puppeteer viewport), and compare the base size pixel by pixel with a seeded `Math.random` to make sure it did not move.

## 4. What the engine supports (measured on PW3 5.12.4)

| Supported | Not supported |
|---|---|
| ES5, `JSON`, `forEach`/`map`/`filter`, `Object.keys` | `let`/`const`, `=>`, `class`, template literals |
| old flexbox syntax `display: -webkit-box` | `display: flex`, `display: -webkit-flex` |
| `transform`, `box-shadow`, `position: fixed`, `rem` | unprefixed `border-radius`, `calc()`, `vw` units |
| `classList`, `querySelectorAll`, `localStorage` | `Function.prototype.bind`, `Promise`, `requestAnimationFrame` |
| `click` event (responsive) | touch events (`touchstart`…) |
| `@font-face` with a local file | `image-rendering: pixelated` (images scaled in CSS are smoothed) |
| | native `<select>` (displayed but unusable) |
| jQuery 3.7 (provided by IllusionChess) | do not assume `Math.imul` exists |

**The native drop-down menu (`<select>`) does not work**: it is displayed, but its arrow stays tiny (CSS only resizes the box) and tapping it opens nothing. Use your own dialog instead (a button showing the current value that opens a list of choices), or a segmented selector for 2-3 options.

The Kindle keyboard opens on an `<input type="text">` (on tap or through `focus()`), accepts accents and symbols, respects `maxlength` (its suggestions may show more text than the limit: truncate in JS too), and closes when tapping elsewhere. It covers the bottom of the screen and the page does not scroll: place fields at the top. `placeholder` works.

## 5. System behaviours to know about

- **Home (or `kindle.appmgr.back()`) pauses the app** without closing it. Running the scriptlet again **resumes the page from memory** without reloading it, even if the files changed. To test a new version: **restart the Kindle**. Show a **build number** in the app (injected by the build tool) to know which version is running.
- **Quitting** without the toolbar: `kindle.appmgr.back()` works (as do `kindle.appmgr.start("app://com.lab126.booklet.home")` and `window.close()`).
- **Do not enumerate the `kindle` object** (`for…in`): error "Static value property defined with NULL getProperty callback".
- Avoid undocumented calls (`kindle.messaging.sendMessage` to `com.lab126.chromebar`, `com.lab126.appmgrd`…) unless testing them one at a time in an isolated app, warning about the risk of a freeze.
- Launching is sometimes flaky (once nothing happens, once "Application Error" and then the page opens): launch again.
- No console: catch `window.onerror` and show errors in a banner at the bottom of the screen.
- **The Kindle library lists every file it can open anywhere under `documents`, app folders included**: a `.txt` (license, readme, notes) or `.pdf` inside the app folder shows up as a book on the home screen. Keep such files without an extension (e.g. `NFPixels-OFL` rather than `NFPixels-OFL.txt`), or outside `documents`. The app's own `.html`, `.js`, `.css`, images and fonts do not show up. Scriptlets (`.sh`) placed in a subfolder do show up in the library.

## 6. E-ink: rendering and interactions

- **No animation**, strong contrast, large touch targets, `-webkit-user-select: none` (otherwise quick taps select text).
- **Avoid finger scrolling** (laborious, reversed direction): prefer **pagination** (e.g. 8 slots, a card back as previous / next button). Scrolling driven by buttons (`scrollLeft`) works, but the step is tricky to tune.
- **Size of touch targets**: a 62 × 86 px card (×1) is readable but too small; so are 13 cards 76 px wide on one row. 124 px wide (×2) is comfortable to tap.
- An overlaid absolutely positioned element (toast, hand-over screen hiding everything) appears and disappears cleanly, without ghosting.
- Colours turn to grey: a sprite's red-brown becomes light grey. **Reduced opacity** clearly marks an inactive element; a **negative** makes detailed images unreadable.
- Pixel art: **pre-scale PNGs by a whole factor** (sharper than any CSS resizing) and draw outlines into the image (no usable `border-radius`).
- Pixel font: sizes that are multiples of the font's grid; its metrics may shift text vertically (compensate with a `padding-bottom`, or draw symbols such as − and + in CSS).
- `setTimeout` is accurate (4 to 80 ms off) but delays feel shorter because of the screen refresh: **3 s toasts**, bot moves spaced by at least **2.5 s** (fast 2 s / normal 3 s / slow 4 s found comfortable).
- A CSS rule `.hidden { display: none }` is overridden by a `display: inline-block` declared later: make it `!important`.
- **Ghosting**: e-ink only redraws what changes, so traces of previous states build up during play (much more visible on a dark theme). A **100 ms full-screen flash of the opposite colour** (white on a dark theme, black on a light one; black then white works for both) forces a complete refresh. Trigger it at natural pauses (end of a trick, new round, back from a hand-over screen) and make it optional. `kindle.dev.setSensitivity(true, n)` also works but refreshes far too often, even at 50; `setSensitivity(false)` is the default behaviour (ghosting).

## 7. Development and testing method

1. **Keep the logic apart from the display** (a JS file without DOM, exported for Node with `if (typeof module !== "undefined") module.exports = …`) and test it with Node: targeted scenarios + massive simulations (thousands of bot games) checking invariants.
2. **Test the interface on the computer** in Chrome at screen size (1072 × 1390): headless screenshots (`--headless=new --window-size=1072,1390 --screenshot=…`) and, to interact, puppeteer-core pointed at the installed Chrome, with `setTimeout` sped up for delays. This does not replace testing on the Kindle (different engine).
3. **Check ES5** before every copy: `node --check` and a search for `=>`, `let `, `const `, `` ` ``, `.bind(`.
4. **One test app per question** on the Kindle (screen, keyboard, image rendering, scrolling, compatibility, storage, delays): a build tool generates each one's scriptlet and config.xml; once checked, remove it from the Kindle and write the result down.
5. Ask for a **photo of the screen** to judge the e-ink rendering; the computer's browser does not reproduce it.

## 8. Pitfalls met

- A test page with margins containing a 1072 px ruler makes the screen look narrower: measure without margins.
- A `config.xml` copied from another app keeps `configureSearchBar = system`: check after every build.
- `._*` files created by macOS in the app folder are harmless for Mesquite but clutter the library: `dot_clean -m`.

## 9. Graphics and files

- **Images for e-ink**: 16 grey levels. Convert to greyscale yourself, with **Floyd-Steinberg dithering** to the 16-grey palette for gradients (otherwise they show rings). Colours of the same luminance blend together; a medium red becomes a light grey.
- **Pixel art**: outline drawn into the image (no `border-radius`), scaling **by a whole factor without smoothing**, done beforehand (Pillow `Image.NEAREST`), because `image-rendering: pixelated` is not supported.
- **Fonts**: `@font-face` with a local file works. A pixel font stays sharp at sizes that are multiples of its grid (read `unitsPerEm` and the outline step with fontTools). Check its character coverage (`getBestCmap()`) for every displayed text, in every language: accents, `×`, `…`, symbols. Also check the license (e.g. SIL OFL: ship the license file next to the font, without a `.txt` extension so the Kindle library does not list it).
- **`._*` files on macOS**: every copy to the Kindle (FAT disk) creates these metadata files. Remove them with `dot_clean -m <copied folder>` (on the root, the command fails on `.Spotlight-V100`, which is protected).
- **MTP models** (Kindle 11th generation and later): no direct disk mount on a Mac, copying goes through an MTP tool.
