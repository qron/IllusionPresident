# IllusionPresident

*[Version française](README.fr.md)*

The card game **President** (also known as Scum or Asshole) for **jailbroken Kindles**, in "pass and play" mode: a single e-reader goes from hand to hand, with bots to fill the table or to play on their own.

Built on [IllusionChess](https://github.com/penguins184/IllusionChess): a web app run by Mesquite, the Kindle's web engine, installed and launched by a scriptlet.

**[Download the latest release](https://github.com/qron/IllusionPresident/releases/latest)** (see [Installing on the Kindle](#installing-on-the-kindle)).

| Configuration | Board | End of a trick | Dark theme |
|---|---|---|---|
| <img src="docs/captures/en/configuration.png" alt="Configuration" width="200"> | <img src="docs/captures/en/board.png" alt="Board" width="200"> | <img src="docs/captures/en/end-of-trick.png" alt="Cumulative set" width="200"> | <img src="docs/captures/en/board-dark.png" alt="Dark theme" width="200"> |

## Why this game?

As a teenager, I played President with a group of friends. I especially remember one summer when we spent our days in a park, playing game after game from morning to night. I have since lost touch with those friends, but I have very fond memories of that time… even though many of us cheerfully cheated to win: a card slipped away for the next game here, a hand quietly emptied into a pocket there.

I made this app in memory of those games, and so that cheating is finally impossible.

## Features

- **2 to 10 players**, humans and bots mixed (bots are seated at random in the turn order), or a **bots-only game** to watch.
- **1 or 2 decks** (combinations up to ×8).
- **Optional rule variants**, each with its own help sheet ("i" button):
  - "… or nothing" (which never ends the trick), with its sub-rules **Cumulative set** and **A 2 closes the trick** (a 2 always closes the trick without "… or nothing");
  - a full set closes the trick (4 cards with 1 deck, 8 with 2);
  - ending on a 2 = automatic Scum;
  - the queen of hearts starts.
- **Pass and play**: a hand-over screen hides the game between two human players and sums up the plays made while the reader changed hands.
- **Card exchanges** between rounds: the President (and Vice-President) chooses the cards to give back; the Scum (and Vice-Scum) privately sees what they gave and received.
- **Scoring** per round (number of players − place, with a penalty for cards missing at the deal), and a **scoreboard** at the end of the game.
- Interface in **English** (default) and **French**, with a **light or dark theme**, chosen in the Settings dialog; adding a language is done in `i18n.js`.
- Settings and player names are **remembered** between launches.
- Interface designed for **e-ink**: no animation, paginated hand instead of scrolling, pixel art cards scaled up without smoothing.

The detailed rules and every design decision are in [`docs/Brief.md`](docs/Brief.md) (in French).

## Installing on the Kindle

Requirement: a jailbroken Kindle (see [kindlemodding.org](https://kindlemodding.org)) able to run scriptlets.

1. Download `IllusionPresident-<version>.zip` from the [latest release](https://github.com/qron/IllusionPresident/releases/latest) and unzip it (or build the app yourself: `python3 tools/build.py`, output in `build/documents/`).
2. Plug the Kindle in over USB and copy into its `documents` folder:
   - `IllusionPresident.sh`
   - the `IllusionPresident/` folder
3. Eject the Kindle and open **Illusion President** from the library.

On macOS, `tools/deploy.sh` builds and copies in one go (Kindle mounted at `/Volumes/Kindle`).

**Updating**: the Kindle's Home button pauses the app without closing it; after copying a new version, **restart the Kindle** to load it. The build number is shown next to the title on the configuration screen.

**Tested on**: Kindle Paperwhite 3 (2015), firmware 5.12.4, WinterBreak2 jailbreak.

**Other models**: the layout adapts to larger screens (more hand slots and player boxes per row, height spread out; cards and icons keep their size so the pixel art stays sharp). This was **only tested virtually**, in a desktop browser at the screen size, for the Paperwhite 5 (1236 × 1648), the Paperwhite 2024, Oasis 2/3 and Colorsoft (1264 × 1680) and the Scribe (1860 × 2480). Models with the Paperwhite 3 resolution (1072 × 1448: Paperwhite 4, Voyage, Oasis 1, Kindle 2022/2024) get the same layout as the Paperwhite 3. Older models with a smaller screen (Paperwhite 1/2, basic Kindles up to 2019) are not supported. Feedback from other models is welcome: open an issue with the model and firmware.

## Claude Code skill: Kindle homebrew development

The repository ships a [Claude Code](https://claude.com/claude-code) skill, [`.claude/skills/kindle-homebrew-dev`](.claude/skills/kindle-homebrew-dev/SKILL.md), that gathers what was learned about **developing Mesquite homebrew apps** while building this one: app structure and launch scriptlet, `config.xml`, screen size, what the Kindle web engine supports (measured), system behaviours to know about, e-ink constraints, graphics and fonts, testing method and pitfalls. It also includes scriptlet and `config.xml` templates and a screen measurement test page. Jailbreaking itself is out of its scope (see [kindlemodding.org](https://kindlemodding.org)).

- **In this repository**, Claude Code picks the skill up automatically.
- **For your own projects**, copy the `kindle-homebrew-dev` folder into `~/.claude/skills/` (or into the `.claude/skills/` folder of your project).

The measurements come from a Paperwhite 3 and are flagged as such, to be checked on other models.

## Development

```
app/IllusionPresident/
├── index.html, style.css
├── engine.js     game rules (no UI, tested with Node)
├── bots.js       bot strategy
├── board.js      game board: display and turn sequence
├── script.js     configuration screen, navigation
├── i18n.js       dictionaries of every displayed text (en, fr)
├── layout.js     adapts the layout to screens larger than the Paperwhite 3's
├── icons.js      pixel art icons, in the theme's colour
├── img/          cards_x2/ (hand) and cards_x4/ (trick pile), with drop shadow;
│                 icons_x2/ (32 px) and icons_x3/ (48 px); *_dark: dark theme versions
├── js/           jQuery 3.7.1 and polyfill (taken from IllusionChess)
└── assets/       font and its license
sprites/          KereneL card sheet (kerenel/); cards/ and icons/ are generated by the tools (not versioned)
tools/
├── build.py          assembles the app (config.xml, scriptlet, build number)
├── deploy.sh         build + copy to the Kindle (macOS)
├── cut_sprites.py    cuts the card sheet: the 52 cards, the blue back and the shadow (Pillow)
├── scale_sprites.py  drop shadow + ×2 / ×4 card upscaling without smoothing, light and dark (Pillow)
├── dark_cards.py     dark theme version of the cards (Pillow, numpy)
├── make_icons.py     draws the interface icons (16 × 16 pixel art) and scales them ×2 / ×3 (Pillow)
├── make_icon.py      cover shown in the Kindle library (Pillow)
├── test_engine.js    engine tests and simulation of thousands of bot games
└── templates/        scriptlet and config.xml templates
docs/             design brief and screenshots
.claude/skills/   Claude Code skill for Kindle homebrew development
```

```bash
node tools/test_engine.js                 # rules engine tests
python3 tools/cut_sprites.py              # cut the card sheet
python3 tools/scale_sprites.py            # regenerate the app's cards (×2, ×4, light and dark)
python3 tools/make_icons.py               # regenerate the icons (×2, ×3, light and dark)
python3 tools/build.py                    # assemble the app into build/
```

Kindle web engine constraints, measured on the Paperwhite 3: **ES5 JavaScript only**, flexbox only as `display: -webkit-box`, no `border-radius`, `calc()`, `vw`, `Function.bind`, `Promise`, nor touch events (use `click`). Usable screen of **1072 × 1390 px** without the toolbar. More details in [`docs/Brief.md`](docs/Brief.md).

## Contributing

Issues and pull requests are welcome: bug reports, rule variants, translations, improvements. Reports from **other Kindle models** are especially valuable, since only the Paperwhite 3 could be tested on a real device: say which model and firmware you used, what works and what doesn't, and attach a photo of the screen if you can.

## By the numbers

IllusionPresident was built in a single conversation with [Claude Code](https://claude.com/claude-code) (Claude Opus 5.5), from the first brief to the icons. Figures taken from the conversation log, from November 28, 2026 (4 pm) to November 30 (midnight):

| | |
|---|---|
| Duration | 2 days, about **9 h 20 min** of active session (pauses over 15 min excluded) |
| Messages from the author | **86** (about 38,000 characters typed) |
| Claude responses (API calls) | **420** |
| Claude working time | about **1 h 55 min** (sum of the turns) |
| Claude thinking time | about **27 min** (124,000 thinking tokens) |
| Tokens generated | **536,000** (thinking included) |
| Tokens read | **208 million**, of which 206.6 million from the prompt cache (the whole conversation is re-read at each step) |
| Tool calls | **419**: 271 shell commands, 73 file reads, 65 file writes or edits, 7 web pages, 3 sub-agents |
| Images examined | **60** (screenshots of the app, sprite previews, photos) |
| Context compactions | 1 |
| Builds deployed on the Kindle | **10**, plus about a dozen test apps (screen, keyboard, images, refresh…) |
| Automated tests | 29 rule tests and a 3,000-game bot simulation, ~490 Chrome screenshots |
| Code | about 2,700 lines for the app (JS, CSS, HTML) and 1,300 lines of tools (Python, Node, shell) |
| Images in the app | 308 PNG (52 cards + back in 4 sizes/themes, 24 icons in 4 versions) |

## Acknowledgements

IllusionPresident would not exist without **[IllusionChess](https://github.com/penguins184/IllusionChess)**, the Kindle chess game by **Penguins184**, itself derived from KChess by **HackerDude**. The idea for this project came from playing IllusionChess on a jailbroken Kindle, and it is what we started from:

- the idea of a **web app run by Mesquite** and installed by a **scriptlet**, based on ILLUSION, Penguins184's scriptlet for easily creating Mesquite applications;
- the **scriptlet** that copies the app to `/var/local/mesquite`, registers it in `appreg.db` and launches it, as well as the **`config.xml`**: ours are directly adapted from them;
- **jQuery** and the **polyfill**, already prepared for the Kindle's old web engine.

The name **IllusionPresident** is itself a nod to IllusionChess.

Many thanks to Penguins184 and HackerDude for paving the way and sharing their work.

Thanks as well to **drawsgood** for **[8Bit Deck Card Assets](https://drawsgood.itch.io/8bit-deck-card-assets)**: these (paid) cards were the first ones used in the project, to test the display on the e-ink screen and build the first versions, before switching to KereneL's free cards. They are not included in this repository.

## Credits

- [IllusionChess](https://github.com/penguins184/IllusionChess) — Penguins184 (with KChess by HackerDude): basis of the scriptlet and the `config.xml` (see the acknowledgements above).
- [jQuery](https://jquery.com) 3.7.1 (MIT license) and a polyfill from polyfill.io (MIT license), taken from IllusionChess.
- [**NF Pixels**](https://github.com/sgigou/NF-Pixels) font — Steve Gigou, SIL Open Font License 1.1 (`app/IllusionPresident/assets/NFPixels-OFL`).
- [**FREE Pixel Art Playing Cards**](https://kerenel.itch.io/pixelart-cards) by KereneL — card sprites, CC0 (public domain). Thank you!

## License

The code of IllusionPresident is released under the [MIT license](LICENSE). The third-party parts listed above keep their own licenses: NF Pixels (SIL OFL 1.1), KereneL's cards (CC0), jQuery and the polyfill (MIT).
