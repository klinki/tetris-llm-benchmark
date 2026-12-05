# MiniMax M4 high / xhigh independent audit

**2026-12-05, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Actual identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**; native session
**01a24576-d753-7472-812f-dc6a26256e65**, turn
`01a24576-da34-78a3-8f0d-7b252c819106`.
The exact own rollout path is recorded in [evidence](minimax-m4-high-xhigh-evidence.json).
I audited high first, then xhigh, did all work myself and used no further
agents. No tested-model transcript, other-run transcript or `~/.t3` file was
read. Only my own session metadata/turn context was extracted from my own
Codex rollout. Generation effort, time, tokens, cost and quota have no quality
score effect. Quota recording and archival are parent responsibilities.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a24576-d753-7472-812f-dc6a26256e65`). Codex quota used by this review of 2 runs together (plus plan): 5-hour 0→22% (22 points), Weekly 3→6% (3 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| `minimax-m4-high` | 7.5 | 7.5 | 9.0 | 9.0 | 8.5 | **8.05** | 5 minor |
| `minimax-m4-xhigh` | 8.0 | 7.5 | 9.0 | 9.0 | 8.5 | **8.25** | 4 minor |

High correctness `10−5×0.5=7.5`; weighted
`7.5×.40+7.5×.20+9×.20+9×.10+8.5×.10=8.05`.
Xhigh correctness `10−4×0.5=8`; weighted **8.25** with the same other
categories. No critical or major defect was confirmed.
Both build and pass their unchanged own suites: **31/31 high, 60/60 xhigh**.
Both start and play in Chromium at1280×800 and390×844.
Passing audit assertions reproduce known defects as well as conforming paths.

## Confirmed findings: high

Coordinates use visible x0..9/y0..19 and canonical SRS origins. Native y is
visible y+20; high's compact O origin is canonical x+1. Fixtures initialize
legal stack, pose and clocks only. Rotations, moves, drops, scoring and locks
use delivered methods; no rule body or rotation eligibility is substituted.

1. **Minor — Landing frames shorten the lock delay.** Empty board, O r0 at
   **(3,17)**, level1 and zero clocks. Advance990ms in at most16ms steps,
   then16ms,483ms and1ms. There are zero stored cells at1489ms and **four
   at1490ms**, expected lock at1500ms after contact at1000ms plus500ms.
   Both16ms/100ms contact partitions reproduce1490ms. `update()` advances
   gravity first and then adds the whole frame to `lockTimer`
   ([game.ts](../minimax-m4-high/src/game.ts), update). Real browser RAF at
   both sizes agrees. The one-ms lower landing gives499ms after observed
   contact; that is the same frame-charging defect, not another deduction.

2. **Minor — Down entry turns old gravity time into soft-drop rows.** Empty
   board, O r0 **(3,0)**, advance800ms normal gravity, enable Down, advance1ms.
   Actual **y16 and16 points**; a fresh50ms cadence has not elapsed (even an
   immediate-entry policy allows only one row). Real ArrowDown and1ms through
   the unchanged RAF reproduce16 rows/points at both sizes. Entering Down
   while paused then resuming does too; grouped once. `softDropping` changes
   the interval without clearing the accumulated `fallTimer`. Fresh-phase
   Down correctly gives three rows/points in150ms.

3. **Minor — Travelling hard drop keeps stale rotation credit.** HD-SPIN-1:
   stack **(0,17),(0,19),(2,19)**, T r0 **(0,3)**, real CW to r1, independently
   verify ghost **(0,17)**, hard-drop14rows. Actual **128**, expected **28**
   drop points without the100-point mini bonus. Zero-distance controls at
   T r3 **(3,17)**, stack(5,17),(3,19),(5,19), real CW to r0 give the correct
   mini100; replacing(5,19) with(3,17) gives full400. Timed locks agree.
   Manual soft translation cancels credit correctly. `hardDrop()` retains
   `lastMoveWasRotation` even when travelling. Real CW/Space at both sizes
   reproduce travel128 and zero-travel100/400.

4. **Minor — Going airborne erases a retained lock clock.** Put L r1 at
   **(2,15)** with stack **(5,16),(6,17),(4,18)**. Step1ms; perform13 real
   alternating Right/Left moves, ending L1 **(3,15)** with13 resets; advance
   490ms. Real CCW uses the fourth SRS candidate (index3), reaching L0
   **(3,13)** airborne with clock490ms. One-ms steps land at **y14**509ms
   later, above the old lowest origin15. Actual clock is now **1ms** and
   locking occurs1008ms after rotation, **499ms after landing**. Expected
   retained490ms and only10ms remaining. `update()` sets `lockTimer=0`
   whenever not grounded; no new low or successful grounded reset justifies
   it. Both browser keyboard/RAF replays agree. Xhigh's identical fixture
   keeps490 and locks10ms after landing; independent landing time differs
   because its gravity clock pauses while grounded.

5. **Minor — Phone support panels clip and help overlaps the well.** At
   **390×844**, document width **437px**; hold canvas **x−24.75,width66**, next
   **x348.75,width66**. The left part of hold/labels cannot be reached by
   scrolling left from scrollX0; right content exceeds390. The225×450 board
   itself fits atx82.5,y212.40625, but help starts across the board's bottom.
   Original startup and later play/paused screenshots agree. Fixed cabinet
   width plus a0.75 CSS transform and negative margin do not produce a
   fitting layout. One grouped presentation finding, not separate deductions
   for each clipped panel or the overlapping help.

## Confirmed findings: xhigh

1. **Minor — The fifteenth lock reset locks immediately.** Empty board,
   grounded O r0 **(3,18)**, perform15 successful alternating Right/Left moves,
   then update1ms. Actual **four welded cells**, expected zero until the full
   500ms after the fifteenth reset. At14 moves the499/500ms control passes.
   A sixteenth move after100ms also cannot rescue the prematurely locked
   piece. `update()` sets `untilLock=0` when `lockResets>=15`
   ([game.ts](../minimax-m4-xhigh/src/game.ts), update), instead of allowing
   the last reset's500ms to run while refusing further resets. Both real-key
   browser replays weld at1ms. The own cap test explicitly expects this early
   lock; passing that test is not conformance.

2. **Minor — Down entry spends old gravity time.** Same800ms/Down/1ms fixture
   as high: actual **16rows/16points**, including paused entry and both
   browser sizes. `setSoftDrop()` only sets a flag. `update()` subtracts the
   old fall clock from the new shorter interval; a negative `untilFall`
   creates additional apparent time. Fresh-phase150ms Down gives3/3.

3. **Minor — Hard-drop travel preserves stale rotation credit.** The exact
   HD-SPIN-1 high fixture gives **128 rather than28**. Real browser CW/Space
   matches. Zero-travel mini/full hard and timed controls correctly score
   **100/400**, and manual soft rows cancel eligibility. `hardDrop()` even
   comments that the turn flag deliberately survives a travelling drop.
   One spin-history minor under the adopted policy.

4. **Minor — Phone supporting panels clip outside the viewport.** At
   **390×844**, document width **487px**. Hold canvas **x−97,width120**, score
   **x−84,width96**, next **x365,width120**. Most held-piece and score content
   is off the unreachable left edge and next extends right. The300×600
   board fits atx45,y52. Original startup, play and paused screenshots agree.
   The584px horizontal cabinet has no narrow-screen layout. One support
   layout deduction; no claim that the playfield itself is clipped.

## Calibration and category rationale

The closest [M4 max audit](minimax-m4-max-review.md), **8.25** with
8/7.5/9/9/8.5, is the main calibration. High shares its landing and soft-entry
minors, fixes no-clear combo and fresh restart bags, but adds stale hard-drop
credit, retained-clock erasure and phone support clipping. Xhigh fixes landing
and retained clocks, but has the premature-reset minor. Its four total minors
therefore give the same8.25 as max. Both preserve no-clear B2B and award no
combo bonus on no-clear locks; there is no inherited max combo finding.

The [M3.1 Flash audit](minimax-m31-flash-review.md) assigns the same single
minor to landing, soft entry, reset-cap defects and HD-SPIN-1. Fifth-kick
promotion and manual-soft spin cancellation now pass in these M4 deliveries.
The [Neon xhigh review](gemini-4-neon-xhigh-review.md) calibrates the separate
retained-airborne-clock minor; [Neon low](gemini-4-neon-low-review.md)
calibrates supporting-panel clipping even with a fully visible field. Ordinary,
full/mini, B2B, combo and PC scoring all work, so neither merits the broad
missing-scoring major used for M3.1 max. Related manifestations are grouped;
no defect also lowers the other category scores. Spawn-position/visibility,
automatic-gravity spin history, high-level gravity floors and held-key repeats
retain the existing audit-agreement interpretation without new deductions.

**Own tests7.5 each.** High delivers31 deterministic node:test cases,
588 lines. They cover shape counts/bounds and selected exact states/kicks;
three helper bags and peek; scoring helpers for normal/full/mini/B2B/combo/PC
and levels; board bounds/compaction; seeded games, walls, actual I wall/T
floor kicks and trapped rotation;999/1000ms gravity and soft points; exact
hard distance/welds; obstructed O ghost; integrated single, consecutive B2B
Tetrises/combo, PC1, full zero/single with real rotation and nonrotation
control; hold/retrieval,499/500ms lock, reset exhaustion, pause, blocked and
wholly hidden top-out, restart, short seeded random play and a real static
server/traversal test. This is comparable to max's29-case7.5 suite. It omits
full canonical/kick oracles, landing/retained/soft-entry transitions, precise
15th/16th controls, mini/fifth-kick/HD-SPIN-1 integration, PC2–4/B2B-PC and
level crossing, fresh restart bags, keyboard and layout tests.

Xhigh delivers60 cases,692 test lines including35 helper lines. Ten helper
bags plus reproducibility/streak checks; shape uniqueness, rotation-cycle,
colors and basic kick invariants; board bounds/clears; gravity/levels;
normal/full/mini/combo/B2B/no-clear/PC1/4/B2B-PC scoring at the Scorer unit;
actual game opening bag/queue, exact hard/soft points, obstructed ghost,
walls/stack collision, I wall kick and real quarter turns, gravity, contact
499/500ms, grounded reset and a lower-row refresh; hold orientation/reuse,
integrated single/PC1, real full-spin single through timed/zero hard lock,
blocked/natural top-out, pause and restart. Spin helper tests assign the
turn/kick arguments and earn unit rather than integrated credit. It lacks
exact independent SRS tables/states, integrated normal2–4/B2B/combo/mini/
fifth-kick/PC2–4, retained/soft-entry/HD-SPIN-1/hidden-lock probes, keyboard
and browser checks; its cap assertion endorses a defect. Greater case count
alone does not exceed max/high's7.5 meaningful breadth. Our probes earn no
own-test credit.

**Code9.0 / simplicity9.0 each.** High has1,229 source TS lines in nine
focused modules; xhigh1,050 in eleven. Both use strict TS, no runtime
dependencies, injectable RNG, DOM-free rules, small board/randomizer/scoring
modules and direct input/canvas entry points. High's typed events support
line flash, toast and chain HUD with proportionate machinery; xhigh's smaller
Scorer/piece/spin split stays easy to follow. Readable names and comments,
explicit SRS data and plain native Node build/test/server tooling justify9s.
There is no code golf, unnecessary framework or broad abstraction layer.

**Browser UX8.5 each.** Clear colors, square cells, grid/ghost, hold/next,
DOM score/level/line counters, complete key legend, real required aliases,
custom DAS/ARR, blur release, high-DPI canvas sizing and pause/game-over
feedback support play. High has five previews plus clear/chain feedback and
visibility pause; xhigh has three previews and canvas labels/status role.
Desktop layouts fit cleanly. The confirmed phone layout defect is deducted
only from correctness. Neither supplies touch controls or a rich accessible
alternative to the canvas; no extra correctness deduction. Six screenshots
per run (original startup, fixture play, pause at both sizes), **12 total**,
were visually inspected. Forwarded paint calls independently match all four
ghost cells and24 high/16 xhigh hold+next blocks. No application page error
or failed asset; harmless favicon responses excluded.

## Reproduction, preservation and limits

```sh
python3 .audit/run-minimax-m4-high-xhigh-audit.py --offline --review
```

[Runner](run-minimax-m4-high-xhigh-audit.py),
[engine probes](minimax-m4-high-xhigh-audit.mjs),
[browser probes](minimax-m4-high-xhigh-browser.cjs),
[recorded evidence](minimax-m4-high-xhigh-evidence.json).
`--engine-only` skips Chromium; omit `--review` for noninteractive cleanup.
Installed Playwright1.64.0 / Chromium156.0.8078.4 was used, with no browser
or package download (offline npm ci).

Fresh random disposable copies run `npm ci --ignore-scripts --offline`,
`npm run build`, unchanged `npm test` and probes. The initial sandboxed
high test was30/31 solely because localhost listen returned EPERM; the
permitted unchanged rerun is31/31, not a delivered-test defect. Both final
servers use41000. High's own unchanged server test chooses its own ephemeral
port. Copies, servers, browsers, profiles, screenshots/logs and temporary
preparation scripts were removed after visual inspection. Authored files,
HTML, servers and tests were never edited. Emitted dist/main.js receives an
observation handle only; controlled RAF/performance clocks and forwarding
canvas observation do not replace application rule bodies. Xhigh's adapter
aliases score fields to its native Scorer. High line animation is settled
using the delivered250ms update between fixture locks. All delivered hashes
are equal before/after/copy; STATISTICS.md and generated dist/node_modules
are excluded as instructed. Exact manifest and12 screenshot hashes remain.

Coverage:28 canonical states,48 ordered non-O kick lists and576 real
obstructed outcomes each;100 actual bags, hold/ghost/drop, compaction,
stationary/reset15/contact/ledge/lower/retained clocks,20 levels/60–144Hz,
soft entry/release/hold clocks; normal1–4, PC1–4, B2B-PC, B2B continuation/
break, combo/crossing; full/mini zero/single hard and timed, full double/
triple, all mini facings, real fifth-kick promotion, nonrotation/two-corner/
failed-action controls, HD-SPIN-1/manual-soft; blocked spawn/inert terminal
state, wholly-hidden/partial locks, restart state and fresh opening bags.
All recorded engine results match served modules at both browser sizes;
real keys independently replay controls and findings, natural top-out and R.

Sampling is not exhaustive proof over all stacks, spins or long gameplay.
Legal pose fixtures do not claim every stack was built from an empty board.
Physical touch/high-DPI hardware, native OS repeats, other browsers and long
soak play were not certified. The xhigh premature cap masks some combined
cap/airborne scenarios; a13-reset real upward-kick fixture isolates retained
clocks independently. Earlier observer setup/cavity corrections affected
the audit only, with failed copies/owned processes cleaned each time.

## Repository validation

- `python3 scripts/benchmark.py render`: passed.
- `python3 scripts/benchmark.py verify`: passed.
- `node .audit/verify-ranking.mjs`: passed,114 score rows and705 local links;
  half-point categories, totals, deductions, ordering and tables checked.
- All112 previously scored entries are identical to HEAD. Final hashes are
  unchanged:18 high and26 xhigh files, statistics excluded; temp roots absent.
- Prior scores are preserved; only these two entries are added by this audit.
- No registry, pricing, STATISTICS.md, delivered implementation, commit,
  push, PR, archive or model-generation action was performed.
