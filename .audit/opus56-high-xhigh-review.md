# Claude Opus 5.6 high / xhigh independent audit

**2026-12-22, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **high → xhigh**, personally, without delegation. Actual identity
read from my own native Codex `turn_context`: **model=gpt-6.1-sol,
effort=xhigh**, native session **01a29f84-eb34-7da2-a69a-6d7be6098be6**,
turn `01a29f84-ed19-7b00-8f47-65b28ac7d220`. The exact rollout path is in
[evidence](opus56-high-xhigh-evidence.json). My own T3 thread metadata also
confirms Codex, the model and the independent subagent relationship:
[Audit Claude Opus 5.6 high + xhigh (Sol xhigh)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aebd878fc-a088-4367-9dda-76cdeb505d29%3Adelegate-task%3A48c3b52a-d6cd-4c3e-980f-cb1add59e376).
No tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Generation effort, time, tokens, cost and quota have no quality
score effect.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a29f84-eb34-7da2-a69a-6d7be6098be6`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 89→89% (0 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| high | 8.5 | 8.0 | 9.0 | 8.5 | 8.5 | **8.50** | 3 minor |
| xhigh | 9.0 | 8.5 | 9.0 | 8.5 | 8.5 | **8.80** | 2 minor |

Half-point categories; weights 40/20/20/10/10. High correctness is
`10−3×.5=8.5`, weighted `3.40+1.60+1.80+.85+.85=8.50`.
Xhigh correctness is `10−2×.5=9.0`, weighted
`3.60+1.70+1.80+.85+.85=8.80`. Both fresh locked installs, explicit builds,
unchanged own suites (**24 / 31 tests**) and desktop/phone Chromium starts
pass. Passing audit assertions reproduce defects as well as conforming
behavior; they earn no own-test credit.

## Coordinates and common lower-kick fixture

The audit uses stored **y-down coordinates 0..39**, with y=20 the first
visible row; x=0..9. These are high's native coordinates. Xhigh uses y-up:
native origin `y = 40 − boxSize − auditY`, with box sizes I=4, O=2 and
JLSTZ=3. Thus audit O (3,38) is native O (3,0), and audit T (4,35) is
native T (4,2). Reflection changes access and coordinates only; game-rule
bodies, collision results and spin credit remain delivered code.

For the lower-kick fixture, start a legal, grounded **T r0 at (4,35)**.
Fill rows **37..39** except holes at **(4,37),(4,38),(5,38),(4,39)**;
add a blocker at **(4,35)**. There are **27 stack cells**. Repeat **12
times**: update 10 ms, then a successful alternating Right/Left move,
starting Right. At **120 ms**, T is back at (4,35), timer 0, resets 12.
CW uses the **fifth SRS kick** and reaches **T r1 (3,37)**, a new lowest
origin row. The renewed reset count should be **0**, independently of
whether the engine grants the final reset its proper timer.

## High findings

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-opus-5-6-high/src/game.ts), `update` and `steer`.
   Empty board, landed **O r0 (3,38)**, zero clocks and resets. Repeat
   15 times: update **10 ms**, then alternating successful Right/Left,
   starting Right. At **150 ms**, no cells are welded, reset count is 15,
   lock timer is 0. `update(1)` welds four cells at **151 ms**, expected a
   complete final interval through **650 ms**. `lockResets >= 15` is an
   independent lock condition.

   An exhausted-budget upward-kick control also clears the retained timer
   and increments resets to 16. Legal L r1 (3,35), blockers
   (5,36),(6,37),(4,38), timer 490/resets 15: real CCW kicks to airborne
   L r0 (3,33), actual timer 0/resets 16 rather than retained 490/15.
   On recontact the same independent cap condition forces the lock. These
   are grouped manifestations of capped-reset handling, like Opus 5.6 low;
   no separate retained-clock deduction is added.

2. **Minor — A downward kick immediately spends one renewed reset.**
   Same file, `tryPlace` and `steer`. Use the common lower-kick fixture.
   Actual post-kick reset count is **1**, expected **0**. `tryPlace`
   correctly recognizes the new lowest row and resets the count, then
   `steer` immediately increments it again because the action was grounded.
   Continue alternating **CCW/CW**, with `update(1)` after each turn.
   After only **14 further actions**, at **134 ms**, the T locks, clears
   three rows and scores **1600**, leaving one marker. Expected after 14
   actions: original T still active, reset count 14, no clear or points,
   all 27 stack cells retained. The final cap's missing interval is finding
   1; this finding is the independently lost manipulation allowance.

   This is narrower than xhigh's complete failure to renew, but it still
   loses an allowed reset. Repairing only the final timer would leave a
   count of 15 after 14 subsequent actions and no allowance for action 15.
   Repairing only lower-row accounting would leave the stationary O's
   early fifteenth lock. One lower-row minor follows the established
   allowance/accounting calibration; it is not a second cap penalty.

3. **Minor — Fixed phone layout clips hold, stats and next.**
   [style.css](../claude-opus-5-6-high/style.css). At **390×844**, the
   document is **499 px** wide. The whole **300×600** board fits at
   **x=45**, but the **110×66** hold canvas begins at **x=−96**; the stats
   container begins at **x=−109**, and the **110×330** next canvas begins
   at **x=376**. Most supporting state lies outside the viewport. Attempted
   negative scrolling remains at scrollX=0, so left-side state cannot be
   recovered by ordinary horizontal scrolling. Desktop fits: board x=490,
   hold x=349, next x=821. Expected: supporting information remains visible
   or reachable through ordinary scrolling. This is one layout finding,
   not separate hold, stats, queue and board deductions. The board itself
   is fully visible.

Both engine findings reproduce with actual Arrow keys/Z and the unchanged
served RAF callback at **1280×800 and 390×844**. Screenshots and DOM geometry
establish the layout finding on the unchanged page.

## Xhigh findings

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-opus-5-6-xhigh/src/game.ts), `update`.
   Native **O r0 (3,0)**, zero clocks, `lowestY=0`, `hasLanded=true`.
   The same 15 alternating moves after 10 ms each leave an empty board,
   reset count 15 and timer 0 at **150 ms**. The next **1 ms** welds four
   cells, expected the final delay through **650 ms**. Native actions and
   unchanged callbacks reproduce it at both browser sizes.

   Unlike high, the exhausted upward-kick control preserves timer 490 and
   count 15 while airborne. It still triggers the same premature-cap
   condition on recontact, grouped here. Ordinary grounded boundaries,
   successful resets, failed-wall preservation and airborne safety pass.

2. **Minor — Downward SRS kicks do not renew the lower-row allowance.**
   Same file, `tryPosition`, `resetLockDelay`, `fall`, `startLockDelay`.
   The common T fixture is native **T r0 (4,2)**; CW reaches native
   **T r1 (3,0)**. Actual reset count **13**, expected **0**. Only `fall`
   calls `startLockDelay` on a lower row; the rotation path retains the
   spent budget and consumes one more reset. Continue CCW, update 1 ms,
   CW, update 1 ms. At **122 ms**, actual score **1600**, lines **3**,
   one marker cell, replacement piece active. Expected: no points/lines,
   original T active and all 27 stack cells retained. The next recorded
   CCW rotates the replacement O. Actual keys reproduce it in both views.

   Exactly the lower-kick failure and severity in Sonnet 5.6 high. This is
   separate from the final reset's short interval: the spent budget is
   visible before exhaustion. Ordinary gravity descent to a genuinely
   lower row renews both clocks and allowance correctly in both runs.

## Calibration and resolved checks

The cap finding matches [Opus 5.6 low/medium](opus56-low-medium-review.md),
[Opus 5.5 high/xhigh](opus55-efforts-review.md) and
[Sonnet 5.6 high/xhigh](sonnet56-high-xhigh-review.md). High's lower-row
off-by-one follows the manipulation allowance treatment in
[Step 5](step-5-default-review.md); xhigh repeats Sonnet 5.6 high's more
pronounced lower-kick failure. Several clock traces for one policy error
are grouped, while the independent cap and lower-row policies each receive
one minor. Phone support clipping matches
[Opus 5.5 medium's isolated rerun](opus55-medium-rerun-review.md), including
its fully visible board and unreachable negative-x information.

Neither run inherits missing perfect clears, multi-row soft-entry bursts,
early pre-contact lock charging or missing hidden lock-out. All are checked
afresh. High takes one immediate soft row on entry and clears fall progress:
after 0 or 800 normal ms, enabling Down then updating 1 ms gives **one
row/point**. A fresh 150 ms hold gives **four** rows/points including the
immediate one. Xhigh preserves fractional-row phase, giving zero rows in
the corresponding 1 ms entry and three rows/points in fresh 150 ms. Both
policies are accepted by the existing calibration.

Both retain canonical pieces/SRS, complete scoring and natural browser
gravity, unlike [Astra 6.3 high/xhigh](gpt63-astra-high-xhigh-review.md)'s
substituted geometry/game rules. Own-test breadth is below the
[Sol 6.1](gpt61-sol-review.md) 9.0–9.5 suites. No optional touch, preview
count, high-level gravity-cap, ordinary floating-boundary or unresolved
automatic-gravity spin deduction is introduced. Defects are charged only
to correctness, without repeating them in code, simplicity or UX.

The task's Fandom URL was inaccessible. Rechecked the independent oracle
against [SRS](https://tetris.wiki/Super_Rotation_System) and the existing
additive perfect-clear [scoring profile](https://tetris.wiki/Scoring).
[HD-SPIN-1](SPEC.md) controls pass: travel scores **28**, zero-distance
mini **100**, full **400**; manual soft travel cancels rotation credit.

## Own-test rationale

**High: 8.0, all 24 cases pass, 265 delivered test lines.** Meaningful
coverage includes 20 helper bags and non-consuming peek; all seven centered
spawn types; both-direction all-type four-turn returns; four explicit kick
lists and an actual I wall kick; wall limits; exact ghost-relative hard
points and welded cells; exact immediate/timed soft points and banked-time
entry; gravity helper samples; 499/500 ms and movement reset; restricted
hold/retrieval; row compaction; integrated consecutive Tetrises/B2B/combo,
real T-spin double and non-rotation control; integrated double PC; helper
level scaling and ten-line boundary; blocked hold-spawn, hidden lock-out,
terminal input and pause. The cap assertion explicitly expects the defect
and earns no correct-cap credit. Some fixtures assign active poses without
resetting private clock state; their passing checks remain useful in their
actual scope. Compared with low/medium, extra spawn/hidden integration
balances fewer chain-helper and restart checks, retaining the 8.0 tier.

Missing: complete independent states/kicks, independent obstructed ghost,
minis/fifth-kick/HD-SPIN-1, all scoring/PC tiers, B2B continuity/break and
pre-clear-level integration, failed/retained/ledge/lower-kick timing, a real
restart, keyboard binding/repeat and browser integration.

**Xhigh: 8.5, all 31 cases pass, 403 delivered test/helper lines.** Four
files contain tests and one contains helpers. They cover all seven exact
spawn bounds, exact T/I/O orientation samples and all 16 T/I ordered kick
lists; ten helper bags/peek; actual I wall kick; ghost-relative exact hard
points/cells; actual one-second gravity and helper curve/cap; 20× soft
points; lock boundary, bounded resets and lower gravity-descent renewal;
row shift; integrated single PC, full double, mini single and non-rotation
control; restricted hold/retrieval/orientation; real blocked-spawn loss,
restart and terminal guards; hidden lock-out; pause; 50,000 random-play
actions with board/pose invariants. Scoreboard tests pin all normal/full/
mini tables, all PC tiers, old-level crossing, B2B no-clear/zero-spin
continuity and ordinary break, B2B PC and combo breaks. Two direct AutoShift
tests pin DAS/ARR, release and latest-direction fallback.

Its cap case encodes immediate locking and earns no conformance credit.
The soft-rate check permits four or five rows, rather than pinning the
phase exactly. No complete orientation oracle, blocked/floor kick oracle,
independent obstructed ghost, integrated PC tiers/chains/fifth-kick triple,
HD-SPIN-1, retained/contact/downward-kick clocks, partial hidden lock,
keyboard events or browser suite. The useful exact scorer/kick tables and
AutoShift coverage justify 8.5, calibrated against Sonnet 5.6 xhigh's
different mix of event and scoring integration. Audit probes add no credit.
Unseeded bag assertions are order-independent; no flaky failure was found.

## Code, simplicity and browser UX

**Code 9.0 / simplicity 8.5, both.** High has **867 source TypeScript
lines**, xhigh **878**. Eight/ten readable strict modules separate board,
pieces/kicks, queue, scoring, rules, input, rendering and bootstrap; xhigh
also extracts AutoShift and HUD. Rules have injectable RNG, no DOM or timer
API, direct elapsed-time updates and bounded state. Runtime dependencies
are absent. Build machinery is TypeScript plus small local Node servers.
Public mutable state/emitted private fields need caller discipline; names,
types and short helpers remain clear. High caches tile/grid drawing and
previews while drawing the field every frame; xhigh skips unchanged
revisions and resizes its surfaces on window resize. Neither is code golf
or burdened by unnecessary frameworks. Scores match the readable Opus/
Sonnet structural calibration, without rededucting timing findings.

**Browser UX 8.5, both.** Conventional distinct colors, recognizable
beveled blocks, restrained grids, visible outlined ghosts, dimmed used
hold, five previews, score/level/line displays, complete keyboard legends,
DAS/ARR, latest-direction fallback, blur release/pause, clear messages and
working pause/loss/R overlays support play. Both preserve canvas aspect
ratios. High labels its field and announces clears; xhigh uses a live award
region and a status overlay. No pointer controls are supplied; keyboard
controls are the task requirement. High's clipping is charged once under
correctness. Xhigh's phone field is small, **150×300**, although all state
fits; the loss title wraps but the restart hint stays readable. These
tradeoffs support the existing 8.5 tier, with no novelty/artwork premium.

| Run/view | Field x,y | CSS field size | Document size |
|---|---|---|---|
| high desktop | 490,84 | 300×600 | 1280×800 |
| high phone | 45,82 | 300×600 | 499×844 |
| xhigh desktop | 480,61.05 | 320×640 | 1280×800 |
| xhigh phone | 120,227.14 | 150×300 | 390×844 |

## Coverage, preservation and reproduction

Read both delivered source trees, complete own suites, HTML/CSS, servers,
README, manifests/lockfiles, TypeScript configs and ignore files. Fresh
random temporary copies run locked `npm ci --ignore-scripts --offline`,
explicit build and unchanged `npm test`. TypeScript **7.1.2**; other
tool/browser versions are in evidence. Both delivered servers have only
their copied fixed PORT literal changed to a free port in **41000–49999**;
routing/MIME behavior stays intact, and the literal is restored before
copied delivery hashes are compared. Declared `npm start` is used.

```sh
python3 .audit/run-opus56-high-xhigh-audit.py --offline
# Pause for screenshot inspection before automatic cleanup:
python3 .audit/run-opus56-high-xhigh-audit.py --offline --review
```

[Runner](run-opus56-high-xhigh-audit.py),
[engine probes](opus56-high-xhigh-audit.mjs),
[browser probes](opus56-high-xhigh-browser.cjs),
[evidence](opus56-high-xhigh-evidence.json). `--record` refreshes observations;
normal replay compares them with pinned records. `--engine-only` and
`--effort` are supported. Installed Playwright/Chromium only; no downloads.

Per run, independent Node and served-Chromium outcomes match exactly:
**28 states, 48 ordered non-O kick lists, 672 actual first-fitting rotations**
selecting all five kick indices; all seven spawns; **100 live bags** over
ten seeds; hold restriction/retrieval/orientation/queue/fresh clock; all
seven obstructed ghosts and exact hard-drop points/cells; soft entry/rate;
499/500 ms, successful/failed resets, final cap, contact partitions at
1/10/100 ms and 60/144 Hz, ordinary/exhausted ledges, retained upward kick,
same-height return and downward-kick comparison; nonadjacent compaction;
integrated normal/PC 1–4, full/mini zero/single hard/timed locking, four
facings, full double/triple, fifth-kick promotion, failed/no-rotation
controls, hard/manual-soft travel cancellation; B2B/combo/chain breaks,
level-two combo, B2B PC **5200**, pre-clear crossings and all 20 gravity
levels; blocked hold/next spawns, terminal guards and legal partial/wholly
hidden locks. High's headless reset comparison constructs a new engine;
real R is independently checked in both browser sizes.

Each page first runs **untouched natural RAF**: the field changes after
2100 ms, and actual keys operate it. Later a response seam appends only
observation/reset handles; a deterministic clock invokes the existing
callback. No input, gravity, rendering or rule body is replaced. At **60
and 144 Hz**, levels **1/2/10/15** fall the expected **2/1/9/14 rows** in
**2100/793.001/600/100 ms**. Real Left/Right/Up/X/Z/Left Ctrl/Down/Space/C/
Escape/R exercise movement, DAS, priority/release, pause/blur, drops, hold,
spin controls, both reset findings, hidden loss and visible restart. Layout
and negative-scroll checks establish high's clipping. No page errors or
required asset failures occur. All **16 final natural/control/loss/restart
PNGs** were opened, inspected, hashed and removed.

The initial local port bind was sandbox-denied; the permitted localhost
replay passed. The preview tool rejected an about:blank URL, so the
requested installed Playwright harness supplied browser checks. Fixture
refinements changed no delivery. Every owned browser/context, server
process group, temporary copy, log and PNG was cleaned, including failed
attempts. **17 high + 23 xhigh = 40 delivery hashes**, excluding
STATISTICS.md and generated/dependency folders, are unchanged in originals
and tested copies. Registry, pricing and statistics remain untouched.

Coverage limits: bounded deterministic engine fixtures and Chromium at
**1280×800 / 390×844**; no exhaustive state-space or extended human-play
proof, other browser engine, physical touch/HiDPI hardware or screen-reader
certification. Mini-double is checked at the scorer, not an integrated
pocket. Ordinary floating-point contact sampling is recorded without a new
deduction. Automatic-gravity spin history remains outside HD-SPIN-1.

## Validation

- Fresh installs/builds, unchanged own **24 / 31**, Node/served-engine
  equality and both actual-input Chromium views: **passed**.
- `python3 scripts/benchmark.py render`: **passed**.
- `python3 scripts/benchmark.py verify`, including ranking verification:
  **passed**.
- Score arithmetic/deductions, prior ranking-entry preservation, delivery
  and protected-file hashes, probe syntax and `git diff --check`: **passed**.

No implementation, registry, pricing or statistics changes, model generation,
commit, push, PR or project archival action was performed.
