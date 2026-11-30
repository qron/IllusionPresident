---
name: kindle-homebrew-dev
description: >
  Developing homebrew for jailbroken Kindles: web apps run by Mesquite (the Kindle's
  web engine) and launched by a scriptlet, like IllusionChess or IllusionPresident.
  App structure, config.xml, what the engine supports (measured), system behaviours,
  e-ink constraints, testing method and pitfalls. Use it whenever the user wants to
  create, port, debug or deploy an app, game or tool on a Kindle e-reader, or mentions
  Mesquite, scriptlets, appreg.db, lipc, or a WAF config.xml — even without saying
  "homebrew".
---

# Developing Kindle homebrew (Mesquite apps)

Knowledge gathered while developing IllusionPresident (a card game) on top of IllusionChess.
Measured values come from a **Kindle Paperwhite 3 (2015), firmware 5.12.4** and are flagged
as such: on another model, check them again with a test page.

Requirement: a jailbroken Kindle able to run scriptlets (see kindlemodding.org, outside the
scope of this skill).

## Where to find what

| Need | File |
|---|---|
| App structure, config.xml, screen, what the engine supports, system behaviours, e-ink, testing method, pitfalls, graphics and fonts | `references/dev-mesquite.md` |
| Scriptlet and config.xml templates (variables `{{NAME}}`, `{{AUTHOR}}`, `{{ICON}}`, `{{APP_ID}}`, `{{SOURCE_DIR}}`, `{{DIR_NAME}}`, `{{SEARCHBAR}}` to replace) | `assets/templates/` |
| Test page to measure a model's screen | `assets/screen-test.html` |

## The 10 things not to forget

1. **An app = a folder in `documents` + a scriptlet** that copies it to `/var/local/mesquite`, registers it in `/var/local/appreg.db` and launches it with `lipc-set-prop com.lab126.appmgrd start app://<ID>`.
2. **No hyphen in the app identifier** (`app.mygame`, not `app.my-game`): a hyphen froze the application manager (nothing opens any more → restart).
3. **Old web engine**: ES5 only, flexbox only as `display: -webkit-box`, no `border-radius`, `calc()`, `vw`, `bind`, `Promise`, `requestAnimationFrame`, nor touch events (use `click`).
4. **Full screen**: `configureSearchBar = none` in config.xml removes the toolbar (only the status bar stays; usable area 1072 × 1390 on a PW3). Then provide a Quit button (`kindle.appmgr.back()`).
5. **The Home button pauses the app** without closing it: running the scriptlet again resumes the old page from memory. To load a new version, **restart the Kindle**. Show a **build number** in the app.
6. **No console**: catch `window.onerror` and show errors on screen.
7. **`localStorage` persists**, even after a restart: a good place for settings.
8. **E-ink**: no animation, strong contrast, large touch targets, pagination rather than scrolling, pixel art images pre-scaled by a whole factor.
9. **Keep the logic apart from the display** and test it with Node; test the interface in Chrome at screen size; check every unknown on the Kindle with a small dedicated test app.
10. **Try undocumented Kindle APIs one at a time**, in an isolated app, warning about the risk of a freeze: hold the power button ~15 s (Restart), up to 40 s to force it.

## Way of working

- Photos of the Kindle screen (to judge the e-ink rendering) often arrive as **HEIC**, which cannot be read in the conversation: convert them first (`sips -s format jpeg -Z 1600 photo.HEIC --out /tmp/photo.jpg` on a Mac).
- Before copying, check that the Kindle is mounted (`/Volumes/Kindle` on a Mac for USB storage models); if not, prepare the build and say so.
- Scriptlets **cannot be run from the computer**: it only sees the USB storage. They run on the Kindle, from the library.
