# Claude Sonnet 5.6 low / medium independent audit

**2026-12-22, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **low → medium**, personally, without delegation. Actual identity
read from my own native Codex `turn_context`: **model=gpt-6.1-sol,
effort=xhigh**, native session **01a29ee0-f973-70a0-9f9f-dfc55b47cac2**,
turn `01a29ee0-fe81-7220-8b22-6179b6212df0`. The exact rollout path is in
[evidence](sonnet56-low-medium-evidence.json). My own T3 thread metadata
also confirms Codex / gpt-6.1-sol and the independent subagent relationship:
[Audit Claude Sonnet 5.6 low + medium (Sol xhigh)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A7ef6f466-0b87-42b3-aab3-5c2a223b7638%3Adelegate-task%3A41e220a1-df5f-4661-8a91-42f3429627d1).
No tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Generation effort, time, tokens, cost and quota have no quality
score effect. Reviewer quota recording and isolated run-project archival
remain the orchestrator's steps; neither is claimed here. High and xhigh
are outside this review.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a29ee0-f973-70a0-9f9f-dfc55b47cac2`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 87→87% (0 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| low | 7.5 | 7.0 | 9.0 | 8.5 | 8.5 | **7.90** | 1 major, 2 minor |
| medium | 9.5 | 7.5 | 9.0 | 8.5 | 8.5 | **8.80** | 1 minor |

Half-point categories; weights 40/20/20/10/10. Low correctness is
`10−1.5−2×.5=7.5`; weighted `3.00+1.40+1.80+.85+.85=7.90`.
Medium correctness is `10−.5=9.5`; weighted
`3.80+1.50+1.80+.85+.85=8.80`. Both install, build, pass all **12/12 and
17/17 unchanged own tests**, and start at both browser sizes. Low remains
playable through manual drops, so its stopped automatic gravity is a major
required-feature defect, rather than a critical start/unplayability failure.
Passing audit assertions reproduce known defects as well as conforming paths.

## Low findings

Native coordinates use x=0..9, stored y=0..39; y=20 is the first visible row.
The board has 20 visible rows and 20 hidden rows. Engine fixtures set legal
poses, stacks and clocks, then use delivered actions. No spin eligibility,
rotation result, scoring function or game-rule body is injected.

1. **Major — The browser controller continuously resets normal gravity.**
   [input.ts](../claude-sonnet-5-6-low/src/input.ts), `Input.update`, calls
   `game.setSoftDrop(this.softDrop)` every frame. In
   [game.ts](../claude-sonnet-5-6-low/src/game.ts), `setSoftDrop(false)` clears
   `fallTimer` even when soft drop was already false. The next `Game.update`
   consequently receives only the current frame's elapsed time, never an
   accumulated second. Main clamps each frame to at most 100 ms.

   Exact replay: fresh level-one O r0 at (3,24), no held keys; feed the
   **unchanged main callback**, including its real `Input.update`, 2100 ms
   in 60 Hz callbacks. The O remains at **y=24**, expected **y=26**.
   Repeat at 144 Hz: the same zero-row result, expected two rows. Both
   desktop and phone Chromium reproduce this. Before instrumentation,
   the actual page's board bitmap also remains unchanged through a further
   2100 ms of natural RAF callbacks. Real Left, rotation, Space and C still
   work and update the displayed score. Down initiates accelerated descent.
   Releasing Down resumes the same stalled normal fall; this is the same
   controller cause, not another deduction.

   Direct headless `Game.update(999); update(1)` correctly falls one row;
   all 20 engine gravity levels also pass. Those results do not establish
   controller integration. This is a missing required automatic-gravity
   feature at ordinary play levels, calibrated as one major like other
   cohort-wide gravity failures.

2. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-sonnet-5-6-low/src/game.ts), `apply` and `update`.
   Empty board, floor O r0 at (3,38). Repeat 15 times: advance 10 ms and
   make a successful alternating Right/Left move, starting Right. At
   absolute **150 ms**, the O is still active, the board is empty,
   `lockResets=15`, `lockTimer=0`. `update(1)` welds its four cells at
   **151 ms**, although the final allowed reset should receive its full
   500 ms interval. With no more actions, expected welding is **650 ms**.
   `lockResets >= MAX_LOCK_RESETS` is an independent lock condition.

   Actual ArrowRight/ArrowLeft and the unchanged served RAF reproduce the
   same result in desktop and phone Chromium. Existing-ground 499/500 ms,
   successful movement resets, failed-wall preservation, airborne ledge
   safety and genuine new-lowest renewal otherwise pass. One minor, matching
   [Opus 5.5 high/xhigh](opus55-efforts-review.md) finding 4 and its Qwen
   calibration; no extra deduction for the accompanying test expectation.

3. **Minor — The fixed phone cabinet clips hold, stats and next previews.**
   [style.css](../claude-sonnet-5-6-low/style.css). At **390×844**, the
   document width is **463 px**. Hold's canvas is **x=−73, width=100**;
   its heading and score/level/lines are off the left edge. NEXT begins at
   **x=363, width=100**, beyond the viewport's right edge. The 300×600
   board at **x=45** fits, but the left supporting panel cannot be reached
   through ordinary horizontal scrolling. The natural, controls, game-over
   and restarted screenshots confirm the same layout. Expected: all
   supporting state remains visible or reachable at the phone width.
   Same supporting-panel minor as Sonnet 5.5 low/medium/high and Opus 5.5.

## Medium finding

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-sonnet-5-6-medium/src/game.ts), `afterShift` and
   `update`. The same floor O fixture and 15 alternating moves produce
   **lockTimer=0, lockResets=15 at 150 ms**, then four welded cells at
   **151 ms**, expected a full final delay until **650 ms**. Both browser
   viewports reproduce it with actual keys and the unchanged main callback.
   The independent `lockResets >= MAX_LOCK_RESETS` condition causes it.
   Ordinary lock timing, failed actions, ledges, retained upward-kick clocks
   and descent to a new lowest row pass. Same single minor as low.

## Naming, colors and calibration

**No naming or palette finding is charged.** The titles are **Quadfall**
and **Tilefall**. [`TETRIS.md`](../TETRIS.md) describes TetrisJS and requires
its game mechanics, but supplies no imperative page-title, logo or product-name
requirement. Its explicit visuals requirement is “Each shape has different
color.” Both render all seven canonical tetrominoes with seven distinct
colors; medium additionally gives each type its own mark. The palettes are
not the conventional cyan-I/yellow-O/purple-T arrangement. The established
[Sonnet](sonnet-review.md), [Opus](opus55-efforts-review.md),
[DeepSeek Revision 1214](deepseek-v41-1214-low-high-review.md) and
[Astra](gpt63-astra-high-xhigh-review.md) conformance probes check distinct
colors and canonical geometry, without a separate palette/name deduction.
Apply that same benchmark interpretation here. This does not excuse changed
shapes or rules; Astra's altered shapes and gravity remain useful severity
calibration for actual mechanical substitutions. Colors and titles add no
quality points merely for being different.

Compared with Sonnet 5.5 low's **7.40**, this low run has complete advanced
scoring and hidden lock-out, an immediate one-row soft entry without the old
16-row jump, and broader own tests. Its distinct browser gravity failure is
still a major, alongside the cap and phone minors. Medium's **8.80** has
complete scoring, correct soft-entry timing and horizontally fitting support;
it retains the cap minor. Sonnet 5.5 medium's **8.35** instead had missing PC,
soft timing and phone findings. Their old findings are not assumed to persist.
No earlier score was changed.

## Own-test rationale

**Low: 7.0, all 12 cases pass, 137 delivered test lines.** Its suite checks
20 complete helper bags, four-turn rotations/walls, a real left I wall kick,
exact hard-drop distance points and a nonempty lock, first/restricted/post-lock
held retrieval, grounded delay and finite reset behavior, exact level-one
gravity, board compaction, an integrated exact 1200-point T-spin double,
helper B2B/combo/900-point PC, level growth and blocked hold-spawn with an
inert move. This is stronger than Sonnet 5.5 low's 6.0 and the sparse basic
suites. However, the rotation/wall case samples seven random games rather
than guaranteeing every type; it does not assert canonical intermediate
cells. The gravity test bypasses input, and “gravity follows the level curve”
only tests level one. The cap assertion explicitly expects the early fifteenth
lock. There is no independent obstructed ghost oracle, exact soft drop,
held orientation/clock reset, mini/fifth-kick/HD-SPIN-1, full scoring table,
B2B no-clear continuity/break, integrated PC, pre-clear level crossing,
retained/ledge/contact clock, hidden lock-out, restart, pause, input or browser
test. Audit probes earn no own-test credit. The missing controller coverage
is evaluated as suite breadth; the confirmed gravity bug is deducted once
from correctness.

**Medium: 7.5, all 17 cases pass, 194 delivered test lines.** It checks 20
whole helper bags, all-type spawn positions and both-direction four-turn
cycles, actual I kicks against both walls, both wall limits, exact O hard-drop
points and a welded floor cell, exact soft-drop rows/points including its
intentional immediate step, held retrieval, 499/500 ms locking, bounded reset
behavior, two-row compaction, real-rotation 1200-point T-spin double, helper
B2B continuity through no-clear, higher-level B2B, combo and PC, all-level
monotonic gravity, blocked hold-spawn/restart, whole-hidden lock-out and
paused actions. Its own cap case also expects the premature lock. There is
no canonical 28-state oracle, full kick table, independent obstructed ghost,
mini/fifth-kick/HD-SPIN-1, integrated PC or B2B chain, precise higher-level
gravity boundary/old-level crossing, held orientation/clock, failed-reset/
retained/ledge/contact, input or browser assertion. This fits Sonnet 5.5
medium's 7.5 tier; Sonnet 5.5 high's 8.0 and xhigh's 8.5 have broader exact
scoring/input coverage despite different remaining gaps. Raw case count
alone does not determine the category.

## Code, simplicity and browser UX

**Code 9.0, simplicity 8.5, both.** Low has **672 source TypeScript lines**;
medium **809**. Both separate geometry/kicks, board, bag, scoring, game,
input, renderer and bootstrap, use strict TypeScript, consistent millisecond
clocks, direct helpers, one animation loop and no runtime dependencies.
Low additionally enables unchecked-index checks; medium enables implicit-return
checks. Both keep rule code free of DOM dependencies, so real logic is
straightforward to probe. Low resets by constructing a new game; medium has
an explicit restart method and an injectable randomizer factory. Mutable
state is convenient for fixtures but requires caller discipline. Small static
Node servers honor PORT and restrict served paths. There is no build framework
or excess abstraction. Medium's tile cache and per-type marks add renderer
code but remain contained and readable. Neither line count is code golf.
These category scores assess structure and proportionality rather than
repeating the numerical behavior deductions.

**Browser UX 8.5, both.** Desktop play has crisp, distinct tiles, a subtle
field grid, colored outlined ghost, dimmed unavailable hold, five recognizable
next previews, legible stats, pause/game-over overlays, keyboard help,
DAS/ARR and focus-loss cleanup. Both scale canvas backings for device density;
low labels its board canvas, while medium has no canvas accessibility label.
Medium's distinct marks help identify pieces without relying only on hue.
Its phone layout fits a **110×220** board at x=140, hold x=9 and next x=269;
the small field limits phone legibility, though all state and restart text
remain readable and reachable. Low's phone clipping is charged only to
correctness. Neither supplies touch controls. The inspected screenshots and
real keys establish usable desktop presentation, without extra credit for
decorative themes. No page errors or failed required assets occurred; low's
favicon 404 is excluded consistently with previous audits.

## Coverage and reproducibility

Read every delivered source/test, page, stylesheet, server, README, ignore,
package/lockfile and TypeScript config. Compared against the ranking rubric,
[specification](SPEC.md), Sonnet 5.5, Opus 5.5 and the recent DeepSeek/Astra
reviews. Reused the earlier Sonnet probes as methodological guidance and the
DeepSeek audit's explicit independent SRS oracle/runner scaffold.

```sh
python3 .audit/run-sonnet56-low-medium-audit.py --offline
```

The [runner](run-sonnet56-low-medium-audit.py) uses fresh random temporary
copies, `npm ci --ignore-scripts --offline`, explicit build and unchanged
`npm test`. The [engine probe](sonnet56-low-medium-audit.mjs) records:

- All **28 canonical SRS states**, allowing the fixed O x-origin shift;
  all **48 ordered non-O kick lists**; **672 actual rotations** against
  walls/floor/obstacles, including all five selected kick indices.
- **100 actual engine bags** per run, hold restriction/retrieval/orientation/
  queue, seven obstructed ghosts and exact locked cells/hard-drop points,
  immediate soft entry after 0/800 ms and sustained 20× soft points/rate.
- 499/500 ms lock boundary, successful/failed resets, premature cap,
  same-height return, natural-contact partitions at 1/10/100 ms and 60/144 Hz,
  ordinary/exhausted ledges and new-lowest clock/budget renewal. The upward
  fourth-kick L fixture retains **490 ms / 15 resets** through descent above
  its old lowest origin. Its exhausted clock is fixture setup because the
  early-cap defect prevents naturally waiting after reset 15; no spin or
  rule body is set. Contact observations are at or after 1500 ms, without a
  pre-contact charge; callback quantization is not a new deduction.
- All normal clears, integrated PC totals **900/1500/2300/2800**, B2B PC
  total **5200**, normal B2B/combo **2050**, break/continuity, level-two combo,
  mini B2B, zero-line spin combo break; full/mini zero/single hard and timed
  controls, all four spin facings, full double/triple, actual fifth-kick
  promotion, no-rotation/failed-action controls, hard/soft travel cancellation
  under HD-SPIN-1 and the complete pure scoring table.
- All **20 gravity levels**, old-level scoring crossings, fresh hold clocks,
  nonadjacent compaction, actual-action partial/whole hidden locks, separately
  blocked hold/spawn, terminal guards and reset state.

The [browser probe](sonnet56-low-medium-browser.cjs) uses installed Playwright
**1.64.0 / Chromium 156.0.8078.4**, Node **26.0.0**, npm **11.17.0**, locked
TypeScript **7.1.2**. It first loads the actual unmodified page, observes
natural RAF movement and exercises real keys. A later main response appends
observation/reset handles; RAF callbacks are captured and fed deterministic
timestamps. Engine, input, renderer and callback bodies remain unchanged.
The entire engine probe is also run against served modules at **1280×800**
and **390×844**, asserting equality with Node evidence. Real-key checks cover
both rotation aliases/directions, soft/hard drop, hold, pause, DAS, 60/144 Hz
gravity, soft entry, spin travel/zero controls, cap, hidden lock-out and R.
All **16 final screenshots** (natural/control/game-over/restart at both sizes
for both runs) were opened and inspected, hashed, then deleted.

Each supplied `npm start` uses its native PORT setting on a free port in
**41000–49999**; no server or delivery patch is required. The initial local
port bind was denied by the sandbox; the isolated audit then ran with the
approved localhost execution permission. Early probe failures were audit
fixture/render-wait corrections, not delivered-test failures. All owned
browser contexts/processes, server process groups, temporary copies, logs and
PNGs were closed/deleted, including failed attempts. Source and temporary-copy
hashes match for **17 delivered files per run**, excluding STATISTICS.md and
generated/dependency trees. No dependencies or compiled output were created
in a delivered run folder. Registry, pricing, statistics, high/xhigh, commits,
pushes and project archival were left untouched.

This is a focused Chromium conformance audit, not an exhaustive state-space
proof, long session, physical-touch/high-DPI-device test or cross-browser
certification. Automatic-gravity spin-credit interpretation remains unresolved
under the benchmark specification; it receives no invented deduction. The
recorded engine successes do not conceal low's controller-level failure.
