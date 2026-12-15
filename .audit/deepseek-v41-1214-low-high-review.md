# DeepSeek V4.1 Flash 1214 low / high independent audit

**2026-12-15, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **low → high**, personally, without delegation. Actual identity read
from my own native Codex `turn_context`: **model=gpt-6.1-sol, effort=xhigh**,
native session **01a279be-55c9-74a3-96fe-99ec64f42417**, turn
`01a279be-577c-7293-9b60-5544a97b1209`. The exact rollout path is recorded in
[evidence](deepseek-v41-1214-low-high-evidence.json). My own T3 record confirms
Codex / gpt-6.1-sol and the separate subagent relationship:
[Sol xhigh audit: DeepSeek V4.1 Flash 1214 low+high](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A1f98ce27-80c5-4854-8a19-db2a167f72b2%3Adelegate-task%3A9ae0fd56-024c-4340-b47f-7f21e79a4a0f).
No tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Time, tokens, cost, generation effort and quota do not affect
quality scores. Reviewer quota recording and isolated-project archival remain
with the orchestrator; neither is claimed here.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a279be-55c9-74a3-96fe-99ec64f42417`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 9→10% (1 points).

## Model revision

These December 15 runs used revision **1214**, identified by the T3 Code
model catalog label **“DeepSeek V4.1 Flash 1214”** supplied in the review
brief. The provider/model ID remains **`opencode-go/deepseek-v4.1-flash`**, the
same as the October 1017 runs. The dated catalog label, rather than a new
model ID or an inference from implementation quality, identifies this revision.
This audit did not independently query or change the generation catalog.

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| `deepseek-v4.1.1214-flash-low` | 8.0 | 7.5 | 9.0 | 9.0 | 8.5 | **8.25** | 4 minor |
| `deepseek-v4.1.1214-flash-high` | 7.0 | 6.5 | 9.0 | 9.0 | 8.5 | **7.65** | 1 major, 3 minor |

Half-point categories, weights40/20/20/10/10. Low correctness
`10−4×.5=8`; weighted `3.20+1.50+1.80+.90+.85=8.25`.
High correctness `10−1.5−3×.5=7`; weighted
`2.80+1.30+1.80+.90+.85=7.65`. Both fresh locked builds pass, as do
**13/13 low and16/16 high unchanged own tests**. Both start and play in
Chromium at1280×800 and390×844. A passing replay pins known defects as well
as conforming outcomes; it does not mean every observed rule conforms.

## Low findings

Coordinates are native visible x0..9/y0..19. O uses a cropped2×2 origin;
other kinds use canonical SRS origins. Board/pose/initial clocks are fixtures;
all successful actions, eligibility and scoring use delivered methods.

1. **Minor — Travelling hard drop retains stale T-spin credit.**
   [game.ts](../deepseek-v4.1.1214-flash-low/src/game.ts), lines194–206.
   Set stack(0,17),(0,19),(2,19), T r0 at(0,3). Real CW reaches r1 at(0,3);
   independently calculated ghost is(0,17), fourteen rows below. Space gives
   **128**, expected **28** under HD-SPIN-1:14×2 drop points with no stale
   mini bonus. Fill row18 except columns1,2: the same travel clears a single
   for **228**, expected **128**. Zero-travel full/mini controls correctly
   award400/100, timed locks agree, and manual soft travel cancels credit.
   `hardDrop()` changes y without clearing `lastAction='rotate'`.
   Both actual-key Chromium views reproduce these totals.

2. **Minor — Perfect clears receive no bonus.**
   [game.ts](../deepseek-v4.1.1214-flash-low/src/game.ts), lines302–372.
   Fill row19 except x3..6; horizontal I r0 at(3,18) hard-drops zero rows.
   It empties the board for **100**, expected **900** (single100+PC800).
   Equivalent zero-travel empty-board double/triple/Tetris clears give
   **300/500/800**, expected **1500/2300/2800**. Fixtures complement O0,
   T1 and I1 respectively in the bottom2/3/4 rows. A non-PC Tetris, no-clear
   O placement, then Tetris-PC totals **2000** after excluding drop points,
   expected **5200**. There is no empty-board/PC branch. Ordinary clears,
   combos, mini/full spin clears and B2B eligibility otherwise pass.

3. **Minor — Descent after an upward kick erases exhausted lock state.**
   [game.ts](../deepseek-v4.1.1214-flash-low/src/game.ts), lines261–285.
   Put blockers(5,16),(6,17),(4,18), grounded L r1 at(2,15). Advance1ms,
   make15 alternating Right/Left moves starting Right and ending atx3,
   then wait490ms. Real CCW uses the fourth SRS test(0,−2), reaching
   airborne L r0 at **(3,13)** with **lock490/resets15**. After1000ms it
   descends to(3,14), above the old lowest origin15. Actual state becomes
   **lock0/resets0**, and locks **500ms after landing**, expected **10ms**
   with the490ms clock and spent budget retained. `dropOneRow()` resets both
   fields on every descent. Actual arrow/Z/frame checks reproduce it in both
   browsers. Stationary499/500, failed-wall preservation, full reset15,
   action16 refusal, same-height lateral return, safe ledges and genuine
   new-lowest renewal pass. This is one clock/budget finding.

4. **Minor — Above-top lock cells disappear and whole-hidden lock-out is absent.**
   [game.ts](../deepseek-v4.1.1214-flash-low/src/game.ts), lines287–315.
   From T0(3,0), stack only(7,2),(8,2), Right four times then real CW uses
   the third SRS test, reaching **T1(6,−1)** at zero ghost distance. Set the
   next piece to I; its spawn is independently open. Space continues but
   stores **five total cells**, expected **six**: the T mino at(7,−1) is
   discarded. Separately, legal wholly hidden O0(7,−2), support(7,0), next I,
   zero-travel Space leaves just the support and **gameOver=false**, expected
   lock-out. Both real-key views agree. Storage has no hidden rows and lock
   writes only nonnegative cells; incoming blocked-spawn checks still pass.
   Related storage/hidden-lock manifestations share one minor.

## High findings

Native rows0..20 store one hidden row0; visible rows1..20 correspond to
field y0..19. Negative native rows are accepted by collision but not stored.

1. **Major, grouped scoring — Spin history, zero-line spins and chained PC are incomplete.**
   [game.ts](../deepseek-v4.1.1214-flash-high/src/game.ts), lines177–187,344–385.
   These three narrow scoring failures form one calibrated major.

   For zero-line controls, T r3 at(3,18), stack(5,18),(3,20) plus(5,20)
   for mini or(3,18) for full. Real CW reaches grounded T0(3,18) with zero
   ghost travel. Space or500ms timed lock gives **0/0**, expected **100/400**.
   All four facing pockets agree; fourth/fifth-kick no-clear controls give0.
   Adding row19 outside x3..5 correctly gives mini200/full800; full double
   and a real fifth-kick full triple correctly give1200/1600. `applyScore()`
   returns immediately whenever no line clears, before any spin award.

   For stale credit, stack(0,18),(0,20),(2,20), row19 filled except x1,2,
   T0(0,3), real CW, then Space fifteen rows to T1(0,18). Actual **230**,
   expected **130** (normal single100+30 drop points). The no-clear travel
   control gives the expected30 only because zero-line spins are omitted;
   that control alone would conceal stale eligibility. `hardDrop()` explicitly
   preserves the rotation flag through travel. Both browser views reproduce
   the single. Manual soft travel correctly cancels credit.

   For chained PC, perform a non-PC Tetris, a no-clear O placement, then a
   zero-travel Tetris-PC. Excluding intermediate drop points, actual total
   **4000**, expected **5200**: last award3200=1200+2000, expected4400=
   1200+3200. Ordinary PC1–4 correctly gives900/1500/2300/2800. The PC table
   always uses2000 for four rows and lacks the B2B variant. Ordinary scoring,
   combo, pre-clear levels, mini/full clear B2B and ordinary-clear break pass.

2. **Minor — Lifted descent renews spent lock state; contact counts airborne time.**
   [game.ts](../deepseek-v4.1.1214-flash-high/src/game.ts), lines132–156,266–285.
   Use the low finding's L fixture with every native y increased by1:
   L1(2,16), blockers(5,17),(6,18),(4,19). After1ms,15 alternating shifts
   and490ms, actual CCW reaches L0(3,14), fourth kick, lock490/resets15.
   Because grounded time also remains in the normal-gravity accumulator,
   descent occurs **509ms** later at(3,15), still above the old lowest16.
   Actual **lock1/resets0** then locks **499ms later**, expected retention
   and10ms. Both actual-key browsers reproduce the fresh allowance.

   Contact control: O0(3,18), one row above its floor origin19, clocks0.
   Fourteen100ms updates lock at **1400ms**, expected **1500ms** (1000ms
   airborne+500ms grounded). Ten-ms partitions lock1490ms; one-ms1499ms.
   The landing frame's full dt is charged as grounded time. Actual100ms
   controller callbacks reproduce this in both views. These related clock
   violations share one minor, following Astra medium's grouping. Ordinary
   stationary boundaries, full15 cap, failed shifts and lower ledges pass.

3. **Minor — Partial locks lose cells above storage; hidden-row lock-out boundary is wrong.**
   [board.ts](../deepseek-v4.1.1214-flash-high/src/board.ts), lines35–54;
   [game.ts](../deepseek-v4.1.1214-flash-high/src/game.ts), lines322–340.
   T0(3,0), stack(7,2),(8,2), four Right then CW reaches T1(6,−1), third
   kick, zero ghost travel. Next I spawn is clear. Space continues with
   **five stored cells**, expected six; mino(7,−1) disappears. For a wholly
   invisible lock, O0(6,−1), support(7,1), next I, Space gives **state=playing**
   and three stored cells, expected lock-out: O's cells are at native−1/0,
   all above visible row1. `cells.every(y<0)` checks the allocated top rather
   than the visible boundary. O0(6,−2) does end play, proving the narrower
   boundary error. Both Chromium views reproduce the loss/missed lock-out.
   This is one storage/top-out group, not a separate field-size deduction;
   high renders the required20 visible rows.

4. **Minor — R restarts the engine but leaves the Game Over overlay visible.**
   [main.ts](../deepseek-v4.1.1214-flash-high/src/main.ts), lines273–295,435–439.
   Ground O0(3,19), block next-spawn columns2..8 in rows0,1. Space produces
   a genuine blocked spawn; render the Game Over overlay, then press real R
   and run the unchanged frame callback. Engine is playing, empty board,
   score0, fresh piece/hold/queue. Computed overlay remains **display:flex**,
   text **“GAME OVER / Score0 · Press R to restart”**, covering the new board
   in both viewport screenshots. Expected display:none. KeyR assigns
   `lastOverlayKey=''`; `renderHud()` computes the same playing-state key
   and returns before adding `hidden`. The overlay remains through further
   playing frames; pause/resume can clear it. Low's transition completes and
   hides its overlay normally. This is a restart display minor, not failure
   to start or an engine restart failure.

## Calibration and category rationale

The primary same-model comparison is the [1017 audit](deepseek-v41-review.md).
Both1214 runs pass every canonical state/table; neither inherits1017 high's
major I-kick-sign defect. Low implements mini/combo/full-spin clears correctly,
so it does not inherit1017 low's broader scoring major. Its narrow PC omission
matches [Argon high](gemini-high-review.md) and [Neon xhigh](gemini-4-neon-xhigh-review.md);
its separate stale-HD minor matches [Astra medium](gpt6-astra-medium-high-review.md)
and HD-SPIN-1. High's combined zero-spin/history/PC failures receive one major,
following [MiMo](mimo-v26-flash-review.md),1017 low and the grouped-scoring
calibration; three standalone minors would give the same1.5-point deduction.
Neither is treated as wholly missing T-spin or Guideline scoring support.

The exact real L-kick clock reproduction is the recent
[Neon xhigh finding](gemini-4-neon-xhigh-review.md). High's contact error shares
that clock deduction, following [Astra medium](gpt6-astra-medium-high-review.md).
Discarded hidden cells/missed whole-hidden lock-out share one minor per run,
matching prior partial-lock and wholly hidden boundary findings. The stale
restart overlay follows the historical Luna overlay minor. These defects
are not charged again in code/UX. Generation revision/effort has no effect.

**Unscored observations:** low after800ms normal gravity then Down+1ms frame
moves one row/one point, versus zero after the fresh-clock control. It discards
all old remainder, so this is a bounded one-interval phase difference, accepted
consistently with [Sol high](gpt61-sol-review.md); no16–17-row burst exists.
High has an immediate one-point Down step and independently timed repeats.
Fast-gravity floors/extrapolation beyond level15 and automatic gravity's
unresolved spin-credit interpretation receive no deductions.

**Low own tests7.5:**13 meaningful deterministic cases/285 lines cover initial
state, three actual bags, both walls, a real T wall kick/four I rotations and
selected helper offsets, empty-floor I ghost and exact hard weld/points,
normal/20× soft/manual points, exact500ms and all15 resets plus refusal,
row shifting, Tetris/B2B/combo/ordinary break, ten-line pre-clear level scoring,
hold restriction/retrieval, a real zero-travel full T-spin single, blocked
spawn/terminal actions and full reset. The own Tetris fixtures empty the board
but expect no PC bonus. Gaps: complete shape/kick oracle, obstructed ghosts,
mini/zero-line/fifth-kick/HD history, ordinary2/3-line and PC tiers, hidden
locks, ledges/lifted retained clocks, other levels and browser/controller.
This matches1017 low's7.5 breadth; audit probes earn no own-test credit.

**High own tests6.5:**16 deterministic cases/297 lines cover three helper bags,
initial queue/spawn, all four-cell counts, both walls, exact soft/hard points
and floor ghost/weld, non-PC single/Tetris and compaction, an actual I CCW
wall kick and actual T/I floor kicks, hold restriction,500ms/two movement
resets, level-one gravity/helper monotonicity, blocked spawn/terminal guards,
engine restart, pause and nonadjacent row helper clearing. Unlike low, it has
no own spin, B2B sequence, combo, PC, pre-clear level-crossing or reset-cap
assertion. It also omits exact matrices/ordered kicks, ledges/lift clocks,
hidden boundaries and browser input/HUD restart. Broader basic spatial
checks do not replace advanced-scoring coverage; below the recent Astra
xhigh7.0 suite with spins/B2B/PC/cap/fast-contact cases.

**Code9.0 and simplicity9.0, both:** strict TypeScript, shared matrix geometry,
separate DOM-free engines, seeded random injection, direct typed state/helpers,
no runtime dependencies or remote fonts/assets, standard TypeScript-only
locked builds and small native servers. Low separates renderer/controller;
high separates board/pieces but keeps rendering/input in a readable485-line
entry. Low has1507 source/test/HTML/CSS lines plus82 server lines (1589 total);
high1778 plus87 server lines (1865 total). Most size is explicit rendering, CSS, tests and rule
handling; there is no opaque framework or needless architecture. Public state
and emitted private fields require caller discipline, and controller globals
are modest tradeoffs. Readability earns simplicity credit, not brevity alone.

**Browser UX8.5, both:** distinct colored blocks, subtle grid, readable outlined
color ghost, five recognizable square next previews, dimmed unavailable hold,
DOM score/level/line counters, game-over instructions and working keyboard
bindings. Desktop layouts fit; phone widths remain390 with all canvases
horizontally visible. Low board316×636 desktop/276.80×557.59 phone; its phone
support/legend continue below the viewport via normal scrolling. High board
300×600 desktop/230×460 phone, next visible alongside and large hold below;
its phone CSS hides the keyboard legend. High adds high-DPI canvas backing,
150ms DAS/35ms ARR, pause and modifier-aware input. Low relies on host key
repeat and has no pause/high-DPI adjustment. Both release held input on blur;
neither has touch buttons, so phone checks certify layout and physical-key
operation, not standalone touch play. The existing8.5 keyboard-game tier is
appropriate; optional art/audio volume adds no credit. No required asset or
application page error occurred. High's restart overlay is already deducted.

## Coverage, preservation and reproduction

Read AGENTS.md, TETRIS.md, RANKING methodology/conformance, SPEC/HD-SPIN-1,
review brief, same-model1017 and recent Astra/Neon/Sol calibrations. Inspected
all24 delivered source/test/HTML/CSS/server/README/config/lock files. Evidence
pins their SHA256 hashes, excluding STATISTICS.md and generated/dependency
folders. No delivery was edited, installed, built or served in place.
Registry, pricing and every STATISTICS.md were left unchanged.

```sh
python3 .audit/run-deepseek-v41-1214-low-high-audit.py --offline
python3 .audit/run-deepseek-v41-1214-low-high-audit.py --offline --review
python3 .audit/run-deepseek-v41-1214-low-high-audit.py --offline --engine-only
```

[Runner](run-deepseek-v41-1214-low-high-audit.py),
[engine probes](deepseek-v41-1214-low-high-audit.mjs),
[browser probes](deepseek-v41-1214-low-high-browser.cjs),
[evidence](deepseek-v41-1214-low-high-evidence.json).
`--effort low|high` focuses a run; `--record` deliberately updates pinned
observations. Ordinary replay compares hashes and every deterministic engine/
browser result. `--review` pauses in an interactive terminal so PNGs can be
inspected before deletion. Only installed Playwright/Chromium is used.

Each workflow uses a fresh random temporary copy, locked offline `npm ci
--ignore-scripts`, browser build, unchanged `npm test`,100 live bags,28 states,
48 ordered non-O kick lists and672 real first-fitting SRS rotations per run,
including every selected kick index0..4, walls/floor/ceiling/obstacles. It
covers hold/queue, seven obstructed ghosts/hard welds, exact drop points,
stationary/reset15/action16/failed/contact/ledge/lower/lifted clocks,
normal/PC1–4, full/mini0/1-line hard/timed locks, all four spin facings,
manual/failure history, fourth/fifth kicks, full double/real fifth-kick triple,
B2B mini/full/Tetris/no-clear/break, level-two combos, pre-clear crossings,
20 gravity levels, nonadjacent compaction, hidden partial/whole boundaries,
blocked normal/held spawn, terminal guards and fresh restart bag.

Exactly the same engine probes run against served modules in both Chromium
sizes and must equal Node's observations. Separate untouched-entry natural-RAF
smoke checks and real key/unchanged frame checks cover every required binding,
soft transitions, high repeats/pause, spin travel/zero controls, cap/contact/
lift/hidden fixtures, hold, actual R and its overlay. Sixteen final full-page
PNGs were inspected, hashed and deleted. Servers use the delivered PORT setting
on free41000–49999 ports; all owned process groups, browsers, copies, logs and
PNGs are cleaned up and delivery/copy hashes asserted unchanged.

Coverage is finite: Chromium only, no touch implementation, other browsers,
assistive-technology certification, long real-time soak or exhaustive stack
search. Randomized rotation fixtures supplement the exact canonical oracle;
no external SRS/scoring rule body is injected. Source and controlled served
checks establish the listed defects, not hypothetical failures inferred from
other runs. Generation accounting, isolation verification, reviewer quota and
run-project archival are separate orchestrator responsibilities.
