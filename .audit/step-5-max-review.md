# Step 5 max independent quality audit

**2026-12-30, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, T3 Code / Codex.**
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a2c409-8191-7420-b161-f458b7fd1a5d`**, turn
`01a2c409-8304-7f72-bd0a-7fb3fb0c2c1a`.
The [evidence](step-5-max-evidence.json) records the exact own rollout path.
[Audit Step 5 max](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Ae30159ff-1580-4458-9978-86fca9934b8e%3Adelegate-task%3Af1519750-5afe-4f3d-89ed-fa3ca53ad6c5)
metadata confirms the independent Codex subagent relationship. I did the audit
myself, without delegation. Only my own native metadata and one character of
my own thread commentary were read; no tested-model transcript, other run's
transcript or `~/.t3` file was read. Effort, generation time, usage and price
have no effect on quality scores. Quota recording and isolated run-project
archival remain orchestrator work.

Run: **`step-5-max`**, Step 5, max reasoning, T3 Code / OpenCode (OpenCode Go).
Source: eight modules / **1513 TypeScript lines**, **858 CSS lines**, root
HTML, a small asset-copy script and a dist-only static server. All delivered
source, own tests and configuration were inspected. No delivered file was
edited; **18 delivered-file hashes**, excluding STATISTICS.md, are unchanged.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2c409-8191-7420-b161-f458b7fd1a5d`). Codex quota used by this review (prolite plan): Weekly 79→80% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 5.0 | 6.5 | 9.0 | 8.5 | 8.5 | **6.80** | 1 major, 7 minor |

Correctness `10−1.5−7×0.5=5.0`; weighted
`5×.40+6.5×.20+9×.20+8.5×.10+8.5×.10=6.80`.
Locked offline install, explicit build, **18/18 unchanged own tests**, and
natural Chromium startup/play pass. Successful replay means recorded outcomes
match, including defects; it is not a blanket conformance pass.

## Findings

Coordinates use visible x=0..9, y=0..19, canonical SRS local coordinates and
downward-positive y. The delivered cropped O origin is canonical x plus 1.
Fixtures initialize legal poses, stacks and clocks only; actual actions supply
rotation history, kicks, locking and score. Expected shapes, ordered offsets,
gravity formula and scores come from independent audit constants, never the
delivered tables or helpers.

1. **Major — Z's fourth state contains a disconnected mino.**
   [pieces.ts](../step-5-max/src/pieces.ts), `SHAPES.Z[3]`.
   On an empty field, Z r0 at (3,4), real CCW, produces local cells
   **(1,0),(0,1),(1,1),(2,2)**. Expected canonical Z r3 is
   **(1,0),(0,1),(1,1),(0,2)**. The actual (2,2) mino is disconnected
   from the other three, so this is a wrong tetromino, not a harmless origin
   convention. The 28-state oracle finds only Z3 wrong. All 48 ordered kick
   lists are correct, but **7 of 672** sampled rotation outcomes and two
   independently constructed Z kick witnesses differ from canonical behavior.
   Other piece states, both I floor kicks and the T floor kick pass. One
   grouped required-shape/SRS major, consistent with earlier geometry majors.

2. **Minor, grouped spin history — Zero-travel hard drop loses spin credit;
   fifth-test promotion is absent.**
   [game.ts](../step-5-max/src/game.ts), `hardDrop`, `rotate`, `detectTSpin`.
   Full pocket: blockers (5,17),(3,17),(3,19); T r3 (3,17), real CW to
   grounded r0 at the same origin. A zero-distance Space gives **0** rather
   than **400**. Add row 18 at x=0,1,2,6,7,8,9: the same path gives **100**
   rather than **800**. Waiting 500 ms instead gives the correct **400/800**;
   direct locking and failed soft-step followed by timed locking also pass.
   Timed full doubles/triples score **1200/1600**, while Space gives
   **300/500**. `hardDrop` replaces the rotation marker even for zero travel.

   Separately, T r1 (3,17), blockers
   (4,15),(6,15),(6,17),(3,18),(6,18),(3,16); real CW uses the fifth test
   to r2 (4,15). Timed locking gives mini **100**, expected promoted full
   **400**. The chosen test index is not retained. These history/promotion
   edges form one spin-recognition minor, following GLM-5.3/5.4's grouped
   treatment. Ordinary timed full/mini recognition and all four facings work;
   this is not a claim that every spin path is missing. Travelling hard drop
   and successful manual-soft cancellation retain established probe policy.

3. **Minor — Mini line clears use the wrong base score.**
   Same game file, `applyScore` mini table.
   Blockers (5,17),(3,19),(5,19), row 18 at x=0,1,2,6,7,8,9; T r3
   (3,17), real CW, then wait 500 ms. Actual mini single **100**, expected
   **200**. The event correctly identifies mini and one cleared row, so this
   arithmetic failure is isolated from Space's history problem. Direct lock
   and failed-soft/timed routes agree. Zero-line mini **100** is correct;
   the mini table's single/double entries are 100/200 rather than 200/400.
   This is the same narrow scoring minor as Step 5 default, charged once.

4. **Minor — Back-to-back four-line perfect clears miss 1200 bonus points.**
   Same game file, `applyScore` perfect-clear bonus.
   Build rows 16..19 except x=5, vertical I r1 (3,16), and retain a marker
   at (0,9): zero-drop scores **800**. Rebuild the well without the marker
   and zero-drop again in the same game. Actual second award **3250**,
   expected **4450**: 1200 B2B Tetris + 50 combo + **3200** B2B PC bonus.
   Actual total **4050**, expected **5250**. Inserting a no-clear piece
   gives **4000** rather than **5200**, so this is not solely combo math.
   The bonus always adds 2000 for four rows. Fresh PC tiers **900/1500/
   2300/2800**, normal clears, B2B continuity/break, combos and pre-clear
   level multiplication pass. Same chained-PC minor as Step 5 default/GLM low.

5. **Minor — Leaving support erases an exhausted retained lock clock.**
   Same game file, airborne branches in `resetLockDelay` and `update`.
   O r0 canonical (−1,12), supports (0,14),(1,14). Make 15 alternating
   Right/Left moves, starting Right; it finishes at x=0 with resets 15.
   Wait **400 ms**, Right to x=1, wait **50 ms** airborne, Left back to x=0.
   Actual remaining delay **500 ms**, expected **100 ms**. The airborne
   manipulation already erases the timer before another update. An exhausted
   L r1 (2,13), supports (5,14),(6,15),(4,16), likewise loses a retained
   **490 ms** on a real upward CCW kick; recontact above its prior low then
   grants **500 ms**, expected **10 ms**. Grounded 499/500 ms, successful/
   failed resets and all 15 ordinary reset intervals pass. One retained-clock
   minor, calibrated to Step 5 default and GLM-5.4.

6. **Minor — Reaching a new lower row never renews the reset allowance.**
   Same game file, descent and `resetLockDelay`.
   O r0 (−1,12), support (1,14), 15 alternating Right/Left moves, wait
   490 ms, then Right off the ledge. Let native gravity reach the floor at
   y=18. Actual resets still **15**, expected renewed **0**. Wait 400 ms,
   Left, then 100 ms: actual piece locks (five stored cells including the
   support), expected its newly reset 500 ms interval to remain active.

   A separate real downward fifth-test T kick starts r0 (4,13). Fill rows
   15..17 except (4,15),(4,16),(5,16),(4,17); add (4,13),(4,18). After 12
   timed alternating moves, CW reaches r1 (3,15), a new low, with resets
   **13**, expected **0**. No lowest-row renewal exists for either gravity
   or kicks. These are one allowance-renewal minor; repairing retained time
   alone would not repair it. Unlike GLM max, ordinary lower descent also fails.

7. **Minor, grouped hidden boundary — A reachable partial lock loses a
   mino and ends the game prematurely.**
   [board.ts](../step-5-max/src/board.ts), `merge`, and game `lockPiece`.
   Spawn T normally at r0 (3,−1); add supports (7,2),(8,2). Real CW then
   Right three times reaches grounded T r1 (6,−1), occupying
   (7,−1),(7,0),(8,0),(7,1). Queue I, whose spawn is independently open,
   then zero-distance Space. Actual **game over**, **5** stored cells;
   expected continued play with all **6** cells (two supports plus four T
   minos). `merge` discards every negative-y cell and treats any such cell
   as terminal, conflating partial placement with wholly hidden lock-out.
   Wholly hidden locking, ordinary/held/retrieved blocked spawns, inert
   terminal actions and fresh restart bags pass. One partial-boundary minor,
   matching the related premature-end/cell-loss group in Step 5 low.

8. **Minor — Mid-level gravity periods are inaccurate beyond rounding.**
   [game.ts](../step-5-max/src/game.ts), `GRAVITY_TABLE`/`gravityMs`.
   Independent formula is `1000×(0.8−(level−1)×0.007)^(level−1)` ms/row.
   At levels **5/6/7/8**, actual periods are **351/255/183/130 ms**,
   expected **355.196928/262.003550/189.677245/134.734731 ms**.
   At level 5, **704 ms** of actual unchanged browser RAF moves O **2**
   rows rather than **1**; at level 8, **526 ms** moves **4** rather than
   **3**. Both 60/144 Hz and all browser views reproduce this. Levels 1/2
   and the multiple-row loop/remainders work. All levels 1–20 are measured;
   the fixed 7 ms terminal floor at levels 16–20 is recorded but unscored
   under the existing floor policy. This is a modest roughly 2–4% mid-curve
   error, a minor rather than Muse max/Step 5 high's much larger progression
   major. Ordinary nearest-integer table rounding earns no extra deduction.

## Calibration and category rationale

The [default](step-5-default-review.md), [low/high](step-5-low-high-review.md),
[GLM-5.4 max](glm54-max-review.md) and [low](glm54-low-review.md) audits anchor
severity. There is no startup critical: delivered HTML/CSS are copied and the
constructor emits no premature callback. The single disconnected Z state
changes the required regular brick and its SRS collisions, earning the same
geometry-major treatment as prior noncanonical states. Spin history and fifth
promotion are grouped; exact mini arithmetic and chained-PC arithmetic require
separate repairs and follow default's separate minors. Retained time and lower
renewal remain distinct as in Kimi/GLM; partial loss/end is one boundary group.
Each defect is charged once. Gravity's modest mid-curve deviation is explicitly
distinguished from severe wrong-curve majors and unruled terminal floors.

**Own tests 6.5:** 18 deterministic smoke cases / 266 lines. Meaningful checks
cover ten helper bags, seeded reproducibility, exact two-line marker compaction,
one real I CW wall kick and T CCW wall kick, restricted/post-lock held retrieval,
empty O ghost and exact hard points/three checked welded cells, one soft row/
point, integrated single with exact drop/clear points, integrated single PC,
two actual consecutive Tetrises with exact combo/B2B totals, a genuine rotated
no-line mini, grounded 499/500 ms and pause/floor freeze, reset counter reaching
15, and blocked spawn. This broadly matches default's 6.5 tier: it adds a live
B2B chain and CCW wall outcome but lacks default's old-level crossing, full spin,
wholly hidden and restart assertions. The own mini-single test asserts the wrong
100-point expectation and earns no exact scoring credit. The gravity test only
checks its own table values, including the terminal cap; it never measures fall.
The cap case makes 20 moves without elapsed time between them, so it checks the
counter but would not catch repeated timer resets after the counter reaches 15.
There is no full geometry/kick oracle, obstructed ghost, exact four-cell weld,
actual gravity curve/multirow/phase, timed reset-window sequence, contact/ledge/
retention/renewal, full/advanced spin, remaining normal/PC tiers, B2B non-clear
continuity, hidden boundary, natural restart-bag or input/browser assertion.
This is below GLM 7–7.5's broader timing/input/scoring coverage. Audit probes earn
no own-test credit.

**Code 9.0 / simplicity 8.5:** focused strict TypeScript board, game, geometry,
randomizer, renderer, audio, types and entry modules; DOM-free engine, injectable
RNG/events, clear millisecond names, no runtime dependencies/framework, standard
tsc/Node workflow. Rule data is centralized and the flow is readable. Public
mutable state needs caller discipline. Renderer caches measured canvas metrics,
uses ResizeObserver/DPR and redraws a small board directly. The audio and 858-line
stylesheet add presentation code but stay straightforward; 1513 source lines are
proportionate and readable, with slightly more machinery than default's 9.0
simplicity tier. No rule defect is deducted again as a code-quality penalty.

**Browser UX 8.5:** clear colored square blocks, visible grid/outlined ghost,
dimmed used hold, five recognizable live previews, score/best/level/lines,
labeled start/resume/replay buttons, pause/blur/visibility handling, complete
required keys, OS lateral repeats and suppression for discrete rotations/drop/
hold. Canvas labels/fallback and a live announcer provide basic semantics.
Desktop well **322×644 at (469,103)** fits 1280×800; at 390×844, well
**342×684 at (24,83)** fits without horizontal clipping, and document height
is about **1364**. All seven touch controls, hold/stat panels and five previews
remain accessible by ordinary scrolling. The 49 px touch buttons work; DPR 2
backing sizes scale appropriately. Optional polish does not add correctness
credit. Phone support requires leaving the full-board view, native lateral
repeat is less controlled than DAS/ARR, muted labels are small, and game-over
copy advertises Enter/replay rather than R. A focused hidden overlay descendant
causes an ARIA warning. These are UX limits at the existing polished 8.5 tier,
not extra correctness findings. Shared natural preview confirms the support
panels; synthetic-clock full-page high-DPI captures show compositor omissions
of some static panel decorations, which are not charged to the implementation.

## Coverage, evidence and limits

```sh
python3 .audit/run-step-5-max-audit.py --offline
python3 .audit/run-step-5-max-audit.py --offline --engine-only
# Interactive screenshot inspection and shared T3 preview:
python3 .audit/run-step-5-max-audit.py --offline --record --shared-preview --review
```

[Runner](run-step-5-max-audit.py), [engine probes](step-5-max-audit.mjs),
[browser probes](step-5-max-browser.cjs), [evidence](step-5-max-evidence.json).
The engine adapts the Step 5 low/high probes and reuses the independent December
DeepSeek geometry/kick constants. The adapter only normalizes public names,
O origins and input flags; it does not replace delivered rules. The only copied
dist addition exposes observation handles and a fixture input-reset helper;
source, server and delivered tests remain unchanged. The server honors PORT.

- **532 outcome records**, exactly matching Node and served Chromium in three
  views: 1280×800 DPR 1/2 and 390×844 DPR 2. **28** states, **48** ordered
  non-O kick lists, **672** sampled rotations, **236** constructed candidate
  fixtures; four T candidates remain explicitly unconstructed (0→1/0→3
  index 3, 2→1/2→3 index 2). Correct tables do not earn a forced-action claim.
  The Z3 defect means affected fixtures are comparisons with canonical geometry,
  not a claim that every injected Z3 pose fits the delivered malformed shape.
- **100** live bags, centered/exact spawn records, hold restrictions/retrieval/
  blocked spawns/fresh clocks, all seven obstructed ghosts and hard-point/weld
  checks, normal/mini/full/facing/fifth-test/failed-action/locking routes,
  B2B/combo/PC/pre-clear-level paths, visible nonadjacent compaction, clocks,
  hidden locks, terminal guards and three natural restart opening bags.
- Formula helper boundaries and actual falling at **every level 1–20**,
  first/multi-row traces and actual browser RAF at 60/144 Hz. Raw update soft
  entry after 800 ms bursts, but real Down and pointer soft entry call
  `softDropStep`, which clears the phase: **one immediate row/point**, followed
  by the fresh 40 ms cadence. This raw-API observation is **unscored**.
  Automatic-gravity spin history, exact spawn row, terminal floor/extrapolation
  and ordinary frame-boundary landing quantization remain unscored policy limits.
- Chromium **156.0.8078.4**, installed Playwright only, no download. Natural
  unchanged startup and two falling rows after 2100 ms precede controlled-clock
  fixtures. Real required keys, Space/Down/hold/restart, pause/blur/repeat and a
  phone pointer action run through unchanged listeners/RAF. No page error or
  failed required asset; favicon is excluded. Natural/shared preview and saved
  ready/play/game-over/support screenshots were inspected; their hashes are
  recorded, then PNGs deleted. CSS overlay transitions are allowed to settle.
- All owned fresh copies, servers, browsers, logs and images are removed; the
  shared preview tab is closed. Initial local socket binding required sandbox
  escalation. All original/copied delivery hashes and protected registry/pricing
  hashes are unchanged. Final rendering/verification and prior-entry comparison
  are recorded in evidence. No commit, push, PR, model rerun or archive occurred.

This is deterministic fixture coverage, not exhaustive state-space, endurance,
physical phone, cross-browser or accessibility certification. Generation usage
accounting, reviewer quota recording and run-project archival remain separate.
