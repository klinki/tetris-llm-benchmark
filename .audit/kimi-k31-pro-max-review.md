# Kimi K3.1 Pro max independent audit

**2026-12-23, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `kimi-k3.1-pro-max`. Actual identity read from my own native Codex
`turn_context`: **model=gpt-6.1-sol, effort=xhigh**; native session
**01a2a1ef-8824-78e1-a4e4-cc05c07380bc**, turn
`01a2a1ef-8971-7630-bceb-b4eb4127714b`. The exact rollout path is recorded in
[evidence](kimi-k31-pro-max-evidence.json).
[Audit Kimi K3.1 Pro max](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3Aa2f38421-e26e-44c5-8ec7-e4bd65941175%3Adelegate-task%3Akimi-k31-pro-max-review-1)
metadata also confirms Codex, the model and the independent subagent
relationship. I performed this audit myself, without delegation. No tested-model
transcript, other run's transcript/native session or `~/.t3` file was read.
The own-thread metadata read exposed one character of my own commentary.
Generation effort, elapsed time, cost, quota and the supplied lower-bound
usage accounting have no effect on quality scores. Reviewer quota recording
and isolated run-project archival remain the orchestrator's work.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2a1ef-8824-78e1-a4e4-cc05c07380bc`). Codex quota used by this review (prolite plan): Weekly 96→96% (0 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 5.0 | 6.0 | 9.0 | 8.5 | 8.5 | **6.70** | 1 major, 7 minor |

Correctness `10−1.5−7×0.5=5.0`; weighted
`2.00+1.20+1.80+0.85+0.85=6.70`. Fresh locked install, explicit build,
**15/15 unchanged own tests**, and desktop/phone Chromium startup pass.
A passing replay reproduces the pinned outcomes, including known defects;
it does not certify conformance of every tested rule.

## Reproduction and coordinates

Use stored, downward-positive **x=0..9, y=0..21** coordinates. Visible row
zero is stored **y=2**. All pieces use canonical SRS local coordinates,
including O's occupied local columns 1 and 2. Thus subtract 2 from stored y
for the visible coordinates in [HD-SPIN-1](SPEC.md).

```sh
python3 .audit/run-kimi-k31-pro-max-audit.py --offline
```

The [runner](run-kimi-k31-pro-max-audit.py),
[engine probes](kimi-k31-pro-max-audit.mjs) and
[browser probes](kimi-k31-pro-max-browser.cjs) use fresh random disposable
copies. `--engine-only`, `--record` and interactive `--review` are supported.
Fixtures initialize legal poses, stacks and clocks; subsequent moves,
rotations, spin eligibility, scoring and locking use delivered methods.
No rule body or successful-rotation flag is injected. Browser fixture resets
use the delivered UI restart handler so its preview/event caches reset too.

## Findings

1. **Major — Both SRS kick tables invert every nonzero vertical offset.**
   [pieces.ts](../kimi-k3.1-pro-max/src/pieces.ts), `JLSTZ_KICKS` / `I_KICKS`.
   The data retains the published upward-positive signs despite the engine's
   downward-positive board. All **48 non-O ordered lists** differ; **161 of
   672** independent actual rotations land differently or wrongly fail.
   All 28 shape states and invariant O rotation are correct.

   Empty board, floor **T r0 (3,20)**, CW: actual **T r1 (3,18)**;
   canonical first fit is **(2,19)**. Empty board, **I r0 (3,20)**, CW:
   actual rotation fails and remains r0; expected **I r1 (4,18)**.
   Real Up reproduces both in desktop and phone Chromium. The canonical
   fifth-kick T triple also fails to enter its slot, scoring **2 with no
   clear**, expected **1600 and three lines**; the canonical fifth-kick
   promotion control likewise fails. These are kick-table consequences,
   not extra spin-classification or scoring findings.

2. **Minor — Travelling hard and manual soft drops retain stale spin credit.**
   [game.ts](../kimi-k3.1-pro-max/src/game.ts), `hardDrop` / `move`.
   Stack **(0,19),(0,21),(2,21)**; T r0 **(0,5)**; real CW to r1, then
   fourteen-row hard drop to independently checked **(0,19)**. Actual
   **128**, expected **28**. Alternatively take fourteen successful manual
   soft rows, then zero-drop: actual **114**, expected **14**. Both methods
   preserve `lastAction='rotate'` after translation. Actual Up/Space and
   Up/fourteen Down presses/Space reproduce both results at both sizes.
   Zero-distance mini/full controls correctly retain **100/400**, and their
   single-line controls correctly give **200/800**, by hard and timed locking.
   Hard and manual-soft history form one finding under HD-SPIN-1.

3. **Minor — Perfect-clear bonuses are absent.**
   Same file, `lockPiece`. For PC 1 fill row **21** except x=3..6; put
   I r0 **(3,20)** and zero-drop. The board empties and one line clears,
   but actual score is **100**, expected **900**. Complementary final
   O r0 **(3,20)** / T r1 **(3,19)** / I r1 **(3,18)** placements in the
   bottom 2/3/4 rows empty the board but score **300/500/800**, expected
   **1500/2300/2800**. A marker-preserving Tetris, no-clear lock, then
   Tetris PC totals **2000**, expected **5200**. This is one missing bonus
   branch, including its chained variant. Browser Space reproduces PC 1.
   Ordinary normal clears, mini/full no-line and single spins, full double,
   mini B2B, Tetris B2B, combos and pre-clear level multipliers pass.

4. **Minor — Landing frames charge airborne time to the lock clock.**
   Same file, `update`. Empty board, **O r0 (3,19)**, level 1, zero clocks;
   step by **100 ms**. Engine contact is at **1000 ms** and locking at
   **1400 ms**, expected no earlier than **1500 ms**. With 10/1 ms steps
   locking is **1490/1499 ms**. At 144 Hz it is **1493.055556 ms**.
   The entire contact frame is added after gravity. The unchanged browser
   callback confirms contact-to-lock intervals of only **400 ms** with
   100 ms callbacks (contact at 1100, lock at 1500 in its floating-point
   clock sequence) and about **493 ms** at 144 Hz. Already-grounded
   499/500 ms, successful reset, failed-wall preservation, the full fifteenth
   reset interval and refusal of the sixteenth reset pass.

5. **Minor — Airborne updates erase exhausted retained lock time.**
   Same file, `update` airborne branch. **O r0 (−1,14)**, supports
   **(0,16),(1,16)**. Make 15 successful alternating Right/Left moves,
   starting Right, leaving x=0 with resets 15. Wait **400 ms**; Right
   leaves support without descending. Wait **50 ms** airborne, then Left
   returns at the same height. Actual remaining delay **500 ms**, expected
   **100 ms**. The first airborne update erased the retained 400 ms.
   Actual keys and unchanged RAF reproduce this in all browser contexts.
   This is independent of landing-frame overcharge and lower-row renewal.

6. **Minor — A down-kick to a new lowest row does not renew reset allowance.**
   Same file, `rotate` / `resetLockDelayAfterAction`. **J r2 (3,15)**,
   blockers **(4,17),(6,18)**. Repeat update **10 ms**, then alternating
   Right/Left, **12 times**, returning to the same grounded pose with
   resets 12. Real CW uses the delivered third kick and reaches **J r3
   (4,16)**, extending the lowest occupied row from 17 to 18. Actual
   resets **13**, expected renewed **0**. This fixture deliberately uses
   an actual successful delivered rotation to isolate allowance handling
   from canonical kick selection; repairing the table alone does not add
   missing lower-row renewal in `rotate`. Actual-key Chromium agrees.
   The separate six-row O gravity descent correctly renews to 0; this is
   narrower than the K3.2 runs' combined gravity/kick failure.

7. **Minor — Down entry spends prior normal time as accelerated rows.**
   Same file, `setSoftDrop` / `update`. Empty board, **O r0 (3,2)**,
   zero clocks. Advance **800 ms** normally in 10 ms steps: no movement.
   Enable soft drop and update **1 ms**: actual **16 rows / 16 points**,
   expected no accelerated rows from the preceding normal interval.
   Fresh-phase enable plus 1 ms correctly gives zero rows. The UI also
   performs one immediate soft row on keydown: actual ArrowDown after
   the 800 ms wait moves **17 rows / 17 points** in the next 1 ms,
   whereas fresh-phase Down moves only **one row / one point**. Desktop,
   phone and DPR 2 Chromium agree. Entry changes the interval while
   preserving the accumulated 800 ms.

8. **Minor — A partially visible I loses a mino above the two-row buffer.**
   Same file, `lockPiece` stores only y≥0. Start at the normal **I r0
   (3,1)** spawn; blockers **(2,2),(7,2),(6,3),(3,3)**, all outside its
   occupied cells. Perform real **CW, Left, CCW, CW**. The engine reaches
   grounded **I r1 (1,−1)** with cells **(3,−1),(3,0),(3,1),(3,2)**;
   one cell is visible, so continuing play is correct. Put O next, with
   its independently open spawn, and zero-drop. Actual stored total
   **7**, expected **8** including the four original blockers. The mino
   at (3,−1) disappears and the O spawns without game over. Actual keys
   reproduce this at both sizes. A T partial lock wholly inside the
   allocated buffer correctly preserves all four minos; entirely hidden
   locking, ordinary blocked spawn and blocked held-piece retrieval pass.
   This is one storage-boundary defect, independent of the wrong kicks.

## Calibration and category rationale

The kick-table major follows [Qwen Flash medium](qwen38-flash-review.md),
[HungerG](hungerg-default-review.md) and [M3.1 low](minimax-m31-flash-review.md):
incorrect ordered SRS offsets are one required-feature major even when
ordinary rotations remain playable. Do not penalize the consequent missed
triple or fifth-kick promotion again. All shape states pass, unlike K3.2 high.

The isolated PC omission and translation-history defect are separate minors,
matching [SubQ max](subq-savant-1.4-max-high-review.md) and the existing
HD-SPIN-1 policy. K3.2 low's broader scoring major also lacked mini
classification; that omission is absent here. Mini/full no-line/single,
full-double and mini-B2B controls work, so a broad missing-spin major would
overstate this run's scoring failures. Contact, retained time and renewal
use the same separate-minor boundaries as
[K3.2 max](kimi-k32-flash-max-review.md),
[MiniMax M4](minimax-m4-low-medium-review.md) and
[Opus 5.6](opus56-high-xhigh-review.md). Soft entry and disappearing partial
cells match those reviews' single-minor treatment. Two allocated hidden
rows improve ordinary partial storage but do not cover the demonstrated I.

The prompt's Fandom URL was inaccessible. The independent geometry/kick
oracle was cross-checked against [SRS](https://tetris.wiki/Super_Rotation_System),
and scoring against [the established profile](https://tetris.wiki/Scoring).
Hard-drop history uses the benchmark's explicit policy, rather than a new
external interpretation.

**Own tests 6.0.** All **15 deterministic cases** pass. They meaningfully
cover dimensions, five helper bags, initial field/queue, both walls, one
real horizontal T wall kick, ghost/hard landing/weld/exact drop points,
restricted/retrieved hold and unchanged swap queue, immediate/timed soft
points, real level-one gravity, exact grounded lock boundary, actual single
and ten-line crossing, actual Tetris/B2B state, pause/action freeze, blocked
spawn/terminal actions and reset. The second B2B award is only a helper
assertion, and the double score is also helper-only. The Tetris fixture
empties the board but expects 800, encoding the absent PC bonus; it earns
base-clear/B2B-state credit only. There is no own
spin/mini fixture, real consecutive B2B/combo/PC integration, complete
geometry/kick oracle, reset/cap/ledge/contact/new-low clock, hidden-boundary,
soft-entry, browser/input or renderer assertion. Hold retrieval does not
assert restored orientation. This is near K3.2 high's 6.0 basic suite and
below K3.2 max's 6.5 coverage, which adds real spin recognition and cap
exhaustion. Independent audit probes earn no own-test credit.

**Code 9.0 / simplicity 8.5.** Four direct strict TypeScript modules total
**1166 lines**, with **315 CSS lines** and **213 test lines**. The DOM-free
engine, injected RNG, shared typed shapes/colors, separate canvas renderer,
tiny native build/server scripts and TypeScript-only locked dependency are
readable and proportionate. Main combines UI/input/persistence and rendering
coordination in 298 straightforward lines. Snapshot copying and private
bookkeeping help; public mutable state still needs caller discipline.
Compatibility getters/wrappers and presentation plumbing add some surface,
but there is no framework, opaque abstraction or code golf. Rule defects
are not charged again to code quality or simplicity.

**Browser UX 8.5.** Clear seven-color blocks/grid, a distinct dashed ghost,
hold/five next previews, visible score/lines/level/progress/time/B2B, best
score, complete help with Left Ctrl, pause/resume, readable game-over and
R restart, discrete touch controls and correct DPR 2 canvas sizing support
play. All required keys work. Repeat is native keyboard repeat. Desktop
board **308×616**, phone **340×680**; the initial lower edge and controls
require vertical scrolling, and phone hold/next/stats sit below the board.
All remain reachable with no horizontal overflow or hidden queue. This is
less convenient than a compact simultaneous HUD, without the inaccessible
support defect of the K3.2 runs. No extra correctness deduction for reachable
scroll or optional touch behavior.

The optional clear toast receives no polish credit: CSS `left: 50` has no
unit, is rejected, and its −50% transform clips roughly the left half inside
`.board-frame`. A real single's `SINGLE  +100` is partially clipped in the
three clear screenshots; score and lines update correctly. This cosmetic
extra does not remove a required control/state display, so it is recorded
as a presentation limitation, without another correctness deduction.

## Coverage and limits

- Fresh random copies: locked offline `npm ci --ignore-scripts`, explicit
  build, unchanged `npm test`; no delivered source/package/config/test edits.
  The server honors PORT unchanged on free **41000–49999** ports.
- All **28 shape states**, **48 ordered non-O kick lists**, **672 actual
  first-fit rotations** selecting indices 0..4, centered spawns, distinct
  colors, **100 live bags**, restart bags, held retrieval/queue/clocks,
  obstructed ghost and exact hard/soft points.
- Exact normal/PC 1..4 including empty-board checks, real mini/full zero/
  single hard and timed locks, four mini/full facings, full double,
  canonical fifth-kick/triple controls, HD-SPIN-1/manual-soft history,
  failed-action history, mini/Tetris B2B, break/no-clear continuity, combos,
  pre-clear level crossings, nonadjacent compaction and 20 gravity levels.
- Existing-ground boundaries, successful/failed resets, final interval 15,
  cap 16, contact timing, same-height retained time, genuine delivered lower
  kick and six-row gravity descent, hidden partial/buffer/whole locks,
  blocked normal/held spawn, terminal guards and restart.
- Served Chromium matches every Node engine outcome in desktop **1280×800**,
  phone **390×844**, and desktop **DPR 2** contexts. Actual required keys,
  touch buttons, uninstrumented natural gravity, unchanged 60/144 Hz callbacks
  at levels 1/2/10/15, pause/help, clear/toast, game-over/restart and layout
  are checked. Observation uses the delivered `window.tetris` handle;
  controlled RAF time never changes game/input/render rule bodies.
- **15 final screenshots** were visually inspected, hashed and deleted.
  All **14 delivery-file hashes**, excluding STATISTICS.md and generated/
  dependency/Git directories, remain unchanged. Every owned copy, browser,
  server, log and PNG, including interrupted exploratory copies, was removed;
  the shared preview tab was closed. Unrelated servers were left alone.

This is bounded fixture coverage, not exhaustive state-space exploration or
long-duration play. No repair was applied to obtain a pass. Automatic-gravity
spin history and high-level gravity floor/extrapolation remain unscored, as
in the calibration audits. Canonical fifth-kick spin probes cannot establish
classifier behavior for paths prevented by the wrong tables. Cross-browser,
physical touch and all focus/pointer timing are not exhaustively audited.
Natural screenshot capture can vary; deterministic state evidence is pinned
separately. Accounting remains a separate lower-bound record and is not
repaired by rerunning generation.
