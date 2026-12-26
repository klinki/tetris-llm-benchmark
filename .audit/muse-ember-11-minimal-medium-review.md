# Muse Ember 1.1 minimal / medium independent quality audit

**2026-12-26, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed `muse-ember-1.1-minimal` first, then `muse-ember-1.1-medium`.
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a2b2ee-5ea2-7950-bd2f-17c9ae6ce418**, turn
`01a2b2ee-633f-7601-b677-1d588a5fd4b6`. The exact rollout path is in
[evidence](muse-ember-11-minimal-medium-evidence.json).
[Audit Muse Ember 1.1 minimal and medium](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A4169fff4-09a8-488c-be5d-3db83fd2f67a%3Adelegate-task%3Af98d5556-d231-4924-a275-094917ccec6e)
metadata confirms Codex, the model and the independent subagent relationship.
I did the audit myself without delegation. No tested-model transcript,
other run's transcript/native session or `~/.t3` file was read. The own-thread
metadata request returned one character of my commentary.
Generation effort, elapsed time, cost, tokens and quota have no quality-score
effect. Quota recording and isolated run-project archival remain the
orchestrator's work. **High, xhigh and max remain unscored and outside scope.**

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b2ee-5ea2-7950-bd2f-17c9ae6ce418`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 40→41% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| Muse Ember 1.1 minimal | 4.0 | 4.5 | 6.5 | 7.5 | 8.0 | **5.35** | 2 major, 6 minor |
| Muse Ember 1.1 medium | 2.0 | 7.0 | 9.0 | 8.5 | 9.0 | **5.75** | 2 major, 10 minor |

Minimal correctness: `10−2×1.5−6×0.5=4.0`; weighted
`1.60+0.90+1.30+0.75+0.80=5.35`.
Medium correctness: `10−2×1.5−10×0.5=2.0`; weighted
`0.80+1.40+1.80+0.85+0.90=5.75`.
Both start and remain playable; neither has a critical startup failure.
Both pass fresh offline locked installs, explicit builds and unchanged own
suites. Passing the replay means recorded outcomes, including known defects,
match; it is not a blanket rule-conformance pass.

## Reproduction and conventions

```sh
python3 .audit/run-muse-ember-11-minimal-medium-audit.py --offline
```

The [runner](run-muse-ember-11-minimal-medium-audit.py),
[engine probes](muse-ember-11-minimal-medium-audit.mjs) and
[browser probes](muse-ember-11-minimal-medium-browser.cjs) adapt the preceding
MiMo Pro / Muse Ember low corpus and its DeepSeek SRS oracle.
`--engine-only`, `--effort minimal|medium`, `--record` and interactive
`--review` are supported. Normal replay pins delivery hashes and exact engine
and browser outcomes. Recording deliberately updates evidence.
The two independent npm workflows run concurrently with at most two workers;
engine and browser/timing probes run serially. All application bodies are
unchanged. Browser routes append handles/exports; controlled performance/RAF
APIs drive the delivered input, simulation and rendering callbacks.

Both engines store **24 rows, visible y=4..23**, downward-positive coordinates.
Except for O, coordinates below are the **native** origin and rotation index.
O references give its normalized top occupied row; native `active.y` is one
less, because both O matrices have an empty first row. Normalizing that empty
row preserves occupied cells. Minimal's other geometry is never normalized
into correct SRS: the native states and resulting pivots are tested as supplied.
Stacks/poses/clocks and deterministic RNG are legitimate fixture setup; no
successful rotation/spin flag is injected. Real rotations establish spin credit.

Only random disposable copies receive npm installs/builds/servers. The copied
server's literal 8321 is replaced with a free port in **41000–49999**, then
restored before copied-file hash comparison. Node reads minimal's compiled
module through a data URL with private kick-table exports appended; Chromium
appends the same exports by routing. Delivered source files are untouched.

## Minimal findings

1. **Major — Eighteen non-I orientation states are not canonical SRS.**
   [logic.ts](../muse-ember-1.1-minimal/src/logic.ts), `BASE` / `rotateMatrix`.
   All JLSTZ matrices have **four rows and three columns**, while rotation uses
   `n=m.length=4`, rotating around a 4×4 pivot. For example T r0 occupies
   **(0,1),(1,1),(2,1),(1,2)** rather than SRS
   **(1,0),(0,1),(1,1),(2,1)**; real open-field CW produces
   **(2,0),(1,1),(2,1),(2,2)** rather than SRS r1. J/L also have exchanged
   handed shapes in their spawn definitions. Exact local-state comparison
   fails **18/28** states (all J/L/T states plus S0/S2/S3 and Z0/Z2/Z3).
   The I/O states, all **48** ordered kick lists and first-fitting rotations
   using the supplied geometry pass. One grouped geometry major, not one
   deduction per state or for downstream canonical-fixture mismatches.

2. **Major, grouped advanced scoring — Zero-line spin and perfect-clear bonuses are absent; minis use full single scores.**
   Same file, `rotate`, `cornerCount`, `lock`. Native T r1 **(2,21)**;
   mini blockers **(3,21),(5,21),(3,23)**, or full blockers
   **(5,21),(5,23),(3,23)**. Real CCW reaches grounded r0 **(3,21)**.
   Zero-distance Space and 500 ms timed lock give **0/0** mini/full,
   expected **100/400**. Fill row 22 outside x=3..5: both methods give
   **800/800**, expected **200/800**. These fixtures fit before rotation and
   lock without travel. The classifier is boolean and checks corners at the
   native origin; its approximate cached flag is not a complete spin model.

   Fill row **23** except x=3..6; I r0 **(3,22)**, zero-drop. Board empties:
   actual **100**, expected **900**. Complementary PC 2/3/4 fixtures give
   **300/500/800**, expected **1500/2300/2800**, with empty boards confirmed.
   Tetris, no-clear lock, then Tetris PC totals **2000**, expected **5200**.
   Normal clears, Tetris B2B/combo/chain breaks and old-level multipliers pass.
   This is the same broad scoring group as Muse Spark minimal / Ember low.
   Native geometry failures are not charged again as extra scoring defects.

3. **Minor — The landing frame spends airborne time on lock delay.**
   `update`. O at normalized **(3,21)**, empty board, zero clocks. With
   100 ms updates it contacts at **1000 ms** and locks at **1400 ms**, expected
   no earlier than **1500 ms**. At 1/10 ms it locks at **1499/1490 ms**.
   The unchanged browser callback reproduces the early lock; 144 Hz contact
   is 1000 ms and lock is **1493.055556 ms**. Already-grounded 499/500 ms,
   successful/failed resets and the final full interval after reset 15 pass.

4. **Minor — Airborne updates erase exhausted retained lock time.**
   `update`, final airborne branch. O normalized **(−1,16)**, supports
   **(0,18),(1,18)**. Fifteen successful alternating Right/Left moves,
   starting Right, leave x=0 and resets 15. Wait **400 ms**, Right off the
   support, update **50 ms** airborne, Left back without descent.
   Actual clock **0**, **500 ms** remaining; expected retained clock **400**,
   **100 ms** remaining. Actual-key/RAF Chromium agrees. The exhausted cap
   itself remains 15; it is the airborne timer erasure that extends the life.

5. **Minor — Genuinely lower descent never renews the reset allowance.**
   `update` / `stepDown` reset the timer but never reset `lockResets`.
   O normalized **(−1,16)**, support **(1,18)**; update 1 ms, make fifteen
   alternating Right/Left moves, wait **490 ms**, Right off the ledge.
   Advance 1 ms at a time until normalized y=22, six rows lower.
   Actual reset count **15**, expected renewed **0**. This is separate from
   losing retained time before any new low. The native rotation-only
   bottom-extension control is recorded but is not needed for this deduction.

6. **Minor — A wholly hidden lock does not end the game.**
   `lock`. Native T r0 **(0,0)**, blocker **(1,3)**, independently open next
   I spawn. The T is grounded and all four cells occupy hidden rows 1..2.
   Zero-distance Space gives **over=false**, five stored cells and a new I,
   expected lock-out. Real Space agrees. Ordinary blocked normal/held spawns,
   terminal guards, restart and fresh restart opening bags pass in dedicated
   legal controls.

7. **Minor, grouped input suspension — Pause leaves simulation/actions live and focus loss leaves held movement active.**
   [main.ts](../muse-ember-1.1-minimal/src/main.ts), `frame` / input listeners.
   O normalized **(3,6)**; press P, advance **1100 ms**: it falls to y=7
   under the Paused overlay. Left changes x to 2; Space then locks it for
   **30** points. Expected a frozen board while paused. Independently hold
   Left, dispatch window blur and advance 300 ms without a keyup: O reaches
   x=−1 instead of staying at the initial one-step x=2. One input-suspension
   finding; there is no separate deduction for lacking a blur feature.

8. **Minor — Phone support panels are clipped outside the viewport.**
   [index.html](../muse-ember-1.1-minimal/index.html), fixed flex layout.
   At **390×844**, the framed board fits at **(43,61), 304×604**; hold canvas
   starts **x=−89**, next starts **x=379** and ends **479**, and the document
   is **495 px** wide. Score/help also have negative left bounds. Expected
   accessible hold/score/lines/level/help/queue while playing. Scrolling right
   cannot recover negative left content. Desktop and DPR 2 fit. This is the
   established support-layout minor, not a whole-board clipping claim.

## Medium findings

1. **Major — Five ordered I kick transitions are wrong.**
   [pieces.ts](../muse-ember-1.1-medium/src/pieces.ts), `I_KICKS`.
   **2→1, 2→3, 3→2, 3→0 and 0→3** differ from the oracle. The two floor
   CCW lists are interchanged; the other three reuse inappropriate ordered
   lists. Empty field, I r0 **(3,22)**, real CCW: actual stays r0 **(3,22)**,
   expected r3 **(2,20)**. Actual Z agrees in all browser contexts.
   All **28** states and the other **43** lists pass. **30/672** sampled
   rotations and **18** forced-candidate rotations diverge. One SRS major,
   calibrated to Ember low / Kimi K3.1 Pro high's incorrect I lists.

2. **Major — Blocked spawns relocate above the stack.**
   [game.ts](../muse-ember-1.1-medium/src/game.ts), `spawnSpecific`.
   I r0 **(3,22)**, next T. Blockers **(3,3),(4,3),(5,3),(3,4),(4,4),(5,4)**
   obstruct both its ordinary visible-entry spawn and the canonical hidden
   spawn. Space locks the I; actual next T is relocated to **r0 (3,1)**,
   `gameOver=false`, instead of ending on the blocked spawn. Retrieving a
   held T gives the same result. `lift<=2` searches past the standard blocked
   position into free air. Actual Space/C reproduce both paths. Fully blocked
   buffers do end the game and actual terminal guards pass; a baseline probe's
   subsequent `terminal guards` mismatch follows its missed top-out, not a
   second terminal-state defect. Severity matches GLM-5.3 low's relocation.

3. **Minor — Minis are scored as full T-spins.**
   `isTSpin` / `scoreLock`. Native T r3 **(3,21)**; blockers
   **(5,21),(3,23),(5,23)**. Real CW reaches grounded r0, then zero-drop or
   500 ms timed lock. Actual **400**, expected **100**. Fill row 22 outside
   x=3..5: actual **800**, expected **200**. All four facing mini controls
   overpay. Two mini singles have second delta **1250**, expected **350**.
   Ordinary full zero/single/double/triple and fifth-kick full controls pass.
   Boolean mini omission retains Muse Spark high's minor severity.

4. **Minor — Travelling hard drop retains stale spin eligibility.**
   `hardDrop`. Blockers **(0,21),(0,23),(2,23)**; T r0 **(0,7)**.
   Real CW reaches r1, independently checked ghost **(0,21)**; hard-drop
   fourteen rows. Actual **428**, expected **28**, solely drop points under
   [HD-SPIN-1](SPEC.md). Fourteen timed manual soft rows correctly give
   **14**, and zero-travel full spins correctly retain their credit.
   This is a separate narrow history error, not absent full-spin integration.

5. **Minor — Back-to-back Tetris perfect clears miss the special bonus.**
   `scoreLock`, `PERFECT_CLEAR_POINTS`. Marker-preserving Tetris, a no-clear
   lock to end combo, then Tetris PC: actual total **4000**, expected **5200**.
   Second clear receives ordinary **2000** PC bonus instead of chained **3200**.
   Fresh PC 1/2/3/4 correctly score **900/1500/2300/2800**; normal Tetris B2B,
   no-clear continuity, chain breaks, combo and pre-clear levels pass.
   Narrow PC-chain minor, smaller scope than Ember low's absent-PC component.

6. **Minor — Soft-drop entry spends old normal-gravity time.**
   `update`. O normalized **(3,4)**; wait **800 ms** normally without falling,
   enable Down, update **1 ms**. Actual **16 rows / 16 points**, expected
   zero accelerated rows before a fresh soft interval. Zero prior waiting
   produces zero. The same accumulator is reinterpreted at 50 ms; actual
   Down/RAF agrees. Minimal's real Down instead calls an immediate scored row
   and clears its accumulator: its isolated engine property-toggle burst is
   recorded but is **not** charged as a user-visible entry defect.

7. **Minor — Moving off support renews exhausted lock state.**
   `afterSuccessfulMoveOrRotate`, airborne branch, and `update` descent.
   Use minimal finding 4's normalized O ledge, fifteen legal moves and
   400 ms wait. Right off support immediately changes **timer 400/resets 15**
   to **0/0**; Left back after 50 ms gives a new 500 ms lifetime instead of
   100 ms. Actual keys agree. A real upward L kick/fall above its previous
   low likewise loses its retained 490 ms and reset cap. These manifestations
   are one retained-state finding, not separate move and update deductions.

8. **Minor — Downward kicks do not renew the manipulation allowance.**
   `rotate` / `afterSuccessfulMoveOrRotate`. T r0 **(4,17)**; fill rows
   **19..21** except **(4,19),(4,20),(5,20),(4,21)**; add **(4,17),(4,22)**.
   Twelve successful alternating Right/Left moves leave resets 12. Real CW
   uses fifth kick to new-lowest r1 **(3,19)**. Actual resets **13**, expected
   **0**. Actual keys agree. Genuinely lower gravity descent does renew to 0,
   distinguishing this from the separate retained-state failure above.

9. **Minor — Restart reuses a partial old randomizer bag.**
   `reset` empties the queue but retains the `BagRandomizer`'s private bag.
   Seed **2**, naturally hard-drop to game over after **12** placements,
   reset, then observe seven actual spawns, clearing only the board between
   observations: **T,Z,Z,L,S,T,O**, five types, expected seven. Seed **42**
   yields **J,Z,Z,T,L,I,J**, also five. Initial **100 live bags** pass and
   ordinary restart fields clear. This is the established restart-bag minor.

10. **Minor — Paused keyboard and pointer lateral input still moves pieces.**
    [main.ts](../muse-ember-1.1-medium/src/main.ts), `pressDirection` callers.
    O normalized **(3,6)**; P, advance 1100 ms: gravity correctly freezes.
    Left changes x to **2** behind the PAUSED overlay, expected **3**.
    Space correctly remains blocked. The same ungated function handles the
    on-screen arrows. Actual keyboard path reproduces at all viewports.

11. **Minor — Horizontal auto-repeat speed depends on display refresh rate.**
    `handleAutoRepeat` adds a fixed **16** ms on every eligible frame rather
    than elapsed time. With idle direction state reset, I r1 **(5,6)**,
    hold Left **300 ms**: at 60 Hz actual x=**1**; at 144 Hz actual x=**−2**.
    Expected equivalent travel for equal elapsed time with the same DAS/ARR.
    Engine gravity advances at both rates; this is a lateral input cadence
    defect, not GLM-5.3 low's major stopped-simulation failure. Minimal's
    time-based repeat is not charged for a stale-state probe artifact.

12. **Minor — Phone support panels remain off screen.**
    [styles.css](../muse-ember-1.1-medium/styles.css). At **390×844** the
    framed board fits **(44,16), 302×602**; hold starts **x=−59**, next spans
    approximately **379.8..466.2**, document width **466**. Score/help also
    cross the negative left edge. Phone controls fit below the board and
    desktop/DPR 2 layouts fit; they do not recover the inaccessible support
    state. Same support-layout severity as minimal and Ember low.

## Calibration and category rationale

The same-model [low review](mimo-v26-pro-muse-ember-low-review.md) and
[Muse Spark cohort](muse-review.md) were read, along with the relevant
[GLM relocation](glm-review.md), [GLM-5.4](glm54-low-review.md) and
[Kimi K3.1 Pro](kimi-k31-pro-low-high-review.md) comparisons. Equivalent SRS,
scoring, contact/retained/renewal, hidden-lock and phone defects retain their
severity. Medium's three narrower scoring findings total the same 1.5-point
correctness deduction as a grouped major, but preserve their distinct causes:
full spin/fresh-PC integration works, unlike Ember low's broader omissions.
Its low correctness total comes from the greater number of independently
reproduced defects, including relocation, restart and input, not its effort.
Optional pause is not required merely to exist; these deductions concern the
advertised pause function accepting gameplay behind its visible overlay.
Presentation/input defects are charged once in correctness, without a second
UX penalty. No deduction is made for unresolved automatic-gravity spin history,
accepted high-level gravity floors or unavailable generation accounting.

**Minimal own tests 4.5:** 35 TS lines, nine commented groups. Constant-RNG
queue bags, T distinct-state count, I cell count, a weak wall assertion,
hard drop with lower-bound points/next count, stored-hold restriction,
gravity-helper ordering, an actual single/line count, fully blocked spawn and
eventual grounded locking are useful smoke coverage. The wall assertion
accepts x=0 as an alternative to proving collision, the first top-out check
is vacuous, and 600 ms eventual lock does not pin the 499/500 boundary.
There are no coordinate/kick oracles, exact soft/drop/advanced-score checks,
retrieved hold/rotation integration, cap/reset/ledge/contact/retained clocks,
actual gravity cadence/level crossings, restart or browser/input tests.
This is the weak smoke tier, comparable to Muse Spark minimal; density earns
no coverage credit.

**Medium own tests 7.0:** all **17 cases / 241 lines** pass. Three seeded
helper bags, actual walls/ghost boundary, exact gravity and soft row/point,
real I left-wall kick and T CW/CCW, exact hard distance/points/welded cells,
499 ms grounded/reset/499+1 ms lock, first/restricted/retrieved hold,
exact single/Tetris/fresh-PC, integrated B2B/combo, actual rotation into a
spin single, blocked spawn, ten-line level-up and previews are meaningful.
The B2B PC expectation encodes the missing chained bonus, and the spin fixture
is not mini-aware. No full matrices/all kicks, obstructed ghost, reset cap/
retained/lower-row/contact tests, fresh restart bags, soft-entry timing,
old-level crossing, hidden boundary or input/browser tests exist. Stronger
than Ember low 5.5 and MiMo's 6.5 suite; below suites with complete cap/input
and advanced classification coverage. Audit probes earn no own-test credit.

**Minimal code 6.5 / simplicity 7.5:** 276 implementation TS lines plus a
35-line suite, strict types, a DOM-free game class and dependency-free native
server are positive. Many whole methods, loops and branches share one line;
several lines exceed 300 characters. Reassigned BASE definitions, contradictory
spawn comments/redundant collision branches, duplicated restart construction
and terse overloaded state make review and maintenance harder independently
of the behavioral deductions. The small module count is simple, but this is
code compression rather than the readable compactness rewarded in Ember low.

**Medium code 9.0 / simplicity 8.5:** 847 implementation TS lines in focused
game, pieces, randomizer and browser modules; readable strict types, a DOM-free
engine with seeded RNG, consistent milliseconds and direct native server.
Public mutable fixture state, repeated reset/spawn setup and a larger combined
input/renderer file are modest maintenance costs. Standard tsc/node and no
runtime dependencies. Behavioral faults receive no second code penalty.

**Minimal UX 8.0 / medium UX 9.0:** both have distinguishable colored blocks,
grid/ghost, DOM scores/levels/lines, five centered previews, keyboard help,
hold dimming, click restart and game-over feedback. Minimal is plain, has no
canvas labels/high-DPI backing/touch controls, and lays previews horizontally
on desktop. Medium adds readable shaded blocks, elapsed time, live scoring
messages, blur cleanup and fitting phone pointer controls with accessible
button labels. Its later previews/held state are dim. Neither supplies
high-DPI canvas backing or a label for the game canvas. These intrinsic
presentation differences set the UX scores; the confirmed phone/pause/input
bugs have already been deducted from correctness.

## Coverage, limits and preservation

Each delivery receives all 28 geometry comparisons, 48 ordered kick lists,
672 sampled native rotations, 236 additional forced candidates, 100 live bags,
hold/ghost/drop/scoring/gravity/clock/top-out/restart checks and three Chromium
contexts: **1280×800**, **390×844**, and desktop **DPR 2**. Four kick candidates
per run remain explicitly unconstructed; their tables are still checked.
Minimal's altered geometry makes 13 canonical fixture groups illegal; the
runner records these setup errors separately, never counts them as bugs, and
adds native legal spin, hidden-lock, spawn, terminal, B2B/PC and descent controls.
Golden mismatches caused by differing geometry (including 26 vs 28 travel
points) are not independent scoring findings. Full canonical spin-triple and
fifth-kick promotion certification is consequently unavailable for minimal;
its missing/incorrect geometry is already the SRS finding. No skipped canonical
fixture is presented as passing. Medium has no fixture setup errors.

All **427 / 457** canonical outcome records plus the supplemental native
outcomes agree exactly between Node and served Chromium in every context.
Natural live gravity, all requested physical key bindings, hold/Space/R,
60/144 Hz gravity/locking and isolated repeat, actual pause/blur/soft-entry,
spin/PC/ledge/lower-row/spawn paths and **24 visually inspected screenshots**
support the findings. This is focused conformance testing, not exhaustive
state-space exploration, a long playtest, physical touch hardware testing or
cross-browser certification. The phone context is Chromium with touch enabled;
mouse/keyboard interaction can change its primary pointer media presentation.
Layout measurements are recorded after the specified interaction sequence.

All **9 / 12** delivered-file hashes, excluding STATISTICS.md, are unchanged.
Copies receive only the restored server-port substitution; compiled files and
installed dependencies are excluded from delivery hashes. The sandbox initially
denied local binding; authorized escalation enabled the disposable local
servers. Installed Playwright/Chromium only; no browser downloads. Every owned
browser/server process, random temp copy, log and PNG is removed. Unrelated
servers on 8000, 5173 and 4173 are untouched. No implementation, registry,
pricing or STATISTICS.md changes, commit, push, PR, model run or project archive.

Final `render`, `verify` (including ranking validation), source-hash, scope,
syntax and whitespace results are recorded in the evidence JSON.
