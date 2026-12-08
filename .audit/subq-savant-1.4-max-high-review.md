# SubQ Savant 1.4 max / high independent audit

**2026-12-08, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Actual identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**; native session
**01a256a9-5dfe-7503-bc27-dbd29a1774c1**, turn
`01a256a9-5fcc-7113-90aa-de8cbafcb455`.
[Own review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Af7ae2db5-d317-41b1-80b7-8160c8f6c5fb%3Adelegate-task%3A8dc5bff4-188a-4110-841f-2263963a5402)
metadata confirms Codex, gpt-6.1-sol and a subagent relationship to the
orchestrator. The exact own rollout path, identity and thread metadata are
in [evidence](subq-savant-1.4-max-high-evidence.json).

I reviewed **max first, then high**, performed the audit and scoring myself,
and did not delegate. No tested-model transcript, other-run transcript or
`~/.t3` file was read. Only my own native session metadata/turn context was
extracted. Generation effort, time, tokens, cost, quota and the supplied
macOS generation sandbox context have no quality-score effect. Both runs
are T3 Code / OpenCode, registry model `subq-savant-1.4-free`, provider
`opencode`.
Quota recording, accounting reconciliation and run-project archival remain
orchestrator responsibilities; this review does not claim lifecycle completion.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a256a9-5dfe-7503-bc27-dbd29a1774c1`). Codex quota used by this review of 2 runs together (plus plan): 5-hour 0→17% (17 points), Weekly 81→83% (2 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| `subq-savant-1.4-free-max` | 5.5 | 6.5 | 9.0 | 9.0 | 8.0 | **7.00** | 1 major, 6 minor |
| `subq-savant-1.4-free-high` | 5.5 | 5.5 | 9.0 | 9.0 | 8.5 | **6.85** | 1 major, 6 minor |

Each correctness score is `10−1.5−6×0.5=5.5`.
Max: `5.5×.40+6.5×.20+9×.20+9×.10+8×.10=7.00`.
High: `5.5×.40+5.5×.20+9×.20+9×.10+8.5×.10=6.85`.
Both build, start, play and pass their unchanged own suites:
**21/21 max, 10/10 high**. No critical finding applies. Passing the audit
runner reproduces known defects as well as conforming behavior.

## Method and reproduction

Read TETRIS.md, RANKING.md's scoring/conformance policy, SPEC/HD-SPIN-1,
REVIEW_BRIEF.md, every delivered source/test/config/server/HTML/CSS file,
and the M4 max, high/xhigh, low/medium and HungerG audits. The independent
canonical SRS oracle and broad fixtures derive from the calibrated M4
high/xhigh audit; API adapters, targeted witnesses and final judgments are mine.
GLM-5.3, DeepSeek and Gemini Neon reviews further calibrate spin grouping,
buffer cell loss, scoring omissions and own-test coverage.

```sh
python3 .audit/run-subq-savant-1.4-max-high-audit.py --offline
# Pause after each run for screenshot inspection, before automatic deletion:
python3 .audit/run-subq-savant-1.4-max-high-audit.py --offline --review
```

[Runner](run-subq-savant-1.4-max-high-audit.py),
[engine probes](subq-savant-1.4-max-high-audit.mjs),
[Chromium probes](subq-savant-1.4-max-high-browser.cjs),
[evidence/SHA-256 inventories](subq-savant-1.4-max-high-evidence.json).
`--engine-only` skips Chromium; `--effort max|high` selects a run.
`--observe` records development diagnostics without pinning outcomes.

Fresh random `/tmp` copies use locked offline `npm ci --ignore-scripts`,
an explicit build and unchanged `npm test`. Max's server serves its root,
including root index.html and dist/main.js. High's own copy-assets script
puts index.html/style.css in **dist**, which its server correctly serves;
there is no missing-index finding. Its server hardcodes8321, so a temporary
Node launcher redirects only `http.Server.listen`'s port argument to free
**41000**. Max uses its delivered PORT option. Neither server's static
routing, authored source, own tests or HTML was edited.

Only emitted observation handles and a separate emitted probe module were
added to the copies. Controlled RAF/performance clocks and forwarding
canvas observations leave application rule bodies unchanged. Max engine
soft-drop timing calls its delivered Input class and then Game.update, in
the production order. Node outcomes equal the served engine outcomes at
**1280×800 and390×844**, including every targeted finding. Real keyboard
listeners separately replay required aliases, spin/landing/retained clocks,
I rotation, partial-buffer lock, PC/double clear, hold, natural top-out and R.
All **12 final PNGs** (startup/play/game-over at both sizes for both runs)
were visually inspected; their hashes remain in evidence. Installed
**Playwright1.64.0 / Chromium156.0.8078.4**; nothing downloaded.

Coordinates below are visible x0..9/y0..19, canonical SRS origins. Native
storage adds2 to y; cropped O origins add1 to x. Fixtures only initialize
legal stack/pose and clocks. Actual delivered movement, rotation, drops,
scoring and locks perform transitions. Spin credit and successful rotation
outcomes are never assigned.

## Max: confirmed findings

1. **Major — Multi-line clears delete the wrong rows and corrupt the stack.**
   [board.ts](../subq-savant-1.4-free-max/src/board.ts), clearLines.
   Fill rows18 and19 except the four cells of grounded O r0 `(3,18)`;
   zero-distance Space completes both. Actual lines2/score300, but **ten
   cells remain in a full bottom row**; expected an empty board after the
   two removed rows. This witness demonstrates compaction independently
   of the separately missing PC bonus. Filling rows16/18 with marker
   `(2,15)` reports2 clears but leaves a full row17 and deletes the marker;
   a four-row PC leaves **20 cells**, two full bottom rows. In the focused
   board controls, actual/expected cell counts are10/1,11/2 and20/1.
   `clearLines()` computes original row indexes, then for each descending
   index performs splice followed immediately by unshift. The unshift
   changes the indexes of rows still to remove. Ordinary singles pass;
   related duplicate scoring/PC consequences are grouped as one common
   gameplay-corruption major. Both browser sizes reproduce the double.

2. **Minor — Zero-travel hard drop loses spins, and fifth-kick promotion is missing.**
   [game.ts](../subq-savant-1.4-free-max/src/game.ts), hardDrop/rotate/lock;
   [scoring.ts](../subq-savant-1.4-free-max/src/scoring.ts), detectTSpin.
   Stack `(5,17),(3,19),(5,19)`, T r3 `(3,17)`, real CW to r0; independent
   ghost confirms zero travel. Space gives **0**, expected mini100.
   Replace `(5,19)` by `(3,17)`: **0**, expected full400. Timed500ms locks
   correctly give100/400. Single-line controls give100 via Space instead
   of200/800; a full double gives300 instead of1200. `hardDrop()` always
   clears rotation credit, including when distance=0. HD-SPIN-1 travel
   correctly scores28, so no stale-travel deduction applies.
   Separately, stack `(4,15),(6,15),(6,17),(3,18),(6,18),(3,16)` and T r1
   `(3,17)`, real CW uses **fifth candidate** to r2 `(4,15)`. Timed500ms
   gives **100**, expected full400: the classifier never records/promotes
   the fifth kick. Four ordinary mini facings correctly give100 timed.
   These related spin-history/classifier edges form **one minor**, following
   GLM-5.3 low's grouped spin-edge precedent. Real browser keys confirm
   zero-travel losses and the timed fifth-kick100 at both sizes.

3. **Minor — Perfect-clear bonuses are absent.**
   [game.ts](../subq-savant-1.4-free-max/src/game.ts), lock;
   [scoring.ts](../subq-savant-1.4-free-max/src/scoring.ts), lineClearPoints.
   Fill row19 at x0,1,2,7,8,9, place I r0 `(3,18)` and zero-drop. The board
   is empty and lines1, but score is **100**, expected **900** (single100
   +PC800). This clean single isolates the omission from finding1's
   multi-line corruption. There is no empty-board bonus branch. PC2–4
   record300/500/800 instead of1500/2300/2800, with finding1 also leaving
   cells; those manifestations are not additional deductions. The Tetris /
   no-clear / Tetris-PC sequence totals2000 instead of5200. Normal scores,
   combos, ordinary B2B continuation and break work. Both keyboard PC1
   replays give100 with an empty board. This follows the isolated PC minor
   in Gemini Neon and earlier cohorts.

4. **Minor — Landing frames shorten the500ms lock delay.**
   [game.ts](../subq-savant-1.4-free-max/src/game.ts), update.
   Empty board, O r0 `(3,17)`, level1/zero clocks. Advance990ms in at most
   16ms steps, then16,483,1. No stored cells at1489; **four at1490ms**,
   expected first gravity contact1000 plus500ms, i.e.1500. Both16ms and
   100ms landing partitions lock1490. `update()` charges the entire landing
   frame to lockTimer after gravity lands. Unchanged RAF reproduces1490
   at both sizes. One-ms lower-land controls give499ms after observed
   contact; that is the same defect, not an extra deduction.

5. **Minor — Going airborne erases retained lock time and the reset budget.**
   [game.ts](../subq-savant-1.4-free-max/src/game.ts), afterMove.
   L r1 `(2,15)`, supports `(5,16),(6,17),(4,18)`, step1ms,13 alternating
   Right/Left actions ending `(3,15)`, then490ms. Actual before rotation:
   clock490/resets12. Real CCW uses candidate4 to L r0 `(3,13)` airborne;
   clock/reset budget immediately become0. It lands at y14 **509ms**
   later, above the old lowest origin15, then locks **1008ms** after that CCW
   (499ms after landing), expected retained490 and only10ms left.
   No new lowest position justifies renewal.
   A cap control puts supports `(0,14),(1,14)` and O r0 `(-1,12)`, makes15
   alternating moves to `(0,12)`, waits400ms, moves Right off/updates1ms/
   Left back: clock400/resets15 becomes0/0 and after another100ms only
   the two supports remain, expected six cells after locking. This is the
   same airborne state loss, charged once. Real L keyboard/RAF agrees.

6. **Minor — Restart reuses a partial old seven-bag.**
   [game.ts](../subq-savant-1.4-free-max/src/game.ts), reset;
   [bag.ts](../subq-savant-1.4-free-max/src/bag.ts), Bag.
   With the probe's documented LCG seed42, hard-drop naturally to game-over
   (**12 drops**), press R, collect seven active types while clearing between
   actual drops. Actual **I,O,J,Z,Z,T,L**, six distinct types, no S. Expected
   a fresh seven-type bag. Seeds1/2/42 all give six unique types. Fresh
   games pass100 actual bags. `reset()` empties nextQueue but never resets
   Bag.pieces. Board, hold, stats and spawn clocks otherwise reset. Both
   browser sizes reproduce exactly the same seven-piece sequence.

7. **Minor — A legal partially visible lock silently loses an above-buffer mino.**
   [board.ts](../subq-savant-1.4-free-max/src/board.ts), lock;
   [game.ts](../subq-savant-1.4-free-max/src/game.ts), rotate/lock.
   Stack `(5,1),(3,1),(6,1)`, I r0 `(3,-1)`, next O independently open.
   Real CW uses the correct fifth kick to r1 **`(4,-3)`**, cells x6 at
   y−3,−2,−1,0; ghost confirms zero travel. Space continues with an O,
   `over=false`, but **six stored cells** (three supports +three I cells),
   expected seven. The y−3 mino is silently discarded because native y<0;
   its visible cell correctly prevents wholly-hidden lock-out. Both real-key
   browser replays agree. The two-row buffer permits the rotation, then
   `Board.lock` drops the out-of-buffer mino. This is one buffer cell-loss
   minor, following HungerG's partial-boundary calibration. Ordinary
   wholly-hidden lock-out, stored partial locks and blocked spawn pass.

## High: confirmed findings

1. **Major — I-piece `0→3` and `3→0` kick lists are interchanged.**
   [pieces.ts](../subq-savant-1.4-free-high/src/pieces.ts), I_KICKS.
   All28 canonical states and46/48 non-O ordered lists match, but the two
   I lists contain each other's offsets. There are **12 differences in576
   independently obstructed real rotations**. Minimal empty-field witness:
   I r0 `(0,17)`, CCW. Canonical SRS reaches r3 **`(-1,15)`**
   via its fourth candidate; actual rotation fails and remains r0 `(0,17)`.
   An I r3 `(-1,8)` with stack `(4,9)`, CW, should reach r0 `(0,8)` via
   canonical second candidate; actual reaches **`(1,9)`** via its fifth.
   I r0 `(3,17)`, CCW gives `(1,16)` instead of`(2,15)`. Max's oracle-
   conforming implementation provides the controls. Both browser sizes
   reproduce the first failure. This is an ordinary floor/wall feature
   defect, calibrated as one SRS major like HungerG/DeepSeek, rather than
   two list deductions or a ceiling-only minor.

2. **Minor — Zero-distance Space discards spins; fifth-kick promotion is missing.**
   [game.ts](../subq-savant-1.4-free-high/src/game.ts), hardDrop/detectTSpin.
   Exact max finding2 fixtures give **0/0** through zero-travel Space versus
   mini100/full400, while timed locks give100/400. Singles give100 instead
   of200/800, full double300 instead of1200; ordinary four-facing timed
   minis give100 and timed full triple1600. HD-SPIN-1 travel correctly gives
   28. The real fifth-kick r1 `(3,17)` to r2 `(4,15)` fixture gives **100**
   through timed lock instead of400, since the classifier has no kick index.
   The same grouped one-minor spin treatment as max/GLM-5.3 applies;
   real keys/RAF reproduce zero-travel and fifth-kick results at both sizes.

3. **Minor — A chained Tetris perfect clear receives only the ordinary PC bonus.**
   [scoring.ts](../subq-savant-1.4-free-high/src/scoring.ts), scoreLineClear.
   Fill rows16–19 except x4, keep stray `(0,10)`, I r1 `(2,16)` and
   zero-drop:800 and B2B armed. Clear fixture stack, zero-drop O r0 `(7,18)`
   without clearing a row to end the combo, preserving B2B. Refill rows16–19
   except x4 with no stray, zero-drop I r1 `(2,16)`. Actual cumulative score
   **4000**, expected **5200**: second clear1200 plus PC**2000**, expected
   PC**3200**. `PERFECT_CLEAR_SCORES[4]` always stays2000. PC1–4 in a fresh
   chain correctly give900/1500/2300/2800; B2B/no-clear/combo controls pass.
   Node and both served-engine runs agree. This matches the narrow M4 /
   DeepSeek PC-variant minor, not missing all advanced scoring.

4. **Minor — Landing updates charge pre-contact time to lock delay.**
   [game.ts](../subq-savant-1.4-free-high/src/game.ts), update.
   Exact max finding4 O `(3,17)` sequence locks at **1490 rather than1500ms**;
   both16/100ms contact partitions and real browser RAF reproduce it.
   Gravity runs first, then the whole delta is charged to grounded lockTimer.
   Ordinary499/500, grounded resets, full fifteenth allowance, failed-action
   clocks and the sixteenth-action control otherwise pass.

5. **Minor — Airborne updates erase retained lock time and reset usage.**
   [game.ts](../subq-savant-1.4-free-high/src/game.ts), update/onPieceMoved.
   Exact max finding5 L/support/13-move fixture has clock490/resets13 before
   CCW, retains them immediately at airborne L0 `(3,13)`, but the next
   airborne update resets both. It lands at y14 after509ms, locks at1008ms,
   with a fresh499ms after contact instead of10ms remaining. No new low
   was reached. The two-support cap control erases400ms/resets15 and
   returns with clock0/resets1, delaying lock beyond the remaining100ms.
   One airborne retained-state deduction. Both L browser replays agree.

6. **Minor — Down entry turns old gravity time into16 scored soft rows.**
   [game.ts](../subq-savant-1.4-free-high/src/game.ts), setSoftDrop/update.
   O r0 `(3,0)`, level1/zero clocks; advance800ms normal gravity, enable
   Down and advance1ms. Actual **y16, score16**; expected a fresh50ms
   cadence, at most one row under an immediate-entry policy. `setSoftDrop`
   only switches a flag; update spends old dropTimer against50ms instead
   of1000ms. Fresh-phase Down150ms correctly gives3rows/3points. Both real
   ArrowDown/RAF replays confirm16. Max's separate Input cadence gives one
   immediate row and does not have this finding.

7. **Minor — Partial above-buffer locks silently lose a mino.**
   [board.ts](../subq-savant-1.4-free-high/src/board.ts), set/lock;
   [game.ts](../subq-savant-1.4-free-high/src/game.ts), lockPiece.
   Exact max finding7 stack/pose/next-O/fifth-CW fixture reaches I r1
   `(4,-3)` with zero ghost travel. Space stores **six instead of seven**
   cells and continues with O. The mino at y−3 is ignored by Board.set;
   the visible y0 mino prevents hidden lock-out. This `0→1` I transition
   is correct, so the loss is independent of high's wrong two kick lists.
   Node and real keyboard checks at both sizes agree. Stored hidden/partial
   controls and blocked-spawn/inert-terminal controls otherwise pass.

## Calibration and category rationale

The primary M4 calibrations score7.00–8.25 with clean ordinary SRS/clears
and roughly4–8 minors. Here max has common multi-line stack corruption;
high has wrong ordinary I rotations. Each receives one **major** under the
broken-required-feature/common-corruption rule. Neither prevents startup
or ordinary play, so no critical finding applies. HungerG's broad kick
failure and DeepSeek high's I offsets establish high's SRS severity.
Contact, retained clocks, bag restart, soft entry, PC variants and partial
boundary cell loss use the same minor severities as those cohorts.

Zero-distance history loss and fifth-kick misclassification are grouped
once as related spin edges, following GLM-5.3 low; no second deduction for
lost spin B2B, double/triple Space consequences, failed-action Space credit
or hard mini-facing zeros. Missing max PC is isolated by its clean single;
its broken multi-line compaction is separately reproduced without relying
on PC scoring. High's B2B-PC variant has one narrow scoring deduction.
No finding is deducted again in tests, code, simplicity or UX.

**Own tests6.5 max:**21 deterministic Node cases/256 test lines. Complete
helper bags, four-cell counts in28 states, buffer spawns, bounds/one-row
compaction, monotone gravity and level helpers, exact normal/spin/mini/B2B/
combo scoring units, corner classifier controls, opening state/queue,
actual walls, one soft row/point, exact hard points/count against own floor
ghost, floor ghost collision, one real I wall kick, restricted/post-lock
held retrieval, grounded delay, repeated successful moves, an exact
integrated single, blocked spawn and state restart. The cap test waits a
full500ms after its final action and cannot establish that the sixteenth
move refused another reset. The21 cases cover substantially more basic
behavior than M4 low5.5 but lack M4 medium7.0's integrated spin/PC/B2B/combo/
level-crossing breadth. No canonical state/kick oracle, independent blocked
ghost, exact fifteenth/sixteenth, contact/retained/soft-entry clocks,
normal multi-clears, integrated spins/PCs, hidden/partial loss, actual
gravity cadence, fresh restart bags or input/browser tests exist. Audit
probes earn no delivered-test credit.

**Own tests5.5 high:**10 deterministic cases/180 lines. Fifty helper bags,
one-row compaction/marker, monotone gravity unit checks, only I r0/r1 row/
column geometry plus modulo wrapping, CW kick-list lengths, exact score
units for normal1–4/level/B2B/combo/PC1/full-double/mini-double, hard-drop
positive score/four welded cells, restricted/post-lock hold availability,
blocked spawn and eventual gravity/lock after a single30000ms update.
That last case establishes eventual locking, not the500ms boundary. There
is no actual movement/rotation/kick outcome, exact drop score, independent
ghost, hold retrieval, line/advanced-score integration, precise lock/cap/
retention, actual gravity boundary/level crossing, hidden/partial top-out,
restart or browser/input assertion. This is the meaningful but narrow5.5
smoke tier, below max and the7–7.5 M4/HungerG suites; helper breadth and
case count do not create missing engine-integration credit.

**Code9.0 / simplicity9.0 each:**max1089 source TypeScript lines in eight
modules, high929 in seven. Strict TypeScript, DOM-free rules, injected RNG,
focused board/bag/piece/scoring/render/input boundaries, ordinary named
methods and comments, standard tsc/Node tooling and no runtime dependencies.
High rotates explicit spawn matrices about their canonical size; max
spells out all states. Both remain easy to follow without code golf,
frameworks or unnecessary architecture. Max's separate Input class and
high's modest entry-point input logic are proportionate. Public mutable
state and compile-time privacy require caller discipline, as in the9.0
calibrations. Rule defects are assessed in correctness only.

**Browser UX8.0 max /8.5 high:**both provide distinct seven-color square
blocks, grid/ghost, five current previews, hold, score/level/line labels,
DPR-backed canvas, game-over/R feedback, all required keyboard aliases,
custom DAS/ARR and blur release. Both full cabinets fit at both viewports
without overflow or clipped information. Max's desktop well is350×700;
phone190×380 atx24/y232. High's desktop well300×600; phone about165.48×330.97
atx35.03/y230.52. High supplies a complete visible key legend that wraps
below the cabinet and remains inside the phone viewport; max has none in
its live page, only its README. Max dims used hold and sizes its canvas
with the viewport; high's responsive whole-canvas scaling yields very small
phone panel labels. Both are visually restrained and playable with a
keyboard, without touch buttons, pause, scoring feedback or richer
accessibility/state announcements. The half-point UX difference reflects
control discoverability, not a second correctness penalty.

## Coverage limits and repository validation

Coverage per run:28 canonical states,48 ordered non-O kick lists and576
obstructed outcomes;100 actual bags; hold/retrieval, obstructed ghosts/
independent landing coordinates/four cells/drop points; adjacent/nonadjacent
compaction; grounded499/500, reset/cap/failed actions, contact partitions,
ledge safety, new-lowest and airborne retained clocks;20 levels/60–144Hz
remainders, soft entry/release/hold phase; normal1–4, PC1–4/B2B-PC, B2B
continuation/break/no-clear retention, combos/level crossing; actual hard/
timed full/mini zero/single/double/triple, four mini facings, real fifth-kick
promotion, two-corner/no-rotation/failed controls and HD-SPIN-1/manual-soft;
hidden/partial/above-buffer/blocked top-out, inert terminal state and fresh
restart bags. Engine data agree in Node and both served Chromium contexts;
real keyboard controls and canvas ghost geometry are separately checked.

Sampling is not exhaustive proof over all stacks or long games. Legal
stack/pose fixtures do not assert an entire stack was built from an empty
board. Only Chromium was tested; physical touch/high-DPI hardware, native
OS repeat and other browsers were not certified. Automatic-gravity spin
history, high-level gravity floor/cap and spawn-height variants are not new
deductions. One sandboxed audit attempt could not bind localhost and was
cleaned up; the authorized local run then used free41000. A preliminary
ledge control was corrected to keep both initial O positions supported;
the final cap control and exact expected ghost-path observers pass.
These audit-development changes did not alter delivery or scores.

All17 delivered hashes per run, excluding STATISTICS.md and generated
node_modules/dist, match before/after and the authored temporary copies.
Every final owned browser/context/server and random copy/log/PNG was removed.
No implementation, registry, pricing or STATISTICS.md was edited; no model
generation, commit, push, PR or project archival action was performed.
Final validation results are recorded in the evidence and below.


- `python3 scripts/benchmark.py render`: passed.
- `python3 scripts/benchmark.py verify`: passed.
- `node .audit/verify-ranking.mjs`: passed,118 score rows and727 local links;
  half-point categories, weighted totals, deductions, ordering and tables.
- All116 preexisting ranking entries are byte-for-byte equivalent as parsed
  JSON. Only these two entries were added; generated rank numbers and audit
  headings were updated mechanically. The stale implementation count was
  reconciled to118.
- Both17-file delivered inventories remain unchanged. Both final temporary
  roots are absent; all owned Chromium contexts/browsers and server groups
  were closed. Registry, pricing and STATISTICS.md have no Git changes.
