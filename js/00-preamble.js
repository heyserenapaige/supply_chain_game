
/*
 * GRADIENT FOUNDRY PRACTICE SIM (formerly Volt Cycles): ENGINE AND INTERFACE (single file, no dependencies)
 *
 * WHAT THIS IS
 *   A four-year supply chain game. Each year the player picks design options, forecasts demand,
 *   schedules four suppliers, runs the April to September selling season month by month, and is
 *   scored by a board. Everything runs in the browser; the only storage is localStorage (game history).
 *
 * CONVENTIONS USED THROUGHOUT
 *   Money        $ thousands internally (so 1000 = $1M). Format for display with M$() or D$().
 *   Demand       thousands of bikes per month. Quantities produced/received are also thousands.
 *   Months       0-11 (Jan = 0). The selling season is months 3-8 (Apr-Sep), see inSeason().
 *   Bikes        keyed "C" (Commuter, base model) and "T" (Trail, premium model); loop with KEYS.
 *   Suppliers    indexed 0-3 in the order of SUPS0 (Qingdao, Penang, Monterrey, Local).
 *   Years        indexed 0-3. "y" is always the zero-based year; show players y+1.
 *
 * SHARED STATE
 *   One global object G holds everything about the current game (see newGame and startYear for its
 *   shape). G.world is the random world (fixed by the world code); G.results has one record per
 *   closed year. Most functions read or write G directly, so read a function's comment for what it
 *   changes. SUPS (this year's supplier terms) is also mutable shared state.
 *
 * DETERMINISM
 *   All randomness comes from seeded generators (mulberry + hashStr), never Math.random(), so the
 *   same world code replays identically. The one exception is the random id given to each chart's
 *   clip path, which has no effect on results.
 *
 * SAVING
 *   saveGame() writes a compact snapshot of G to local storage (key vc_save) after every change, and the start screen offers Resume.
 *   The world and the hidden true demand are never saved; they are rebuilt from the world code (genWorld, rebuildYearDerived), so a
 *   restored game continues exactly like the uninterrupted one. Bump SAVE_VERSION whenever the shape of G changes.
 *
 * TRACKS, SHARING AND BADGES
 *   G.cfg.track is "analyst" (the core game) or "director" (the core game plus in-season levers, event decisions, late ships, supplier contracts and board feedback). The final screen builds a result card with a challenge code
 *   (play this world) and a result code (for the compare tool). Badges are checked in closeYear (year badges) and finishGame (game and career badges)
 *   and recorded in a separate career record (local storage key vc_career), one record per track.
 *
 * HIDDEN TRUTH VERSUS WHAT THE PLAYER SEES
 *   Locking the design (see rDesign) fixes the year's true demand level G.L. The player never sees
 *   it directly: they see analyst estimates (noisy views of it), optional market-study estimates,
 *   dealer pre-orders, and then actual monthly demand as the season unfolds (demandAt).
 *
 * CODE LAYOUT (top to bottom)
 *   1. helpers and formatting          5. state, month simulation, schedule fees
 *   2. game data tables                6. year close and board scoring (closeYear)
 *   3. random world generation         7. rooms: start, design, forecast, production, board, final
 *   4. design maths (calcDesign)       8. planner tools: Monte Carlo, optimiser, hindsight search
 *
 * FOUR PLACES IMPLEMENT THE SAME STOCK-AND-SALES RULES, ON PURPOSE
 *   stepMonth     the live game, one month at a time, writing the ledger (G.acc)
 *   evalFuture    stochastic what-if from "now", used for risk numbers and the optimiser
 *   replayDetail  deterministic replay of a fixed plan against the true demand (hindsight, checks)
 *   benchG/benchBest  simplified steady-rate benchmark used by design coaching
 *   If you change a rule (for example how sales, holding cost or clearance work) change all four,
 *   then re-run the identity checks: profit = perfect - lost margin - over - holding - premiums - fees.
 */

