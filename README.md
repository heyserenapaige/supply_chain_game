# Gradient Foundry: source

`Gradient_Foundry_UI_Preview.html` (one folder up) is the game. It is a single file so it can be emailed, double-clicked or uploaded.
This folder holds the **same game cut into small named pieces**, plus a build step that joins them back into that one file.

**Work here, not in the built page.** Edit a piece, rebuild, run the checks. The built page is overwritten by every build.

## The three commands

| What you want | Command (run inside this folder) |
|---|---|
| Build the page from the pieces | `python3 build.py` |
| Check the page matches the pieces, changing nothing | `python3 build.py --check` |
| Try a change without touching the real page | `python3 build.py --out /tmp/try.html` |
| Run all the checks | `python3 tests/run_all.py` (add `--quick` to skip the slow comparison) |

## What is in the folder

```
html/   the page shell: head, body markup (header, logo, containers), the tags that wrap the scripts
css/    styles, in the order the browser reads them (the four embedded fonts are their own files)
js/     the game, in 31 pieces, in the order the browser runs them
tests/  the checks (they play the built page in a hidden browser)
manifest.json   the order the pieces are joined in
build.py        joins them
```

### The JavaScript pieces (in order)

| Piece | What it holds |
|---|---|
| `00a-early-accessibility` | applies saved text-size and colour choices before the first paint |
| `00-preamble` | the file's own overview comment |
| `01` to `06` | helpers, game data, the seeded random world, design maths, saving to the browser, game state |
| `07-simulation-of-one-month` | how one month plays: sales, stock, holding cost, arrivals |
| `08-season-end-stop` | the stop at the end of September and the leftover-bike choice |
| `09-year-in-flow-card` | the Year in flow card, its accounting, and the plan-against-actual section |
| `10-director-track-engine` | expedites, spot buys, sales, events, contracts |
| `11` to `14` | schedule editing and fees, year close and the board, view helpers, save and resume |
| `15-tracks-sharing-achievements` | tracks, result card, badges |
| `16-start-screen` | the start screen, Guide, Updates |
| `17-brand-layer` | Gradient Foundry names, logo and text. **Display only: no game logic** |
| `18` to `24` | the Design, Forecast, Production, Director screens, Board and Final rooms; the design committee |
| `25` to `28` | carry-over, market insights, the Planner tools, the playtest log |
| `90-late-accessibility-dialog` | the Accessibility dialog |

## Rules that keep it safe

1. **Order matters.** JavaScript runs top to bottom and some pieces use values defined in earlier ones. Do not reorder pieces in `manifest.json` without running every check. To add a piece, create the file and add its path to `manifest.json` where it should run.
2. **Keep display and game rules apart.** Pieces that decide results (07, 10, 12 and the engine pieces before them) should not contain wording or layout; the brand layer and screens should not change numbers.
3. **Never edit the built page by hand.** `python3 build.py --check` will say if the page and the pieces have drifted apart.
4. **Check after every change.** `tests/run_all.py` takes about five minutes.

## What the checks prove

- **build matches the page:** the pieces rebuild the page exactly. The first build, made when the folder was created, was proven byte for byte identical to the page it came from (SHA-256 `a0f1e7c2585faba3`), so the split itself changed nothing.
- **test_stop:** the game stops at the end of September in both tracks; a closeout is played; its value equals what the card promised, to a millionth of a dollar; the year's profit identity still balances.
- **test_spacing:** every gap between neighbouring boxes is 24px, in both tracks, at six stages, at desktop and phone width.
- **test_layout:** the new cards fit, stay readable (contrast at least 4.5:1, text at least 12px, or 18px at 150% text size) and never scroll sideways, at five combinations of width, colour scheme and text size.
- **test_baseline:** 60 Analyst and 20 Director four-year games, with events and every in-season lever, play out identically on this page and on the earlier released game (`../Volt_Cycles_Practice_Sim.html`): every result and every month of history. Most of those games end with leftover bikes, so the default "dump" path is covered.

## Needs

Python 3 and Playwright (`pip install playwright` then `playwright install chromium`). The baseline comparison needs `Volt_Cycles_Practice_Sim.html` in the folder above this one.

## Not here yet

The earlier 27-suite regression and the 120-game golden master were working files that did not survive a reset. `test_baseline.py` stands in for the golden master; the older suites can be rebuilt into `tests/` if wanted.
