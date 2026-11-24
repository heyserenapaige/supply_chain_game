# Gradient Foundry: source

`Gradient_Foundry_Practice_Sim.html` (in this folder) is the game. It is a single file so it can be emailed, double-clicked or uploaded: **open it in a browser to play.**
The rest of this folder is the **same game cut into small named pieces**, plus a build step that joins them back into that one file.

**Work here, not in the built page.** Edit a piece, rebuild, run the checks. The built page is overwritten by every build.

## Editing: dev.html

Open **`dev.html`** in a browser while you work. It is the same game, but it loads every style and script piece from its own file, in the same order. So you can **edit a piece, save, and just refresh the browser**: no rebuild needed. When something goes wrong, the browser's error messages name the piece and the line in it (for example `js/09b-pooling-card.js:92`) instead of pointing into one 700 KB file.

When you are happy, run `python3 build.py`, which rebuilds the game page **and** refreshes `dev.html`. The game page is the only file to send, upload or play. **Never send `dev.html`:** it only works next to the `css/` and `js/` folders. It is generated, so do not edit it. The page title starts with **[dev]** so you cannot mistake it for the game.

## The commands

| What you want | Command (run inside this folder) |
|---|---|
| Build the game page from the pieces (and refresh dev.html) | `python3 build.py` |
| Refresh only dev.html | `python3 build.py --dev` |
| Build it and also copy it to another folder | `python3 build.py --also ../shared` |
| Check the game page and dev.html match the pieces, changing nothing | `python3 build.py --check` |
| Try a change without touching the real page | `python3 build.py --out /tmp/try.html` |
| Run all the checks | `python3 tests/run_all.py` (add `--quick` to skip the slow comparison) |

## What is in the folder

```
Gradient_Foundry_Practice_Sim.html   the built game (made by build.py from the pieces below): the one file to share
dev.html   the development page: loads every piece from its own file, for editing (generated; never send it)
html/   the page shell: head, body markup (header, logo, containers), the tags that wrap the scripts
css/    styles, in the order the browser reads them (the four embedded fonts are their own files; 04b is the Pooling card, 04c the What it was worth card, 13 the people's faces, 14 the utilization views 15 the course lens and 16 the port queue)
js/     the game, in 37 pieces, in the order the browser runs them
tests/  the checks (they play the built page in a hidden browser)
tools/  make_portraits.py: draws the 13 people as standalone SVG and PNG files, and is what tests/test_people.py compares the game's own drawing of each face against
manifest.json   the order the pieces are joined in
build.py        joins them
```

### The JavaScript pieces (in order)
**The waiting-line strike rule.** `strikeShare` and `monthLots` in `07-simulation-of-one-month` hold an opt-in rule, `G.cfg.queue` (start-screen setting "Port strikes follow a waiting line", **off by default**): each overseas batch due in a strike month splits into an on-time part and a late part (6.5%, from a first-come-first-served queue with the port 87% busy and closed 3.9 days). With the setting off every result is exactly the November 20 result (`test_baseline.py`). The setting is part of challenge and result codes as a `Q1` suffix that appears only when it is on.


| Piece | What it holds |
|---|---|
| `00a-early-accessibility` | applies saved text-size and colour choices before the first paint |
| `00-preamble` | the file's own overview comment |
| `01` to `06` | helpers, game data, the seeded random world, design maths, saving to the browser, game state |
| `02b-people` | the founders, the board and the analysts: a small parts library that draws each face in the browser, with the 13 people's traits. **Display only** |
| `07-simulation-of-one-month` | how one month plays: sales, stock, holding cost, arrivals |
| `08-season-end-stop` | the stop at the end of September and the leftover-bike choice |
| `09-year-in-flow-card` | the Year in flow card, its accounting, and the plan-against-actual section |
| `09b-pooling-card` | the Pooling card in the Design room (A3), worked out live from the player's choices |
| `09c-worth-card` | the What it was worth card in the Board room (A2): the year replayed at every delivery size, using the board's own replay |
| `10-director-track-engine` | expedites, spot buys, sales, events, contracts |
| `11` to `14` | schedule editing and fees, year close and the board, view helpers, save and resume |
| `15-tracks-sharing-achievements` | tracks, result card, badges |
| `16-start-screen` | the start-screen tabs (Story, Guide, Play, Updates, Trophies, Compare), the Guide, the Updates list and the References |
| `17-brand-layer` | Gradient Foundry names, logo and text, the Story tab and the company story, and how the start screen is put together. **Display only: no game logic** |
| `18` to `24` | the Design, Forecast, Production, Director screens, Board and Final rooms; the design committee |
| `25` to `28` | carry-over, market insights, the Planner tools, the playtest log |
| `28b-utilization` | the utilization views: capacity use on each supplier card, why you fell short in the Board room, and take-or-pay in the Director Track. **Display only**; none shown at the Off help level |
| `28c-course-lens` | the Board room card "Through the course's eyes": the course ideas the year used, strategic fit and the efficient frontier, the newsvendor numbers with a calculator, variability (bias and noise), whether your orders amplified demand (a one-stage bullwhip meter built from the year's own monthly history), capacity and the dual price, how a different board would see the year, reflection notes, and CSV and text downloads; also the final-screen table of ideas used. **Display only** (the only thing it stores is the player's typed notes, in `G.reflect`); the analysis shows from the Coach level up, the notes and downloads at every level |
| `28d-port-queue` | the port as a waiting line (B1, stage 1): a closed "Port queue" panel inside the Shipping Watch card, in the Production room from the strike month on, and in the Board room, plus a Guide card with two sliders. Explains why one strike keeps deliveries late for about a month; the game's one-month rule is unchanged. **Display only** (the engine rule it explains lives in `07-simulation-of-one-month`, below); shown from the Coach level up (the Guide card always). Its two calibration numbers (87% of the port in use, closed 3.9 days) are labelled as assumptions |
| `90-late-accessibility-dialog` | the Accessibility dialog |

## Rules that keep it safe

1. **Order matters.** JavaScript runs top to bottom and some pieces use values defined in earlier ones. Do not reorder pieces in `manifest.json` without running every check. To add a piece, create the file and add its path to `manifest.json` where it should run.
2. **Keep display and game rules apart.** Pieces that decide results (07, 10, 12 and the engine pieces before them) should not contain wording or layout; the brand layer and screens should not change numbers.
3. **Never edit the built page or dev.html by hand.** `python3 build.py --check` will say if either has drifted apart from the pieces.
4. **Check after every change.** `tests/run_all.py` takes about five minutes.

## What the checks prove

- **build matches the page:** the pieces rebuild the page exactly. The first build, made when the folder was created, was proven byte for byte identical to the page it came from (SHA-256 `a0f1e7c2585faba3`), so the split itself changed nothing.
- **test_stop:** the game stops at the end of September in both tracks; a closeout is played; its value equals what the card promised, to a millionth of a dollar; the year's profit identity still balances.
- **test_pooling:** the Pooling card (A3): closed until opened; the base design's dashed outline, each bar's change and the per-option table all equal an independent recalculation after every click on an option; its figures are the textbook formulas applied to the live design and agree with 2,000 simulated worlds from the game's own demand model; it updates as options change; the Board room sentence about pooling in the player's own year is true; it never changes the game; it fits and stays readable at five size, colour and text-size combinations.
- **test_story:** the Story tab and the company story: the game opens on the Story tab; its buttons lead to Play and the Guide, and a saved game gets a working Resume button; Kenny's quote has no "n'at", the backstory states only facts checked against sources, the card says it is fiction, and it keeps an even rhythm and stays readable at five size, colour and text-size combinations.
- **test_guide:** the Guide, Updates and References (all eight new sources opened and checked): the closeout numbers in the text are the rules' own constants; no stale wording is left; every numbered citation points at the right source and each source says what the text uses it for; the new glossary terms and the 25 Updates entries are present and in order; every tab is readable at five size, colour and text-size combinations.
- **test_dev:** dev.html loads cleanly, loads all 55 style and script pieces once and in the manifest's order, shows the same screens and plays the same games as the built game, shows an edit on a plain refresh with no rebuild, names the piece in error traces, and is flagged by `build.py --check` when it is out of date. (The 80-game comparison with the earlier game also passes with dev.html as the page under test.)
- **test_worth:** the What it was worth card (A2): at "your order" its profit, lost margin, leftover loss, holding cost and premiums equal the Board room's in 64 varied games on both tracks (every lever, contract, closeout, change fee and research cost); its curves are sane; it opens, explores and closes properly, never changes the game, and fits and stays readable at five size, colour and text-size combinations.
- **test_spacing:** every gap between neighbouring boxes is 24px, in both tracks, at six stages, at desktop and phone width.
- **test_layout:** the new cards fit, stay readable (contrast at least 4.5:1, text at least 12px, or 18px at 150% text size) and never scroll sideways, at five combinations of width, colour scheme and text size.
- **test_corrections:** the corrections from the arithmetic check of 21 November 2026 stay corrected: no amount that rounds to zero prints with a minus sign (28 games scanned); the Planner's bias constant matches the measured bias of the analysts' consensus; the design benchmark never asks for more than the open suppliers can make; the Director Track's clearance carries the salvage penalty of Custom colors and Designer collab, and the Design room and coaches value leftovers the way that track really clears them; the demand the game really draws (floored at 35%) matches 400,000 simulated draws, and the Pooling card agrees with simulation for a very uncertain design; every chart tooltip, on every screen at desktop and phone width, stays inside its own chart.
- `tests/test_utilization.py` guards the utilization views: none of them is shown at the Off help level and the header dropdown shows or hides them at once; every figure equals an independent calculation from the plan, the capacities, the season history and the engine's take-or-pay terms; the layout holds at five widths; and the same plan gives the same year at every help level.
- `tests/test_lens.py` guards the course lens: the analysis is shown from the Coach level up and the notes at every level; drawing it changes no result; the newsvendor numbers, the bullwhip meter (recalculated independently from the raw monthly history, its three wordings, and its tables staying whole on phones), the ideas listed, the strategic-fit shares and frontier, the bias and noise, and the dual-price figures each equal an independent calculation; the typed notes save with the game; the CSV and text downloads hold the right numbers and the player's own words; the final-screen table, the Guide card, the glossary and Updates; layout at four widths, light and dark and the largest text; contrast, text size, labels and keyboard use.
- `tests/test_portqueue.py` guards the port queue: the panels appear only from the strike month and only from the Coach level up; the queue figures equal an independent day-by-day simulation; the batch lists equal the engine's own; the Board room's arrivals equal what the game really delivered, the strike moves bikes to the next month and loses none, and its cost equals an independent replay; drawing a panel changes nothing and the year's event is put back; the Guide sliders, sources and glossary words; and layout, text size, contrast and chart labels at five widths, light and dark, and at the largest text size.
- `tests/test_strikequeue.py` guards the waiting-line strike rule: the start-screen setting is off by default and kept by a saved game; the codes are unchanged with it off and end in Q1 with it on; the late share equals an independent day-by-day queue simulation; each batch splits, nothing is lost and every other month is untouched; the strike's cost equals an independent replay and "What it was worth" still agrees with the Board room; Director Track air freight covers the late share at the engine's fee; the strike messages and Port queue panels describe the rule in force.
- `tests/test_fees.py` guards the Director Track's air fees (EXP_FEE 190, EXP_FEE2 270, AIR_FEE 190, raised on 23 November 2026): it plays one Director game that really expedites a batch and answers a strike with air freight, on the frozen November 20 game, the frozen game with only those three constants updated, and the current game; the current game equals the updated frozen game exactly, and differs from the original by exactly the fee increase times the bikes flown in. `test_baseline.py` compares Director games with the frozen game with those same three constants updated.
- `tests/test_batching.py` checks the Guide card "How big should an order be?" (batching and setup cost, stage 1, display only): its numbers against an independent calculation of the economic order quantity, the table, the claim that a batch 20% too small or 25% too big costs 2.5% more, the chart, the four glossary words, fit and contrast from 320 to 1280 px, and that the module never touches the game state.
- `tests/test_batchrule.py` checks the opt-in setting "Production runs have a setup cost" (batching, stage 2; off by default, a B1 ending in codes): the capacity limits (capacity less 3 for one model, less 6 for both) against an independent formula; the ledger (the plan charged when the season starts, 200 for a run added, 200 saved for a run removed, nothing for a quantity-only change) against the plan itself; that the only difference from the same plan with the setting off is the setup cost; the profit identity; the Planner's expected profit, the hindsight search and a replay against the year's profit; codes and pasting; the Production room and board labels.
- `tests/test_risk.py` checks the Planner's risk figures (expected profit, chance of a loss, chance of a failed review, bad-year and good-year profit): identical to the frozen November 20 game apart from the one documented recalibration (forecast bias 2.5% then, 3.6% now); the figures equal the formulas applied to the simulated profits behind them; and calibration against 300 real worlds for an aggressive plan (accurate) and two cautious plans (never understating risk, but overstating the spread), with the batching setting off and on. It takes about four minutes.
- `tests/test_supplier.py` checks the Board room panel "The supplier's side of your year" (Director Track; Package C, R25; display only): the assumed supplier model (a 12% gross margin at 75% use) and the supplier's income, costs and profit against an independent calculation from the plan and the contract terms, for four seasons covering a rebate, a shortfall, a used and an unused capacity reservation and flexibility with fees waived and charged; each contract's effect on you, the supplier and the pair (take-or-pay and flexibility are exactly zero for the pair); display, fit and contrast; and that the module never changes the game state; and the Guide calculator "Who gains from a contract?" (an independent calculation at 105 settings, take-or-pay and flexibility exactly zero for the pair, agreement with the game's own supView and contractCosts, fit and contrast).
- `tests/test_guideframes.py` checks the Guide in frames (each block under its own title, in its own iframe, created only when opened; "Show everything on one page" restores the flat Guide). Automated browsers get the flat Guide unless a page sets `window.GF_FRAMES`, so the content tests keep reading the whole Guide; this test sets it and checks that every framed block carries exactly the text of the flat block, that each frame is as tall as its content (also after it grows), that the calculators work inside frames, that a frame never writes to the saved game or logs, the jump buttons (including to a block never opened), the remembered choices, keyboard use, and fit and contrast from 320 to 1280 px.
- `tests/test_people.py` guards the faces: the in-game drawing of every person equals `Gradient_Foundry_Portraits/make_portraits.py` exactly (13 people, every mood, both crops), expressions follow the star ratings, the board and the quotes show their faces, the "Show portraits" option removes them all, and the page stays within its weight budget.
- **test_baseline:** 60 Analyst and 20 Director four-year games, with events and every in-season lever, play out identically on this page and on the earlier released game (`Volt_Cycles_Practice_Sim.html`, kept outside this folder): every result and every month of history. Most of those games end with leftover bikes, so the default "dump" path is covered.

## Needs

Python 3 and Playwright (`pip install playwright` then `playwright install chromium`). The baseline comparison also needs the earlier game, `Volt_Cycles_Practice_Sim.html`, next to this folder (or its path in the `GF_BASELINE` setting); without it that one check says it was skipped and the others still run.

## Not here yet

The earlier 27-suite regression and the 120-game golden master were working files that did not survive a reset. `test_baseline.py` stands in for the golden master; the older suites can be rebuilt into `tests/` if wanted.

## Updating the GitHub repository

This folder is the repository. After a change: edit the pieces, run `python3 build.py`, run `python3 tests/run_all.py`, then commit everything, including the rebuilt `Gradient_Foundry_Practice_Sim.html`.

```
git add -A
git commit -m "Describe the change here"
git push
```

On the GitHub website, "Add file > Upload files" replaces files with the same name and adds new ones; it does not delete files that no longer exist, so delete any removed or renamed pieces by hand.
