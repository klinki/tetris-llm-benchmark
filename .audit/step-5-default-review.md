# Step 5 default independent quality audit

**2026-12-08, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, T3 Code / Codex.**
Actual identity read from my own native Codex `turn_context`:
**model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a256e0-cc1f-7d30-a62d-8d61b253adab`**, turn
`01a256e0-cdb6-7990-88f0-45c0ce5e99a5`, rollout line11.
The [evidence](step-5-default-evidence.json) records the exact own rollout path
and [independent review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aa40727d4-fb8b-4c7b-9312-94c8752a24f2%3Adelegate-task%3Ace770797-7d3e-4a7b-8595-ec5b8b5d68f6).
I did the audit myself, without delegation. No tested-model transcript,
other-run transcript, global instruction file mentioned in the brief, or
`~/.t3` file was read. The browser returned its own images/diagnostics;
one explicitly saved browser screenshot was deleted without opening its
`~/.t3` file. Only my own session metadata/turn context was extracted from
my own Codex rollout. Generation effort, time, tokens, cost and quota have
no quality-score effect. Reviewer quota recording and run-project archival
remain the orchestrator's responsibility.

Run: **`step-5-default`**, StepFun Step 5, `opencode-go/step-5`, default
reasoning, T3 Code / OpenCode. The supplied two accepted global-rule reads
are generation context only and have no score effect. All delivered source,
own tests, server, HTML, README, tsconfig and package files were inspected:
1068 TypeScript lines,304 CSS lines,235 test lines and80 server lines.
All **13 delivered file hashes excluding STATISTICS.md remain unchanged**.
No delivered implementation, test, registry, pricing or statistics file was edited.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a256e0-cc1f-7d30-a62d-8d61b253adab`). Codex quota used by this review (plus plan): 5-hour 28→46% (18 points), Weekly 85→88% (3 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 5.5 | 6.5 | 9.0 | 9.0 | 8.5 | **7.05** | 9 minor |

Correctness `10−9×0.5=5.5`; weighted
`5.5×.40+6.5×.20+9×.20+9×.10+8.5×.10=7.05`.
Fresh locked offline installation, explicit build and **17/17 unchanged own
tests pass**. The documented build-then-start workflow starts playable
modules in Chromium at1280×800 and390×844. No critical or major defect
was confirmed. Passing the audit runner reproduces known defects as well as
conforming paths; it is not a blanket conformance pass.

## Confirmed findings

Coordinates below use the visible field x0..9/y0..19 and canonical SRS
origins. Native y=visible y+2; native O x=canonical x+1 because its matrix
is cropped to2×2. Fixtures initialize legal stack/pose/clocks only, then
use the delivered actions and rule bodies. Spin credit and rotation success
are never injected. All engine probes repeat against served modules in both
browser viewports; delivered keyboard listeners and RAF are also exercised.

1. **Minor — Natural landing spends lock time and one manipulation reset.**
   [game.ts](../step-5-default/src/game/game.ts), update/translate/resetLockDelay.
   Fresh O r0 `(3,17)`, level1, empty board and clocks0. Advance990ms
   in at most16ms frames, then16ms,483ms and1ms: zero welded cells at1489ms,
   **four at1490ms**, expected1500ms (contact1000+500ms). The16ms landing
   callback charges all16ms to the lock clock; a100ms contact callback
   charges100ms. Fourteen100ms callbacks from the fresh fixture lock at1400ms.

   Landing also calls resetLockDelay from the downward translation, setting
   **resets=1 before any player manipulation**. Land using1000ms of16ms
   frames; make14 alternating Right/Left moves, wait490ms, make the fifteenth
   successful Right, then wait10ms. The fifteenth action keeps lock490 and
   four cells weld10ms later; expected its full500ms reset. The fixture that
   starts already grounded correctly grants all15 moves. These are grouped
   as one landing-accounting minor, following the grouped contact/allowance
   treatment in the Astra low/medium audits; no separate cap deduction.

2. **Minor — Down entry turns old gravity time into soft-drop rows.**
   [game.ts](../step-5-default/src/game/game.ts), setSoftDropping/update;
   [main.ts](../step-5-default/src/main.ts), ArrowDown handler.
   Fresh O r0 `(3,0)`, advance800ms normal gravity, enable soft drop, update1ms:
   **y16, score16**. A fresh50ms cadence has not elapsed. The browser's Down
   listener also immediately moves one row, so the same800ms/Down/1ms path
   gives **y17, score17**; an immediate-entry policy allows one row, not17.
   setSoftDropping(true) preserves the old gravityAccumulator and update
   consumes it against50ms. Fresh-phase Down correctly gives four rows/points
   in150ms (one immediate plus three timed); release and blur stop the boost.

3. **Minor — Airborne updates erase an exhausted retained lock clock.**
   [game.ts](../step-5-default/src/game/game.ts), update's ungrounded branch.
   L r1 `(2,15)`, supports `(5,16),(6,17),(4,18)`, update1ms,15 alternating
   Right/Left actions starting Right, advance490ms, real CCW. Before CCW:
   L r1 `(3,15)`, lock490/resets15. The fourth kick produces L r0 `(3,13)`
   with490 retained initially. At509ms after the rotation it lands at y14,
   above the previous low15; actual clock is now **1ms** and lock occurs at
   **1008ms**,499ms after landing. Expected retained490 and only10ms remaining
   once grounded. No new low or available reset justifies erasure. Returning
   from a ledge at the same height likewise loses the spent clock. Genuine
   lower descent does renew allowance; airborne safety and ordinary caps pass.

4. **Minor — Mini line clears are underscored.**
   [game.ts](../step-5-default/src/game/game.ts), MINI_T_SPIN_SCORES.
   Stack `(5,17),(3,19),(5,19)` plus row18 at x0,1,2,6,7,8,9; T r3 `(3,17)`,
   real CW to r0, zero-travel hard drop. Actual mini single **100**, expected
   **200**. Timed locking agrees. Rebuild and repeat in the same game:
   second delta **200**, expected350 (300 B2B mini+50 combo). B2B eligibility
   itself works; its multiplier applies to the wrong mini base. Zero-line
   minis100, full zero/single/double/triple400/800/1200/1600, all four mini
   facings and fifth-kick promotion pass. This is a narrow table arithmetic
   minor, not missing spin recognition or a broad scoring major.

5. **Minor — A back-to-back Tetris perfect clear misses1200 bonus points.**
   [game.ts](../step-5-default/src/game/game.ts), PERFECT_CLEAR_SCORES/awardPoints.
   Fill rows16..19 except x4; I r1 `(2,16)`, zero-drop. First PC4 correctly
   scores2800. Rebuild the same well and drop again in the same game:
   second delta **3250**, expected **4450** (1200 B2B Tetris+50 combo+3200
   B2B four-line PC bonus). Actual total6050, expected7250. The PC table
   always adds2000 for four rows. A Tetris, intervening no-clear lock, then
   PC4 similarly totals4000 rather than5200. Fresh PC1–4 and the pre-clear
   level multiplier/crossing work; this is one narrow chained-PC minor.

6. **Minor — Line clearing leaves hidden cells fixed above the field.**
   [game.ts](../step-5-default/src/game/game.ts), clearLines.
   Stack markers `(0,-1),(1,-2)`, row19 filled except x4, I r1 `(2,16)`,
   zero-drop. The single scores100, but the markers remain `(0,-1),(1,-2)`
   and `(0,0)` remains empty. Expected markers `(0,0),(1,-1)` after one
   bottom row clears. clearLines saves hiddenRows separately and prepends
   them unchanged to compacted visible rows. Ordinary adjacent/nonadjacent
   and four-row visible compaction passes. This boundary-only compaction
   error receives a minor; it is distinct from ordinary-field row corruption
   in SubQ max, and from dropping a newly locked cell in finding7. A direct
   full-hidden-row diagnostic is recorded but not used for an extra deduction.

7. **Minor — A reachable partial lock discards one above-buffer mino.**
   [game.ts](../step-5-default/src/game/game.ts), collides/lockPiece.
   Stack `(2,1),(0,1),(3,1)`, spawn I normally at r0 `(3,-2)`, one legal
   Down and Left×3 to `(0,-1)`, real CW. The fifth kick reaches r1 `(1,-3)`,
   occupied x3/y−3..0; ghost travel0. Next O spawn is independently open.
   Space continues playing with **six** stored cells (three stack+three I),
   expected seven/full four-cell preservation. `collides` permits y<0 in
   native storage; `lockPiece` skips such cells. Direct I partial controls
   at y−2/−1 retain all four, and wholly hidden lock-out/blocked spawn work.
   This is the same single partial-boundary minor as SubQ, GLM and HungerG,
   not a spawn-height deduction or a second hidden-lock-out finding.

8. **Minor — Automatic locks leave next previews stale until another input.**
   [main.ts](../step-5-default/src/main.ts), frame/syncUI;
   [game.ts](../step-5-default/src/game/game.ts), lockPiece/spawnNext.
   Fresh seed42, legal grounded O r0 `(3,18)`, synchronize UI, advance500ms
   without input. Queue changes **O Z T L I → Z T L I J**, but the five
   canvas labels/drawings remain **O Z T L I** after locking and another1000ms.
   The first preview shows the incoming current O. A later Left updates it.
   A no-clear lock emits no UI event; RAF updates stats/board only. A clear
   event also fires before spawnNext. Manual Space calls syncUI afterward,
   so its previews are correct. Both browser sizes reproduce the data
   mismatch; the phone canvases additionally have finding9's visibility issue.
   Same nonblocking preview-information minor as HungerG's queue ordering.

9. **Minor — Phone CSS removes the next queue entirely.**
   [styles.css](../step-5-default/src/styles.css), max-width820px `.next-panel`.
   At390×844, `.next-panel` has **display:none**, zero bounding dimensions,
   with no alternate preview UI. All five upcoming pieces are inaccessible,
   including after scrolling to the bottom. Expected at least an accessible
   upcoming-piece preview. The full358×716 well fits at `(16,72)` and
   document scrollWidth390. Touch buttons at y802..845 and hold/stats below
   y858 remain accessible by ordinary scrolling; scrollHeight981. Desktop
   panels and scrollable full key legend fit. Only missing next information
   is charged, matching GPT-6 Luna xhigh's phone-next precedent; no clipping
   or mere vertical-scroll finding applies.

## Calibration and category rationale

The timing fixtures, canonical oracle and scoring patterns are adapted from
[SubQ max/high](subq-savant-1.4-max-high-review.md),
[SubQ low](subq-savant-1.4-low-review.md),
[M4 max](minimax-m4-max-review.md),
[M4 high/xhigh](minimax-m4-high-xhigh-review.md),
[M4 low/medium](minimax-m4-low-medium-review.md) and
[HungerG](hungerg-default-review.md). The grouped landing time/reset-budget
minor follows [Astra low](gpt6-astra-low-review.md)'s contact/allowance group;
the retained-airborne-clock finding matches Neon xhigh/M4. Narrow mini and
PC arithmetic branches merit separate minors as in M4 medium; normal/full/
zero-line/HD-SPIN-1/most PC scoring is present, so the broad missing-scoring
major of SubQ low does not apply. Both hidden findings are boundary cases:
freezing an existing cell during compaction and discarding a new above-buffer
cell at lock are independent failures requiring separate repairs. Neither
corrupts ordinary visible compaction. Preview data and phone visibility are
also independent. Each defect is deducted once. The equal7.05 with HungerG
is arithmetic, not a claim that the implementations have the same faults.

**Own tests6.5:**17 deterministic Node cases/235 lines cover20 helper bags,
empty board/queue/positive ghost, walls/floor, one legal I wall kick with
exact final rotation/x, exact hard-drop distance/points/two checked minos,
first/restricted/post-lock held retrieval, exact integrated single and marker
shift, ten-line transition at the old multiplier, PC4=2800, pre-seeded B2B
Tetris=1200, real rotated zero-line full spin400, grounded400/500ms lock,
one fresh soft row/point, pause/resume with actual gravity, blocked spawn,
wholly hidden lock-out and board/stat/hold restart. This is the meaningful
6.5 tier of SubQ max/GPT-5.6 Sol high, above narrow M4 low5.5, below
HungerG/M4 high7.5's broader timing/geometry/scoring coverage.

There is no independent exact geometry/all-kick oracle, successful CCW
outcome, obstructed ghost/weld oracle, exact full four-cell hard weld,
499ms boundary/movement reset/15–16 cap/landing/ledge/retained-clock test,
soft-entry/release test, direct gravity boundary/level curve, actual game or
restart bag test, normal2/3 clear, combo, mini/advanced spin/HD-SPIN-1,
chained PC/B2B break/zero-line chain, hidden compaction/partial lock or
browser/input assertion. The B2B own case assigns chain state rather than
building it through two locks. Audit probes earn no own-test credit.

**Code9.0 / simplicity9.0:**focused strict TypeScript engine/constants/bag/
renderer/entry modules; DOM-free engine, injected RNG/events, readable names,
small direct helpers, one millisecond convention and explicit screen-space
SRS conversion. Standard tsc/Node static server, TypeScript-only dev dependency,
no runtime dependencies or framework machinery.304 CSS lines provide useful
responsive presentation; the whole delivery remains readable rather than
compressed. Per-frame small-board redraw is straightforward and no measured
performance failure warrants a deduction. Public mutable state and compile-
time private fields require caller discipline, consistent with the9 tier.
Rule defects are charged to correctness rather than again to code/simplicity.

**Browser UX8.5:**legible colored square minos, grid and dashed ghost,
proportional centered previews, score/best/level/lines, saved best with storage
failure handling, status/pause/game-over overlays, clear toasts, complete
scrollable desktop key legend, repeat suppression for discrete actions,
native repeated lateral movement, Down release/blur cleanup, visibility pause
and labeled pointer controls help play. The responsive phone well and
scrollable hold/stat panel remain usable. This fits the polished8.5 tier
of M4/Neon. The confirmed preview defects are deducted only in correctness;
no extra penalty for optional audio/art, touch CCW/pause buttons, spawn
visibility or ordinary page scrolling. No page error or failed application
asset response was observed at either size.

## Reproduction, preservation and limits

```sh
python3 .audit/run-step-5-default-audit.py --offline --review
python3 .audit/run-step-5-default-audit.py --offline --engine-only
# Shared T3 preview: runner prints the random copy, port and JSON destination.
python3 .audit/run-step-5-default-audit.py --offline --shared-preview --review
```

[Runner](run-step-5-default-audit.py), [engine](step-5-default-audit.mjs),
[browser](step-5-default-browser.cjs), [evidence](step-5-default-evidence.json).
The reusable default browser runner uses installed Playwright/Chromium and
downloads nothing. This session used the required shared T3 Chromium preview
route (Chrome152), with identical exported probes at both viewport sizes;
that route is explicitly identified in evidence. Trusted browser press actions
verified Left/Right/Up/X/Z/left Control at each size in a prior fresh copy
with identical delivered hashes. The broad sequence uses dispatched events
through the real unchanged key/pointer listeners and actual RAF callback;
it is not a claim that every fixture used trusted physical key events.
Desktop DPR1 and phone DPR2 were observed. Six final initial/play/game-over
PNGs plus the scrolled phone-support PNG were inspected and hashed; the
support image came from the prior identical delivery copy. Nothing under
`~/.t3` was opened to obtain those bytes.

All28 states,48 ordered non-O kick lists and576 seeded obstructed rotations
match. Coverage also includes100 actual bags, hold/retrieval, seven obstructed
ghosts/exact drop points/welds, adjacent/nonadjacent compaction, grounded
499/500, grounded15/16 resets/failed actions, natural landing/reset budget,
airborne/return/lower-land clocks,20 gravity levels and60/144Hz partitions,
soft entry/release/replacement clocks, normal1–4/PC1–4, old-level crossing,
full/mini zero/single hard/timed locks, double/triple/fifth-kick/four mini
facings, failed-action history, B2B/no-clear/break/level2 combos/zero-line
spin chains, HD-SPIN-1 travel/manual-soft cancellation, hidden/partial/
reachable boundary locks, blocked spawn/inert terminal and natural restart.

This is focused testing, not an exhaustive state-space or endurance proof.
Automatic-gravity cancellation of rotation history, exact spawn row and
high-level gravity floor retain the existing unruled policy without a new
finding. No other browser engine or physical touch device was certified.
Initial screenshots use the application's ordinary randomness; substantive
engine/key fixtures use fixed documented seeds. The runner's pinned assertions
state observed values separately from expected-conformance fields and review.
All13 original/copied delivered hashes match; emitted observation seams,
forwarding canvas observers and deterministic RAF live only in temporary dist.
All owned copies, servers and browser tabs were removed. Final rendering,
verification and prior-entry/protected-file checks are recorded in evidence.
The119 prior ranking entries retain identical parsed data. Only this run's
entry, audit artifacts/index section, ranking report section, generated
leaderboard blocks and necessary ranking-heading ordinals change.
