# Muse Ember 1.1 max independent quality audit

**2026-12-26, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Actual identity read from my own native Codex `turn_context`:
**model=gpt-6.1-sol, effort=xhigh**, native session
**01a2b32a-aa45-7f40-9302-24157ef01ee8**, turn
`01a2b32a-adf5-7ff1-9bbf-59f2a4d4298b`. Exact rollout path is recorded in
[evidence](muse-ember-11-max-evidence.json).
[Audit Muse Ember 1.1 max](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A80cebd21-9587-415a-99e5-4d3f2fcff148%3Adelegate-task%3Aa3892cab-f273-4093-8ec7-2a5d1b6ac49d)
metadata confirms Codex, model and independent subagent relationship. I did
the audit myself without delegation. Only one character of my own commentary
was returned by that metadata request. No tested-model transcript, other native
session or `~/.t3` file was read. Generation effort, time, cost, tokens and quota
have no quality-score effect. **GLM-5.4 high remains unscored and outside scope.**
Quota recording and isolated run-project archival remain the orchestrator's work.
No delivered implementation was edited, and no model was generated or rerun.

**Gravity re-check, 2026-12-26:** independent GPT-6.1 Sol xhigh reviewer,
native session **01a2b334-e4cf-7af0-98bf-3474216d68cd** (verified from its own
Codex `turn_context`). The original reviewer identity and session above are
retained; the re-check adds one major gravity finding. Details and verified
identity are in [Gravity re-check](#gravity-re-check).

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a2b32a-aa45-7f40-9302-24157ef01ee8`). Codex quota used by this review (prolite plan): Weekly 44→45% (1 points).

## Scores

| Run | Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---|---:|---:|---:|---:|---:|---:|---|
| Muse Ember 1.1 max | 6.0 | 6.5 | 9.0 | 8.5 | 8.5 | **7.20** | 1 major, 5 minor |

Correctness `10−1×1.5−5×0.5=6.0`; weighted
`2.40+1.30+1.80+0.85+0.85=7.20`.
Fresh offline locked install, explicit build and unchanged own suite pass
(**all 16 smoke tests**). Startup and keyboard play work. Successful replay
means recorded outcomes, including known defects, match; it is not a blanket
conformance pass.

## Reproduction and conventions

```sh
python3 .audit/run-muse-ember-11-max-audit.py --offline
```

The [runner](run-muse-ember-11-max-audit.py),
[engine probes](muse-ember-11-max-audit.mjs) and
[browser probes](muse-ember-11-max-browser.cjs) adapt the preceding Ember
high/xhigh corpus and its independent DeepSeek SRS oracle. The runner creates
a fresh random copy, installs/builds there, runs the unchanged own suite and
Node engine probes concurrently after the explicit build, then runs browser
and timing checks serially. Only installed npm cache, Playwright and Chromium
are used; nothing new is downloaded. The unchanged native server honors `PORT`
in **41000–49999**. No source body or copied server configuration is edited.
`--engine-only` explicitly omits browser coverage; `--record` updates evidence;
interactive `--review` retains temporary screenshots until inspection is done.

Coordinates are native stored downward-positive x=0..9, **40 rows with visible
y=20..39**. O has an empty matrix row before its occupied cells: normalized O
origins below add one to native y and subtract one from local y, preserving
physical cells. Other shapes use native canonical SRS coordinates. O's rotation
index may advance while its cells stay invariant; this metadata choice is not
an SRS defect. Legal stack, pose and clock fixtures prepare observations;
real delivered rotations establish every audited spin's eligibility. Browser
routing only appends handles for the unchanged renderer and game; the game
already exposes debug handles. Controlled performance/RAF/interval APIs drive
the unchanged input, simulation, fallback and render bodies.

## Findings

1. **Minor — Travelling hard drops retain stale T-spin credit.**

   [engine.ts](../muse-ember-1.1-max/src/engine.ts), `hardDrop`.
   Set blockers **(0,37),(0,39),(2,39)** and T r0 **(0,23)**. Real CW reaches
   r1; independently verify its ghost at **(0,37)**, then hard-drop fourteen
   rows. Actual **128**, expected **28**, solely drop points under
   [HD-SPIN-1](SPEC.md). `hardDrop` moves the piece without clearing
   `lastMoveWasRotate`. Fourteen manual soft rows correctly score **14**.
   Zero-distance mini/full controls score **100/400**, and their singles
   **200/800**, through hard drop and timed lock. Actual browser Up then Space
   reproduces the stale mini bonus in all three contexts. This is a narrow
   history minor, not a missing-spin or broad advanced-scoring deduction.

2. **Minor — Starting soft drop spends old gravity time.**

   Same file, `update`, and [main.ts](../muse-ember-1.1-max/src/main.ts), Down
   handler. Empty board, normalized O **(3,20)**, level 1, fifty normal
   **16 ms** updates. Enable soft drop and update **1 ms**: actual **16 rows
   and 16 points**, expected no accelerated row before a fresh **50 ms**
   interval. With zero prior waiting, entry is clean. Actual browser Down
   after **800 ms** produces **17 rows/points**, expected only its intentional
   immediate **one scored tap row**. A fresh Down produces exactly that one
   row/point; holding for **151 ms** totals **four**. The tap is valid and
   receives no separate deduction. The shared accumulator reinterprets old
   normal time at the faster interval.

3. **Minor — Landing frames count airborne time toward lock delay.**

   `update`. Empty board, normalized O **(3,37)**, zero clocks, level 1.
   Ten **100 ms** updates make contact at **1000 ms**; it locks at **1400 ms**,
   expected no earlier than **1500 ms**. The whole update duration is added
   to `lockTimerMs` after falling. At **1 ms** granularity it locks at
   **1499 ms**; at **144 Hz**, contact is at **1000 ms** and lock at
   **1493.055556 ms**. The actual browser's clamped **100 ms** callback path
   contacts at **1100 ms** and locks at **1500 ms**, only **400 ms** later.
   Already-grounded **499/500 ms** boundaries pass. Floating-point frame
   rounding can mask the error at **60 Hz**, so that cadence alone is not
   treated as certification.

4. **Minor — A downward kick does not renew the reset allowance.**

   `rotate` / `applyMoveReset`. T r0 **(4,33)**; fill rows **35..37** except
   **(4,35),(4,36),(5,36),(4,37)**, add **(4,33),(4,38)**. Twelve successful
   alternating Right/Left moves starting Right use twelve resets. Real CW
   uses kick five to new-lowest r1 **(3,35)**: actual reset count **13**,
   expected **0**. The browser's actual ArrowUp agrees. Ordinary genuinely
   lower gravity descent correctly renews the allowance; the missing rotation
   renewal is distinct from the retained-state failure below.

5. **Minor — Leaving support and above-low falls erase retained lock state.**

   `move`, `rotate`, `update` / `softDropStep`. Normalized O **(−1,32)**,
   supports **(0,34),(1,34)**. Fifteen alternating Right/Left moves starting
   Right exhaust resets; wait **400 ms**, move Right off support, wait
   **50 ms**, move Left back without descent. Actual remaining delay **500 ms**,
   expected **100 ms**. `move` immediately clears the timer when airborne.
   Browser key and callback controls agree.

   Independently put L r1 **(2,33)** with blockers **(5,34),(6,35),(4,36)**;
   update **1 ms**, make fifteen alternating Right/Left moves, wait **490 ms**.
   Real CCW fourth kick reaches airborne r0 **(3,31)**; actual timer becomes
   **0** rather than retaining **490 ms**, with resets still **15**. Falling
   to **(3,32)**, still above its previous occupied low, also renews the cap
   to **0**. At contact the recorded timer is **1 ms**, leaving **499 ms**
   instead of **10 ms**. Grounded reset 15 grants its full **500 ms**, reset
   16 is refused, failed wall movement preserves the remaining **10 ms**,
   and a genuinely new low correctly renews state. These related airborne/
   above-low timer and cap manifestations are grouped once.

6. **Major — The gravity table accelerates too quickly at later levels.**

   `GRAVITY_MS_TABLE` / `update`. Empty board, normalized O **(3,20)**,
   fresh clocks, set level and lines consistently, then advance ordinary
   gravity. Measured periods at levels **11/12/13/14/15** are
   **37/22/12/6/3 ms**, expected **42.976/28.218/18.153/11.439/7.059 ms**
   from the independent Guideline formula. At **60 Hz**, level 13 already
   moves one row on frame one instead of zero; level 15 moves **five**
   instead of **two**. Level 14 falls **sixteen** rows in **100 ms** rather
   than **eight**. Served desktop, phone and DPR 2 Chromium agree. This is
   one progression major, calibrated to Luna max, with no separate terminal
   floor deduction. See the complete [Gravity re-check](#gravity-re-check).

## Calibration and category rationale

The same-model [minimal/medium](muse-ember-11-minimal-medium-review.md),
[low](mimo-v26-pro-muse-ember-low-review.md),
[high/xhigh](muse-ember-11-high-xhigh-review.md) and
[Muse Spark 1.3 cohort](muse-review.md) were read for calibration, alongside
their probes and the current ranking rubric. This max run's SRS states and
kick lists all pass; neither Ember high's swapped-I-list major nor low's SRS
major applies. Full/mini classification, all four facings, fifth-kick promotion,
full doubles/triples, mini B2B, normal scoring, fresh PC tiers and the special
chained Tetris PC all work. Its single stale-history error follows HD-SPIN-1's
minor and Ember medium/xhigh, not the broad missing spin/mini/PC integration
major of Ember low or Muse Spark xhigh.

Soft entry, contact timing, genuinely lower-kick renewal and retained-state
loss follow the separate findings in Ember high/xhigh and recent GLM/MiMo/Kimi
audits. Retention manifestations share one deduction. No deduction is made for
lack of optional pause. The hidden overlay, window-blur input cleanup and
horizontal phone layout all work; faults in other efforts are not inherited.
Confirmed functional defects are deducted once in correctness, without another
code or UX penalty.

**Own tests 6.5:** 16 cases / 295 lines. All 28 states have four cells, O is
invariant and T spawn cells are exact; seven colors, 25 helper bags, seeded
two-bag queues, wall bounds, actual CW/CCW cycles, a real T floor kick and I
wall kick, exact empty-floor ghost/hard-drop points/weld/spawn, exact gravity
**999/1000 ms** and soft **50 ms** / point, exact Tetris PC and subsequent
ordinary single/combo/B2B break, restricted/retrieved hold, exact grounded
lock delay and exhausted reset cap, blocked spawn, whole-hidden lock-out and
restart provide meaningful coverage. The T-spin case **injects rotation/kick
flags** rather than performing a rotation. Despite its title, the scoring case
does not execute two consecutive Tetrises; it cannot establish B2B continuation.
No full SRS oracle, obstructed ghost, mini/live-spin-history/other PC tiers/
chained PC, live level crossing, contact/ledge/retention/lower-kick, soft-entry,
input or browser tests exist. The gravity-helper case checks only exact
level 1 and monotonicity through level 15; it has no independent later-level
formula oracle. Helper line thresholds do not test live progression. This is
stronger than Ember high's 6.0 and in the same 6.5 tier as xhigh / MiMo / Muse Spark high, below medium's 7.0 suite.
Independent audit probes earn no own-test credit.

**Code 9.0 / simplicity 8.5:** 1076 readable TS lines across focused geometry,
DOM-free engine and direct browser/render modules. Strict types, explicit
milliseconds, injectable deterministic RNG, named scoring constants, small
helpers and a standard tsc/native Node workflow are easy to inspect. There are
no runtime dependencies or broad casts in the engine, code golf, unnecessary
frameworks or build machinery. Public mutable fixture/debug state, some repeated
spawn/reset fields, geometry aliases and a second scheduling path add modest
surface. This remains comparable to Ember medium/xhigh's module/simplicity tier.
The table comment claims the Tetris Worlds curve, but its later values do
not implement that curve. This factual mismatch belongs to finding 6;
readability and structure still support these scores. Behavioral defects
are not charged again in code quality.

**Browser UX 8.5:** clear seven colors, shaded blocks, checkerboard field,
colored outlined ghost, dimmed used hold, centered five previews, DOM
score/lines/level, B2B and clear labels, canvas/section labels, full keyboard
legend, DAS/ARR, correctly hidden game-over overlay, restart button and R.
Required keys work, including both rotation aliases. Desktop board content is
**283.625×624 at (498.1875,87)** and fits the initial viewport, though the
keyboard legend extends below it. Phone document width is **390 px**, board
**237.84375×523.265625 at (76.078125,449.953125)**, next starts at
**y=1023.21875**, and full document height is **1656 px**. Everything can be
reached by vertical scrolling; this is not horizontal clipping, but play and
supporting state cannot be viewed together. Phone hold/next canvases are scaled
nonuniformly by max-width while retaining their fixed CSS heights; five-digit
scores extend slightly beyond the narrow panel but remain legible. No touch
movement/drop or pause exists, and fixed canvas backing softens at DPR 2.
These usability limits retain the familiar 8.5 tier rather than earning a
second correctness deduction for an otherwise accessible layout.

## Gravity re-check

**2026-12-26; independent re-checker GPT-6.1 Sol, xhigh, Codex.**
Actual model **`gpt-6.1-sol`**, effort **`xhigh`**, native session
**`01a2b334-e4cf-7af0-98bf-3474216d68cd`**, turn
`01a2b334-e79c-7972-8f29-dd8f1f605b22`, read only from my own Codex `turn_context` in
`/Users/david/.codex/sessions/2026/12/26/rollout-2026-12-26T17-35-18-01a2b334-e4cf-7af0-98bf-3474216d68cd.jsonl`.
[Re-check thread](https://app.t3.codes/threads/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread%3Adelegated-task%3Acommand%253Amcp%253A30c48d5b-7063-46d5-863a-05f1da1a4b56%253Adelegate-task%253A738508cd-1d2f-4091-8b1b-5d7f1ea0dc6e) metadata confirms provider `codex` and an
independent subagent relationship. Only one character of my own commentary
was returned; no implementation transcript or another native session was read.
The original review by session `01a2b32a-aa45-7f40-9302-24157ef01ee8` remains
attributed to that reviewer. This is a narrow re-check of normal gravity;
the accepted five minors are retained without a second full scoring audit.

### Independent reproduction

The fresh-copy runner performed an offline locked install, explicit build,
unchanged **16-case** own suite and Node probes, then serial Chromium checks.
Only stack, active pose, level/lines and clocks are fixtures. No delivered rule
or callback body is changed. The new probe measures first motion in **1 ms**
steps, then binary-searches the fractional boundary below that measured
integer threshold. Expected periods come only from
`1000 × (0.8 − (L − 1) × 0.007) ** (L − 1)`.
The implementation helper is recorded for diagnosis, never used as the oracle.
An explicit **1 ms** tolerance distinguishes ordinary whole-ms table rounding;
all raw expected and measured values remain in evidence. This is a probe
rounding allowance, not a new benchmark gravity-floor rule.

| Level | Measured ms/row | Formula ms/row | First 60 Hz frame (Chromium) | Rows on that frame, actual / formula |
|---|---:|---:|---:|---:|
| 1 | 1000 | 1000.000000 | 60 | 1 / 1 |
| 2 | 793 | 793.000000 | 48 | 1 / 1 |
| 3 | 618 | 617.796000 | 38 | 1 / 1 |
| 4 | 473 | 472.729139 | 29 | 1 / 1 |
| 5 | 355 | 355.196928 | 22 | 1 / 1 |
| 6 | 263 | 262.003550 | 16 | 1 / 1 |
| 7 | 190 | 189.677245 | 12 | 1 / 1 |
| 8 | 135 | 134.734731 | 9 | 1 / 1 |
| 9 | 92 | 93.882249 | 6 | 1 / 1 |
| 10 | 60 | 64.151585 | 4 | 1 / 1 |
| 11 | 37 | 42.976258 | 3 | 1 / 1 |
| 12 | 22 | 28.217678 | 2 | 1 / 1 |
| 13 | 12 | 18.153329 | 1 | 1 / 0 |
| 14 | 6 | 11.439342 | 1 | 2 / 1 |
| 15 | 3 | 7.058616 | 1 | 5 / 2 |
| 16 | 2 | 4.263557 | 1 | 8 / 3 |
| 17 | 1 | 2.520084 | 1 | 16 / 6 |
| 18 | 1 | 1.457139 | 1 | 16 / 11 |
| 19 | 1 | 0.823907 | 1 | 16 / 18 |
| 20 | 1 | 0.455398 | 1 | 16 / 18 |

The unchanged foreground callback is replayed with **1000/60 ms** frames at
all twenty levels in desktop, phone and DPR 2 Chromium. It renders after each
update, so sub-frame multi-row descent is visible: level 13's first frame
shows **1 / 0** rows; level 14 shows **2 / 1**; level 15 shows **5 / 2**.
By **100 ms**, levels 12/13/14/15 show **4/8/16/18** rows versus
**3/5/8/14** from the formula, limited to the fixture's eighteen-row travel.
At level 15 the game reaches the floor by frame **4 (66.667 ms)**, while the
formula reaches it on frame **8 (133.333 ms)**. The formula floor time here is
an analytical comparison, not a patched browser implementation. Engine-only
**60/144 Hz** traces also retain each of the first six frame observations.
Ordinary floating-point accumulation can place level 1's first row on frame
60 or 61; that single-boundary rounding is not a finding.

### Decision and calibration

**Add one major (−1.5 correctness, −0.60 weighted).** Levels 1–8 are within
1 ms rounding, but periods at levels 9/10 are about **2.0% / 6.5% shorter**,
and levels 11/12/13/14/15 are **13.9% / 22.0% / 33.9% / 47.5% / 57.5%
shorter**. This changes sustained ordinary-gravity progression across several
levels, including before any accepted fast-floor threshold. It is not just
an inaccurate comment, a one-ms rounding difference or a one-frame display
quantization. Ten-line level advancement and free multi-row stepping still
work; there is no extra level/refresh-rate finding.

- **[GPT-5.6 Luna max](gpt56-luna-review.md#max--665):** its later table
  diverged after matching early levels, with **99/72/21 ms** at levels
  9/10/14 versus **93.882/64.152/11.439 ms**, and received a **major**.
  This is the closest equivalent: a growing error in ordinary fall periods.
  Ember's direction is faster rather than slower, but the same mechanic and
  materially different progression warrant the same severity.
- **[GLM-5.3 low](glm53-review.md#limits-and-cleanup):** accepted small
  lower-level fractions and **1–3 ms** terminal differences under the open
  rounding/floor interpretation. Ember's **5.976/6.218/6.153 ms** errors at
  levels 11/12/13 and the doubled visible level-14 descent are substantially
  larger before terminal extrapolation. Levels 1–8 retain that tolerance;
  GLM's no-deduction outcome is not equivalent to this widening progression.
- **`qwen4-max-low` and `hy4-flash-free-none` in
  [ranking.json](../ranking.json):** their one-row-per-frame caps received
  **minor** findings (six rather than fourteen rows in 100 ms at level 15).
  These are terminal/frame caps, not altered intermediate curve values.
  Their historical minor classification is not used to create a universal
  gravity-floor policy or to downgrade a Luna-equivalent curve error.
- **[GPT-5.6 Terra high/xhigh](gpt56-terra-review.md):** **50 ms** floors
  received **major** findings because they produced substantially different
  high-level progression even against accepted **16 ms** floors. Ember has
  no 50 ms cap, but that precedent confirms that matching early levels does
  not exempt a materially wrong later progression.
- **[Auditor agreement](auditor-agreement.md#limits) and
  [SPEC](SPEC.md):** **10–16.67 ms** fast floors remain an unresolved
  interpretation, with no new deduction here. Ember already differs at
  levels 11/12 (**37/22** versus **42.976/28.218 ms**), where those floors
  do not apply. Its **1 ms** level-17-and-up cap is recorded without an
  additional finding. No ruling about automatic-gravity spin history is made.

**Other categories remain 6.5 / 9.0 / 8.5 / 8.5.** The own suite's curve case
asserts level 1 and monotonicity only; the engine timing test covers normal
level 1 and soft drop. These are meaningful tests, but cannot detect this
later curve error. The rationale above now states that limitation explicitly.
The table's inaccurate Tetris Worlds comment is also acknowledged without
double-charging the correctness defect in code quality, simplicity or UX.

### Evidence and verification

The [evidence](muse-ember-11-max-evidence.json) retains the original reviewer
and adds this re-checker's verified identity, fractional periods, independent
formula comparisons, frame traces and refreshed artifact hashes. The
**457** outcome records repeat in all three Chromium contexts; **nine**
additional failed formula checks (levels 9–17) represent this **one** grouped
finding. Every accepted original defect remains recorded. The runner's replay
must reproduce known failures; a passing runner is not a conformance claim.
All nine refreshed screenshots were inspected before deletion. All eleven
original/copied delivery hashes remain identical, excluding STATISTICS.md.
A first fractional probe was bounded incorrectly beyond contact/lock, and a
browser fixture inherited time from the throttled-fallback check; both audit
fixtures were corrected before recording the final evidence. A sandbox bind
denial was resolved through the authorized outside-sandbox audit. These are
probe setup limitations, not game findings. Owned processes/copies are cleaned;
ports 8000, 5173 and 4173 are untouched.

Final replay, `python3 scripts/benchmark.py render` and
`python3 scripts/benchmark.py verify` pass. **GLM-5.4 high stays unscored.**
No implementation, registry, pricing or STATISTICS.md was edited; no model
was run and no commit, push or archival was performed.

## Coverage, evidence and limits

- **457 Node outcome records:** 28 normalized SRS states, 48 ordered kick
  lists, **672** sampled real rotations, **236** additional forced candidates,
  no divergences or illegal-fixture errors. Four static-stack T kick
  candidates cannot be independently isolated; their tables are checked,
  but they are not claimed as actual forced rotations.
- 100 live bags, centered spawn/queue/hold/retrieval clocks and blocked held
  spawns, obstructed ghosts and exact hard/soft points/welds, blocked soft
  drop, normal/nonadjacent compaction, mini/full hard/timed/facing controls,
  promotion/triple/history, all PC tiers/chains, mini/Tetris B2B/combo/break/
  no-clear continuity, pre-clear levels and real gravity at levels **1..20**.
  Gravity is measured against the independent formula, including recorded mismatches, rather
  than certified against the implementation's own table.
- Grounded delay/reset/cap/failed-action/contact/ledge/above-low/new-low/kick
  renewal, partial/whole-hidden locks, blocked normal/retrieved spawns,
  terminal guards, restart and fresh restart opening bags. The large buffer
  does not permit a negative-y mino coexisting with a visible mino in a
  four-high I; ordinary hidden-boundary fixtures cover that policy instead.
- All **457** engine records agree with served Chromium at **1280×800**,
  **390×844**, and desktop **DPR 2**. Actual required keys, natural gravity,
  unchanged **60/144 Hz** callbacks and levels **1/2/10/15**, plus **60 Hz**
  gravity traces at every level **1..20**, Down entry,
  floor/lower/retained clocks, Up/Space scoring, PC/hidden locks, DAS,
  target-correct window blur, game-over/R and button restart are recorded.
  No page error or required asset failure occurs. The interval fallback is
  also invoked without RAF: its unchanged **100 ms** cap advances one normal
  gravity row during **4100 ms** of throttled callbacks and awards no points.
  That background throttling policy is recorded, not silently equated with
  foreground full-speed time. Optional pause is absent.
- All **nine** final screenshots (startup, play, game over in three contexts)
  were inspected, hashed and deleted. All **11** delivery hashes excluding
  STATISTICS.md remain unchanged in both the copy and original. Every owned
  browser/server/temp copy/log/PNG was removed; unrelated ports **8000**,
  **5173** and **4173** were untouched. Software versions and the audit port
  are recorded in evidence.

This is bounded conformance testing, not exhaustive state-space exploration,
physical-phone play or cross-browser certification. Actual headless tab
switching did not emit window blur, so OS focus-transfer coverage is not
claimed; the standard window-blur control plus source target inspection
confirms held-input release. Automatic-gravity spin history remains an
unresolved interpretation and is not scored. An initial sandbox bind denial
was resolved by the authorized local audit outside the restriction. One
noninteractive screenshot-inspection attempt reached EOF and cleaned up;
inspection was then completed with a terminal. The final replay tightens the
fallback assertion. These harness limitations are not implementation findings.
