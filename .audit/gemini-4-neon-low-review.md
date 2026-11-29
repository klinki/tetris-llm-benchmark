# Gemini 4 Neon low (Junie) independent quality audit

**2026-11-29, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `gemini-4-neon-low-junie`, Gemini 4 Neon at low effort via JetBrains
Junie CLI, headless. Actual reviewer identity read from my own native Codex
**`turn_context`: model `gpt-6.1-sol`, effort `xhigh`**; native session
**`01a228fa-f860-71a1-adc1-63d18cbb0349`**, turn
`01a228fa-facf-7ba1-909b-36e056a36552`. Exact rollout path is recorded in
[evidence](gemini-4-neon-low-evidence.json). The
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A23c2ac01-e227-4c21-a9d2-a300c9b210bf%3Adelegate-task%3Ae6098b64-d8f8-4a2c-93c5-e47bea6b2897)
is independent of generation. I did this audit myself, without delegation.
No Junie session, tested-model transcript, other native session or `~/.t3`
file was read. Only my own native `turn_context` and environment identity
metadata were read. Generation effort, time, tokens, cost, quota and harness
novelty have no quality-score effect. Parent accounting, reviewer-gate
recording and project archival remain separate.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a228fa-f860-71a1-adc1-63d18cbb0349`). Codex quota used by this review (plus plan): 5-hour 5→15% (10 points), Weekly 47→48% (1 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 7.5 | 6.5 | 8.5 | 9.0 | 8.5 | **7.75** | 5 minor |

Correctness `10−5×0.5=7.5`. Weighted
`7.5×.40 + 6.5×.20 + 8.5×.20 + 9×.10 + 8.5×.10 = 7.75`.
The delivery builds, passes **8/8 unchanged own smoke tests**, and plays in
both Chromium sizes. There is no critical or major finding. Passing audit
assertions reproduce documented defects as well as conforming behavior.

## Confirmed findings

All fixture coordinates below use visible x=0..9, y=0..19 and canonical SRS
origins; native board storage adds20 to y. Only board, pose, RNG and fresh
clock setup are injected. All movements, rotations, locks and scoring call
the delivered rules; no spin eligibility or successful rotation is assigned.

1. **Minor — Mini T-spins receive full-spin scores.**
   Set T r3 at **(3,17)** and stack **(5,17),(3,19),(5,19)**. Perform a real
   CW rotation to r0, verify zero ghost distance, then hard drop. Actual
   **400**, expected mini **100**. Filling row18 at x0,1,2,6,7,8,9 makes a
   mini single: actual **800**, expected **200**. Timed500ms locks agree.
   Four facings and actual fourth-kick mini versus fifth-kick promotion were
   also probed. The binary `isTSpin()` tests only three occupied corners;
   it has no front-corner or kick-index classification. Full zero/single/
   double and spin-B2B/combo pass. This is one classifier finding.

2. **Minor — The benchmark perfect-clear bonus is absent.**
   Fill row19 at x0,1,2,7,8,9; place I r0 at **(3,18)**. A zero-travel hard
   drop clears the only occupied row and leaves an empty board. Actual
   **100**, expected **900** (single100 + bonus800). Independent two/three/
   four-row perfect clears give **300/500/800**, expected **1500/2300/2800**.
   Tetris / no-clear / Tetris-PC totals **2000**, expected **5200**. The
   ordinary clear, combo, B2B, pre-clear-level scoring paths work;
   `applyScoring()` has no empty-board bonus. One isolated scoring omission.

3. **Minor — Entering soft drop spends accumulated normal-gravity time.**
   Put O r0 at **(3,0)**, then advance800ms as80 ordinary10ms updates. It
   remains at y0. Press actual Down: the immediate step correctly moves to
   y1 and awards1. Advance the unchanged app callback1ms while Down is held.
   Actual **y17 / score17**, expected **y1 / score1** before a fresh50ms
   soft interval has elapsed. The old800ms is consumed as16 soft intervals.
   Reproduced through delivered DOM listeners at both viewport sizes.
   `setSoftDrop()` changes a flag without clearing/rebasing
   `gravityAccumMs`; `softDropStep()` does not clear it either. Blocked
   grounded entry does not burst because grounded ticks clear gravity time.

4. **Minor — Exhausted lock-reset allowance survives lower descent.**
   Ground O r0 at **(−1,12)** on supports **(0,14),(1,14)**. Perform14
   successful alternating Right/Left moves, starting Right. Right twice:
   the first spends reset15 while grounded, the next leaves the ledge.
   Advance with1ms callbacks until the O reaches the floor,6000ms after
   departure. Actual `lockResets=15` remains. Wait400ms, move Right
   successfully, then wait100ms: actual **six stored cells and a replacement
   piece**, expected only the two supports and the O still active after
   its fresh movement reset. Lower descent must renew the manipulation
   allowance. Both Chromium controllers reproduce it. The lock timer itself
   correctly clears in flight: even after15 resets and490ms on the ledge,
   it lands at6000ms and locks at6500ms. There is no retained-clock or
   mid-air-lock finding here. Stationary499/500ms, failed-wall nonreset,
   successful reset and a full500ms after reset15 all pass.

5. **Minor — The supporting panels are clipped on phones.**
   At **390×844**, measured document width is **549px**, with the300×600
   board at **x37.5,y122**. The left170px panel starts **x−154.5**, the
   right panel **x359.5**; hold canvas starts **x−121.5**, next **x392.5**.
   Hold, scores and controls are mostly outside the left edge and all five
   next piece contents are beyond the right edge. Initial uninstrumented
   play and controlled held-O/active-T screenshots both show it. The fixed
   three-column flex layout has no narrow reflow. Desktop1280×800 fits
   correctly. This is one responsive-layout deduction, not a second UX
   penalty. Coordinates reflect the host Chromium scrollbar geometry.

## Calibration and category rationale

[Gemini Argon high](gemini-high-review.md) and the original
[Gemini medium](october-review.md) establish one minor each for the isolated
perfect-clear omission and phone support clipping. Neon repeats both and
adds three independently reproduced edge defects. The mini classifier
matches [GPT-5.6 Sol medium](gpt56-sol-review.md)'s separate−0.5; ordinary
scoring and full spins work, so a broad scoring major is inappropriate.
The reset allowance is the same policy as
[Astra max](gpt6-astra-max-review.md)'s grouped lower-row minor, with only its
allowance manifestation present here. Soft entry matches the ordinary
soft-transition minor in [Opus effort audits](opus55-efforts-review.md) and
the controller-reachable timing findings in
[Astra medium/high](gpt6-astra-medium-high-review.md). No finding is deducted
again from the other categories. There is no deduction for optional touch,
pause, sound, high-level16ms gravity floor, normal frame rounding, spawn
height or unresolved automatic-gravity spin-history policy.

**Own tests6.5:**177 TypeScript lines / eight deterministic smoke functions
check five helper bags, initial five-piece queue, restricted/post-lock hold
retrieval, one left/right move, an unobstructed ghost being below the active
piece, exact hard-drop points, one pair of O wall rotations,450/550ms locking,
an exact integrated single with drop points, level-one gravity being near
1000ms, blocked spawn and basic reset scores. Meaningful breadth matches the
6.5 smoke tiers in [Sol5.6](gpt56-sol-review.md) and
[Sol6.2 medium](gpt62-sol-review.md). It is substantially narrower than the
Argon high8.0 suite and Astra max8.5 suite. The wall case asserts success,
using an O piece, without any nonzero kick; the gravity
case tests no progression despite its name. The top-out fixture inserts
blocks into the current active area rather than independently validating
that pose. There is no28-state/ordered-kick oracle, blocked-ghost/weld-cell
check, soft-drop points/entry, double/triple/Tetris, full/mini/B2B/combo/PC,
lock reset/cap/ledge/contact, level crossing, hidden/partial lock, restart
bag, DOM/input/browser assertion. Audit probes earn no own-test credit.

**Code8.5 / simplicity9.0:**1007 readable source TypeScript lines, plus177
own-test lines, across types, shapes/bag, engine, renderer and entry/input.
Strict TypeScript, injected randomness, explicit constants, shared geometry,
bounded40-row board, straightforward helpers and no runtime dependencies
make the implementation easy to follow. TypeScript5.9.3 is the only locked
development package. There is no imported framework, external asset/font,
or unnecessary game abstraction. This is less machinery than Argon high's
1892 source lines and comparable in scale to Astra max's994, supporting9.0
simplicity. Relative to the9.0 code tier, input and animation state are
module globals; `getSnapshot()` shares board rows behind a readonly type
rather than isolating snapshots; engine emits a public cell mutation helper;
and the minimal static server serves any readable in-root path rather than
allowlisting game assets. These are maintainability/API choices, not extra
correctness deductions or a security certification.

**Browser UX8.5:**clear high-contrast grid, seven distinct colors, legible
landing ghost, dimmed spent hold, five square recognizable previews,
DOM score/level/lines and complete keyboard legend. Desktop fits vertically
and horizontally. All required actual host keypresses and real R restart
work; native160ms DAS /45ms ARR logic is present. The canvas has no accessible
label/focus affordance, and there are no pointer controls, pause/focus-loss
handling or high-DPI backing adjustment. Those broader interaction and
presentation features distinguish the9.0 tier; the phone-clipping minor is
already charged once to correctness, matching the earlier Gemini UX8.5.

## Coverage, preservation and reproduction

Read the supplied instructions, task, reviewer brief, ranking rules,
[HD-SPIN-1](SPEC.md), calibration reviews, and all13 delivered files except
statistics (metadata has no quality effect). SHA-256 covers those13 files,
excluding dependencies, emitted output, Git and **STATISTICS.md**. Delivery
and copied source hashes remain unchanged. All107 earlier ranking entries
are preserved. Existing orchestrator registry/pricing/script/README changes
were left intact; only generated README table content changes on render.
No generation, commit, push, PR, archival, statistics or script edit occurred.

```sh
python3 .audit/run-gemini-4-neon-low-audit.py --offline --engine-only
```

The [runner](run-gemini-4-neon-low-audit.py) creates random temporary copies,
runs cached `npm ci --ignore-scripts`, explicit build, unchanged `npm test`
and [engine probes](gemini-4-neon-low-audit.mjs). The
[browser module](gemini-4-neon-low-browser.cjs) exports the shared setup/checks
actually used, plus an optional standalone installed-Playwright runner.
Default full mode uses that standalone path; **this audit used the required
T3 shared-preview path**, with `--preview --review --record`. The runner
pauses first for unmodified baseline inspection, then adds only RNG/RAF and
state/reset/render accessors to temporary emitted `dist/main.js` and serves
`dist/audit-browser.js`. In the owned tab, reload, import the browser module,
call `setup(bundle)` and `checks()` at both1280×800 and390×844, and save
`{views:{desktop:{engine,...checks},mobile:{engine,...checks}}}` to the printed
`browser.json` path before continuing. Additional actual host keys and
baseline snapshots are recorded separately. No rule bodies are replaced.
Omit `--offline` if the locked dependency is not cached. `--record` deliberately
replaces pinned evidence; ordinary reruns assert existing engine outcomes.

Coverage includes28 canonical states,48 ordered non-O kick lists and576
actual first-fitting rotations;100 live bags; hold/queue/retrieval/clocks;
all seven obstructed ghosts and exact drop points; stationary/cap/ledge/
contact/lower-row clocks;20 levels; normal1–4, PC1–4, B2B continuity/break,
combo and level crossing; full/mini zero/single through real rotations and
hard/timed locks, four facings, fourth/fifth kicks, full double, spin-B2B,
failed-action/no-rotation/two-corner controls; manual-soft and travelling
hard-drop history; compaction; blocked spawn/terminal freeze; hidden/partial
lock; actual resets/bags. Both served Chromium engine contexts exactly match
Node. HD-SPIN-1 travel scores28; zero-travel full400 works, mini400 fails.
Controller checks additionally cover the lower-row budget, soft entry,
public-action hidden lock-out (T spawn, stack(0,0),(8,0),(0,1),(2,2),(7,2),
Left twice/CW four times to T0(0,−2), next I independently open), unchanged
60/144Hz frames, real aliases and natural game-over/R.

Installed host Chromium **152.0.7977.169 / Electron44.10.1**, no downloads.
Four shared screenshots were visually inspected: baseline and held-O/
active-T/ghost at both sizes. Baseline diagnostics show no application error.
An auditor-added `.mjs` probe initially hit the server's unspecified-MIME
fallback; renaming only the probe `.js` fixed it. This is an audit setup
correction, not an application defect. The first local bind was sandbox-
denied; the authorized localhost run succeeded after escalation. Free port
**43865** was used; the owned tab, server process group, logs, emitted output
and all random copies were closed/deleted, with source preservation asserted.

This is focused conformance coverage, not exhaustive state-space or a long
playtest. Standalone Playwright, physical touch, high-DPI hardware, native
OS repeat cadence and other browsers were not executed/certified. No
unconfirmed suspicion became a finding. Final render/verify and ranking-link
checks are recorded in the evidence after report regeneration.
