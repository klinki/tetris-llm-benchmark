# Kimi K3.1 Pro low / high independent audit

**2026-12-23, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Reviewed `kimi-k3.1-pro-low` first, then `kimi-k3.1-pro-high`.
Actual identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**; native session
**01a2a2b2-58c3-76d2-a9a4-ce387a1365e4**, turn
`01a2a2b2-5997-7cd3-a09f-5c3e249c943c`. The rollout path is recorded in
[evidence](kimi-k31-pro-low-high-evidence.json).
[Audit Kimi K3.1 Pro low and high](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A1799ddb9-d3d5-41f4-be66-10823d066f09%3Adelegate-task%3Akimi-k31-pro-low-high-review-1)
metadata confirms Codex, the model and the independent subagent relationship.
I did the audit myself, without delegation. No tested-model transcript,
other run's transcript/native session or `~/.t3` file was read. The own-thread
metadata request exposed one character of my own commentary. Generation
reasoning effort, time, cost, tokens and quota do not affect these quality
scores. Reviewer quota recording and isolated run-project archival remain
the orchestrator's work.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2a2b2-58c3-76d2-a9a4-ce387a1365e4`). Codex quota used by this review of 2 runs together (prolite plan): Weekly 96→97% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| low | 7.0 | 5.0 | 9.0 | 9.0 | 8.0 | **7.30** | 6 minor |
| high | 6.0 | 5.5 | 9.0 | 9.0 | 8.5 | **7.05** | 1 major, 5 minor |

Low correctness `10−6×0.5=7.0`; weighted
`2.80+1.00+1.80+0.90+0.80=7.30`.
High correctness `10−1.5−5×0.5=6.0`; weighted
`2.40+1.10+1.80+0.90+0.85=7.05`.
Both pass fresh locked installs, explicit builds, unchanged own tests and
Chromium startup. Low delivers one smoke script with all assertions passing;
high passes all **9 named tests**. A replay pass reproduces recorded outcomes,
including identified defects; it does not mean every rule conforms.

## Reproduction

```sh
python3 .audit/run-kimi-k31-pro-low-high-audit.py --offline
```

The [runner](run-kimi-k31-pro-low-high-audit.py),
[engine probes](kimi-k31-pro-low-high-audit.mjs) and
[browser probes](kimi-k31-pro-low-high-browser.cjs) use fresh random disposable
copies. `--engine-only`, `--effort low|high`, `--record` and interactive
`--review` are supported. Recording updates evidence deliberately; ordinary
replay compares delivery hashes and exact engine/browser outcomes.

All coordinates below use native downward-positive **x=0..9, y=0..21**;
visible row zero is **y=2**. Non-O pieces and high's O use canonical SRS
local coordinates. Low crops O to local columns 0 and 1 and compensates with
spawn x=4; this representation is normalized for the 28-state comparison.
Fixtures initialize legal poses, stacks and clocks. Rotations, spin eligibility,
translation, locking and scoring use delivered methods. No rotation-credit
flag or rule body is injected. A proxy adapts names only. Browser observation
appends `window.__auditRaw=game` to the served main module and controls RAF
time; on-disk implementation files and all rule/input/render bodies stay unchanged.

## Low findings

1. **Minor — Travelling hard drop retains stale spin eligibility.**
   [game.ts](../kimi-k3.1-pro-low/src/game.ts), `hardDrop`.
   Set blockers **(0,19),(0,21),(2,21)**, T r0 **(0,5)**. Real CW reaches
   r1; independently checked ghost is **(0,19)**. Hard-drop fourteen rows:
   actual **128**, expected **28**, solely drop points under
   [HD-SPIN-1](SPEC.md). Actual Up/Space reproduces this in desktop, phone
   and DPR 2 Chromium. Fourteen successful manual soft rows correctly cancel
   credit and give **14**. Zero-distance mini/full controls correctly retain
   **100/400**, and their single-line controls give **200/800**, both through
   hard drop and timed locking. This is a narrow history defect.

2. **Minor — Perfect-clear bonuses are absent.**
   Same file, `applyScore`. Fill row **21** except x=3..6; put I r0 **(3,20)**
   and zero-drop. The board empties, but actual **100**, expected **900**.
   Complementary O/T/I placements clearing the last 2/3/4 rows empty the
   board but give **300/500/800**, expected **1500/2300/2800**. A marker-
   preserving Tetris, no-clear lock to end combo, then Tetris PC totals
   **2000**, expected **5200**. This is one missing bonus branch, including
   its chained variant. Actual-key Chromium reproduces the single PC.
   Normal clears, mini/full spins, mini/Tetris B2B, combos and old-level
   multipliers pass.

3. **Minor — Leaving support erases exhausted retained lock time.**
   Same file, `onSuccessfulMove`. O r0 **(0,14)**, supports **(0,16),(1,16)**.
   Make 15 successful alternating Right/Left moves, starting Right, leaving
   x=1 with resets 15. Wait **400 ms**, Right to x=2 off support, wait
   **50 ms** airborne, Left back to x=1 without descent. Actual remaining
   delay **500 ms**, expected **100 ms**. The first airborne lateral move
   sets `lockElapsed=0` despite the exhausted cap. The airborne interval
   should suspend the retained clock. Native-action and actual-key/RAF
   Chromium checks agree.

4. **Minor — New lowest positions do not renew the manipulation allowance.**
   Same file, `stepDown` / `onSuccessfulMove`; no lowest-row tracking exists.
   Grounded T r0 **(4,15)**: fill rows **17..19** except **(4,17),(4,18),
   (5,18),(4,19)**; add **(4,15),(4,20)**. No row starts complete.
   Repeat update **10 ms**, then alternating Right/Left, **12 times**,
   returning to the same grounded pose with resets 12. Real CW uses the
   fifth kick and reaches T r1 **(3,17)**, lowering its occupied bottom
   from row 16 to 19. Actual resets **13**, expected renewed **0**.
   Actual-key Chromium agrees. A separate O descent keeps exhausted resets
   **15** after falling six rows to the floor, expected **0**: O r0
   **(0,14)**, support **(1,16)**, fifteen alternating moves, wait 490 ms,
   Right off support, then natural gravity to y=20. Gravity and kick
   manifestations form one missing renewal finding.

5. **Minor — Soft-drop entry spends prior normal gravity time.**
   Same file, `update`, and [main.ts](../kimi-k3.1-pro-low/src/main.ts).
   Empty board, O r0 **(3,2)**, zero clocks. Wait **800 ms** normally in
   10 ms steps: no movement. Enable Down and advance **1 ms**: actual
   **one row / one point**, expected **zero** from a fresh accelerated
   interval. With no preceding normal wait, the same Down/1 ms gives
   **zero**. Actual-key Chromium agrees. The old accumulator immediately
   meets the newly selected 50 ms interval. Unlike max, this loop clears
   the remainder on descent, so the demonstrated error is one premature
   row rather than a multirow burst.

6. **Minor — The ceiling rejects legal upward SRS kicks.**
   [game.ts](../kimi-k3.1-pro-low/src/game.ts), `collides` (`y < 0`).
   Start at normal I r0 **(3,0)**, blockers **(3,3),(5,3),(6,3)**, then
   advance **1000 ms** to I r0 **(3,1)**. Real CW fails, staying at that
   pose. Canonical first-fit is the fifth kick to **I r1 (4,−1)**, with
   cells **(6,−1),(6,0),(6,1),(6,2)**: all avoid the stack and one is
   visible. The artificially solid upper boundary rejects it solely
   because the first cell lies above allocated storage. Actual Up/RAF
   reproduces this in desktop, phone and DPR 2 Chromium. This is separate
   from the correct 48 kick lists and is one ceiling-boundary minor,
   calibrated to [MiniMax M3.1 max](minimax-m31-flash-review.md).

## High findings

1. **Major — Two I-piece SRS kick lists reverse their vertical signs.**
   [pieces.ts](../kimi-k3.1-pro-high/src/pieces.ts), `I_KICKS`, **3→0 / 0→3**.
   Their fourth/fifth offsets retain upward-positive signs in a downward-
   positive engine. **2 of 48** non-O lists differ and **9 of 672** sampled
   legal native rotations diverge from independent first-fit selection.
   On an empty board, I r0 **(3,20)**, real CCW: actual remains r0 **(3,20)**;
   expected **I r3 (2,18)** via the fourth candidate. Actual Z reproduces
   this at all three browser configurations. CW floor I/T controls work;
   all **28** states and all JLSTZ kicks pass. This is one required-feature
   major; it is substantially narrower than max's inverted full tables.

2. **Minor — Travelling hard and manual soft drops retain stale spin credit.**
   [game.ts](../kimi-k3.1-pro-high/src/game.ts), `hardDrop` / `moveDown`.
   Use low finding 1's blockers, T pose and real CW. Fourteen-row hard drop
   gives **128**, expected **28**. Alternatively take fourteen successful
   manual soft rows then zero-drop: actual **114**, expected **14**.
   `lastRotationKick` survives both translations. Actual Up/Space and
   Up/fourteen Down presses/Space reproduce these in all browser contexts.
   Zero-distance mini/full no-line and single controls pass by hard and
   timed locking. Both stale-credit manifestations are one finding.

3. **Minor — Landing frames charge airborne time to the lock clock.**
   Same file, `update`. Empty board, O r0 **(3,19)**, level 1, zero clocks.
   Step **100 ms** at a time: contact **1000 ms**, lock **1400 ms**, expected
   no earlier than **1500 ms**. At 10/1 ms steps it locks at **1490/1499 ms**;
   at 144 Hz, **1493.055556 ms**. The unchanged browser callback reproduces
   only **400 ms** from contact to lock with 100 ms callbacks (contact at
   1100, lock at 1500 in its floating-point sequence), and about **493 ms**
   at 144 Hz. Already-grounded 499/500 ms, successful/failed resets and the
   full fifteenth-reset interval pass.

4. **Minor — Leaving support erases exhausted retained lock time.**
   Same file, `afterManualMovement` and `update` airborne branches.
   Use low finding 3's sequence with high's O native x shifted left by one:
   start **(−1,14)**, fifteen alternating moves leave x=0, Right to x=1
   leaves support, Left returns. Actual retained clock **0**, remaining
   delay **500 ms**; expected retained **400**, remaining **100 ms**.
   Native-action and actual-key/RAF Chromium checks agree. This is separate
   from contact-frame overcharge and lower-row renewal.

5. **Minor — New lowest positions do not renew the manipulation allowance.**
   Same file, `moveDown` / `afterManualMovement`; no lowest-row tracking.
   Low finding 4's exact legal T fixture and real fifth kick leave resets
   **13**, expected **0**. The separate six-row O descent (native initial
   x=−1) leaves resets **15**, expected **0**. Actual-key Chromium reproduces
   the kick case. Gravity and down-kick paths form one finding.

6. **Minor — A partly visible lock above the buffer causes premature game over.**
   Same file, `lockActive`. Start at normal I r0 **(3,1)**, blockers
   **(3,3),(5,3),(6,3)**, all outside its occupied cells. Real CW takes
   the correct fifth **0→1** kick to grounded I r1 **(4,−1)**, occupying
   **(6,−1),(6,0),(6,1),(6,2)**. One mino is visible. Set O next; its spawn
   cells **(4,1),(5,1),(4,2),(5,2)** are independently open. Zero-drop:
   actual game over, active null, only **6** cells stored including the
   three original blockers. Expected continuing play with all **7** cells
   preserved. Actual keys reproduce this in all browser contexts. This
   canonical successful kick is independent of the two wrong I lists.
   Partial locks wholly within the allocated two-row buffer and wholly
   hidden lock-out pass.

## Calibration and category rationale

The SRS major follows [K3.1 max](kimi-k31-pro-max-review.md),
[Qwen Flash](qwen38-flash-review.md) and [M3.1](minimax-m31-flash-review.md):
incorrect required kick data is one major, without charging individual failed
placements again. High has two bad lists; low has none in the sampled region. Its separate
upper-ceiling finding follows the existing M3.1 max minor, without counting
the same failed rotation as a second table defect.
Both recognize minis, so neither merits K3.2 low's broader scoring major.
The isolated PC omission, translation history, contact timing, retained time,
renewal and soft-entry boundaries match the separate-minor treatment in
[K3.2 low/high](kimi-k32-flash-low-high-review.md),
[K3.2 max](kimi-k32-flash-max-review.md), [M4](minimax-m4-low-medium-review.md)
and K3.1 max. High's premature partial top-out/cell loss is grouped into
one storage-boundary minor. Low's correct contact timing and manual-soft
history and high's correct fresh/chained PCs are not deducted.

The prompt's Fandom URL was inaccessible. The independent geometry/kick
oracle was cross-checked against [SRS](https://tetris.wiki/Super_Rotation_System)
and the scoring expectations against [Scoring](https://tetris.wiki/Scoring).
HD-SPIN-1 supplies the benchmark-specific translation-history policy.

**Own tests: low 5.0.** The unchanged deterministic 92-line smoke script
covers dimensions/queue, one live bag, four-cell shape cardinalities, lateral
movement, ghost lower bound, exact empty-field hard points and presence of
settled cells, hold restriction/retrieval, exact single clear, a real T wall
kick, terminal hard-drop guard/restart and eventual natural gravity locking.
The single fixture empties the board but expects 100, encoding the absent
PC bonus; it earns base-clear credit only. The blocked-spawn fixture fills
cells under the active piece, so it is weaker than a legal spawn transition.
An abandoned preliminary line setup remains. There is no exact ghost/weld
geometry, soft-drop points, exact gravity/lock boundary, reset/cap/ledge,
spin/mini/B2B/combo/PC integration, hidden boundary, complete SRS oracle or
input/browser assertion. It improves on K3.2 low's 4.0 suite with exact basic
scores, hold retrieval and restart, but is narrower than K3.1 max's 6.0.

**Own tests: high 5.5.** All **9 named deterministic tests** pass. They
cover two helper bags, queue/legal spawn/dimensions, exact manual-soft and
hard-drop points, an actual single with exact score and status text, held
retrieval/restriction, a real T floor kick, four-cell hard weld, exact level-
one 999/1000 ms gravity and grounded 499/500 ms lock, blocked held spawn
and restart. The ghost test reads its destination but never compares the
settled cells to it. The floor-kick test asserts y and orientation but not
x. There is no advanced scoring, spin/mini/PC/B2B/combo, actual level
crossing, cap/ledge/contact/renewal, hidden-boundary, full geometry/kick or
input/browser assertion. This earns more than low's eventual-only clock
check, below max's 15-case 6.0 suite and K3.2 max's 6.5 coverage. Independent
audit probes earn no own-test credit.

**Code 9.0 / simplicity 9.0, both.** Low has **535** readable strict
TypeScript lines in two direct engine/UI modules; high has **680** in eight
small purpose-specific modules. Both inject RNG, keep the engine DOM-free,
share shape data with rendering, have locked TypeScript-only development
dependencies and tiny native HTTP servers. Neither uses a framework, code
golf or an opaque abstraction. High's input, renderer, randomizer and types
separation remains proportionate. Public state/private emitted fields need
caller discipline. Low's test residue is modest. Rule defects are not charged
again to code or simplicity. Both are smaller than max's 1166-line version.

**Browser UX: low 8.0 / high 8.5.** Both provide distinct colors, grid,
readable ghosts, five next previews, hold, score/lines/level and working
required keys, game-over feedback, R and clickable restart. Desktop/phone
supporting state fits or scrolls vertically without horizontal clipping;
DPR 2 previews remain sharp. Low dims unavailable hold and has clear outlined
ghosts but uses OS horizontal repeat, hides all keyboard help at 390 px,
and has no scoring-event feedback. High adds controlled 150 ms DAS/40 ms
ARR, separate 35 ms Down repeat, readable clear/spin/combo/B2B messages and
phone-visible required-key help. Its side column stretches the desktop
board wrapper below the real playfield and pushes help below the 800 px
fold; ordinary vertical scrolling reaches it. No data/control is irretrievably
clipped. Neither offers touch play controls or pause; those are optional
polish limits, without correctness deductions. Low's external Google fonts
loaded in this audit; fallback fonts exist. They receive no quality credit
beyond legibility.

## Coverage and limits

- Fresh random copies: locked offline `npm ci --ignore-scripts`, explicit
  build and unchanged `npm test`. No delivered files were edited. Both
  servers honor PORT unchanged in the free **41000–49999** range.
- Per run: **28** normalized shape states, **48** ordered non-O kick lists,
  **672** actual rotations selecting indices 0..4, centered spawns, invariant
  O cells, **100** live bags, restart bags, hold restriction/retrieval/
  orientation/queue/clocks, obstructed ghosts and exact drop/weld checks.
- Normal clears/PC 1..4 and empty-board checks, real mini/full no-line/single
  by hard/timed locking, four facings, full double, canonical fifth-kick
  promotion/triple, failed-action history, hard/manual-soft history,
  mini/Tetris B2B, chain breaks, combos, pre-clear levels, nonadjacent
  compaction and gravity boundaries across **20** levels.
- Exact resting lock delay, failed/successful manipulation, final reset 15,
  refused reset 16, landing time, exhausted same-height retained time,
  genuinely lower kick/descent, ordinary hidden partial/whole locks,
  blocked normal/held spawns, terminal guards and restart. High adds the
  canonical negative-row partial lock. Low's sampled first-fit oracle
  respects its negative-y ceiling; a separate canonical upward I fixture
  demonstrates the ceiling defect and is scored independently. Low's kick
  agreement does not certify above-buffer rotations. Low's older max-specific above-buffer sequence stays
  within the buffer and is recorded as a control, not a cell-loss finding.
- Every Node engine result matches served Chromium at **1280×800**, **390×844**
  and desktop **DPR 2**. Actual required keys, natural uncontrolled gravity,
  unchanged 60/144 Hz callbacks at levels 1/2/10/15, entry/held controls,
  scoring, kicks, clocks, hidden locks, layout and R restart are checked.
  This is Chromium coverage, not certification of every browser, input
  device, stack or long game. No blanket claim about unresolved automatic-
  gravity spin history is made.
- All **30 final screenshots** were inspected, hashed and deleted. The
  final legal lower-kick fixture replay produced exactly the same screenshot
  hashes, so those inspections remain applicable. **11 low / 16 high**
  delivery hashes exclude STATISTICS.md and dependency/build/Git directories.
  Copies and sources remain unchanged. Every owned browser/server, temporary
  copy/log/PNG and the shared preview tab was cleaned. A sandbox port-binding
  denial was resolved by authorized escalation; two preliminary inspection
  passes were discarded before the final evidence pass, with cleanup.
