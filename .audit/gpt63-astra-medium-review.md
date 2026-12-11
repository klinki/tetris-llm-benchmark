# GPT-6.3 Astra medium independent audit

**2026-12-11, Europe/Prague. Reviewer: GPT-6.1 Sol, xhigh, Codex / T3 Code.**
Run `gpt-6.3-astra-medium`, GPT-6.3 Astra medium, T3 Code / Codex.
Actual reviewer identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a26708-3d87-7133-8765-4672ba86484b**, turn
`01a26708-3f5f-7683-96dd-f0a205e105d2`. The rollout path is recorded in
[evidence](gpt63-astra-medium-evidence.json), together with this
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A00371ecd-f390-42e5-86c4-eaa7c160cc88%3Adelegate-task%3Aaudit-gpt63-astra-medium).
The own-thread T3 record independently confirms Codex / gpt-6.1-sol.
I performed this audit myself, without delegation. No tested-model transcript,
other run transcript/native session or `~/.t3` file was read. Generation
effort, elapsed time, tokens, cost and quota have no quality-score effect.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a26708-3d87-7133-8765-4672ba86484b`). Codex quota used by this review (plus plan): 5-hour 17→2% (-15 points), Weekly 95→96% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 4.0 | 5.0 | 9.0 | 9.5 | 9.0 | **6.25** | 3 major, 3 minor |

Correctness `10−3×1.5−3×0.5=4.0`. Weighted
`4×.40 + 5×.20 + 9×.20 + 9.5×.10 + 9×.10 = 6.25`.
The game builds, passes all seven unchanged own cases and is playable as
**Prism Fall**, a custom polyomino game. No critical startup/unusable-engine
finding applies. All 121 previous ranking entries retain identical data.

## Findings

Coordinates use the native visible field, x=0..11, y=0..19. Piece IDs refer
to the delivered `shapes` array. The origin is its prism center; fixtures
set only the native board/pose/clocks, then call delivered actions. No
canonical T/I/O, spin flags or replacement rule bodies are injected.

1. **Major — Custom pieces and generic kicks replace tetrominoes and SRS.**
   `src/game.ts:1–50,67–71,82–93,154–164` defines cell counts
   **5,3,3,5,5,5,5**. None is a four-cell tetromino in any orientation:
   all 28 native orientation cardinalities differ from standard Tetris.
   Reproduce with native id2 at `(5,4)`: a hard drop welds three cells,
   expected four for any standard piece. Rotation is about the prism tile
   and always tries the same ten offsets, rather than the transition-specific
   I/JLSTZ SRS tables. All 48 diagnostic ordered lists differ; the ordinal
   labels in that comparison do not establish a canonical piece mapping.
   The 672 real native rotations around walls/floor/ceiling/obstacles remain
   collision-free. Internal native rotation safety does not prove SRS.
   Shape/kick substitution is one major, matching Astra6.3 low and Sol6.2
   low/high, rather than one finding per piece or transition.

2. **Major — Replacement line/prism scoring omits Guideline scoring.**
   `src/game.ts:179–199` awards `100×rows²` plus combos and prism bonuses;
   there is no spin history, full/mini detector, B2B or perfect-clear state.
   Put native id2 at `(5,19)`, id1 at `(5,18)`, or id0 at `(5,18)`, fill
   the complement of its cells in the bottom 1/2/3 rows, keep a marker at
   `(0,5)`, and hard-drop zero rows. Actual ordinary scores are
   **100/400/900**, expected **100/300/500**. Remove the marker: all three
   boards empty, but PC totals remain **100/400/900**, expected
   **900/1500/2300**. For the prism substitution, fill row19 except x4..6,
   make x0,x1 negative prism IDs, place id2 at `(5,19)`, keep `(0,5)`:
   its center supplies a third prism, yielding **600**, expected100.
   Combos work: a second consecutive non-PC single adds150. Old-level
   crossing scoring also works: a single starting at nine lines adds100
   and reaches level2. No native orientation spans four rows and no T
   tetromino exists; canonical Tetris/B2B and full/mini/HD-SPIN-1 travel/
   zero-distance controls are inexpressible. Their missing features are
   established by source, not claimed as passing controls. The related
   scoring substitutions and omissions form one major, matching the low
   effort's scoring group; no sector-clearing or missing-combo claim applies.

3. **Major — Gravity follows a different curve.** `src/game.ts:117–119`
   uses `max(50,900×.82^(level−1))`. Fresh level1 first descent occurs at
   **900ms**, expected1000; level2 at **738ms**, expected793; level10 at
   **151ms**, expected65. Levels1–20 are measured independently in1ms steps.
   Unlike low, medium correctly advances every ten lines, including
   9→10 and19→20 boundaries; no level-progression defect is claimed.
   This remains the same required-gravity major used for Astra6.3 low and
   the custom-game Sol6.2 high calibration. The high-level floor receives
   no separate deduction.

4. **Minor — The visible field is 12×20 rather than 10×20.** Exported
   `width=12,height=20` govern storage, collision, full-row clearing and the
   canvas grid; both screenshots independently show twelve columns.
   The expected visible playfield is ten columns by twenty rows. This is
   the same nonblocking field-fidelity minor as low's12×21 and the custom
   Sol6.2 low/high fields, separate from geometry/scoring majors.

5. **Minor — Lower descent retains exhausted lock time and reset usage.**
   Native id2 at `(1,12)`, supports `(0,13),(1,13)`. Make fifteen
   successful alternating Right/Left moves starting Right; the piece ends
   at x2/resets15. Advance490ms, Right twice off the support. With1ms ticks,
   it lands at y19 **6300ms** after departure and locks at **6310ms**,
   expected6800ms after a fresh500ms lower-floor delay. The unspent control
   locks6800ms. A second control spends the same15 resets without the490ms
   wait, leaves the ledge, descends to y19, advances400ms, moves Right and
   advances100ms: actual five stored cells including the two supports,
   expected only the supports with the bar still active after its renewed
   reset. Real keys/RAF reproduce that allowance failure in both viewports.
   `tick()` changes y without renewing lower-row lock state; `adjust()`
   renews only grounded actions below15. Related clock/budget retention
   is one minor, matching low and Astra6.2 low/medium.
   Controls pass499/500ms, ordinary movement reset, failed-wall preservation,
   a full fifteenth reset and refusal of a sixteenth, same-height airborne
   return, fresh hold clocks and contact at1/10/100ms partitions. There is
   no airborne lock or premature fifteenth-reset finding. At60Hz, floating
   accumulation can defer an exact boundary by one callback; no early-contact
   deduction is made.

6. **Minor — Down entry can immediately consume two soft-drop rows.**
   Fresh native id2 at `(5,4)`, fall/lock/reset clocks0. Advance800ms of
   normal gravity (no descent yet), then press real ArrowDown. Before any
   frame advances, actual **y6/score2**, expected at most the allowed one
   immediate entry row (**y5/score1**). A1ms callback preserves the two-row
   result. Fresh-clock control moves one row/point; release stops the boost.
   `main.ts`'s ArrowDown action calls `game.tick(35,true)`: the old800ms
   clock immediately causes one soft row, then the synthetic35ms causes
   another. Engine-only `tick(1,true)` converts the old clock to only one
   row; both Chromium views establish the additional controller behavior.
   This is the same soft-entry timing minor as Step5 and Astra6.2 max,
   even though the burst here is smaller. It is separate from the lower-row
   lock finding. The low effort has at most one immediate entry row and
   did not receive this deduction.

## Calibration and category rationale

Primary calibration is [Astra6.3 low](gpt63-astra-low-review.md), **6.05**:
the same three broad majors and field/lock minors apply. Medium has a
separate Down-entry minor, while its repeated-piece redraw works; it is
not charged for low's stale-rendering defect. Its ten-line progression and
combo control pass; those reduce the scope of the existing groups without
changing their established severity. The corrected redraw is exercised with
actual seed147 consecutive-bag id2 repetition, six real drops, support
`(0,1)`, four Left inputs from actual spawn `(5,0)`, and500ms of RAF:
the next id2 appears immediately at `(5,0)` and both canvases change.
No queue mutation or substituted rule is used. The screenshots show both
the new active bar and its ghost, unlike low's stale-lock screenshots.

[Sol6.2 low/high](gpt62-sol-review.md) supports grouping custom geometry/
kicks, replacement scoring, field fidelity and lower-row state consistently.
[Astra6.2 low](gpt62-astra-low-review.md),
[medium/high](gpt62-astra-medium-high-review.md) and
[Astra6 low](gpt6-astra-low-review.md) implement actual tetromino Tetris;
their higher correctness is not a family-based expectation. No deduction
for each missing bonus, each unavailable canonical fixture, spawn placement,
optional features, or unresolved automatic-gravity spin history. No defect
is charged again numerically in another category.

**Own tests5.0:** seven unchanged, real Node cases pass. Coverage includes
50 helper bags (every ID exactly once), actual CW/CCW reversibility for all
seven native pieces and one exact bar wall-kick outcome, restricted hold
and retrieval preserving the queue, one interval of gravity and35ms soft
drop, ghost landing cells and exact hard-drop points, a grounded499ms/
successful movement/499+1ms reset, an exact prism single/empty board/9→10
level crossing with faster interval, and blocked spawn plus inert subsequent
drop/hold/tick. This modestly exceeds low's4.5 smoke coverage with all-kind
real rotation, an explicit movement-reset boundary and gravity/level cases;
it remains below Sol6.2 high5.5's seeded broader scoring/compaction coverage.
The50 bags are helper calls, not50 actual queue streams. There is no seeded
RNG, canonical state/all-kick oracle, obstructed ghost independence, ordinary
multirow/advanced scoring, exact gravity curve, reset cap/ledge/contact,
hidden boundary, restart, browser/input or draw-transition test. Audit probes
earn no own-test credit; incorrect game rules do not themselves lower this
score.

**Code9.0:** readable strict TypeScript with a DOM-free engine, typed poses
and points, shared geometry/drawing, focused canvas controller and a bounded
fixed-file server. State ownership and timing remain inspectable without
opaque numeric flags or complex abstractions. Mutable public board/queue/
pose and global Math.random (no injected RNG seam) are modest limits. Some
HTML formatting is dense, but the TypeScript and CSS are consistently laid
out. Rule substitutions and input defects are charged under correctness.
**Simplicity9.5:** two direct TS modules, one tiny server, a compiler/Node-test
workflow and no runtime dependency/framework. Helpers are reused, and the
small design remains readable rather than code-golfed. Same tier as low.

**Browser UX9.0:** seven clear colors, sharp square tiles, outlined ghost,
hold with used-state dimming, five distinct next previews, visible score/
level/lines/progress, keyboard legend, clear pause/game-over/R overlays and
line/prism feedback. P and both pause/resume buttons work. Real keyboard
controls include Left/Right/Up/X/Z/LeftCtrl/Down/Space/C/P/R; explicit155ms
initial/50ms repeat for horizontal keys works. Seven mobile pointer/touch
buttons all work (hold, both directions, both rotations, Down and drop).
Both1280×800 and390×844 fit without scrolling/overflow; desktop board is
385.91×643.17 at `(447.05,106.92)`, phone241.48×402.47 at `(8.86,183.45)`.
The phone moves all support beside the board, rather than shrinking the
desktop three columns. Its seven-button footer is372.27×40.91 with13.42px
text. All next pieces, hold and stats remain visible, and the four normal/
automatic-lock screenshots were inspected. Supporting phone labels remain
small; hold/next canvases lack content labels/live announcements, and no
DPR scaling or persistence is provided. These are category limits, not new
correctness findings. Useful responsive play and complete pointer controls
place it above low8.0 and Astra6.2 medium8.5, comparable with Astra6.2 high9.0.

## Coverage, preservation and reproduction

Read AGENTS.md, the supplied task/reviewer brief, TETRIS.md, SPEC.md/HD-SPIN-1,
the ranking rubric/calibrations, and every delivered source/test/HTML/CSS,
server, README, lockfile, manifests/config and ignore file. All **11**
non-generated delivered files have SHA-256 hashes in evidence and are
asserted unchanged in both copied and delivered folders. `STATISTICS.md`
is excluded. No delivered source/test/config/report was edited, installed,
compiled or served in place.

Fresh random disposable copies run `npm ci --ignore-scripts --offline`,
explicit `npm run build`, then unchanged `npm test` (**7/7**). Installed
TypeScript5.9.3, Node26.0.0, npm11.17.0, Python3.14.5 and root Playwright1.64.0
with Chromium156.0.8078.4 are recorded. No dependency/browser download.
The same engine fixtures execute in Node and served Chromium at both sizes,
with identical outcomes:

- 28 native orientations,48 diagnostic ordered kick lists and672 legal
  native rotations,100 actual seven-piece bags across ten LCG seeds,
  hold/retrieval/queue preservation, seven independently obstructed ghosts,
  exact drop points and native weld counts.
- Stationary499/500ms, ordinary/reset-cap/failed-action/ledge/new-lowest/
  retained-clock/same-height paths, chronological contact partitions, fresh
  hold phase, fresh/old soft entry, and60/144Hz descent over1801ms.
- Native1–3 normal/PC clears, prism substitution, exact second-single combo,
  old-level scoring, nonadjacent visible compaction, gravity levels1–20,
  ten-line boundaries, blocked spawn, terminal guards, natural game over
  and fresh constructor/R restart bags.
- No canonical T/full/mini/four-row/B2B/HD-SPIN-1 fixture is expressible.
  Above-top minos are always rejected and there is no hidden storage; legal
  partial/wholly-hidden lock fixtures are unavailable. Invalid negative-row
  poses were not forced into place(). No hidden-lock-out pass is claimed.
- Actual browser keys/controlled RAF verify input, pointer controls, pause,
  Down release,15-reset cap/lower-floor state, game over/restart, fresh bags,
  ghost pixels, support layout and seed147 automatic redraw. No page error
  or failed required asset occurs.

Instrumentation appends observation/reset/draw accessors to the served main
response and supplies deterministic RNG/RAF time; no application rule body
changes. Global Math.random is seeded in audit processes because the engine
has no RNG constructor seam. Only sacrificial objects reject collision to
enumerate ordered kicks. Copied server binding alone changes from
8321/localhost to a free41000–49999/127.0.0.1 and is restored before hashes.
All owned servers, browsers, copies, logs and PNGs are removed, including
handled failures. PNG hashes and the inspection list remain in evidence.
The initial browser assertion distinguished JavaScript -0 from0 for a bar's
spawn y; the audit normalizes that comparison. It was an audit assertion
refinement, not a delivered implementation change or defect.

This focused source/Chromium audit is not exhaustive state-space exploration,
cross-browser certification, a long-session playtest, or physical touch/DPI
testing. Replay pins actual outcomes, including known defects; passing the
runner is a reproducibility check, not a conformance certificate.

```sh
python3 .audit/run-gpt63-astra-medium-audit.py --offline
python3 .audit/run-gpt63-astra-medium-audit.py --offline --review
python3 .audit/run-gpt63-astra-medium-audit.py --offline --engine-only
# Intentionally refresh outcomes and inspect temporary PNGs before cleanup:
python3 .audit/run-gpt63-astra-medium-audit.py --offline --record --review
```

[Runner](run-gpt63-astra-medium-audit.py),
[engine probes](gpt63-astra-medium-audit.mjs),
[browser probes](gpt63-astra-medium-browser.cjs),
[evidence](gpt63-astra-medium-evidence.json).
Reviewer quota recording, completed-review readback and isolated run-project
archival remain the orchestrator's responsibilities. This auditor does not
modify registry/pricing/statistics, commit, push or archive.

Final report checks: `python3 scripts/benchmark.py render` and
`python3 scripts/benchmark.py verify` both pass. All121 previous ranking
entries and all124 protected registry/pricing/statistics files remain
unchanged. Only the new score, audit artifacts and generated leaderboard/
ranking ordinals change.
