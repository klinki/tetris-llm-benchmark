# GPT-6.3 Astra low independent audit

**2026-12-11, Europe/Prague. Reviewer: GPT-6.1 Sol, xhigh, Codex / T3 Code.**
Run `gpt-6.3-astra-low`, GPT-6.3 Astra low, T3 Code / Codex.
Actual reviewer identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a266ef-8a0a-75c0-b58d-879f546884ac**. The rollout path and turn ID are
in [evidence](gpt63-astra-low-evidence.json), together with the
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Af06c45aa-1faf-4fad-9af6-d7c06cb7a2c3%3Adelegate-task%3Aaudit-gpt63-astra-low).
The own-thread T3 record independently confirms Codex / gpt-6.1-sol.
I performed this audit myself without delegation. No tested-model transcript,
other run transcript/native session or `~/.t3` file was read. Generation
effort, elapsed time, tokens, cost and quota have no quality-score effect.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a266ef-8a0a-75c0-b58d-879f546884ac`). Codex quota used by this review (plus plan): 5-hour 3→13% (10 points), Weekly 93→94% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 4.0 | 4.5 | 9.0 | 9.5 | 8.0 | **6.05** | 3 major, 3 minor |

Correctness `10−3×1.5−3×0.5=4.0`. Weighted
`4×.40 + 4.5×.20 + 9×.20 + 9.5×.10 + 8×.10 = 6.05`.
Half-point categories and the existing 40/20/20/10/10 weights apply.
The implementation builds, passes all six unchanged own tests and is playable
as **Prism Fall**, a custom polyomino game. No critical startup/unusable-engine
finding applies. The 120 previous ranking entries retain identical data.

## Findings

Coordinates use the native visible field, x=0..11, y=0..20. Piece IDs refer
to the delivered `shapes` array. Only native pieces are used; no canonical
T/I/O or new rule body is injected to manufacture a conformance result.

1. **Major — Custom pieces and generic kicks replace tetrominoes and SRS.**
   `src/game.ts:1–7` defines pieces with cell counts **3,3,5,5,5,5,5**.
   None is a four-cell tetromino in any orientation: all 28 diagnostic
   orientation cardinalities differ from standard Tetris. `rotate()` rotates
   around each shape's current bounding rectangle and tries the same seven
   generic kicks, with an additional bounding-box offset, instead of the
   transition-specific I/JLSTZ SRS tables. All 48 diagnostic ordered candidate
   lists differ. Reproduce with native id0: an unobstructed hard drop welds
   three cells, rather than four. The 672 real native rotations around walls,
   floor, ceiling and obstacles remain collision-free; that internal property
   does not establish canonical SRS conformance. Shape and kick substitution
   form one major, matching the custom-piece Sol6.2 low/high calibration.

2. **Major — Sector clearing and replacement scoring omit Guideline scoring.**
   Put native id0 at `(4,20)`, id1 at `(4,19)`, or id2 at `(4,18)`, fill the
   complement of its cells in the bottom 1/2/3 rows, keep a marker at `(0,5)`,
   and hard-drop zero rows. Actual ordinary scores are **100/400/2700**,
   expected **100/300/500**. The triple also counts four 3×3 sectors, inflating
   its score. Remove the marker: all three boards empty, but PC totals are
   **100/400/2700**, expected **900/1500/2300**. Two consecutive non-PC singles
   each add100; the second should add150 with its combo. For a direct clearing
   example, id0 at `(0,18)` over a filled 3×2 block at x0..2,y19..20 clears
   all nine cells for150 with zero lines; regular Tetris would preserve those
   cells and award zero lock points. There is no spin history, full/mini
   detector, combo, B2B or PC state. No native orientation spans four rows,
   and no T tetromino exists, so canonical Tetris/B2B and HD-SPIN-1 travel/
   zero-distance controls cannot be expressed. These are absent features,
   not passing spin controls. All related scoring/sector manifestations form
   one major, matching Sol6.2 high's replacement scoring group.

3. **Major — Gravity and level progression use different rules.** Fresh
   level1 first descent occurs at **900ms**, expected1000; level2 at
   **729ms**, expected793; level10 at **136ms**, expected65. The engine uses
   `900 × .81^(level−1)` with a35ms floor. Its level is
   `1 + floor((lines + prisms)/8)`: eight lines already give level2, expected
   level1 until ten lines, and eight sector clears advance the level with
   zero lines. The first-fall curve at levels1–20 and the 7/8/9/10-line and
   sector-only boundaries are recorded. Curve and progression share one major
   under the Sol6.2 high/Luna calibration; the high-level floor receives no
   additional deduction.

4. **Minor — The visible field is 12×21 rather than 10×20.** Exported
   `width=12,height=21` govern storage, collision, full-row clearing and the
   canvas grid. Both screenshots independently show that grid. This follows
   the nonblocking field-fidelity minor for custom-piece Sol6.2 low/high,
   separate from their geometry/scoring majors.

5. **Minor — Lower descent retains exhausted lock time and reset usage.**
   Native id0 horizontal at `(0,12)`, supports `(0,13),(1,13)`. Make fifteen
   successful alternating Right/Left moves starting Right; the piece ends
   at x1, resets15. Advance490ms, Right twice off the support. It lands at
   y20 **7200ms** after departure and locks at **7210ms**, expected7700ms
   after a fresh500ms lower-floor delay. The unspent control locks at7700ms.
   A second control spends the same15 resets without the490ms wait, leaves
   the ledge, descends to y20, advances400ms, moves Right and advances100ms:
   actual five stored cells including supports, expected only the two
   supports with the piece active after a renewed reset. Actual keys/RAF
   reproduce the latter in both viewports. Related lower-row timer and budget
   retention share one minor, as in Astra6.2 low and Sol6.2 low/high.
   Controls pass:499/500ms, ordinary reset, failed-wall preservation, the full
   fifteenth reset, refusal of a sixteenth, same-height airborne return, and
   chronological contact at1/10/100ms partitions. There is no airborne lock
   or premature fifteenth-reset finding.

6. **Minor — A repeated shape can leave the new piece and next queue undrawn.**
   Use injected LCG seed54, make six real hard drops clearing the stack
   between placements. The current id0 is the last piece of its bag and the
   next queue starts `0,6,4,2,5`, a legitimate repeated id at the bag boundary.
   Clear the old stack, add support `(0,1)`, and move Left four times from
   actual spawn `(4,0)` to `(0,0)`. Advance500ms through real RAF callbacks:
   the bar locks and the next id0 spawns at `(4,0)`, over=false; the queue is
   now `6,4,2,5,1`. Actual board and next canvases remain **byte-identical**
   to their pre-lock images, and the active bar at x4 plus its floor ghost
   are absent. They remain unchanged for another899ms. Right redraws both.
   Expected an immediate redraw after every lock/spawn/queue change.
   `main.ts` snapshots only y and the `cells` array reference around `tick()`;
   a repeated shape at y0 preserves both, so its frame condition misses the
   transition. No queue or rule-body mutation is used. Desktop and phone
   keys/RAF reproduce this, with separate inspected stale-lock screenshots.
   This is one presentation minor, calibrated to Step5's automatic-lock
   preview finding; this version also temporarily hides the replacement piece.

## Calibration and category rationale

The closest comparison is [Sol6.2 low/high](gpt62-sol-review.md), whose custom
polyomino implementations received a single geometry/kicks major, one broad
scoring major, a field minor, and a grouped lock minor. Its high effort also
has a wrong gravity/progression major. The same grouping is used here, with
the additional reproduced redraw minor. The earlier
[Astra6.2 low](gpt62-astra-low-review.md) and
[Astra6 low](gpt6-astra-low-review.md) implement actual tetromino Tetris;
their higher correctness is not a family-based expectation. No critical
failure, separate penalty for each missing bonus, or deduction for every
unexpressible canonical fixture is applied. Missing optional touch controls,
native OS repeat, spawn placement, the open high-level gravity floor policy
and unresolved automatic-gravity spin history receive no correctness finding.

**Own tests4.5:** six real, deterministic Node tests cover an initial
seven-unique set plus replenishment of a later bag, hold restriction and
retrieval after placement, one native bar wall-kick outcome, a45ms soft-drop
point and499/500ms lock boundary, an exact ghost/native row-sector overlap
score and cleared cell, and blocked spawn plus inert subsequent hard drop.
All six pass unchanged. The overlap case is meaningful for the delivered
game; it does not cover ordinary multirow/advanced Guideline scoring.
There are no canonical shape/all-kick assertions, randomized bag properties,
reset cap/ledge/retained-clock cases, gravity/levels, full/mini/B2B/combo/PC,
hidden boundary, restart, browser/input or draw-transition assertions.
This is comparable to Sol6.2 low4.5 and slightly broader than Astra6.2 low4.0's
five smoke cases. My probes earn no own-test credit.

**Code9.0:** readable, strict, dependency-free TypeScript with a DOM-free
engine, injected RNG, small named methods, one canvas controller and a
bounded fixed-file server. State ownership and timing are easy to inspect.
The code remains compact without deeply nested expressions, opaque numeric
rule flags or a large abstraction layer. Some initializers, nested drawing
loops and HTML/CSS are compressed, and mutable board/queue/pose state is
public. These are modest maintainability limits. The game-rule substitutions
and redraw defect are charged under correctness, not deducted again here.
**Simplicity9.5:** two direct modules, no runtime package/framework, a tiny
server and one compiler/test workflow. Geometry and tile drawing helpers are
reused. The line count by itself earns no credit; the small design is readable
and proportionate, matching the very direct Sol6.2 low9.5 implementation.

**Browser UX8.0:** clear distinct colors, grid, sharp tiles, outlined ghost,
square hold/five-next previews, visible score/level/rows/sector count, keyboard
legend, P and button pause/resume, blur pausing in the source, and a clear
game-over/R restart overlay. Real Left/Right/Up/X/Z/LeftCtrl/Down/Space/C/P/R
and pause/resume buttons work in both viewports. Desktop board is
342.95×600.16 at `(468.53,84.97)`; phone board is181.44×317.52 at
`(104.28,263.36)`. Documents fit1280×800 and390×844, with all side panels
visible and no horizontal overflow. Both final normal and stale-lock
screenshots were inspected. The phone scales the three-column layout down
instead of reorganizing it: legend text is6.44px and footer7.30px, limiting
readability despite complete fit. No touch gameplay controls, custom DAS/ARR,
live game announcements or labels for the hold/next canvas contents; the
board has an accessible label. Optional omissions and the numerical redraw
deduction are not charged a second time. This balances stronger pause UX
against the small phone presentation, alongside Astra6.2 low's8.0.

## Coverage, preservation and reproduction

Read the supplied task, AGENTS.md, reviewer brief, SPEC.md/HD-SPIN-1, scoring
methodology, calibration reviews and the delivered source/tests/HTML/CSS,
server, README, lockfile, manifests, tsconfig and ignore file. All **11**
non-generated delivered files have SHA-256 hashes in the evidence and were
asserted unchanged in both the copied and delivered folders. `STATISTICS.md`
is excluded as instructed. No delivered implementation or own assertion was
changed, compiled, installed or served in place.

Fresh random disposable copies run `npm ci --ignore-scripts --offline`,
explicit `npm run build`, then unchanged `npm test` (**6/6**). Installed
TypeScript5.9.3, Node26.0.0, npm11.17.0, Python3.14.5 and root Playwright1.64.0
with Chromium156.0.8078.4 are recorded. No browser/dependency download.
The same engine fixtures execute in Node and in served Chromium at1280×800
and390×844, with identical outcomes:

- 28 native orientation inspections, all48 diagnostic ordered non-O kick
  captures and672 unmodified collision-checked native rotations. There is
  no valid SRS identity mapping; cardinality already excludes all28 states.
- 100 actual seven-piece bags across ten RNG seeds, hold restriction and
  retrieved orientation, five-next availability, seven obstructed independently
  calculated ghosts, native weld counts and exact soft/hard-drop points.
- Stationary499/500ms, resets/cap/failed actions, landing partitions, ordinary
  and exhausted ledges, new-lowest timing, same-height return, fresh hold
  clocks, fresh and800ms-old soft entry, and60/144Hz descent over1801ms.
  Soft entry converts old gravity into at most one immediate row, so no
  multirow-burst defect is claimed.60Hz floating accumulation can defer an
  exact boundary by one callback; no early-contact deduction is made.
- Native1–3 normal/PC clears, exact second-single combo comparison, sector
  clearing, old-level clear scoring, nonadjacent visible compaction, gravity
  levels1–20, level boundaries, blocked spawn, terminal guards, natural
  game-over and fresh constructor/R restart bags. No canonical T/full/mini,
  four-row Tetris/B2B or HD-SPIN-1 fixture is expressible. Their feature
  absence is established by the delivered definitions and scoring source.
- Above-top minos are always rejected by native collision and there is no
  hidden storage. Partial/wholly-hidden legal lock fixtures are unavailable;
  I did not force invalid negative-row poses into `lock()` and label the
  resulting behavior as a game defect. No hidden-lock-out conformance pass
  or reachability claim is made. Ordinary blocked spawn is independently tested.
- Actual browser keys and controlled RAF exercise hold, pause, Down entry,
  cap/lower-floor clocks, game over/restart, fresh seven-piece restart bags,
  ghost pixels, hold/next/status layout and seed54's repeated-piece redraw.
  No page error or required-asset failure occurs; favicon404 is ignored.

Browser instrumentation appends observation/reset/draw accessors to the served
main response and supplies deterministic RNG/RAF time; no application rule
body is replaced. Only sacrificial objects reject collision to enumerate
kick candidate order. The shared T3 preview separately loaded the unmodified
page as Prism Fall; its desktop screenshot/accessibility tree was inspected
and the owned tab closed. The requested installed Playwright harness supplies
the numeric desktop/phone evidence. Only each copied server's network binding
changes, from8321/localhost to a free41000–49999/127.0.0.1, then is restored
before copied-file hash checks. All owned servers, browsers, copies, logs and
PNGs are removed, including handled failures. PNG hashes remain in evidence.

This is a focused Chromium/source audit, not an exhaustive state-space proof,
cross-browser test, long-session playtest or physical touch/DPI certification.
The initial blocked-spawn audit fixture filled a complete row, which the game
correctly cleared; the final fixture uses only central blocking cells. The
refresh comparison moved1ms away from an exact floating-point boundary.
Additional browser evidence was added after source inspection identified the
redraw omission. These are audit harness refinements, not delivered changes.

```sh
python3 .audit/run-gpt63-astra-low-audit.py --offline
# Pause for screenshot inspection, then delete all owned artifacts:
python3 .audit/run-gpt63-astra-low-audit.py --offline --review
# Engine only / intentional evidence refresh:
python3 .audit/run-gpt63-astra-low-audit.py --offline --engine-only
python3 .audit/run-gpt63-astra-low-audit.py --offline --record --review
```

[Runner](run-gpt63-astra-low-audit.py),
[engine probes](gpt63-astra-low-audit.mjs),
[browser probes](gpt63-astra-low-browser.cjs),
[evidence](gpt63-astra-low-evidence.json).
Normal replay asserts the recorded actual outcomes, including known defects;
a successful runner is a reproducibility check, not a conformance certificate.
Reviewer quota recording, final review completion readback and isolated run
project archival remain the orchestrator's responsibilities. This auditor
does not modify the registry, pricing or statistics, or commit/push/archive.

Final report checks: `python3 scripts/benchmark.py render` and
`python3 scripts/benchmark.py verify` both pass. All120 previous ranking
entries and all protected registry/pricing/statistics files remain unchanged.
