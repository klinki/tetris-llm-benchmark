# Gemini 4 Neon high (Junie) independent quality audit

**2026-11-29, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `gemini-4-neon-high-junie`, Gemini 4 Neon at high effort via JetBrains
Junie CLI, headless. My own native Codex **`turn_context` verifies model
`gpt-6.1-sol`, effort `xhigh`**, native session
**`01a2293a-399f-7110-b5d2-024d1fc23b4c`**, turn
`01a2293a-3c92-7eb3-84d8-82442469fd7d`. The exact rollout path is recorded
in [evidence](gemini-4-neon-high-evidence.json). The
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A23c2ac01-e227-4c21-a9d2-a300c9b210bf%3Adelegate-task%3A47535ab6-c1c0-4ada-85cf-11d6ded3059b)
listing independently identifies Codex / gpt-6.1-sol and its subagent
relationship. I performed this audit myself, without delegation. Only my own
native session metadata and thread-list metadata were read; no Junie session,
T3 transcript, other native session or `~/.t3` file was read. Generation
effort, duration, tokens, cost, credits and quota have no quality-score effect.
Parent reviewer-gate recording, accounting and project archival are separate.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2293a-399f-7110-b5d2-024d1fc23b4c`). Codex quota used by this review (plus plan): 5-hour 26→39% (13 points), Weekly 50→52% (2 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 9.5 | 8.0 | 8.5 | 9.0 | 8.5 | **8.85** | 1 minor |

Correctness `10−1×0.5=9.5`. Weighted
`9.5×.40 + 8×.20 + 8.5×.20 + 9×.10 + 8.5×.10 = 8.85`.
Fresh locked installation, explicit build and **16/16 unchanged delivered
tests** pass. Both Chromium sizes start and play. No critical or major
finding. Passing audit assertions reproduce the documented presentation
defect as well as conformance; they do not certify every game state.

## Confirmed finding

1. **Minor — Supporting panels remain clipped on phones.**
   Open the unchanged served game at **390×844**. The board canvas is
   **300×660 at (45,112)**: two skyline rows plus the normal 300×600 visible
   matrix, whose top is y172. Its frame is **314×674 at (38,105)** and fits.
   The left/right 156px panels start **x−138 / x372**. The hold canvas spans
   **x−116..−4** and the next canvas **x394..506**, both entirely outside
   the viewport. Score/level/lines and most of the controls are also clipped.
   Expected: the supporting state and controls remain visible through a
   narrow layout or accessible scrolling. Actual: fixed three-column flex
   layout and `html,body { overflow:hidden }` prevent access in the initial
   phone view. Document `scrollWidth` stays **390**, so a scroll-width-only
   audit would miss this clipping. Initial uninstrumented and controlled
   held-O/active-T screenshots agree. Desktop1280×800 fits correctly.
   Charge one responsive-layout minor, only to correctness.

## Calibration and comparison with low and medium

[Neon low](gemini-4-neon-low-review.md) has five minors and scores7.75;
[Neon medium](gemini-4-neon-medium-review.md) has three and scores8.25.
High retains only the same phone-support finding. Equivalent clipping is
also a minor in [Argon high](gemini-high-review.md), which scores8.45 with
an additional missing-PC finding. No historical run is rescored.

High passes each earlier rule/timing reproduction:

- **Minis:** actual successful CW T3(3,17)→T0 with corners
  (5,17),(3,19),(5,19), zero-distance hard drop gives **100**; the row18
  complement gives **200**. Full controls give400/800. Timed500ms locks,
  all four facings and actual fourth/fifth kick mini/promotion agree.
- **Perfect clears:** actual empty-board PC1/2/3/4 clears give
  **900/1500/2300/2800**; Tetris/no-clear/Tetris-PC totals **5200**. At nine
  lines, PC single scores900 at the pre-clear level and advances to level2.
- **Ordinary Down entry:** after800ms normal time, actual Down moves one
  row/one point immediately; the next1ms leaves **y1/score1**. No burst.
- **Pause-to-Down entry:** after the same800ms, P, Down held during pause,
  Esc and1ms leaves **y0/score0**, rather than medium's y16/score16.
  `InputController` ignores Down while paused. P/Esc freeze actions and
  elapsed rule time; normal resume preserves the200ms gravity remainder.
- **Lower descent:** after the low run's exhausted-allowance ledge sequence,
  the O lands at6000ms with **reset count0**. Wait400ms, move and wait100ms:
  only the two support cells are stored; the O remains active. Both served
  Chromium controllers agree. Ordinary and exhausted-budget ledge locks
  occur at6500ms, a full500ms after landing.

The raw engine `setSoftDrop(true)` flag alone can still reinterpret accumulated
normal time:800ms followed by a1ms soft tick moves16 rows. This is explicitly
marked **diagnostic only** in evidence. The delivered controller makes an
immediate `softDropStep()` that clears the timer after a successful entry,
grounded ticks clear gravity time, and paused input is ignored. Neither the
ordinary nor the pause controller reproduction reaches that diagnostic
burst, so it earns no deduction, following medium's controller-reachability
policy. A failed grounded entry followed by leaving a ledge also passes.

The sixteenth grounded manipulation locks immediately after all fifteen
resets; all fifteen themselves remain available. This accepted cap-trigger
policy matches [Opus low calibration](opus55-efforts-review.md), rather than
the prematurely locking fifteenth-reset defect. A historical-clock fixture
also retains490ms and an exhausted15-reset budget when descending back to an
already reached row, then locks after the remaining10ms. Level-two1592ms
partitions at60/144Hz both descend two rows with the correct remainder.
No deduction for optional touch/sound, ordinary frame rounding, spawn height,
the delivered100ms tab-switch delta cap, or unresolved automatic-gravity spin
history. No finding is deducted again in another category.

## Category rationale

**Own tests8.0:**315 JavaScript lines /16 seeded Node test cases check seven
distinct colors, ten complete helper bags and non-consuming preview/deal
correspondence, both movement boundaries, unobstructed ghost/drop-distance
agreement and exact soft/hard points, restricted/post-lock hold retrieval
with orientation reset, concrete I kicks against both walls, a T right-wall
kick, and invariant O CW/CCW cells. Timing checks exercise999/1000ms gravity,
490ms grounded delay, a movement reset, subsequent locking and all fifteen
resets followed by a sixteenth-move lock. Integrated scoring checks exact
Tetris/B2B/combo totals, a double reaching ten lines/level2 and breaking B2B,
a valid final-rotation full T-spin double for1200, and a correct single PC
for900. Separate legal poses check blocked spawn, inert game-over movement,
basic reset and fully hidden lock-out.

This is broader than medium7.0 and comparable to the8.0 Argon high / Opus
xhigh tier: PC, full spin, cap, gravity and hidden-lock integration improve
useful coverage. It remains below [Astra max8.5](gpt6-astra-max-review.md)'s
obstructed ghost/weld, full/mini rejection controls, normal1–4 scoring,
B2B no-clear continuity, update partitioning, hold-blocked spawn and server
assertions. No delivered canonical28-state/ordered-kick oracle, non-O CCW
kick, occupied-ghost/weld-coordinate assertion, mini, spin-history,
PC2–4/B2B-PC, higher-level combo/pre-clear-level score, precise499/500
boundary, retained/lower-row clocks, contact/ledge/soft-entry transition,
partial-lock continuation, restart bag, pause or browser test exists. Audit
probes add no own-test credit. The scoring group's title mentions Single,
but its first integration asserts Tetrises and a Double; the separate PC case
does provide a genuine single-clear score assertion.

**Code8.5 / simplicity9.0:**1401 readable source TypeScript lines across
types, tetrominoes, randomizer, rules, game, input, renderer and main. Strict
TypeScript with checked indexing, injected randomness, bounded40-row board,
shared geometry, explicit constants, focused methods and chronological
gravity/contact splitting make the implementation straightforward. Scoring
is separated as a small pure function. Input owns detachable listeners,
160ms DAS /40ms ARR and blur-held-state reset; rendering owns HUD/overlay
state and density setup. TypeScript7.0.2 is the sole locked development
package; there are no runtime dependencies, external assets/fonts or
framework. The extra mini/PC/pause/skyline/density code remains proportionate
relative to medium1228 source lines and Argon1892/simplicity7.0. Engine
board, active pose and game flags are all publicly mutable; renderer and
input depend on the mutable engine object rather than a small view API.
The minimal static server exposes readable in-root files rather than an
asset allowlist. These maintenance/API choices distinguish the9.0 code
tier; they are not extra gameplay findings or a security certification.

**Browser UX8.5:**seven distinct beveled colors, clear grid/skyline,
recognizable landing ghost, dimmed spent hold, five centered square previews,
legible DOM score/level/lines, score/combo callouts, complete keyboard legend
and understandable pause/end overlays. Canvas elements have accessible names
and initial high-DPI backing setup. All required actual Playwright host keys
and real R work; Resume click hides pause and blurs its button. Desktop fits
vertically and horizontally. This remains the calibrated polished keyboard
tier of Argon/Opus/Neon: it lacks visible pointer gameplay controls, a
focusable playfield and the broader focus/announcement/reduced-motion
support of the9.0 Astra UX tier. Optional features are not required findings.
Phone clipping is charged once to correctness, without another UX penalty.

## Coverage, preservation and reproduction

Read the task, instructions/reviewer brief, ranking rubric, HD-SPIN-1,
calibration reviews and all16 delivered files excluding statistics. SHA-256
covers those16 files, excluding dependencies, emitted output, Git and
**STATISTICS.md**. Both delivered and copied source hashes are unchanged.
The runner uses random disposable copies for cached `npm ci --ignore-scripts
--offline`, explicit build and unchanged `npm test`; the delivered directory
is never built. The supplied server accepts `PORT`, so **no source or server
port patch is needed**. Only the HTTP-served temporary entry response gains
RNG/RAF scheduling and state/reset/render accessors, inside its existing
bootstrap scope; original rule bodies remain intact.

```sh
python3 .audit/run-gemini-4-neon-high-audit.py --offline
```

The [runner](run-gemini-4-neon-high-audit.py),
[engine probes](gemini-4-neon-high-audit.mjs) and
[browser probes](gemini-4-neon-high-browser.cjs) pin the recorded outcomes.
Omit `--offline` if the lockfile package is not cached; `--engine-only`
omits browsers, `--record` deliberately replaces numeric evidence, and
`--review` pauses on a terminal for screenshot inspection before deletion.
Final recording used `--offline --record --review`.

Engine coverage includes28 canonical states,48 ordered candidate-sequence
recordings using rejection-only validity instrumentation, and576 real
first-fitting board rotations using unchanged collision logic;100 live
bags; hold/retrieval/queue/clocks; seven obstructed ghosts and exact drop
points;500ms locking, successful/failed resets, cap/contact/ledge/lower-row
and retained clocks;20 gravity levels and60/144Hz remainder checks; normal
and PC1–4, combo/B2B continuity/break/B2B-PC/pre-clear-level scoring;
full/mini zero/single hard and timed locks, four facings, actual fourth/fifth
kicks, full double and spin-B2B/combo; failed-action/no-rotation/two-corner
controls and hard/manual-soft history; nonadjacent compaction; blocked
spawn/terminal freeze; hidden/partial locks; actual reset and restart bags.
No successful rotation or spin eligibility is assigned by a fixture.

Each served Chromium engine result exactly matches Node. Controller checks
add real DOM aliases, held-Down entry/pause paths, cap/lower descent,
unchanged60/144Hz app callbacks and public-action hidden lock-out: T starts
at its actual spawn pose(3,−1), one second gravity reaches y0, blockers
(0,0),(8,0),(0,1),(2,2),(7,2), Left twice/CW four times gives T0(0,−2),
fully hidden; the next I spawn is independently open, and Space ends play.
Actual Playwright Left/Right/Up/X/Z/LeftCtrl/Down/Space/C states match the
DOM sequence exactly. Actual R resets after natural top-out. Eight final
screenshots were visually inspected: unmodified baseline, held-O/active-T,
pause and game-over, at1280×800 and390×844. Screenshot hashes are preserved
in evidence; the images themselves are discarded after review.

Installed Playwright / **Chromium156.0.8078.4**, Node26.0.0,
npm11.17.0 and Python3.14.5 were used; no browser download or user profile.
No application page/console errors or failed required assets. Shared-preview
status was unavailable; the explicitly requested installed-Playwright path
was used. A sandbox-denied localhost bind succeeded after authorized
escalation. Initial audit-only adjustments fixed Node's test-output format,
the independent B2B-break expected total1850, and the inherited phone
scroll-width assumption; none changed the implementation or became a bug.
Final free port **47406**, browsers, server groups, screenshots, logs, builds,
dependencies and every random temporary copy were closed/deleted.

All109 previous ranking entries are preserved. Existing orchestrator README
and registry edits remain intact; render updates only the generated README
and ranking tables. No model generation, commit, push, PR, archive,
statistics/pricing/registry/script write occurred in this review. Final
render, verify, ranking-link checks and diff validation are recorded in
evidence. This is focused conformance and visual coverage, not exhaustive
state-space, a long playtest, native OS repeat cadence, physical touch,
high-DPI hardware or cross-browser certification.
