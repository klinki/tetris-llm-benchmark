# HungerG default independent quality audit

**2026-11-24, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, T3 Code / Codex.**
Actual identity read from this reviewer's own native Codex `turn_context`:
**model `gpt-6.1-sol`, effort `xhigh`**, native session
**`01a20e94-06f5-71d2-9d7d-26157ada4cde`**, turn
`01a20e94-093c-7113-98c0-936ae9a114aa`.
The [evidence](hungerg-default-evidence.json) contains the rollout path and
[own review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A74fbcb96-0c39-4386-ba6f-d99753224f9b%3Adelegate-task%3Aeb9d2c95-14eb-4024-b391-218a82b83870).
I performed this review without delegation. No tested-model transcript,
other-run transcript or `~/.t3` file was read. Generation effort, duration,
tokens, cost, quota and accounting status have no quality-score effect.
Parent verification, usage reconciliation and project archival remain with
the orchestrator; this audit does not claim lifecycle completion.

Run: **`hungerg-free-default`**, anonymous HungerG,
`opencode-go/hungerg-free`, default reasoning, T3 Code / OpenCode.
All delivered files were inspected: 1,239 TypeScript source lines in six
modules, 319 own-test lines, 77 server lines, HTML/CSS, README, package and
lockfile, tsconfig and gitignore. All **16 delivered file hashes excluding
STATISTICS.md** remain unchanged. No implementation or own test was edited.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a20e94-06f5-71d2-9d7d-26157ada4cde`). Codex quota used by this review (plus plan): 5-hour 0→13% (13 points), Weekly 4→6% (2 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 5.0 | 7.5 | 9.0 | 8.5 | 9.0 | **7.05** | 1 major, 7 minor |

Correctness: `10−1.5−7×0.5=5.0`.
Weighted: `5×.40+7.5×.20+9×.20+8.5×.10+9×.10=7.05`.
Each confirmed defect is deducted once. Own coverage and broader structure/
UX are assessed separately; audit probes earn no own-test credit.

Fresh locked installation, explicit build and unchanged **27/27 own tests
pass**. The delivered README explicitly says `npm install`, `npm run build`,
then `npm start`; `npm run dev` also builds before starting. The unchanged
PORT-aware server loads playable modules at both viewports after that build.
The absence of committed dist and a build in `npm start` is **not a startup
failure**, because the documented workflow supplies the build. No critical
finding applies. Passing this audit runner reproduces known defects as well
as conforming behavior; it does not mean all rules conform.

## Confirmed findings

Coordinates below are visible field x=0..9/y=0..19; negative y is above the
field. Native O uses a cropped 2×2 matrix, so the adapter adds one x cell
when comparing the independent canonical O origin. Other native coordinates
are unchanged. Fixtures only set legal pose, stack and clocks; no spin credit
or successful-rotation outcome is assigned. Every engine probe repeats
against served modules in desktop and phone Chromium; real keys separately
reproduce the short witnesses below.

1. **Major — Eight SRS transitions contain incorrect kick offsets.**
   [tetromino.ts](../hungerg-free-default/src/tetromino.ts), KICKS_JLSTZ/KICKS_I.
   All28 canonical states match, but **8/48 ordered non-O lists** differ:
   JLSTZ `3→2` uses positive rather than negative x offsets; I `1→2`,
   `2→1` and `3→0` reverse the vertical signs of their last two candidates.
   The independent first-fitting oracle finds **41 differences in576 actual
   rotations**, with intact delivered collision/rotation bodies.

   Minimal empty-field witness: T r3 at `(8,7)`, CCW. The canonical second
   candidate reaches r2 `(7,7)`. Actual rotation fails and leaves r3 `(8,7)`.
   An I r1 at `(-2,7)` with only stack `(3,9)`, CW, actually reaches r2
   `(0,6)`; canonical SRS reaches r2 `(0,8)`. These are ordinary wall/stack
   cases, not just unreachable ceiling edges. All eight wrong lists and
   their related outcomes share one SRS feature deduction.

2. **Minor — Travelling hard drop preserves stale rotation credit.**
   [game.ts](../hungerg-free-default/src/game.ts), hardDrop.
   Required HD-SPIN-1 fixture: stack `(0,17),(0,19),(2,19)`, T r0 `(0,3)`,
   real CW to r1, independently verified ghost r1 `(0,17)`. Space travels
   fourteen rows and awards **128**, expected **28** ordinary drop points.
   hardDrop changes y without clearing lastActionWasRotation. The extra100
   is stale mini credit. Manual soft descent correctly cancels credit and
   gives14; failed actions preserve the qualifying full400. Zero-travel
   mini/full locks correctly give100/400, including timed controls, so this
   is one narrow history minor rather than absent spin scoring.

3. **Minor — Landing updates charge airborne time to lock delay.**
   [game.ts](../hungerg-free-default/src/game.ts), update.
   Native O r0 `(4,17)`, empty field, level1. Fourteen100ms updates have
   already welded four cells at **1400ms**; expected first fall at1000ms,
   then500ms contact delay, giving1500ms. update adds the entire landing
   frame's delta to lockCounter after falling. Ten-ms updates lock1490;
   144Hz samples lock about1493.06. Real unchanged RAF with100ms callbacks
   reproduces1400 at both sizes. Ordinary grounded499/500, successful and
   failed resets, the full fifteenth grant, sixteenth-action cap, airborne
   ledge safety and lower-row renewal otherwise pass. The one-ms contact
   charge in ledge controls is grouped here, not charged again.

4. **Minor — Successful descent discards the gravity remainder.**
   [game.ts](../hungerg-free-default/src/game.ts), moveDown/update.
   Level2, native O r0 `(4,0)`, total **1592ms**, updates partitioned at
   60Hz or144Hz with the final partial frame included: actual descent is
   **one row at60Hz, two at144Hz**; the793ms gravity interval permits two
   by1586ms. Actual browser RAF agrees. moveDown sets dropCounter=0 after
   update subtracts the interval, losing the remainder and preventing its
   while loop from consuming another row in that update. This is a timing
   minor independent of the otherwise correct level curve. The16ms
   high-level floor is accepted under the existing audit agreement.

5. **Minor — Starting/restarting discards a partial seven-bag.**
   [game.ts](../hungerg-free-default/src/game.ts), constructor/reset/start.
   The helper randomizer passes100 bags, but construction preloads five
   entries and start/reset throws away the queue without resetting the
   retained randomizer. Seed1 first seven active pieces after a real start,
   clearing only the stack between drops: **S L J S I T Z**, six distinct
   instead of seven. The following stream retains a shifted bag boundary;
   96/100 fixed seven-piece chunks from game start fail, without implying
   that the helper shuffle itself is broken.

   Seed42: start, hold, drop repeatedly to game-over, R, then collect seven
   actual pieces, clearing only the stack between drops. Actual opening
   **T I O S Z L Z**, six distinct. Node and real browser C/Space/R agree.
   Seeds1/2 after restart have six/five distinct respectively. Board, score,
   level, hold and phase reset correctly. Initial and restart manifestations
   share one randomizer-reset minor, matching full GLM's restart precedent.

6. **Minor — A partially visible legal lock ends the game and loses cells.**
   [game.ts](../hungerg-free-default/src/game.ts), lockPiece.
   Direct boundary control: native O r0 `(0,-1)`, support `(0,1)`, next I
   independently open, zero-travel Space. Actual gameover=true and only
   three cells remain (support plus two visible O minos); expected legal
   partial continuation, retaining the complete piece. Wholly hidden O
   `(0,-2)` with support `(0,0)` correctly ends play.

   Public rotation path: start at the ordinary I spawn r0 `(3,0)`, stack
   `(5,0),(3,0),(6,2),(3,2)`, next T independently open. Real CW uses the
   fifth SRS kick to r1 `(4,-2)`, occupied x6/y−2..1, zero ghost travel.
   Space incorrectly ends play with **six** stored cells instead of eight
   and continuation. The engine treats any mino above y0 as top-out and
   discards it. This is one partial-boundary minor; neither a missing
   hidden-lock-out finding nor a second cell-loss deduction is added.

7. **Minor — The displayed next queue stays one piece behind after locking.**
   [app.ts](../hungerg-free-default/src/app.ts), game listener/syncPreviews;
   [game.ts](../hungerg-free-default/src/game.ts), lockPiece/spawnPiece.
   Fixture uses an ordinary fresh seed42 game, with a legal T pose for the
   drop; the five displayed next pieces are **Z S I Z L**. After real Space,
   the actual queue is **S I Z L T**, while the rendering cache and canvases
   remain **Z S I Z L**. The first preview therefore shows the current Z
   instead of the upcoming S. The lock event redraws before spawnPiece
   shifts/refills the queue; the frame updates only the HUD/board, so waiting
   does not repair previews. Both desktop and phone reproduce it. Start and
   hold explicitly redraw correctly, temporarily restoring synchronization.

8. **Minor — Phone preview redraws progressively inflate supporting panels.**
   [styles.css](../hungerg-free-default/styles.css), ≤520px hold/grid rules;
   [renderer.ts](../hungerg-free-default/src/renderer.ts), drawPiecePreview.
   Uninstrumented ordinary gameplay at390×844, seeded2026: click Start,
   Space, C, then eight Space presses. The hold canvas grows from
   **398.125px** after the first drop to **845.609375px** after the sequence;
   document height grows **1592→2040px**, next-list origin
   **y1247.125→1694.609375**. Desktop stays877px tall with a106px hold canvas.
   The mobile grid stretches the hold frame (`height:100%`) and canvas
   (`height:100%`); updating canvas backing dimensions feeds its intrinsic
   height back into layout. More diagnostic redraws amplify the same issue
   to a6152px document, but only the ordinary gameplay sequence is needed
   for the finding. Square minos and horizontal fit are preserved. Expected
   stable supporting-panel size across draws; ordinary vertical scrolling
   alone would not be a defect. This sizing failure is distinct from the
   queue-data ordering failure above; changing one does not fix the other.

## Calibration and category rationale

Read the fixed task/rubric, SPEC/HD-SPIN-1, auditor agreement, full GLM low/
high/MAX, Hy4, MiMo Flash, GPT-6 Astra xhigh and GPT-6.2 Astra xhigh/max
reviews and their engine/browser/runner patterns. The independent canonical
oracle comes from the unchanged Opus effort audit.

The broad ordinary-field kick-table failure takes one major, like full
GLM high's malformed SRS feature; this differs from Hy4's ceiling-only minor.
Spin history is exactly SPEC's−0.5. Contact accounting and partial-bag reset
match full GLM's−0.5 findings. Refresh-dependent lost gravity remainder
matches the established Terra/Sol timing minor. Partial-visible lock/cell loss
matches the later Luna partial-top-out and GLM buffer group, once. Stale next
and progressive phone growth are separate control-information/presentation
minors, following MiMo's separate queue/layout/stat-rendering principles.
No deduction for mere scroll, optional polish, high-level gravity floor,
one immediate soft-drop row, or unresolved automatic-gravity spin history.

**Own tests7.5:**27 deterministic cases/319 lines. Four-cell/square and CW
cycle checks cover all shapes; four fixed helper bags; board dimensions and
independence; kick-table spots; exact real T floor kick, I wall kick and
trapped T rotation; spawn/queue length; restricted/post-lock hold; exact hard
points/four cells against the engine's own empty-floor ghost; one soft row/
point;999/1000ms normal gravity; grounded499/500 and movement reset;
integrated Tetris/B2B2050, single/combo250, ten-line progression, PC Tetris
2800 and a real fifth-kick full T-spin double1200; blocked spawn, pause,
and restart state. This is stronger than basic6.5 suites and comparable to
GLM low/Hy47–7.5, below the broad8.5 Astra xhigh suite.

No independent canonical geometry/all-kick oracle, CCW successful outcome,
independently obstructed ghost/weld coordinates, held retrieval orientation,
15/16 cap, landing/ledge/remainder/soft-entry, engine bag/reset bag, normal
2/3-line clears, mini/zero-line/credit/break/no-clear B2B, PC1–3/B2B-PC,
old-level crossing/higher-level combo, hidden/partial or browser/input tests
exist. The soft smoke case update30 passing does not prove a fresh30ms
entry phase. Audit probes supply no credit for those omissions.

**Code9.0 / simplicity8.5:** readable strict TypeScript, explicit types,
DOM-free game with injected RNG, focused tetromino/randomizer/render/entry
modules, one millisecond clock convention, small helpers, standard tsc and
an understandable dependency-free static server. Public mutable state and
compile-time-only private fields require caller discipline. The386-line app
and853-line CSS are substantial for Tetris, but mostly readable input,
responsive layout, overlays, stats and rendering. The small event API helps
separate UI from engine; no framework/runtime dependencies or unnecessary
architecture. Rule defects are charged to correctness, not counted again.

**Browser UX9.0:** clear seven-color pieces, readable grid and ghost, square
DPR-backed previews, five next entries, score/best/level/lines/combo/B2B,
start/pause/resume/game-over overlays, scoring toasts, full keyboard legend,
button labels/live status and saved best score. Held repeat, opposite-key
fallback, blur release/pause, focus cleanup and all seven pointer buttons
help actual play. Phone board and touch buttons fit near the first viewport;
support remains scrollable. Broader discoverability/presentation merits9.0,
matching recent Astra; the confirmed queue/sizing deductions are applied
only to correctness. No application page/asset errors at either viewport.

## Coverage, preservation and reproduction

```sh
python3 .audit/run-hungerg-default-audit.py --offline
python3 .audit/run-hungerg-default-audit.py --offline --engine-only
# Interactive terminal: inspect PNGs before automatic deletion.
python3 .audit/run-hungerg-default-audit.py --offline --review
```

[Runner](run-hungerg-default-audit.py), [engine](hungerg-default-audit.mjs),
[browser](hungerg-default-browser.cjs), [evidence](hungerg-default-evidence.json).
Fresh random copies exclude node_modules/dist/.git. Locked offline npm ci,
build and unchanged npm test use cached TypeScript5.9.3; installed
Playwright1.64.0/Chromium156.0.8078.4, Node26.0.0, npm11.17.0. No download.
Omit offline if dependencies are uncached. Only copied output is built and
served; the unchanged server uses free ports41000–49999. All owned server
process groups, browsers/profiles, copied files, logs and PNGs are removed
on success or handled failure. Six final screenshots were inspected before
deletion and their hashes recorded; STATISTICS.md is excluded from delivered
hashes for later orchestrator quota regeneration.

Coverage:28 canonical states,48 ordered actual rejected-candidate sequences,
576 independently computed first-fitting outcomes,100 helper bags/100 live
chunks plus three restart seeds; hold/retrieval/clocks, seven obstructed
ghosts/drop points/four cells, nonadjacent compaction; 499/500/reset/cap,
failed movement, contact partitions/ledges/new-lowest;20 level thresholds,
soft entry and60/144Hz cadence; normal1–4, PC1–4/crossing/B2B-PC, B2B/combo/
break/no-clear continuity, level-two combo, mini/full0/1 in hard/timed locks,
all facings, fourth/fifth kick, full double, two-corner/no-rotation/failed-
action and hard/manual-soft travel controls; hidden/partial/blocked spawn,
terminal guards, natural top-out/restart. Full-spin triples and mini doubles
are table/source-reviewed, without a separate integrated fixture.

Both Chromium sizes repeat the full engine result. Real keys separately
cover all required aliases, short SRS/HD-SPIN-1/partial-lock/contact/cadence
witnesses, C/Space/R bag reset, next-cache data, pause/blur/buttons, DAS and
opposite-direction release. Forwarded canvas calls observe all24 hold/next
minos and four ghost minos, with square preview geometry. Seven phone pointer
actions pass using actual mouse-generated pointer input, not physical touch.
Six baseline/progression/final screenshots were inspected. No horizontal
clipping; supporting-panel growth is explicitly distinguished from scroll.

Early harness corrections changed only audit code: an initially colliding
public I witness was replaced with a legal spawn path; the observation reset
now preserves the app's actual event listeners; refresh cadence uses1592ms
so a final partial frame cannot mask the lost remainder. A local bind was
blocked by the sandbox and rerun with the authorized localhost exception.
Failed attempts cleaned their copies/processes and were not game findings.
This is a focused audit, not exhaustive state-space, physical-device,
cross-browser, high-DPI or long-duration certification.

## Validation

- Locked fresh build, unchanged27/27 own suite, Node and both Chromium views pass.
- Final default pinned-outcome reproduction passes; all copies/processes cleaned.
- All16 delivered hashes and protected orchestrator files unchanged; all105
  earlier ranking entries unchanged as parsed data.
- `python3 scripts/benchmark.py render` and `python3 scripts/benchmark.py verify` pass.
- No registry, pricing, statistics, scripts/tests, commit, push, PR or archival changes.
