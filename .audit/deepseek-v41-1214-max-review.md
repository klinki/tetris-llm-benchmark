# DeepSeek V4.1 Flash 1214 max independent audit

**2026-12-15, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `deepseek-v4.1.1214-flash-max`. Actual reviewer identity read from my
own native Codex **`turn_context`: model=gpt-6.1-sol, effort=xhigh**;
native session **01a279d4-2c64-7e02-8c99-7b0d59987c29**, turn
`01a279d4-2eec-75c1-916a-77f08df4bf9e`. Exact rollout path is recorded in
[evidence](deepseek-v41-1214-max-evidence.json). My own
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A039d7cfb-8d8c-485d-bdc2-09971017e420%3Adelegate-task%3A816cc20b-c8dc-4544-b15c-e4f441e4564c)
metadata independently confirms Codex / gpt-6.1-sol and a subagent
relationship. I performed this audit myself, without delegation. No
tested-model transcript, other run's transcript/native session or `~/.t3`
file was read. Time, tokens, cost, generation effort and quota do not affect
quality scores. Parent confirmation, reviewer quota recording and isolated
project archival remain with the orchestrator; none is claimed here.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a279d4-2c64-7e02-8c99-7b0d59987c29`). Codex quota used by this review (prolite plan): Weekly 10→11% (1 points).

## Model revision

Revision **1214** is identified from the December 15 T3 model catalog label
**“DeepSeek V4.1 Flash 1214”** supplied in the review brief, as in the paired
[low/high audit](deepseek-v41-1214-low-high-review.md). The provider/model ID
is still **`opencode-go/deepseek-v4.1-flash`**, the same ID as the October
1017 runs. This audit did not independently query or change the generation
catalog, and does not infer a revision from implementation quality.

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 7.5 | 8.0 | 9.0 | 9.0 | 8.5 | **8.15** | 1 major, 2 minor |

Half-point categories and existing 40/20/20/10/10 weights apply.
Correctness `10−1.5−2×.5=7.5`; weighted
`3.00+1.60+1.80+.90+.85=8.15`. Fresh locked build and all **26/26 unchanged
own tests** pass. Both Chromium sizes start and play. The replay pins
known defects as well as conforming behavior; a successful replay is not
a claim that every rule conforms.

## Findings

Coordinates are visible x0..9/y0..19 and native SRS matrix origins. O uses
a cropped 2×2 origin, so its left occupied column is x, unlike the usual
3×3 reference representation. Fixtures set legal board/pose/initial clocks;
all successful rotation, eligibility, locking and scoring use delivered
methods. Spin flags and successful rotations are never injected.

1. **Major, grouped scoring — Zero-distance hard drop loses spins; chained perfect clears are overpaid.**
   [engine.ts](../deepseek-v4.1.1214-flash-max/src/game/engine.ts),
   lines211–223; [scoring.ts](../deepseek-v4.1.1214-flash-max/src/game/scoring.ts),
   lines51–58.

   Set T r3 at **(3,17)**, blockers **(5,17),(3,19),(5,19)**. Real CW reaches
   grounded T r0 at **(3,17)**; independent ghost distance is zero. Space
   awards **0**, expected mini **100** under HD-SPIN-1. Replace blocker
   (5,19) with **(3,17)** for a full spin: actual **0**, expected **400**.
   Fill row18 outside x3..5: mini/full singles award **100/100**, expected
   **200/800**. The identical placements locked by 500ms instead correctly
   award **100/400/200/800**. Both real-key browser views reproduce the
   zero-line loss. `hardDrop()` unconditionally clears rotation credit,
   including when its distance is zero. Failed-action credit is likewise
   lost by the subsequent Space, rather than by the failed actions.

   Real rotated full double and fifth-kick triple Space locks award
   **300/500**, expected **1200/1600**. Following a non-PC Tetris, the
   zero-distance mini/full single gives **150/150** and breaks B2B,
   expected **350/1250** and continued B2B. Timed controls distinguish
   these symptoms from classifier/table failures. Positive fourteen-row
   hard travel correctly gives **28** (or **128** for the single), and
   manual soft travel cancels eligibility correctly. All manifestations
   of zero-distance spin loss belong to this scoring group.

   Separately, retain score/chain state across a non-PC Tetris, a no-clear
   O lock, then a zero-travel Tetris-PC. For each Tetris fixture, I r1 at
   **(3,16)** fills column5; fill rows16..19 except column5. First fixture
   includes marker(0,4), preventing PC; final fixture has no marker. The
   no-clear O at(3,0) contributes36 drop points and resets combo. Excluding
   those drop points, actual chain total is **10000**, expected **5200**.
   Final award is **9200=1200+8000**, expected **4400=1200+3200**. The
   helper's B2B PC table incorrectly uses8000 for four rows. Ordinary
   PC1–4 correctly awards **900/1500/2300/2800**, and ordinary Tetris B2B,
   combo, pre-clear levels and chain breaks pass. Spin-history loss and
   this narrow PC variant form **one major**, matching the grouped scoring
   calibration; no extra deduction is taken for each affected spin tier.

2. **Minor — Leaving support erases exhausted lock time; lifted descent renews the allowance too early.**
   [engine.ts](../deepseek-v4.1.1214-flash-max/src/game/engine.ts),
   lines201–206,270–289,356–365.

   Place O r0 at **(0,12)**, supports **(0,14),(1,14)**. Make15 successful
   alternating Right/Left moves, starting Right and ending atx1. Wait400ms,
   Right to x2 off support, wait50ms airborne, Left back to x1 without
   descent. Actual clock is **0**, resets15; it locks **500ms after return**,
   expected retained400ms and **100ms remaining**. Both actual-key browser
   views still show only the two supports after100ms. Airborne time should
   pause the retained clock; action16 cannot erase it after the reset cap.

   Independently, L r1 at **(2,15)** with blockers **(5,16),(6,17),(4,18)**:
   update1ms,15 alternating Right/Left moves, wait490ms. Real CCW uses the
   fourth SRS test **(0,−2)** and reaches airborne L r0 at **(3,13)**.
   It immediately discards the490ms clock, retaining resets15. After1000ms
   it descends to **(3,14)**, above its prior lowest origin15, and changes
   resets to0. Actual remaining lock delay is **500ms**, expected **10ms**
   with the spent allowance retained until a genuinely lower position.
   Both real-key/RAF browser views reproduce this. Soft/manual descent
   and automatic descent share unconditional renewal; `onPieceShifted`
   also clears the clock whenever airborne. These are one retained-clock/
   budget finding, equivalent to low/high's lifted-descent minor.

   Stationary499/500ms, grounded full reset15, refusal at16, failed-wall
   clock preservation, natural contact and ordinary/exhausted genuine
   lower-floor renewal pass. The finding is not failure of all lock delay.

3. **Minor — Above-top lock cells disappear and wholly hidden lock-out is absent.**
   [engine.ts](../deepseek-v4.1.1214-flash-max/src/game/engine.ts),
   lines162–170,435–464.

   T r0 at **(3,0)**, blockers **(7,2),(8,2)**: Right four times, then real
   CW uses the third kick to grounded **T r1(6,−1)**. Queue an I whose
   incoming spawn is independently open. Zero-travel Space continues with
   **five stored cells**, expected **six**: the T mino at(7,−1) disappears.
   Negative rows are legal for collision but have no storage; lock writes
   only nonnegative cells.

   Legal wholly hidden **O r0(7,−2)**, support **(7,0)**, next I with open
   spawn: Space leaves just the support and **gameOver=false**, expected
   whole-hidden lock-out. Both real-key browser sizes agree. Hidden storage
   loss and missing lock-out are one related minor, exactly as with1214 low.
   Ordinary blocked normal/held spawn, inert terminal actions and R restart
   pass. Unlike1017 max, this engine accepts legal ceiling kicks, so its
   distinct observable failure is storage/lock-out rather than rejection.

## Calibration and category rationale

The paired1214 low8.25 has four minors and high7.65 has one grouped scoring
major plus three minors. Max has one grouped scoring major and two minors:
zero-distance spin loss and overpaid B2B-PC replace high's missing zero-line/
stale travelled-spin/underpaid B2B-PC manifestations. Max has no high-style
restart-overlay failure, airborne-contact overcount or soft-entry jump.
The retained-clock and hidden-cell groups use the same minor severity as
the paired review. October1017 low also groups hard-drop spin loss with
other scoring gaps;1017 max's lone B2B-PC defect was one minor. This run's
additional broad Space-spin loss justifies the grouped major. Findings
are deducted once in correctness; rule failures do not receive another
penalty in code, simplicity or UX. Automatic-gravity spin history remains
unresolved and unscored; no deduction follows from that policy.

**Own tests8.0:**26 deterministic cases /421 lines cover10 seeded helper
bags and five live engine bags; four-cell/four-state cardinalities and
unique colors; visible/centered spawns and invariant O; real I/T wall kicks
and T floor kick; failed rotation; floor ghost, exact hard points and weld;
499/500ms and a grounded reset, full15-reset allowance/refusal; exact1000ms
gravity and level2/10 helper values; immediate Down plus20× repeat/points;
non-PC single row shifting and Tetris; ordinary four-line PC integration
and PC helper tiers; ten actual singles with combo and level crossing;
actual Tetris B2B/combo; a real rotated full single via timed lock plus
full/mini helpers; hold restriction and post-lock retrieval; blocked spawn,
terminal action guards, engine restart and restart-only-after-loss guard;
action dispatch. The fully surrounded failed-rotation test starts with
overlapping active cells, so it is weaker than a legal trapped-piece test.

The PC helper test asserts the incorrect8000 B2B bonus, which is not an
authoritative conformance check. No own integrated mini/zero-line/fifth-kick/
Space-spin history, all-state/ordered-kick oracle, obstructed ghost,
normal2/3/PC1–3 integration, B2B no-clear continuity/break or PC3200,
higher-level combo/fast contact, lifted/same-height clocks, hidden locks,
blocked held spawn, soft-entry transition or actual browser input exists.
Action dispatch tests do not test keyboard listeners. Coverage matches the
1017 max/high8.0 tier and exceeds1214 low7.5's narrower drop/PC coverage,
below the calibrated8.5 suites with broader integrated edge cases. Probe
coverage and the raw case count add no own-test credit.

**Code9.0 / simplicity9.0:**1222 readable strict TypeScript lines across
geometry, bag, scoring, DOM-free engine, barrel and browser entry. Injected
RNG, typed state/actions, short direct helpers, matrix-generated rotations,
chronological gravity/contact loop, small asset-copy script and native
server are proportionate. TypeScript is the only development dependency;
there is no runtime dependency or external font/asset. Public mutable
state requires caller discipline; the438-line entry owns drawing/input and
the separate typed action dispatcher is not used by that controller.
Tile caching adds modest drawing machinery. Most of the2199 total source/
tests/HTML/CSS/scripts lines is explicit readable presentation and tests,
not an opaque framework or redundant state layer. This matches the paired
review's9/9 calibration. Brevity alone is not the reason for simplicity.

**Browser UX8.5:**distinct colors, crisp grid and outline ghost, five complete
square next previews, correctly centered hold, DOM score/level/line counters,
complete visible key legend, accessible canvas labels and clear game-over/
restart instructions. High-DPI backing and tile caching are present. All
specified keys work, including left Ctrl; held Down releases on blur. Host
key repeat controls lateral movement; there is no own DAS/ARR, pause, touch
controller or used-hold dimming. Desktop cabinet fits1280×800. At390×844,
the250×500 board remains visible, with hold/stats/legend and a small but
recognizable five-piece queue below in a1041px scrollable page. Width stays
390; no clipping or aspect distortion is observed. Phone certification is
layout/physical-key operation, not standalone touch play. The8.5 keyboard
game tier matches1214 low/high; optional visual polish earns no extra points.
No application error or required asset failure occurred.

## Coverage, preservation and reproduction

Read AGENTS.md, TETRIS.md, RANKING methodology/conformance, SPEC/HD-SPIN-1,
REVIEW_BRIEF and the supplied1214/1017/Astra calibrations. Inspected every
delivered source/test/server/build script/HTML/CSS/README/config/lockfile.
Evidence pins **15 delivered file hashes**, excluding STATISTICS.md and
generated/dependency folders. The implementation was never installed,
built, served or edited in place. Registry, pricing and every STATISTICS.md
are unchanged. Existing ranking entries retain identical data.

```sh
python3 .audit/run-deepseek-v41-1214-max-audit.py --offline
python3 .audit/run-deepseek-v41-1214-max-audit.py --offline --review
python3 .audit/run-deepseek-v41-1214-max-audit.py --offline --engine-only
```

[Runner](run-deepseek-v41-1214-max-audit.py),
[engine probes](deepseek-v41-1214-max-audit.mjs),
[browser probes](deepseek-v41-1214-max-browser.cjs),
[evidence](deepseek-v41-1214-max-evidence.json). `--record` refreshes recorded
observations; normal replay compares deterministic outcomes to pinned ones.
`--review` pauses in an interactive terminal for PNG inspection before cleanup.

Each workflow uses a fresh random temporary copy, locked offline
`npm ci --ignore-scripts`, explicit build and unchanged `npm test`.
`npm start` serves delivered dist routing on a free41000–49999 PORT;
neither server nor copied implementation is edited. Installed Chromium/
Playwright only, no browser download. The sandbox initially denied local
port binding; the authorized runner then used the execution escalation.
An added blocked-Down control initially used the reference O origin, placing
the cropped O on support too early. Its probe origin was corrected fromx1
to x2; no delivered file was changed. All failed-attempt copies and every
owned server/browser/log/PNG are removed. Eight final screenshots were
visually inspected before cleanup.

Node and served engines at both sizes produce identical full evidence:
28 canonical states,48 ordered non-O kick lists,672 actual rotations selecting
every kick index0–4;100 live bags across10 seeds; hold/retrieval/orientation/
queue, seven obstructed ghosts and exact soft/hard points; stationary/reset/
failed-action/cap/contact/ledge/lift/retained clocks; normal and PC1–4,
real mini/full zero/single hard/timed locks, four facing controls, fourth/
fifth kicks, full double/triple and their timed controls, HD-SPIN-1 travel,
failed-action/no-rotation controls, B2B/combo/break/no-clear continuity,
PC5200, level-two combo and zero-spin combo reset;20 gravity levels and
ten-line crossings; nonadjacent compaction; blocked normal/held spawn and
terminal guards; legal partial/wholly hidden locks; cleared restart state
and a fresh seven-piece restart bag. Blocked/unblocked Down entry passes.

Browser checks add untouched-entry/natural-RAF smoke play, every specified
key alias, Down/Space/C/R, hold restriction, host-repeat observation, real
lift/same-height-clock and hidden-lock actions, layout and visible restart.
The served entry gains observation/reset/draw handles only; clocks/RNG and
legal fixture state are controlled without replacing gameplay methods.
No production rotation, collision, detector or scorer is replaced.

Focused deterministic audit, not a long-play/state-space proof. Chromium
only; no physical touch/HiDPI hardware, other engine, exhaustive focus/
multi-key combinations, integrated mini-double, hidden-row compaction stress
or real-time soak. Floating60Hz contact sampling may lock one frame after
1500ms from sub-picosecond accumulation; integer/144Hz controls behave
chronologically, with no separate floating-boundary deduction. Gravity
extrapolation beyond level15 and automatic-gravity spin policy are unscored.

## Validation

- Fresh locked install/build, unchanged26/26 own tests, independent Node/
  served engines and desktop/phone Chromium checks: **passed**.
- `python3 scripts/benchmark.py render`: **passed**.
- `python3 scripts/benchmark.py verify`: **passed**.
- Score/deduction arithmetic, prior ranking-entry preservation, delivered/
  protected hashes, audit syntax and `git diff --check`: **passed**.

The independent quality audit is finished. Parent read-back, reviewer quota
recording and run-project archival remain with the orchestrator.
