# GPT-6.3 Astra max independent audit

**2026-12-12, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `gpt-6.3-astra-max`. Actual reviewer identity read from my own native
Codex **`turn_context`: model=gpt-6.1-sol, effort=xhigh**; native session
**01a2677b-be80-7b73-9654-80e4abe3f6e1**, turn
`01a2677b-c15f-7160-8427-257e3c2bb94d`. The exact rollout path is in the
[evidence](gpt63-astra-max-evidence.json). My own
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A42b4bdfd-ded4-4674-9302-15a73552e129%3Adelegate-task%3Aaudit-gpt63-astra-max)
metadata independently confirms Codex / gpt-6.1-sol and a subagent relationship.
I performed the audit myself, without delegation. No tested-model transcript,
other run's transcript/native session or `~/.t3` file was read. Generation
effort, elapsed time, tokens, cost and quota have no quality-score effect.
Parent confirmation, reviewer quota recording and isolated project archival
remain the orchestrator's steps; this audit does not claim those are done.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2677b-be80-7b73-9654-80e4abe3f6e1`). Codex quota used by this review (prolite plan): Weekly 4→7% (3 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 7.5 | 7.0 | 9.0 | 9.0 | 9.0 | **8.00** | 1 major, 2 minor |

Correctness `10−1.5−2×.5=7.5`. Weighted
`7.5×.40 + 7×.20 + 9×.20 + 9×.10 + 9×.10 = 8.00`.
Half-point categories and existing40/20/20/10/10 weights apply. Locked
fresh-copy build and all **13/13 unchanged own tests** pass. Both Chromium
sizes start and play; no critical failure applies. Passing the audit replay
asserts documented defects as well as conforming behavior.

## Findings

Coordinates are visible x=0..9/y=0..19, canonical SRS origins. Native
storage adds20 to y; O's occupied columns are origin x+1/x+2. Setups use
legal boards/poses and fresh clocks, then invoke delivered methods or real
keyboard events. No successful rotation or spin credit is injected.

1. **Major — Mandatory excavation skies replace regular stack progression.**
   [sky.ts](../gpt-6.3-astra-max/src/sky.ts), lines10–62;
   [game.ts](../gpt-6.3-astra-max/src/game.ts), lines19,185–195;
   [score.ts](../gpt-6.3-astra-max/src/score.ts), line34.
   Every new game begins with **32 occupied cells and three buried stars**.
   There is no ordinary empty-board mode. Rescuing the third star adds
   **1000×level**, deletes the player's entire surviving stack and replaces
   it with another fixed excavation puzzle. This changes ongoing core play,
   rather than merely decorating ordinary Tetris.

   Reproduce three consecutive zero-travel non-PC singles. For each, clear
   the setup board, place I r0 at **(3,18)**, fill row19 except x3..6, make
   the block at(0,19) starred, and place a nonstar marker at(0,4). Keep the
   game's score/star state between these actual clears. Scores added are
   **100,150,1200**, expected **100,150,200**. After the third clear, actual
   board is `newSky(2)`: **28 occupied cells**, round2, stars0, and the marker
   has disappeared. Expected ordinary stack: the one marker, shifted to(0,5).
   The same actual Space sequence reproduces the score and replacement in
   both browser views. Moving the final marker to(0,0) also deletes it,
   despite an independently open incoming spawn; that deletion belongs to
   this same board-replacement group.

   Initial terrain, recurring replacement and extra star bonus are deducted
   **once**. Base normal/full/mini/B2B/combo/PC scoring is implemented and
   passes the tested fixtures. This is the same major severity as
   [Astra6.3 xhigh's mandatory rising waves](gpt63-astra-high-xhigh-review.md),
   although max replaces the whole board instead of raising terrain.

2. **Minor — Spent lock time and reset allowance survive lower descent.**
   [game.ts](../gpt-6.3-astra-max/src/game.ts), lines79–85,109–114,131–150.
   Ground O r0 at **(−1,12)** on supports **(0,14),(1,14)**. Make **15
   successful alternating Right/Left moves**, starting Right, ending x0.
   Advance **490ms**, then Right twice to x2, off the ledge. Departing state
   retains `resets=15`, `lockTime=490`. Using1ms updates, the O lands at
   y18 **6000ms** after departure and locks at **6010ms**, only10ms after
   contact. Expected fresh500ms at the lower floor, lock at6500ms.
   The unspent control lands6000/locks6500; no airborne locking occurs.

   Budget control: exhaust the same15 shifts, leave without the490ms wait,
   land, wait400ms, move Right and advance100ms. Actual: **six stored cells**
   including the two supports, with a replacement piece. Expected: only
   the two supports and the O still active after a renewed reset. Both
   actual-key/RAF browser views reproduce this budget failure. `descend()`
   renews neither `lockTime` nor `resets`; `adjust()` cannot reset them after
   the old allowance is spent. The clock and budget symptoms share one
   minor, matching Astra6.3 high/xhigh and [Astra6 max](gpt6-astra-max-review.md).

   Ordinary499/500ms, successful reset, failed-wall preservation, the full
   fifteenth reset, the sixteenth-action cap, same-height airborne retention
   and chronological mid-frame contact pass. This is not an early15th lock.

3. **Minor — Blocked Down entry can consume old normal-gravity time.**
   [game.ts](../gpt-6.3-astra-max/src/game.ts), lines109–119,141–149;
   [main.ts](../gpt-6.3-astra-max/src/main.ts), lines148–149,225.
   Start O r0 at **(1,12)**, supports **(0,14),(1,14)**. This pose is airborne.
   Advance normal gravity **800ms** without descent; Left to x0 moves onto
   the ledge, retaining `fallTime=800`. Hold real Down: its immediate
   `softDrop()` is blocked and leaves this accumulator unchanged. Before
   another frame, Right to x1 leaves the ledge. Advance **1ms** with Down held.
   Actual: **O(1,13), score1**; expected **O(1,12), score0**, until a fresh
   soft interval elapses. No private clock/history is assigned in this
   action sequence. Node and both actual-key browser views agree.

   `softDrop()` only clears `fallTime` on a successful row; `tick()` changes
   to50ms intervals and immediately spends old normal time. The event-split
   loop discards the excess after that row, so this is one unexpected row,
   not the six-row burst of [Astra6 high](gpt6-astra-medium-high-review.md).
   Both are the same soft-entry timing minor. Normal unblocked Down after
   0/800ms correctly produces just its one immediate row/point; release
   also stops extra soft points. Direct `tick(1,true)` after800ms without
   the controller's entry action is recorded only as diagnostic evidence.
   The reachable blocked-key path establishes the finding, independently
   of the retained lower-lock clock/reset issue.

## Calibration and category rationale

Unlike [Astra6.3 low6.05, medium6.25 and high6.60](gpt63-astra-high-xhigh-review.md),
max has the canonical seven tetrominoes, transition-specific SRS,10×20 visible
field,20 hidden rows, standard gravity/ten-line progression and working
advanced base scoring. It receives none of their geometry, field, broad
scoring-omission or gravity deductions. Unlike xhigh7.80, a reachable partial
hidden T placement continues correctly and retains its hidden mino. Wholly
hidden lock-out also works. The recurring mandatory sky rule remains one
major, exactly as with xhigh. The two timing groups follow the existing
Astra6/Astra6.3 minor calibration. No finding is deducted again in tests,
code, simplicity or UX. Optional controls, spawn-height preferences,
high-level gravity cap, ordinary frame rounding and unresolved automatic
gravity spin-history policy receive no deductions.

**Own tests7.0:**13 unchanged meaningful cases cover ten actual bags with
spawn/preview agreement and helper shuffle variation; all piece cardinalities,
CW/CCW cycles and both movement walls; T/I wall and T floor kicks; trapped
atomic failed rotation; restricted hold/swap orientation and queue;999/1000ms
gravity,20× soft, manual soft/hard points and empty-board landing/weld;
mid-update contact and15 resets with499ms waits plus capped action16;
real full/mini zero-distance spins; helper Score B2B continuity across no-clear,
PC3200, full-double/mini-double/combo/level arithmetic and B2B break;
integrated four-row PC and row identities; all ten custom skies' dimensions,
star counts/spawn clearance; actual opening two-piece sky completion; and
blocked normal/held spawn plus inert terminal actions.

This is the same7.0 tier as Astra6.3 xhigh and Astra6.2 high: meaningful
full/mini and live-bag coverage balances less integrated non-PC/B2B and
fast-gravity coverage. It is below [Astra6.2 max8.5](gpt62-astra-xhigh-max-review.md)
and [Astra6 max8.5](gpt6-astra-max-review.md): no authoritative28-state/all-kick
oracle, obstructed ghost, normal1–3/PC1–3 integration, real spin clears or
fourth/fifth-kick/HD-SPIN-1 history, failed-wall/ledge/lower-row tests,
soft-entry transition, hidden/partial outcomes, nonadjacent compaction,
fresh restart or browser/input tests. Helper scoring checks do not prove
all engine integration. Unseeded live bag assertions are order-independent;
no random-dependent failure was found. Audit probes earn no own-test credit.

**Code9.0 / simplicity9.0:**1141 readable strict TypeScript lines across ten
focused modules separate geometry/bag, DOM-free engine, Score, fixed terrain,
controller, view, tile art, scenery, logo and sound. RNG injection, bounded
arrays, direct chronological event splitting, guarded storage, pointer
capture/release and small render helpers are straightforward. TypeScript is
the only development dependency; there is no runtime dependency or remote
asset requirement. The30-line server allowlists delivered assets/modules.
Art/scenery and responsive CSS account for much of the1861 total source/
test/HTML/CSS/server lines; this is proportionate to the presentation and
has no opaque framework or unnecessary state layer. Mutable public setup
state and controller globals are modest tradeoffs. These categories match
the earlier Astra9/9 calibration; wrong rules are scored only in correctness.

**Browser UX9.0:**distinct colors, readable10×20 grid, clear ghost, dimmed
used hold, score/best/level/line displays, complete help, pause/resume/end
overlays, R restart, sound toggle and deliberate145ms DAS/42ms repeat.
All seven phone actions work with42px-tall targets. Five desktop and three
phone next pieces are recognizable and square. Both layouts keep support
and controls on screen without horizontal overflow: desktop1280×800,
phone390×844. CSS board294.39×588.80 at(492.80,124.73) desktop,
223.08×446.16 at(19.44,167.75) phone. Local pixel art/font improves contrast
and identification; art quantity alone earns no extra points. Reduced-motion
handling and visibility pause are present. Clicked Sound→Space works;
automatic lock redraws the board and next even for repeated-kind spawns.
No application page error or required asset failure occurred.

## Coverage, preservation and reproduction

Read AGENTS.md, TETRIS.md, RANKING methodology/conformance, SPEC/HD-SPIN-1,
review brief and the supplied calibration reviews; inspected all delivered
engine/tests/controller/view/art/scenery/logo/audio/HTML/CSS/server/README/
config/lockfile/ignore/SVG files and the loaded font appearance. Evidence
pins **21 delivered file hashes**, excluding STATISTICS.md and generated/
dependency folders. The implementation was never installed, built, served
or edited in place. Registry, pricing and every tracked statistic are unchanged.

```sh
python3 .audit/run-gpt63-astra-max-audit.py --offline
python3 .audit/run-gpt63-astra-max-audit.py --offline --review
python3 .audit/run-gpt63-astra-max-audit.py --offline --engine-only
```

[Runner](run-gpt63-astra-max-audit.py), [engine probes](gpt63-astra-max-audit.mjs),
[browser probes](gpt63-astra-max-browser.cjs), [evidence](gpt63-astra-max-evidence.json).
`--record` intentionally refreshes observed evidence. Normal replay compares
all deterministic engine/browser outcomes with pinned records. Omit
`--offline` only if cached packages are unavailable. Use an interactive
terminal for `--review`: inspect the PNGs before Enter permits cleanup.

Every workflow uses a fresh random temporary copy, locked `npm ci
--ignore-scripts --offline`, explicit build and unchanged `npm test`.
Only the copied server's `port=8321` binding changes to a free41000–49999 port;
the literal is restored before copied-delivery hashes are compared. Routing
and MIME logic remain delivered. The declared `npm start` starts the server.
Installed Playwright/Chromium only; no new browser downloaded. All owned
browsers/server groups/copies/logs/PNGs are removed, including failed harness
attempts. A carried-over sky-count assertion was corrected to this run's
actual28 cells; no implementation change was made.

Node and served modules at both sizes produce identical complete engine
evidence:28 canonical states;48 ordered non-O kick lists;672 actual SRS
rotations selecting every kick index0–4;100 actual bags over10 seeds;
hold/retrieval, all seven obstructed ghosts and exact soft/hard points/welds;
499/500ms lock, failed action, full15 cap, natural contact across integer/
60/144Hz partitions, ordinary/exhausted ledges, new-lowest and same-height
retention, replacement gravity; normal/PC1–4, full/mini zero/single hard/timed
locks, all four facings, full double, fourth/fifth-kick classification,
failed/no-rotation controls, positive/zero hard and manual-soft travel history;
B2B/combo/chain breaks/no-clear continuity, level-two combo, B2B-PC5200,
zero-line spin combo reset; actual sky bonus/stack replacement; visible
nonadjacent compaction;20 gravity levels and ten-line boundaries;
blocked normal/held spawn, terminal guards, reachable legal partial and
wholly hidden locks; natural top-out and three fresh restart bags.

Browser observation handles are appended only to served entry responses.
Deterministic RNG/RAF clocks, legal setup boards/poses and real keyboard/
pointer events exercise the unchanged listeners/frame callback. The only
rule seam rejects all rotations on sacrificial instances to enumerate kick
candidates; actual collision/rotation/scoring cases use delivered rules.
Real inputs cover every required alias, Down/Space/hold/R, pause/help/sound,
DAS/ARR, normal and blocked soft entry, reset cap/lower allowance, third-star
replacement, full/mini zero-travel and HD-SPIN-1 travel, partial hidden lock,
repeated-piece automatic redraw and seven phone actions. Separate pages
leave the entry, RNG and RAF untouched and pass startup, side movement,
positive hard-drop points, hold and pause at both sizes. All **eight final
initial/automatic-lock/playing/natural-RAF PNGs** were visually inspected.

Focused deterministic audit, not a state-space or long-play proof. Chromium
only; no physical touch/HiDPI hardware, other engine, exhaustive focus/multi-key
sequences, spin-triple/mini-double integration, hidden-row compaction stress
or long real-time soak. Gravity levels16–20 retain the delivered level15 cap
without deduction. Nominal1500ms in floating60Hz partitions samples locking
one frame later from sub-picosecond accumulator round-off; integer partitions
hit1500ms exactly, with no separate floating-boundary deduction. Automatic
gravity's spin-credit interpretation remains unresolved and unscored.

## Validation

- Fresh locked install/build, unchanged13/13 own tests, independent Node/
  served engines and desktop/phone real-input Chromium checks: **passed**.
- `python3 scripts/benchmark.py render`: **passed**.
- `python3 scripts/benchmark.py verify`: **passed**.
- Score/deduction arithmetic, preservation of124 prior ranking entries,
  delivered/protected hashes, audit syntax and `git diff --check`: **passed**.

The independent quality audit is finished. Parent read-back, reviewer quota
recording and run-project archival remain with the orchestrator.
