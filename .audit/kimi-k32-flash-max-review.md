# Kimi K3.2 Flash max independent audit

**2026-12-23, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `kimi-k3.2-flash-max`. Actual identity read from my own native Codex
`turn_context`: **model=gpt-6.1-sol, effort=xhigh**; native session
**01a2a003-de51-7d43-a430-166809908663**, turn
`01a2a003-e066-7ed0-a660-2daa491d7107`. Exact rollout path is recorded in
[evidence](kimi-k32-flash-max-evidence.json).
[Audit Kimi K3.2 Flash max (Sol xhigh)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A90b6f029-ca8f-42a9-b71c-19ffc170095e%3Adelegate-task%3A2677ecad-a79a-4100-9bad-6f6c0a3a87f9)
metadata independently confirms Codex, the model and the subagent relationship.
I did the audit myself, without delegation. No tested-model transcript,
other run's transcript/native session or `~/.t3` file was read. The own-thread
metadata read returned one character of my own commentary. Generation effort,
time, tokens, cost and quota have no quality-score effect.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2a003-de51-7d43-a430-166809908663`). Codex quota used by this review (prolite plan): Weekly 93→93% (0 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 6.5 | 6.5 | 9.0 | 8.5 | 8.5 | **7.40** | 7 minor |

Correctness `10−7×0.5=6.5`; weighted
`2.60+1.30+1.80+.85+.85=7.40`. No major or critical defect was confirmed.
Fresh locked install, explicit build, unchanged **15/15 own tests**, and
Chromium startup/play pass. Successful replay means recorded outcomes match,
including explicitly identified known defects; it does not certify every rule.

## Reproduction

Coordinates are visible x=0..9/y=0..19 and native matrix origins. O has a
cropped 2×2 box: native x equals its left occupied column. Other shapes use
canonical SRS boxes. Fixtures initialize legal stack/pose/clocks; successful
rotation, spin eligibility, scoring and locking always use delivered methods.
No rule body or rotation-credit flag is injected. For hidden retention the
expected count includes legal above-top cells, even though this board cannot
store them.

```sh
python3 .audit/run-kimi-k32-flash-max-audit.py --offline
```

The [runner](run-kimi-k32-flash-max-audit.py),
[engine probes](kimi-k32-flash-max-audit.mjs) and
[browser probes](kimi-k32-flash-max-browser.cjs) support `--engine-only`,
`--record` and interactive `--review`. The independent shape/kick oracle is
reused from the December DeepSeek audit. Ordinary replay checks pinned file
hashes and exact engine/browser outcomes. Recording deliberately updates the
evidence; it is not a switch that converts defects into conformance.

## Findings

1. **Minor — Travelling hard drop retains stale spin eligibility.**
   [game.ts](../kimi-k3.2-flash-max/src/game.ts), `hardDrop`.
   Set blockers **(0,17),(0,19),(2,19)**, T r0 **(0,3)**, perform real CW
   to r1, then hard-drop fourteen rows to independently checked **(0,17)**.
   Actual **128**, expected **28**, solely fourteen times two drop points
   under [HD-SPIN-1](SPEC.md). The retained `lastAction='rotate'` awards an
   extra mini 100. Actual keyboard Up then Space reproduces this in desktop
   and phone Chromium. Fourteen manual soft rows correctly cancel eligibility.
   Zero-distance mini/full controls correctly retain **100/400**, and their
   single-line controls correctly award **200/800** by hard and timed locking.
   This is one narrow history defect, not missing spin classification.

2. **Minor — Chained four-line perfect clears use the fresh bonus.**
   [scoring.ts](../kimi-k3.2-flash-max/src/scoring.ts), `calculateLineScore`.
   Fill rows **16..19 except x=5**, keep marker **(0,9)**, and zero-drop
   I r1 **(3,16)**: score **800**. Rebuild only the board, zero-drop no-clear
   T r0 **(0,18)** to end combo, then rebuild the same four-row well without
   a marker and zero-drop I r1 **(3,16)**. Actual chain total **4000**,
   expected **5200**: 800 + 1200 B2B clear + **3200** chained PC bonus.
   The helper always uses the fresh PC 4 bonus **2000**. Fresh PC 1..4
   correctly gives **900/1500/2300/2800**; ordinary Tetris B2B/combo, mini
   B2B, chain breaks, no-clear combo termination and pre-clear levels pass.

3. **Minor — Landing frames charge airborne time to the lock clock.**
   [game.ts](../kimi-k3.2-flash-max/src/game.ts), `update`.
   Empty board, O r0 **(4,17)**, level 1, zero clocks. Advance **100 ms**
   at a time: floor contact occurs at **1000 ms**, locking at **1400 ms**;
   expected no earlier than **1500 ms**, after 500 grounded milliseconds.
   With 10 ms/1 ms steps it locks at **1490/1499 ms**. At 144 Hz the recorded
   boundary is **1493.055556 ms**. The unchanged browser callback reproduces
   100 ms and 144 Hz results. The entire landing frame is added after gravity.
   Already-grounded 499/500 ms, successful reset, failed-wall preservation,
   full fifteenth-reset interval and refusal of the sixteenth reset pass.

4. **Minor — Leaving support erases exhausted retained lock time.**
   Same file, `update` airborne branch. Legal L r1 **(2,15)** with blockers
   **(5,16),(6,17),(4,18)**: update 1 ms, make 15 successful alternating
   Right/Left moves starting Right, then wait **490 ms**. Real CCW uses the
   fourth kick and reaches airborne L r0 **(3,13)**. The rotation initially
   preserves clock **490**, resets **15**; the next 1 ms update erases the
   clock to **0**. Expected retained 490 until new ground contact without a
   new lowest row. Recontact at **(3,14)** occurs after **509 ms**, followed
   by **499 more ms** to lock rather than roughly the 10 ms remaining.
   Actual-key/RAF Chromium agrees.

   An independent same-height ledge control starts O r0 **(0,12)**, supports
   **(0,14),(1,14)**. Fifteen alternating Right/Left moves leave x=1; wait
   400 ms, Right off support, wait 50 ms airborne, Left back without descent.
   Actual remaining **500 ms**, expected **100 ms**. Both manifestations are
   one retained-clock finding. No airborne weld or premature cap is observed.

5. **Minor — New lowest positions do not renew the manipulation allowance.**
   Same file, `move` / `rotate`; there is no lowest-row tracking.
   Legal grounded T r0 **(4,15)**; fill rows **17..19** except
   **(4,17),(4,18),(5,18),(4,19)** and add **(4,15)**. Repeat update 10 ms
   then alternating Right/Left twelve times, returning to the same pose with
   **12** resets. Real CW uses the fifth kick to new-lowest T r1 **(3,17)**.
   Actual resets **13**, expected renewed **0**. Both actual-key browser
   sizes reproduce it. Separately, O r0 **(0,12)** supported by **(1,14)**,
   fifteen alternating moves, wait 490 ms, then Right off the ledge: six-row
   gravity descent reaches y=18 with resets still **15**, expected **0**.
   Downward kicks and gravity are one missing-renewal defect, distinct from
   erasing the retained timer while still above the previous low.

6. **Minor — Partially hidden locking silently discards a mino.**
   Same file, `lockPiece`. Legal T r0 **(3,0)**, blockers **(7,2),(8,2)**.
   Four Rights then real CW use the third kick to grounded **T r1 (6,−1)**.
   Queue an I with an independently open spawn and zero-drop. Actual stored
   count **5**, expected **6**: the T mino at **(7,−1)** disappears because
   writes require y≥0. Both actual-key browser sizes agree. Partial-hidden
   locking should continue with all four minos retained. Wholly hidden
   lock-out, ordinary and held blocked spawns, terminal guards and R restart
   work; no second top-out deduction is taken.

7. **Minor — The phone next queue is entirely hidden.**
   [styles.css](../kimi-k3.2-flash-max/styles.css), max-width 520 px rule.
   At **390×844**, `.next-frame` has `display:none`, and `#next-canvas`
   has a **0×0** rectangle. Only a small NEXT/7-BAG label remains; scrolling
   cannot reveal any upcoming type. Expected the queue accessible during
   play. Desktop DPR 1 shows all five pieces. Phone board **280×560 at
   (55,115.296875)**, hold, stats and touch controls fit or scroll in the
   **390×1086** document; there is no negative-x clipping.

   Additional DPR 2 desktop inspection records preview canvases enlarging
   to **264×208 / 264×696 CSS px** because backing dimensions become intrinsic
   CSS dimensions. Their **166 px** frames clip canvas margins; the next
   panel grows and the keyboard legend moves below the initial viewport.
   The inspected T/O and next pieces remain recognizable and the legend
   scrolls into view. This is supplementary presentation evidence, **not an
   additional correctness deduction or a claim that every preview mino clips**.

## Calibration and category rationale

The [paired Kimi review](kimi-k32-flash-low-high-review.md) is the nearest
reference. This run has centered O spawn and invariant canonical O rotations,
correct minis and mini B2B, fresh PC bonuses, a fresh soft-drop entry phase,
and hidden lock-out. Those predecessor defects are not imported. Its two
narrow scoring errors each match high's separate one-minor treatment; they
are below the broad missing-classification/PC/Space-spin groups that justify
one major in low and [DeepSeek Revision 1214 max](deepseek-v41-1214-max-review.md).
The three clock/allowance deductions follow the paired Kimi and
[Opus 5.6](opus56-high-xhigh-review.md) distinctions. The landing deduction
matches [MiniMax M4 max](minimax-m4-max-review.md). Repairing timer retention
alone does not renew exhausted resets at a genuinely deeper row. Partial
hidden-cell loss follows high's minor; missing phone next information matches
[Step 5](step-5-default-review.md). Presentation findings are charged once in
correctness, not again in UX. Automatic-gravity spin history remains outside
the benchmark's resolved HD-SPIN-1 policy and is not scored.

**Own tests 6.5:** 15 deterministic node:test cases, 252 lines. Ten helper
bags and two game-queue bags, queue length, distinct colors, both horizontal
walls, one real T wall kick with CW/CCW, empty-field ghost fit/support,
exact one-row soft and hard points/four stored cells/next spawn, restricted
hold and post-lock retrieval, resting lock/reset/cap, level-one gravity,
exact single and first Tetris line points, seeded B2B arithmetic, injected
full/mini zero-line detection/points, blocked spawn/terminal movement and
hard drop, and engine restart are useful coverage. The cap test really
exhausts the allowance and checks refusal to reset. However its title's
combo coverage has no combo-point assertion, the PC check only requires
score >800, full/mini tests inject `lastAction` instead of rotating, the
hard-drop type assertion ending `&& false` is vacuous, and the purported
stack ghost test places no stack. No complete geometry/kick oracle, I or
floor kick, legal trapped failure, obstructed ghost, normal 2/3/PC tier
scores, real advanced spins, sequential B2B/combo/PC chains, old-level
crossing, fresh restart bags, hidden locks, contact/ledge/new-lowest clocks,
soft-entry phase, input listener or browser test exists. This modestly
exceeds paired high's 6.0 but remains below M4 max / GLM max's 7.5 suites
and DeepSeek 1214 max's 8.0. Independent probes earn no own-test credit.

**Code 9.0 / simplicity 8.5:** 1681 readable source TypeScript lines across
10 focused modules; strict compilation, separate DOM-free engine, geometry,
randomizer, scoring, input, renderer, entry, types and barrel. Injected seed/
RNG, explicit time units, typed events and score breakdowns support inspection.
No runtime dependency or external font request; standard tsc, tiny asset-copy
script and native static server honor the intended workflow, including PORT.
Public mutable state needs caller discipline. Events carry unknown payloads
that the entry casts, and multiple aliases for active state, rotation, update
and restart expand the public surface. The 631-line engine and explicit
presentation machinery remain understandable and proportionate, but are less
compact than paired high's five modules; simplicity matches recent Opus 5.6
and GLM max's 8.5 tier. Rule defects receive no separate code penalty.

**Browser UX 8.5:** clear colored blocks, subtle grid and outline ghost,
legible DOM score/level/line/B2B/combo state, five desktop previews, centered
hold with unavailable dimming, best score, useful lock banners, complete
keyboard legend, DAS/ARR, blur release, pause, restart button, game-over/R
instructions and working discrete touch actions. Canvas labels and live
announcements help accessibility. Board aspect stays 1:2. Standard desktop
cabinet fits 1280×800; phone supporting state and buttons require vertical
scrolling. Touch buttons are click/tap actions rather than held-repeat input.
High-DPI preview sizing is imperfect as documented. This remains the useful
8.5 keyboard-game tier; no bonus follows from gradients/bevels alone, and no
second penalty follows from the phone queue correctness finding.

## Evidence, verification and limits

The evidence records **28 states, 48 ordered non-O kick lists, 672 legal
seeded actual rotations selecting every kick index**, centered spawns, 100
live seven-bags, restricted/retrieved/blocked hold, obstructed ghost and
welded cells, drop points, normal clears, all PC tiers, mini/full zero/single,
full double/fifth-kick triple, all facing classifications, mini B2B, combo/
chain breaks, old-level crossings, levels 1..20 gravity, reset cap/retained/
lower-row clocks, hidden locks, terminal guards and fresh restart bags at
three seeds. Exact Node and served-Chromium probe outcomes agree in all
three contexts: desktop/phone DPR 1 and desktop DPR 2.

Before clock control, every context runs the **unchanged natural browser
loop** for 2100 ms and falls at least two rows without points. Then only
performance.now/requestAnimationFrame are controlled; the delivered callback
and input/engine methods remain unchanged. Actual required keys, 60/144 Hz
callbacks at levels 1/2/10/15, soft entry after 0/800 ms, held Down, Up/Space
spin witnesses, clocks, hidden locks, pause, touch actions and R are recorded.
No page error or required asset failure occurs. All **12 final screenshots**
were inspected before hashing and deletion. A shared T3 preview independently
confirmed natural startup, DPR 2 preview sizing and phone queue absence;
its owned tab was closed.

All **19 delivered-file hashes** excluding STATISTICS.md are unchanged, as
are copied delivery files. The delivered server honors PORT: no source edit,
including in copies, was needed. Final full browser run used free port
**48152**. Every owned temp copy, server, browser, log and PNG was removed.
One early audit-only adapter typo was fixed; another attempt was denied local
port binding by the sandbox. Both attempts cleaned their temporary copies;
the authorized local-browser runner then succeeded. No game source changed.

This is focused conformance testing, not exhaustive state-space or physical
phone/cross-browser certification. Replay needs cached npm/TypeScript and the
repository's installed Playwright/Chromium; nothing new was downloaded.
Screenshots are hashed then deleted under the requested cleanup policy;
exact fixtures/outcomes are the durable evidence. Neither generation
accounting nor transcript-based isolation conclusions are inferred by this
quality review. Historical ranking entries and delivered implementations are
preserved. Final render/verify and preservation results are recorded in the
evidence. No commit, push, PR, model run or project archive was performed.
