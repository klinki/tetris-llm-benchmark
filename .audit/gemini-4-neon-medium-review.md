# Gemini 4 Neon medium (Junie) independent quality audit

**2026-11-29, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `gemini-4-neon-medium-junie`, Gemini 4 Neon at medium effort via
JetBrains Junie CLI, headless. My own native Codex **`turn_context` verifies
model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a2291f-3a19-7460-8197-6813e649cafa`**, turn
`01a2291f-6618-7d83-8e15-fc625bcf813f`. Exact rollout path and environment
thread identity are recorded in [evidence](gemini-4-neon-medium-evidence.json).
The [review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A23c2ac01-e227-4c21-a9d2-a300c9b210bf%3Adelegate-task%3A833d4842-7b23-4fed-9f54-db4684e0f1ce)
is independent of generation. I performed this audit myself, without
delegation. No Junie session, tested-model transcript, other native session
or `~/.t3` file was read. Only my own native session metadata was inspected.
Generation effort, time, tokens, cost, credits and quota have no quality-score
effect. Parent reviewer-gate recording, accounting and archival are separate.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2291f-3a19-7460-8197-6813e649cafa`). Codex quota used by this review (plus plan): 5-hour 17→26% (9 points), Weekly 49→50% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 8.5 | 7.0 | 8.5 | 9.0 | 8.5 | **8.25** | 3 minor |

Correctness `10−3×0.5=8.5`. Weighted
`8.5×.40 + 7×.20 + 8.5×.20 + 9×.10 + 8.5×.10 = 8.25`.
Fresh locked installation, build and **13/13 unchanged own smoke tests**
pass. Both Chromium sizes start and play. No critical or major finding.
Passing audit assertions reproduce known defects as well as conformance.

## Confirmed findings

Fixture coordinates use visible x=0..9, y=0..19 and canonical SRS origins;
native board storage adds20 to y. Only board, pose, RNG, scheduling and
fresh-clock setup are injected. Rule actions call the delivered engine and
controller. Spin eligibility and successful rotation are never assigned.

1. **Minor — Perfect-clear bonuses are absent.**
   Fill row19 at x0,1,2,7,8,9, place I r0 at **(3,18)**, and hard drop
   zero rows. The only row clears and the board becomes empty. Actual
   **100**, expected **900** (single100 + bonus800). Independent PC2/3/4
   give **300/500/800**, expected **1500/2300/2800**. Tetris / no-clear /
   Tetris-PC totals **2000**, expected **5200**. `applyScoring()` has no
   empty-board bonus. Normal clears, combos, B2B continuity/break, pre-clear
   level and mini/full spins otherwise pass. This is one narrow omission.

2. **Minor — Down pressed during pause spends old gravity time on resume.**
   Put O r0 at **(3,0)**. Advance800ms using80 normal10ms app callbacks;
   the piece remains at y0. Press P, press and keep Down held, then press
   Esc to resume. Advance the unchanged app callback1ms. Actual **y16 /
   score16**, expected **y0 / score0** before a fresh50ms soft interval.
   Reproduced through delivered DOM listeners at both viewport sizes.
   `InputController` sets `downHeld` while paused; `softDropStep()` exits
   before clearing gravity time; `tick()` then spends the saved800ms as16
   soft intervals. Optional pause is not itself required, but its delivered
   transition corrupts the required drop timing/points. Ordinary Down entry
   passes: the immediate successful row clears the timer and gives exactly
   y1/score1 after the same800ms+Down+1ms sequence. A raw `tick(1,true)`
   bypassing that immediate controller step is diagnostic only and does not
   justify a second finding. Pause otherwise freezes actions/clocks, and
   normal-gravity resume retains the correct remainder.

3. **Minor — Supporting panels remain clipped on phones.**
   At **390×844**, document width is **534px**. The300×600 board fits at
   **x37.5,y141** (frame314×614 at x30.5,y134), but the170px left/right
   panels start **x−159.5/364.5**. Hold/next canvases start
   **x−129.5/394.5**. Hold, scores and controls are mostly left of the
   viewport; all next-piece contents are beyond its right edge. Initial
   unmodified play and controlled held-O/active-T screenshots agree.
   The fixed three-column flex layout has no narrow reflow. Desktop fits.
   This is one responsive-layout deduction, charged only to correctness.

## Calibration and comparison with low effort

[Neon low](gemini-4-neon-low-review.md) scores7.75 with five minors. Medium
fixes its mini classifier: actual zero/single minis now score100/200 under
both hard and timed locks; all four facings and actual fourth/fifth kicks
distinguish mini from full. It also fixes lower-descent reset renewal:
after exhausting15 moves and leaving the ledge, landing6000ms later has
`lockResets=0`; wait400ms, move, wait100ms leaves the piece active with only
the two supports stored. Both Chromium controllers agree. Ledge delay also
receives a full500ms after landing, with and without an exhausted budget.

Medium fixes low's *ordinary* soft-entry burst but retains the same timer
conversion defect through pause. Charge one minor for that narrower,
controller-reachable path, not the low fixture that now passes. PC and phone
clipping are unchanged in kind. The PC/phone deductions match
[Argon high](gemini-high-review.md); mini classification no longer warrants
low's deduction. The residual soft-transition minor follows the same
[Opus effort](opus55-efforts-review.md) and
[Astra medium/high](gpt6-astra-medium-high-review.md) controller-reachable
timing policy. No defect is deducted twice across categories. No deduction
for optional touch controls, sound, the5ms high-level gravity floor, ordinary
frame rounding, spawn height or unresolved automatic-gravity spin history.

**Own tests7.0:**288 TypeScript lines /13 deterministic smoke functions check
distinct colors, ten helper bags, five previews matching actual spawns,
both wall boundaries, a real non-O wall kick and CCW orientation, empty-board
ghost/drop-distance agreement and exact hard points, restricted/post-lock
hold retrieval, one exact soft step, grounded delay and15 alternating
movements, integrated single/label, gravity helper ordering, exact Tetris/
B2B points and flags across intervening no-clear drops, blocked spawn and
basic reset. This is broader than low's6.5 suite: its O-only kick check is
replaced and soft points, queue correspondence and B2B are exercised.
It remains below the7.5 [Opus high](opus55-efforts-review.md) suite's exact
T/I kicks, full-spin/combo integration and actual gravity check, and Argon
high's8.0 obstructed-ghost/drop/kick/scoring breadth. No own full/mini spin,
combo, correct PC, B2B break, level crossing, all-state/kick oracle, blocked
ghost/weld-coordinate, precise reset-cap/contact/ledge/lower-descent,
soft transition, hidden lock-out, hold-orientation/clock, pause or browser
test exists. The lock case waits300ms between moves, but checks neither
the piece identity after each reset nor the last499/500ms boundary. The
level-test title exceeds its one-clear assertion. Its top-out fixture
overlaps the current active area. Tetris fixtures empty the board but
expect no PC bonus; those assertions earn no PC-conformance credit.
Independent audit probes earn no own-test credit.

**Code8.5 / simplicity9.0:**1228 readable source TypeScript lines, excluding
288 test lines, across types/constants/bag/engine/input/renderer/main.
Strict TypeScript with checked indexing, injected RNG, private rule state,
shared geometry, a bounded40-row board and focused methods make the game
straightforward to follow. Input is encapsulated in a detachable controller;
custom160ms DAS /33ms ARR and blur-held-key reset are explicit. There are
no runtime dependencies, external fonts/assets or unnecessary framework.
TypeScript5.9.3 is the sole locked development package. Relative to low's
1007 source lines, the additional mini classification, reset tracking,
pause and separated input remain proportionate and readable, supporting
the same simplicity tier; Argon high has1892 source lines/simplicity7.0.
Remaining API/maintenance limits include shared board rows in readonly
snapshots, a public cell setter, HUD/animation globals, and a static server
that exposes readable in-root files instead of allowlisting game assets.
These explain the8.5 rather than9.0 code tier; they are not extra rule
deductions or a security certification.

**Browser UX8.5:**high-contrast grid, seven distinct colors, clear landing
ghost, dimmed spent hold, five square recognizable previews, DOM counters,
clear/combo feedback and complete required key legend. Actual host
Left/Right/Up/X/Z/LeftCtrl/Down/Space/C/P/Esc events work, as does a real R
after natural top-out. Pause/game-over overlays were visually checked.
Canvas lacks an accessible label/focus affordance and high-DPI backing
adjustment; there are no pointer controls or focus-loss pause. Those broader
presentation/interaction features distinguish9.0. Phone clipping is already
charged once, consistent with Neon low and Argon high at UX8.5.

## Coverage, preservation and reproduction

Reviewed the task, instructions, reviewer brief, ranking rubric,
[HD-SPIN-1](SPEC.md), calibration reviews and all15 delivered files except
statistics. Evidence pins SHA-256 for those15 files, excluding dependencies,
emitted output, Git and **STATISTICS.md**. Delivery and copied source hashes
are unchanged; the disposable server's port-only patch is restored before
checking its hashes. All108 earlier ranking entries remain unchanged.
Existing orchestrator README/registry changes were preserved; render changes
only generated table content. No registry, pricing, statistics, scripts,
generation, commit, push, PR or archival action occurred.

```sh
python3 .audit/run-gemini-4-neon-medium-audit.py --offline --engine-only
```

The [runner](run-gemini-4-neon-medium-audit.py) creates a random temporary
copy, runs cached `npm ci --ignore-scripts`, explicit build, unchanged
`npm test` and [engine probes](gemini-4-neon-medium-audit.mjs). Omit
`--offline` if the locked dependency is not cached. Default full mode uses
the supplied standalone installed-Playwright runner; **this audit used the
host-required T3 shared-preview path** (`--preview --review --record`),
without downloading or launching another browser. It pauses for unmodified
baseline inspection, then adds only RNG/RAF and reset/render/accessor hooks
to temporary `dist/main.js`, plus `dist/audit-browser.js`. Reload the owned
tab, import that module, run `setup(bundle)` and `checks()` at each size,
and save `{views:{desktop:{engine,...checks},mobile:{engine,...checks}}}`
to the printed `browser.json` path before continuing. Rule bodies remain
unchanged. `--record` intentionally replaces pinned evidence; ordinary
reruns compare pinned hashes and engine/controller outcomes.

Coverage:28 canonical states,48 ordered non-O kick lists,576 first-fitting
rotations,100 live bags, hold/queue/retrieval/clocks, all seven obstructed
ghosts and exact drop points,499/500ms locking/reset/cap/failed-wall,
contact/ledge/lower-row clocks,20 gravity levels, normal1–4 and PC1–4,
B2B continuity/break/PC, combos and level crossing, real mini/full zero/
single hard/timed spins, four facings, fourth/fifth kicks, full double,
spin-B2B, failed-action/no-rotation/two-corner controls, soft/hard-travel
history, compaction, blocked spawn/terminal freeze, hidden/partial lock,
actual reset/bags and pause freeze. Both served Chromium engine outcomes
exactly match Node. HD-SPIN-1 scores28 after14 travelling rows; zero-travel
mini/full give100/400. Controller fixtures also check the low defects,
pause-entry burst, public-action hidden lock-out with next spawn open,
60/144Hz timing, required aliases and natural game-over/R.

Host Chromium **152.0.7977.169 / Electron44.10.1**. Six shared screenshots
were visually inspected: baseline and held-O/active-T/ghost at both1280×800
and390×844, desktop pause, desktop game over. Unmodified baseline diagnostics
show no application errors. Initial sandbox binding was denied locally;
the authorized localhost run succeeded after escalation on free port
**49158**. The owned preview tab, server process group, logs, dependencies,
emitted output and all three random temporary copies were closed/deleted.
No persistent test artifacts remain outside this audit's source/evidence.

Coverage is focused, not exhaustive state-space or a long playtest.
Standalone Playwright, physical touch, high-DPI hardware, native OS repeat
cadence and other browsers were not executed/certified. No unconfirmed
suspicion became a finding. Final report/ranking render and verification
outcomes are recorded in evidence after regeneration.

Final `python3 scripts/benchmark.py render` and `verify` both exited0.
`git diff --check` and both probe syntax checks passed. Ranking has109
entries; this run is33rd at8.25. All108 prior entries and protected files
match their preserved values; Node and both Chromium engines match exactly.
