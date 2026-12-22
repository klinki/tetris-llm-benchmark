# Kimi K3.2 Flash low / high independent audit

**2026-12-23, Europe/Prague (started December 22). Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed **low → high**, personally, without delegation. Actual identity read
from my own native Codex `turn_context`: **model=gpt-6.1-sol, effort=xhigh**,
native session **01a29ff6-ce1e-7391-9723-b54373f0446d**, turn
`01a29ff6-cf83-7c61-934b-b215deeaeaea`. The exact rollout path is in
[evidence](kimi-k32-flash-low-high-evidence.json).
[Audit Kimi K3.2 Flash low + high (Sol xhigh)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Affc75d61-90bb-457f-b052-d734764919e0%3Adelegate-task%3A904d8774-ff4c-4594-ab59-d590f8e57588)
metadata confirms Codex, the model and the independent subagent relationship.
No tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Generation effort, time, tokens, cost and quota have no quality
score effect. The pending max run was not inspected.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a29ff6-ce1e-7391-9723-b54373f0446d`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 92→93% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| low | 5.5 | 4.0 | 9.0 | 9.0 | 8.0 | **6.50** | 1 major, 6 minor |
| high | 4.0 | 6.0 | 9.0 | 9.0 | 8.5 | **6.35** | 1 major, 9 minor |

Half-point categories; weights 40/20/20/10/10. Low correctness is
`10−1.5−6×.5=5.5`; weighted `2.20+.80+1.80+.90+.80=6.50`.
High correctness is `10−1.5−9×.5=4.0`; weighted
`1.60+1.20+1.80+.90+.85=6.35`.
Both fresh locked installs, explicit builds, unchanged own suites
(**7 / 11 tests**) and desktop/phone Chromium starts pass. Recorded known
failures are distinct from conformance passes and earn no own-test credit.

## Coordinates and reproduction

Unless stated otherwise, coordinates below are **visible y-down coordinates**:
x=0..9, y=0..19. Low stores four hidden rows: add **4** to every listed y
when assigning its board or active pose. High's native coordinates already
match visible coordinates; negative rows are not stored. O uses a cropped
2×2 matrix in low, whereas high stores its initial O in a 3×3 matrix with
occupied local columns 1,2. Other shapes use canonical SRS boxes.

Run the [runner](run-kimi-k32-flash-low-high-audit.py),
[engine probes](kimi-k32-flash-low-high-audit.mjs) and
[browser probes](kimi-k32-flash-low-high-browser.cjs):

```sh
python3 .audit/run-kimi-k32-flash-low-high-audit.py --offline
```

`--effort low|high`, `--engine-only`, `--record` and interactive `--review`
are supported. Ordinary replay checks pinned hashes and exact engine/browser
outcomes. `--record` deliberately updates the evidence rather than asserting
conformance. `--review` pauses for screenshot inspection before cleanup.

## Low findings

1. **Major, grouped scoring — Mini classification, spin history and perfect clears are incomplete.**
   [engine.ts](../kimi-k3.2-flash-low/src/engine.ts), `isTSpin`, `hardDrop`,
   `lockPiece`. For a mini, stack **(5,17),(3,19),(5,19)**; put T r3 at
   **(3,17)**, perform real CW to r0 and zero-distance hard drop. Actual
   **400**, expected **100**. Timed locking agrees. Fill row 18 additionally
   at x=0,1,2,6,7,8,9: mini single gives **800**, expected **200**. Repeating
   that mini single gives a second delta **1250**, expected **350** including
   B2B and combo. Every mini facing is classified as full. Full-spin
   zero/single/double/triple controls otherwise score correctly.

   HD-SPIN-1: stack **(0,17),(0,19),(2,19)**, T r0 at **(0,3)**, real CW,
   then fourteen-row hard drop. Actual **428**, expected **28**. Manual
   soft descent correctly cancels rotation credit; zero-distance full spins
   correctly retain it. `hardDrop` translates without cancelling the flag.

   For PC 1, fill row 19 except x=3..6; I r0 **(3,18)**, zero-drop. The board
   empties but scores **100**, expected **900**. Fresh PC 2/3/4 score
   **300/500/800**, expected **1500/2300/2800**. Tetris, no-clear placement,
   then Tetris PC totals **2000**, expected **5200**. There is no perfect-clear
   bonus. These three scoring components form one major deduction; mini B2B
   is a consequence of missing mini classification, not another finding.

2. **Minor — O spawns one column left of the centered position.**
   Same file, `spawnNext`. Seeded LCG 42 exposes an O among the first seven
   active pieces (index 5). Actual origin **x=3**, occupied **columns 3,4**;
   expected **columns 4,5**, hence origin **x=4** for its cropped 2×2 box.
   All types use the same origin despite their different local O offset.
   This is a spawn translation error, not malformed rotation geometry:
   all four O states remain invariant and all 28 low states pass after a
   single fixed O coordinate translation. High's initial O is centered.

3. **Minor — Landing frames charge airborne time to the lock clock.**
   Empty board, O r0 **(3,17)**, level 1, zero clocks. Updates of **100 ms**
   reach floor contact at **1000 ms** and lock at **1400 ms**, expected no
   earlier than **1500 ms**. At 10 ms steps the lock is **1490 ms**; at
   1 ms steps **1499 ms**. The unchanged update adds the entire landing
   frame to the clock. Ordinary already-grounded 499/500 ms, successful
   manipulation reset and failed-wall timer preservation pass.

4. **Minor — An exhausted clock is erased by an upward kick.**
   Legal L r1 **(2,15)**; stack **(5,16),(6,17),(4,18)**. Update 1 ms,
   perform 15 successful alternating Right/Left moves, starting Right;
   end at L r1 **(3,15)**, reset count 15. Wait **490 ms**, then real CCW:
   the fourth kick reaches airborne L r0 **(3,13)**. Actual timer becomes
   **0** immediately; expected retained **490 ms** while no new lowest row
   has been reached. It contacts at **(3,14)** after **509 ms** and needs
   **499 further ms** to lock rather than only the roughly 10 ms remaining.
   No airborne weld occurs. The final fifteenth stationary reset correctly
   grants its full 500 ms interval; there is no early-cap deduction.

5. **Minor — New lowest rows do not renew the manipulation allowance.**
   Start legal grounded T r0 **(4,15)**. Fill rows 17..19 except
   **(4,17),(4,18),(5,18),(4,19)** and add **(4,15)**, leaving 27 stack
   cells. Twelve repetitions of update 10 ms then alternating Right/Left
   end back at (4,15), resets 12. CW uses the fifth SRS kick and reaches
   **T r1 (3,17)**, a new lowest row. Actual resets **13**, expected **0**.
   A separate O ledge fixture exhausts all 15 real movement resets, leaves
   its support and falls six rows; the landed piece still has **15**, so
   later successful moves cannot reset its delay. Gravity and downward
   kicks share the missing lowest-row tracking; one deduction covers both.

6. **Minor — A wholly hidden lock continues when the next spawn is clear.**
   Stack **(2,0),(3,1),(4,1)**, legal T r0 **(0,−2)**. Actual CW, CCW,
   Left, Left leave grounded T r0 **(0,−2)**, with all four cells above
   visible row zero. Set next I and zero-drop. Actual **gameOver=false**,
   seven stored cells and an open I; expected lock-out. Partial-hidden
   locking retains all four cells and continues correctly. The engine
   checks only the incoming blocked spawn, which independently works.

7. **Minor — Fixed phone layout clips supporting information.**
   [styles.css](../kimi-k3.2-flash-low/styles.css). At **390×844**, document
   width is **543 px**. The full **304×604** bordered board fits at **x=43**,
   but hold canvas is at **x=−117**, stats panel at **x=−137**, and next
   canvas at **x=387**. Negative scrolling remains 0; most left-side state
   is unreachable. Expected supporting information visible or reachable by
   ordinary scrolling. One layout deduction; the board is not clipped.

## High findings

1. **Major — O rotates around the 3×3 center and changes its occupied cells.**
   [tetromino.ts](../kimi-k3.2-flash-high/src/tetromino.ts), `SHAPES.O` and
   `buildStates`. Empty board, O r0 origin **(3,14)**. Initially occupied
   **(4,14),(5,14),(4,15),(5,15)**. Actual CW keeps origin (3,14) but occupies
   **(4,15),(5,15),(4,16),(5,16)**, shifting the square down one row. Further
   turns translate left/up around the 3×3 center. Expected O occupancy to
   stay fixed. All **three non-spawn O states** fail the fixed-origin oracle;
   canonical O r0 and the other 24 states pass, as do all 48 non-O kick
   lists. This changes stack interactions and can reject rotations at the
   floor; it is not a harmless cropped-box coordinate convention.

2. **Minor — Hard-drop travel retains stale spin eligibility.**
   [engine.ts](../kimi-k3.2-flash-high/src/engine.ts), `hardDrop`.
   The HD-SPIN-1 fixture in low finding 1 scores **128**, expected **28**,
   after fourteen rows. Zero-travel mini/full controls correctly score
   **100/400**, through both hard and timed locking. Manual soft descent
   cancels rotation credit. Only travelling hard drop preserves stale credit.

3. **Minor — Mini line clears miss and break back-to-back.**
   Same file, `applyScoring`. The real-rotation mini-single pocket in low
   finding 1 first scores **200** correctly. Repeat in the same game after
   rebuilding its stack: second delta **250**, expected **350** (300 B2B
   mini + 50 combo). Minis set `difficult=false`, so they also break an
   existing difficult-clear chain. Full-spin and Tetris B2B controls pass.

4. **Minor — Chained four-line perfect clears use the fresh PC bonus.**
   Same function. Keep marker **(0,9)**; fill rows 16..19 except x=5 and
   zero-drop I r1 **(3,16)**, scoring **800**. Clear/rebuild only the board,
   zero-drop a no-clear T r0 **(0,18)** to end the combo, then rebuild the
   four-row I well with no marker and zero-drop it. Actual total **4000**,
   expected **5200** (800 + 1200 B2B clear + 3200 B2B PC). The engine
   always uses **2000** for PC 4. Fresh PC 1..4 correctly give
   **900/1500/2300/2800**. Pre-clear level multipliers also pass. This is
   independent of the mini difficult-clear predicate in finding 3.

5. **Minor — Landing frames shorten lock delay.**
   Same O/100 ms fixture as low finding 3: contact **1000 ms**, lock
   **1400 ms**, expected **1500 ms**. The same 1/10/60/144 Hz outcomes are
   recorded. Stationary 499/500 ms and the full fifteenth-reset interval pass.

6. **Minor — Airborne updates erase the exhausted retained clock.**
   Same real L/fifteen-move/490 ms/fourth-kick fixture as low finding 4.
   High initially preserves **490 ms** after the rotation to **(3,13)**;
   the first airborne update sets it to **0**. Recontact at **(3,14)** is
   after **509 ms**, followed by **499 ms** additional delay. Expected the
   old clock retained and spent only on contact without reaching a new low.
   The contact-frame overcharge is independently finding 5.

7. **Minor — Descending to a new lowest row keeps the spent reset budget.**
   Same T/downward-fifth-kick fixture as low finding 5: **12 → 13** resets
   at new-lowest **(3,17)** instead of **0**. A separate six-row O ledge
   descent likewise keeps all **15** spent resets. One lowest-row allowance
   finding covers both paths; fixing airborne timer retention alone would
   not restore the available manipulations after a genuinely deeper descent.

8. **Minor — Down entry turns prior normal time into many soft-drop rows.**
   Fresh O r0 **(3,0)**, zero clocks. Advance normal gravity **800 ms** in
   10 ms steps: no movement. Enable Down and update **1 ms**. Actual
   **16 rows and 16 points**; fresh-phase Down + 1 ms gives **0**. Expected
   the old normal interval not reinterpreted as 16 scored soft intervals.
   Real ArrowDown and unchanged browser callbacks reproduce this at both
   sizes. `setSoftDrop` changes the interval while preserving `gravityAcc`.

9. **Minor — Partial locks silently discard cells above the field.**
   Legal T r0 **(3,0)**; stack **(7,2),(8,2)**. Four Right moves then real
   CW kick reach **T r1 (6,−1)** with zero ghost travel. Set next I and
   zero-drop. Actual board count **5**, expected **6**: one of the four T
   cells is discarded because y<0. Both implementations correctly continue
   this partially visible lock; low retains its hidden cell. High's wholly
   hidden lock-out works. One hidden-storage finding, with no second
   top-out deduction.

10. **Minor — Phone support panels remain clipped despite the media query.**
    [styles.css](../kimi-k3.2-flash-high/styles.css). At **390×844**, document
    width **482 px**; full **300×600** board at **x=45**. Hold canvas begins
    at **x=−50**, left stats panel at **x=−59**, next canvas at **x=362**.
    Its 120 px previews also overflow the reduced 96 px panels. Negative
    scrolling remains 0, so left-side information is unreachable. Expected
    supporting state accessible; one layout finding covers these effects.

## Calibration and category rationale

The malformed fixed-origin O states use the same one-major geometry rule as
[GLM-5.3 high's J/L states](glm53-review.md) and Luna's incorrect pivots.
Low's absent minis, PC bonuses and stale hard-drop history are one scoring
major, matching [MiMo's grouped omissions](mimo-v26-flash-review.md) and
[DeepSeek 1214 high's scoring group](deepseek-v41-1214-low-high-review.md).
High implements those features but has narrow independent edges: its separate
mini-B2B and PC deductions match
[MiniMax M4 medium findings 2 and 3](minimax-m4-low-medium-review.md).
HD-SPIN-1 is one minor, following [SPEC.md](SPEC.md).

Contact-frame charging, exhausted airborne credit loss and lower-row renewal
are separate clock/allowance defects: repairing one leaves the others.
Contact and retained-clock deductions match MiniMax M4 low/medium; downward
renewal matches [Opus 5.6 high/xhigh](opus56-high-xhigh-review.md). Both Kimi
runs pass the fifteenth-reset control, so that recent Opus finding is absent.
Hidden loss and clipped support follow the same references' single-minor
boundary and layout treatment. The soft-entry burst matches MiMo/M4 low.
Low's one-column O spawn error is a narrow minor under the centered I/O
spawn rule; its invariant O geometry receives no rotation deduction.

The prompt's Fandom URL was inaccessible. The independent geometry/kick data
was cross-checked against [SRS](https://tetris.wiki/Super_Rotation_System),
and mini/B2B/old-level/additive-PC expectations against
[the scoring profile](https://tetris.wiki/Scoring). Hard-drop history follows
the benchmark's explicit policy, rather than a new external interpretation.

**Own tests: low 4.0.** Seven short, unseeded cases cover two live bags,
hard lock/next/four stored cells, floor ghost fit/support, first/restricted
hold and post-lock permission, a random-piece left-wall rotation, a single
clear with loose score threshold, and blocked spawn. The rotation could use
an O and need no kick. The line test has an unused first game/abandoned setup.
There is no own soft-drop point, timed gravity, lock/reset/cap, exact clear
score, spin/mini/B2B/combo/PC, held retrieval/orientation, restart or browser
assertion. This is below MiniMax M3.1 low's 4.5 suite and the M4 low 5.5 suite;
passing independent probes does not fill those gaps.

**Own tests: high 6.0.** Eleven deterministic cases add ten helper bags,
initial field/queue, both walls, a genuine I wall kick, floor ghost/hard
weld and lower-bound drop score, two Tetrises with actual B2B state, hold
retrieval, grounded 450/510 ms boundary, real two-row gravity, real
rotation-to-full-spin detection, blocked spawn/terminal shift/turn and reset.
Most scoring assertions are lower bounds or booleans. There is no exact
normal-clear table, combo/PC/mini integration, reset/cap/ledge/contact,
hidden retention, soft-drop points/entry, complete geometry/kicks or
input/browser test. It is usefully broader than low, below DeepSeek 1214
high's 6.5 coverage and Qwen Max low's 7.0 suite. Audit probes earn no credit.

**Code 9.0 / simplicity 9.0, both.** Readable strict TypeScript, DOM-free
engines, shared shape/kick constants, injected RNG, no runtime dependency,
a TypeScript-only locked build and tiny native servers. Low has **562** source
lines in four modules; high **975** in five modules. Main files combine input
and canvas drawing but remain direct; high's additional banner, best score,
pause and presentation code serves visible features. No framework, opaque
abstraction or code golf is present. Public state/private emitted fields need
caller discipline. Low's unused grounded bookkeeping is modest residue;
confirmed rule errors are not charged again to code or simplicity.

**Browser UX: low 8.0 / high 8.5.** Both show clear seven-color blocks,
subtle grid, distinguishable ghost, five next previews, hold, DOM stats,
complete required-key help, custom repeat and working game-over/R feedback.
Desktop gameplay is legible and responsive; the whole phone board fits.
High adds an outlined ghost, unavailable-hold dimming, clear/spin/combo
messages, best-score persistence, pause, blur release, DPI-aware rendering
and a restart button. These are useful play cues. Low's plain, darker ghost
and simpler feedback justify the smaller score. No extra correctness charge
is hidden in these categories; optional touch/audio/art receives no penalty.

## Coverage and limits

- Fresh random disposable copies; locked offline `npm ci --ignore-scripts`,
  explicit build and unchanged `npm test`. No delivered implementation,
  package, test, source or configuration was edited.
- All **28 shape states**, **48 ordered non-O kick lists**, and **672 actual
  first-fitting rotations** per run, selecting all kick indices 0..4. The
  actual-rotation sweep uses native geometry; the independent state oracle
  separately exposes high's O drift. All 576 non-O rotations are canonical.
- Seven spawns, distinct colors, **100 live bags** per run, restricted/retrieved
  hold and queue/orientation, obstructed ghosts, exact hard rows/points/welds,
  manual soft credit, normal/PC 1..4, full/mini zero/single hard and timed
  locks, all four spin facings, full double/real fifth-kick triple, fifth-kick
  promotion, HD-SPIN-1, failed-action preservation, B2B/combo/break/no-clear,
  level-two combo, pre-clear level crossings, nonadjacent compaction and
  all 20 delivered gravity boundaries.
- Grounded boundaries, successful/failed resets, final fifteenth interval,
  real exhausted upward-kick/recontact, ledge descent and lower SRS renewal,
  hidden partial/whole locks, blocked hold/spawn, terminal guards and reset.
- Served Chromium matches every Node engine outcome. Actual required keys,
  natural uninstrumented gravity, unchanged 60/144 Hz callbacks at levels
  1/2/10/15, soft entry, spin controls/travel, O turn, lower kick, partial/whole
  hidden locks, visible overlay/restart and layout are checked at
  **1280×800 / 390×844**. Observation-only exposure of the live game object
  and controlled RAF time never changes rule bodies or spin eligibility.
- **16 final screenshots** (natural play, controls, game over and restart at
  both sizes for both runs) were visually inspected, hashed and deleted.
  Delivery hashes cover **12 low / 13 high files**, excluding STATISTICS.md
  and generated/dependency/Git directories. Every temporary copy, browser,
  owned server, log and PNG is removed. Low's fixed `.listen(8321,` literal
  changes only in its disposable server copy to a free 41000–49999 port,
  then is restored before comparison; high honors PORT directly.

This is bounded fixture coverage, not exhaustive state-space exploration.
No timing/geometry/scoring repair was applied to obtain a pass. Automatic
gravity's spin-history interpretation and high-level gravity floor/extrapolation
remain unscored as in the calibration audits. Pause, focus/blur, high-DPI and
optional touch are not exhaustively audited. Natural screenshots can differ
by RAF capture timing; deterministic state evidence is pinned separately.
