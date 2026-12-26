# GLM-5.4 low independent audit

**2026-12-26, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `glm-5.4-low`. Actual identity read from my own native Codex
`turn_context`, rollout line 10: **model=gpt-6.1-sol, effort=xhigh**;
native session **01a2b1fc-38a7-7343-82ad-ebf66d73be15**, turn
`01a2b1fc-3996-77f1-997e-eea084da35e8`. The exact rollout path is recorded in
[evidence](glm54-low-evidence.json).
[Audit GLM-5.4 low](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A1e48c9aa-0efb-4181-a2b4-35bc5c1cdc01%3Adelegate-task%3Aglm54-low-review-1)
metadata also confirms Codex, the model and the independent subagent
relationship. I performed this audit myself, without delegation. No tested-model
transcript, other run's transcript/native session or `~/.t3` file was read.
The own-thread metadata read returned one character of my own commentary.
Generation effort, elapsed time, tokens, cost and quota have no quality-score
effect. MiMo V2.6 Pro default and Muse Ember 1.1 low remain outside this audit.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b1fc-38a7-7343-82ad-ebf66d73be15`). Codex quota used by this review (prolite plan): Weekly 31→32% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 6.0 | 7.0 | 9.0 | 8.5 | 8.0 | **7.25** | 8 minor |

Correctness `10−8×0.5=6.0`; weighted
`2.40+1.40+1.80+0.85+0.80=7.25`. No major or critical defect was confirmed.
Fresh locked install, explicit build, **26/26 unchanged own tests**, and
Chromium startup/play pass. Successful replay means recorded outcomes match,
including identified defects; it does not certify every tested rule.

## Reproduction

```sh
python3 .audit/run-glm54-low-audit.py --offline
```

The [runner](run-glm54-low-audit.py), [engine probes](glm54-low-audit.mjs) and
[browser probes](glm54-low-browser.cjs) adapt the latest Kimi K3.1 paired
probes and reuse the independent December DeepSeek shape/kick oracle.
`--engine-only`, `--record` and interactive `--review` are supported.
Coordinates below are **stored, downward-positive x=0..9, y=0..21**;
visible y is stored y minus 2. All pieces use canonical SRS local coordinates,
including O's occupied local columns 1 and 2. Fixtures initialize legal
poses/stacks/clocks. Rotation success, spin eligibility, scoring, descent and
locking then use delivered methods. No fixture injects successful spin credit
or changes a rule body. The adapter converts audit milliseconds to delivered
seconds and normalizes property names. Its manual-soft helper enables the
actual soft-dropping flag for one delivered accelerated interval.

The delivered server hardcodes port 8321. Only its port literal is changed
in disposable copies to a free port in **41000–49999**, then restored before
hash comparison. The final complete recording used **48556**. Source in the
repository, copied game/input/render rules, builds and own tests are unchanged.

## Findings

1. **Minor, grouped spin qualification — Travelling drops retain spin credit and side facings reverse full/mini.**
   [game.ts](../glm-5.4-low/src/game.ts), `hardDrop`, `fall`, `detectTSpin`.
   Set blockers **(0,19),(0,21),(2,21)**, T r0 **(0,5)**, real CW to r1,
   then hard-drop fourteen rows to independently checked **(0,19)**.
   Actual **428**, expected **28**, solely fourteen times two drop points
   under [HD-SPIN-1](SPEC.md). Alternatively take fourteen manual soft rows
   and zero-drop: actual **414**, expected **14**. The descent methods leave
   `lastMoveWasRotation` true. Actual Up/Space and Up/held Down/Space agree
   in desktop, phone and DPR 2 Chromium.

   Independently, put T r0 **(3,17)** with corners **(3,17),(3,19),(5,19)**,
   real CW to r1 and zero-drop. Only one right/front corner is occupied:
   expected mini **100**, actual full **400**. Replace **(3,17)** with
   **(5,17)**: expected full **400**, actual mini **100**. Timed locking
   agrees; r3 has the corresponding reversed result. `front[1]` uses the
   left corners and `front[3]` the right corners. Up/down facings, real
   no-line/single mini/full controls, full double, fifth-kick promotion and
   full triple pass. These related history/classification edges receive one
   grouped minor, following GLM-5.3 low's grouped spin-edge finding rather
   than treating implemented spin scoring as absent.

2. **Minor — Chained four-line perfect clears use the fresh bonus.**
   [rules.ts](../glm-5.4-low/src/rules.ts), `scoreClear`.
   Fill rows **18..21 except x=5**, keep marker **(0,11)** and zero-drop
   I r1 **(3,18)**: score **800**. Rebuild only the board, zero-drop a
   no-clear T r0 **(0,20)** to end combo, then rebuild the four-row well
   without the marker and zero-drop I r1 **(3,18)**. Actual chain total
   **4000**, expected **5200**: 800 + 1200 B2B clear + **3200** chained
   PC bonus. The helper always uses the fresh PC 4 bonus **2000**.
   Fresh PC 1..4 correctly gives **900/1500/2300/2800**. Normal scores,
   mini/Tetris B2B, no-clear B2B continuity, combo termination, level-two
   combo and pre-clear level multipliers pass. Served Chromium engine
   probes reproduce the chain; actual Space also confirms fresh PC 1.

3. **Minor — Landing frames charge airborne time to the lock clock.**
   [game.ts](../glm-5.4-low/src/game.ts), `update`.
   Empty board, O r0 **(3,19)**, level 1, zero clocks. Advance **10 ms**
   per update: contact occurs at **1000 ms**, locking at **1490 ms**;
   expected no earlier than **1500 ms**, after 500 grounded milliseconds.
   With 1 ms steps it locks at **1499 ms**. With 100 ms steps, floating-
   point accumulation delays observed contact to **1100 ms**, but it locks
   at **1500 ms**, only **400 ms** after contact instead of 500.
   The whole update duration is added after gravity. The unchanged browser
   callback confirms those boundaries; at 144 Hz browser contact is at
   1000 ms and locking at **1493.055556 ms**. Already-grounded 499/500 ms,
   successful/failed resets and the full fifteenth-reset interval pass.

4. **Minor — Airborne updates erase exhausted retained lock time.**
   Same file, `update` airborne branch. O r0 **(−1,14)**, supports
   **(0,16),(1,16)**. Make 15 successful alternating Right/Left moves,
   starting Right, leaving x=0 with resets 15. Wait **400 ms**; Right to
   x=1 leaves support without descending. Wait **50 ms** airborne, then
   Left returns to x=0 at the same height. Actual remaining delay **500 ms**,
   expected **100 ms**. The first airborne update sets `lockTimer=0`.
   Actual keyboard/RAF Chromium confirms the erased clock. Airborne time
   should suspend the retained 400 ms at the exhausted cap.

5. **Minor — A downward SRS kick does not renew the reset allowance.**
   Same file, `rotate`, `onMoved`, `fall`. Grounded T r0 **(4,15)**:
   fill rows **17..19** except **(4,17),(4,18),(5,18),(4,19)**; add
   **(4,15),(4,20)**. No row starts complete. Repeat update **10 ms**, then
   alternating Right/Left **12 times**, returning to the same grounded pose
   with resets 12. Real CW uses the fifth kick to new-lowest T r1
   **(3,17)**. Actual resets **13**, expected renewed **0**. Actual Up
   reproduces this in all browser contexts. `lowestY` and renewal are
   handled only in `fall`, so a later normal descent does renew them.
   A separate exhausted O ledge descent to y=20 correctly renews resets to 0;
   this is a kick-specific finding, not a claim that gravity renewal is absent.

6. **Minor — Soft-drop entry spends prior normal gravity time.**
   Same file, `update`, and [input.ts](../glm-5.4-low/src/input.ts).
   Empty board, O r0 **(3,2)**, zero clocks. Advance **800 ms** in 10 ms
   steps: no movement. Real Down followed by **1 ms** moves **16 rows**
   to y=18 and gives **16 points**, expected zero rows/points from a fresh
   accelerated interval. With no preceding wait the same Down/1 ms gives
   zero. `softDropping` changes the interval while keeping the old gravity
   accumulator. Engine and actual-key Chromium agree. Ordinary held soft
   points, blocked soft drop and grounded locking pass.

7. **Minor, grouped hidden boundary — Wholly hidden locking continues and above-buffer partial locking loses a mino.**
   [board.ts](../glm-5.4-low/src/board.ts), `lockPiece`, and engine lock-out.
   Start T r0 **(0,0)**, blockers **(2,2),(3,3),(4,3)**; perform real CW,
   CCW, Left, Left and queue an I. This legal path returns to grounded
   T r0 **(0,0)**, occupying only hidden rows 0 and 1. Zero-drop continues
   with an I and **7** stored cells; expected game over for wholly hidden
   locking. Actual-key Space at the resulting pose also continues.
   `lockPiece` considers any y≥0 cell inside the field, including both
   hidden rows, instead of checking for any visible mino.

   Independently, start I r0 **(3,1)**, blockers **(3,3),(5,3),(6,3)**,
   real CW via fifth kick to I r1 **(4,−1)** and queue an O with open spawn.
   Zero-drop continues but stores **6**, expected **7**, cells: the I mino
   at **(6,−1)** is discarded. Actual Up/Space reproduces this in all
   browser contexts. Partial locking within the allocated buffer preserves
   all four cells and continues; ordinary/held blocked spawns and terminal
   action guards pass. Both manifestations are one hidden-boundary fidelity
   finding, calibrated to GLM-5.3 high and recent Kimi partial-lock findings.

8. **Minor — Restart retains the old randomizer's partial bag.**
   [game.ts](../glm-5.4-low/src/game.ts), `reset`, and [bag.ts](../glm-5.4-low/src/bag.ts).
   With the probe's LCG seed **1**, naturally hard-drop to game over after
   **12** placements, call delivered `reset`, then observe seven active
   types, clearing the stack between drops. Actual **T I L Z S O I**, only
   **6** distinct types; expected one of every type in a fresh seven-bag.
   Seeds **2/42** likewise give **5/6** distinct types. `reset` discards
   queue/hold/board but retains the same `SevenBag` and its remainder.
   All **100 fresh-game live bags** pass. Served Chromium reproduces all
   three restart-bag probes; actual R correctly clears score/lines/hold/board
   and resumes play, so this is a randomizer-reset edge, not broken restart.

## Calibration and category rationale

The GLM-5.3 [low/high](glm53-review.md) and [max](glm53-max-review.md)
audits provide direct calibration. This run's states and kicks are correct;
no predecessor SRS defect is imported. Its two spin-edge manifestations are
one minor like GLM-5.3 low's manual-history/fourth-kick group. Unlike missing
mini recognition plus absent PC scoring in Kimi K3.2 low's scoring major,
this run implements and passes ordinary mini/full and all fresh PC tiers.
Its chained PC edge matches the separate minor in
[Kimi K3.2 max](kimi-k32-flash-max-review.md). The three distinct clock/
allowance edges match [Kimi K3.1 max](kimi-k31-pro-max-review.md) and the
[latest paired audit](kimi-k31-pro-low-high-review.md): repairing retained
clock handling does not repair contact time or downward-kick renewal.
Soft entry and restart-bag handling match GLM-5.3 low's minors. The grouped
hidden boundary follows GLM-5.3 high's treatment of related buffer faults;
ordinary partial retention is credited separately. There is no phone clipping
finding and no deduction for unresolved automatic-gravity spin history or
high-level gravity floor/extrapolation. Each finding is charged once.

**Own tests 7.0:** 26 deterministic node:test cases, **396 lines**, comprising
19 game/helper cases and 7 input cases. Meaningful checks cover three helper
bags, T/I r1 and invariant O geometry, board walls/floor/two-line compaction,
one real T wall kick, exact normal/B2B/level-two helper scoring, level-one
engine gravity, grounded locking, **15 actual timed reset survivals** and
refusal of the sixteenth, exact hard points/four welded cells, restricted
hold/post-lock retrieval, real Tetris/queue advance, natural top-out and
restart, exact soft points, no-rotation non-spin and a genuine kicked full
T-spin double. Input checks cover DAS/ARR, direction handover, all required
key mappings, OS-repeat suppression, R only after game over, blur release
and listener disposal. The cap test would fail unlimited resets.

The test named “pieces fall on gravity and lock after the lock delay” only
asserts gravity; a separate case provides real grounded-lock coverage.
No ghost assertion, complete shape/kick oracle, I/floor/CCW or trapped kick,
mini/side-facing/history integration, live B2B/combo/PC chains, exact PC
bonus, old-level crossing, hidden boundary, restart opening bag, contact/
ledge/lower-kick, soft-entry or browser test exists. Own helper B2B arithmetic
is credited without claiming live chain coverage. Strong input coverage
places it above the latest Kimi 5.0–6.5 suites, but its advanced engine
coverage is narrower than GLM-5.3 max's 7.5. Audit probes earn no own-test credit.

**Code 9.0 / simplicity 8.5:** **904 readable source TypeScript lines** across
10 focused modules: board, bag, constants, game, geometry, rules, input,
renderer, types and entry. Strict unused/fallthrough/override compiler
checks, a DOM-free engine, injected RNG, shared piece data and clear time
units make the rules inspectable. No runtime dependency, framework, code
golf or unnecessary build layer; standard tsc/node workflows. Public mutable
state and a loose numeric rotation type require caller discipline, while
small documentation inaccuracies in lockProgress/lockPiece do not obscure
the actual methods. Proportionate separation and size match GLM-5.3's
8.5 simplicity tier. Rule defects receive no second code penalty.

**Browser UX 8.0:** clear colors, grid, outlined colored ghost, dimmed used
hold, five recognizable previews, score/level/line state, clear/spin/combo
messages, controlled DAS/ARR, blur release, complete keyboard legend and
legible game-over/R instructions. Desktop board **300×600 at (490,82.5)**
fits 1280×800. At 390×844 the whole cabinet scales uniformly: board about
**173.22×346.45 at (108.38,206.27)**, with hold/next/stats and wrapped help
inside the viewport. There is no horizontal clipping or hidden next queue.
The presentation is less readable than the 8.5 GLM/Kimi tier: stat values
visibly crowd/overlap labels even on desktop, the phone scales canvas text
below normal reading size, and a fixed 620×640 backing becomes soft at DPR 2.
The canvas has no accessible label or fallback/live state, and there are no
touch controls, pause or clickable restart. Those optional affordance and
cosmetic limits inform UX, without another correctness finding.

## Coverage, evidence and limits

- Locked offline install, explicit build and unchanged own suite in random
  disposable copies. **19 delivered-file hashes**, excluding STATISTICS.md,
  remain unchanged, as do copied delivery files after port restoration.
- **28** states, **48** ordered non-O kick lists and **672** seeded legal
  first-fit rotations: zero divergences, selecting indices 0..4. Another
  **236** legal fixtures independently force individual kick candidates;
  all pass. Four T candidates could not be isolated by the static-stack
  search (0→1/0→3 index 3, 2→1/2→3 index 2). Their tables are checked, but
  they earn no actual forced-rotation claim. Failed trapped rotation, both
  I floor directions, canonical T floor and invariant O controls also pass.
- **100** live bags, centered spawns, restricted/retrieved/blocked hold,
  fresh hold gravity, seven obstructed ghosts and exact hard welds/points,
  soft points, nonadjacent compaction, normal/mini/full scoring, facing/
  fifth-kick controls, B2B/combo/PC/old-level scores, levels 1..20,
  clock/reset/ledge/renewal, hidden locks, terminal guards and restart bags.
- All **455** engine outcome records agree exactly between Node and served
  Chromium in desktop, phone and desktop DPR 2. Six screenshots were
  inspected, hashed and deleted. Chromium **156.0.8078.4** and installed
  Playwright only; no browser download. Each context first runs the natural
  unchanged loop for 2100 ms, then uses controlled performance/RAF APIs with
  unchanged delivered callbacks and real required keys, 60/144 Hz gravity,
  input repeats/blur, spin/clock/hidden witnesses, game over and R. No page
  error or required asset failure; favicon is excluded.
- Shared T3 preview independently confirmed natural startup and fitting phone
  geometry; its owned tab was closed. Final record preserves exact hashes of
  the inspected PNGs. All owned temporary copies, processes, logs and PNGs
  were removed; unrelated servers were left alone. Local port access required
  sandbox escalation. Exploratory audit-only fixture expectations were
  corrected, without changing game files.

This is focused deterministic fixture coverage, not exhaustive state-space,
long-duration, physical phone, cross-browser or accessibility certification.
Four candidate-isolation limits are explicit above. Natural screenshot timing
is not used as a rule oracle. Automatic-gravity spin credit and high-level
floor/extrapolation remain unresolved and unscored. Generation accounting,
isolation transcripts, quota recording and isolated run-project archival
remain separate orchestrator work. No model was rerun. No commit, push, PR
or project archive was performed. Final render/verify and preservation
results are recorded in the evidence.
