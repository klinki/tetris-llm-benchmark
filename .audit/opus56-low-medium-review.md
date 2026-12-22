# Claude Opus 5.6 low / medium independent audit

**2026-12-22, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **low → medium**, personally, without delegation. Actual identity
read from my own native Codex `turn_context`: **model=gpt-6.1-sol,
effort=xhigh**, native session **01a29f7a-105b-77c0-8067-3804ce8a3275**,
turn `01a29f7a-12c6-7df3-8b12-858f3a13d125`. The exact native rollout path
and delegated thread identifier are recorded in the
[evidence](opus56-low-medium-evidence.json). No tested-model transcript,
other run's transcript/native session or `~/.t3` file was read. An optional
read of the auditor's T3 thread metadata was rejected by automatic approval
review; native Codex metadata independently establishes the required identity.
Generation effort, elapsed time, tokens, cost and quota have no quality effect.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a29f7a-105b-77c0-8067-3804ce8a3275`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 88→89% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| low | 9.5 | 8.0 | 9.0 | 8.5 | 8.5 | **8.90** | 1 minor |
| medium | 9.5 | 8.0 | 9.0 | 8.5 | 8.5 | **8.90** | 1 minor |

Both correctness scores are `10−.5=9.5`. Both weighted totals are
`9.5×.40 + 8×.20 + 9×.20 + 8.5×.10 + 8.5×.10 = 3.80+1.60+1.80+.85+.85 = 8.90`.
Categories use half points. Both fresh locked installs, explicit builds,
unchanged own suites (**18 / 21 tests**) and desktop/phone Chromium starts
pass. Passing audit assertions reproduce the confirmed defect as well as
conforming behavior; they do not earn own-test credit.

## Low finding

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-opus-5-6-low/src/game.ts), `update` and
   `applyPlayerMove`. Start a legal, already landed O r0 on the empty floor,
   with native origin **(2,38)**, `lowestY=38`, `hasLanded=true`, zero lock
   timer and zero resets. This is equivalent to an O at (2,37) descending
   one row with `update(1000)` before starting the measured interval.
   Repeat **15 times**: `update(10)`, then a successful alternating
   Right/Left move, starting Right. At **150 ms** the board is empty,
   the O remains active, `lockResets=15`, `lockTimer=0`. `update(1)` welds
   four cells at **151 ms**, expected a full final reset interval through
   **650 ms**. `lockResets >= MAX_LOCK_RESETS` is an independent lock
   condition even though the last permitted reset just cleared the timer.

   Actual ArrowRight/ArrowLeft and the unchanged served RAF callback repeat
   the same early lock at **1280×800 and 390×844**. Ordinary 499/500 ms,
   successful movement resets, failed-wall preservation, airborne ledge
   safety and renewal after a genuinely lower gravity step or downward
   kick otherwise pass. In the exhausted-budget upward-kick setup, low
   additionally increments the count to 16 and clears its saved timer;
   on recontact the same independent cap condition forces the lock. This
   is grouped into the single cap-policy finding, not a second deduction.

## Medium finding

1. **Minor — Reset 15 locks immediately instead of granting its delay.**
   [game.ts](../claude-opus-5-6-medium/src/game.ts), `update` and
   `applyMovement`. Use native O r0 **(3,38)**, `lowestY=38`, `landed=true`,
   zero timer/resets. The identical 15 alternating moves after 10 ms each
   leave the board empty at **150 ms**, `lockResets=15`, `lockTimer=0`.
   `update(1)` welds four cells at **151 ms**, expected **650 ms**. The
   independent `lockResets >= MAX_LOCK_RESETS` condition causes it.

   Real keys and unchanged browser callbacks repeat it at both sizes.
   Medium retains the exhausted timer and count correctly while an upward
   kick is airborne, but immediately triggers this same cap condition on
   recontact. Ordinary contact, failed actions, ledges, lower gravity
   descent and downward-kick renewal pass. No separate contact-clock or
   lower-row deduction is warranted.

Coordinates above are native, with stored y=20 the first visible row.
The audit adapter normalizes only low's O origin by x+1 and its local O
cells by x−1, producing the same physical cells as medium's cropped 2×2 O.
Both cap traces therefore start at adapter x=3 and finish at x=4. Other
piece coordinates are unchanged. No game-rule body or spin credit is injected.

## Calibration and resolved objections

The cap finding matches the **minor** in
[Opus 5.5 high/xhigh](opus55-efforts-review.md) and all
[Sonnet 5.6 efforts](sonnet56-high-xhigh-review.md). The last allowed reset
deserves its complete delay. Multiple fixtures for the same condition are
one defect; no numerical penalty is repeated in code, tests or UX.

Neither run inherits the missing perfect-clear bonuses, 16-row soft-drop
burst, pre-contact lock charging, missing lower-row renewal or clipped
phone sidebars from the [Opus 5.5](opus55-medium-rerun-review.md) audits.
All are checked afresh. Low caps accumulated normal-gravity time to one
soft interval: after 800 normal ms, enabling Down and advancing 1 ms moves
one row and scores one point. This bounded entry behavior is accepted like
Sonnet 5.6 high; it is not the old multi-row burst. Medium preserves a
fractional row, moving zero rows after the same 1 ms and completing its
remaining 20% after 10 soft ms. Fresh sustained soft drop gives three
rows/points in 150 ms in both engines.

Both implement all canonical shapes/kicks and natural browser gravity,
unlike the altered geometry/gravity in
[GPT-6.3 Astra high/xhigh](gpt63-astra-high-xhigh-review.md). The scoring
profile is the existing additive PC profile and
[HD-SPIN-1](SPEC.md): full/mini zero-travel controls work; manual soft or
positive-distance hard travel cancels prior rotation credit. The task's
Fandom URL was inaccessible. Rechecked the independent oracle against
[SRS](https://tetris.wiki/Super_Rotation_System) and
[scoring](https://tetris.wiki/Scoring); no new interpretation changes an
earlier entry. No extra palette, preview-count, optional touch, high-level
gravity-cap or floating-point frame-sampling deduction is introduced.

## Own-test rationale

**Low: 8.0, all 18 cases pass, 222 delivered test lines.** Meaningful
coverage includes 20 whole helper bags and peek order, all types' CW/CCW
four-turn returns plus exact vertical I cells, four explicit T/I kick
lists and an actual T wall kick, wall limits, nonadjacent-row compaction,
exact hard/soft points, B2B continuity through no-clear and ordinary-clear
break/combo arithmetic, ten-line progression/gravity helpers, an integrated
900-point single PC, a real-rotation 1200-point T-spin double and its
no-rotation control, grounded boundary/reset, bounded resets, restricted
hold/retrieval, pause, real game-over/restart and inert live restart.
The movement-reset case manually marks the piece landed; the cap case
explicitly expects the early fifteenth lock. No additional credit for that
incorrect cap expectation. There is no independent obstructed ghost oracle,
complete canonical/kick oracle, minis/fifth-kick/HD-SPIN-1, full scoring
table/PC tiers, level-crossing arithmetic, retained/ledge/contact clock,
hidden lock-out, input or browser suite.

**Medium: 8.0, all 21 cases pass, 233 delivered test lines.** Covers 20
whole helper bags, preview order/count, sampled centered/visible spawns,
both wall limits, every type's real CW/CCW four-turn return, kick inversion
and actual I wall kick, exact 999/1000 ms gravity, exact soft points and
bounded entry, ghost-relative hard points/floor placement, 499/500 ms lock,
bounded resets, restricted hold/retrieval, row compaction, integrated
1200-point T-spin double/no-rotation control, helper B2B/combo/PC/pre-clear
level arithmetic, stack-to-top-out/inert terminal actions, wholly hidden
lock-out and random-play shape/collision invariants. The cap test encodes
the early lock. Random spawn sampling does not guarantee every type, and
random play is unseeded. Ghost comparison uses the engine's own ghost;
it is not an independent landing oracle. No integrated PC/chain, mini,
complete kick/scoring oracle, retained/ledge clock, restart, pause, input
or browser assertion is supplied.

Both suites improve on the narrower 7.5-tier Opus 5.5 medium/Sonnet 5.6
medium/high suites through complementary meaningful checks, but fall short
of Sonnet 5.6 xhigh's 8.5 breadth. Raw test count, added audit probes and
generation effort do not determine the category. Their different coverage
tradeoffs justify the same 8.0 score.

## Code, simplicity and browser UX

**Code 9.0, simplicity 8.5, both.** Low has **741** source TypeScript lines,
medium **804**. Each uses eight focused strict modules for pieces, board,
queue, scoring, rules, input, renderer and bootstrap, no runtime dependency,
injectable RNG and direct clock-driven rules. Methods and kick data are
readable. Low uses a revision counter to avoid unnecessary drawing; medium
compares DOM strings and keeps a straightforward continuous canvas renderer.
Low restarts its engine; medium replaces the game in the controller. Mutable
state/private emitted fields require fixture discipline. Small allowlisted
static servers are proportionate, although their port is hard-coded. There
is no framework or unnecessary abstraction; neither is code golf. This
matches the readable Opus/Sonnet 9.0 / 8.5 structural calibration.

**Browser UX 8.5, both.** Distinct conventional colors, clear beveled tiles,
subtle grid, visible ghost, dimmed unavailable hold, six/five next previews,
readable stats, pause/game-over overlays, keyboard help, DAS/ARR,
latest-direction fallback and blur release/pause. Low labels its board and
uses a live region for scoring messages; medium has no canvas label. Both
use device-density canvas backing and preserve aspect ratios. No touch
controls are supplied. Desktop fields are **336×672 / 300×600**. At
**390×844**, fields are **187.19×374.39 / 191.09×382.19**; supporting state
and controls fit in the viewport, with document width 390. Phone cells and
low's scaled support text are small, but recognizable and reachable. All
16 final screenshots were inspected, including natural play, controls,
game-over and restart. No required asset or application error occurred.

## Coverage, reproducibility and limits

Read every source/test, page, stylesheet, server, README, ignore,
package/lockfile and TypeScript config. Replay:

```sh
python3 .audit/run-opus56-low-medium-audit.py --offline
```

The [runner](run-opus56-low-medium-audit.py) creates fresh random temporary
copies, locked installs, explicit builds and unchanged own tests. The
[engine probe](opus56-low-medium-audit.mjs) adapts the earlier Sonnet
workflow and independent canonical DeepSeek oracle. Per run:

- All **28 states / 48 ordered non-O kick lists / 672 actual rotations**
  against independent first-fitting outcomes; all five kick indices selected.
- All seven centered/visible spawn types, **100 live bags**, hold
  restriction/retrieval/orientation/queue and fresh gravity phase, seven
  obstructed ghosts, exact hard points and welded cells, soft entry/rate.
- Lock 499/500 ms, successful/failed resets, cap, contact at 1/10/100 ms
  and 60/144 Hz partitions, ordinary/exhausted ledges, upward-kick retained
  clocks/recontact, same-height actions and genuinely lower kick renewal.
- Normal **100/300/500/800**, additive PCs **900/1500/2300/2800**, full/mini
  hard/timed controls, all four T facings, full double/triple, fifth-kick
  promotion, HD-SPIN-1/manual-soft/failed-action controls, B2B/combo/break,
  B2B PC **5200**, higher-level combo and pre-clear level crossings.
- All **20 gravity levels**, nonadjacent compaction, legal whole-hidden and
  partial-visible locks, blocked hold/spawn and inert terminal actions.
  Medium's headless reset comparison constructs a fresh game; real R in
  the controller is independently exercised in both browser sizes.

The [browser probe](opus56-low-medium-browser.cjs) repeats every engine
outcome against the served modules at **1280×800 / 390×844**. It first
observes natural RAF board movement before instrumentation. Observation
handles appended to main's response and captured RAF scheduling then permit
exact timestamps with unchanged frame/input/render bodies. Actual keys
cover all required controls, DAS, release/fallback, pause/blur, spin controls,
the cap, lower kicks, hidden lock-out and R. Unchanged 60/144 Hz callbacks
also pass levels **1/2/10/15**, rather than assuming headless gravity proves
the browser loop. A temporary incognito T3 preview was inspected and closed.

Installed **Node 26.0.0, TypeScript 7.1.2, Playwright 1.64.0 /
Chromium 156.0.8078.4**; nothing downloaded. Each intended `npm start`
server uses a free **41000–49999** port by changing only the fixed PORT
literal in the disposable server copy, restoring it before hash comparison.
No route, MIME, rule, source module or build output is repaired. Original
and restored copied delivery hashes match, **17 files per run**, excluding
STATISTICS.md, generated dist, dependencies and Git internals. Every owned
browser/server group, temporary copy, log and PNG is closed/deleted, including
failed fixture runs. Optional `--review` pauses for screenshot inspection;
`--engine-only`, `--effort`, `--record` are supported.

Focused Chromium conformance audit, not an exhaustive state-space proof,
long-duration playtest, physical phone/touch/HiDPI certification or other
browser/OS coverage. Floating-point contact observation can be one frame
late; no premature contact lock is reproduced. Automatic-gravity spin
policy remains outside the hard-drop amendment. Local sandbox denial of
port binding was resolved by authorized escalation; it is not a game defect.
The optional T3 metadata read rejection does not affect native verification.

`benchmark.py render`, `benchmark.py verify` (including ranking verification)
and `git diff --check` pass. The evidence records the checked artifacts and
preservation. Registry, pricing, statistics, implementations and previous
quality entries are unchanged. No commit, push, PR or project archive.
