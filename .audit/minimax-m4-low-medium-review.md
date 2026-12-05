# MiniMax M4 low and medium independent audit

**2026-12-05, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Actual identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**; native session
**01a24576-d750-7e82-af0c-04f35cf04d97**, turn
`01a24576-d996-77f1-ac9d-5fd3ba87265e`.
[Audit MiniMax M4 low+medium](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A9abb418b-2d96-404b-a315-ee1e3131956d%3Adelegate-task%3A3b094987-ebc9-4258-bae0-ed575b5cbeaa)
metadata confirms Codex, the model and a subagent relationship. The exact
native rollout path, identity fields and thread metadata are in
[the evidence](minimax-m4-low-medium-evidence.json).
I reviewed **low, then medium**, performed the audit and scoring myself,
and did not delegate. No tested-model transcript, other-run transcript or
`~/.t3` file was read. Only my own rollout's metadata records were parsed.
Generation effort, elapsed time, cost, tokens and quota have no quality-score
effect. Orchestrator quota recording and run-project archival are separate
parent responsibilities.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a24576-d750-7e82-af0c-04f35cf04d97`). Codex quota used by this review of 2 runs together (plus plan): 5-hour 0→24% (24 points), Weekly 3→6% (3 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| minimax-m4-low | 6.0 | 5.5 | 9.0 | 9.0 | 8.0 | **7.00** | 8 minor |
| minimax-m4-medium | 6.5 | 7.0 | 9.0 | 9.0 | 8.0 | **7.50** | 7 minor |

Correctness is `10−8×.5=6.0` and `10−7×.5=6.5`.
Weighted low: `6×.40+5.5×.20+9×.20+9×.10+8×.10=7.00`.
Weighted medium: `6.5×.40+7×.20+9×.20+9×.10+8×.10=7.50`.
No critical or major defect was confirmed. Both build, start and pass their
unchanged own suites: **14/14 low; 26/26 medium**. Passing audit assertions
reproduce recorded defects as well as conforming behavior.

## Method and reproduction

Read TETRIS.md, the rubric/conformance tables and .audit/SPEC.md, including
HD-SPIN-1; all delivered source, tests, HTML, server, configs, package and
lockfiles; M4 max's review/probes and M3.1 Flash calibration. Reused the
M4 max independent canonical SRS oracle and fixtures, adapting only engine
APIs, units and fixed origins. Canonical coordinates below are visible
x=0..9,y=0..19. Low native y=canonical+4 and O native x=canonical+1;
medium native y=canonical+20. Stack/pose/clock setup is collision-checked;
real delivered rotation, movement, scoring, locking and restart methods
perform every transition. Spin eligibility is never assigned.
Medium's delivered 200ms clear animation is settled through `update(.25)`
after each audited hard drop; this lets all score/line totals refer to a
completed clear. No application rule body is replaced.

```sh
python3 .audit/run-minimax-m4-low-medium-audit.py --offline
# Pause after each run to inspect its screenshots before deletion:
python3 .audit/run-minimax-m4-low-medium-audit.py --offline --review
```

[Runner](run-minimax-m4-low-medium-audit.py),
[engine probes](minimax-m4-low-medium-audit.mjs),
[Chromium probes](minimax-m4-low-medium-browser.cjs),
[pinned outcomes](minimax-m4-low-medium-engine-results.json),
[evidence and SHA-256 inventories](minimax-m4-low-medium-evidence.json).
`--engine-only` skips browser checks; `--effort low|medium` selects one run.
Offline installation uses the existing package cache. Installed Playwright
**1.64.0**, Chromium **156.0.8078.4**; no browser downloads.

Fresh random temporary copies use `npm ci --ignore-scripts --offline`, an
explicit build and unchanged `npm test`. Their unchanged `npm start` commands
serve free port41000; medium rebuilds on start, so emitted observation seams
are inserted after server readiness. Only emitted accessors and a separate
emitted probe module are added; RAF scheduling/performance time and canvas
operations are observed with forwarding wrappers. Authored source, own tests,
HTML and servers remain intact. Browser probes exactly equal Node results
for both engines in desktop1280×800 and phone390×844 contexts. Real keyboard
replays cover all specified controls, Down entry, spin travel/zero travel,
landing, restricted hold, natural top-out and R restart, and medium pause.
The low hidden-lock reproduction also uses actual Left and Space keys.
Both original deliveries' complete file inventories remain unchanged,
excluding STATISTICS.md and dependencies: **38 low files** (including its
existing20 generated dist-test files) and **16 medium files**. Source/config/
test copies independently match18/16 original hashes after compilation.

One sandboxed attempt could not bind localhost (`Operation not permitted`);
the authorized audit then ran outside that restriction. A draft ghost-draw
selector matched bevels instead of low's stroke outlines and was corrected.
A draft full-page phone capture triggered the real resize handler while RAF
was frozen, clearing the canvas; final captures use the viewport and a real
frame before capture. These were audit-harness issues, not delivery defects.
I inspected all **eight final PNGs**: desktop/phone play and low game-over /
medium pause overlays. PNG hashes remain in evidence; all temporary copies,
logs, screenshots, browsers/contexts and server groups were removed.

## Low: confirmed findings

1. **Minor — Zero-distance hard drop discards valid spin credit.**
   Stack `(5,17),(3,19),(5,19)`; T r3 at `(3,17)`, real CW to r0,
   independently verify ghost y17, then Space. Actual **0**, expected mini
   **100**. Replace `(5,19)` with `(3,17)`: actual **0**, expected full
   **400**. Timed500ms locks correctly give100/400. With row18 filled except
   x3,4,5, Space gives100 instead of200/800; a full double gives300 instead
   of1200. Fifth-kick and triple Space scores lose the same rotation credit.
   These are one spin-history finding, not separate missing scoring features.
   `src/game.ts` `hardDrop()` unconditionally clears
   `lastActionWasRotation`, even when `dropped===0`. Real keys reproduce
   both zero-travel failures; travel correctly gives28 with no bonus.

2. **Minor — Back-to-back never starts and its PC variant is missing.**
   Fill rows16..19 except x4, retain stray `(0,10)`, put I r1 `(2,16)`
   and zero-drop. Rebuild that legal stack and repeat: total **1650**,
   expected **2050** including50 combo points. The first clear leaves
   `backToBack=false`; `scoring.ts` returns the incoming `chained` condition
   instead of establishing the outgoing difficult-clear state. Insert a
   no-clear O placement between the two Tetrises: **1600**, expected2000.
   Substitute a four-line PC for the final clear: **3600**, expected5200
   (1200 clear +3200 chained PC after the initial800). The helper always
   uses2000 for PC4 and also clears B2B on no-clear locks. These related
   B2B branches form one finding. Ordinary clears, PC1–4 at a fresh level,
   level multipliers, combos and no-clear combo termination otherwise pass.

3. **Minor — Wholly hidden locks continue when the next spawn is open.**
   Legal O r0 `(-1,-2)`, support `(0,0)`, next I: zero-drop stores the four
   hidden cells and spawns I with `over=false`, expected lock-out.
   Public spawn/action replay: supports `(4,0),(5,0),(0,0),(1,0)`, spawn O
   centered at `(3,-2)`, four Left taps to `(-1,-2)`, next I, then Space.
   Actual **8 stored cells, open I, over=false** in Node and both browsers;
   expected game over at the hidden O lock. `lock()` checks only the next
   blocked spawn and has no wholly-hidden placement check. Partially visible
   lock continuation and blocked-spawn/inert-action controls pass.

4. **Minor — Landing frames shorten the500ms lock delay.**
   Empty board, O r0 `(3,17)`, level1 and zero clocks. Advance990ms in
   <=16ms parts, then16,483,1ms. Zero stored cells at1489ms, four at
   **1490ms**, expected **1500ms** (gravity contact at1000ms plus500ms).
   `update()` adds the whole landing-frame delta to the lock clock.
   Landing frames of16ms and100ms both reproduce this; real application
   frame callbacks agree at both browser sizes.

5. **Minor — Airborne updates erase an exhausted retained lock clock.**
   L r1 `(2,15)`, supports `(5,16),(6,17),(4,18)`. Step1ms; fifteen
   successful alternating Right/Left actions end at L r1 `(3,15)` with
   resets15. Wait490ms; real CCW uses candidate index3 to L r0 `(3,13)`.
   It retains490ms initially, then an airborne update zeroes it. Without
   a new lowest row it lands at r0 `(3,14)` **509ms** after CCW and locks
   at **1008ms**: another499ms of contact instead of about10ms remaining.
   Ordinary stationary delay, fifteenth reset, failed-action clock, safe
   airborne ledges and refreshed lower-row allowance pass. The whole
   landing-frame charge is separately finding4; this finding is lost prior
   credit during airborne time.

6. **Minor — Down entry spends old gravity time as scored soft rows.**
   Fresh O r0 `(3,0)`, normal gravity800ms, enter Down, update1ms.
   Actual **y16, score16**; expected no16-row catch-up from the previous
   normal interval (a fresh50ms cadence has not elapsed; even immediate
   entry allows at most one row). At990ms the same entry gives18 rows.
   `softDropping` changes the interval while preserving `gravityTimer`.
   Fresh-phase Down correctly gives three rows/points in150ms. Real
   ArrowDown and unchanged frame callbacks reproduce the burst.

7. **Minor — Restart reuses a partial old seven-bag.**
   Use seeded LCG42, repeatedly hard-drop without lateral movement until
   natural top-out (**12 drops**), press R, collect seven active types while
   clearing between real drops. Actual **O,L,L,J,T,I,O** (five unique),
   expected a fresh seven-type opening bag. Seeds1/2/42 give6/5/5 unique.
   `reset()` clears the visible queue but not the private randomizer bag.
   Real R/Space reproduce seed42 in both views; board, hold and stats reset.

8. **Minor — Fixed phone canvas clips supporting play information.**
   At390×844, canvas x**−133**, width**656**, right**523** and document
   scrollWidth523. The full320px well sits at x35..355, but HOLD and stats
   lie off the left, while NEXT lies beyond the right edge. Negative-left
   content cannot be reached by normal rightward scrolling. Expected all
   play information accessible without clipping. Desktop fits and the
   controls wrap correctly. One responsive-layout finding.

## Medium: confirmed findings

1. **Minor — Hard-drop travel retains stale spin eligibility.**
   HD-SPIN-1 stack `(0,17),(0,19),(2,19)`, T r0 `(0,3)`, real CW to r1;
   ghost is independently verified at y17. Fourteen-row Space scores
   **128**, expected **28**. `hardDrop()` translates without clearing
   `lastMoveWasRotation`. Zero-travel mini/full controls correctly give
   100/400 for both Space and timed locks; manual soft descent cancels
   eligibility. Real browser keys reproduce the14-row stale mini bonus.

2. **Minor — Perfect clears use the wrong B2B state and level multiplier.**
   Fresh level1 PC4: fill rows16..19 except x4, I r1 `(2,16)`, zero-drop
   and settle200ms clear. Actual **4000**, expected **2800** (800+2000).
   `scoreLines()` sets outgoing B2B true before `finishLineClear()` selects
   the PC bonus, incorrectly granting3200 on the first Tetris PC. A second
   consecutive PC gives4450 including combo, correctly; the first is wrong.
   Fresh `lines=9`, level1 PC1: fill row19 except x3..6, I r0 `(3,18)`,
   zero-drop and settle. Actual **1700**, expected **900**; the engine adds
   100 at level1 then800×the new level2. One PC arithmetic group covers
   both branches. Fresh PC1–3 and a genuinely chained PC4 otherwise pass.

3. **Minor — Mini line clears break and miss back-to-back.**
   Stack `(5,17),(3,19),(5,19)`, row18 additionally filled at
   x0,1,2,6,7,8,9, T r3 `(3,17)`, real CW, zero-drop and settle. Repeat
   the same mini single in the same game after clearing/rebuilding the
   stack. First scores200 correctly; second delta **250**, expected **350**
   (300 B2B mini +50 combo). `scoreLines()` calls only full spins and
   four-line clears difficult. Mini singles therefore also break a prior
   difficult chain. Ordinary Tetris B2B, no-clear continuity and full spins
   pass. This is separate from the PC bonus branch in finding2.

4. **Minor — Landing frames shorten lock delay.**
   Same exact O `(3,17)`,990/16/483/1ms reproduction as low finding4:
   **1490ms** lock, expected1500. `update(dt)` charges the whole contact
   frame. Both browser callbacks reproduce it; ordinary499/500ms control
   and fifteenth-reset timing pass.

5. **Minor — Airborne updates erase retained lock credit.**
   Same exact L/support/fifteen-move/490ms/CCW reproduction as low finding5.
   Before CCW: `.4900000000000003s`,15 moves; after the actual upward kick:
   same clock,16 moves; after airborne time and return to y14: `.001s`.
   Landing509ms and lock1008ms after CCW, instead of spending only the
   remaining roughly10ms once grounded. `update()` zeroes `lockTimer`
   whenever downward movement is possible. Ordinary cap, ledge safety and
   fresh lower-row allowance pass; this is the same retained-clock defect.

6. **Minor — Restart reuses the partial bag.**
   Seed42 through the delivered `mulberry32`,12 natural hard drops to
   top-out, R, then seven actual placements with the board cleared between:
   **O,Z,S,I,L,S,Z**, five unique rather than seven. Seeds1/2/42 give6/6/5.
   `restart()` clears/refills the queue without resetting `bag.pieces`.
   Real R/Space agree; normal live bags and state resets pass.

7. **Minor — Phone support panels and controls are clipped.**
   At390×844, fixed640px canvas x**−125**, right**515**, document width515.
   The300px well fits at x45..345, but HOLD is mostly unreachable at the
   negative left; NEXT/stats are beyond the right. The638.5px one-line
   help text also starts at−124.3 and loses controls on both sides. Expected
   supporting UI and help to fit or scroll accessibly. Desktop fits, with
   all three stat values visible; pause overlay and keyboard gating work.
   One responsive-layout finding, not a second control deduction.

## Calibration and category rationale

The closest reference is [M4 max8.25](minimax-m4-max-review.md):
correctness8/tests7.5/code9/simplicity9/UX8.5, four minors. Both new runs
share its contact and restart minors and fix its no-clear combo award.
Low shares its Down-entry burst; medium's20×dt accumulation avoids that
multirow catch-up. Medium preserves normal phase across Down entry (one row
after10ms from800ms phase); I do not charge a separate soft-entry finding
for that phase policy. Low's zero-travel spin loss and medium's stale-travel
credit each receive the single HD-SPIN-1 minor specified in SPEC.md.

The [M3.1 Flash review](minimax-m31-flash-review.md) calibrates max6.40,
xhigh8.40, high7.30, medium7.20 and low5.65. Narrow B2B/PC arithmetic
branches are grouped like M3.1 medium and [Luna PI](luna-pi-review.md);
no broad missing-scoring major applies because normal/advanced scoring
exists. Hidden lock-out and fixed support clipping follow the same-family
and Terra/Sol boundary/layout calibration. The retained-airborne-clock
finding matches [Neon xhigh](gemini-4-neon-xhigh-review.md)'s single minor.
It is independent of the contact-frame timing defect and differs from a
failure to renew allowance on a genuinely lower row. No deduction is added
for spawn height, medium's clear animation, lack of touch controls, browser
native repeat, or automatic-gravity spin history (the unresolved policy).

**Own tests: low5.5, medium7.0.** Low's14 deterministic cases cover five
helper bags, fresh stats/queue, walls, ghost/hard points and welded cell,
single/level crossing, restricted hold, blocked spawn/inert actions,
exact gravity interval and basic lock delay, an actual I wall kick,
rotation reversibility, scoring-helper table branches and gravity clamps.
Its B2B test supplies incoming B2B=true directly and never tests an engine
chain; its purported four-rotation test alternates CW/CCW. It lacks exact
all-state geometry, full kick lists, own soft points, reset cap/retained
clocks, integrated spin/mini/PC/B2B/combo, hidden lock-out, restart and input/
browser assertions. These are coverage limits, not extra correctness bugs.

Medium's26 deterministic cases add28 four-unique-cell checks, centered
spawn/exact queue length, speed progression, both walls, rotations/O and a
forced I kick, ghost/hard/soft points,500ms delay and15-reset exhaustion,
actual single/Tetris/B2B/combo/PC1/ten-line progression, post-lock hold
retrieval, one real full zero-line T-spin, blocked spawn/hidden lock-out
and board/stat restart. Meaningful integration warrants more credit than
low's helper-heavy suite. Gaps remain: canonical coordinate oracle, all
ordered kicks, mini/fifth-kick/HD-SPIN-1, full spin line clears, other PCs /
level-crossing PCs, no-clear B2B/mini chains, higher-level combo, exact clock
partition/retention, restart bags, and input/browser assertions. M4 max's
stronger exact geometry, integrated spin-double and clock checks stay7.5.
My added probes earn neither run own-test credit.

**Code9.0 and simplicity9.0 for each:** dependency-free runtime, strict
TypeScript, readable names/comments, small focused board/piece/bag/input/
renderer modules, clear engine/UI separation, deterministic RNG seams,
straightforward local servers and small build configs. Low's typed-test
compilation adds one justified config/dev types dependency; medium's clear
state adds modest complexity serving visible feedback. Neither is code golf
or framework-heavy. Confirmed rule bugs are not deducted again from code.

**Browser UX8.0 for each:** distinct conventional colors, clear grid and
ghost, centered square previews, useful five-next/hold/stats, immediate
keyboard feedback, functioning top-out/R and readable desktop presentation.
Low adds clear/spin/combo callouts and a full controls legend; medium adds
pause and clear flash. Phone supporting information and help availability
are weaker than responsive M4 max8.5. Both wells fit, so I do not describe
these as clipped playfields or unplayable phone games. No bonus or penalty
is assigned for aesthetic embellishment alone.

## Coverage and limits

Each engine passes all28 canonical states, all48 non-O ordered kick tables,
576 actual seeded collision/rotation outcomes,100 live seven-bags,
restricted/post-lock hold, seven obstructed ghosts with exact drop points,
nonadjacent compaction, stationary/reset15/failed-action/ledge/lower-row
controls,20 gravity levels and60/144Hz engine/application callbacks.
Scoring coverage includes normals1–4, PC1–4, B2B/no-clear/break/combo,
level2/crossing, full/mini zero/single hard and timed locks, doubles,
fifth-kick promotion, triple, four mini facings, failed-action history,
manual soft descent and HD-SPIN-1; failures are explicit above. Hidden/
partial locks, blocked spawn, terminal actions, hold clocks and restart are
also probed. Medium's airborne action counter reaches15 while aloft; because
a later lower descent renews it, that isolated observation is recorded, not
claimed as an additional independent user-visible defect.

This is a focused conformance audit, not an exhaustive state-space proof,
long endurance playtest or official certification. Boundary fixtures that
start from a legal pose do not by themselves prove public reachability;
low's additional hidden-lock replay establishes a real spawn/action path.
Chromium DPR1 only; physical touch, other browsers, high-DPI displays and
native OS repeat are not certified. Low's game-over overlay PNG uses an
over-state display fixture after its independently tested natural top-out/
R flow; medium's pause PNG uses the actual P handler. No model was rerun,
no implementation repaired, no commit/push/PR/archive performed.

## Final verification

The finalized full runner passes both runs in fresh copies, including exact
pinned outcomes and identical served Chromium probes. `python3
scripts/benchmark.py render`, `python3 scripts/benchmark.py verify` and
`git diff --check` all pass. The114 ranking entries present before this
pair's write (including the concurrently completed high/xhigh audit) remain
identical as parsed data. Only this pair's entries, audit artifacts/index,
generated report tables and necessary heading ordinals were added/updated.
benchmark-runs.json, pricing.json and both STATISTICS.md files have no diff.
Complete delivery inventories were rechecked after cleanup; all recorded
random temporary paths are absent. Review accounting and project archival
remain with the orchestrator as instructed.
