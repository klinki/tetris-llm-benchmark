# Step 5 low and high independent quality audit

**2026-12-29, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Actual identity read from my own native Codex `turn_context`, rollout line 10:
**model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a2c39e-9fb8-7541-8d8d-3fc2350e29a4`**, turn
`01a2c39e-a1a2-7240-b6a3-bf262922ce18`.
The exact own rollout path and
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aadadc3ff-9703-4293-aa5e-f90bccb3fdb9%3Adelegate-task%3A17d67752-4e60-4b8b-9113-fca8260b78ca)
are recorded in [evidence](step-5-low-high-evidence.json). I performed the
review myself without delegation. No tested-model transcript, other run's
transcript or `~/.t3` file was read. The own-thread read retrieved only the
parent's audit correction and my review-thread metadata. Generation effort,
time, tokens, cost and quota have no quality-score effect.

Runs, reviewed in order: **`step-5-low`**, then **`step-5-high`**, Step 5
through T3 Code / OpenCode (OpenCode Go). Both were judged from the delivered
files and the fixed [task](../TETRIS.md). All 13 low and 14 high delivery
hashes, excluding STATISTICS.md, remain unchanged. Registry, pricing and
statistics files were preserved. No commit, model generation or archive.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2c39e-9fb8-7541-8d8d-3fc2350e29a4`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 67→69% (2 points).

## Scores and delivery

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| low | 0.0 | 5.5 | 9.0 | 9.0 | 6.5 | **4.45** | 1 critical, 2 major, 7 minor |
| high | 0.0 | 6.0 | 9.0 | 9.0 | 6.5 | **4.55** | 1 critical, 2 major, 6 minor |

Both **fail delivered browser startup**. The supplied brief explicitly sets
correctness to zero for an unplayable/start failure. The legacy Nemotron,
[Beam medium](beam-efforts-review.md) and GPT-5.6 Luna medium method instead
caps correctness at 4 before further deductions; it produces the same zero
here: low `max(0,4−2×1.5−7×0.5)=0`, high
`max(0,4−2×1.5−6×0.5)=0`. No historical scoring rule was changed.
Weighted low `0+1.10+1.80+0.90+0.65=4.45`; high
`0+1.20+1.80+0.90+0.65=4.55`.

Fresh cached **npm ci**, the task's **npm install**, explicit **npm run build**,
unchanged **npm test**, and **npm start** all succeed for both runs.
Low's 12 top-level smoke blocks print success; high's **19/19** cases pass.
Successful Node workflows do not establish browser delivery.

| Delivered request | Low | High |
|---|---:|---:|
| `/` | 404 | 200 |
| `/index.html` | 404 | 200 |
| `/style.css` | 404 | 200 |
| `/main.js`, `/engine.js` | 200 | 200 |
| Chromium initialization | 404 message; no canvas | constructor callback throws; all canvases blank |

The orchestrator corrected its initial claim that low serves the project
root. I independently verified that **both servers serve only dist/**. High's
build copies the HTML/CSS there; low's build is only tsc. Desktop 1280×800
and phone 390×844 show the same delivered failures. High's cached original
module rejection gives the actual stack:

```text
TypeError: Cannot read properties of undefined (reading 'gameOver')
  at updateOverlay (main.js:42:14)
  at TetrisGame.onEvent (main.js:38:5)
  at TetrisGame.reset (engine.js:95:23)
  at new TetrisGame (engine.js:73:14)
  at main.js:40:8
```

Its original canvas pixels remain transparent after more than one second,
required keys, R and Pause. This failure occurs before listener registration
and the first RAF. Low has no game DOM at all.

## Method and diagnostic boundary

Read the brief, scoring/conformance method, [SPEC.md](SPEC.md),
[Step 5 default](step-5-default-review.md), [GLM-5.4 max](glm54-max-review.md),
[GLM-5.4 low](glm54-low-review.md), critical-delivery precedents and the
README static-hosting policy. Reused the GLM max probe structure and its
independent DeepSeek canonical oracle. **Expected cells, kick order, periods,
lock values and scores never come from the delivered rule tables/helpers.**
Delivered matrices/kicks are read only as actual results for comparison.

Fresh random temporary copies exclude node_modules/dist/build/.git.
Offline npm flags prohibit downloads. The original source/tests/config,
HTML/CSS, renderer, input and servers were inspected. Engines use their
unchanged compiled rule bodies. Adapters only normalize names and the fixed
cropped O origin: canonical O x = native x minus 1. Coordinates below are
visible x=0..9, y=0..19; negative rows are above the visible field. Fixtures
set legal board/pose/clocks, then native actions establish rotation credit.
No fixture assigns successful spin credit or a rotation result.

The engine diagnostics run even though delivery fails. The explicitly named
**diagnostic-controlled.html** path in each temporary dist is a repaired
harness, **not delivered behavior**:

- Low: copy its delivered root HTML/CSS under diagnostic names into dist;
  point that HTML at diagnostic-main.js. This supplies assets its own build
  omitted. The original `index.html`, CSS and main.js are unchanged.
- High: diagnostic-main.js alone guards the constructor-time onEvent call
  with `if (game) updateOverlay()`. This permits observation after assignment.
  The delivered main.js and all engine rules are unchanged.
- Both append observation handles and use a controlled performance.now/RAF.
  Engine, key-handler, frame and renderer bodies are otherwise unchanged.

The shared T3 Chromium preview (Chrome 152) tested delivered and diagnostic
paths, desktop and phone, DPR 1/2 as observed. All **511 engine records per
run** repeat in both viewports. Browser digests, with numbers rounded to
8 decimal places only for hashing, match Node exactly; expected and actual
values remain separate in the stored Node records. Native keyboard listeners
were exercised with dispatched events; one trusted Left action independently
verified high's handler. This is not a claim that every fixture used physical
key events. Seven returned screenshots from the identical earlier delivery copies were inspected directly, including
both broken delivered phone pages, high's broken desktop and both diagnostic
layouts. No screenshot file under ~/.t3 was opened.

## Low findings

1. **Critical — The delivered server has no HTML or CSS to serve.** Fresh npm install, npm run build, npm test and npm start succeed, but server.mjs serves dist while tsc leaves index.html and style.css at the project root. GET /, /index.html and /style.css each returns 404; /main.js returns 200. Chromium shows only the 404 message at desktop and phone sizes.

2. **Major — The SRS geometry, vertical kicks and O spawn are wrong.** I rotation 3 occupies local x=2 instead of x=1. All 48 ordered non-O kick lists invert the vertical offsets when applied. A floor T at r0 (3,18) rotates to r1 (3,16), expected (2,17), and floor I refuses both rotations. O spawns in columns 3 and 4 rather than centered columns 4 and 5.

3. **Major — Advanced scoring is incomplete and retains travelling spin credit.** Zero-line full/mini spins score 0 rather than 400/100; a mini single scores 800 rather than 200; perfect clears score ordinary 100/300/500/800 instead of 900/1500/2300/2800. Real CW followed by a fourteen-row hard drop clearing a single scores 828 rather than 128. The spin check never tests the piece type: a real J rotation and hard drop clearing a single scores 806 with the label T-Spin Single rather than 106, and L, S and Z do the same. (Piece-type case added and reproduced by the orchestrator after the review: J r0 (0,14), CW, hard drop into row 19 open only at x=1, with a block at (0,18); it belongs to this scoring group and changes no score.) These are one broad scoring group; no extra HD-SPIN-1 deduction.

4. **Minor — Non-clearing placements break back-to-back.** A non-perfect Tetris, no-clear lock and second non-perfect Tetris total 1600 rather than 2000. No-clear locks unconditionally set backToBack=false; ordinary consecutive Tetrises and combo arithmetic work.

5. **Minor — Landing frames count airborne time toward lock delay.** Level-one O one row above the floor contacts at 1000 ms in 100 ms updates but locks at 1400 rather than 1500 ms. The precise 990/16/483/1 ms fixture locks at 1490 ms. Already-grounded 499/500 ms and fifteen resets work.

6. **Minor — Airborne updates erase an exhausted retained lock clock.** Canonical O (-1,12), supports (0,14),(1,14): fifteen alternating moves, 400 ms wait, Right off support, 50 ms airborne and Left back grant another 500 ms rather than retaining 100 ms. update zeroes lockClock whenever airborne.

7. **Minor — Lower descent never renews the reset allowance.** Canonical O (-1,12), support (1,14): exhaust fifteen grounded moves, leave the ledge and fall to y=18. lockResets remains 15 rather than renewing to 0; a subsequent successful floor move cannot reset the delay.

8. **Minor — Partial hidden locks discard a cell and end play.** T r1 (6,-1), supports (7,2),(8,2), independently open next I: zero-drop stores five rather than six total cells and ends the game, though three T cells are visible. Whole-hidden lock-out and blocked spawn work.

9. **Minor — Held horizontal keys do not repeat.** The keyboard handler returns on event.repeat for every key except ArrowDown and supplies no DAS/ARR alternative. One initial Left plus two repeat Left events moves from x=3 to x=2 rather than x=0. Separate taps work.

10. **Minor — Phone previews skip the fourth upcoming piece.** At 390×844, .next-preview:nth-child(5) hides #next-4 because the heading is child one. #next-5 remains visible directly after #next-3, so the displayed sequence skips a piece. The board and supporting panels otherwise fit.

## High findings

1. **Critical — The browser entry crashes before assigning the game.** All delivered npm workflows pass and the server returns HTML, CSS and modules, but the constructor reset emits restart before game is assigned. onEvent calls updateOverlay, which reads game.gameOver and throws Cannot read properties of undefined. All canvases remain transparent; required keys and Pause are inert in desktop and phone Chromium.

2. **Major — Advanced scoring uses the wrong spin table and omits bonuses.** Full spin single/double/triple scores 400/800/1200 rather than 800/1200/1600; zero-line spins score 0 and mini classification is absent. Perfect clears receive ordinary line points. A real CW and fourteen-row single-clearing hard drop score 428 rather than 128; fourteen manual soft rows then zero-drop score 414 rather than 114. These are one broad scoring group including stale spin history.

3. **Major — The gravity table diverges from the Guideline curve.** Actual periods at levels 10–16 are 72/51/36/25/17/12/8 ms instead of 64.152/42.976/28.218/18.153/11.439/7.059/4.264 ms. Levels 17–20 stay at 8 ms. Independent formula boundaries and actual falls were measured at every level 1–20.

4. **Minor — A multi-row gravity update moves only one row.** update retains the original piece reference throughout its while loop, repeatedly assigning the same y+1. At level 15 an update of 35.364 ms moves one row instead of five; at 60 Hz the first frame moves one instead of two. Even its own 12 ms interval permits two rows in 35.364 ms. This refresh-dependent timing defect is distinct from the gravity-table error.

5. **Minor — Successful horizontal moves and rotations postpone gravity.** Fresh O at y=0 receives twenty 100 ms updates interleaved with legal alternating lateral moves. Actual y=0 rather than y=2 at level one because every successful move clears dropTimer. Rotations do the same, allowing repeated input to stall falling.

6. **Minor — Non-clearing placements break back-to-back.** A non-perfect Tetris, no-clear ordinary lock and second non-perfect Tetris total 1600 rather than 2000. The no-row branch clears backToBack unless it calls the placement a T-spin.

7. **Minor — Airborne updates erase an exhausted retained lock clock.** After fifteen moves and 400 ms grounded, a same-height ledge departure and return grants 500 ms rather than retaining 100 ms. An exhausted L upward kick also erases 490 ms and grants a fresh 500 ms after recontact above its previous low.

8. **Minor — Lower descent and downward kicks do not renew resets.** An exhausted O drops from a ledge to the floor with lockResets still 15 rather than 0. T r0 (4,13), filled rows 15–17 except (4,15),(4,16),(5,16),(4,17), plus (4,13),(4,18): twelve alternating moves and real CW fifth kick reach new-lowest r1 (3,15) with 13 resets rather than 0.

9. **Minor — A partly hidden lock silently loses its hidden cell.** T r1 (6,-1), supports (7,2),(8,2), open next I: zero-drop correctly continues but stores five rather than six total cells. The above-field T cell is discarded. Whole-hidden lock-out and blocked spawn work.

## Additional exact fixtures and calibration

For fresh PC 1/2/3/4, use I r0 (3,18), O r0 (3,18), T r1 (3,17),
I r1 (3,16), respectively; fill the bottom n rows except the independently
computed piece cells. Normal-score controls add marker (0,9), preventing PC.
Normal 100/300/500/800 and pre-clear level crossing pass in both engines.

Mini/full controls: T r3 (3,17), blockers (5,17),(3,19), plus
(5,19) for mini or (3,17) for full; real CW to r0. For a single, fill row 18
at x=0,1,2,6,7,8,9. Zero-travel hard drop and timed lock agree. Full double
uses T r0 (3,17), row 19 except x=4, row 18 except x=3,4,5, plus (3,17);
two real CW rotations then zero-drop. High scores 800 rather than 1200.
The fifth-kick full triple yields 1200 rather than 1600 in high; low's wrong
kicks prevent the intended pose, which is already charged in SRS.

A clearer history control is needed because both engines omit zero-line
spin awards and therefore accidentally pass the ordinary 28-point travelling
zero-line probe. Start T r0 (0,3), put (0,17), fill row 19 except x=1,
real CW to r1, then hard-drop fourteen rows. Expected 28 drop + 100 single =
128, actual low 828/high 428. Fourteen manual soft rows then zero-drop
expect 114: low passes, high scores 414. The report does not call the masked
zero-line pass evidence of correct history. These history failures are
included in the **one broad scoring major**, following SPEC.md's grouping
rule; they do not earn another minor deduction. Missing PC, zero-line spin,
mini and full-table branches likewise form one advanced-scoring feature group,
following Beam/Terra/Sol broad omissions. Ordinary B2B continuity is separately
charged as in GLM-5.4 high.

SRS is one low major for the incorrect states/kicks/spawn convention; the
many failed forced rotations do not create individual deductions. High's all
28 states, 48 ordered kick lists, 672 seeded obstructed rotations and all
236 constructed candidate fixtures pass. Low has 175 sampled divergences
and 136 constructed divergences. Four T candidates remain unconstructed in
both runs; all their actual ordered tables were checked. No success is
claimed for unconstructed native rotations.

High's formula-table defect is a major, matching the later-curve precedent
in Muse Ember max and Luna. Its separate stale-reference update defect is a
refresh/multirow timing minor, calibrated to Luna/Terra's refresh-dependent
falling, rather than charging each level or frame. The actual first 60 Hz
frame at level 15 gives one row instead of two. Low's formula and actual
first/multirow fall probes pass **all levels 1–20**. Both requested/effective
levels and uncapped formula values are explicit; no terminal-floor inference
is required. Low's landing timing, both retained clocks, reset renewal and
partial-boundary failures use the Step 5 default/GLM severities. Low's partial
cell loss and premature game-over are one hidden-boundary group. No deduction
is made for exact spawn height, ordinary scrolling, optional touch controls,
art or sound.

## Category rationale

**Low own tests 5.5:** 12 deterministic blocks / 172 lines cover a loose
live-bag aggregate, gravity helper level 1/ordering, exact wall stopping and
blocked move, CW/CCW rotation numbers, O no-op, floor ghost/hard points and
four horizontal I cells, restricted/post-lock held retrieval, single score,
Tetris/old-level crossing, pause/reset state and wholly hidden game over.
The single fixture overlaps a prefilled O cell; the bag test aggregates
preview entries and subsequent active pieces rather than asserting successive
seven-piece blocks. Lock timing is coarse 400/550 ms and compares kind rather
than locked count. Exact SRS/kicks, soft points, precision/reset cap/retention,
independent actual gravity, advanced scoring, partial lock and browser startup
are absent. This fits the meaningful but narrow Terra/Sol 5.5 tier.

**High own tests 6.0:** 19 deterministic cases / 216 lines add one legal exact
I wall kick, four-rotation round trips, level-one first-row boundary,
499/500 ms floor locking and one movement reset, fifteen real reset windows,
soft floor/points, actual consecutive combo and B2B totals, blocked hold spawn,
reset and ghost/hard-drop checks. The single and combo fixtures overlap the
horizontal I with filled cells. There is no independent geometry/all-kick
oracle, obstructed ghost, exact four-cell weld/count, successful CCW outcome,
level-curve/multirow/crossing probe, real spin/mini/PC, B2B non-clear continuity,
contact/retained/lower clocks, partial/hidden-lock-out or browser assertion.
This is broader than low, below default's 6.5 coverage of exact compaction,
PC, real zero-line spin, crossing and hidden lock-out, and below GLM 7–7.5.
Audit probes earn no own-test credit; own wrong PC expectations are not passes
for PC conformance.

**Code 9.0 / simplicity 9.0, both:** strict readable TypeScript, DOM-free
injected-RNG engine, separate renderer/entry and direct small server. Low has
658 source TS lines in four files; high has 689 in three. Simple tsc/Node
workflows, no runtime dependency/framework, direct bag/collision/clear helpers
and consistent milliseconds match Step 5 default's 9/9 tier. Public mutable
state and high's repeated replacement setup need caller discipline; structural
quality remains strong. Runtime-rule findings are charged to correctness,
not repeated in these categories.

**Browser UX 6.5, both:** follows Nemotron/Beam/Luna critical-delivery
calibration: assess the static/source presentation with explicitly repaired
diagnostic observations, without claiming delivered live UX. Low shows clear
seven colors, a grid/ghost, labeled DOM previews/stats, overlay, key help,
DPR backing and useful phone pointer buttons. High has legible colored minos,
grid/ghost, centered hold/next, HUD/key legend, proper overlays, DAS/ARR,
blur/visibility pause and DPR backing. Both diagnostic phone cabinets fit with
square cells and supporting state; high has no touch controls. Low's skipped
phone queue entry is deducted only in correctness. Neither gets live-game
polish credit from the repaired diagnostic page. The startup failure itself
receives no second numerical UX deduction.

## Registry and hosting action for the orchestrator

**Do not use static_aliases to fix low.** README permits aliases only where
the delivered server already maps that route to an existing file. Low's
server never serves its root HTML/CSS; copying or aliasing them into dist
would repair the delivered implementation, unlike the documented valid
hosting exceptions. Low needs `known_browser_failure` with the exact missing
HTML/CSS/start-route explanation and `web_root: "dist"` to describe its own
server. The site publisher may need an explicit missing-entry failure path
to preserve this 404 rather than requiring dist/index.html. High already has
`web_root: "dist"`; add `known_browser_failure` with its exact constructor
callback error. Keep both unfixed, following Nemotron/Beam delivery policy.
These are recommendations only: **benchmark-runs.json was not changed**.
No build/test-failure declaration applies because those workflows pass.

## Reproduction, preservation and limits

```sh
python3 .audit/run-step-5-low-high-audit.py --offline
# Keeps both random copies and servers for shared preview:
python3 .audit/run-step-5-low-high-audit.py --offline --shared-preview --record
# The runner prints TEMP. Prepare explicit diagnostic assets there:
node .audit/step-5-low-high-browser.cjs --prepare TEMP
# Installed-Playwright replay, if using the non-shared route:
node .audit/step-5-low-high-browser.cjs --browser TEMP
```

[Runner](run-step-5-low-high-audit.py), [engine](step-5-low-high-audit.mjs),
[browser support](step-5-low-high-browser.cjs), [evidence](step-5-low-high-evidence.json).
Default replay checks Node results, delivered HTTP and preservation against
pinned evidence; --shared-preview additionally waits for browser.json before
cleanup. The browser support script also provides an installed Playwright
fallback; this session used the required shared preview, not that fallback.
No browser or npm dependency was downloaded. Local port bindings required the
existing execution sandbox's approved escalation; no delivered file was
changed to bind the random ports 48061/46775; the final parity recheck used 46265/48345.

Coverage also includes 100 live bags per run; hold/retrieval and fresh clocks;
all seven obstructed ghosts/drop points/welds; adjacent/nonadjacent compaction;
grounded boundary/successful/failed/fifteenth/sixteenth resets; ordinary and
kick descent; ledge and upward return; normal/PC 1–4, full/mini four facings,
zero/single hard/timed locks, double/triple/fifth kick, combos/B2B/old levels;
blocked spawns and retrieved hold, whole/partial hidden locking, terminal
inertness and three natural top-out/restart bag seeds. Browser key events,
held-repeat and soft-entry checks, unchanged RAF formula traces at every level,
layout geometry and screenshot inspection supplement engine records.

This is focused testing, not exhaustive state-space or endurance coverage.
The invalid exploratory travelling-full-spin fixture hit a front corner early
and was discarded; the legal single-clearing mini control above replaced it.
The audit's initial port sandbox denial and JSON capture/coordinate-adapter
corrections were harness issues, not implementation findings. All original and
copied delivered hashes match; every owned temporary copy/server/log and the
shared browser tab were removed. The helper temp scripts are removed as well.
No unrelated server was stopped. Prior ranking entries retain identical data.
Final render/verify results and audit-file hashes are recorded in evidence.
Quota recording, final site publishing and isolated-project archival remain
orchestrator work.
