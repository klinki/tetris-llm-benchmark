# MiMo-V2.6-Pro default / Muse Ember 1.1 low independent audit

**2026-12-26, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed `mimo-v2.6-pro-default` first, then `muse-ember-1.1-low`.
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model=gpt-6.1-sol, effort=xhigh**; native session
**01a2b207-9857-7d51-b4e7-a562bf551a27**, turn
`01a2b207-99f5-7793-9748-6ca4c6f49e6f`. Exact rollout path is recorded in
[evidence](mimo-v26-pro-muse-ember-low-evidence.json).
[Audit MiMo-V2.6-Pro and Muse Ember 1.1 low](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A94907a3d-8e94-4e43-8101-1588dc475f8f%3Adelegate-task%3Amimo-pro-muse-ember-review-1)
metadata confirms Codex, the model and the independent subagent relationship.
I did the audit myself, without delegation. No tested-model transcript,
other run's transcript/native session or `~/.t3` file was read. The own-thread
metadata read returned one character of my commentary. Generation model effort,
elapsed time, tokens, cost and quota have no quality-score effect. Reviewer
quota recording and isolated run-project archival remain the orchestrator's work.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b207-9857-7d51-b4e7-a562bf551a27`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 32→33% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| MiMo-V2.6-Pro default | 5.5 | 6.5 | 9.0 | 8.5 | 8.0 | **6.95** | 9 minor |
| Muse Ember 1.1 low | 5.0 | 5.5 | 9.0 | 9.0 | 8.5 | **6.65** | 2 major, 4 minor |

MiMo correctness `10−9×0.5=5.5`; weighted
`2.20+1.30+1.80+0.85+0.80=6.95`.
Muse correctness `10−2×1.5−4×0.5=5.0`; weighted
`2.00+1.10+1.80+0.90+0.85=6.65`.
Both pass fresh locked installs, explicit builds, unchanged own tests
(**21/21** and **16/16**) and desktop/phone Chromium startup.
Successful replay reproduces recorded outcomes, including known defects;
it does not mean every rule conforms.

## Reproduction and coordinate conventions

```sh
python3 .audit/run-mimo-v26-pro-muse-ember-low-audit.py --offline
```

The [runner](run-mimo-v26-pro-muse-ember-low-audit.py),
[engine probes](mimo-v26-pro-muse-ember-low-audit.mjs) and
[browser probes](mimo-v26-pro-muse-ember-low-browser.cjs) adapt the latest
GLM-5.4 probes and reuse the December DeepSeek shape/kick oracle.
`--engine-only`, `--effort mimo|muse`, `--record` and interactive `--review`
are supported. Ordinary replay checks pinned hashes and exact engine/browser
outcomes. Recording deliberately updates evidence.

Coordinates below are native stored downward-positive x=0..9:
MiMo has **22 rows, visible y=2..21**; Muse has **24 rows, visible y=4..23**.
Non-O poses use canonical SRS local coordinates. Both crop O to a 2×2 box;
the adapter adds one to O's local x and subtracts one from its origin,
preserving physical cells. O ledge coordinates explicitly give the native
left occupied column to avoid ambiguity. Legal board/pose/clock fixtures
are allowed; successful rotations, movement, spin eligibility, scoring and
locking use delivered methods. No successful-spin flag or rule body is injected.
RNG is seeded for deterministic observation. Browser routing only appends
module-local handles; controlled performance/RAF APIs run the unchanged
input, frame, engine and drawing bodies. Canvas fillText observation records
coordinates while forwarding every drawing call.

Only fresh random temporary copies receive npm installs/builds/servers.
MiMo honors PORT unchanged. Muse's fixed server port is the sole copied
configuration edit: replace 8321 with a free **41000–49999** port, then restore
its source before hash comparison. No repository implementation file changes.

## MiMo-V2.6-Pro default findings

1. **Minor, grouped spin qualification — Travelling hard drop retains credit and fifth-kick promotion is missing.**
   [game.ts](../mimo-v2.6-pro-default/src/game.ts), `hardDrop`, and
   [board.ts](../mimo-v2.6-pro-default/src/board.ts), `detectTSpin`.
   Blockers **(0,19),(0,21),(2,21)**, T r0 **(0,5)**; real CW to r1,
   then fourteen-row hard drop to independently checked **(0,19)**.
   Actual **128**, expected **28**, solely drop points under
   [HD-SPIN-1](SPEC.md). Fourteen manual soft rows correctly give **14**.
   Zero-distance ordinary mini/full controls give **100/400**, and their
   singles **200/800**, by both hard and timed locking.

   Independently start T r1 **(3,19)**; blockers **(4,17),(6,17),(6,19),
   (3,20),(6,20),(3,18)**. Real CW uses fifth kick to grounded r2 **(4,17)**.
   Actual **100** through either zero-drop or timed lock, expected promoted
   full spin **400**. The detector has no kick-index input. Full double,
   full triple, all ordinary facing controls and mini B2B pass. These two
   narrow qualification edges are one minor, following GLM-5.3/5.4's
   grouped history/kick treatment, rather than a missing-spin major.

2. **Minor — Perfect-clear bonuses are absent.**
   Same game file, `lockPiece`. Fill row **21** except x=3..6; I r0 **(3,20)**,
   zero-drop. Board empties; actual **100**, expected **900**.
   Complementary O/T/I fixtures empty the final 2/3/4 rows but give
   **300/500/800**, expected **1500/2300/2800**. Marker-preserving Tetris,
   no-clear lock to end combo, then Tetris PC totals **2000**, expected
   **5200**, including the chained PC bonus. One absent bonus branch covers
   fresh and chained PCs. Normal clears, mini/Tetris B2B and combo arithmetic,
   no-clear B2B continuity, chain breaks and pre-clear levels pass.

3. **Minor — Landing frames count airborne time toward lock delay.**
   `update`. Empty board, O with native left **x=4, y=19**, zero clocks,
   level 1. With **100 ms** steps contact occurs at **1000 ms** and lock at
   **1400 ms**, expected no earlier than **1500 ms**. With 10/1 ms steps it
   locks at **1490/1499 ms**. At 144 Hz the unchanged browser callback locks
   at **1493.055556 ms** after contact at 1000 ms. The entire landing frame
   is charged after gravity. Already-grounded 499/500 ms and full reset 15 pass.

4. **Minor — Airborne updates erase exhausted retained lock time.**
   `update` airborne branch. O native left **x=0, y=14**, supports
   **(0,16),(1,16)**. Fifteen successful alternating Right/Left moves,
   starting Right, leave native left x=1 with resets 15. Wait **400 ms**,
   Right off support, wait **50 ms** airborne, Left back without descent.
   Actual remaining **500 ms**, expected **100 ms**. Actual-key/RAF Chromium
   agrees. A second legal L upward-kick fixture retains 490 ms immediately
   after rotation but erases it on the next 1 ms airborne update; its
   above-old-low recontact takes **499** further ms rather than **10**.
   Both are one retained-clock finding.

5. **Minor — New lowest positions do not renew the manipulation allowance.**
   `rotate`, `stepDown`, `resetLockDelay`. Grounded T r0 **(4,15)**:
   fill rows **17..19** except **(4,17),(4,18),(5,18),(4,19)**; add
   **(4,15),(4,20)**. Repeat update **10 ms**, alternating Right/Left,
   **12** times, returning to the same grounded pose with resets 12.
   Real CW uses fifth kick to new-lowest T r1 **(3,17)**. Actual resets
   **13**, expected renewed **0**. Separately, O native left **x=0, y=14**
   supported at **(1,16)**, fifteen alternating moves, wait 490 ms, Right off
   support: six-row gravity descent reaches y=20 with resets **15**, expected
   **0**. Browser actual keys repeat the downward-kick failure. This allowance
   defect is distinct from erasing time before a genuinely lower position.

6. **Minor — Soft-drop entry spends old normal-gravity time.**
   `setSoftDrop`, `update`. O at stored y=2; wait **800 ms** normally without
   falling, enable Down, advance **1 ms**. Actual **16 rows/16 points**,
   expected no accelerated row yet. Zero prior waiting yields zero rows.
   The same accumulator is reinterpreted at 50 ms. Actual Down and unchanged
   browser RAF reproduce this in all three views.

7. **Minor — O spawns one column left of center.**
   `freshPiece` and cropped O geometry in [pieces.ts](../mimo-v2.6-pro-default/src/pieces.ts).
   Native O spawn origin **x=3**, occupied columns **3,4**, expected **4,5**.
   Other types are centered. This is a spawn-position error; the 28 normalized
   geometry states, 48 ordered kick lists and invariant O occupied cells pass.
   Seeded live opening bags include the actual off-center O spawn.

8. **Minor — Partly visible locking above the allocated buffer loses a mino.**
   `merge` in board.ts. I r0 **(5,1)**, blockers **(5,3),(7,3),(8,3)**;
   real CW uses fifth kick to grounded I r1 **(6,−1)**. Queue O with an
   independently open native spawn at (3,2), zero-drop. Actual stored count
   **6**, expected **7**: mino **(8,−1)** disappears. The I still occupies
   visible y=2 and play correctly continues. Actual Up/Space agrees.
   Ordinary partial locking within the two-row buffer preserves all cells;
   wholly hidden lock-out and normal/held blocked spawns pass.

9. **Minor — Lines and advanced state are painted below the canvas backing.**
   [render.ts](../mimo-v2.6-pro-default/src/render.ts), `drawStats`.
   Canvas backing height **648**; LINES label baseline **660**, value **678**,
   BACK-TO-BACK **718**, COMBO **740** with B2B active. With lines 12,
   level 2, score 12345, combo 2 and B2B true, screenshots show score/level
   but no lines or advanced state. fillText observation confirms the lost
   coordinates at desktop, phone and DPR 2. Scrolling cannot restore discarded
   canvas pixels. One grouped backing-layout finding matches Flash's prior
   advanced-stat clipping, now also affecting the ordinary Lines readout.

## Muse Ember 1.1 low findings

1. **Major — Two ordered I kick lists are interchanged.**
   [logic.ts](../muse-ember-1.1-low/src/logic.ts), `KICKS_I`.
   Positive-up SRS **3→0** uses the canonical **0→3** list and **0→3** uses
   **3→0**. Canonical 3→0 is
   `[(0,0),(1,0),(-2,0),(1,-2),(-2,1)]`; canonical 0→3 is
   `[(0,0),(-1,0),(2,0),(-1,2),(2,-1)]`.
   Empty board, I r0 **(3,22)**, real CCW: actual remains r0 **(3,22)**,
   expected r3 **(2,20)**. Actual Z reproduces the failure at all browser
   sizes. Of 672 sampled actual rotations, **14 diverge**; eight additional
   forced-candidate fixtures fail across these lists. All 28 normalized
   states and the remaining 46 lists pass. Severity matches the two bad
   I lists in Kimi K3.1 Pro high, without importing unrelated shape defects.

2. **Major, grouped advanced scoring — Space loses spins, minis are full spins, PCs are absent, and a zero-line spin starts B2B.**
   `hardDrop`, `isTSpin`, `lockPiece`. T r3 **(3,21)**, blockers
   **(5,21),(3,23)** plus **(5,23)** for mini or **(3,21)** for full;
   real CW reaches grounded r0 at the same origin. Zero-distance Space
   gives **0/0**, expected **100/400**. Timed locking gives **400/400**:
   full passes, mini should be **100**. Add row **22** outside x=3..5:
   Space gives **100/100**, expected **200/800**; timed gives **800/800**,
   expected **200/800**. All four mini facings overpay on timed locking.
   Full double/triple through Space give **300/500**, expected **1200/1600**.
   `hardDrop` clears `lastWasRotate` even at zero distance; the detector is
   boolean. Travelling hard/manual soft controls correctly give **28/14**.

   Fill row **23** except x=3..6, zero-drop I r0 **(3,22)**: board empties,
   actual **100**, expected **900**. PC 2/3/4 give **300/500/800**, expected
   **1500/2300/2800**; the chained PC total is **2000**, expected **5200**.
   Two real timed mini singles have second delta **1250**, expected **350**.
   Independently perform a real timed full zero-line spin, then a marker-
   preserving Tetris: actual total **1600**, expected **1200**, because the
   zero-line spin incorrectly starts a difficult-clear chain. These are one
   broad scoring major, calibrated to Muse Spark xhigh, MiMo Flash and
   Kimi K3.2 low. Ordinary non-spin clears, Tetris B2B/combo/chain breaks,
   pre-clear multipliers and exact drop points pass.

3. **Minor — Soft-drop entry spends old normal-gravity time.**
   `setSoftDrop`, `update`. O at stored y=4, wait **800 ms** normally,
   hold Down, advance **1 ms**: actual **16 rows/16 points**, expected
   zero. At level 1 soft interval is 50 ms. Its update loop sees a negative
   `interval−gravityAcc` when entering soft mode. Zero prior waiting is clean.
   Actual Down/RAF reproduces the burst in all browser contexts.

4. **Minor — A downward kick does not renew the reset allowance.**
   `rotate`. T r0 **(4,17)**; fill rows **19..21** except **(4,19),(4,20),
   (5,20),(4,21)**, add **(4,17),(4,22)**. Repeat update 10 ms then
   alternating Right/Left twelve times, leaving resets 12 at the original pose.
   Real CW uses fifth kick to new-lowest r1 **(3,19)**, actual resets
   **13**, expected **0**. Actual keys agree. Ordinary genuinely lower
   gravity descent does renew to 0; that passing control narrows the finding.

5. **Minor — Falling back above the previous low renews exhausted lock state.**
   `update` resets `moveResets` and `lockTimer` on every downward row without
   tracking the previous lowest position. Legal L r1 **(2,17)**, blockers
   **(5,18),(6,19),(4,20)**; update 1 ms, make fifteen alternating Right/Left
   moves starting Right, then wait **490 ms**. Real CCW fourth kick reaches
   airborne L r0 **(3,15)**, retaining resets **15** and clock **490**.
   One gravity row reaches grounded r0 **(3,16)** after **1000 ms**, still
   higher than the earlier occupied bottom y=19. Actual resets **0** and
   clock **0**, followed by **500** more ms to lock; expected retained
   resets **15**, clock **490**, and **10** remaining ms. Actual Z/RAF agrees.
   The no-descent same-height O ledge test passes with 100 ms remaining.
   This is narrower than MiMo's unconditional airborne erasure, but is still
   a separate retained-state failure from missed genuinely-lower-kick renewal.

6. **Minor — Phone support panels are clipped outside the viewport.**
   [style.css](../muse-ember-1.1-low/style.css). At **390×844**, the board
   remains **300×600 at (45,122)**, while hold is **144×86.39 at x=−128**
   and next **144×326.39 at x=374**, ending at x=518. Document width
   **547**; stats and help sit mostly at negative x. Horizontal scrolling
   can reach the right panel but cannot recover the negative left edge.
   Expected accessible hold/score/lines/level/help/queue during play.
   Desktop and DPR 2 layouts fit. One support-layout minor, matching Muse
   contributor minimal / Step / recent Kimi phone-support findings.

## Calibration and category rationale

The named predecessor audits were read as calibration, without assuming shared
faults. MiMo Pro has correct ordinary mini/no-line scoring that Flash lacks;
its narrower history/promotion and PC omissions receive two minors, following
GLM-5.4 spin edges and Kimi K3.1 low's absent-PC treatment. The three distinct
MiMo contact/retained-time/new-lowest findings follow the recent GLM/Kimi
separation. Off-center O, soft entry, hidden-cell loss and inaccessible canvas
stats retain established minor severity. Muse's two I lists match Kimi K3.1
high's SRS major; its combined missing-mini/Space/PC integration matches the
broad scoring majors in the named Muse and MiMo references. Neither model is
charged for unresolved automatic-gravity spin history, accepted high-level
gravity floors, generation accounting or its model family. Presentation defects
are charged once in correctness, without a second UX deduction.

**MiMo own tests 6.5:** 21 cases / 278 lines. Forty helper bags, a real exact
T floor kick, open-field J CW cycle, board walls/floor/stack/clear/merge,
exact hard and soft points, real Tetris, gravity cadence, empty-floor ghost,
normal/mini/full/B2B/level/combo helper arithmetic, three-corner mini/full
classification, injected full-spin and no-rotation singles, hold restriction/
post-lock retrieval, grounded wait/reset, blocked hold spawn and clean restart
are useful. The four-rotation test merely looks up the eventual original
state, and spin integration assigns the rotation flag rather than rotating.
No live B2B/combo/PC chains, full geometry/kick oracle, I/CCW or trapped kicks,
obstructed ghost, reset cap/contact/ledge/lower-row tests, old-level crossing,
hidden retention, fresh restart bags, soft entry, input listeners or browser
checks exist. This is comparable to the 6.5 Kimi max tier, below Flash's 7.5
suite with input/renderer checks and GLM-5.4's 7.0 input/cap suite.

**Muse own tests 5.5:** 16 cases / 209 lines. Twenty seeded helper bags,
spawn/five previews, walls, actual T CW/CCW, a real left-wall T kick with
in-bounds assertions, gravity/soft acceleration, empty-floor ghost,
hard drop/four cells/next spawn, grounded locking, restricted/retrieved hold,
single-line/level-up/remaining cells, consecutive Tetris bonus, blocked spawn,
seed reproducibility and reset are meaningful. Several score checks use lower
bounds rather than exact values, and the 400 ms pre-lock assertion only checks
that an active piece exists, which also holds after premature locking. No cap/
reset survival, full shape/kick oracle, advanced spins/mini/PC, live combo,
exact soft/level crossing, hidden boundary, fresh restart bags, timing transitions,
input or browser checks exist. More useful than the weakest Muse Spark suites,
but below MiMo and the 6.5 suites. Independent probes earn no own-test credit.

**MiMo code 9.0 / simplicity 8.5:** 870 readable source TS lines in seven
focused modules; DOM-free engine, board operations, shared geometry/constants,
input, renderer and direct entry. Strict unused/fallthrough/override checks,
explicit milliseconds and native static server support inspection. Standard
tsc/node, no runtime dependency or code golf. Public mutable fixture state
requires caller discipline. Organization/size match GLM-5.4's 8.5 simplicity
tier. Behavioral faults receive no second code penalty.

**Muse code 9.0 / simplicity 9.0:** about 730 readable TS lines; one self-
contained DOM-free logic module, direct rendering/input entry, small compiled
server and ambient Node shims. Explicit milliseconds, seeded/injectable RNG,
strict types and canonical data make the rules easy to follow. Compatibility
aliases and permissive server shims add a little surface but no opaque
abstraction, framework, dependency or code golf. Its compact update loop
segments gravity/contact time. Simplicity matches compact Kimi low/high.

**MiMo UX 8.0:** clear seven colors/grid/outlined ghost, recognizable five
previews, dimmed used hold, score/level, complete keyboard help, DAS/ARR,
blur release and game-over/R instructions. Desktop board **300×600 at
(470,48)**. Phone uniformly scales the cabinet; board **149.18×298.37 at
(110.46,35.93)**, with tiny canvas text and much unused vertical space.
Fixed backing is soft at DPR 2; no canvas labels, live DOM state, touch
movement/drop, pause or clickable restart. It fits phone width without
horizontal clipping. The missing Lines/advanced state is charged above once.

**Muse UX 8.5:** readable desktop board **300×600 at (490,100)**, seven
colors, subtle grid/colored ghost, dimmed used hold and later next previews,
DOM score/lines/level, complete keyboard help, DAS/ARR, blur cleanup,
clickable restart and clear game-over/R instructions. Backing canvases remain
fixed at DPR 2 and previews look soft; no accessible canvas labels, pause
or touch gameplay buttons. The restart button works, including an actual
browser click. Phone support clipping receives its single correctness
finding; the clear desktop keyboard presentation fits the prior 8.5 tier.

## Coverage, evidence and limits

- Fresh offline locked npm ci, explicit build, unchanged npm test; both
  servers start with the documented port-only Muse configuration adaptation.
- Per run: **28 normalized states**, **48 ordered non-O kick lists**,
  **672 sampled actual rotations**, **236 additional forced candidates**.
  Four T candidates could not be independently forced with the static-stack
  search; lists are checked, but those four are not counted as actual forced
  rotations or failures. All MiMo rotations pass; Muse divergences are explicit.
- **100 live bags** per run, centered-spawn checks, O invariance, fresh restart
  bags, hold restriction/retrieval/queue/clocks/blocked spawn, obstructed ghosts,
  exact hard/soft points and welded cells, blocked soft drop, normal clears,
  nonadjacent compaction, mini/full hard/timed/facing controls, fifth-kick
  promotion/triple, history, PC tiers/chains, mini/Tetris B2B/combo/break/no-clear
  continuity, pre-clear levels and gravity at levels 1..20.
- Grounded 499/500 ms, successful/failed resets, full fifteenth interval,
  refused sixteenth, contact/ledge/above-old-low return/genuinely-lower clocks,
  ordinary partial-hidden retention, wholly hidden lock-out, above-buffer
  partial MiMo retention, terminal guards and restart. Muse's four-row buffer
  precludes a negative-y mino coexisting with a visible mino in a four-high I;
  its ordinary partial and whole-hidden boundaries are tested instead.
- Every Node engine outcome (**459 MiMo / 457 Muse records**) agrees with
  served Chromium in **1280×800**, **390×844**, and desktop **DPR 2** contexts.
  Natural unmodified callbacks fall at least two rows in 2100 ms without
  points before clock control. Actual required keys, 60/144 Hz callbacks at
  levels 1/2/10/15, Down entry/manual soft, Up/Space spin witnesses, floor
  kicks, retained/lower-kick clocks, hidden locks, DAS/blur, game-over/R and
  layout are recorded. No page error or required asset failure occurs.
- **12 final screenshots** were inspected, hashed and deleted; MiMo's final
  replay preserves the inspected hashes. All **14 MiMo / 12 Muse delivery
  hashes**, excluding STATISTICS.md and dependency/build/Git directories,
  remain unchanged, as do copied delivery sources after restoring Muse's port.
  Every owned copy, browser, server, log and PNG was removed, including
  exploratory failures. The shared MiMo preview tab was closed. Unrelated
  servers were untouched. Final ports and software versions are in evidence.

This is bounded conformance testing, not exhaustive state-space exploration,
physical-phone play or cross-browser certification. Installed npm cache,
Playwright and Chromium only; no new browser/download. An initial sandbox
port-binding denial was resolved by running the authorized local audit outside
that restriction. Early browser probes used an exact 50 ms soft step after
fractional RAF time; using 51 ms removes that audit-clock rounding ambiguity.
A legacy hidden fixture whose next spawn was obstructed was replaced by the
independently open shifted I/O fixture before scoring. No implementation repair
was applied. Final render/verify, artifact hashes and preservation results are
recorded in evidence. No commit, push, PR, model run or project archive occurred.
