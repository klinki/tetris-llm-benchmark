# MiniMax M4 max independent audit

**2026-12-05, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `minimax-m4-max`. Final reviewer actual identity read from my own native
Codex `turn_context`: **model=gpt-6.1-sol, effort=xhigh**; native session
**01a24357-aa2b-7360-a6fd-6bed8a674b0b**, turn
`01a24357-abe4-71b0-bf28-5d6205d73ce7`. The exact rollout path and native
metadata are in [the evidence](minimax-m4-max-evidence.json).
[Audit MiniMax M4 (max) run, continued](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A6c87f76e-36cb-4719-af45-831bf70b2e56%3Adelegate-task%3Ab42733b0-3fbe-4ef1-a3ad-5c5af25c1c1d)
metadata confirms Codex, gpt-6.1-sol and a subagent relationship. I reused the
preserved probes and prior evidence as instructed, read the implementation and
own tests, reran the fresh-copy runner, added independent spot checks, inspected
all four final screenshots and reached the scores below myself. Prior reviewer
session `01a2434b-111a-7d60-aff6-b3be516f363f` is retained as predecessor
provenance from its evidence; I did not read that session's transcript.
I did the final verification and scoring without further delegation. No
tested-model transcript, other-run transcript or `~/.t3` file was read. The
own-thread metadata read returned one character of my own commentary.
Generation effort, time, tokens, cost and quota have no quality-score effect.
Orchestrator quota recording and run-project archival remain separate parent
responsibilities.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a24357-aa2b-7360-a6fd-6bed8a674b0b`). Codex quota used by this review (plus plan): 5-hour 1→16% (15 points), Weekly 0→3% (3 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 8.0 | 7.5 | 9.0 | 9.0 | 8.5 | **8.25** | 4 minor |

Correctness `10−4×0.5=8.0`; weighted
`8×.40 + 7.5×.20 + 9×.20 + 9×.10 + 8.5×.10 = 8.25`.
The delivery builds, passes **29/29 unchanged own tests**, and plays at
1280×800 and390×844. No critical or major defect was confirmed.
Passing audit assertions reproduce known defects as well as conforming paths.

## Confirmed findings

Coordinates use canonical SRS origins and visible x=0..9/y=0..19. Native
storage adds20 to y; O's native col is canonical x+1. Fixtures initialize
legal board/pose and clocks only. Rotations, drops, scoring and locks use the
delivered game methods; no rule body or spin eligibility is substituted.

1. **Minor — Landing frames shorten the lock delay.**
   Fresh O r0 at **(3,17)**, empty board, level1 and zero clocks. Advance
   **990ms** in at most16ms steps, then **16ms**, then **483ms**, then **1ms**.
   There are zero stored cells at1489ms and **four at1490ms**. Gravity reaches
   the floor at1000ms within the landing frame; expected a full500ms of
   grounded time, locking at1500ms. `update()` performs gravity first and
   then adds the *whole* elapsed update to the lock clock if grounded
   ([game.ts](../minimax-m4-max/src/game.ts#L82), lines82–102).
   The same frame callback reproduces this in both Chromium viewports.
   Added spot checks with16ms and100ms landing frames both lock at1490ms;
   the lock timer incorrectly receives the entire16ms/100ms frame.
   The one-ms stepped ledge/retained-clock results also include the contact
   tick itself; they are manifestations of this one timing issue.

2. **Minor — Down entry converts old gravity time into scored soft rows.**
   Fresh O r0 at **(3,0)**, empty board and level1. Advance **800ms** with
   normal gravity, call `setSoftDrop(true)`, then advance **1ms**. Actual:
   **y16 and16 points**. Expected no burst from the old800ms: a fresh50ms
   soft cadence has not elapsed (even an immediate-entry policy would allow
   only one row). Real ArrowDown and1ms through the unchanged application
   frame callback give the same16 rows/points at both sizes. Entering Down
   while paused and then resuming reproduces the same burst and is grouped
   here. `setSoftDrop()` changes only a flag; `update()` spends the existing
   `dropTimer` against the new50ms interval
   ([game.ts](../minimax-m4-max/src/game.ts#L142), lines142–144,86–95).
   Fresh-phase Down correctly gives three rows/points in150ms.

3. **Minor — A no-clear placement receives an extra combo award.**
   Fill row19 except column4, put a stray block at **(0,10)** to prevent
   perfect clear, and put I r1 at **(2,16)**. Zero-distance hard drop gives
   the correct **100** for a single. Clear the test stack and place O r0 at
   **(7,18)**; zero-distance hard drop clears no line. Actual score becomes
   **150**, expected **100**: this lock should add **0**, not50.
   The same50-point error follows a Tetris or a T-spin single. A Tetris,
   no-clear O, Tetris sequence therefore totals **2050**, expected2000;
   substituting a final Tetris perfect clear totals **5250**, expected5200.
   B2B continuity and its3200 PC bonus are otherwise correct; these totals
   are not separate defects. Both real-key browser replays give the extra50.
   `scoreLock()` passes `combo+1` before clearing the chain, and the scoring
   helper adds the bonus without checking `lines>0`
   ([game.ts](../minimax-m4-max/src/game.ts#L276), lines276–295;
   [scoring.ts](../minimax-m4-max/src/scoring.ts#L62), line62).

4. **Minor — Restart continues a partial old seven-bag.**
   Instantiate with the audit's documented seeded LCG (seed42), hard-drop
   repeatedly without lateral movement until natural top-out (**12 drops**),
   press the delivered **R** handler, then collect seven active types while
   clearing the board between actual hard drops. Both browser sizes give
   **O,Z,J,T,I,S,O**: six unique types, two O pieces and no L. Expected a
   new opening seven-bag containing each type once. Equivalent Node sequences
   at seeds1,2,42 all have only six unique types. Fresh games pass100 actual
   bags; hold, score, board and clocks reset normally. `restart()` consumes
   the existing bag instead of resetting it
   ([game.ts](../minimax-m4-max/src/game.ts#L171), lines171–184;
   [bag.ts](../minimax-m4-max/src/bag.ts)).

## Calibration and category rationale

The [M3.1 Flash review](minimax-m31-flash-review.md) is the closest family
reference: max6.40 / xhigh8.40 / high7.30 / medium7.20 / low5.65. This M4
run fixes max's malformed I geometry/kicks, missing spin/PC scoring, paused
input and clipped phone well. Its landing defect matches the single minor
in M3.1 max/xhigh/high; its soft-entry burst matches medium's single minor;
its restart defect matches the same-family single minors. The isolated combo
termination award receives one minor, consistent with narrow combo/B2B/PC
arithmetic defects in [Luna PI](luna-pi-review.md) and M3.1 medium. Full spins,
minis, normal clears, PC and B2B remain implemented, so this is not the broad
missing-scoring major assigned to M3.1 max or Qwen Max xhigh.

[GPT-6.2 Astra max9.10](gpt62-astra-xhigh-max-review.md) and
[GLM-5.3 max8.40](glm53-max-review.md) use the same half-point categories
and weights. M4 has four minor findings rather than Astra's one or GLM's
three; effort and family identity earn no scoring preference. Its complete
fifteenth reset and restored lower-row allowance pass. The retained490ms
clock survives an actual fourth-test upward L kick and an airborne interval
without a new low, unlike the erased-clock defect in
[Neon xhigh](gemini-4-neon-xhigh-review.md). No extra reset/retained-clock
finding is charged.

**Own tests7.5:**29 deterministic node:test cases,416 lines including helpers.
They cover ten seeded helper bags and non-consuming peeks; all-state cell
counts and several exact canonical T/I/J/L/S/Z/O states; selected exact kick
lists and an actual forced I wall kick; board bounds/compaction; centered
spawn and next correspondence; walls; actual999/1000ms and multi-row gravity;
499/500ms ground lock and15-reset exhaustion; exact soft/hard points and
welded O cells; integrated single/Tetris/PC4, consecutive B2B Tetrises/combo,
a valid rotated T-spin double and its nonrotation control; restricted/post-lock
hold, blocked spawn/inert movement and rotation/restart, wholly hidden lock-out
and pause freeze. The scoring helper adds normal/spin/mini/level/combo/B2B/PC
point checks. They do not test an independent obstructed ghost, full28-state/
48-transition oracle, trapped/floor rotation, exact15th-versus16th timing,
landing/ledge/retained clocks, soft entry, no-clear combo/B2B continuation,
PC1–3, real mini/fifth-kick/triple/HD-SPIN-1 integration, level crossing,
partial hidden locks, fresh restart bags, keyboard or browser behavior.
This is broader than M3.1 xhigh6.5 and comparable to GLM max7.5, below
Astra max8.5's wider integrated cases. Audit probes add no own-test credit.

**Code9.0 / simplicity9.0:**1,137 source TypeScript lines across ten focused
modules, strict checks and explicit interfaces, with no runtime dependencies.
The engine is DOM-free, RNG is injectable, shapes derive consistently from
spawn data, SRS is direct, and a typed-array board/scoring helper keep state
and operations easy to inspect. Input, renderer, constants and main each
have a clear purpose. Comments are plentiful but usually explain coordinate
origins, timing or invariants. Canvas rendering and native TypeScript/Node
build/test/server workflows add no framework or unnecessary architecture.
Confirmed correctness bugs are not deducted again from these categories.

**Browser UX8.5:**clear Guideline colors, square cells, grid/visible outlined
ghost, centered hold and five next previews, visible score/level/line counts,
clear announcements, pause/game-over text and complete required keyboard
aliases. Custom DAS/ARR, blur release, visibility pause and high-DPI canvas
support assist play. At1280×800 the726×726 canvas and help fit; at390×844
the374×374 canvas, entire170×340 well, previews and wrapped help fit without
horizontal/vertical overflow. The phone scales the single canvas rather than
expanding the well; the board/stat text is small but legible in the inspected
screenshots. There is no touch controller or accessible dynamic game-state
alternative beyond the canvas label; neither is a task correctness deduction.
Four final playing/paused screenshots were visually inspected. Ghost paint
coordinates match all four independent cells and24 hold/next cells are drawn
at each size. No page error or failed application asset; favicon404 excluded.

## Reproduction, preservation and limits

```sh
python3 .audit/run-minimax-m4-max-audit.py --offline
# Pause to inspect PNGs before all temporary artifacts are deleted:
python3 .audit/run-minimax-m4-max-audit.py --offline --review
```

[Runner](run-minimax-m4-max-audit.py), [engine probes](minimax-m4-max-audit.mjs),
[browser probes](minimax-m4-max-browser.cjs), [evidence](minimax-m4-max-evidence.json).
Omit offline if cached npm packages are unavailable. `--engine-only` explicitly
skips Chromium. The installed Playwright1.64.0/Chromium156.0.8078.4 was used;
no browser download. TypeScript is locked at5.9.3. All19 delivered file hashes,
excluding STATISTICS.md and generated dist/node_modules, match before/after
and the copied source matches exactly. Final port41000; temporary server,
browser contexts, browser and random copy/screenshots/logs were removed.
Initial local socket permissions required the authorized elevated audit run;
that environment limitation is not model unavailability or a game finding.
The preserved canvas filters and triple fixture were verified before reuse.
The final reviewer added explicit restart-sequence/contact-partition results,
a fresh gravity-formula oracle and retained-clock assertions; no implementation
changed. Both full disposable verifications agreed with the preserved outcomes.

The Node engine and each served Chromium engine return identical complete
results:28 canonical states,48 ordered non-O kick lists and576 real first-fit
CW/CCW rotations including walls/floor/obstructions/hidden rows;100 live bags;
hold, seven obstructed ghosts/exact drops/welds and row compaction; lock/reset/
cap/failed actions/airborne/ledge/new-low/retained clocks;20 gravity levels and
60/144Hz remainder checks; normal1–4, pre-clear level crossing, PC1–4/B2B-PC,
combo/B2B continuation and break; full/mini zero/single hard and timed locks,
full double/triple, four mini facings, real fifth-kick promotion, nonrotation/
two-corner/failed-action controls and HD-SPIN-1/manual-soft history; blocked
spawn/terminal actions/hidden lock-out/partial continuation/restart. Real host
keys independently replay the required controls, Down-entry burst, landing,
no-clear combo, HD-SPIN-1, natural top-out/R and the defective restart bag.

Coverage is deterministic sampling, not exhaustive random gameplay or every
reachable stack. Kick lists are inspected through delivered getKicks; rotation
outcomes use real collision logic without overrides. Only emitted main.js gets
observation accessors; the browser scheduler controls RAF/time and forwarding
canvas wrappers record paint calls. The game/input/renderer bodies, HTML, server,
authored tests and source remain unchanged. The retained-clock/new-low tests
use legal board/pose fixtures; no claim is made that every fixture stack was
built from an empty board. The early blocked-spawn adapter was corrected to
include native hidden spawn rows before final assertions. Automatic-gravity
spin history remains unresolved under HD-SPIN-1 and earns no deduction.
Physical touch/high-DPI hardware, native OS repeats, other browsers, extended
soak play and all possible spin/PC combinations were not certified.


## Final repository validation

- `python3 scripts/benchmark.py render`: passed; generated README/ranking
  tables reflect the new entry.
- `python3 scripts/benchmark.py verify`: passed.
- `node .audit/verify-ranking.mjs`: passed,112 score rows and694 local links;
  half-point categories, weighted totals, deductions and ordering checked.
  The initial check encountered an introduction count being updated by the
  earlier audit continuation; the final count is112.
- All111 historical `ranking.json` entries are identical to HEAD. Only the
  new run is added; necessary ranking ordinals and generated tables change.
- All19 delivered-file hashes remain unchanged, and the final random
  temporary directory is absent. No implementation, registry, pricing or
  STATISTICS.md change was made by this reviewer. No model was rerun.

The earlier audit continuation wrote its review/ranking drafts while this
independent final verification was running. I retained the matching findings
and rationale after checking them, replaced final-review provenance with this
session, preserved predecessor metadata in evidence, and informed the parent
and earlier reviewer so only one final evidence record is used.
