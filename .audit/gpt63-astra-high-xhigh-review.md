# GPT-6.3 Astra high / xhigh independent audit

**2026-12-11, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **high → xhigh**, personally, without delegation. Actual identity
read from my own native Codex `turn_context`: **model=gpt-6.1-sol,
effort=xhigh**, native session **01a2673c-486c-7ef1-9fd8-3b53f4016ec6**,
turn `01a2673c-4a52-7f81-938c-db83d06772fd`. The exact rollout path is in
[evidence](gpt63-astra-high-xhigh-evidence.json). My own T3 thread record
independently confirms Codex / gpt-6.1-sol and a subagent relationship:
[Audit GPT-6.3 Astra (high, xhigh)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aa8583c87-1fbe-4c67-8228-43064e7dec4f%3Adelegate-task%3Aaudit-gpt63-astra-high-xhigh).
No tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Generation effort, time, tokens, cost and quota have no quality
score effect. Reviewer quota recording and run-project archival remain the
orchestrator's steps; this audit does not claim either was performed.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2673c-486c-7ef1-9fd8-3b53f4016ec6`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 0→1% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| high | 4.5 | 6.0 | 9.0 | 9.0 | 9.0 | **6.60** | 3 major, 2 minor |
| xhigh | 7.0 | 7.0 | 9.0 | 9.0 | 9.0 | **7.80** | 1 major, 3 minor |

Half-point categories; weights40/20/20/10/10. High correctness
`10−3×1.5−2×.5=4.5`, weighted `1.80+1.20+1.80+.90+.90=6.60`.
Xhigh correctness `10−1.5−3×.5=7`, weighted
`2.80+1.40+1.80+.90+.90=7.80`. Both build, pass all **11/11 and14/14**
unchanged own tests and start/play in both Chromium viewports. No critical
failure applies. A passing replay pins known defects as well as conforming
outcomes; it is not a universal conformance certificate.

## High findings

Coordinates refer to the native12×20 visible board. `r` is the native
rotation index. Fixtures change only board, legal pose and clocks, then use
delivered actions. No canonical piece, spin credit or rule body is injected.

1. **Major — The piece set and generic kicks replace tetrominoes/SRS.**
   [game.ts](../gpt-6.3-astra-high/src/game.ts), lines6–40,143–152.
   In declaration order crown/shuttle/stair/wing/kite/boot/sail have
   **5/3/4/3/4/4/5 cells**. Stair, kite and boot have Z/T/L tetromino
   geometry; the other four kinds do not. In particular shuttle0 at(3,4)
   hard-drops and welds **three** cells, expected four for a Tetris piece.
   All28 native states are inspected;16 fail tetromino cardinality alone.
   The rotations use a bounding-box transform and a dimension-based origin
   shift followed by seven generic kick offsets, rather than the separate
   transition-specific SRS I/JLSTZ tables. All56 native ordered transitions
   are recorded: none is presented as an ordinal canonical piece mapping.
   The672 real native rotations around walls/floor/ceiling/obstacles remain
   collision-free. This earns native safety credit, not SRS conformance.
   Geometry and kicks are one major, matching Astra6.3 low/medium.

2. **Major — Replacement line/star scoring omits Guideline scoring.**
   [game.ts](../gpt-6.3-astra-high/src/game.ts), lines208–232.
   Native shuttle0 at(3,19), kite0 at(3,18), or shuttle1 at(3,17), with
   the complement of the piece filled in the bottom1/2/3 rows and a marker
   at(0,4), hard-drop zero rows. Actual scores are **100/400/900**, expected
   **100/300/500**. Remove the marker: all three boards empty but totals
   remain **100/400/900**, expected PC totals **900/1500/2300**. A star in
   the single's row gives **350**, expected100. There is no spin history,
   full/mini detector, B2B or perfect-clear branch; no native orientation
   spans four rows. The native kite has a T outline but generic rotations
   are not substituted into canonical SRS spin probes. Missing spin/B2B/PC
   behavior is established by source and the expressible native scoring
   fixtures, not a purported passing HD-SPIN-1 test. Combo singles work:
   second single adds150. Old-level arithmetic also works: a single starting
   at seven lines gives100 before the custom level increases. Initial
   prefilled terrain and star scoring are included in this replacement-rule
   group, without another deduction. Same grouped major as low/medium.

3. **Major — Gravity and level progression follow different rules.**
   [game.ts](../gpt-6.3-astra-high/src/game.ts), lines43–44,89,193–204.
   The `max(55,1000*.82^(level−1))` curve gives first descents at
   **1000/820/168ms** for levels1/2/10, expected **1000/793/65ms**.
   Eight cleared lines already give level2, expected level1 until ten;
   nineteen lines give level3, expected2. All20 levels and the7/8/9/10/
   19/20 boundaries are recorded. Curve and eight-line progression share
   the same major used for Astra6.3 low and Sol6.2 high. There is no separate
   high-level-floor deduction.

4. **Minor — The visible field is12×20 rather than10×20.**
   [game.ts](../gpt-6.3-astra-high/src/game.ts), lines1–2. These constants
   drive storage, collision, row clearing and the rendered grid. Both
   screenshots show twelve columns. Same nonblocking field-fidelity severity
   as Astra6.3 low/medium and Sol6.2 custom fields.

5. **Minor — Lower descent retains exhausted lock time and reset usage.**
   [game.ts](../gpt-6.3-astra-high/src/game.ts), lines133–139,154–159,193–204.
   Native shuttle0 at(0,12), supports(0,13),(1,13). Make15 successful
   alternating Right/Left shifts starting Right, wait490ms, Right twice
   off the ledge. It departs at x3 with resets15/lockTime490, reaches y19
   **7000ms** later and locks at **7010ms**, expected7500ms after a fresh
   500ms lower-floor delay. The ordinary ledge locks7500ms. A second
   control exhausts the same15 shifts, leaves without the490ms wait, lands,
   waits400ms, moves Right and advances100ms: **five** cells are stored,
   expected just the two supports with a still-active bar after its fresh
   reset. Both real-key/RAF browser views reproduce this allowance failure.
   Ordinary499/500 contact, failed-wall preservation, the full fifteenth
   reset and same-height airborne retention pass. One clock/budget group,
   matching the lower efforts; no airborne locking is alleged.

## Xhigh findings

Coordinates use the native10×18 visible board; all SRS states and offsets
are canonical. Standard20-row fixtures are translated upward by two rows
where needed. There is no hidden storage, although collision accepts
negative-y cells. Rotation credit is always established by real rotation.

1. **Major — Mandatory star waves replace standard stack progression.**
   [game.ts](../gpt-6.3-astra-xhigh/src/game.ts), lines26–51,88–112,267–277.
   Every round starts with25 occupied cells and three buried stars. There
   is no regular/empty-board mode. Clearing every third star automatically
   adds1000×level and pushes a fixed new deposit up from below. Reproduce
   three consecutive zero-travel non-PC I singles: clear the setup board
   between placements, I0 at(3,16), row17 filled except x3..6, a starred
   block at(0,17), and marker(0,4). The first two score100/150. The third
   scores **1200 rather than200** and leaves **19 occupied cells rather
   than one**:18 new deposit cells plus the marker, shifted from y4 to y1.
   Star count is accumulated only through these actual delivered clears.
   Both actual-key browser views reproduce the third clear's score and
   stack replacement. With the marker at(0,0) on the third clear, the
   incoming spawn is independently open but the raise discards that marker
   and sets **over=true**, expected continued ordinary Tetris play.
   This is a mandatory core board/progression substitution, not an isolated
   bonus typo or optional cosmetic polish, hence one major. Star bonus,
   initial terrain, recurring deposits and their overflow loss are grouped
   once, analogous to the custom clearing/progression groups in the lower
   efforts. **Ordinary Guideline scoring is implemented**; no missing-spin,
   missing-PC or wrong-normal-score claim applies to this run.

2. **Minor — The visible field is10×18 rather than10×20.**
   [game.ts](../gpt-6.3-astra-xhigh/src/game.ts), lines3–4. All18 rows are
   rendered; there are no two additional visible rows clipped by CSS or
   supplied as hidden storage. Constants govern collision and clearing.
   Same field-fidelity severity as high and the earlier nonstandard fields.

3. **Minor — Lower descent retains exhausted lock time and reset usage.**
   [game.ts](../gpt-6.3-astra-xhigh/src/game.ts), lines154–160,190–193,207–223.
   O0 at(−1,12), supports(0,14),(1,14). Fifteen alternating Right/Left moves,
   wait490ms, Right twice: departs at x2 with resets15/lockTime490, lands at
   y16 **4000ms** later, locks at **4010ms**, expected4500ms. The ordinary
   control locks4500ms. Exhaust15 without the wait, leave/land, wait400ms,
   Right,100ms: **six stored cells** including supports, expected two with
   the O still active after a renewed reset. Both real-key browser views
   reproduce this. Same single clock/budget minor as high/low/medium.
   Exact500ms delay, full reset15, failed shifts and retained same-height
   clock otherwise work; this is not the previous Astra6.2 early-cap bug.

4. **Minor — A reachable partial hidden lock prematurely ends play.**
   [game.ts](../gpt-6.3-astra-xhigh/src/game.ts), lines238–246.
   From a normal T0 spawn at(3,0) on an otherwise empty setup, put stack
   only at(7,2),(8,2). Right four times, then real CW: the third SRS test
   succeeds at **T1(6,−1)** with cells(7,−1),(7,0),(8,0),(7,1). Its ghost
   distance is zero. Set the next piece to I; its normal spawn at(3,0) is
   independently open, including after the intended partial T placement.
   Space sets **over=true** and leaves only the two support cells. Expected
   continued play with all six cells stored, including the hidden T mino.
   Real Right/Up/Space in both browsers reproduces the same pose and loss.
   `lock()` rejects *any* negative cell instead of a wholly hidden lock.
   The wholly hidden O control correctly ends play. Same partial-lock
   boundary severity as Qwen3.8 Flash low, Sol6.2 low and Astra6.2 medium;
   it is separate from the18-row field and star-overflow rule.

## Calibration and category rationale

The primary references are [Astra6.3 low6.05](gpt63-astra-low-review.md)
and [medium6.25](gpt63-astra-medium-review.md). High receives the same
three broad shape/SRS, replacement-scoring and gravity/progression majors,
field minor and grouped lower-clock minor. It does **not** get low's redraw
minor or medium's Down-entry minor: both independent regressions pass.
Three high pieces really are tetrominoes; this is recorded rather than
claiming all seven are three/five-cell shapes. A mixed set and generic
kicks still replace the required ordinary seven-piece SRS feature.

Xhigh gets full credit for all28 canonical states, all48 non-O kick lists
and672 real first-fitting SRS outcomes, including all five selected kick
indices. It does not get the geometry/SRS or gravity major, nor the lower
efforts' absent ordinary/advanced-scoring finding. The mandatory recurring
wave rule is a new core-game substitution and is one major, rather than
pretending its working base scoring is absent. Field and partial-lock
severity follow [Sol6.2](gpt62-sol-review.md) and
[Astra6.2 medium/high](gpt62-astra-medium-high-review.md). Related clock
variants remain one minor per effort. No defect is deducted again in code,
simplicity or UX. Optional controls, high-level gravity floors, ordinary
floating-point frame-boundary sampling and unresolved automatic-gravity
spin history receive no deductions.

**Own tests high6.0:**11 meaningful unchanged cases cover the actual opening
clear/ghost/star score, ten actual bags with queue refills, full restricted
hold/swap queue/orientation, real CW/CCW cycles for every native kind, wall/
floor kicks, atomic failed movement/rotation, exact gravity/soft/hard points,
pause, natural contact and the full15-reset cap, native three-row PC and
combo/level arithmetic, blocked hold/lock spawns and terminal guards, and
natural top-out without overlap. This is broader than low's6 and medium's7
cases (4.5/5.0), especially atomic failures/contact/cap and real bag streams.
It does not test authoritative tetromino/SRS data, Guideline scoring tiers,
spins/mini/B2B/PC bonuses, failed resets/ledges/new-lowest clocks, hidden
outcomes, restart or browser input. Tests for the intended custom rules are
not evidence of Guideline conformance, but their meaningful native-engine
coverage counts. Audit probes earn no own-test credit.

**Own tests xhigh7.0:**14 unchanged cases cover50 helper bags; actual hold/
queue/orientation, both-direction real cycles, T/I walls and T floor, trapped
atomic rotation, exact obstructed ghost/soft/hard/weld, contact and full15
cap, consecutive non-PC Tetrises/B2B/combo/old-level crossing, gravity1/2,
PC Tetris2800, a real full zero-line spin, multiple star-deposit cycles,
blocked normal/held spawn with terminal guards, actual opening two-line
clear, and fast-gravity contact. Compared with
[Astra6.2 high7.0](gpt62-astra-medium-high-review.md), exact cap/contact/
fast-gravity checks offset less mini coverage; it is below
[Astra6.2 xhigh7.5](gpt62-astra-xhigh-max-review.md)'s full/mini and chained
PC cases. Missing authoritative matrices/all kick lists, PC1–3/B2B-PC,
mini/line/fifth-kick/HD-SPIN-1 scoring, failed-reset/ledge/lower-row tests,
hidden/partial outcomes, restart and browser/input prevent a higher score.
Unseeded bag assertions are order-independent; no flaky fixture was found.

**Code9.0 / simplicity9.0, both:** strict readable dependency-free TypeScript;
a DOM-free engine with injectable RNG; direct controller/render modules,
small allowlisted Node servers and proportionate tests. High separates
engine/controller/tile-rendering/scenery (758 TS lines); xhigh separates
pieces/engine/controller/view/audio (838 TS lines). Drawing and responsive
style account for most size, with no framework or unnecessary state layer.
Some state is mutable/public, but names, types and short helpers are clear.
The more extensive rendering/controllers justify9.0 simplicity rather than
the especially small two-module low/medium9.5. Wrong rules are charged only
to correctness, not a second code-quality penalty.

**Browser UX9.0, both:** distinct colors, clear grid and ghost, dimmed used
hold, score/level/line displays, best storage, complete instructions,
pause/resume and R restart, sound toggle and deliberate movement repeat.
Both keep all essential state and seven working phone actions on screen.
High shows three desktop/two phone previews; xhigh shows five at both sizes,
uses DPR-backed resize-aware canvases, reduced-motion handling and visibility
pause. The useful art improves contrast and identification without hiding
play. Scores match the complete responsive Astra6/6.2 UI calibration; art
quantity does not independently raise a category. Clicked Sound→Space works
for both; the older focused-button failure is not inherited.

| Run/view | Field x,y | CSS field size | Document size |
|---|---|---|---|
| high desktop |460,140.72|360×600|1280×800|
| high phone |21.27,189.58|231.66×386.09|390×844|
| xhigh desktop |479.55,112.52|320.89×577.73|1280×800|
| xhigh phone |17.56,237.11|235.72×424.45|390×844|

## Coverage, preservation and reproduction

Read TETRIS.md, AGENTS.md, reviewer brief, SPEC/HD-SPIN-1, rubric/conformance
and the specified Astra6.3/6.2/6 calibration. Read both complete engines,
piece definitions, delivered tests, controllers/renderers/audio/scenery,
HTML/CSS, server, README, configs/lockfiles/ignore files. Font/license and
SVG/PNG assets were inspected as applicable, and their loaded appearance
is present in the screenshots. Evidence hashes **16 high +20 xhigh =36**
delivered files, excluding STATISTICS.md and generated/dependency folders.
No delivered implementation was built, installed, served or edited in place.

```sh
python3 .audit/run-gpt63-astra-high-xhigh-audit.py --offline
python3 .audit/run-gpt63-astra-high-xhigh-audit.py --offline --review
# Focused engine replay:
python3 .audit/run-gpt63-astra-high-xhigh-audit.py --offline --engine-only --effort xhigh
```

[Runner](run-gpt63-astra-high-xhigh-audit.py),
[engine probes](gpt63-astra-high-xhigh-audit.mjs),
[browser probes](gpt63-astra-high-xhigh-browser.cjs),
[complete evidence](gpt63-astra-high-xhigh-evidence.json).
`--record` intentionally refreshes observed evidence. Normal replay compares
all engine/browser outcomes with pinned records. Omit `--offline` only if
cached dependencies are unavailable; Chromium is never downloaded.

Each effort uses a new random temporary copy, locked `npm ci --ignore-scripts
--offline`, explicit build and unchanged `npm test`. TypeScript5.9.3;
Node/npm/Python/Playwright/Chromium versions are in evidence. Both delivered
servers have only their copied8321 port literal changed to a free port in
41000–49999; routing and MIME behavior are unchanged. The literal is restored
before copied-delivery hashes are compared. Declared `npm start` is used.
All delivered source hashes match before/after; protected registry, pricing
and statistics are unchanged.

Both engines run in Node and again through served modules in1280×800 and
390×844 Chromium, with byte-for-byte JSON equality of outcomes. Coverage:
28 states;56 native/48 canonical ordered kick captures;672 actual rotations
each;100 actual bags over10 seeds each; hold/retrieval, all seven obstructed
ghosts and exact drop/weld points, soft drop/entry,499/500 and full15 cap,
failed-wall clocks, natural contact at integer/60/144Hz partitions, ordinary/
exhausted ledges, new-lowest and same-height retention, hold-replacement
clock, visible nonadjacent compaction, normal/PC native clears, combo and
old-level scoring,20 gravity levels and line boundaries, blocked normal/
held spawns/terminal guards, natural game-over and three fresh restart bags.

Xhigh additionally covers normal/PC1–4, full/mini zero/single with real
rotation and hard/timed locking, four facings, full double, fourth/fifth-kick
classification, failed/no-rotation controls, positive/zero hard-drop and
manual soft-travel credit, B2B/combo/chain break/no-clear continuity,
level-two combo, B2B PC5200, zero-line spin combo behavior, actual star bonus/
raise/overflow, legal reachable partial and wholly hidden locks. High has
no canonical seven-piece SRS mapping, no four-row piece and no spin engine;
these missing features are not claimed as passing tests.

Browser checks use observation handles appended only to served entry
responses, deterministic random/RAF clocks, legal setup boards/poses and
actual keyboard/pointer events. Rule bodies and own assertions are never
replaced. Capture-only `fits=false` enumerates ordered kick candidates on
sacrificial engines and is not used in actual rotation/scoring checks.
Actual keys cover all required aliases, hold, Down/Space/R, pause buttons,
help, Sound→Space, DAS/ARR, cap15, lower-row budget, repeated-kind timed
spawn/queue redraw, and all seven phone actions. Xhigh's spin/HD-SPIN-1,
partial lock and third-star wave also have real-key checks. All **12 final
initial/playing/automatic-lock PNGs were visually inspected** before removal.
No application page error or required asset failure occurred.

Focused deterministic audit, not a state-space or long-play proof. Chromium
only; no physical touch/HiDPI hardware, other browser engine, exhaustive
multi-key/focus/repeat sequences or spin-triple/mini-double integration.
Boundary fixtures are explicitly legal setups; xhigh's partial failure has
a real normal-spawn-to-pose action path. High's rejected above-top space is
recorded under its replaced SRS feature, not a manufactured invalid lock.
At a nominal1500ms in floating60Hz partitions, both sample the weld one
frame later due sub-picosecond accumulator round-off; integer partitions
hit1500ms exactly. This is recorded without a new floating-boundary deduction,
consistent with earlier Astra audits.

An initial browser assertion compared CSS-uppercased `innerText` with mixed
case; the harness now normalizes case. No application change was needed.
Final expanded workflows passed both efforts in order, and all owned
browsers/server groups/copies/logs/PNGs were closed or removed, including
on failed harness attempts. No model was generated or rerun.

## Validation

- Fresh locked builds, unchanged own11/14, independent Node/served engines
  and both real-input Chromium views: **passed**.
- `python3 scripts/benchmark.py render`: **passed**.
- `python3 scripts/benchmark.py verify`: **passed**.
- Audit fixture syntax, score arithmetic/deductions, old ranking preservation,
  delivered hashes, protected-file preservation and `git diff --check`:
  **passed**. All122 previous ranking entries retain identical data.

The independent quality audit is finished. Parent read-back, reviewer quota
recording and isolated project archival remain with the orchestrator.
