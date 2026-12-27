# GLM-5.4 max independent quality audit

**2026-12-27, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `glm-5.4-max`, GLM-5.4 max through T3 Code / OpenCode (OpenCode Go).
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a2b94d-344f-7543-b53d-0954f278049e**, turn
`01a2b94d-3608-77c2-bf74-da945aa7bb95`. The exact rollout path is recorded in
[evidence](glm54-max-evidence.json).
[Audit GLM-5.4 max](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aa32a9745-50b4-46e1-8d8e-5744a7f6d871%3Adelegate-task%3A3b0d78fd-a609-459a-8ddd-4be052b9fa77)
metadata confirms Codex, the model and the independent subagent relationship.
That metadata read returned one character of my own commentary. I audited
this run myself, without delegation. No tested-model transcript, other run's
native transcript or `~/.t3` file was read. The user's imported cutoff state
is judged exactly as delivered, with no adjustment for generation completion,
effort, time, tokens, cost or quota. No additional half-finished edit defect
was established. Generation accounting, reviewer quota recording and isolated
run-project archival remain parent work.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b94d-344f-7543-b53d-0954f278049e`). Codex quota used by this review (prolite plan): Weekly 76→78% (2 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 6.5 | 7.5 | 9.0 | 8.5 | 8.5 | **7.60** | 7 minor |

Correctness `10−7×0.5=6.5`; weighted
`2.60+1.50+1.80+0.85+0.85=7.60`. No major or critical finding.
Fresh offline locked install, explicit build, **all five unchanged own
smoke suites / 252 assertions**, and Chromium startup/play pass. Successful
probe replay means recorded outcomes match, including known defects; it
does not mean all tested rules conform.

## Reproduction and method

```sh
python3 .audit/run-glm54-max-audit.py --offline
```

The [runner](run-glm54-max-audit.py), [engine probes](glm54-max-audit.mjs)
and [browser probes](glm54-max-browser.cjs) adapt the GLM-5.4 high probes and
reuse the independent DeepSeek December SRS oracle. `--engine-only`,
`--record` and interactive `--review` are supported. Screenshot inspection
needs an interactive terminal. Nothing new is downloaded.

Coordinates below use **stored, downward-positive x=0..9, y=0..39**;
visible y is stored y minus 20. The probes express O at the canonical
3-column origin, occupying local x=1/2. Delivery uses a 2×2 O box, so the
adapter translates only O's origin by one column. Other origins are native.
Expected geometry, collisions, destinations, kick order, score tables and
timing values are independent of delivered helpers. Delivered geometry and
kick helpers are compared separately against that oracle. Legal board, pose
and clock fixtures are allowed; no rotation/spin success or replacement rule
body is injected. For chained fixtures, the adapter advances the delivered
300 ms clear animation with a real update after each hard drop.

Each replay creates a fresh random copy and runs `npm ci --ignore-scripts
--offline`, `npm run build`, unchanged `npm test` and Node probes. The own
suite and Node probes run concurrently after build; timing-sensitive browser
work runs serially. The delivered server serves the project root and fixes
port 8321. Only that literal changes in disposable copies, to a free port in
**41000–49999**, and is restored before copied-source hash comparison. Final
recording used **44835**. The first sandboxed binding was denied; the authorized
local audit succeeded outside that sandbox. An initial non-interactive image
inspection ended at EOF and cleaned up; the final interactive recording
completed, inspected all six PNGs and cleaned up normally.

## Findings

1. **Minor — Perfect-clear bonuses are absent.**
   [rules.ts](../glm-5.4-max/src/game/rules.ts), `scoreLock`, and
   [game.ts](../glm-5.4-max/src/game/game.ts), `lockPiece`/`finishClear`.
   Fill row **39 except x=3..6**, place horizontal I r0 **(3,38)** and
   zero-travel hard-drop. After the real clear animation the board is empty;
   actual **100**, expected **900**. Independently constructed fresh
   double/triple/Tetris PCs give **300/500/800**, expected
   **1500/2300/2800**. Tetris/no-clear/Tetris-PC totals **2000**, expected
   **5200**; consecutive Tetrises ending in a PC total **2050**, expected
   **5250**. B2B continuity and combos themselves work. No PC detection or
   bonus path exists. Actual Space/clear playback confirms the single in
   desktop, phone and DPR 2 Chromium. One scoring minor for all PC tiers,
   calibrated to GLM-5.3 max and GLM-5.4 low.

2. **Minor — Soft-drop entry spends preceding normal-gravity time.**
   Same game file, `setSoftDropping` and `applyGravity`.
   Empty board, O r0 canonical **(3,20)**, zero clocks. Wait **800 ms** in
   10 ms parts: no movement. Actual Down followed by a **1 ms** frame moves
   **16 rows** and gives **16 points**, expected **0 rows/0 points** until
   the newly selected 50 ms interval elapses. With no preceding wait the
   same input/frame correctly gives zero. Entry changes the interval while
   retaining the old 800 ms accumulator. Held soft drop and blocked-soft
   locking work. Native keys reproduce this in all three browser views.
   One transition minor, following GLM-5.3/5.4 and recent Muse/Kimi audits;
   this implementation has no intentional immediate tap row.

3. **Minor — Landing frames charge pre-contact time to lock delay.**
   Same game file, `update` after `applyGravity`.
   O r0 **(3,37)**, one row above the floor, no stack or initial clocks.
   Advance **990 ms** in 10 ms parts, then **16 ms**: it lands at y=38 and
   already has lock time **16 ms**. Another **483 ms** leaves it active at
   absolute **1489 ms**, timer 499; one more millisecond welds four cells at
   **1490 ms**, expected no weld until **1500 ms**. Whole-frame `dt` was
   charged although contact occurred only 10 ms into the 16 ms update.
   Engine and unchanged Chromium RAF reproduce the exact witness in every
   view. Existing-ground 499/500 ms, successful/failed resets and the full
   fifteenth reset window pass. This matches the established Terra/Luna/
   GLM-5.4 low contact minor, with no additional deduction for ordinary
   floating-point/frame-boundary observation.

4. **Minor — Airborne updates erase exhausted retained lock time.**
   Same game file, `update` airborne branch.
   O r0 canonical **(−1,32)**, supports **(0,34),(1,34)**. Make 15
   alternating Right/Left moves starting Right; it finishes at x=0 with
   15 resets. Wait **400 ms**, Right to x=1 leaves support without descending,
   wait **50 ms**, then Left returns at the same height. Actual remaining
   delay **500 ms**, expected **100 ms**. The airborne update sets
   `lockTimer=0`. Real keyboard/RAF Chromium confirms this in all views.
   An additional L r1 **(2,33)**, blockers **(5,34),(6,35),(4,36)**,
   15 moves and **490 ms**, then real CCW to L r0 **(3,31)** also loses
   its retained timer on the next airborne update. At recontact y=32,
   still above the previous lowest y=33, actual remaining **499 ms**,
   expected **10 ms**. Its exhausted reset count correctly remains 15.
   One retained-clock finding, matching GLM-5.4 high; no separate cap-loss
   allegation or automatic-gravity spin-history deduction is attached.

5. **Minor — A downward kick immediately spends one renewed reset.**
   Same game file, `afterMove` and `reachLower`.
   T r0 **(4,33)**; fill rows **35..37** except
   **(4,35),(4,36),(5,36),(4,37)**, plus markers **(4,33),(4,38)**.
   Twelve alternating Right/Left moves starting Right consume 12 resets.
   Real CW uses the fifth SRS test to new-lowest T r1 **(3,35)**.
   Actual count **1**, expected renewed **0**: `reachLower` zeros it, then
   `afterMove` increments it immediately. Alternate **CCW/CW 14 more times**,
   updating 1 ms after each, then wait **489 ms**. Count is already 15,
   timer 490. The fifteenth subsequent CCW succeeds but does not reset time;
   **20 ms** later actual **32 cells** and a new S are present, expected
   the original T active and only the **28 fixture cells** stored.
   Actual Up/Z input reproduces the full continuation in all views.
   Ordinary gravity to a new lower row correctly renews to zero and grants
   a fresh movement delay. This is the narrower lost-one-reset minor from
   [Opus 5.6 high](opus56-high-xhigh-review.md), rather than importing
   GLM-5.4 high's complete failure to renew after ordinary descent.

6. **Minor — Restart reuses the partially consumed old bag.**
   Same game file, `reset`, and
   [randomizer.ts](../glm-5.4-max/src/game/randomizer.ts), `SevenBag`.
   Use deterministic LCG seeds **1, 2, 42**, repeatedly hard-drop naturally
   until top-out, then reset and collect seven active pieces, clearing only
   the stack between zero-sideways hard drops. Opening restart sequences are
   **OJZLTJI**, **TZSOISJ**, **TJZZSOI**, each only **six distinct kinds**,
   expected all seven. Natural top-outs occurred after **12/12/11 drops**.
   Queue/state reset works, but the same source continues from inside its
   previous bag. All **100 uninterrupted live seven-bags** pass. Served
   Chromium modules repeat the complete seeded restart probes; actual R
   independently restores empty board/HUD/hold and the countdown. One
   restart-randomizer minor, matching GLM-5.4 low.

7. **Minor — The fixed phone cabinet clips hold, HUD and next.**
   [style.css](../glm-5.4-max/style.css), `.game`/`.panel`, and
   [renderer.ts](../glm-5.4-max/src/render/renderer.ts), fixed canvas sizing.
   At **390×844**, document width **523**. Board **300×608 at (45,76)**
   fits and preserves square minos. The left panel is **x=−133,width=158**;
   hold canvas **x=−120,width=108** lies wholly offscreen, alongside the
   score/level/line labels and most digits. Next canvas **x=378,width=108**
   extends to x=486, so only 12 CSS pixels of its backing is in the initial
   viewport; its centered blocks begin farther right. The right panel ends
   at x=523. Horizontal scrolling cannot recover the negative-position hold.
   Controls wrap and fit. Both final phone play/game-over full-page images
   were inspected: their 523 px width shows positive overflow beyond the
   actual 390 px viewport, not a responsive fit. Desktop/DPR 2 fit. One
   cabinet-layout minor, following GLM-5.3 max and supporting-panel clipping
   precedents. It is charged once in correctness; UX does not repeat it.

## Calibration and category rationale

Compared with [GLM-5.4 high](glm54-high-review.md), this run fixes travelling
hard-drop credit and B2B continuity, and ordinary lower descent renews resets.
The common retained-clock/soft-entry findings remain; contact, missing PCs,
restart bag and clipping use existing minors from
[GLM-5.4 low](glm54-low-review.md) and
[GLM-5.3 max](glm53-max-review.md). The down-kick allowance is the precise
Opus 5.6 high count-1 precedent. Each confirmed defect is charged once.
No critical/major failure or new severity rule is introduced.

**Own tests 7.5:** five deterministic smoke suites, **252 passing assertions
in 566 delivered TypeScript test lines** including assertion/harness support.
Meaningful exact geometry covers seven spawn states, T's other three states,
I r1/r2, O invariance and translated O/L cells; selected kick offsets are
checked. Bag tests cover two seeded permutations/replay plus an unseeded bag.
Board tests cover bounds, weld identity, collision, one-row compaction and
clear/reset. Live game tests establish centered spawns, countdown guards,
wall bounds, real T/I wall kicks and trapped CW/CCW rejection, level-one and
level-two gravity, multi-row level 15, held soft points/release, empty ghost,
exact hard points/weld, grounded delay, **15 original-piece 450 ms survival
windows and sixteenth refusal**, hold restrictions/retrieval, exact integrated
Tetris/B2B/combo/single/pre-clear-level totals, animation state, genuine
final-rotation full double and timed zero-line mini, blocked spawn, wholly
hidden lock-out and reset state. Helper scoring tests cover normal/full/mini/
B2B/combo/level arithmetic.

There is no full 28-state/48-list oracle, floor/CCW successful kick outcome,
independently obstructed ghost, exact existing-ground 499/500 boundary,
retained/contact/lower-reset fixture, mini single/double/four-facing/fifth-kick
integration, no-clear B2B continuity, PC bonus, soft-entry, restart opening bag,
partial-hidden lock or input/browser suite. Higher-level gravity assertions
are coarse or use the delivered helper. Breadth and genuine spin/B2B/cap
integration match the 7.5 GLM-5.3/5.4 high tier; independent probes earn no
own-test credit and implementation defects are not deducted again here.

**Code 9.0 / simplicity 8.5:** **1046 readable source TypeScript lines** in
eight focused modules: board, pieces, randomizer, rules, game, input,
renderer and entry. Strict unused/return/fallthrough compiler checks,
injected piece source, a DOM-free engine, consistent seconds, centralized
geometry and ordinary tsc/node workflows make behavior inspectable. No
runtime library or extra build layer. Multiple test files and animation
bookkeeping are proportionate. Mutable public state requires caller
discipline. Rule defects receive no second code penalty.

**Browser UX 8.5:** clear colored/beveled pieces, grid, outlined colored
ghost, dimmed used hold, six recognizable previews, legible separate DOM
stats, countdown, clear/spin/combo messages, complete keyboard legend and
visible game-over/R instructions. Required keys work. Timed DAS/ARR,
opposite-direction handover, repeat suppression and target-correct window
blur release pass. Desktop board **300×608 at (490,80)** fits 1280×800;
DPR 2 backing is **600×1216** with square geometry. Optional pause, touch
buttons, clickable restart, canvas names/fallback and live accessible game
state are absent. Those affordance limits inform UX; phone clipping is
already charged in correctness. No claim about physical OS focus transfer.

## Gravity, coverage and limits

Every requested level **1–20** is measured with independent formula
`1000×(0.8−(level−1)×0.007)^(level−1)` ms/row. The raw gravity helper agrees
at all 20 levels. Live line progression deliberately caps at **level 15**;
requested levels 16–20 remain at **7.058616 ms/row**, first movement at 8 ms
under 1 ms stepping, versus uncapped formula periods
**4.263557/2.520084/1.457139/0.823907/0.455398 ms**. The evidence records
both formulas, effective level and actual fall. As already accepted for
GPT-6 Astra and GPT-6.3 Astra max, the level-15 cap is explicit and unscored;
this is not a claim that live progression reaches 20. Actual levels 1–15
match independent formula boundaries. Every requested level also has an
unchanged-RAF 60 Hz trace against the independent effective formula;
separate level 1/2/10/15 controls run at 60/144 Hz. No new fast-gravity floor
rule is introduced. Automatic-gravity spin history remains unscored under
[SPEC.md](SPEC.md).

- **28 states**, **48 ordered non-O kick lists**, **672** seeded first-fit
  rotations and **236** forced-candidate rotations: zero divergences.
  Four T candidates could not be isolated by the static-stack search
  (0→1/0→3 index 3, 2→1/2→3 index 2). Their tables are checked; actual
  isolated execution is explicitly unclaimed. Trapped rotations, both I
  floor directions, canonical T floor and invariant O cells also pass.
- **100 live bags**, exact centered spawn states, restricted/retrieved/
  blocked hold, fresh hold clock, seven independently obstructed ghosts,
  drops, nonadjacent compaction, normal/mini/full/facing/fifth-kick scores,
  HD-SPIN-1 travel/zero-travel controls, B2B/combo/old-level scores, PCs,
  contact/reset/ledge/renewal, partial/whole hidden locks and restart bags.
- All **506 engine records** agree exactly between Node and served Chromium
  at desktop, 390×844 and desktop DPR 2. Browser contexts first run natural
  countdown/play, then seeded RNG, controlled performance/RAF and aligned
  Event.timeStamp APIs with unchanged rule/input/render callbacks. Real
  keys establish the gameplay witnesses. API engine fixtures and input
  witnesses are identified separately; no observation handle changes rules.
- All six final PNGs were opened, inspected, hashed and deleted. Chromium
  **156.0.8078.4**, installed Playwright **1.64.0** only. No page error or
  required-asset failure. Shared T3 preview independently confirmed natural
  startup/countdown and key help; its owned tab was closed.
- **23 delivered-file hashes**, excluding STATISTICS.md, match before/after.
  Copied-source hashes match after restoring the temporary port. The final
  runner removes all owned copies, servers, browsers, logs and PNGs. The
  unrelated server processes are untouched.
- All **151 prior ranking entries** retain identical parsed data. Registry,
  pricing, task and every statistics file are preserved. No generation,
  commit, push, PR, publication or project archive was performed.
  Final render/verify and preservation results are recorded in evidence.

Focused deterministic coverage does not establish exhaustive state-space,
long-duration, physical-phone, cross-browser or accessibility certification.
Four candidate-isolation limits and the live level cap are explicit.
Replaying locally requires the existing npm cache and installed Playwright/
Chromium. Parent accounting/recording and run-project archival remain separate
completion work.
