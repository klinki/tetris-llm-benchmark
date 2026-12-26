# Muse Ember 1.1 high / xhigh independent quality audit

**2026-12-26, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed high first, then xhigh, independently and without delegation.
Actual identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a2b31d-9f52-7160-b1c4-e31e8548eb20**, turn
`01a2b31d-a0fd-7873-9255-c105f1878dcc`. The rollout path is recorded in
[evidence](muse-ember-11-high-xhigh-evidence.json).
[Audit Muse Ember 1.1 high and xhigh](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A184df8ef-ae53-49c1-ada2-5a1abe73b941%3Adelegate-task%3A4b14e7fb-3c3b-4a31-b6d4-d0b059c35898)
own-thread metadata confirms Codex, model and independent subagent relationship.
Only one character of my own commentary was returned by that metadata request.
No tested-model transcript, other native session or `~/.t3` file was read.
Generation effort, time, cost, tokens and quota have no quality-score effect.
**Muse Ember 1.1 max and GLM-5.4 high remain unscored and outside scope.**
Quota recording and isolated run-project archival remain the orchestrator's work.
No delivered implementation was edited, and no model was generated or rerun.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b31d-9f52-7160-b1c4-e31e8548eb20`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 43→44% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| Muse Ember 1.1 high | 4.5 | 6.0 | 9.0 | 9.0 | 8.5 | **6.55** | 1 major, 8 minor |
| Muse Ember 1.1 xhigh | 5.5 | 6.5 | 9.0 | 8.5 | 8.5 | **7.00** | 9 minor |

High: `10−1.5−8×0.5=4.5`; weighted
`1.80+1.20+1.80+0.90+0.85=6.55`.
Xhigh: `10−9×0.5=5.5`; weighted
`2.20+1.30+1.80+0.85+0.85=7.00`.
Both start and remain playable; neither has a critical startup failure.
Fresh offline locked npm installs, explicit builds and unchanged own suites pass.
Replay success means recorded outcomes, including known defects, match; it is
not a blanket conformance pass.

## Reproduction and conventions

```sh
python3 .audit/run-muse-ember-11-high-xhigh-audit.py --offline
```

The [runner](run-muse-ember-11-high-xhigh-audit.py),
[engine probes](muse-ember-11-high-xhigh-audit.mjs) and
[browser probes](muse-ember-11-high-xhigh-browser.cjs) replay fresh random
copies. Independent install/build/test workflows and deterministic engine
probes run concurrently for the two runs; browser/timing/focus checks run
serially. Only copied server port literals change to free ports in
41000–49999; they are restored before hash comparison. No source rule bodies
are changed. Forwarded browser bindings and private kick-data exports only
expose unchanged application state/functions. Spin credit is established by
real rotations, never injected. Stack, pose and clocks are deterministic
fixture setup. The seeded restart tests use real engine reset and spawns.

Coordinates are stored board coordinates: high has 40 rows, visible y=20..39;
xhigh has 24 rows, visible y=4..23. Canonical O local cells use x=1..2,y=0..1.
Adapters shift high's O origin y by +1 and xhigh's O origin x by −1 while
preserving every occupied native cell. Native high O (3,37), for example, is
normalized (3,38); native xhigh O (4,22) is normalized (3,22). No other piece
normalization or rule change occurs. Deductions below cite legal placements.
`--engine-only` explicitly omits browser coverage; `--effort high|xhigh`
selects diagnostics. `--record` updates evidence; interactive `--review`
pauses for screenshot inspection before deleting temporary artifacts.

## High findings

1. **Major — Two ordered I kick lists are interchanged.**

   KICKS_I uses the 0→3 list for 3→0 and vice versa. Empty field, I r0 (3,38), Z: actual stays r0 (3,38), expected r3 (2,36). All 28 normalized states and 46 other ordered kick lists pass; 18 of 672 sampled rotations and eight of 236 additional forced candidates diverge.

2. **Minor — Mini line clears break back-to-back.**

   Two legal rotated mini singles score 200 then 250 rather than 200 then 350. awardPoints leaves difficult=false in its mini branch. Ordinary mini classification, full spins, Tetris B2B, combos and no-clear B2B continuity pass. Hard-drop and timed-lock mini chains agree.

3. **Minor — Chained Tetris perfect clears miss the special bonus.**

   A marker-preserving Tetris, a no-clear placement to break combo, then a Tetris perfect clear total 4000 instead of 5200: the second PC bonus is 2000 rather than 3200. Fresh perfect clears correctly score 900/1500/2300/2800.

4. **Minor — Starting soft drop spends old gravity time.**

   O normalized (3,20), fifty 16 ms normal updates, then actual Down and 1 ms: actual 16 rows and 16 points, expected no accelerated rows before a fresh 50 ms interval. With zero prior waiting, entry is clean. update shares its accumulated normal time with the faster interval.

5. **Minor — A downward kick does not renew the reset allowance.**

   T r0 (4,33); fill rows 35..37 except (4,35),(4,36),(5,36),(4,37), add (4,33),(4,38). Twelve successful alternating Right/Left moves followed by real CW use kick five to new-lowest r1 (3,35). Actual reset count 13, expected 0. Normal genuinely lower gravity descent renews it.

6. **Minor — Falling above the previous low erases exhausted lock state.**

   L r1 (2,33), blockers (5,34),(6,35),(4,36). Update 1 ms, fifteen alternating Right/Left moves starting Right, wait 490 ms. Real CCW fourth kick reaches airborne r0 (3,31). It initially retains 490 ms/15 resets, but falling one row to (3,32), still above the previous occupied low, changes both to zero and grants 500 ms rather than the remaining 10 ms. Same-height ledge return without descent passes.

7. **Minor — Focus loss leaves held inputs active.**

   O normalized (3,22): hold Left, dispatch window blur, advance the unchanged RAF callback 300 ms without keyup. Actual x=-1 instead of the initial one-step x=2. Down plus window blur continues three soft rows and awards three points in 150 ms. main.ts has no focus-loss cleanup. The focus-transfer limitation is recorded separately.

8. **Minor — Game-over overlay stays visible during active play.**

   After fresh load, gameOver=false and #gameover.hidden=true, but computed display is grid and Game Over covers the live board. styles.css .gameover overrides the HTML hidden presentation. Reproduced at desktop, 390×844 and DPR 2, including natural gravity and restart.

9. **Minor — Phone layout clips the board and next panel.**

   At 390×844, document width is 574 px. Board content is 300×600 at (145,122), ending at x=445; next spans x=485..551 and help x=471..565. The fixed flex layout cannot show the whole field and next queue in the initial viewport. Desktop fits.

## Xhigh findings

1. **Minor — Mini T-spins receive full-spin scores.**

   Legal final-rotation minis score 400 without a clear and 800 for a single, expected 100/200; all four mini facings overpay. Hard-drop and timed locks agree. isTSpin returns a boolean. Full zero/single/double/triple controls pass; the second mini single scores 1250 rather than 350 as a consequence of the same classification error.

2. **Minor — Travelling hard drops retain stale spin credit.**

   T r0 (0,7), blockers (0,21),(0,23),(2,23). Real CW reaches r1, ghost at (0,21); hard-drop fourteen rows. Actual 428, expected 28 drop points under HD-SPIN-1. hardDrop never cancels lastMoveWasRotate after travel. Fourteen manual soft rows correctly score 14, and zero-travel full spins correctly retain credit.

3. **Minor — Chained Tetris perfect clears miss the special bonus.**

   A marker-preserving Tetris, a no-clear placement to break combo, then a Tetris perfect clear total 4000 instead of 5200. The ordinary 2000 PC bonus is used rather than the special 3200 chained bonus. Fresh PC tiers, ordinary B2B/combo and pre-clear multipliers pass.

4. **Minor — Landing frames count airborne time toward lock delay.**

   At level one put O normalized (3,21) one row above the floor; ten updates of 100 ms contact at 1000 ms, but lock at 1400 rather than 1500 ms. update adds all dtMs after moving down. Actual browser 100 ms callbacks contact at 1100 and lock at 1500, only 400 ms later; 144 Hz also loses a landing frame. Already-grounded 499/500 ms passes.

5. **Minor — A downward kick does not renew the reset allowance.**

   T r0 (4,17); fill rows 19..21 except (4,19),(4,20),(5,20),(4,21), add (4,17),(4,22). Twelve alternating Right/Left moves followed by actual CW use kick five to new-lowest r1 (3,19). Actual resets 13, expected 0. Genuinely lower gravity descent correctly renews them.

6. **Minor — Airborne time and above-low falls erase retained lock state.**

   O normalized (-1,16), supports (0,18),(1,18); fifteen alternating Right/Left moves, wait 400 ms, Right off support, advance 50 ms, Left back without descent. Actual grants 500 ms, expected 100. update clears lockTimer while airborne. A legal exhausted L upward-kick/above-low return also clears the 490 ms timer, and moveDown resets the exhausted cap to 0 despite never exceeding its earlier low. These are one retained-state finding.

7. **Minor — A partly hidden lock incorrectly ends the game.**

   T r1 (6,3), blockers (7,6),(8,6), next I with independently open native spawn (3,2). Zero-distance hard drop stores all six cells but gameOver becomes true and active null. Only one T cell is hidden and the others are visible; play should continue. lockPiece tests whether any mino is above HIDDEN_ROWS rather than all. Whole-hidden lock-out and blocked spawns pass.

8. **Minor — Focus loss leaves held inputs active.**

   O normalized (3,6): hold Left, dispatch window blur, advance unchanged RAF 300 ms without keyup. Actual x=-1 rather than initial one-step x=2. Down likewise continues three rows/points during 150 ms after blur. The cleanup listener is on document; window blur does not bubble to it. Actual headless tab switching does not emit window blur, so the deterministic target-correct event and source inspection establish this finding.

9. **Minor — Game-over overlay stays visible during active play.**

   Fresh gameOver=false and #overlay.hidden=true, yet computed display is flex and GAME OVER dims/covers the live field. Inline .overlay CSS overrides the HTML hidden presentation. Desktop, phone and DPR 2 screenshots reproduce it. Pause correctly freezes simulation and keyboard actions, but returning from pause leaves its visible overlay because of the same CSS defect.

## Calibration and category rationale

The same-model minimal/medium and low audits and Muse Spark 1.3 contributor
minimal/low/medium/high/xhigh audits were read as calibration, without assuming
shared faults. High's two bad I lists receive the same SRS major as Ember low
and Kimi K3.1 Pro high. Xhigh's 28 states, 48 ordered lists and every constructed
rotation control pass, so it receives no SRS finding. High correctly separates
ordinary mini/full spins and preserves zero-travel credit; xhigh's boolean
mini classifier gets the familiar mini minor. Stale travelling hard-drop credit
follows HD-SPIN-1 and Ember medium. Both PC implementations pass all fresh tiers;
only their special chained bonus fails, matching Ember medium's narrow minor.
These are individual scoring-edge minors, not the broad missing full-spin/mini/
PC integration major in Ember low or Muse Spark xhigh. High's distinct mini-B2B
finding does not duplicate its working mini classification.

Contact time, retained airborne/above-low time/cap and genuinely-lower-kick
renewal follow the separate GLM-5.4 / MiMo / Kimi findings. Each run's related
retention manifestations are grouped once; correct ordinary reset caps are
explicit controls. Premature partial-hidden top-out is a narrow minor like
historical hidden-boundary errors. Both overlay findings match Luna Codex's
visible-during-play hidden/CSS defect. The phone finding applies only to high:
xhigh reflows within 390 px and allows vertical scrolling. Its long cabinet and
hidden narrow-screen legend affect UX judgment, without a correctness finding.
Window-blur release failures get one input-suspension minor each, following
Ember minimal; no deduction is made merely for high lacking pause. High's
25 ms time-based ARR shows ordinary frame quantization (x=−1 at 60 Hz,
x=−2 at 144 Hz after 300 ms); xhigh's 33 ms ARR ends at x=−1 at both rates.
Neither uses Ember medium's fixed 16 ms per-callback counter; no separate
refresh-rate finding is charged. Confirmed presentation/input defects are
deducted in correctness once, without an additional code or UX penalty.

**High own tests 6.0:** 16 cases / 205 lines. Two live bags, five next previews,
wall rejection, an actual T four-CW cycle, real I left-wall kick, empty-floor
ghost/collision, gravity/soft acceleration, grounded delay, hard lock, exact
single/Tetris scores, a real final-rotation no-line full T-spin, level crossing,
gravity helper, restricted/retrieved hold and blocked spawn provide useful
coverage. Hard/soft points use lower bounds; 400 ms locking checks only piece
type and can miss a replacement of the same type. No own double/triple/mini/
PC/chain/combo, full SRS oracle, cap/ledge/retained/lower-kick/contact, hidden
boundary, restart, exact cadence, input or browser coverage exists. This sits
above Ember low's 5.5 and below the 6.5 MiMo / stronger Muse Spark high suites.
Independent audit probes earn no own-test credit.

**Xhigh own tests 6.5:** 19 cases / 266 lines. Dimensions, seven colors,
two peeked bags, seed determinism, wall bounds, actual T CW/CCW, a real I wall
kick, floor ghost, hard-drop weld/spawn, exact manual soft point, single clear,
exact first Tetris PC and greater subsequent B2B score, hold restriction,
real rotation into a full-spin slot, gravity/grounded/reset behavior, level
helper/crossing, blocked held spawn and restart are meaningful. Drop/single
points are lower bounds; the chained-PC assertion misses its special bonus.
There is no full SRS/kick oracle, mini/history/other-PC/live-combo coverage,
reset cap/contact/retained/renewal, hidden-boundary/fresh restart-bag, soft-entry,
input or browser check. It is below Ember medium's 7.0 suite with more exact
integrated score/drop/clock checks, and comparable to the prior 6.5 tier.

**High code 9.0 / simplicity 9.0:** 718 readable TS lines across a DOM-free
engine and direct browser entry. Strict typed geometry, explicit milliseconds,
seeded RNG, compact readable scoring, native Node server and standard tsc/node
workflow are easy to inspect. Public mutable fixture state requires caller
care, but there is no framework, runtime dependency, code golf or unnecessary
abstraction. The compact organization matches Ember low's simplicity tier.

**Xhigh code 9.0 / simplicity 8.5:** 976 readable TS lines in focused geometry,
engine, renderer and browser-entry modules, strict TypeScript, declaration/maps,
injectable RNG and explicit milliseconds. Repeated reset/spawn state and some
convenience interfaces add modest surface, still straightforward and dependency
free. It matches the focused module organization of Ember medium / MiMo Pro.
Behavioral defects are not charged twice in code quality.

**High UX 8.5:** clear colored beveled cells, subtle grid, outlined colored
ghost, dimmed used hold, centered five previews, DOM score/lines/level/time,
complete keyboard legend, DAS/ARR, clickable restart and game-over/R text.
Desktop field is 300×600 at (490,100). Fixed backing canvases soften at DPR 2;
there are no canvas labels, touch movement/drop or pause. Phone clipping and
the persistent overlay receive their correctness deductions above once.

**Xhigh UX 8.5:** clear seven colors/grid/colored ghost, dimmed hold, recognizable
five previews, DOM score/lines/level, keyboard help, DAS/ARR and working pause,
restart and hold buttons. Desktop framed board is 302×602 at (489,97).
Phone width is 390 with no horizontal overflow; board sits at (44,430), next
at y=1082, document height 1485, so play and supporting state require substantial
vertical scrolling. Narrow help is hidden, and no touch movement/drop or canvas
labels are supplied. Fixed canvas backing softens at DPR 2. Functional pause
adds value, while the long phone layout limits this to the familiar 8.5 tier.

## Coverage, evidence and limits

- Per run: 28 normalized geometry states, 48 ordered kick lists, 672 sampled
  actual rotations, 236 additional independently forced candidates. Four T
  candidates cannot be independently isolated with the static-stack search;
  their ordered lists are checked but they are not claimed as actual forced
  rotations. High has 18 sampled and eight forced divergences; xhigh has none.
- Per run: 100 live bags, centered spawns, invariant O cells, fresh restart
  opening bags, restricted/retrieved hold/queue/clocks/blocked held spawn,
  obstructed ghost and exact hard/soft points/welds, blocked soft drop,
  normal/nonadjacent compaction, full/mini hard/timed/facing controls,
  promotion/triple, history, PC tiers/chains, mini/Tetris B2B/combo/break/no-clear
  continuity, pre-clear levels and gravity at levels 1..20.
- Grounded 499/500 ms, successful/failed resets, full reset 15 interval,
  refused reset 16, contact timing, same-height ledge return, above-old-low
  return, genuinely lower descent, downward-kick renewal, partial/whole-hidden
  locks, blocked normal/retrieved spawns, terminal guards and restart.
  Neither buffer permits a negative-y mino coexisting with a visible mino in
  a four-high I; ordinary partial/whole-hidden boundaries are covered instead.
- All 457 Node outcome records per run agree with served Chromium at 1280×800,
  390×844 and desktop DPR 2. Natural unmodified callbacks fall at least two
  rows in 2100 ms without points before controlled-clock testing. Actual
  required keys, unchanged RAF at 60/144 Hz and levels 1/2/10/15, Down entry,
  floor kicks, lower/retained clocks, Up/Space spins/history, PC/hidden locks,
  DAS/window-blur, game-over/R, button restart and xhigh pause are recorded.
  No page error or required asset failure occurs.
- All 21 final screenshots were inspected, hashed and deleted: startup/play/
  game-over for both at three contexts, plus xhigh pause. Delivery hashes
  cover 10 high and 12 xhigh files, excluding STATISTICS.md and dependency/
  build/Git directories. Copies and original delivery hashes remain unchanged.
  Every owned temporary copy/server/browser/log/PNG was removed; unrelated
  ports 8000, 5173 and 4173 were untouched. Ports and software versions are
  recorded in evidence.

This is bounded conformance testing, not exhaustive state-space exploration,
physical-phone play or cross-browser certification. Installed npm cache,
Playwright and Chromium only; no new browser/download. An initial sandbox
port-binding denial was resolved with the authorized local audit outside the
restriction. Headless tab switching did not emit window blur; the focus-loss
findings use a deterministic standard window-blur event plus inspection of
listener targets, not a claim of OS focus-transfer coverage. An exploratory
assertion exposed that harness limitation and all temporary resources were
cleaned before the corrected replay. Automatic-gravity spin history remains
an unresolved interpretation and is not scored. Final render/verify, artifact
hashes and preservation checks are recorded in evidence. No commit, push, PR,
registry/pricing/statistics change, model generation or archive occurred.
