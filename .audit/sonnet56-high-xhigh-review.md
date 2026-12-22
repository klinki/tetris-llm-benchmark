# Claude Sonnet 5.6 high / xhigh independent audit

**2026-12-22, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **high → xhigh**, personally, without delegation. Actual identity
read from my own native Codex `turn_context`: **model=gpt-6.1-sol,
effort=xhigh**, native session **01a29ef2-b2e6-7bf2-9c70-4736411eb42e**,
turn `01a29ef2-b452-7730-a28d-43a44e112343`. The exact rollout path is in
[evidence](sonnet56-high-xhigh-evidence.json). My own T3 metadata independently
confirms Codex / gpt-6.1-sol and the subagent relationship:
[Audit Claude Sonnet 5.6 high + xhigh (Sol xhigh)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A01ed1358-573f-4a54-8488-0bc248a6bb17%3Adelegate-task%3Ad61159b2-130f-47d5-bcf7-ff2dd26657f3).
No tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Generation effort, time, tokens, cost and quota have no quality
score effect.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a29ef2-b2e6-7bf2-9c70-4736411eb42e`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 87→87% (0 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| high | 9.0 | 7.5 | 9.0 | 8.5 | 9.0 | **8.65** | 2 minor |
| xhigh | 9.5 | 8.5 | 9.0 | 8.5 | 8.5 | **9.00** | 1 minor |

Half-point categories; weights 40/20/20/10/10. High correctness is
`10−2×.5=9.0`; weighted `3.60+1.50+1.80+.85+.90=8.65`.
Xhigh correctness is `10−.5=9.5`; weighted
`3.80+1.70+1.80+.85+.85=9.00`. Both install, build, pass all **14 / 29
unchanged own tests**, and start at both browser sizes. Passing audit
assertions reproduce known defects as well as conforming behavior.

## High findings

Native coordinates use x=0..9 and stored y=0..39; y=20 is the first visible
row. Both engines have 20 visible rows and 20 hidden rows. Fixtures set legal
poses, stacks and clocks, then use delivered actions. No spin eligibility,
rotation result, scoring function or game-rule body is injected.

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-sonnet-5-6-high/src/game.ts), `update`.
   Empty board, floor O r0 at **(3,38)**. Repeat 15 times: advance **10 ms**
   and make a successful alternating Right/Left move, starting Right.
   At absolute **150 ms**, the O remains active, the board is empty,
   `lockResets=15`, `lockTimer=0`. `update(1)` welds its four cells at
   **151 ms**, expected a full final reset interval until **650 ms**.
   `lockResets >= MAX_LOCK_RESETS` is an independent lock condition.

   Actual ArrowRight/ArrowLeft and the unchanged served RAF callback
   reproduce this at **1280×800 and 390×844**. Existing-ground 499/500 ms,
   ordinary successful resets, failed-wall preservation and airborne ledge
   safety pass. Same single minor as Sonnet 5.6 low/medium and Opus 5.5
   high/xhigh. Its appearance on recontact after an upward kick is grouped
   here; no extra landing deduction is charged.

2. **Minor — A downward SRS kick does not renew the lower-row reset budget.**
   [game.ts](../claude-sonnet-5-6-high/src/game.ts), `tryShift` and `descend`.
   Set **T r0 at (4,35)**. Fill rows **37..39** except holes at
   **(4,37),(4,38),(5,38),(4,39)**; add a blocker at **(4,35)**.
   The initial pose is legal and grounded; the board has **27** cells.
   Perform **12 successful alternating Right/Left moves**, starting Right,
   each after **10 ms**. At **120 ms** it is back at (4,35), with 12 resets.
   A real CW rotation uses the **fifth SRS kick**, reaching **T r1 (3,37)**.

   Actual reset count is **13**, expected **0** for a genuinely new lowest
   row. `lowestY` is updated only by `descend`; `tryShift` merely consumes
   another reset. The same fixture in xhigh resets the budget to zero.
   Continue **CCW, update(1), CW, update(1)**: high prematurely locks and
   clears three rows at **122 ms**, scoring **1600** and leaving one marker
   cell. Expected: the T is still active, no lines or points awarded, all
   **27** stack cells retained. The next CCW in the recorded trace operates
   on the replacement piece in high; xhigh still rotates the original T.
   Real arrows/Z and unchanged browser callbacks reproduce the divergence
   at both sizes.

   This is a separate lower-row policy failure, visible in the reset count
   **before** cap exhaustion. Giving reset 15 its full interval alone would
   still leave the lower placement with a spent allowance. Conversely,
   renewing on downward kicks would not repair finding 1 on a stationary
   O. Clock/budget symptoms of missing lower renewal are grouped once,
   matching the lower-row minor in the Astra and Sol calibration. Ordinary
   **gravity** descent below the previous lowest row renews both clocks and
   budget correctly; the finding is limited to player kicks.

## Xhigh finding

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-sonnet-5-6-xhigh/src/game.ts), `update`.
   The identical floor O fixture produces `lockTimer=0, lockResets=15` at
   **150 ms**, then four welded cells at **151 ms**, expected the final
   interval through **650 ms**. The independent `lockResets >=
   MAX_LOCK_RESETS` condition causes it. Both actual-key browser views
   reproduce it. Grounded timing, failed actions, ledges and new-lowest
   renewal otherwise pass, including the downward fifth-kick fixture that
   fails in high. The exhausted-budget upward-kick setup retains its clock
   while airborne, then triggers this same premature-cap condition on
   recontact; that is one finding, not a second contact-clock deduction.

## Naming, colors and calibration

**I agree with the low/medium audit's presentation interpretation.**
The titles **Stackfall / Drystack** and custom palettes receive no deduction.
[`TETRIS.md`](../TETRIS.md) describes TetrisJS but does not require a literal
page title or brand. Its explicit visuals requirement is a different color
for each shape. Both render all seven canonical tetrominoes with seven
distinct colors. This follows the earlier Sonnet, Opus, DeepSeek and Astra
audits' presentation checks. A different name or palette earns no points
merely for novelty; altered geometry or game rules would still be findings.

The primary comparison is [Sonnet 5.6 low/medium](sonnet56-low-medium-review.md):
**7.90 / 8.80**. Both new runs avoid low's real-browser gravity failure,
and both retain the same cap minor. High additionally fails lower renewal
after a player kick. Neither gets the older
[Sonnet 5.5](sonnet-review.md) soft-drop burst, missing advanced scoring,
missing hidden lock-out or clipped phone-panel findings: these were checked
afresh and pass. High's coincident **8.65** with Sonnet 5.5 high represents
different defects and category tradeoffs. Xhigh's **9.00** also matches
Sonnet 5.5 xhigh with a different timing defect and phone-layout tradeoff.

The cap severity follows [Opus 5.5 efforts](opus55-efforts-review.md),
finding 4. Lower-row severity follows
[Astra 6 xhigh](gpt6-astra-xhigh-review.md) and
[Sol 6.2 xhigh/max](gpt62-sol-xhigh-max-review.md); its clock/budget symptoms
are grouped. Canonical geometry, complete scoring and actual natural gravity
pass here, unlike the substantive substitutions in
[Astra 6.3 high/xhigh](gpt63-astra-high-xhigh-review.md). Tests and structure
are also calibrated against [Sol 6.1](gpt61-sol-review.md), including the
9.35 high run: the present suites are less exhaustive. Earlier entries'
scores and findings remain unchanged. No optional touch, preview-count,
high-level gravity cap, spawn-height, floating-point frame-sampling or
unresolved automatic-gravity spin deduction is added.

## Own-test rationale

**High: 7.5, all 14 cases pass, 184 delivered test lines.** Its suite checks
20 whole helper bags; every type's CW four-turn return; both wall limits;
a real I wall kick; exact hard-drop distance points and welded cells;
integrated four-row perfect clear; exact 1200-point real-rotation T-spin
double; scoring-helper level-scaled B2B/combo and no-clear continuity/break;
restricted hold and post-lock retrieval; level-one gravity; grounded
499/500 ms; bounded lock resets; exact immediate soft-drop point; blocked
hold-spawn/restart; and direct Input DAS, latest-direction fallback and
release behavior. Its reset test does not pin the last allowed interval.
The integrated PC and direct input add useful coverage over simpler suites,
but it lacks canonical intermediate states/all kicks, an independent
obstructed ghost, minis/fifth-kick/HD-SPIN-1, full scoring tables, integrated
chains/PC tiers, level-crossing arithmetic, higher-level engine gravity,
held orientation/clocks, failed-reset/ledge/retained/lower-kick clocks,
hidden lock-out, event binding, pause and browser integration. This fits
the 7.5 tier; it is narrower than Sonnet 5.5 high's 8.0 suite in exact
geometry/scoring-helper and blocked-rotation coverage.

**Xhigh: 8.5, all 29 cases pass, 369 delivered test/helper lines.** It checks
50 bags, non-consuming peek, exact T/I/O spawns, both-direction all-type
four-turn cycles, a real I wall kick, exact floor ghost/drop points and
weld, 20× soft drop and banked-normal-time entry, gravity helper samples,
499/500 ms timing, finite reset cap, restored gravity-descent budget,
restricted hold/retrieval, row shift/ten-line progression, integrated full
double and fifth-kick triple, integrated mini single, non-spin control,
level-scaled helper B2B/combo/PC and chain continuity/break, blocked spawn,
restart, wholly hidden lock-out and paused actions. Six additional input
cases dispatch actual events to the delivered Keyboard: exact DAS/ARR,
direction priority/fallback, required bindings, QWERTZ Z, guarded R/browser
shortcuts and focus-loss release/pause. The cap test explicitly expects
the premature lock, so that assertion is not evidence of correct cap timing.

This is the same 8.5 tier as Sonnet 5.5 xhigh and Astra 6 xhigh: useful
mini/triple and real keyboard coverage balance fewer integrated chain/PC
and independent-ghost checks. It is below the 9.0+ suites. Missing coverage
includes complete state/kick oracles, obstructed ghost independence, all
normal/PC tiers through the engine, HD-SPIN-1, four spin facings, exact
pre-clear level/higher-level combo, held orientation/clock, failed resets,
retained/contact/ledge/downward-kick policy, partial hidden locks, and the
unchanged browser loop. Audit probes earn no own-test credit.

## Code, simplicity and browser UX

**Code 9.0 / simplicity 8.5, both.** High has **885 source TypeScript lines**,
xhigh **859**. Both keep geometry/kicks, bag, board, scoring, game, input,
renderer and bootstrap in focused modules. Rules are DOM-free, random
sources injectable, clocks consistently milliseconds, data bounded, and
helpers readable. Both use strict TypeScript with unused/return/fallthrough
checks; high additionally checks unchecked indexes. There are no runtime
dependencies, framework or build machinery beyond TypeScript and small
allowlisted Node servers honoring PORT. High avoids unchanged redraws with
its state version. Xhigh caches its decorative tile sprites and bounds
renderer work to the fixed field; its larger renderer remains contained.
The source is not code golf. Publicly mutable game state requires caller
discipline but enables direct testing. These scores assess structure and
proportionality, without deducting the correctness findings again.

**High UX 9.0.** Clear tiles, a restrained grid, colored outlined ghost,
dimmed unavailable hold, five recognizable previews, legible stats/help,
live clear messages, pause/game-over overlays, canvas label, DAS/ARR,
focus-loss cleanup and device-density backing support play. Desktop board
is **315×630**. At **390×844**, the **175×350** board and hold/stats/next
fit together, with the legend below and no scrolling needed. The phone
field is small, but substantially more legible than medium's 110×220 field;
all supporting state and restart instructions remain readable. Its balanced
layout earns the small UX increase over medium's 8.5.

**Xhigh UX 8.5.** Desktop state is clear around a **320×656** canvas: the
20-row field plus half a row of hidden-buffer preview. Its cached mineral
tiles, ghost, dimmed hold, five previews, clear callouts, status semantics,
help and pause/restart feedback are usable. The artwork earns credit for
recognizable blocks, not for rendering complexity. At phone width the
board remains **320×656**, at **x=35**. The document is **1733 px** high;
hold is at **y=775**, score below it, next at **y=1117**, then controls.
Everything fits horizontally and is reachable by normal vertical scrolling,
so this is not the earlier clipped-panel correctness defect. Separating
score/hold/next so far from the active field makes phone play less convenient,
which limits UX to 8.5. Neither run supplies touch controls; the prompt
specifies keyboard input. No page errors or failed required assets occurred.

## Coverage, preservation and reproducibility

Read delivered source/tests, page/style/server, manifests/lockfiles,
TypeScript configs, ignore files and README, alongside the brief, rubric,
[SPEC](SPEC.md) and cited calibration. Fresh random copies run locked
`npm ci --ignore-scripts --offline`, explicit build and unchanged `npm test`.
Both servers use their delivered PORT setting on free **41000–49999** ports;
no server patch or other implementation edit is needed.

```sh
python3 .audit/run-sonnet56-high-xhigh-audit.py --offline
```

The [runner](run-sonnet56-high-xhigh-audit.py),
[engine probes](sonnet56-high-xhigh-audit.mjs) and
[browser probes](sonnet56-high-xhigh-browser.cjs) reuse the earlier Sonnet
scaffold and independent DeepSeek SRS oracle. Each run records:

- **28 canonical SRS states**, allowing O's fixed origin offset;
  **48 ordered non-O kick lists**; **672 actual rotations** against walls,
  floor and deterministic stacks, selecting all five kick indices.
- **100 live engine bags**, hold restriction/retrieval/orientation/queue,
  seven obstructed ghosts, exact hard-drop cells/points, normal/soft entry
  after 0/800 ms and sustained 20× soft points/rate. High immediately steps;
  xhigh waits its first soft interval with no banked time and takes only
  one immediate row when normal time was banked. Neither bursts.
- Lock 499/500 ms, successful/failed resets, final-cap defect, contact
  partitions at 1/10/100 ms and 60/144 Hz, same-height budget, ledges,
  exhausted-budget lower descent, retained upward-kick clocks, fresh hold
  gravity and the player downward-kick comparison.
- Integrated normal clears and PC bonuses **900/1500/2300/2800**;
  full/mini zero/single hard and timed locks; full double/triple; fifth-kick
  promotion; every facing; B2B/combo and **5200** Tetris/no-clear/Tetris-PC;
  chain breaks, level-two combo, old-level boundary awards, manual-soft
  cancellation, no-rotation/failed-action controls, and SPEC's HD-SPIN-1
  travel **28**, zero-distance mini **100** and full **400**.
- All 20 gravity levels and ten-line progression, nonadjacent compaction,
  public-action partial/wholly hidden locks, blocked hold/next spawns,
  terminal guards and fresh restart.

Node outcomes exactly match the actual served modules in desktop and phone
Chromium. Browser checks first observe the untouched page under natural RAF:
the field changes after **2100 ms** and required real keys work. Later a
response seam appends observation/reset handles and captures the existing
RAF callback under a deterministic clock; its game/input/render bodies stay
unchanged. At **60 and 144 Hz**, normal O at y=24 falls exactly **two rows
in 2100 ms** in both runs. Real Left/Right/Up/X/Z/Left Ctrl/Down/Space/C/P/R
check movement, DAS, pause, drops, hold, spins, cap, downward renewal, hidden
loss and visible restart. Canvas aspect ratios and supporting layout pass.

Installed **Playwright 1.64.0 / Chromium 156.0.8078.4** only; nothing
downloaded. All **16 final natural/control/game-over/restart screenshots**
were opened and inspected, hashed and deleted. The initial local port bind
was sandbox-denied; the permitted localhost replay succeeded. Audit fixture
refinements did not change delivered code. Every owned browser/context,
server process group, temporary copy, log and PNG was cleaned. **18 high +
19 xhigh delivery hashes** exclude STATISTICS.md and generated/dependency
directories and are unchanged in both originals and tested copies.
`--engine-only`, `--effort`, `--record` and interactive `--review` are
supported; use an interactive terminal for screenshot inspection.

Coverage limits: Chromium at **1280×800 / 390×844**, physical-key simulation,
bounded fixtures and simulated refresh rates; no real touch hardware,
high-DPI hardware, other browser engine, screen-reader certification,
exhaustive state search or long human-play session. Automatic-gravity spin
history remains outside the benchmark's resolved HD-SPIN-1 interpretation.
Repository render/verify and whitespace checks pass; evidence records the
commands and artifact hash. This review changes no implementation, registry,
pricing or statistics and makes no commit, push or archival action.
