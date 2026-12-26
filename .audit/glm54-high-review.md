# GLM-5.4 high independent quality audit

**2026-12-26, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `glm-5.4-high`, GLM-5.4 high through T3 Code / OpenCode (OpenCode Go).
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a2b33f-b56a-7663-a936-cf5036286d9e**, turn
`01a2b33f-ba1e-7b82-b41e-0767728eb6e4`. The exact rollout path is recorded in
[evidence](glm54-high-evidence.json).
[Audit GLM-5.4 high](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aa2f459cd-6cd0-4e49-ba91-52724c9df64b%3Adelegate-task%3A1efeb2e3-96a4-4552-b436-1fd828b145d3)
metadata confirms Codex, model and the independent subagent relationship.
Only one character of my own commentary was returned by that metadata read.
I did the audit myself, without delegation. No tested-model transcript,
other run's native transcript or `~/.t3` file was read. Generation effort,
time, tokens, cost and quota have no quality-score effect. This audit scores
only this run; quota recording and isolated run-project archival belong to
the parent orchestrator.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b33f-b56a-7663-a936-cf5036286d9e`). Codex quota used by this review (prolite plan): Weekly 46→47% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 7.0 | 7.5 | 9.0 | 8.5 | 8.5 | **7.80** | 6 minor |

Correctness `10−6×0.5=7.0`; weighted
`2.80+1.50+1.80+0.85+0.85=7.80`. No major or critical finding.
Fresh locked install, explicit build, **26/26 unchanged own cases** and
Chromium startup/play pass. A successful replay means recorded outcomes
match, including known defects; it does not mean every rule conforms.

## Reproduction and method

```sh
python3 .audit/run-glm54-high-audit.py --offline
```

The [runner](run-glm54-high-audit.py), [engine probes](glm54-high-audit.mjs)
and [browser probes](glm54-high-browser.cjs) adapt the GLM-5.4 low and latest
Muse Ember probes, using the independent DeepSeek December shape/kick oracle.
`--engine-only`, `--record` and interactive `--review` are supported.
Coordinates below are **stored, downward-positive x=0..9, y=0..39**;
visible y is stored y minus 20. Geometry uses canonical SRS local coordinates,
including O's occupied local columns 1 and 2. Fixtures set legal board/pose/
clock state; actual delivered movement, rotation, descent and locks then
establish outcomes. No fixture injects successful rotation or spin credit.
The adapter normalizes names; it does not replace a delivered rule body.

Each replay creates a fresh random copy and performs offline locked install,
explicit build and unchanged own tests. The own suite and Node probes run
concurrently after the build; timing-sensitive Chromium work runs on its own,
serially. The delivered server serves `dist/` and hardcodes port 8321. Only
that port literal is changed in disposable copies to a free port in
**41000–49999**, then restored before copied-source hash comparison. The
final recording used **41629**. Repository delivery files are never edited.
Initial local binding was denied by the sandbox; authorized local audit
escalation succeeded. Nothing new was downloaded.

## Findings

1. **Minor — Travelling hard drops retain stale T-spin credit.**
   [game.ts](../glm-5.4-high/src/game/game.ts), `hardDrop`.
   Place T r0 **(0,23)** with blockers **(0,37),(0,39),(2,39)**. Real CW
   reaches r1 without translation; independently checked ghost destination
   is **(0,37)**. Hard-drop fourteen rows: actual **128**, expected **28**
   under [HD-SPIN-1](SPEC.md). The extra 100 is a mini bonus retained from
   the earlier rotation. Actual Up/Space reproduces this in desktop, phone
   and DPR 2 Chromium. Fourteen real manual-soft rows correctly cancel the
   credit and give **14**, while zero-travel full/mini and timed controls,
   all four facings, full double, fifth-kick promotion and triple pass.
   Automatic-gravity history is an unresolved interpretation and is unscored.

2. **Minor — A lock clearing no lines breaks back-to-back.**
   [scoring.ts](../glm-5.4-high/src/game/scoring.ts), `scoreClear`.
   Fill rows **36..39 except x=5**, keep marker **(0,29)** and zero-drop
   I r1 **(3,36)**: score **800**. Rebuild only the board, zero-drop a
   no-clear T r0 **(0,38)**, then rebuild the marked four-row well and
   zero-drop I again. Actual **1600**, expected **2000**: the non-clearing
   lock must preserve the chain while ending the combo. The helper returns
   `backToBack: difficult`, which becomes false whenever no line clears.
   A zero-line full spin between Tetrises likewise gives **2000** rather
   than **2400**. Replacing the final well with a perfect clear gives
   **3600** rather than **5200**, a consequence of this same lost chain.
   Consecutive Tetrises **2050**, mini B2B **350**, ordinary-clear chain
   termination, all four fresh perfect-clear tiers and consecutive B2B PC
   **5250** pass. PC bonus support is present; it receives no separate bug.
   All live chain fixtures reproduce through served Chromium modules.

3. **Minor — Soft-drop entry spends preceding normal-gravity time.**
   Same game file, `update` and `startSoftDrop`.
   Empty board, O r0 **(3,20)** with zero clocks. Wait **800 ms** in
   10 ms steps: no movement. Real Down then a **1 ms** frame moves
   **17 rows** and gives **17 points**. Expected **one row/one point**
   from this implementation's intentional immediate tap step, followed by
   a fresh accelerated interval. Without the preceding wait it correctly
   gives one. The old accumulator is consumed using the new 50 ms interval.
   Engine flag-only entry isolates the extra **16** rows/points; actual-key
   Chromium confirms the gameplay effect in all three views. Ordinary held
   soft drop, OS-repeat suppression, blocked soft drop and grounded locking
   pass. One transition finding, following GLM-5.3 and GLM-5.4 low.

4. **Minor — Airborne updates erase exhausted retained lock time.**
   Same game file, `update` airborne branch.
   O r0 **(−1,32)**, supports **(0,34),(1,34)**. Make 15 alternating
   Right/Left moves starting Right; the grounded pose finishes at x=0 with
   resets 15. Wait **400 ms**, Right to x=1 leaves support without descending,
   wait **50 ms**, then Left returns at the same height. Actual remaining
   delay **500 ms**, expected **100 ms**. The first airborne update assigns
   `lockTimer=0`. Real keyboard/RAF Chromium confirms this erasure.
   An additional L r1 **(2,33)**, blockers **(5,34),(6,35),(4,36)**,
   15 moves and **490 ms**, then real CCW to L r0 **(3,31)** reproduces
   the same error above the previous low. One airborne update zeros the
   retained 490 ms; falling to y=32 still above the old low grants **500 ms**,
   expected **10 ms**. Its exhausted cap correctly remains 15; no cap-renewal
   accusation is attached to that upward-return path. These are one retained-
   clock finding. Ordinary grounded 499/500 ms, fifteen resets, failed actions,
   refusal of the sixteenth reset and landing contact accounting pass.

5. **Minor — Lower descent never renews the reset allowance.**
   Same game file, `fall`, `rotate`, `resetLockDelay`.
   Ground O r0 **(−1,32)** on **(1,34)**. After an initial 1 ms update,
   make 15 alternating Right/Left moves starting Right, wait **490 ms**,
   then Right leaves the ledge. Delivered gravity reaches new-lowest y=38
   after **6000 ms**. Actual resets **15**, expected renewed **0**.
   Wait 400 ms, make a successful Left, then wait 100 ms: actual **5**
   stored cells and a new active I, expected only the original support cell
   because the renewed movement delay should keep the O active.
   Independently, T r0 **(4,33)** on rows **35..37** filled except
   **(4,35),(4,36),(5,36),(4,37)**, plus **(4,33),(4,38)**, permits
   twelve alternating grounded moves. Actual CW uses the fifth kick to
   new-lowest T r1 **(3,35)**, leaving resets **13**, expected **0**.
   Actual Up confirms that kick path in all views; served engine probes
   confirm ordinary descent. No lowest-row renewal bookkeeping exists.
   Both are one allowance-renewal finding; repairing this would not repair
   the same-height retained-clock defect above.

6. **Minor — Phone canvas scaling stretches the board and previews.**
   [renderer.ts](../glm-5.4-high/src/render/renderer.ts), `resize`, and
   [styles.css](../glm-5.4-high/src/styles.css), canvas sizing.
   At **390×844**, the **600×636** backing is displayed at **358×636**
   CSS pixels, x=16, y=79.5. Inline `height:636px` overrides proportional
   stylesheet height while `max-width:100%` reduces width. The board becomes
   **167.066667×560**, x=111.466667, y=131.5, instead of scaling uniformly.
   Each 28×28 mino becomes about **16.706667×28**; hold/next cells and
   canvas text share aspect ratio **0.596667**, expected **1**. Inspected
   phone play and game-over screenshots show the tall rectangular cells.
   The 390 px document, complete board, five previews, hold, HUD and key help
   fit without clipping. Desktop and DPR 2 preserve square geometry. One
   presentation-fidelity minor for the whole canvas, calibrated to the
   [GPT-5.6 Sol phone hold](gpt56-sol-review.md) and
   [GPT-5.6 Terra phone next](gpt56-terra-review.md) findings. The defect is
   charged once in correctness; UX does not repeat the deduction.

## Calibration and category rationale

Compared directly with [GLM-5.4 low](glm54-low-review.md), this run fixes
side-facing spin classification, chained-PC arithmetic, early contact time,
ordinary hidden lock-out and restart bags. Its field has 20 hidden rows.
Those predecessor findings are not imported. The hard-travel history,
soft-entry, retained-clock and allowance edges use established minor severity;
ordinary descent and the downward kick share one renewal finding here.
The B2B continuity defect is a scoring edge, not absent Guideline scoring:
normal, mini/full, combo and PC machinery otherwise work. Phone nonuniform
scaling follows existing preview-distortion minors and earns one deduction.
The [GLM-5.3 low/high](glm53-review.md) and [max](glm53-max-review.md)
reviews calibrate 7.5 tests, 9.0 code, 8.5 simplicity and 8.5 UX. Every
confirmed defect is counted once; no major or critical behavior is established.

**Own tests 7.5:** 26 deterministic node:test cases, **368 lines**. Meaningful
coverage includes all 28 cell counts/uniqueness, exact four I states, five
helper bags and a live opening bag, centered visible-entry spawn, exact
999/1000 ms and subsequent gravity, immediate/held/released soft rows and
points, stack/wall movement, exact hard distance points and welded bottom
cells, an obstructed ghost, grounded 499/500 ms, successful reset, **fifteen
actual 400 ms reset survivals and timed sixteenth refusal**, real T wall and
I floor kicks, blocked rotation, row compaction, three exact live Tetris/B2B/
combo totals and old-level crossing, live PC 4, helper normal/spin/mini/PC/
B2B arithmetic and labels, a genuine final-rotation T-spin double and its
nonrotation control, restricted/post-lock held retrieval, blocked spawn,
restart state and wholly hidden lock-out. The cap test rejects unlimited resets.

There is no full shape/kick oracle, CCW successful kick, live mini/facing/
history coverage, B2B continuity across non-clears, fresh PC 1–3/live chained
PC, higher-level gravity oracle, retained/ledge/lower-reset integration,
soft-entry phase, restart opening bag, partial hidden lock, input or browser
suite. These omissions keep it below the 8+ suites. Breadth and genuine
spin/B2B/cap integration match GLM-5.3 low/max's 7.5 tier; audit probes earn
no own-test credit and confirmed rule defects are not deducted again here.

**Code 9.0 / simplicity 8.5:** **905 readable TypeScript lines** in nine
focused modules: board, bag, constants, game, geometry, scoring, input,
renderer and entry. Strict unused/fallthrough/override compiler checks,
injected RNG, DOM-free engine, consistent millisecond units, shared shape
data, bounded cached block textures and ordinary tsc/node workflows make
the rules inspectable. No runtime dependency, framework, code golf or build
layer beyond TypeScript and copying HTML/CSS. Mutable public state requires
caller discipline, but the decomposition remains proportionate. Delivery
rule bugs are charged in correctness, without a second code deduction.

**Browser UX 8.5:** clear colored/beveled pieces, grid, outlined colored
ghost, dimmed used hold, five recognizable previews, uncluttered score/level/
line labels, clear/spin/combo messages, complete keyboard legend and visible
game-over/R instructions. Actual required keys work. Timed DAS/ARR, opposite-
direction handover, OS-repeat suppression and window-blur release pass.
Desktop board **280×560 at (500,122.5)** fits 1280×800; the phone cabinet,
HUD and help remain fully visible. DPR 2 doubles backing to **1200×1272**
with square desktop cells. Optional pause, touch buttons, clickable restart,
canvas accessible name/fallback and live state are absent. Those affordance
limits inform this category; the confirmed phone distortion is charged only
in correctness. Unlike low, desktop stat labels and values do not overlap.

## Coverage, evidence and limits

- **18 delivered-file hashes**, excluding STATISTICS.md, match before/after.
  Copied-source hashes also match after restoring the temporary port. The
  final runner removes all owned temp copies, servers, browsers, logs and
  screenshots. Unrelated servers on 8000, 5173 and 4173 are left running.
- **28 states**, **48 ordered non-O kick lists**, **672** seeded first-fit
  rotations and **236** additional forced-candidate rotations: zero
  divergences. Four T candidates could not be isolated by the static-stack
  search (0→1/0→3 index 3, 2→1/2→3 index 2). Their tables are checked;
  actual isolated execution is explicitly unclaimed. Trapped rotation, both
  I floor directions, canonical T floor and invariant O controls also pass.
- **100 live bags**, centered spawns, restricted/retrieved/blocked hold,
  fresh hold clock, seven obstructed ghosts, exact drops, nonadjacent
  compaction, normal/mini/full/facing/fifth-kick/PC/B2B/combo/old-level scores,
  all **20 gravity levels against the independent formula**, contact/reset/
  ledge/renewal, partial and whole hidden locks, guards and restart bags.
- All **477 engine records** agree exactly between Node and served Chromium
  at desktop, 390×844 and desktop DPR 2. Each context first runs the natural
  loop for 2100 ms, then uses seeded RNG, controlled performance/RAF and
  aligned Event.timeStamp APIs with unchanged rule/input/render callbacks.
  Real keys establish the gameplay witnesses. Separate 60/144 Hz gravity
  checks and per-level 60 Hz traces match the independent formula, allowing
  only the explicit level-one floating-point boundary tolerance.
- Six final PNGs were opened and visually inspected, hashed and deleted.
  Chromium **156.0.8078.4**, installed Playwright only; no page error or
  required-asset failure. Shared T3 preview independently confirmed natural
  startup and key help; its owned tab was closed. Focus cleanup is established
  with target-correct window-blur events, not a claim about OS focus transfer.
- All **150 prior ranking entries** remain byte-equivalent as parsed data.
  Registry, pricing and all statistics files are preserved. No model was
  generated/rerun, and no commit, push, PR or project archive was performed.
  Final render/verify and preservation results are recorded in evidence.

Focused deterministic coverage does not establish exhaustive state-space,
long-duration, physical-phone, cross-browser or accessibility certification.
Four candidate-isolation limits are explicit. Automatic-gravity spin history
remains unresolved and unscored; no new high-level gravity floor or
above-buffer interpretation is introduced. Generation accounting, reviewer
quota recording, settling and isolated project archival remain parent work.
