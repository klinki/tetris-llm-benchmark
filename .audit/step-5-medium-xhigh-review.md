# Step 5 medium and xhigh independent quality audit

**2026-12-30, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, T3 Code / Codex.**
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a2c8d6-82dd-7560-8a68-c46601fdcec1`**, turn
`01a2c8d6-85c0-7c91-9411-ce75c645cbef`.
The [evidence](step-5-medium-xhigh-evidence.json) records the exact own rollout
path. My own [review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aeff350b0-3d41-41bc-9762-050ad39d0876%3Adelegate-task%3Ad29dccc3-7563-41c1-a811-b4fb9e18b587)
metadata confirms Codex, the model and the independent subagent relationship.
That metadata request returned at most one character of my own latest message.
I did this audit myself, without delegation. No tested-model transcript,
other-run transcript or `~/.t3` file was read. Effort, generation time, tokens,
cost and quota do not affect these quality scores. Reviewer quota recording,
`audit-record` and isolated run-project archival remain parent work.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2c8d6-82dd-7560-8a68-c46601fdcec1`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 67→68% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| `step-5-medium` | 5.0 | 5.5 | 9.0 | 9.0 | 8.5 | **6.65** | 1 major, 7 minor |
| `step-5-xhigh` | 4.5 | 6.0 | 9.0 | 9.0 | 8.5 | **6.55** | 2 major, 5 minor |

Medium correctness: `10−1.5−7×0.5=5.0`; weighted
`5×.40+5.5×.20+9×.20+9×.10+8.5×.10=6.65`.
Xhigh correctness: `10−2×1.5−5×0.5=4.5`; weighted
`4.5×.40+6×.20+9×.20+9×.10+8.5×.10=6.55`.
There is no startup critical: both delivered games load and play.
Fresh locked offline installation, explicit build, and **12/12 medium /
15/15 xhigh unchanged own tests pass**. Audit replay reproduces defects as
well as conforming cases; it does not mean every rule passes.

All delivered files were inspected: medium has 666 TypeScript lines,
151 test lines and 122 CSS lines; xhigh has 1011 TypeScript lines,
224 test lines and 316 CSS lines. Medium serves copied HTML/CSS and emitted
modules from dist; xhigh serves its root and loads dist/main.js. Both workflows
work as delivered. **All 27 delivered-file hashes excluding STATISTICS.md
remain unchanged** (13 medium, 14 xhigh). No implementation, own test, registry,
pricing or statistics file was edited.

## Method and coordinates

Coordinates use visible x=0..9/y=0..19, canonical SRS origins and downward
positive y. The delivered cropped O origin is canonical x plus 1. Fixtures
initialize legal stack, pose and clocks only. Native actions supply rotation
history, selected kicks, movement, locking and score. Expected cell sets and
ordered kick offsets are the independent December DeepSeek audit oracle,
reused through the max probes, never the delivered tables or helpers.
Expected gravity is `1000×(0.8−(level−1)×0.007)^(level−1)` ms/row.
The common rule fixtures explicitly start at level 1 so medium's level-zero
bug cannot mask or create other findings. Separate natural constructor,
first-row, first-clear, browser play, game-over and R records retain each
implementation's delivered starting state.

## Step 5 medium findings

1. **Major — Advanced scoring is broadly incomplete.**
   [game.ts](../step-5-medium/src/game.ts), lockPiece/isTSpin.
   At level 1, independently build perfect clears of 1/2/3/4 rows; actual
   **100/300/500/800**, expected **900/1500/2300/2800**. Boards are empty
   afterward, so the missing bonus is isolated from compaction.

   Full pocket: blockers (5,17),(3,17),(3,19); T r3 (3,17), genuine CW
   to r0. Zero-travel hard drop scores **0**, expected **400**; adding row 18
   at x=0,1,2,6,7,8,9 gives **400**, expected **800**. Genuine full doubles
   and triples give **800/1200**, expected **1200/1600**. Mini pocket:
   blockers (5,17),(3,19),(5,19), with the same optional row 18; actual
   **0/400**, expected **100/200**. Hard, timed, direct internal lock and
   failed-soft-then-timed routes agree. All four mini facings are covered.
   A genuine fifth-test promoted full spin also gets zero. There is only a
   Boolean T-spin detector and the line table is shifted by one tier.
   These related omissions form one broad scoring major, as in Step 5 low/high;
   no separate mini, zero-spin or chained-PC deduction is added. Normal
   100/300/500/800, ordinary B2B, combos and successful soft/travelling-drop
   cancellation work once level is explicitly 1.

2. **Minor — Natural games start at level 0 and lose the first clear award.**
   Same file, restart. A fresh seed-42 constructor has level **0**, and R after
   a genuine blocked spawn returns to **0**. The first automatic row takes
   **1240 ms**, expected **1000 ms** at starting level 1. In that natural
   new game, build row 19 except x=4, retain a marker at (0,0), and place I
   r1 (2,16), then zero-drop: score **0**, expected **100**; lines become 1
   and only then level becomes 1. This is separate from finding 1: the
   exact same ordinary fixture scores 100 at level 1, and later pre-clear
   level crossings pass. The defect affects initialization and the first
   award, rather than the whole subsequent gravity progression, so it is a minor.

3. **Minor — Hold is unrestricted between locks.**
   Same file, holdPiece/spawn. Fresh seed 42 starts J with S next. C stores
   J and activates S. Another C immediately activates J and stores S, without
   a lock. Expected second C is inert, retaining S active/J held. Real browser
   C reproduces the unrestricted swap. Every swap restores spawn pose and
   clocks. Basic exchange and queue consumption work; the absent restriction
   is one hold-rule minor, rather than a missing-hold major. The own test
   named “once per piece” explicitly asserts this illegal second exchange.

4. **Minor — Landing callbacks spend airborne time on lock delay.**
   Same file, tick. Level-1 O r0 (3,17), empty board, 100 ms updates:
   contact occurs at **1000 ms**, but welding occurs at **1400 ms**, expected
   **1500 ms**. Advance 990 ms in small frames, then 16/483/1 ms: lockTimer
   is 16 at 1006 ms, 499 at 1489 ms, and the four cells weld at **1490 ms**.
   The landing callback charges all its delta to contact. Already-grounded
   499/500 ms, successful/failed resets and the ordinary 15/16 reset cap pass.
   Same contact-time minor as Step 5 low/default, without default's extra
   landing-reset consumption: medium's falling step does not spend a reset.

5. **Minor — Airborne updates erase retained lock time after exhaustion.**
   Same file, tick/stepDown. O r0 (−1,12), supports (0,14),(1,14), 15
   alternating Right/Left moves starting Right; wait **400 ms**, Right off
   support, wait **50 ms** airborne, Left back. Actual remaining delay **500 ms**,
   expected **100 ms**. The allowance remains 15; tick's airborne branch erased
   the used clock. L r1 (2,13), supports (5,14),(6,15),(4,16), update 1 ms,
   15 alternating moves, wait 490 ms, real CCW: L r0 (3,11) initially retains
   490, then the next airborne update resets it. Recontact at y=12, above
   the old lowest origin y=13, leaves 1 ms spent and **499 ms remaining**,
   expected only **10 ms**. This is the established retained-clock minor.

6. **Minor — Reset allowance has the wrong scope.**
   Same file, resetLock/move/rotate/stepDown. Start airborne O r0 (3,0),
   make 15 alternating legal moves, manually soft-drop to the floor, wait
   490 ms and make a successful Left. Actual reset count was already 15 in
   the air, remains 15 at contact, and locking follows in **10 ms** rather
   than the renewed **500 ms**. Separately, O r0 (−1,12), support (1,14):
   exhaust 15 grounded moves, wait 490 ms, Right off the ledge, let gravity
   reach y=18. Actual resets still **15**, expected renewed **0**. Wait
   400 ms, Left, then 100 ms: the piece welds instead of getting a fresh delay.
   A real downward fifth-test T kick from r0 (4,13), with rows 15..17
   filled except (4,15),(4,16),(5,16),(4,17), plus (4,13),(4,18), reaches
   r1 (3,15) after 12 alternating moves with resets **13**, expected **0**.
   Airborne consumption/lower-row renewal are grouped as one budget-scope
   minor. This requires a separate fix from retaining used lock time.

7. **Minor, grouped hidden boundary — A reachable partial lock loses cells
   and ends the game too soon.** Same file, lockPiece.
   Spawn I using the normal incoming queue/hold path at r0 (3,−1). Add
   supports **(2,1),(0,1),(3,1)**, three legal Left taps and genuine CW.
   The fifth SRS test reaches grounded I r1 **(1,−3)**, occupying x=3 at
   y=−3,−2,−1,0. Set next to O, whose spawn is independently open, and
   zero-drop. Actual **game over**, **4 stored cells** (three supports and
   one visible I); expected continued play and **7** total cells. All three
   hidden I cells are discarded. The T r1 (6,−1) boundary control similarly
   stores 5 rather than 6. Whole-hidden lock-out, ordinary/held/retrieved
   blocked spawns and terminal guards pass. Same partial-loss/premature-end
   group as Step 5 low/max; no spawn-row deduction is added.

8. **Minor — Next previews stretch square minos.**
   [style.css](../step-5-medium/style.css), canvas/next-piece sizing.
   At 1280×800, later **180×110** next canvases display at **168×62** CSS
   pixels. Their x/y scale ratio is **1.656**, so a square O preview and the
   minos in every later piece become wide rectangles. First next displays
   168×80 (ratio 1.283). At 390×844, first/later previews display 79×44 /
   79×36 (ratios 1.097 / 1.341). The screenshots visibly agree. Board and
   hold scale uniformly. This matches the single preview-scaling minor in
   GPT-6.1 Sol / GPT-5.6 Sol reviews. The phone's first three next pieces
   are a valid contiguous prefix; hiding the final two earns no extra finding.

## Step 5 xhigh findings

1. **Major — Four JLSTZ transitions invert vertical kick offsets.**
   [pieces.ts](../step-5-xhigh/src/pieces.ts), JLSTZ_KICKS.
   All **28 shape states** are canonical, including O and I. However,
   transitions **0→3, 2→3, 3→2, 3→0** give the wrong signs to nonzero y
   offsets: **20 of 48** ordered non-O kick lists fail. I's lists pass.
   Actual outcomes differ in **66 of 672** sampled legal rotations and
   **58 of 236** constructed candidate fixtures. Concrete witness:
   J r0 **(0,5)**, blockers **(1,5),(1,7)**, genuine CCW. Expected the
   third test to produce J r3 **(1,4)**; actual J r3 **(1,6)**, the opposite
   vertical direction. This is a required-SRS major, matching Step 5 low's
   wrong-kick severity; no separate shape/spawn finding is charged.

2. **Major — Spin recognition and awards fail across the scoring path.**
   [game.ts](../step-5-xhigh/src/game.ts), detectTSpin/clearPoints/lockPiece.
   Use medium finding 1's full/mini pockets and genuine rotation. Full
   zero-line **400** is correct, but full single/double/triple score
   **100/300/500**, expected **800/1200/1600**. lockPiece emits tspin-single/
   double/triple kinds, while clearPoints handles only bare tspin and mini;
   named line spins fall into ordinary scoring. An ordinary zero-line mini
   gets **400**, expected **100**; its single gets **100**, expected **200**.
   The mini condition selects the fifth test rather than ordinary mini
   facings. T r1 (3,17), blockers (4,15),(6,15),(6,17),(3,18),(6,18),(3,16),
   real CW uses the fifth test to r2 (4,15); actual **100**, expected promoted
   full **400**. Hard, timed, direct and blocked-soft-then-timed routes agree.

   For HD-SPIN-1, T r0 (0,3), blockers (0,17),(0,19),(2,19), genuine CW
   then 14-row hard drop: actual **428**, expected only **28** drop points.
   Hard drop retains the rotation marker despite travel; successful manual
   soft drop cancels it and gives the correct 14. A single-clearing travel
   fixture scores 128 correctly only because the wrong ordinary spin table
   masks the stale history; it is not evidence that recognition is correct.
   All these related spin failures form one broad major, as in Step 5
   low/high, rather than separate recognition/mini/table deductions. Perfect
   clears are present here; their narrow chained bonus is finding 4.

3. **Minor — Crossing a level uses the new score multiplier.**
   Same file, lockPiece. Nine lines/level 1, independently build a non-perfect
   single, zero-drop: actual **200**, expected **100**, then enter level 2.
   At 19 lines/level 2 actual **300**, expected **200**, then enter level 3.
   The level assignment precedes multiplying base/combo/PC awards. Non-crossing
   levels, ten-line thresholds and normal clear bases work. Medium passes
   this exact fixture; this is one multiplier-order minor.

4. **Minor — Back-to-back four-line perfect clears miss 1200 points.**
   Same file, perfectClearPoints. Fill rows 16..19 except x=5, vertical I
   r1 (3,16), marker (0,9), zero-drop: **800**. Rebuild the same well with
   no marker in the same game and zero-drop. Actual second award **3250**,
   expected **4450**: 1200 B2B Tetris + 50 combo + **3200** B2B PC bonus.
   Total **4050**, expected **5250**. Inserting a no-clear lock instead gives
   **4000** rather than **5200**. Fresh PC tiers 900/1500/2300/2800,
   ordinary B2B continuity/break and combo arithmetic pass. Same narrow
   chained-PC minor as Step 5 default/max and GLM-5.4 low.

5. **Minor — Leaving support erases an exhausted retained clock.**
   Same file, tick. Repeat medium finding 5's exact ledge sequence: remaining
   delay **500 ms**, expected **100 ms**. The upward L sequence reaches
   r0 (3,11), initially retaining 490; one airborne tick erases it, then
   recontact at y=12 grants **500 ms**, expected **10 ms**. No new low or
   available reset justifies erasure. Ordinary grounded boundaries and caps
   work; this is the same retained-clock minor, without a landing-frame defect.

6. **Minor — Reset allowance is consumed airborne and not renewed lower.**
   Same file, resetLockDelay/softDrop/tick. Repeat medium finding 6's exact
   airborne-15/soft-descent/490 ms/move fixture: remaining **10 ms**, expected
   **500 ms**. A ledge descent leaves resets **15**, and a genuine new-low
   downward T kick after 12 moves leaves **13**, both expected **0**.
   The subsequent successful floor move cannot extend the delay. These
   budget-scope errors are grouped once, separately from finding 5's clock.

7. **Minor, grouped hidden boundary — A reachable partial lock discards the
   incoming piece and ends play.** Same file, lockPiece.
   Repeat medium finding 7's natural I spawn, supports, three Left taps and
   CW. Its I kicks are correct and reach the same grounded r1 **(1,−3)**.
   Next O is independently open. Space gives **game over**, **3** stored
   cells, expected continued play with **7**. The loop returns on the first
   negative-y I mino, so it writes none of that piece, including the visible
   mino. The separate partly hidden T control also ends with only its two
   support cells. Whole-hidden lock-out and blocked ordinary/held/retrieved
   spawns pass. This is one partial-boundary group, not multiple deductions
   for each missing mino. The inherited max probe's old natural-T sequence
   is deliberately replaced: xhigh's lower T spawn would not reach that pose.

## Calibration and category rationale

[Step 5 default](step-5-default-review.md) 7.05,
[max](step-5-max-review.md) 6.80, [low/high](step-5-low-high-review.md) 4.45/4.55,
and [GLM-5.4 max](glm54-max-review.md) 7.60 / [low](glm54-low-review.md) 7.25
anchor severity and scores. These runs have working delivered startup, unlike
low/high. Xhigh's 20 wrong kick lists merit the same required-SRS major as
low/max's geometry faults. Broadly missing/wrong spin awards merit a major,
rather than the narrow mini arithmetic minor in default/max. Medium's absent
PC bonuses belong to its broad scoring group; xhigh's one chained-PC branch
remains a separate narrow minor because its fresh PC tiers work. Retained
clocks and reset-budget scope need independent repairs and follow prior
separate deductions. New airborne-consumption witnesses are grouped with
lower renewal, without an extra penalty. Partial cell loss and premature end
are one boundary group per run. Each defect is charged once.

**Own tests, medium 5.5:** 12 deterministic cases / 151 lines. Six actual
seven-piece bags, seed reproducibility, start/queue/board, both O walls,
28 four-cell counts/rotation-number helpers, a real I floor kick success,
empty O ghost with two welded cells checked, a level-3 Tetris with level/empty
board/label and a lower-bound score, first and repeated hold swaps, eventual
gravity/pause, one blocked spawn/restart status and exact one-row soft movement/
point are useful. The hold case endorses the missing restriction. Hard points
are merely positive, the clear score is >=2400, the named lock-delay case
never pins contact/lock boundaries, and state counts do not verify geometry.
There is no exact kick displacement, CCW outcome, obstructed ghost, four-cell
weld, 500 ms/reset/ledge test, exact ordinary clear score, B2B/combo/PC/spin,
real level curve/crossing, full restart state, hidden lock-out or browser check.
This is the narrow 5.5 tier; audit probes earn no own-test credit.

**Own tests, xhigh 6.0:** 15 deterministic cases / 224 lines. Ten live bags,
walls/real T CW and CCW reversal, one I CCW wall kick with exact x, empty O
ghost/soft/hard exact distance and points/two welded cells, restricted/post-lock
held retrieval, exact grounded 499/500 ms, exact normal Tetris, two real
Tetrises with exact combo/B2B total, no-clear B2B continuity, line threshold,
exact double PC, blocked spawn/reset, actual paused action guards and real
rotated spin kind/line count are meaningful. Its spin test never asserts the
points and therefore misses the major fallthrough error. Gravity only checks
helper ordering/floor, and level crossing never checks its award. Missing are
an independent full geometry/kick oracle, failed rotations, obstructed ghost,
full weld, manipulation budget/ledge/landing clocks, exact ordinary 1/2/3
scores/marker compaction, mini/full point tables, chained PCs, old-level
multiplication, soft entry/release, hidden boundaries and browser inputs.
This exceeds medium's smoke coverage but is below default/max's 6.5 coverage.

**Code 9.0 / simplicity 9.0 for both:** readable strict TypeScript, DOM-free
class engines, deterministic randomness, focused piece modules, small direct
helpers, conventional tsc/Node server and no runtime dependencies. Xhigh also
separates renderer/types and enables noUncheckedIndexedAccess. Medium's direct
entry combines rendering and controls without elaborate machinery; its tiny
asset-copy build step has a clear purpose. Public mutable state, dead grounded/
GameEvents declarations in medium and an unused SOFT_DROP_MS constant in xhigh
are modest maintenance limitations, not a reason to double-charge rule bugs.
The delivery size remains proportionate and readable; brevity is not used as
a substitute for correctness or testing. No measured performance defect was found.

**Browser UX 8.5 for both:** clear colored minos, visible grid/ghost, labeled
canvases, useful HUD/next/hold, status/pause/game-over presentation, all required
key aliases and blur/visibility input cleanup help play. Both implement held
keyboard movement and Down repetition, suppress discrete host-repeat actions,
and have pointer controls. Medium includes saved best and an optional disabled
sound toggle; xhigh uses DPR-aware canvases. No sound was enabled or captured.
At 390×844, medium's 239×478 well and touch controls fit beside hold/stats/
three valid next previews; xhigh's 284×568 well fits, with hold/stats, five next
previews and working touch buttons accessible by ordinary scrolling. Xhigh's
controls are at about y=1141 and its document is 1281 px tall. No horizontal
clipping or missing next piece was established. Medium's preview distortion
is deducted only in correctness. Ordinary scrolling, lack of optional audio
and cropped spawn rows receive no additional deduction.

## Coverage, evidence and reproduction

[Runner](run-step-5-medium-xhigh-audit.py),
[engine probes](step-5-medium-xhigh-audit.mjs),
[browser support](step-5-medium-xhigh-browser.cjs),
[evidence](step-5-medium-xhigh-evidence.json).

```sh
python3 .audit/run-step-5-medium-xhigh-audit.py --offline --engine-only
# Full interactive shared preview route: prints random copy/ports/stage.json.
python3 .audit/run-step-5-medium-xhigh-audit.py --offline --shared-preview
# After a recorded preview failure, explicit installed-browser fallback:
python3 .audit/run-step-5-medium-xhigh-audit.py --offline --playwright-fallback --review
```

The shared route serves audit-payload.js only in temporary copies. Evaluate
that script, stop scheduling RAF, initialize __now/performance.now, then run
__browserRun('medium'/'xhigh') at both sizes; save the structured results to
the printed staging directory's browser.json before continuing the runner.
The supplied browser support implements the complete explicit fallback and
reads its random ports from stage.json. No dependency or browser is downloaded.
Do not use --record for ordinary replay; it is reserved for a new evidence record.

Each run has **534 deterministic engine checks**, including 28 exact states,
48 full ordered kick lists, 672 actual sampled rotations, 236 independently
constructed candidate rotations and 100 actual bags. Four static T candidate
fixtures could not be independently isolated; they remain explicitly listed
as unconstructed, with their full ordered tables still checked. Coverage also
includes required spawn centering/states, hold restrictions/retrieval, all seven
obstructed ghosts/drop points/welds, adjacent/nonadjacent compaction, grounded
499/500 and 15/16 caps, landing phases, airborne/return/new-low clocks, fresh
replacement clocks, normal 1–4/PC 1–4, old-level crossings, full/mini/fifth-kick/
all-facing spins through every implemented lock route, B2B/combo/no-clear/break,
travelling/manual-soft cancellation, blocked ordinary/held/retrieved spawns,
wholly/partly hidden and naturally reachable I locks, terminal guards and
natural game-over/restart bags. Natural constructor and first-clear evidence
is separate from level-1 fixtures.

Actual falling is measured at **every level 1–20** against the independent
formula, including first/multiple-row boundaries and actual delivered RAF
at 60 Hz. Both follow the formula through level 13; both impose a roughly
16.67 ms terminal floor at levels 14–20. Uncapped expected and actual values
are explicit. That terminal-floor policy is recorded without a new deduction,
consistent with default/max/Astra calibration; xhigh's differing spawn y and
automatic-gravity cancellation policy also receive no new finding. Soft
entry at both fresh and 800 ms phases, release, blur, required key aliases,
hold/Space/R, pause freeze and phone pointer Left are exercised through the
unchanged browser handlers. Dispatched-event fixture results are identified
separately from Playwright's trusted real key and pointer actions.

The 534-check Node digests exactly match served Chromium in the T3 shared
preview at **1280×800 / 390×844**, DPR 2, Chrome 152. Two preview screenshot
requests timed out after 10000 ms, so the installed Playwright 1.64.0 /
Chromium 156 fallback captured images, repeated the same digests, checked real
keys/touch/restart and observed no page errors or failed application assets.
Natural play was observed in both routes; no rule bodies were changed. A
corrected audit-only top-out fixture leaves side holes, preventing the fixture's
rows from clearing before spawn; its genuine game-over/R results are the
recorded final browser results. Initial full-row diagnostic screenshots were
superseded and are not used as game-over evidence.

Fourteen final screenshots are hashed; **12 were opened and visually inspected**:
four play, four genuine game-over, two desktop initial, and two scrolled phone
images. Two additional phone initial images are hashed only. All owned random
copies, two local servers, browser contexts, temporary logs and PNGs were
removed; both shared preview tabs were closed. Hash assertions cover original
and copied delivery; only copied emitted JS receives observation handles.
Registry, pricing and all per-run STATISTICS.md files are preserved. Root
STATISTICS.md does not exist in this checkout. This remains focused testing,
not an exhaustive state-space, endurance or physical-touch certification.
