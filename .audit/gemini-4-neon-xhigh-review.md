# Gemini 4 Neon xhigh (Junie) independent quality audit

**2026-11-29, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `gemini-4-neon-xhigh-junie`, Gemini 4 Neon at xhigh effort through
JetBrains Junie CLI, headless. My own native Codex **`turn_context` verifies
model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a22956-145a-7f71-820e-57b924092b98`**, turn
`01a22956-16f7-7cf3-9994-c5a49c308cf7`. The exact rollout path is in
[evidence](gemini-4-neon-xhigh-evidence.json).
[Sol xhigh audit: Gemini 4 Neon xhigh (Junie)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A23c2ac01-e227-4c21-a9d2-a300c9b210bf%3Adelegate-task%3Ad6905e29-0df2-4bae-8282-cdc7e92d1196) independently identifies Codex / gpt-6.1-sol and the subagent
relationship through thread-list metadata. I did the audit myself and did
not delegate. No Junie session, T3 transcript or other native session was
read. Own native metadata and thread-list metadata were the only session
sources. Generation effort, elapsed time, tokens, costs, credits and quota
have no quality-score effect. Parent reviewer-gate recording, accounting,
committing and archival are separate tasks.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a22956-145a-7f71-820e-57b924092b98`). Codex quota used by this review (plus plan): 5-hour 39→56% (17 points), Weekly 52→55% (3 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 9.0 | 8.0 | 8.5 | 9.0 | 8.5 | **8.65** | 2 minor |

Correctness `10−2×0.5=9.0`. Weighted
`9×.40 + 8×.20 + 8.5×.20 + 9×.10 + 8.5×.10 = 8.65`.
Fresh locked installation, explicit build and **13/13 unchanged delivered
tests** pass. Both Chromium sizes start and play. No critical or major
finding. Passing assertions intentionally reproduce the defects as well as
conforming cases; they are not a claim of exhaustive conformance.

## Confirmed findings

Coordinates below use canonical SRS origins, x=0..9 and visible y=0..19.
The native 40-row board adds20 to y. Board/pose and initial clocks are
fixtures; movements, rotations, drops, elapsed time, scoring and locks use
delivered methods. No successful kick or spin eligibility is injected.

1. **Minor — Perfect clears receive no bonus.**
   Clear the board, fill row19 except columns3..6 and put horizontal I r0 at
   **(3,18)**. Its hard-drop distance is0. The row clears and the board is
   empty, but the score is **100**, expected **900** (100 normal single plus
   800 PC bonus). Equivalent actual empty-board1/2/3/4-line clears award
   **100/300/500/800**, expected **900/1500/2300/2800**. A non-PC Tetris,
   no-clear placement, then Tetris-PC totals **2000**, expected **5200**.
   At nine prior lines, PC single gives100 and advances to level2; expected
   900 at the pre-clear level. `lockActivePiece()` calls ordinary placement
   scoring after compaction and never checks for an empty board;
   `calculatePlacementScore()` has no PC branch. Charge one narrow scoring
   omission, matching Neon low/medium and Argon high.

2. **Minor — Airborne ticks erase a spent lock clock without a new low.**
   On an otherwise empty board put supports/blockers at
   **(5,16),(6,17),(4,18)** and a grounded **L r1 at(2,15)**.
   Begin its grounded clock (the browser reproduction advances1ms), then
   perform **15 alternating Right/Left moves**, starting Right and ending
   atx3. All15 succeed and spend the reset allowance. Wait **490ms**.
   Rotate **CCW**. The actual fourth SRS test, offset **(0,−2)**, succeeds:
   L r0 reaches **(3,13)**, airborne, with **lock490 / resets15**.
   Advance **1000ms** at level1. It falls one row to **(3,14)** and lands
   above the previous lowest origin row15, so no renewed allowance is due.
   Actual landing state is **lock0 / resets15**, rather than retaining490.
   After10ms only the three support cells remain; after500ms all seven
   cells are stored. Expected: suspend the490ms while airborne and lock
   **10ms after landing**, not500ms. This exact sequence reproduces with
   actual Z and arrow listeners and the unchanged application frame callback
   in both Chromium viewports, and with delivered engine actions in Node.
   The airborne branch of `tick()` unconditionally sets `lockTimerMs=0`;
   it bypasses the exhausted reset limit. The separate historical-clock
   O fixture corroborates490→0 on descent to an already reached row.
   Charge one lock-policy minor. This is distinct from low's missing reset
   renewal on genuinely lower descent, which passes here. No airborne lock
   or premature fifteenth-reset lock is claimed.

## Calibration against low, medium, high and Argon

[Neon low](gemini-4-neon-low-review.md) scores7.75 with five minors;
[medium](gemini-4-neon-medium-review.md)8.25 with three;
[high](gemini-4-neon-high-review.md)8.85 with one. Xhigh8.65 retains low and
medium's PC omission, fixes their clipping and earlier timing/spin issues,
and has the different exhausted-clock erasure finding above. High passes
PC and the historical490ms retained-clock fixture; its only finding is
phone clipping. Effort does not guarantee an ordering and earns no credit.

Equivalent missing PC bonuses are a minor in
[Argon high](gemini-high-review.md), whose two minors yield8.45. Its longer
source earns simplicity7 rather than this run's9. Existing audits treat
spent-clock/reset violations as one minor, including
[Astra max](gpt6-astra-max-review.md); this audit applies the same severity
although the clock is erased here rather than retained after a new low.
Earlier entries are not rescored; only their displayed ranks change.

The required earlier reproductions give these results:

- **Minis pass:** actual CW T3(3,17)→T0, corners(5,17),(3,19),(5,19),
  distance0 hard drop gives100; completing row18 gives200. Full controls
  give400/800. Timed500ms locks, all four facings, actual fourth-kick mini
  and fifth-kick promotion, two-corner/no-rotation/failed-action controls,
  a full double1200 and spin B2B/combo800 then1250 agree.
- **Soft entry passes:**800ms normal gravity, Down, then1ms gives exactly
  **y1 / score1**, both in the engine API and browser controller. Unlike
  high's diagnostic raw flag, `setSoftDrop(true)` itself performs the entry
  step and resets the gravity phase here. A blocked grounded entry followed
  by leaving a ledge adds no unintended rows/points.
- **Paused Down entry passes:**800ms, P, Down while paused, Esc,1ms leaves
  **y0 / score0**, fixing medium's16-row burst. Movement, rotation, hold,
  drop and tick freeze while paused. Resume retains the200ms normal-gravity
  remainder. Resume button and actual R after game over work.
- **Lower descent passes:** O(−1,12) over(0,14),(1,14), exhausted allowance,
  then off the ledge lands6000ms and locks6500ms. At the new floor the
  allowance is0. Wait400ms, move, wait100ms: only the two supports remain,
  with the O active. Both Chromium controllers agree.
- **Phone access passes:**390×844 reflows the columns into a vertical stack.
  Board300×660 at(45,650), hold120×80 at(135,58.5) and next120×360 at
  (135,1372.5) all fit the width. Document390×1845 scrolls normally.
  Scrolling584px exposes the whole board at y66..726; scrolling to the
  next panel exposes all five previews. The initial viewport contains the
  hold/stats/controls and top of the board, rather than showing every panel
  simultaneously. Accessible scrolling meets the earlier audit's expected
  alternative to clipping. Desktop1280×800 has board(490,64), side panels
  x292/x812, and no overflow.

The sixteenth grounded manipulation locks after all fifteen resets are
available, matching the accepted cap-trigger policy in prior Neon/Opus
reviews. Ordinary499/500ms delay, successful resets, failed-wall nonreset,
contact timing, full lower-landing delay and60/144Hz gravity remainders pass.
No deduction for optional touch/audio, spawn height, ordinary frame rounding,
the100ms tab-switch delta cap, or automatic-gravity spin-history policy.
Each confirmed bug is deducted once, solely from correctness.

## Category rationale

**Own tests8.0:**412 JavaScript lines /13 seeded Node test groups cover ten
complete helper bags and peek/deal correspondence, distinct colors and four
unique cells in all orientations, both walls and an occupied movement block,
a real T CCW left-wall kick, I CW right-wall/floor kicks and invariant O CW
cells. Ghost cases assert empty-floor and obstructed landing rows; actual
soft/hard points and the four stored cells after hard drop are checked.
Hold tests cover the queue, once-per-turn restriction, post-lock reuse and
retrieved spawn orientation. Timing tests exercise499ms, a successful reset,
all15 resets and immediate sixteenth-move lock, a separate500ms lock, and
renewal after leaving a ledge and descending. Integrated scoring asserts
exact Tetris/B2B/combo totals, B2B break, level crossing, a real CCW full
T-spin double1200, and an actual fifth-kick T-spin triple1600. A direct
mini-single helper check asserts400 at level2. Gravity tests exercise the
curve,999/1000ms cadence and level20 grounding within16ms. Blocked spawn,
terminal controls, restart, fully hidden lock-out, natural top-out and engine
pause freeze are covered.

This is the same8.0 tier as high and Argon: broader actual kick/ghost/TST
coverage compensates for high's delivered PC test, which is absent here.
It exceeds medium7.0. It remains below the8.5 tier: no independent28-state
oracle or all ordered kicks, I CCW kick, occupied ghost/weld coordinate
comparison, mini classification/rejection integration, spin-history tests,
normal1–3 standalone scoring, B2B no-clear continuity, PC variants,
higher-level combo/pre-clear-level crossing score, retained-clock/contact
partitions, soft-entry transitions, hold-blocked spawn, restart bag,
partial-lock continuation or browser/input/phone tests. The ordinary scoring group empties the board but asserts normal-only
totals, so it also codifies the PC omission rather than isolating non-PC
scoring with a surviving marker cell. Pose fixtures do
not consistently initialize the private clocks. Audit probes earn no
own-test credit. The13 count is descriptive, not the scoring basis.

**Code8.5 / simplicity9.0:**1553 readable source TypeScript lines across eight
focused modules for types, geometry, bag, scoring, engine, input, renderer
and bootstrap. Strict TypeScript, seeded/injected randomness, shared SRS
geometry, chronological tick accounting and bounded40-row storage keep the
rules understandable. Browser runtime has no dependencies. DOM binding,
DAS/ARR, DPR-aware canvases, scoring tables and render helpers are separated
cleanly. The board and state are mutable public properties; the engine's
536 lines and renderer's328 remain straightforward. This warrants the same
code/simplicity scores as the other Neon efforts. Neither bug is charged
again to code quality or simplicity.

**Browser UX8.5:** sharp square cells, seven distinct colors, visible ghost,
five correctly proportioned previews, dim used hold, score/best/level/lines,
complete keyboard legend, DAS/ARR and labeled Pause/Restart buttons support
play. Active play is unobstructed; paused/end overlays settle correctly,
with visible restart/resume instructions. Header clicks blur focus; actual
keyboard aliases and R work. Phone scrolling gives access to every panel
and a complete board, although the long order puts controls ahead of the
board and separates hold/stats/next from play. The desktop is clear and the
responsive layout is functional. No optional touch controls or audio are
required. Rendering polish is credited only for readability and play.

## Evidence, reproduction and limits

```sh
python3 .audit/run-gemini-4-neon-xhigh-audit.py --offline
```

[Runner](run-gemini-4-neon-xhigh-audit.py),
[engine probes](gemini-4-neon-xhigh-audit.mjs),
[browser probes](gemini-4-neon-xhigh-browser.cjs),
[evidence](gemini-4-neon-xhigh-evidence.json). Omit `--offline` if the locked
package is not cached. `--engine-only` skips browsers; `--record` refreshes
evidence; `--review` pauses for screenshot inspection before cleanup.
`--preview` supports shared-preview checking with temporary emitted accessors.

The final random copy used `npm ci --ignore-scripts --offline`, explicit
build and the unchanged test script. Node and both Chromium engines agree:
28 canonical states,48 ordered non-O kick sequences,576 actual stack/wall/
floor rotations,100 live bags, hold/replacement clocks, seven obstructed
ghosts/drops,500ms/cap/contact/ledge/lower/retained clocks,20 gravity levels,
60/144Hz remainders, normal/mini/full/B2B/combo/PC scoring, HD-SPIN-1,
compaction, hidden/partial/blocked top-out, restart/bag and pause.
Actual host keypresses separately agree with DOM events for all required
aliases, and host R restarts. Button Resume works at both sizes. Zero page
errors, relevant console errors or failed application assets were recorded.

Shared-preview engine/controller checks ran first. After two snapshot
failures saying **“The browser is not producing screenshot frames”**, that
tab was closed and the requested installed Playwright fallback was used.
Chromium **156.0.8078.4** ran at1280×800 and390×844; no browser was downloaded.
Ten final screenshots were inspected after allowing250ms for CSS overlay
transitions, and their hashes are recorded. The live server used free port
**46738**. No source or server patch was necessary. Only the served entry
response gained RNG/RAF scheduling and accessors; rule bodies were untouched.
The temporary emitted entry used during shared preview was rebuilt before
the independent Playwright response instrumentation. All17 delivered-file
hashes and copied-source hashes are unchanged; `STATISTICS.md` is excluded.
Temporary copies, logs, screenshots, owned server groups and browsers were
removed. No model generation was rerun.

Coverage is finite: one installed Chromium engine, two CSS viewport sizes,
seeded stacks and bag samples. Physical touch hardware, additional browsers,
high-DPI changes during a session, OS key-repeat behavior, all possible
spin/stack histories and all guideline variants were not certified.
