# GPT-6 Astra max independent audit

**2026-11-29, Europe/Prague. Reviewer: GPT-6.1 Sol xhigh, Codex / T3 Code.**
Run: `gpt-6-astra-max`. Actual identity read from this reviewer's own native
Codex **`turn_context`: model=gpt-6.1-sol, effort=xhigh**; native session
**01a228b8-7496-7330-b472-bfb1f1c79f1d**, turn
`01a228b8-772e-7ad3-b915-34f28e28112d`. Exact native rollout path is recorded
in the [evidence](gpt6-astra-max-evidence.json). The
[review thread](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A1bea6ca2-0c8a-4341-94a9-013bc7971ff3%3Adelegate-task%3A8122b683-8ad6-4e40-9b01-e17f6ac09a03)
metadata independently confirms Codex / gpt-6.1-sol and a subagent relationship.
I performed this audit myself, without delegation. No tested-model or other
run transcript, other native session, or `~/.t3` file was read. Own-thread
metadata also returned a truncated own commentary item. Generation effort,
duration, tokens, cost, quota and accounting state have no score effect.
Parent confirmation, accounting reconciliation and archival remain separate.

Orchestrator check: the reviewer's own native Codex `turn_context` reads model=gpt-6.1-sol, effort=xhigh (session `01a228b8-7496-7330-b472-bfb1f1c79f1d`). Codex quota used by this review (plus plan): 5-hour 11 points (51→58% until the window reset at 19:19:29Z, then 0→4%; the tested run ended at 49%, so up to 2 more points may precede the review's first snapshot), Weekly 45→47% (2 points).

## Scores

| Correctness | Own tests | Code | Simplicity | Browser UX | Weighted | Findings |
|---:|---:|---:|---:|---:|---:|---|
| 9.5 | 8.5 | 9.0 | 9.0 | 9.0 | **9.10** | 1 minor |

Correctness `10−1×0.5=9.5`. Weighted
`9.5×.40 + 8.5×.20 + 9×.20 + 9×.10 + 9×.10 = 9.10`.
Half-point categories and the existing 40/20/20/10/10 weights apply.
The delivery builds, passes all **44/44 unchanged own tests**, and plays in
both Chromium sizes. No critical or major finding applies. Passing audit
assertions reproduce the documented defect as well as conforming behavior.

## Finding

Coordinates use visible x=0..9/y=0..19 and canonical SRS origins. Native
storage adds20 to y; O's occupied columns are origin x+1/x+2. Fixtures set
legal board, pose and fresh clocks. Every rotation, movement, score and lock
uses delivered methods; no successful rotation or spin eligibility is injected.

1. **Minor — A spent lock timer and reset allowance survive lower descent.**
   These two related manifestations form one lock-policy finding.

   - Ground O r0 at **(−1,12)** on supports **(0,14),(1,14)**. Perform
     **15 successful alternating Right/Left moves**, starting Right and
     ending x0. Advance **490ms**, then Right twice to x2, off the supports.
     Departing state retains `lockElapsed=490`, `lockResets=15`. Advance
     using1ms updates. It lands **6000ms after departure**, then locks at
     **6010ms**, only **10ms after contact**. Expected a fresh500ms at the
     lower landing, locking at6500ms. An unspent control lands6000/locks6500.
     No lock occurs while airborne.
   - Same setup, **14 alternating moves**, then Right twice with no490ms
     wait. The last grounded move spends reset15; the piece leaves at x1.
     At the lower floor `lockResets` remains15. Wait400ms, successfully move
     Right, wait100ms. Actual: **six stored cells and a replacement piece**.
     Expected: only the two supports stored and the O still active, with a
     fresh500ms reset. Genuinely lower descent must renew the allowance.

   Both manifestations also reproduce through the actual input listeners and
   unchanged application frame callback at1280×800 and390×844. These detailed
   keyboard replays use dispatched DOM key events; separately, host keypresses
   verify every required alias and actual pointer clicks verify all seven
   phone buttons. In [game.ts](../gpt-6-astra-max/src/game.ts),
   `descend()` (lines200–208) only clears `lockElapsed` while resets<15 and
   never renews `lockResets`; `resetLockOnMove()` (lines210–215) consequently
   cannot extend the delay at the lower floor. `update()` correctly suspends
   the retained lock clock while airborne.

   Controls pass stationary499/500ms, successful movement reset, failed-wall
   nonreset, the full500ms grant on reset15, and a sixteenth movement that
   cannot extend it. One-row descent plus contact locks at1500ms with10/100ms
   updates;60/144Hz observations differ by at most one frame. No separate
   contact-accounting or early-reset15 deduction is warranted.

## Calibration and category rationale

The grouped minor exactly matches [Astra xhigh](gpt6-astra-xhigh-review.md)
and the lower-row finding in [Astra high](gpt6-astra-medium-high-review.md).
Both symptoms receive one−0.5 correctness deduction. High's blocked soft-entry
burst remains fixed: grounded400ms, Right, grounded400ms, blocked Down,
Right twice,1ms frame produces zero extra rows/points. Normal Down after800ms
produces just the immediate row/point. Directly setting the engine's private
held-soft flag without `setSoftDrop()` can consume old gravity time; that
bypasses the delivered controller transition and is diagnostic, not a finding.

Perfect clears, HD-SPIN-1 travel/zero-travel controls, hidden lock-out and
phone next previews pass, so the earlier [low](gpt6-astra-low-review.md) and
medium findings do not recur. Unlike
[Astra6.2 xhigh/max](gpt62-astra-xhigh-max-review.md), the fifteenth reset gets
its full500ms. Their one-minor max9.10 is the same calibrated score here,
although its defect is the reset15 boundary rather than retained state.
No deduction for optional controls, high-level gravity caps, spawn height,
ordinary frame rounding or unresolved automatic-gravity spin policy.

**Own tests8.5:**42 engine cases and2 real-server cases pass unchanged.
Meaningful coverage includes100 seeded bags and drought limits; independent
board rows/queue identity; all piece cardinalities, four CW turns and inverse
turns; both walls/occupied movement; all five JLSTZ left-wall kicks, distinct
I wall kick, real T/I floor kicks, blocked rotation and invariant O cells;
999/1000ms gravity, level2 speed and level15 cap; held20× soft/drop points;
exact obstructed ghost/weld/hard points; blocked-soft nonlock; mid-update
contact, fifteen grounded resets and failed-wall nonreset; restricted hold,
retrieval orientation and queue preservation; integrated normal1–4 clears
with marker compaction; pre-clear level/ten-line crossing; B2B/combo/no-clear
preservation and ordinary break; ordinary/B2B Tetris PC; real full/mini
zero/single rotation; no-rotation rejection; pure full-double/triple and
mini-double tables; next/hold blocked spawns; wholly hidden/partial lock;
pause, restart/soft-state reset; large-vs-small updates at three speeds; and
50 seeded mixed-action games. HTTP cases assert HTML/CSS/module/SVG MIME,
private/missing/traversal rejection,405, malformed URL and HEAD.

This is the same8.5 tier as Astra xhigh and Astra6.2 max: integrated normal
clears and update partitioning improve useful coverage; more individual test
names do not alone raise a category. It lacks an authoritative28-state/
48-kick oracle, all CCW cycles, lower-row clock/budget probes, a full gravity
curve, integrated PC1–3, spin-history travel/cancellation/facing/kick-promotion
checks and input/browser tests. The ordered kick and input/history breadth of
[Sol6.1's higher own-suite tiers](gpt61-sol-review.md) remains greater.
Audit probes and the model's own screenshots earn no own-test credit.

**Code9.0/simplicity9.0:**994 readable TypeScript lines across six focused
modules separate geometry/bag, engine, scoring, input, renderer and UI. Strict
TypeScript, injected randomness, bounded board, shared geometry, chronological
event-splitting updates, revision-based redraw and guarded storage make this
proportionate and maintainable. Pointer capture, focus loss and repeat live
in one input module; canvas density and square previews are centralized.
The45-line Node server is allowlisted and importable for tests. TypeScript is
the only development dependency; no runtime dependency, remote font or asset.
The larger renderer/help/accessibility surface has a clear purpose. This
matches the9.0/9.0 of Astra xhigh and Astra6.2 max.

Three ignored `.playwright-cli/*.yml` snapshots and two ignored
`output/playwright/*.png` screenshots remain in the delivery. They do not
enter compilation, imports or the server allowlist; their small checkout
clutter has no material quality/simplicity effect. All are hashed unchanged.
Their screenshots were not used as this audit's visual evidence.

**Browser UX9.0:**distinct colors, readable active piece and landing ghost,
used-hold feedback, five next pieces, score/best/level/lines/time/progress,
ready/pause/end overlays, help, clear announcements and reduced-motion support.
All required host keypresses work; actual pointer clicks exercise hold, both
rotations, horizontal movement, soft and hard drop at phone size. Pause and
blur freeze the game; the button/resume path restores playfield focus for
Space. R restarts after natural top-out. Four fresh browser screenshots were
visually inspected: unmodified play and held-O/active-T/ghost at both sizes.
Desktop canvas268×538, document838px high; phone216×434, document844px high.
Neither overflows horizontally. Phone previews are small but square and
recognizable, all five remain visible, and the touch controls fit. Desktop's
footer uses ordinary vertical scrolling. Diagnostics show no application
console errors or failed required asset. This matches Astra xhigh's9.0.

## Coverage, preservation and reproduction

Read `AGENTS.md`, `TETRIS.md`, `.audit/SPEC.md`, the reviewer brief, ranking
methodology, calibration reviews, and every delivered source/test/server,
HTML/CSS/manifest/lock/config/ignore/README/favicon. SHA-256 covers **22
delivered files**, including ignored diagnostics, excluding generated `dist`,
dependencies, Git internals and **STATISTICS.md**. Source and copied delivery
hashes remain unchanged. All106 existing ranking entries and the unrelated
HungerG audit are preserved; protected registry/pricing/scripts/tests and
statistics files are unchanged.

Random temporary copies run `npm ci --ignore-scripts --offline`, explicit
build and unchanged `npm test`. Node probes compare28 canonical states,
48 ordered kick lists,576 actual first-fitting rotations,100 bags,
hold/replacement clocks, seven independently calculated obstructed ghosts/
drop points, stationary/cap/ledge/contact clocks, levels1–20, normal and
PC1–4/B2B/combo/pre-clear scoring, full/mini spins and all facings, fourth/
fifth kick distinction, spin double/B2B, HD-SPIN-1/manual-soft history,
compaction, hidden/partial lock, blocked spawn/terminal freeze and restart.
Node and both served Chromium module contexts produce identical engine data.
Normal scores100/300/500/800, PC900/1500/2300/2800, B2B-PC sequence5200 and
spin-B2B/combo deltas800/1250 are recorded separately from expected values.

Host instructions require T3 shared preview, so this audit used its installed
Chromium152.0.7977.169/Electron44.10.1 rather than launching the standalone
Playwright browser. No download. Unmodified baseline play was checked first;
only the disposable emitted `dist/main.js` then gained accessors, seeded RNG
and controlled RAF scheduling. No game/input/render rule body was replaced.
The browser probe exports the same `sharedSetup`/`sharedChecks` functions
used through preview; detailed replay dispatches DOM key events and assistive
clicks. Actual host keypresses and pointer clicks are additional evidence.
Shared snapshots were inspected inline and not retained as files.

The first sandboxed attempt could not bind the own-suite HTTP listener;
approved execution passes all44. A temporary `/var` alias also made the
server's direct-entry check exit silently; canonicalizing the disposable
path to `/private/var` fixes the harness without editing the server. Desktop
preview uses a non-overlay scrollbar; its scrollWidth1265≤innerWidth1280 is
correct, so the initial exact-equality layout assertion was corrected.
These environment/harness adjustments are not game defects. Every temporary
copy, log, server process group and owned preview tab was cleaned up.

```sh
# Verified pinned reproduction (fresh copy, locked workflow, all Node probes):
python3 .audit/run-gpt6-astra-max-audit.py --offline --engine-only
# Standalone installed-Playwright reproduction, provided but not executed here:
python3 .audit/run-gpt6-astra-max-audit.py --offline --review
# Host-required shared-preview workflow, used for this audit:
python3 .audit/run-gpt6-astra-max-audit.py --offline --preview --review --record
```

In preview mode, inspect baseline, press Enter to append accessors, reload,
then import `/dist/audit-bundle.js`: call `setup(bundle)` and `checks()` at
each viewport. Save `{browser,views:{desktop:{engine,...checks},mobile:{engine,...checks}}}`
as `preview-results.json` in the printed disposable root; Enter imports it.
The stored evidence also includes host controls/diagnostics/visual inspection.
Default standalone reproduction compares stable fixture outcomes, allowing
browser version, scrollbar geometry and persistent-best titles to differ.
`--record` intentionally refreshes evidence, retaining reviewer identity and
annotations; it is not the normal comparison mode. Offline mode requires
cached TypeScript and installed Playwright/Chromium.

[Runner](run-gpt6-astra-max-audit.py), [engine probes](gpt6-astra-max-audit.mjs),
[browser probes](gpt6-astra-max-browser.cjs), [evidence](gpt6-astra-max-evidence.json).
The engine oracle imports existing `opus55-efforts-audit.mjs` reference data.
This is focused conformance checking, not exhaustive state-space, long-run,
physical-touch, high-DPI or cross-browser certification. Integrated full
spin triples/mini doubles and hidden-row rescue after clears lack separate
fixtures; their source/tables were inspected. Automatic-gravity spin history
remains unresolved and unscored. No generation/accounting edits or project
archival are claimed.

## Validation

- Locked isolated build and unchanged44/44 own tests: pass.
- Full Node and shared Chromium engine probes, deterministic browser fixtures,
  actual required keys/seven phone pointer buttons, four inspected screenshots:
  pass, including reproduction of the one known minor.
- Pinned fresh-copy `--engine-only` reproduction: pass.
- `python3 scripts/benchmark.py render` and `verify`: pass.
- Ranking verifier, JavaScript syntax, Python parsing and `git diff --check`: pass.
- All22 delivered hashes,106 earlier ranking entries, protected files and
  unrelated HungerG artifacts remain unchanged. No commit, push, PR, model
  run, transcript inspection, statistics change or archival.
