# Gradient Foundry: math audit, 21 November 2026

Audited build: `Gradient_Foundry_Practice_Sim.html` (sha256 603863392e1ac76c). Nothing in the game was changed.
Every check below is a script in this folder. They need Python 3 and Playwright. Run any of them from this folder, for example `python3 audit4_collect.py 150 && python3 audit4_recompute.py`.

## Result in one paragraph

The money and the engine are right. An independent Python rebuild of 600 Analyst game-years matched the engine in all 103,496 comparisons. The Director levers, contracts, the A1, A2 and A3 cards, the share codes and the best-fixed-plan benchmark all passed. There are no defects that give a player a wrong amount of money in the Analyst Track. There are six findings, listed below by severity, and one of them (the Director clearance price) is a real rules defect.

## Status: findings 1 to 5 were fixed on 21 November 2026

Findings 1 to 5 below are fixed in `Gradient_Foundry_Practice_Sim.html` and guarded by `tests/test_corrections.py` (7 checks; the whole suite is now 10 suites and 97 checks, all passing). Finding 3 was fixed in the displays only; the engine's 35% floor is unchanged, so no result moved. Finding 6 (small items) was not part of this round and is still open, except that the stale `FC_BIAS` comment was rewritten with fix 2.

After the fixes, on the final build: the unchanged-results baseline is identical in both tracks (60 of 60 Analyst, 20 of 20 Director); the independent Analyst rebuild still matches in all 103,496 comparisons; the Director stress test holds every invariant over 640 game-years; and a scan of 80 games finds no "−$0.00M" (it found 232 before). Director results change only in years that used Custom colors or Designer collab and had leftovers (84 of 480 in the prototype, median −$2.0M). The six fixed findings are logged as DEF-48 to DEF-53 in the test workbook. How each fix was sized and decided is in `SCOPE_ISSUES_1-5.md`.

## What was verified, and how

| Area | Method | Result |
|---|---|---|
| Random numbers, normal draws, inverse normal, world-code hash (`audit1`) | 2,000,000 draws against exact statistics; 1,047 quantiles against the exact function; all 900,000 default codes | Variance 1.0007, kurtosis 3.003, tails on target; quantile error 6e-9; 0 collisions |
| Analyst Track accounting (`audit4`) | Python recomputation from raw world draws and the option table: design economics, supplier terms, true demand, arrivals with port strikes, monthly stock and sales, fees, closeouts, clearance, profit, hindsight identity, conservation of bikes | 600 game-years, 103,496 comparisons, **0 mismatches**. Coverage: 84 strikes, 896 fee-bearing revisions, 114 closeouts |
| Director Track invariants (`audit5`) | 800 game-years with every lever in use | Identity exact, bikes conserved, no negative stock, all numbers finite, stars within 1 to 5 |
| Director levers (`audit14`) | Same world with and without the lever | Expedite 1 month ($150 a bike), expedite 2 months ($230), spot buy (+$55), clearance sale (demand x 0.8^-2.2, 80% price): exact in every world; limits (3 expedites, 8k each) enforced |
| Supplier contracts (`audit15`) | Same world with and without each contract | Capacity (fee, deposit, financing, forfeit, credit for extra bikes), flexibility (+$4, free band revisions, shortfall), take-or-pay (rebate, shortfall): exact in 15 of 15 worlds each |
| A1 Year in flow (`audit13`) | Average stock on the water and in the warehouse, bikes made and sold, turns, recomputed from plan, lead times and strikes | 400 game-years, 3,200 comparisons, 0 mismatches |
| A2 What it was worth (`audit6`) | The real game replayed from scratch with the plan scaled, against the card's curve | 24 games, 39 curves, 312 order sizes, 0 mismatches (worst difference $0.000000k); its best order was never beaten by a finer real scan |
| A3 Pooling (`audit7`) | Formulas against 40,000 simulated worlds | Capacity pooling exact (114.3k and 105.4k against 114.4k and 105.5k); "Together" within 1.5% for ordinary designs |
| Best fixed plan in hindsight (`audit11`) | 120 games, both tracks | Never beaten by the player's own fixed plan |
| Share codes (`audit10`) | 9,000 round trips with unicode, dots, spaces; 500 one-character edits | 0 failures; 500 of 500 edits caught |
| Extreme play (`audit9`) | No production, maximum production, zero or huge forecasts, blocked suppliers, risky designs, in both tracks | No NaN, Infinity or undefined on any screen |

## Findings

### 1. Director Track: the salvage penalty on two options is ignored, and clearance goes up instead (Medium) 
Custom colors ("leftovers clear 15% lower") and Designer collab edition ("20% lower") carry a salvage multiplier. The Analyst Track applies it (Trail leftovers clear at $180, then $153 and $144). The Director Track's `clearRev` prices clearance from list price alone, and these options raise the list price, so Trail leftovers clear at **$385 with no options, $407 with Custom colors and $456 with Designer collab**. The game shows the chip "Leftovers clear 20% lower" and the design description says leftovers are hard to clear, so the Director Track contradicts its own text. Reproduce with `python3 audit17_salvage.py`.
*Fix:* carry the multiplier in `calcDesign` and apply it in the Director branch. It changes only Director games that use those options and have leftovers. The 20 Director baseline games use none of them, so the unchanged-results comparison would stay identical.

### 2. The Planner's belief about demand is stale (Low to Medium; advice only, no result changes)
`FC_BIAS = 2.5%` and `FC_ERR = 9.5%`. Over 24,000 bike-years (`audit8`), true demand relative to the analysts' consensus has mean 0.963 (Commuter) and 0.965 (Trail), so the right trim is about **3.6%**, not 2.5%. The spread is 0.081 for the Commuter (the Planner assumes 0.095, 18% too wide) and 0.100 for the Trail (5% too narrow). The consensus itself runs 4.6% above true demand (`audit3`, 4,000 world-years). The Planner is about 1% too optimistic about demand. The comment "measured against 1,000 simulated world-years" is out of date.

### 3. The 35% demand floor distorts the riskiest designs (Low to Medium)
`realized()` floors true demand at 35% of expectation. It binds in 2.7% of bike-years in realistic designs, but in 13% when uncertainty exceeds 50% and in 27% at the extreme (`audit2`). For the riskiest design (Smart display, Designer collab and App connectivity, year 4), average demand is **5.3% above the stated expectation** and the spread is 12% narrower than displayed. The Pooling card's "Together" then reads ±45.9% against a simulated ±40.4% (`audit7`). The design benchmark uses a floor of zero, not 35%, so it is slightly pessimistic for risky designs.
*Options:* keep it and document it, or remove the floor (which changes results in those years).

### 4. The design coach ranks designs only roughly (Low; documented limitation)
`benchD` ignores lead times and capacity. Against 40 designs played in the engine (`audit16`) the rank correlation is 0.79 for ordinary designs, and the benchmark's top pick loses only $1.2M against the engine's best. For designs with Smart display or Designer collab (which block the large slow suppliers) the correlation is 0.21, because capacity is what limits them. The result is noisy (40 worlds) and the plan used was a simple fixed one.

### 5. "−$0.00M" appears on most Board screens (Low, cosmetic)
The waterfall always prefixes a minus sign, so a zero leak (for example no leftover bikes) reads "−$0.00M". It appeared on 114 of 160 Board screens scanned (`audit12`). `M$` also prints "−$0.00M" for tiny negatives and `num` prints "-0.0".

### 6. Smaller items (Low or trivial)
- Two different emoji in a world code give the same world, because `hashStr` reads only the first half of each emoji.
- A stale comment above `inSeason` ("currently unused... safe to delete").
- The expedite comment says "EXP_FEE per bike per month saved" but a 2-month expedite costs $230, not $300; the take-or-pay comment lists tiers of 3%, 5% and 8% but the constants are 2%, 3.5% and 5%. The code is right and the comments are stale.
- Closeout demand uses the expected demand, not the year's true demand, so a strong-demand year does not sell more in a closeout. This looks like a design choice.
- A forecast of zero produces a NaN in the Planner's in-season estimate, but the interface clamps the forecast to 5 or more, so only a hand-edited save could reach it.

## Not covered

- The Planner's schedule search quality (`optimizeSched`) and its advice text.
- Event-response replays on the Board screen beyond the identity and conservation checks.
- Text claims in the Guide beyond the numbers the Guide test already checks against the rules.

## Mistakes in the audit itself, for the record

Two of my own scripts (`audit5` and `audit15`) had the same bug (comparing the live game state with itself, which stopped seasons after one month). Each was caught because a result was impossible (every ratio 0 and no lever used, or contract tests that failed in ways the game could not explain), fixed, and re-run. Two other slips (a missing screen refresh and a division by zero) stopped scripts outright and were fixed the same way. The results above are from the corrected scripts.
