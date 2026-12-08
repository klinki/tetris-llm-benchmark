# SubQ Savant 1.4 low independent audit

**2026-12-08, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Actual identity read from my own native Codex `turn_context`, line11:
**model=gpt-6.1-sol, effort=xhigh**; native session
**01a256c6-0156-7483-9d21-267999af49b1**, turn
`01a256c6-03fe-7540-9a3c-ada7f8f5aed8`.
[Own review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Ae502e836-3068-4b4b-9183-82efd599b218%3Adelegate-task%3A016f832a-ca17-443b-8a77-7d4513115a63)
metadata independently confirms Codex, the model and the subagent relationship.
The exact own rollout path and thread metadata are recorded in
[evidence](subq-savant-1.4-low-evidence.json).

I performed the audit and scoring myself without delegation. No tested-model
transcript, other-run transcript or `~/.t3` file was read. Only my own native
session metadata/turn context was extracted. Generation effort, time, tokens,
cost, quota and the supplied macOS generation sandbox context do not affect
quality scores. Review accounting and project archival remain orchestrator
responsibilities; this audit does not claim lifecycle completion.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a256c6-0156-7483-9d21-267999af49b1`). Codex quota used by this review (plus plan): 5-hour 17→28% (11 points), Weekly 83→85% (2 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| `subq-savant-1.4-free-low` | 6.0 | 4.5 | 9.0 | 9.0 | 8.0 | **6.80** | 1 major, 5 minor |

Correctness: `10−1.5−5×0.5=6.0`.
Weighted: `6×.40+4.5×.20+9×.20+9×.10+8×.10=6.80`.
The game builds, starts, plays and passes **11/11 unchanged own tests**.
No critical finding applies. Passing audit assertions reproduce known defects
as well as conforming behavior; actual and expected results remain distinct.

## Method and reproduction

Read TETRIS.md, RANKING.md's scoring/conformance policy, SPEC/HD-SPIN-1,
REVIEW_BRIEF.md, every delivered source/test/server/config/HTML/CSS/package
file, the same-model max/high review/probes, M4 low/medium, and the GLM-5.3
MAX, Hy4, Gemini Neon low, MiMo and GPT-5.6 Terra/Sol/Luna calibration findings.
The independent SRS oracle and broad fixtures derive from the same-model
max/high audit and its calibrated M4 predecessor. The low-specific adapter,
reachable partial-lock sequence, zero-line scoring probes and judgments are mine.

```sh
python3 .audit/run-subq-savant-1.4-low-audit.py --offline
# Pause for screenshot inspection before automatic deletion:
python3 .audit/run-subq-savant-1.4-low-audit.py --offline --review
```

[Runner](run-subq-savant-1.4-low-audit.py),
[engine probes](subq-savant-1.4-low-audit.mjs),
[Chromium probes](subq-savant-1.4-low-browser.cjs),
[outcomes and SHA-256 inventories](subq-savant-1.4-low-evidence.json).
`--engine-only` skips Chromium; `--observe` records development diagnostics
without pinning outcomes. Offline installation uses the existing package cache.

Fresh random `/tmp` copies use `npm ci --ignore-scripts --offline`, an explicit
build and unchanged `npm test` (the delivered tests are in **test/**).
The unchanged root **server.js** serves root index.html/style.css and emitted
dist modules, using its delivered PORT option at free port **41000**.
Only emitted accessors and a separate probe module are added to the copy;
controlled RAF/performance clocks and forwarding canvas observations leave
application rule bodies intact. The tested implementation is never edited.
All **15 delivered file hashes**, excluding STATISTICS.md, match both before
and after the audit and match the copied authored files after compilation.

Every engine result exactly repeats against served modules at **1280×800**
and **390×844**, with actual keyboard/RAF replays for all required aliases,
soft entry, spin travel/zero travel, contact/retained clocks, I floor rotation,
reachable partial lock, double/PC single, zero-line combo state, restricted
hold, natural top-out and R. Held movement/release, blur cleanup and 60/144Hz
callbacks also run. Installed **Playwright1.64.0 / Chromium156.0.8078.4**;
nothing downloaded. I inspected all **six PNGs**, startup/play/game-over at
both sizes; their hashes and inspection flags remain in evidence. Browsers,
contexts, owned server groups and every temporary copy were closed/removed.

One sandboxed audit attempt could not bind localhost (`Operation not
permitted`). The authorized audit then succeeded outside that restriction.
This is an audit environment limitation, with no game-quality deduction.

Coordinates below are visible x0..9/y0..19 and canonical SRS origins. Low has
no hidden storage rows; its cropped O representation adds1 to canonical x.
Fixtures initialize legal stack/pose and fresh clocks, then use delivered
movement, rotation, drops, scoring and locks. No spin eligibility, successful
rotation or application rule body is assigned. Finding5 additionally starts
at the actual delivered spawn and uses only real movement/rotation/drop actions.

## Confirmed findings

1. **Major — Spin history/classification, zero-line chains and perfect clears are incomplete.**
   [game.ts](../subq-savant-1.4-free-low/src/game.ts), hardDrop/isTSpin/applyClear.
   Stack `(5,17),(3,19),(5,19)`, T r3 `(3,17)`, real CW to grounded r0;
   independently confirm zero ghost travel. Space scores **0**, expected
   mini100. Replace `(5,19)` by `(3,17)`: **0**, expected full400. Timed500ms
   locks score **400/400**, expected **100/400**. With row18 additionally
   filled at x0,1,2,6,7,8,9, hard mini/full singles both score100 instead of
   200/800; timed mini single scores800 instead of200. Full double scores300
   through Space versus1200 timed. `hardDrop()` always changes lastAction
   to drop, even at distance0; `isTSpin()` is a binary three-corner test.
   All four timed mini facings over-score400. The genuine fifth-kick promotion
   fixture scores400 correctly, but ordinary minis are also treated as full.
   HD-SPIN-1 travelling fourteen-row control correctly gives28, not stale spin
   credit. Failed lateral action followed by a timed full lock preserves400.

   Zero-line full spins also change combo/B2B improperly. An ordinary single
   gives100; reset the fixture stack, real CW into the full pocket and timed
   lock: cumulative **550**, expected500, since the non-clear incorrectly
   increments combo and awards50. A following ordinary single adds **200**,
   expected100 after the non-clear ended the combo. Starting fresh with the
   timed zero-line full spin sets B2B=true; a following Tetris adds **1250**,
   expected800. Tetris then timed zero-line full spin totals **1450**,
   expected1200: the zero-line spin wrongly receives B2B600 plus combo50.

   Perfect-clear bonuses are absent: row19 occupied at x0,1,2,7,8,9, I r0
   `(3,18)`, zero-drop leaves an empty board but scores **100**, expected900.
   Independent PC2/3/4 empty boards score300/500/800 instead of1500/2300/2800;
   Tetris/no-clear/Tetris-PC totals2000 instead of5200. Normal clears1–4,
   ordinary Tetris B2B/no-clear continuity/break, level2 combo and pre-clear
   level crossing otherwise pass. These related advanced-scoring errors form
   **one grouped major**, following MiMo and GPT-5.6 Terra high; no additional
   spin/PC/combo deduction is stacked. Both real-key browser views reproduce
   hard/timed spin, PC single and zero-line combo manifestations.

2. **Minor — Down entry turns old gravity time into sixteen soft-drop rows.**
   [game.ts](../subq-savant-1.4-free-low/src/game.ts), setSoftDrop/update.
   Empty board, O r0 `(3,0)`, level1/zero clocks. Advance800ms in at most16ms
   steps; enable Down and advance1ms. Actual **y16, score16**; expected a
   fresh50ms cadence, at most one row under an immediate-entry policy.
   `setSoftDrop()` only switches the flag, then update spends the old normal
   accumulator against50ms. Fresh-phase Down150ms correctly gives3rows/3points.
   Actual ArrowDown/RAF repeats16 at both sizes. Same minor as high/M4 low.

3. **Minor — Airborne movement erases retained lock time and reset usage.**
   [game.ts](../subq-savant-1.4-free-low/src/game.ts), resetLockDelay/update.
   L r1 `(2,15)`, supports `(5,16),(6,17),(4,18)`, step1ms,13 alternating
   Right/Left actions ending `(3,15)`, then490ms: clock490/resets13. Real
   CCW uses candidate4 to L r0 `(3,13)` airborne; clock/resets immediately
   become0. It lands at y14 **1000ms** later, above its former lowest origin15,
   then locks **1500ms** after CCW, receiving a fresh500ms instead of the
   retained remaining10ms. No new low justifies renewal. Both actual keyboard/
   RAF replays agree. A cap control puts supports `(0,14),(1,14)` and O r0
   `(-1,12)`, makes15 alternating moves, waits400ms, moves Right off/updates1ms/
   Left back: clock400/resets15 becomes0/resets1; after100ms only supports2
   remain instead of6 cells after lock. Related timer/budget loss is one
   airborne-state minor, matching max/high and M4. Genuine lower descent
   correctly gives a fresh500ms; stationary/reset15/failed actions pass.

4. **Minor — Restart reuses the partial old seven-bag.**
   [game.ts](../subq-savant-1.4-free-low/src/game.ts), reset;
   [bag.ts](../subq-savant-1.4-free-low/src/bag.ts), Bag.
   Probe LCG seed42, hard-drop naturally to game-over (**11 drops**), R,
   collect seven active types while clearing between actual drops. Actual
   **I,O,J,Z,Z,T,L**, six distinct types and no S; expected a fresh seven-type
   bag. Seeds1/2/42 give6/5/6 distinct. `reset()` empties the preview queue
   but never resets Bag.pieces. Fresh games pass100 actual seven-bags.
   Board, hold, stats and spawn clocks otherwise reset. Both real R/Space
   browser replays match. Same bag-restart minor as max and M4.

5. **Minor — A reachable partial lock discards hidden minos.**
   [board.ts](../subq-savant-1.4-free-low/src/board.ts), lock;
   [game.ts](../subq-savant-1.4-free-low/src/game.ts), spawn/rotate/lockActive.
   Stack `(2,2),(0,2),(3,2)`. Actually spawn I at r0 `(3,0)`, next O, move
   Left three times to `(0,0)`, real CW. The fifth SRS candidate reaches
   r1 **`(1,-2)`**, with cells x3/y−2,−1,0,1. Ghost confirms zero travel;
   Space continues with an independently open O, over=false, but **five
   stored cells**, expected seven (three supports plus all four I minos).
   The two hidden minos are silently discarded by Board.lock's by<0 branch.
   Both real-key browser replays confirm the reachable sequence. A legal
   above-field I0 `(0,-1)` version with supports `(2,1),(0,1),(3,1)` reaches
   I1 `(1,-3)` and keeps only one of four I cells (total4 instead of7).
   A partial O boundary control also loses two cells. Whole-hidden lock-out
   and blocked-spawn/inert-terminal controls work. All boundary cell-loss
   manifestations receive one minor, following same-model max/high, GLM MAX
   and HungerG; no separate penalty for the lack of a hidden storage array.

6. **Minor — The phone side panels are clipped.**
   [style.css](../subq-savant-1.4-free-low/style.css), phone .game/.panel layout.
   At390×844, the440px cabinet is centered: panels x**−25..65** and
   **325..415**, document scrollWidth**415**. Hold canvas begins x**−16**;
   score/lines/level labels lose their left edges, and next canvas extends
   to**406**. Negative-left content cannot be reached by ordinary rightward
   scrolling. Expected all supporting play information accessible without
   clipping. The full240×480 well fits at **x75..315,y16..496** and the
   footer wraps all keys correctly. Desktop fits. Initial/play/game-over
   screenshots confirm the same layout. One supporting-layout minor,
   calibrated to M4 low/medium and Neon low; no clipped-well claim applies.

## Calibration and category rationale

Same-model max/high score7.00/6.85, each one major and six minors. Low fixes
their ordinary compaction/I-kick majors and does not shorten landing delay,
but its broader scoring omissions justify one scoring major. MiMo's grouped
zero-line/mini/PC major and GPT-5.6 Terra high's grouped hard-drop/mini/B2B/PC
major are closer than treating each arithmetic branch as an independent minor.
The same-model narrow spin-history/fifth-kick group remains one minor in
those implementations; their scores are unchanged here. Low's five remaining
findings use the same minor severities as the cited families. None prevents
startup or ordinary play. Category scores do not numerically deduct a finding
again; omissions in the own suite independently limit its coverage credit.

**Own tests4.5:**11 deterministic Node cases/128 lines. Three helper bags;
four occupied cells in every matrix state (not exact canonical coordinates);
board wall/floor/locked collisions; one-row compaction with remaining O cells;
one level1 gravity step; hard-drop next-type/positive-score/some welded cell;
restricted hold and post-lock availability; integrated Tetris lines4 with only
score>=800; blocked spawn; board/stat restart. The purported wall-kick test
starts from colliding T0 x−1, then merely checks successful CW and x>=−1;
it does not establish a legal-pose kick. There is no actual lateral movement,
exact geometry/kick outcome, ghost, exact drop score, soft drop, lock boundary/
reset/cap/retention, integrated spin/mini/PC/B2B/combo, actual level transition,
hidden lock-out/loss, fresh restart bag, input or browser assertion. This is
the narrow smoke tier, below M4 low5.5 and same-model high5.5's substantially
broader exact scoring units. High has its own integration gaps; low's case
count and matrix-cell checks do not replace missing behavior assertions.
My independent probes earn no own-test credit.

**Code9.0 / simplicity9.0:**small focused strict TypeScript engine, board,
pieces, bag, renderer and entry modules, injected RNG, direct matrix rotation
and kick data, DOM-free rules, clear names/comments and one millisecond clock.
Dependency-free browser runtime, TypeScript-only dev dependency, uncomplicated
build/static server, no code golf or framework machinery. Full redraw of a
small fixed board is straightforward; no performance defect was measured.
The engine/UI separation and readable brevity match the earlier same-model
code/simplicity9 scores. Rule defects are charged to correctness.

**Browser UX8.0:**readable desktop board/grid, conventional distinct colors,
visible ghost, centered square hold/five previews, stats, complete on-page key
legend, immediate keyboard feedback, custom lateral repeat, held Down with
blur cleanup and clear natural game-over/R instructions. The phone well and
wrapped controls remain usable. This is the established8 tier of M4 low/medium;
the supporting-layout issue is charged once in correctness. No additional
deduction for absent touch buttons, pause, cosmetic sound/art or high-DPI support.

## Coverage and limits

All28 canonical states, all48 non-O ordered kick tables and576 seeded obstructed
real rotations match. Coverage includes100 actual bags, restricted/post-lock
hold, seven obstructed ghosts with exact drop points, adjacent/nonadjacent
compaction, grounded499/500ms, resets/full fifteenth allowance/sixteenth action,
failed actions, airborne/return/lower-land clocks,20 gravity levels and60/144Hz
callbacks, soft-entry/release, replacement clocks, normal1–4, PC1–4, pre-clear
level crossing, full/mini zero/single hard/timed locks, double/triple/fifth-kick/
four mini facings, failed-action history, B2B/no-clear/break/level2 combos,
zero-line spin chains, HD-SPIN-1 travel/manual soft cancellation, hidden/partial
and reachable boundary locks, blocked spawn/inert terminal and natural restart.

Contact clocks **1506/1590ms** after16/100ms contact frames give a full500ms
from observed landing; this is accepted frame-delayed observation, as in
[GLM-5.3 MAX](glm53-max-review.md), not the premature1490ms finding in max/high.
Automatic-gravity cancellation of rotation history remains an unresolved
policy and receives no new deduction. Spawn row choice alone is not penalized.

This is focused conformance testing, not an exhaustive state-space proof,
endurance playtest or official certification. Some boundary controls begin
from a legal fixture pose; finding5 additionally proves the public-action path
from the delivered spawn on the initialized legal stack. Chromium DPR1 only;
physical touch, other browsers, high-DPI devices and native OS repeat are not
certified. Initial spawn screenshots use the application's ordinary randomness;
all substantive engine/key fixtures use documented deterministic seeds.
No generation was rerun, no implementation repaired, no commit/push/PR/archive
performed, and benchmark-runs.json/pricing.json/STATISTICS.md were not edited.

## Final verification

The full disposable-copy runner passes, including exact pinned outcomes,
Node/served-browser equality and15 unchanged delivered hashes. All six final
PNGs were inspected, and all owned temporary paths/servers/browsers removed.
`python3 scripts/benchmark.py render`, `python3 scripts/benchmark.py verify`
and `git diff --check` pass. The118 prior ranking entries remain identical
as parsed data; only this run's entry, its audit index section/artifacts,
its ranking report section, generated tables and required heading ordinals
were added/updated. Accounting and archival
remain with the orchestrator as instructed.
