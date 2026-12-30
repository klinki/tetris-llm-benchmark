# Ranking audit support

This directory contains the reproducible, repository-safe parts of the audit behind [`RANKING.md`](../RANKING.md). Generated builds, copied `node_modules` trees, temporary web servers, browser profiles, and timestamped Playwright artifacts are intentionally excluded.

## DeepSeek V4.1 Flash 1214 low / high — December 15, 2026

The [independent GPT-6.1 Sol xhigh review](deepseek-v41-1214-low-high-review.md)
scores low **8.25** (8/7.5/9/9/8.5; 4 minor), then high **7.65**
(7/6.5/9/9/8.5; 1 grouped scoring major, 3 minor). Both fresh locked builds
and unchanged 13/16 own cases pass. Both have canonical SRS. Low retains
stale hard-drop spin credit, omits PC bonuses and loses hidden cells/lock-out;
high has grouped zero-spin/history/B2B-PC errors, hidden-boundary loss and
a stale restart overlay. Both renew exhausted clocks after a real upward
kick/descent above the previous low; high also counts airborne contact time.
Revision 1214 is identified from the supplied December 15 T3 catalog label.
All 125 earlier ranking entries keep identical scores and findings.

[Evidence](deepseek-v41-1214-low-high-evidence.json) records actual reviewer
model/effort/native session and own T3 thread metadata/link, 24 unchanged
file hashes (STATISTICS excluded), fresh workflows, 100 live bags per run,
28 states/48 ordered kick lists/672 actual rotations per run, all kick
indices 0..4, scoring incl. fifth-kick triple/HD-SPIN-1/PC1–4, full clocks/
hidden/restart controls and identical Node/served Chromium engine outcomes.
Sixteen final full-page desktop/390×844 PNGs were inspected and deleted.

```sh
python3 .audit/run-deepseek-v41-1214-low-high-audit.py --offline
python3 .audit/run-deepseek-v41-1214-low-high-audit.py --offline --review
```

[Runner](run-deepseek-v41-1214-low-high-audit.py),
[engine](deepseek-v41-1214-low-high-audit.mjs),
[browser](deepseek-v41-1214-low-high-browser.cjs). `--engine-only`/`--effort`
allow focused replays; `--record` refreshes observations. Installed Chromium
only; delivered PORT environment setting on free 41000–49999 ports, no
implementation changes, full owned-process/copy/log/PNG cleanup. Reviewer
quota recording and dedicated run-project archival remain with the orchestrator.


## DeepSeek V4.1 Flash 1214 max — December 15, 2026

The [independent GPT-6.1 Sol xhigh review](deepseek-v41-1214-max-review.md)
scores max **8.15** (7.5/8/9/9/8.5; one grouped scoring major, two minors).
Fresh locked build and unchanged 26/26 own tests pass. Space drops zero
rows but loses valid full/mini spin credit; B2B Tetris-PC bonus is 8000
instead of 3200. Exhausted lock clocks renew after leaving support/lifted
descent, and above-top minos disappear with no wholly hidden lock-out.
Canonical SRS, timed spins, ordinary scoring/PCs, gravity, soft entry and
visible restart pass. Revision 1214 follows the supplied December 15 T3
catalog label. All 127 earlier entries retain identical data.

[Evidence](deepseek-v41-1214-max-evidence.json) records actual reviewer
model/effort/native session and own thread metadata/link, 15 unchanged
file hashes (STATISTICS excluded), fresh workflows, 100 live bags,
28 states/48 ordered kick lists/672 actual rotations selecting every kick,
scoring incl. timed fourth/fifth-kick/full-triple controls and HD-SPIN-1,
complete lock/hidden/restart controls, identical Node/served Chromium
engines and eight inspected desktop/390×844 full-page PNGs.

```sh
python3 .audit/run-deepseek-v41-1214-max-audit.py --offline
python3 .audit/run-deepseek-v41-1214-max-audit.py --offline --review
```

[Runner](run-deepseek-v41-1214-max-audit.py),
[engine](deepseek-v41-1214-max-audit.mjs),
[browser](deepseek-v41-1214-max-browser.cjs). `--engine-only` skips Chromium;
`--record` refreshes observations. Installed Chromium only; delivered PORT
setting on free 41000–49999 ports, no implementation changes, full owned
browser/server/copy/log/PNG cleanup. Reviewer quota recording and dedicated
run-project archival remain with the orchestrator.


## GPT-6.3 Astra max — December 12, 2026

The [independent GPT-6.1 Sol xhigh review](gpt63-astra-max-review.md) scores
`gpt-6.3-astra-max` **8.00** (7.5/7/9/9/9), one major and two minors.
All13 unchanged own tests and both browser sizes pass. Canonical tetrominoes,
SRS,10×20 field/20 hidden rows, tested advanced base scoring and gravity pass.
The only mode is a prefilled excavation puzzle: three stars add1000×level
and replace the player's entire stack. Lower-floor spent lock state and a
blocked Down-entry timing edge case also reproduce. Xhigh's18-row field
and partial-hidden loss are fixed. All124 earlier ranking entries are unchanged.

[Evidence](gpt63-astra-max-evidence.json) records actual reviewer model/
effort/native session and own T3 thread metadata/link,21 unchanged delivered
hashes (STATISTICS excluded), locked disposable install/build/13 own passes,
identical Node and served1280×800/390×844 engines,100 bags,28 states/48 kick
lists/672 actual rotations, real keys/pointer/RAF, separate untouched-entry/
natural-RAF smoke paths, eight inspected screenshot hashes and full cleanup.
Normal/PC1–4, full/mini zero/single, full double, fourth/fifth kick, HD-SPIN-1,
B2B/combo/PC5200, clocks/ledges, blocked soft entry, hidden/partial outcomes,
replacement/refresh clocks, fresh restart bags and layout are covered.

```sh
python3 .audit/run-gpt63-astra-max-audit.py --offline
python3 .audit/run-gpt63-astra-max-audit.py --offline --review
```

[Runner](run-gpt63-astra-max-audit.py), [engine](gpt63-astra-max-audit.mjs),
[browser](gpt63-astra-max-browser.cjs). `--engine-only` skips Chromium;
`--record` intentionally refreshes pinned observations. Use an interactive
terminal for `--review` and inspect PNGs before Enter permits cleanup.
Installed Chromium only; free41000–49999 ports, restored copied binding and
full owned browser/server/copy/log/PNG cleanup. Reviewer quota recording and
isolated run-project archival remain with the orchestrator.


## GPT-6.3 Astra high / xhigh — December 11, 2026

The [independent GPT-6.1 Sol xhigh review](gpt63-astra-high-xhigh-review.md)
scores high **6.60** (4.5/6/9/9/9;3 major,2 minor), then xhigh **7.80**
(7/7/9/9/9;1 major,3 minor). Both locked builds and unchanged own11/14
cases pass. High delivers mixed polyominoes with generic kicks, replacement
line/star scoring and gravity/eight-line progression. Xhigh implements
canonical tetrominoes/SRS and base Guideline scoring/gravity but replaces
regular play with mandatory rising star waves. Both retain spent lower-row
lock state and use nonstandard fields; xhigh also ends a reachable partial
hidden lock. Neither inherits low's redraw or medium's Down-entry bug.

[Evidence](gpt63-astra-high-xhigh-evidence.json) records the reviewer's actual
native model/effort/session and own T3 thread link,36 unchanged delivered
hashes (STATISTICS excluded), disposable locked install/build/tests, identical
Node and served1280×800/390×844 engines,100 bags per run,28 states and
56 native/48 canonical kick captures,672 actual rotations per run, real
keyboard/pointer/RAF,12 inspected final PNG hashes, and complete cleanup.
Xhigh passes full/mini, fourth/fifth-kick, HD-SPIN-1, ordinary/PC1–4,
B2B/combo/PC5200, level crossings, blocked/held spawn and whole-hidden controls.
All122 prior ranking entries retain identical data.

```sh
python3 .audit/run-gpt63-astra-high-xhigh-audit.py --offline
python3 .audit/run-gpt63-astra-high-xhigh-audit.py --offline --review
```

[Runner](run-gpt63-astra-high-xhigh-audit.py),
[engine](gpt63-astra-high-xhigh-audit.mjs),
[browser](gpt63-astra-high-xhigh-browser.cjs). `--engine-only`/`--effort`
allow focused replays; `--record` intentionally refreshes observed evidence.
Only installed Chromium is used; ports41000–49999, restored copied binding,
and full owned-process/copy/log/screenshot cleanup. Reviewer quota recording
and dedicated run-project archival remain with the orchestrator.

## GPT-6.3 Astra medium — December 11, 2026

The [independent GPT-6.1 Sol xhigh review](gpt63-astra-medium-review.md)
scores `gpt-6.3-astra-medium` **6.25** (4/5/9/9.5/9), three majors and
three minors. All seven unchanged own cases and both Chromium views pass.
It delivers Prism Fall: custom three/five-cell pieces, generic kicks,
12×20 field, replacement prism scoring and a different gravity curve.
Lower-floor exhausted lock state and a two-row immediate Down-entry burst
are reproduced. Ten-line progression, combos, hold/ghost/drop points,
full reset15, repeated-piece automatic redraw and fresh restart bags work.
The responsive phone layout keeps all support and seven working touch
controls visible. All121 previous ranking entries retain identical data.

[Evidence](gpt63-astra-medium-evidence.json) records actual reviewer
model/effort/native session,11 unchanged delivered hashes (STATISTICS excluded),
locked disposable build/tests, identical Node and served1280×800/390×844
engine outcomes,100 bags,28 state/48 kick diagnostics,672 legal native
rotations, real keys/pointer/RAF, four inspected PNG hashes and cleanup.
Canonical spins/mini/B2B/HD-SPIN-1 and legal hidden locks are unavailable
with these definitions; no such pass or synthetic canonical-piece probe.

```sh
python3 .audit/run-gpt63-astra-medium-audit.py --offline
python3 .audit/run-gpt63-astra-medium-audit.py --offline --review
```

[Runner](run-gpt63-astra-medium-audit.py),
[engine](gpt63-astra-medium-audit.mjs),
[browser](gpt63-astra-medium-browser.cjs). `--engine-only` skips Chromium;
`--record` intentionally refreshes pinned outcomes. Installed Chromium only,
free41000–49999 ports, restored copied binding and complete owned-artifact
cleanup. Reviewer quota recording and run-project archival remain with the
orchestrator.


## GPT-6.3 Astra low — December 11, 2026

The [independent GPT-6.1 Sol xhigh review](gpt63-astra-low-review.md) scores
`gpt-6.3-astra-low` **6.05** (4/4.5/9/9.5/8), three majors and three minors.
All six unchanged own cases pass and both Chromium views start. It delivers
Prism Fall: custom three/five-cell polyominoes with generic kicks,12×21
field, sector clearing/replacement scoring and different gravity/progression.
Related canonical geometry/scoring gaps are grouped into major findings.
Lower-floor exhausted clocks and a repeated-piece automatic-spawn redraw
omission are separately reproduced. Hold/ghost/drop points, full reset15,
pause/restart and fresh bags work; phone panels fit with very small text.

[Evidence](gpt63-astra-low-evidence.json) records actual reviewer model/effort
and native session,11 unchanged delivered hashes (STATISTICS excluded),
locked fresh-copy build/tests, identical Node and served1280×800/390×844
engine outcomes,100 bags,28 state/48 kick diagnostics,672 legal native
rotations, real keys/RAF, inspected normal/stale-lock PNG hashes and cleanup.
No synthetic canonical T/I/O or invalid hidden pose is injected: unavailable
spin/mini/B2B/HD-SPIN-1/hidden fixtures are explicit coverage limits.

```sh
python3 .audit/run-gpt63-astra-low-audit.py --offline
python3 .audit/run-gpt63-astra-low-audit.py --offline --review
```

[Runner](run-gpt63-astra-low-audit.py), [engine](gpt63-astra-low-audit.mjs),
[browser](gpt63-astra-low-browser.cjs). `--engine-only` skips Chromium;
`--record` refreshes pinned outcomes. Normal replay asserts actual results,
including known defects. Installed Playwright/Chromium only; free41000–49999
ports; copied server binding restored before hashes; every owned temporary
copy/server/browser/log/PNG removed. Reviewer quota recording and isolated
run-project archival remain the orchestrator's responsibilities.

## Step 5 default — December 8, 2026

The [independent GPT-6.1 Sol xhigh review](step-5-default-review.md) scores
`step-5-default` **7.05** (5.5/6.5/9/9/8.5), nine minors. It builds/starts
and passes **17/17** unchanged own cases. Findings cover grouped landing
clock/reset-budget accounting, Down-entry burst, erased retained airborne
lock credit, mini-clear base points, missing B2B PC4 bonus, frozen hidden-row
compaction, reachable above-buffer cell loss, stale next previews after
automatic locks and the next panel hidden by phone CSS. All28 states/48 kick
lists/576 rotations match; HD-SPIN-1 travel/zero controls and fresh bags pass.

[Evidence](step-5-default-evidence.json) records actual reviewer model,
effort/native session/own thread,13 unchanged delivered hashes (STATISTICS
excluded), fresh locked offline build/tests, identical Node and desktop/
390×844 served probes, trusted key witnesses, seven inspected PNG hashes
and cleanup. The actual browser route was shared T3 Chromium152; broad
keyboard/RAF sequences use the unchanged listeners with controlled time.

```sh
python3 .audit/run-step-5-default-audit.py --offline --review
```

[Runner](run-step-5-default-audit.py), [engine](step-5-default-audit.mjs),
[browser](step-5-default-browser.cjs). `--engine-only` skips browser checks;
`--shared-preview --review` accepts evidence from the shared T3 browser.
The default replay uses installed Playwright/Chromium without downloading.
The unchanged PORT-aware server uses a free41000–49999 port; all emitted
observation seams and controlled RAF/canvas observations stay in random
copies. Every owned copy/server/tab was removed. Accounting, reviewer quota
recording and run-project archival remain orchestrator responsibilities.

## SubQ Savant 1.4 low — December 8, 2026

The [independent GPT-6.1 Sol xhigh review](subq-savant-1.4-low-review.md)
scores low **6.80** (6/4.5/9/9/8): one grouped scoring major and five minors.
Zero-drop spin loss, missing mini distinction, incorrect zero-line combo/B2B
and absent PC bonuses form the scoring group. Remaining findings cover
Down-entry burst, erased airborne lock clocks/reset usage, restart partial
bags, a reachable partial lock's discarded hidden cells and clipped phone
support panels. SRS/compaction pass; the full phone well and key legend fit.
It builds/starts and passes **11/11** unchanged own cases in `test/`.

[Evidence](subq-savant-1.4-low-evidence.json) records actual reviewer
model/effort/native session and own thread metadata,15 unchanged delivery
hashes (STATISTICS excluded), locked offline build/tests, identical Node and
desktop/390×844 served probes, real-key replay, six inspected PNG hashes and
completed cleanup. Coverage includes28 states/48 kick tables/576 rotations,
100 actual bags, hold/ghost/drop, multi-line compaction, contact/reset/cap/
retained clocks,20 levels/60–144Hz, normal/full/mini/fifth-kick/zero-line/
B2B/combo/PC/HD-SPIN-1, hidden/partial/blocked top-out and natural restart.
Contact's ordinary frame-delayed observation is accepted as in GLM-5.3 MAX.

```sh
python3 .audit/run-subq-savant-1.4-low-audit.py --offline --review
```

[Runner](run-subq-savant-1.4-low-audit.py),
[engine](subq-savant-1.4-low-audit.mjs),
[browser](subq-savant-1.4-low-browser.cjs). `--engine-only` skips Chromium;
`--observe` records development diagnostics. The unchanged root server uses
its own PORT option in41000–49999. Only emitted observation seams, controlled
RAF/performance and forwarding canvas observations are added to the copy.
Installed Playwright/Chromium, no download. All copies/servers/browsers removed;
accounting and run-project archival remain orchestrator responsibilities.

## SubQ Savant 1.4 max / high — December 8, 2026

The [independent GPT-6.1 Sol xhigh review](subq-savant-1.4-max-high-review.md)
scores max **7.00** (5.5/6.5/9/9/8) and high **6.85**
(5.5/5.5/9/9/8.5), each one major and six grouped minors. Max corrupts
multi-line compaction; high swaps two I-piece SRS lists. Both lose zero-drop
spins/fifth-kick promotion, mishandle PC scoring, shorten contact delay,
erase airborne retained clocks and lose a partial above-buffer mino.
Max additionally reuses a restart bag; high bursts on soft-drop entry.
Both build/start and pass **21/10** unchanged own cases. Both phone cabinets
fit; high supplies a visible key legend, max supplies it only in its README.

[Evidence](subq-savant-1.4-max-high-evidence.json) records actual reviewer
model/effort/native session and own thread metadata,17 unchanged delivered
hashes each (STATISTICS excluded), fresh locked offline builds, identical
Node and desktop/390×844 served outcomes, real keyboard replays,12 inspected
PNG hashes and completed cleanup. Coverage includes28 states/48 kick lists/
576 rotations,100 actual bags, hold/ghost/drop, compaction, contact/reset/
cap/ledge/retained clocks,20 levels/60–144Hz, normal/full/mini/fifth-kick/
B2B/combo/PC/HD-SPIN-1, hidden/partial/buffer/blocked top-out and restart.

```sh
python3 .audit/run-subq-savant-1.4-max-high-audit.py --offline --review
```

[Runner](run-subq-savant-1.4-max-high-audit.py),
[engine](subq-savant-1.4-max-high-audit.mjs),
[browser](subq-savant-1.4-max-high-browser.cjs). `--engine-only` / `--effort`
select scope. Only emitted observation seams, controlled RAF/performance and
forwarding canvas observers are added. Installed Playwright/Chromium, no
download. High serves its own built dist assets; only its fixed port8321
is redirected to free41000 by an external launcher. Every owned server,
browser/context and random `/tmp` copy/log/PNG was removed.


## MiniMax M4 low and medium — December 5, 2026

The [independent Sol xhigh review](minimax-m4-low-medium-review.md) scores
`minimax-m4-low` **7.00** (6.0/5.5/9.0/9.0/8.0; eight minors) and
`minimax-m4-medium` **7.50** (6.5/7.0/9.0/9.0/8.0; seven minors).
Low loses zero-travel Space spin credit/B2B/hidden lock-out and bursts on
Down entry; medium keeps stale travel spin credit and has PC/mini-B2B
arithmetic errors. Both have contact/retained-clock, restart-bag and phone
support-layout defects. Full phone wells fit; desktop panels/controls fit.

[Evidence](minimax-m4-low-medium-evidence.json) records actual reviewer
model/effort/native session, complete unchanged inventories (38/16 files,
statistics excluded), fresh locked builds,14/26 unchanged own passes,
identical Node and desktop/390×844 Chromium outcomes, eight inspected PNG
hashes and completed cleanup. Earlier ranking entries retain their data.

```sh
python3 .audit/run-minimax-m4-low-medium-audit.py --offline
```

[Runner](run-minimax-m4-low-medium-audit.py),
[engine](minimax-m4-low-medium-audit.mjs),
[browser](minimax-m4-low-medium-browser.cjs),
[pinned engine results](minimax-m4-low-medium-engine-results.json).
Coverage reuses M4 max's28-state/48-kick/576-rotation/100-bag probes,
hold/ghost/drop, lock/reset/cap/ledge/lower/retained clocks,20 levels/60–144Hz,
normal/spin/mini/B2B/combo/PC scoring, HD-SPIN-1, hidden/partial/blocked top-out
and restart. Real keyboard replays and canvas geometry agree. `--review`
pauses for viewport PNG inspection; `--engine-only` / `--effort` select scope.
Only emitted observation seams are inserted; Playwright/Chromium are installed,
no downloads. Every owned browser/context/server/copy/log/PNG was removed.

## MiniMax M4 high / xhigh — December 5, 2026

The [independent GPT-6.1 Sol xhigh review](minimax-m4-high-xhigh-review.md)
scores high **8.05** (7.5/7.5/9/9/8.5, five minors) and xhigh **8.25**
(8/7.5/9/9/8.5, four minors). Both have a soft-entry burst, stale hard-drop
spin credit and clipped phone support panels. High adds shortened landing
frames and erased airborne lock clocks; xhigh locks on the fifteenth reset.
Both build, pass31/60 unchanged own tests, and play in Chromium.

[Evidence](minimax-m4-high-xhigh-evidence.json) records verified own native
model/effort/session, unchanged delivered hashes (statistics excluded), Node
and identical desktop/390×844 served engine results, real-key findings,
12 visually inspected screenshot hashes and completed cleanup. Coverage:
28 states/48 kick lists/576 rotations,100 actual bags, hold/ghost/drop,
lock/reset/contact/ledge/lower/retained clocks,20 levels/60–144Hz, normal/
full/mini/B2B/combo/PC/HD-SPIN-1, hidden/partial/blocked top-out and restart.

```sh
python3 .audit/run-minimax-m4-high-xhigh-audit.py --offline --review
```

[Runner](run-minimax-m4-high-xhigh-audit.py),
[engine](minimax-m4-high-xhigh-audit.mjs),
[browser](minimax-m4-high-xhigh-browser.cjs). `--engine-only` skips Chromium;
`--review` pauses for visual inspection before deletion. Installed Playwright/
Chromium, no download; free41000 servers, browser contexts and all temporary
copies/logs/screenshots cleaned. Only emitted observation handles, RAF clocks
and forwarding canvas observers are added. Passing reproduces known defects
as well as conforming paths. No delivered implementation was edited.

## MiniMax M4 max — December 5, 2026

The [independent GPT-6.1 Sol xhigh review](minimax-m4-max-review.md)
scores `minimax-m4-max` **8.25**: correctness8.0 / own tests7.5 / code9.0 /
simplicity9.0 / UX8.5. Four minors: landing frames shorten lock delay,
Down-entry spends old gravity time, no-clear locks receive combo points,
and restart reuses the partial bag. The responsive canvas fits both sizes.
Fresh build and all29 unchanged delivered tests pass; all111 earlier scores stay.

[Evidence](minimax-m4-max-evidence.json) records actual reviewer model/effort
from its own native turn_context, session and review-thread metadata;
19 unchanged file hashes (statistics excluded); identical Node and desktop/
390×844 served Chromium results; real keyboard replays; four visually
inspected screenshot hashes and completed cleanup. Coverage includes28
canonical states/48 kick lists/576 rotations,100 actual bags, hold/ghost/drop,
lock/reset/cap/ledge/lower/retained clocks,20 levels/60–144Hz, normal/spin/mini/
B2B/combo/PC scoring, HD-SPIN-1, hidden/partial/blocked top-out and restart.

```sh
python3 .audit/run-minimax-m4-max-audit.py --offline
```

[Runner](run-minimax-m4-max-audit.py), [engine](minimax-m4-max-audit.mjs),
[browser](minimax-m4-max-browser.cjs). `--engine-only` skips Chromium;
`--review` pauses for PNG inspection before cleanup. Installed Playwright/
Chromium, no download. Final free port41000, browser contexts/browser,
server process group and every random copy/log/screenshot were removed.
Only emitted accessors, RAF scheduling and forwarding canvas observation
are added; authored source/tests, HTML, server and application rule bodies
remain unchanged. Passing reproduces defects as well as conforming behavior.

## Gemini 4 Neon xhigh, Junie — November 29, 2026

The [independent GPT-6.1 Sol xhigh audit](gemini-4-neon-xhigh-review.md)
scores `gemini-4-neon-xhigh-junie` **8.65**: correctness9.0 / own tests8.0 /
code8.5 / simplicity9.0 / UX8.5. Two minors: no perfect-clear bonus and
an exhausted lock clock erased while airborne before a landing above the
previous low. Low/medium's mini/soft-entry/pause-entry/lower-row/reset and
phone-clipping reproductions otherwise pass. High retains the better PC
and retained-clock behavior; xhigh's phone panels scroll accessibly.
Fresh build and all13 unchanged own tests pass; all110 earlier scores stay.

[Evidence](gemini-4-neon-xhigh-evidence.json) records own verified native
model/effort/session and thread metadata,17 unchanged file hashes (statistics
excluded), Node plus desktop/390×844 Chromium results, host keys/R and ten
inspected screenshot hashes. Coverage includes28 states/48 kick lists/576
rotations,100 live bags, hold/ghost/drop, lock/contact/cap/ledge/lower/retained
clocks,20 levels,60/144Hz remainders, normal/mini/full/B2B/combo/PC scoring,
HD-SPIN-1, hidden/partial/blocked top-out, restart and pause.

```sh
python3 .audit/run-gemini-4-neon-xhigh-audit.py --offline
```

[Runner](run-gemini-4-neon-xhigh-audit.py),
[engine](gemini-4-neon-xhigh-audit.mjs),
[browser](gemini-4-neon-xhigh-browser.cjs). `--engine-only` skips Chromium;
`--review` pauses for PNG inspection; `--record` refreshes evidence;
`--preview` supports shared preview. Final browser verification used installed
Playwright/Chromium after two shared-preview screenshot failures. No download
or implementation/server patch; only served accessors and RNG/RAF scheduling.
Final free port46738, browser/tab, owned server groups and random copies,
logs and screenshots were cleaned. Passing reproduces defects and conformance.

## Gemini 4 Neon high, Junie — November 29, 2026

The [independent GPT-6.1 Sol xhigh audit](gemini-4-neon-high-review.md)
scores `gemini-4-neon-high-junie` **8.85**: correctness9.5 / own tests8.0 /
code8.5 / simplicity9.0 / UX8.5. One minor: phone supporting panels are
clipped. Low's mini/reset/soft-entry findings and medium's PC/pause-to-soft
findings pass their equivalent reproductions here. Build and all16 unchanged
delivered tests pass. All109 earlier ranking entries remain unchanged.

The [evidence](gemini-4-neon-high-evidence.json) records verified own native
model/effort/session and review-thread identity,16 unchanged delivery hashes
(statistics excluded), fresh workflows, Node and desktop/390×844 Chromium
results, actual host keys/R, eight inspected screenshot hashes and cleanup.
Coverage includes28 states/48 ordered kick sequences/576 real rotations,
100 live bags, hold/ghost/drop, lock/reset/contact/ledge/retained/lower-row
clocks,20 gravity levels,60/144Hz remainders, normal/mini/full/B2B/combo/PC,
HD-SPIN-1, hidden/partial/blocked top-out, restart and pause. The diagnostic
raw soft flag bypasses the working controller; it is not a second finding.

```sh
python3 .audit/run-gemini-4-neon-high-audit.py --offline
```

[Runner](run-gemini-4-neon-high-audit.py),
[engine](gemini-4-neon-high-audit.mjs),
[browser](gemini-4-neon-high-browser.cjs). Final recording used
`--offline --record --review` with installed Playwright/Chromium and no
browser download. `--review` requires a terminal for PNG inspection;
`--engine-only` skips browsers. No source/server patch is needed; only the
served entry response gains accessors and RNG/RAF scheduling. Final free
port47406, browsers, owned server groups and all random copies/screenshots
were cleaned. Passing reproduces the phone defect as well as conformance.

## Gemini 4 Neon medium, Junie — November 29, 2026

The [independent GPT-6.1 Sol xhigh audit](gemini-4-neon-medium-review.md)
scores `gemini-4-neon-medium-junie` **8.25**: correctness8.5 / own tests7.0 /
code8.5 / simplicity9.0 / UX8.5. Three minors: missing PC bonus, Down-entry
burst through pause/resume, and clipped phone supporting panels. Low's mini
classifier and lower-descent reset findings are fixed; ordinary Down entry
also passes. Build and all13 unchanged delivered smoke tests pass.

The [evidence](gemini-4-neon-medium-evidence.json) records verified own native
model/effort/session,15 unchanged file hashes (statistics excluded), fresh
workflows, Node and desktop/390×844 served Chromium engines, real host keys/R,
six inspected baseline/controlled/overlay screenshots and cleanup. Coverage
includes28 states/48 kick lists/576 rotations,100 live bags, hold/ghost/drop,
lock clocks/reset renewal, gravity/levels, normal/mini/full/B2B/combo/PC,
HD-SPIN-1, hidden/partial/blocked top-out, restart and pause. All108 earlier
ranking entries remain unchanged.

```sh
python3 .audit/run-gemini-4-neon-medium-audit.py --offline --engine-only
```

[Runner](run-gemini-4-neon-medium-audit.py),
[engine](gemini-4-neon-medium-audit.mjs),
[browser](gemini-4-neon-medium-browser.cjs). This audit used host-required
shared preview with `--preview --review --record`; default full mode offers
installed Playwright and downloads nothing. Temporary source remains
unchanged except the restored server port literal; only emitted accessors,
RNG and frame scheduling are instrumented. Free port49158, owned tab,
server groups and all random copies were cleaned up. Passing reproduces
known defects as well as conforming behavior.

## Gemini 4 Neon low, Junie — November 29, 2026

The [independent GPT-6.1 Sol xhigh audit](gemini-4-neon-low-review.md) scores
`gemini-4-neon-low-junie` **7.75**: correctness7.5 / own tests6.5 / code8.5 /
simplicity9.0 / UX8.5. Five minors: mini-spin over-awards, missing PC bonuses,
soft-entry burst, exhausted lower-row reset budget and clipped phone panels.
The unchanged build and8 own smoke tests pass; both Chromium sizes play.

The [evidence](gemini-4-neon-low-evidence.json) records verified own native
model/effort/session,13 unchanged delivery hashes (statistics excluded),
workflow, Node and both served Chromium engine results, actual host aliases/R,
four inspected baseline/controlled shared screenshots and preservation.
Coverage includes28 states/48 kick lists/576 rotation outcomes,100 live bags,
hold/ghost/drop/clocks, gravity/levels, normal/full/mini/B2B/combo/PC,
HD-SPIN-1, hidden/partial/blocked top-out and reset. All107 prior scores stay.

```sh
python3 .audit/run-gemini-4-neon-low-audit.py --offline --engine-only
```

[Runner](run-gemini-4-neon-low-audit.py), [engine](gemini-4-neon-low-audit.mjs),
[browser](gemini-4-neon-low-browser.cjs). The host-required shared-preview path
`--preview --review --record` was executed; optional default full mode uses
installed standalone Playwright and is not claimed as executed. No downloads
or rule repairs. Free port43865, random temporary copies, owned tab and server
were cleaned. Passing reproduces defects as well as conforming behavior.
No generation, statistics/script edits, commit, push, PR or archival.

## GPT-6 Astra max — November 29, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt6-astra-max-review.md) scores
**9.10**: correctness9.5 / own tests8.5 / code9.0 / simplicity9.0 / UX9.0.
One grouped minor matches Astra xhigh: a spent lock clock/reset allowance
survives lower descent. Full reset15, contact partitioning, ordinary/blocked
soft-entry, canonical SRS, advanced scoring/PC/B2B, HD-SPIN-1, hidden lock-out
and five phone previews pass. All44 unchanged own tests pass.

The [evidence](gpt6-astra-max-evidence.json) records verified own native model,
effort, session and review link;22 unchanged delivery hashes (statistics
excluded); full workflow/Node and1280×800/390×844 Chromium results; actual
required keys/seven phone pointer buttons and four visually inspected shared
snapshots. Both browser engine contexts match Node:28 states,48 kick lists,
576 actual rotations,100 bags, hold/ghost/drop, clocks/descent/contact,
gravity/levels, scoring/spins/HD-SPIN-1 and top-out/restart. All106 earlier
entries and unrelated HungerG audit work remain preserved.

```sh
python3 .audit/run-gpt6-astra-max-audit.py --offline --engine-only
```

[Runner](run-gpt6-astra-max-audit.py), [engine](gpt6-astra-max-audit.mjs),
[browser](gpt6-astra-max-browser.cjs). The host-required shared-preview path
(`--preview --review --record`) and provided standalone installed-Playwright
path are documented in the review; only the former browser path was executed.
No downloads or rule repairs. Free41000–49999 ports, canonical random copies,
unchanged server, all copies/processes/logs and the owned preview tab cleaned.
Passing reproduces the minor as well as conforming behavior. No generation,
statistics edits, commit/push/PR or archival; parent lifecycle remains separate.

## HungerG default — November 24, 2026

The [independent GPT-6.1 Sol xhigh review](hungerg-default-review.md) scores
`hungerg-free-default` **7.05**: correctness5.0 / own tests7.5 / code9.0 /
simplicity8.5 / UX9.0. One SRS major and seven minors: travelling hard-drop
spin credit, landing clock, gravity remainder, initial/restart bag, partial
lock top-out, stale next previews and progressive phone panel growth.
The documented build/start workflow and unchanged27 own tests pass.

The [evidence](hungerg-default-evidence.json) records actual native model/
effort/session/turn, own review link,16 unchanged delivery hashes (statistics
excluded), full Node and desktop/390×844 results, and six inspected PNG hashes.
Coverage includes28 states,48 ordered kick lists,576 first-fitting outcomes,
100 helper bags/100 live chunks, hold/ghost/drop, lock/cap/descent/contact,
20-level gravity/60–144Hz, scoring/spins/PC/B2B/combo/HD-SPIN-1, hidden/partial/
blocked spawn/restart, real keys and seven phone pointer buttons. Baseline
uninstrumented play independently confirms progressive phone canvas growth.
All105 older score entries and protected orchestrator changes are preserved.

```sh
python3 .audit/run-hungerg-default-audit.py --offline
```

[Runner](run-hungerg-default-audit.py), [engine](hungerg-default-audit.mjs),
[browser](hungerg-default-browser.cjs). Supports `--engine-only`, intentional
`--record` and interactive `--review` for PNG inspection before deletion.
Installed Playwright/Chromium only; no downloads or implementation repairs.
Random copies and unchanged PORT-aware server on free41000–49999 ports;
all owned servers, browsers, copies, logs and PNGs cleaned. Passing reproduces
known defects as well as conforming paths. No generation, usage edits, commit,
push, PR or archival; parent lifecycle steps remain separate.

## GPT-6 Astra xhigh — November 19, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt6-astra-xhigh-review.md)
scores **9.10**: correctness9.5 / own tests8.5 / code9.0 / simplicity9.0 /
UX9.0. One grouped minor: spent lock clock/reset allowance survive lower
descent. Reset15, contact partitioning and ordinary/blocked browser soft-entry
pass; earlier high's blocked-entry burst is fixed. Canonical SRS, advanced
scoring/PC/B2B, hidden lock-out and all five phone previews pass.

The [evidence](gpt6-astra-xhigh-evidence.json) records actual own native
model/effort/session/turn and review-thread link,27 unchanged delivered
hashes including ignored diagnostics, locked build and28 unchanged own
passes. Node and served modules at1280×800/390×844 agree:28 states,48 kick
lists,576 actual rotations,100 bags, hold/ghost/drop, clocks/descent/contact,
gravity/levels, scoring/spins/HD-SPIN-1 and top-out/restart. Actual required
keys, pause/blur,60/144Hz callbacks, Pause/Space, phone buttons and R pass.
Four screenshots inspected before deletion; no horizontal overflow, square
previews, visible hold/next. All104 prior score entries and protected files
are unchanged.

```sh
python3 .audit/run-gpt6-astra-xhigh-audit.py --offline
```

[Runner](run-gpt6-astra-xhigh-audit.py),
[engine](gpt6-astra-xhigh-audit.mjs),
[browser](gpt6-astra-xhigh-browser.cjs). Supports `--engine-only`, `--review`
(interactive PNG inspection) and intentional `--record`. Installed
Playwright/Chromium only, no downloads. Auditor ports41000–49999; unchanged
PORT-aware server. All owned copies, logs, PNGs, servers and browsers removed.
Passing reproduces the confirmed minor as well as conformance. No generation,
accounting edits, commit/push/PR or archival; parent lifecycle remains separate.

## GPT-6 Astra medium / high — November 19, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt6-astra-medium-high-review.md)
reviews medium then high, scoring **7.00 / 8.90**. Category scores
(correctness/own tests/code/simplicity/UX): **7.0/5.5/7.0/8.5/8.5** and
**9.0/8.5/9.0/9.0/9.0**. Medium has six minors: B2B-PC bonus, travelling
hard-drop spin credit, soft-entry accumulator burst, grouped lower-row
budget/contact timing, hidden lock-out and hidden phone next. High has two:
grouped retained lower-row clock/budget, and blocked soft-entry time reuse.
High's normal Down entry correctly resets its clock; actual blocked Down,
ledge departure and a1ms frame reproduce the six-row burst.

The [evidence](gpt6-astra-medium-high-evidence.json) records verified own
native reviewer model/effort/session/turn and own-thread link,33 unchanged
file hashes (including high's ignored diagnostics), locked install/build
and unchanged9/22 own passes. Each has28 canonical states,48 ordered kick
lists,576 actual rotations,100 bags and identical Node/served-module probes
at1280×800 and390×844. Scoring/PC/spin/B2B/combo, clocks/reset/descent,
gravity/levels, hidden/partial lock, actual aliases/HD-SPIN-1, soft entry,
pause/blur,60/144Hz callbacks, clicked-Pause Space and R are covered.
All eight screenshots inspected before cleanup. Both fit viewport width;
medium hides the phone queue; high preserves square previews and all panels.
All102 earlier ranking entries and137 protected file hashes are unchanged.

```sh
python3 .audit/run-gpt6-astra-medium-high-audit.py --effort medium --offline
python3 .audit/run-gpt6-astra-medium-high-audit.py --effort high --offline
```

[Runner](run-gpt6-astra-medium-high-audit.py),
[engine](gpt6-astra-medium-high-audit.mjs),
[browser](gpt6-astra-medium-high-browser.cjs). Supports `--engine-only`,
`--review` (inspect PNGs before deletion) and intentional `--record`.
Installed Playwright/Chromium only, no downloads. Free41000–49999 ports;
only medium's temporary listen literal is adapted/restored. All owned
copies, logs, PNGs, server/browser groups are removed. Passing reproduces
known defects as well as conformance. No generation, accounting change,
commit/push/PR or archival; parent completion/lifecycle remain separate.

## GPT-6 Astra low — November 19, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt6-astra-low-review.md)
scores **7.00**: correctness7.5 / own tests4.5 / code7.0 / simplicity8.5 /
UX8.5. Five minors: missing perfect-clear bonuses, stale spin credit after
travelling hard drop, soft-entry accumulator burst, grouped lower-row reset/
contact timing, and missing wholly hidden lock-out. Standard geometry/SRS,
normal/mini/full/B2B/combo scoring, ordinary drop points and restart work.

The [evidence](gpt6-astra-low-evidence.json) records actual native reviewer
model/effort/session/turn and review-thread link, all12 unchanged delivery
hashes, locked install/build and unchanged7/7 own tests. Node and both served
Chromium sizes agree on28 states,48 kick lists,576 actual rotations,100 bags,
hold/ghost/drop, clocks/cap/descent/contact, levels/scoring/top-out. Exact
HD-SPIN-1 and real required keys, soft-entry, pause/blur, refresh and R are
covered. Four screenshots inspected: desktop scrolls vertically;390×844 fits
board/support/legend, with square previews and no horizontal overflow.
All101 earlier ranking entries and104 registry/pricing/statistics hashes
are preserved.

```sh
python3 .audit/run-gpt6-astra-low-audit.py --offline
```

[Runner](run-gpt6-astra-low-audit.py), [engine](gpt6-astra-low-audit.mjs),
[browser](gpt6-astra-low-browser.cjs). Supports `--engine-only`, `--review`,
intentional `--record`. Installed Playwright/Chromium only; no downloads.
Only the temporary hard-coded listen port is adapted/restored; free41000–49999
ports. Copies/logs/PNGs and owned browsers/servers are deleted. No generation,
accounting change, commit, push, PR or archival; parent review confirmation
and run-project lifecycle remain separate.

## GPT-6.2 Astra xhigh / max — November 19, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt62-astra-xhigh-max-review.md)
scores **xhigh8.70 / max9.10**, reviewed in that order. Category scores
(correctness/own tests/code/simplicity/UX): **9.0/7.5/9.0/9.0/9.0** and
**9.5/8.5/9.0/9.0/9.0**. Xhigh has two minors: reset15 loses its delay on
the next tick and clicked Sound captures Space. Max has one minor: immediate
reset15 lock. Both fix earlier hidden lock-out and retained lower-row state;
both preserve square preview cells, and max passes clicked-Sound Space.

The [evidence](gpt62-astra-xhigh-max-evidence.json) records actual reviewer
native model/effort/session/turn, all38 unchanged delivery hashes, locked
installs/builds and unchanged12/20 own passes. Each run has28 canonical
states,48 ordered kick lists,576 real rotations,100 bags and matching Node/
served-module results in desktop1280×800 and phone390×844 Chromium. Exact
HD-SPIN-1, normal/mini/full/PC1–4/B2B/combo, clocks/descent/contact, hidden/
partial locks, real keys, pause, phone buttons and R restart are covered.
Four gameplay PNGs and four held-O diagnostics inspected before deletion.
All99 earlier ranking entries and registry/pricing/statistics are unchanged.

```sh
python3 .audit/run-gpt62-astra-xhigh-max-audit.py --offline
```

[Runner](run-gpt62-astra-xhigh-max-audit.py),
[engine probes](gpt62-astra-xhigh-max-audit.mjs),
[browser probes](gpt62-astra-xhigh-max-browser.cjs). Supports `--effort`,
`--engine-only`, `--review` (inspect before deletion), intentional `--record`.
Installed Playwright/Chromium only, no downloads; free41000–49999 ports.
Both unchanged intended servers honor PORT; max serves dist/. All owned
processes and temporary copies/logs/screenshots are cleaned. No generation,
accounting update, commit, push, PR or archival. Parent completion verification
and isolated-project lifecycle steps remain outside this review.

## GPT-6.2 Astra medium / high — November 19, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt62-astra-medium-high-review.md)
scores **medium7.90 / high8.60**, reviewed in that order. Medium scores
correctness9.0 / own tests4.5 / code8.0 / simplicity9.5 / UX8.5; high scores
9.0 /7.0 /9.0 /9.0 /9.0. Each has two minors: medium retains lock timing and
spent resets after descent (including pre-contact landing time) and lacks
wholly hidden lock-out; high lacks hidden lock-out and mildly stretches
held previews. High passes the lower-row and contact-clock controls.

The [evidence](gpt62-astra-medium-high-evidence.json) records actual native
reviewer model/effort/session/turn, own T3 identifier, all26 unchanged file
hashes, locked installs/builds, unchanged6/11 own passes,28 canonical states,
48 ordered kick lists/576 real rotations and100 bags per run, scoring and
clock/boundary probes identical in Node and both Chromium sizes. Both runs
pass exact HD-SPIN-1, PC1–4/B2B/combo, real keys, pause, phone buttons and R.
Four final layout PNGs plus two held-O diagnostics were visually inspected.
All97 prior ranking entries and registry/pricing/statistics are preserved.

```sh
python3 .audit/run-gpt62-astra-medium-high-audit.py --offline
```

[Runner](run-gpt62-astra-medium-high-audit.py),
[engine probes](gpt62-astra-medium-high-audit.mjs),
[browser probes](gpt62-astra-medium-high-browser.cjs). Supports `--effort`,
`--engine-only`, `--review` (inspect before cleanup), intentional `--record`.
Installed Playwright/Chromium only, no downloads. Only disposable server port
literals change; free41000–49999 ports. All copies, PNGs, logs and owned
browser/server groups are deleted. No generation, accounting update, commit,
push, PR or archival. Automatic review rejected the optional own-thread-link
lookup; native identity is verified, and the parent can add the thread link
from its delegation record and perform later lifecycle steps.

## GPT-6.2 Astra low — November 18, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt62-astra-low-review.md)
scores **7.75**: correctness9.0 / own tests4.0 / code8.0 / simplicity9.5 /
UX8.0. Two grouped minors: retained lock timing/reset state after descent,
including landing-frame pre-contact time; absent wholly hidden lock-out.
The [evidence](gpt62-astra-low-evidence.json) records actual native reviewer
model/effort/session/thread, all12 unchanged delivery hashes, locked build,
unchanged5/5 own tests,28 states/48 ordered kick lists/576 real rotations,
100 actual bags, scoring/clock/boundary probes and identical served-module
results at desktop1280×800 and phone390×844. Both final screenshots inspected;
required keys, ghost, hold/five-next, game-over and R restart work. Exact
HD-SPIN-1 and PC1–4/B2B/combo scoring pass; reset15 grants its full500ms.
All96 old scored entries and registry/pricing/statistics are preserved.

```sh
python3 .audit/run-gpt62-astra-low-audit.py --offline
```

[Runner](run-gpt62-astra-low-audit.py), [engine fixtures](gpt62-astra-low-audit.mjs),
[browser fixtures](gpt62-astra-low-browser.cjs). Supports `--engine-only`,
`--review` (inspect PNGs before cleanup), and intentional `--record` refresh.
Uses installed Playwright/Chromium without downloads; only the temporary
server's port literal changes to a free41000–49999 port. All copies, PNGs,
logs and owned browser/server groups are removed; owned preview tab closed.
No generation rerun, accounting update, commit, push, PR or project archival.
Parent completion confirmation and archival remain lifecycle steps.

## GPT-6.2 Sol xhigh / max — November 18, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt62-sol-xhigh-max-review.md)
scores **xhigh8.50 / max6.60**, reviewed in that order. The
[evidence](gpt62-sol-xhigh-max-evidence.json) includes verified native reviewer
model/effort/session/thread, all27 delivery hashes, locked installs, explicit
builds, unchanged9/11 own passes,28 states/48 candidate lists/504 real native
rotations,100 bags each, clocks/scoring/boundaries and desktop/phone Chromium.
All four final layout screenshots were inspected. Xhigh has PC and fifteenth-
reset minors; max has a custom9x18 game, nonstandard scoring/gravity and lock
minor. Exact HD-SPIN-1 passes xhigh; max's native ridge T analogues lack spin
bonuses and are explicitly separate from the inexpressible10x20 fixtures.
All94 previous entries and earlier low/medium/high results remain identical.
Parent confirmation of the completed review and isolated-project archival
remain lifecycle steps. No delivered files or hosting declarations changed.

```sh
python3 .audit/run-gpt62-sol-xhigh-max-audit.py --offline
```

[Runner](run-gpt62-sol-xhigh-max-audit.py), [engine fixtures](gpt62-sol-xhigh-max-audit.mjs),
[browser fixtures](gpt62-sol-xhigh-max-browser.cjs). Supports `--effort`,
`--engine-only`, `--review` (PTY inspection) and intentional `--record` refresh.
Both copied servers honor PORT; no copied source adaptation. All copies,
logs, PNGs, owned browser/server groups and the preview tab are cleaned.
No use of8765, model rerun, commit, push or PR.

## GPT-6.2 Sol — November 17, 2026

The [independent GPT-6.1 Sol xhigh audit](gpt62-sol-review.md) scores
**low6.55 / medium8.50 / high6.50**, in requested low→medium→high order.
[Numeric evidence](gpt62-sol-evidence.json) includes all39 delivered hashes,
actual native reviewer model/effort/session/thread provenance, locked builds,
unchanged4/10/7 own passes,28 states/48 candidate lists/504 real rotations,
100 real bags per effort, clocks/scoring/boundaries, real keys and six inspected
Chromium screenshots. Low/high deliver custom polyominoes and cannot express
canonical spin fixtures; medium passes HD-SPIN-1. All91 previous entries stay
unchanged. Parent confirmation of completed review and run-project archival
remain lifecycle steps; generation facts do not affect scoring.

```sh
python3 .audit/run-gpt62-sol-audit.py --offline
```

[Runner](run-gpt62-sol-audit.py), [engine fixtures](gpt62-sol-audit.mjs),
[browser fixtures](gpt62-sol-browser.cjs). Options: `--effort`, `--engine-only`,
`--review` (PTY screenshot inspection); `--record` intentionally refreshes evidence.
Only copied low/medium port constants adapt; all copies, logs, PNGs and owned
server/browser groups are cleaned. No delivery edits, commit, push or PR.

## Hy4 Flash and Qwen4 Max — November 16

The [cohort review](nov16-review.md) and [numeric evidence](nov16-results.json)
cover all five imported runs, with native GPT-6.1 Sol xhigh subagent provenance.
Fresh isolated builds and own suites pass. Hy4 Flash none has a confirmed
CommonJS browser startup failure, with diagnostic engine results recorded
separately. Its [native token reconciliation](nov16-native-usage.json) preserves
the T3 partial flag. Shared fixtures, actual-key desktop/phone Chromium,
screenshots, source hashes, scores and completed parent verification/project archival are
recorded. The [additional reviewer probes](nov16-reviewer-extra.mjs) cover
failed actions, lower-row resets and none's frame/input state.

```sh
python3 .audit/run-nov16-audit.py --offline
```

## MiniMax M3.1 Flash — November12

The [independent Sol xhigh review](minimax-m31-flash-review.md) audits all five
completed efforts in requested order **max → xhigh → high → medium → low**:
**6.40/8.40/7.30/7.20/5.65**. All 81 historical entries and131 delivered files
are unchanged. Complete source/own-suite review, fresh locked builds, own
65/17/(24+7)/18 passes; low seed1:16 pass, seed4:15 pass/1 fail,28 states/48 ordered kick lists/576 actual rotations,
100 actual bags per effort, hold/ghost/drop, clocks/contact/cap/ledge/new-lowest,
spin/PC/B2B/combo/level, hidden/terminal/reset, real Chromium at1280×800 and
390×844, all ten screenshots inspected. Added probes earn no own-test credit.

```sh
python3 .audit/run-minimax-m31-flash-audit.py --offline
```

[Runner](run-minimax-m31-flash-audit.py), [engine fixtures](minimax-m31-flash-audit.mjs),
[browser fixtures](minimax-m31-flash-browser.cjs), [pinned engine outcomes](minimax-m31-flash-engine-results.json),
[numeric browser evidence and file hashes](minimax-m31-flash-evidence.json).
Options `--effort`, `--engine-only`, `--review` (interactive PTY). Only copied
max/xhigh server port constants change; all bodies/own assertions remain.
Copies/screenshots/logs and owned processes clean on handled exits. No new
model run, commit/push/PR or pricing invention. Settling completed threads is
blocked by T3's parent-auto/child-full-access runtime guard; parent handoff is
recorded in the review.

## Hy4 high — November 10

The [independent GPT-6.1 Sol xhigh review](hy4-review.md) scores `hy4-high`
**8/7/9/8.5/8.5=8.10**, four grouped minors: spin classification,
PC arithmetic, premature landing lock and above-buffer boundary handling.
All 80 historical scores and existing attempt/import work remain unchanged.
Every delivered file and own test was read; no transcript or delegation.

```sh
python3 .audit/run-hy4-audit.py --offline
```

The [runner](run-hy4-audit.py), [engine fixtures](hy4-audit.mjs) and
[Chromium checks](hy4-browser.cjs) use a disposable locked-install copy,
explicit build, 26 unchanged own passes, 28 states/48 ordered kicks/672 actual
comparisons,100 actual bags,independent ghosts/hold,lock/reset/cap/ledge/
new-lowest,gravity/cadence,spin/PC/B2B/combo/top-out/reset and actual keys/RAF/
preview geometry at 1280×800 and 390×844. HD-SPIN-1 travel scores 28 correctly;
zero-travel mini scores 400 rather than 100. All engine probes repeat in both
views; real keys reproduce each finding. Both screenshots were inspected.
All 18 delivered hashes remain unchanged. Only copied server's8321 constant
is adapted to PORT; own npm start/app bodies remain. `--offline`,
`--engine-only`, `--review` (interactive terminal for screenshot inspection).
Copies, evidence and owned server/browser groups are cleaned on handled exits.
Identity, effort, isolation were verified on import; no re-accounting or score
effect. No implementation/registry/pricing change, commit, push or PR.

## Audit specification and hard-drop reconciliation — November 4

[Audit specification](SPEC.md) rule **HD-SPIN-1** adopts the earlier ruling:
positive hard-drop travel cancels rotation credit, while zero-travel locking
preserves it. See the [consistency amendment](hard-drop-rule-review.md) for
all eleven tested implementations, fixtures, grouped findings and limits.
GLM-5.3 max changes **8.20→8.40**, GPT-6.1 Terra low **7.30→7.10**,
max **8.85→8.65**, ultra **8.65→8.45**. Other scores are unchanged.
The older dated cohort sections below describe their original audit dates
unless amended; the current registry/tables and this amendment govern.

## GPT-6.1 Sol (max) — November 3

The [Sol max review](gpt61-sol-max-review.md) scores `gpt-6.1-sol` max
**9/9/9/8.5/9 = 8.95**, repository rank 6/80. It was audited by the same
reviewer as the four earlier Sol efforts, Claude Opus 5.5 (high, fast mode
off), so that Sol does not grade itself; nothing was delegated. Two minors:
a new lowest row keeps exhausted lock time and spent resets, and Space on the
auto-focused Play again button restarts after top-out. Travelling-hard-drop
spin clearing is recorded but not deducted, following the
[agreement adjudication](auditor-agreement.md) and Sol high/xhigh. All 79
historical scores and evidence are unchanged.

```sh
python3 .audit/run-gpt61-sol-max-audit.py --offline
```

The [runner](run-gpt61-sol-max-audit.py), [engine fixtures](gpt61-sol-max-audit.mjs)
and [Chromium checks](gpt61-sol-max-browser.cjs) use one disposable locked-install
copy, explicit build, 42/42 unchanged own passes, 28 states/48 ordered kicks/
672 actual rotations, 100 bags, hold, ghosts (also as drawn), lock/reset/cap/
contact/ledge/new-lowest clocks, all-level gravity, real soft entry, full
scoring, buffer locks, terminal/reset and real-key/RAF/focus/geometry checks
at 1280×800 and 390×844. The delivered server honours `PORT`, so nothing in the
copy is adapted. 17 delivered hashes stay unchanged; `--archive` also
compares the 16 authored files with the archived workspace. Options:
`--offline`, `--engine-only`, `--review` and `--archive`. All copies, evidence,
servers and browsers are cleaned on every handled exit.

Generated with `batch gpt-6.1-sol max --instance codex` (no `--commit`), then
imported with `--allow-outside` after the 41 findings were reviewed (AGENTS.md
lookups, Codex skill docs and Playwright skill use, own test imports; recorded
as `isolation.review`). **3,386,983 tokens, 19m 10.942s, $1.1650764** at the
verified list price. See the review for exact IDs, usage, limits and validation.
No commit, push, PR or publication.

## Full GLM-5.3 MAX — November 3

The [independent Sol xhigh review](glm53-max-review.md) scores full
`opencode-go/glm-5.3` MAX now **8.5/7.5/9/8.5/8.5=8.40** under HD-SPIN-1.
Three minors remain: missing PC bonus, a discarded above-buffer cell and
phone clipping. The original audit placed it repository25/79, site21/72. All78 historical scores/
evidence remain unchanged. Complete delivered-source/own-test review;
no implementation transcript for grading or audit delegation.

```sh
python3 .audit/run-glm53-max-audit.py --offline
```

The [runner](run-glm53-max-audit.py), [engine fixtures](glm53-max-audit.mjs)
and [Chromium checks](glm53-max-browser.cjs) use disposable locked-install
copies, explicit build,24 unchanged own passes,28 states/48 ordered kicks/
672 actual rotations (zero differences),100 bags,hold/drop/ghost,precise
lock/reset/cap/contact/ledge/new-lowest clocks,full/mini/deep/downward spins,
B2B/combo/PC,gravity/cadence/real soft entry,hidden/partial/blocked/reset and
actual-key/RAF/geometry checks at1280×800/390×844. All engine assertions
repeat in both views; both screenshots inspected.19 delivered hashes stay
unchanged;18 authored files match archive. Only copied server's8321 listen
constant is adapted to PORT; own npm start/app bodies remain. Review records
this and local T3/cache/browser reproducibility dependencies explicitly.
`--offline`, `--engine-only`, `--review`; no retained-copy mode. All copies,
evidence/logs and owned server/browser groups clean on all handled exits.

Existing batch without --commit: only task README, exact prompt, MAX/full
access/title-generation-off,96 source locks maintained through generation,
clean isolation/overlap,cleanup/import/archive and settled thread. Full-model
pricing entry verified/reused, **4,906,530 tokens/32m7.063s/$2.25576186**;
[exact IDs, usage, limits and validation](glm53-max-review.md). No commit,
push, PR or publication; no other model run.

## Full GLM-5.3 low/high — November 2

The [independent Sol xhigh review](glm53-review.md) audits full
`opencode-go/glm-5.3`, OpenCode Go / T3 Code OpenCode. Scores in
correctness/tests/code/simplicity/UX order: **7/7.5/9/8.5/8.5=7.80** and
**5/7/9/8.5/8.5=6.90**. Low has six minors; high one SRS major/seven minors.
All 76 historical scores remain unchanged. Every delivered file/own test was
reviewed; generation metadata was separated from quality grading and no
implementation transcript was used for grading. No audit was delegated.

```sh
python3 .audit/run-glm53-audit.py --offline
```

The [runner](run-glm53-audit.py), [engine fixtures](glm53-audit.mjs) and
[Chromium checks](glm53-browser.cjs) build/test disposable locked-install
copies, then run both unchanged npm start commands via PORT. Low 11 own
cases/high 57 checks pass. Coverage: 28 states, 48 ordered kick lists, 672 actual
first-fitting outcomes each (recording 59 low ceiling/50 high shape/boundary
differences), 100 real bags, hold/drop/ghost, 500 ms/fifteen-reset/contact/ledge/
new-lowest clocks, full/mini/fourth/fifth kicks/B2B/combo/PC, gravity 1–20,
hidden/partial/blocked spawn/reset and 1280×800/390×844 actual-key/RAF/layout
checks. All engine assertions repeat in both browser views. Four screenshots
were inspected locally; no application page/asset failure. Every delivered
hash remains unchanged. Copies, evidence and owned browser/server groups
are cleaned on all exits, including corrected audit-fixture failures.
`--effort`, `--engine-only`, `--review` and optional offline cache match recent
runners; no retained-copy mode. No implementation/server/test repair.

The documented batch pipeline ran sequentially without --commit, fallback,
retry or isolation override: fresh task-only workspaces, exact fixed prompt,
full access, low/high variant, generateTitle:false, 94/95 source locks,
cleanup/import/archive, clean outside-access/overlap reports, settled threads.
[Exact projects/threads/sessions, spec SHA, times, measured usage, verified
full GLM pricing and limits](glm53-review.md#generation-pricing-and-isolation-non-scoring).
No workflow gap required a generation-doc change; no commits/push/PR/publish.

## Qwen3.8 Max xhigh — October 27

The [independent review](qwen38-max-xhigh-review.md) scores the new Alibaba
`qwen3.8-max-xhigh` via OpenCode Go / T3 Code OpenCode:
**7.5/7.5/9/8.5/8.5 = 8.00**. One grouped scoring major (missing full/mini
spins and PC, no-clear B2B break), two minors (hidden lock-out, phone support).
All 75 historical entries, including Max low/medium and Flash, are unchanged.
The earlier provider-funds failure remains excluded; no quality effect.
Every delivered file and own test was reviewed; no transcript was read.

```sh
python3 .audit/run-qwen38-max-xhigh-audit.py --offline
```

The [runner](run-qwen38-max-xhigh-audit.py) performs locked install, explicit
build, **17 unchanged own passes**, [engine assertions](qwen38-max-xhigh-audit.mjs)
and [1280×800/390×844 Chromium checks](qwen38-max-xhigh-browser.cjs) in a
random disposable root. Coverage includes 28 states/48 ordered kicks,
672 independent rotations,100 actual bags,hold/retrieval,seven independent
ghosts/exact drops,500 ms/fifteen-reset/new-lowest/ledge clocks,gravity at
all20 levels,full/mini including downward credit,B2B/combo/PC,legal hidden/
partial paths,blocked spawn/restart,real keys/RAF and exact phone geometry.
All engine assertions repeat in Chromium; real keys reproduce each finding.
Three complete previews meet the task. Both screenshots were inspected.

Own **unmodified npm start command**; only the copied hard-coded8321
constant changes to honor PORT on free41000–49999. No application body
changes. Installed Playwright/Chromium is reused without download.
`--offline`, `--engine-only` and `--review` match recent runners; no retained
copy/artifact option. Copies/evidence and owned server/browser groups are
cleaned on success/failure/interruption, including the initial B2B-fixture
failure. The owned blank preview tab was closed. Work stayed on main,
without implementation/scripts/tests/registry/pricing edits or commits.

## Qwen3.8 Flash — October 27

The [review](qwen38-flash-review.md) independently audits the first Alibaba
`qwen3.8-flash-{low,medium,xhigh}` runs via OpenCode Go / T3 Code OpenCode.
Scores in correctness/tests/code/simplicity/UX order:
**7.5/7.5/9/8.5/8.5=8.00**, **6/7/9/8.5/8.5=7.30**,
**7/8/9/8.5/8.5=7.90**. Every delivered file and own test was reviewed;
exact fixtures, arithmetic, coverage, browser measurements and limits are
recorded. Medium's foreground-server interruption and xhigh's saved own
truncated web fetch are context only. All 72 historical entries, including
Qwen Max low/medium 7.80/7.65, remain unchanged. No transcript was read.

```sh
python3 .audit/run-qwen38-flash-audit.py --offline
```

The [runner](run-qwen38-flash-audit.py) performs locked install, explicit
build, unchanged own tests (**20/17/37 passes**),
[engine probes](qwen38-flash-audit.mjs) and
[1280×800/390×844 Chromium checks](qwen38-flash-browser.cjs) in one random
disposable root. All build/test/start. Coverage includes 28 canonical states,
48 real candidate lists,672 independent actual rotation outcomes per run,
100 actual bags, held retrieval/orientation, seven independent obstructed
ghosts/exact drop points/cells, precise lock/reset/cap/contact/ledge clocks,
full/mini/B2B/combo/PC/level variants, hidden/partial legal paths, restart,
every real required key, held-key/blur behavior and exact phone bounds.
All engine assertions repeat against served modules; real keys/RAF also
reproduce the scoring, I-kick, soft, hidden and restart findings.

Each original **npm start** command is used. All three servers ignore PORT;
only their copied 8321 constant changes to honor a free 41000–49999 port.
Omit `--offline` for uncached packages; `--effort` selects one run;
`--engine-only` explicitly skips browsers; `--review` permits evidence
inspection before deletion. No retained-copy/artifact option. Installed
Playwright/Chromium is reused without download. Copies, logs/screenshots
and owned server/browser groups are cleaned on success/failure/interruption,
including the initial fixture-error path. All six screenshots were inspected
and deleted. No implementation, scripts/tests, registry/pricing or old score
changed; work stayed on main without commit/stash/reset/revert/push.

## Auditor agreement check — October 27

The [agreement record](auditor-agreement.md) compares blind Claude Opus 5.5
(high) audits of eight runs with Sol's scores (mean absolute weighted
difference 0.78) and adjudicates every finding only one auditor reported.
After adjudication Sol's correctness was right on five runs and 0.5 too high
on three; the blind audit missed seven real defects. Three open rules (gravity
floor, spawn position, held-key hard drop) are listed for a decision. No
score changed. Blind reports, scores and probes are in
[`auditor-agreement/`](auditor-agreement/opus-blind-round-2-report.md).

## Pre-isolation runs isolation review — October 27

The [review](pre-isolation-runs-review.md) scans the six site runs that
predate isolated workspaces (Beam, Cat-jam, Gemini-4, Nemotron, Space-bunny
and the original Opus 5.5 medium) with `benchmark.py isolation` and reads
every flagged call in full. Only the original Opus medium run was exposed to
other runs' results. Gemini-4 read sibling copies of the task prompt because
its own folder had no README; Beam and Space-bunny only listed (or tried to
list) the parent folder. No score changed.

## Claude Opus 5.5 medium isolated rerun — October 27

The [review](opus55-medium-rerun-review.md) independently audits
`claude-opus-5-5-medium` with the existing rubric and original/low/high/xhigh
Opus calibration. Scores are **8.5/7.5/9/8.5/8.5 = 8.40**, three minors:
missing PC bonuses, a sixteen-row soft-entry jump and clipped phone support.
It records every delivered file/own-test review, exact fixtures, coverage,
browser evidence, limits and supplied isolation facts. All 71 historical
entries are unchanged; **Claude Opus 5.5 (medium, original)** stays **9.05**.
No benchmark transcript or T3 thread-reading tool was used.

**Round 2 independently confirms all five scores and all three minor
findings.** Added 672 actual first-fitting SRS comparisons, all four
full/mini T facings, nonadjacent-row compaction, level-scaled scoring,
pause/soft-release clocks and real held-key/direction/blur/pause checks.
Node and both Chromium sizes pass; audit coverage adds no own-test credit.
The original score, all 71 historical entries and this run's rank16 stay unchanged.

```sh
python3 .audit/run-opus55-medium-rerun-audit.py --offline
```

The [runner](run-opus55-medium-rerun-audit.py) performs locked install,
explicit build, unchanged own tests (**13/13**), [engine assertions](opus55-medium-rerun-audit.mjs)
and [1280×800/390×844 Chromium checks](opus55-medium-rerun-browser.cjs) in
one random disposable root. Omit `--offline` if packages are uncached;
`--engine-only` explicitly skips browsers; `--review` waits for local
evidence inspection, then deletes it. No retained-copy/artifact option.

Coverage includes28 states/48 ordered kicks, concrete wall/floor outcomes,
100 actual bags, hold/retrieval/orientation, seven independent obstructed
ghosts/drop points/cells, precise delay/reset/cap/landing/ordinary and
exhausted ledges, full/mini/B2B/combo/PC scoring, gravity/refresh/soft entry,
legal hidden/partial locks, terminal/reset/pause, real required keys/R,
complete preview painting and exact phone bounds. All engine findings repeat
against served Chromium modules; real Space/Down/RAF reproduce PC/soft entry.

Own **unmodified npm start/server** honors PORT; only free41000–49999 ports
are used. Installed Playwright/Chromium is reused without download. Copies,
logs/screenshots and owned process/browser groups are cleaned on success,
failure and handled interruption, including initial exploratory failures.
No run implementation, scripts/tests, registry/pricing or earlier score changed.

## GPT-6.1 Terra — six efforts, October 26

The [review](gpt61-terra-review.md) independently scores the first
`gpt-6.1-terra-{low,medium,high,xhigh,max,ultra}` runs with the unchanged
rubric and GPT-5.6 Terra/GPT-6.1 Sol calibration. It records every criterion,
weighted arithmetic, exact fixtures, own-suite gaps, browser measurements,
limits and supplied isolation/multi-agent facts. All 65 historical entries
are unchanged. No implementation transcript or T3 thread-reading tool was used.

```sh
python3 .audit/run-gpt61-terra-audit.py --offline
```

The [runner](run-gpt61-terra-audit.py) installs locked dependencies, builds,
runs unchanged own workflows, [engine assertions](gpt61-terra-audit.mjs),
then [desktop/390×844 Chromium checks](gpt61-terra-browser.cjs) in random
disposable copies. All six build/test/start; own suites are nine/twelve
smoke assertions and 8/7/10/8 cases. Passing asserts exact defective and
conforming outcomes. Tokens, effort, ultra's three tested-agent subagents
and xhigh/max's recorded isolation findings have no scoring effect.

Coverage includes 28 canonical states/48 ordered kicks, actual T/I wall/
floor kicks, 100 actual bags per run, hold/retrieval/orientation/restart bag,
seven independent obstructed ghosts/points/cells, precise delay/reset/cap/
landing/ordinary and exhausted ledges, full/mini/B2B/combo/PC scoring,
manual-spin cancellation, gravity/refresh/soft transition, legal hidden/
partial locks, terminal engine/UI guards and real R. Every engine finding
repeats against served Chromium modules; actual RAF/keys additionally
reproduce timing and hidden paths. Preview painting/aspect, complete phone
fit and clicked-Pause Space handling have exact assertions.

All six own servers ignore PORT and hard-code 8321. As in earlier runners,
only that copied listen literal changes; each unmodified npm start command,
bundling, routes, MIME and app body stay intact. Only free 41000–49999 ports
are used. Installed Playwright/Chromium is reused without downloads.
`--effort` selects a run; `--engine-only` skips browsers; `--review` waits
for Enter to inspect evidence inside the disposable root, then deletes it.
No retained-copy option. All copies/logs/screenshots and owned browser/
server groups are cleaned on success, failure and handled interruption.

## Beam efforts and MiMo-V2.6-Flash — October 26

The [Beam effort review](beam-efforts-review.md) scores `beam-free-low`
and `beam-free-medium`; the [MiMo review](mimo-v26-flash-review.md) scores
the first `mimo-v2.6-flash-default`. Both retain the rubric/calibration,
five criteria, weighted arithmetic, exact fixtures, own-suite coverage and
supplied no-outside-access facts. Old `beam` stays **5.60**; all 62 earlier
entries are unchanged. No implementation transcript was read.

```sh
python3 .audit/run-beam-mimo-audit.py --offline
```

The [runner](run-beam-mimo-audit.py) performs locked installs, explicit
builds, unchanged own suites, [engine assertions](beam-mimo-audit.mjs)
and [desktop/390×844 Chromium assertions](beam-mimo-browser.cjs) in random
disposable copies. All build/test; low only prints `ok` with zero assertions,
medium runs four assertions, MiMo reports 76. Medium's CommonJS entry fails
with `exports is not defined`; headless/browser engine diagnostics are
explicitly separate from delivery. Low and MiMo start; low R leaves RAF
stopped. Passing asserts exact defects as well as conformance.

Coverage includes canonical states/kicks, bags, hold, independent obstructed
ghosts/drop points/cells, normal/spin/B2B/combo/PC scoring, gravity/levels,
lock/reset/cap/ledge, replacement clocks, public hidden locks, real keys/R
and exact canvas/phone clipping. MiMo passes all 28 states/48 actual ordered
transitions and 100 actual bags; its real RAF reproduces the 17-row soft jump.
Low's 13 and medium's six noncanonical states are pinned. Browser evidence
and limitations are in the records and [browser results](browser-results.md).

Omit `--offline` for uncached dependencies; `--effort low|medium|mimo`
selects one run; `--engine-only` skips browsers. Each declared **npm start**
workflow is used; only copied hard-coded port literals change for Beam,
while MiMo honors PORT unchanged. Only free **41000–49999** ports are used.
Installed Playwright/Chromium are reused without downloads. Logs/screenshots
stay inside the disposable root and are removed with copies and owned
servers/browsers on success/failure/interruption. No retained-copy option.

## Claude Opus 5.5 efforts — October 26

The [Opus effort review](opus55-efforts-review.md) independently audits
`claude-opus-5-5-{low,high,xhigh}` with the existing rubric and calibration.
It records all five criteria/weighted arithmetic, exact fixtures, own-test
coverage, Chromium geometry and supplied no-outside-access facts. The
existing medium `opus-5.5` stays **9.05**; every historical score is unchanged.

```sh
python3 .audit/run-opus55-efforts-audit.py --offline
```

The [runner](run-opus55-efforts-audit.py) performs locked installs, explicit
builds and unchanged own suites in random disposable copies, then runs
[engine assertions](opus55-efforts-audit.mjs) and
[desktop/390×844 Chromium assertions](opus55-efforts-browser.cjs). All three
build/test/start; own suites pass **11/12/16** deterministic cases. Passing
asserts exact recorded defective outcomes as well as conforming paths.

Coverage includes 28 canonical states/48 ordered transitions, actual T/I
wall/floor kicks, 100 actual bags, held retrieval/orientation, seven
independently obstructed ghosts/exact drop points/cells, ordinary lock/reset/
ledge paths, full/mini/B2B/combo/PC scoring, gravity/levels, soft transitions,
held replacement phase, legal hidden/partial locks and terminal reset.
Browser checks repeat the engine suite against served modules, every real
required key and R, seven actual ghost drawings, complete proportional
previews and exact phone clipping. Unchanged RAF reproduces low/high's
sixteen-row soft jump, all three's premature landing-frame lock, high/xhigh's
fifteenth-reset lock and low's exhausted-ledge stale clock.

All servers use **unmodified `npm start` with PORT** on free 41000–49999
ports. No application/server source changes are needed. Omit `--offline`
when dependencies are not cached; `--engine-only`, `--effort` and an
outside-checkout `--artifacts-dir` are supported. Installed Playwright and
Chromium are reused without downloads. Browsers/server groups/copies are
cleaned on success/failure; retained evidence is optional. Physical touch,
HiDPI hardware, native OS repeat and other browsers remain unverified.

## GPT-5.6 Terra and Qwen3.8 Max — October 25

The [Terra review](gpt56-terra-review.md) covers low/medium/high/xhigh/max;
the [Qwen Max review](qwen38-max-review.md) covers low/medium. Both use the
existing rubric and calibration, recording every confirmed finding, own-test
coverage, exact desktop/phone measurements and supplied isolation facts.
Qwen's unfinished xhigh is excluded. Terra max’s [unasked external
actions](gpt56-terra-max-external-actions.md) are documented without a score
penalty. Historical scores stay unchanged; the original four-run audit
reran the complete existing Sol runner as a calibration check.

```sh
python3 .audit/run-gpt56-terra-audit.py --offline
python3 .audit/run-qwen38-max-audit.py --offline
```

The [Terra runner](run-gpt56-terra-audit.py) and
[Qwen runner](run-qwen38-max-audit.py) rebuild and execute unchanged own
workflows in random disposable copies, then run
[Terra engine probes](gpt56-terra-audit.mjs),
[Qwen engine probes](qwen38-max-audit.mjs),
[Terra Chromium assertions](gpt56-terra-browser.cjs) and
[Qwen Chromium assertions](qwen38-max-browser.cjs). The canonical oracle,
fixtures and browser utility are shared; each adapter calls its own run.
All seven build/test/start, although Terra medium's smoke never executes logic.
The one Terra command audits all five efforts; the shared Qwen runner also
still passes after the extension. Max has 17 own smoke assertions and five
confirmed minor findings, scoring 7.60.

Coverage includes all 28 states/48 ordered transitions, actual wall/floor
kicks, 100 engine bags, hold, seven independently obstructed ghosts/drop
points/cells, exact lock/reset/cap/ledge probes, normal/full/mini/B2B/combo/PC
variants, gravity curve/levels, soft timing, legal hidden/partial lock-out,
blocked spawn/reset, every real required key and unchanged 60/144 Hz frame
callbacks. Browser assertions reproduce overlay, clipped/blank preview and
phone-state findings. Max adds landing-frame partition assertions, all seven
command-button/New game clicks, complete preview painting and exact phone
next-canvas scaling (cell aspect 0.702647). Passing asserts defects as well
as conforming paths.

Omit `--offline` when dependencies are not cached. `--engine-only`,
`--effort` and outside-checkout `--artifacts-dir` options are supported.
Installed Playwright/Chromium is reused, without another browser download.
Only temporary hard-coded port literals change; routes/MIME/app logic stay
unchanged. Servers use free 41000–49999 ports; processes, browsers and
copies are cleaned on exit. Physical touch and other browsers remain unverified.

## DeepSeek V4.1 Flash 1017 (low, high, max)

[`deepseek-v41-review.md`](deepseek-v41-review.md) records the independent
2026-10-24 audits of `deepseek-v4.1-flash-{low,high,max}`: exact findings,
score rationale, own-test gaps, desktop/phone measurements and the supplied
same-thread background-log exemption (commit 715a85e). The predecessor
`deepseek-pi` remains 7.30 under its historical audit.

```sh
python3 .audit/run-deepseek-v41-audit.py --offline
```

The default command installs/builds/tests all three in random disposable
copies, runs [`deepseek-v41-audit.mjs`](deepseek-v41-audit.mjs), then executes
the 1280×800 and 390×844 Chromium assertions in
[`deepseek-v41-browser.cjs`](deepseek-v41-browser.cjs). Omit `--offline`
when locked npm dependencies are not cached. All supplied servers accept
`PORT`; no application/server code is changed. Only free ports 41000–49999
are used. Named browsers, server groups and copies are cleaned on exit.
Max's browser build runs explicitly in addition to its test-graph compile.

The probes assert 28 canonical states, every CW/CCW kick table and actual
kicks (including high's eight I-table mismatches), ten seeded engine bags,
hold/queue, seven obstructed ghosts/drops, exact grounded timing/reset cap,
ledge mid-air safety, normal/full/mini/B2B/combo/PC variants, gravity curve/
levels, soft transitions, blocked spawn and restart. Low/high have legal
public-action hidden lock-outs; max rejects above-top cells, so a legal
ceiling-kick fixture reproduces that buffer limitation instead. Browser
checks exercise every required key at both sizes, real R, exact fitting
geometry, high's reachable below-fold panels and actual 60/144 Hz callbacks.
Passing asserts recorded defects as well as conformance, not bug freedom.

`--engine-only` explicitly skips browsers; `--effort` selects one run.
CLI/config and outside-checkout `--artifacts-dir` overrides match the recent
audits. Own suites pass 16/24/19 deterministic cases; no own-test flakiness
was found. Physical touch and other browser engines remain unverified.

## GLM-5.3-Flash (low, high, max)

[`glm-review.md`](glm-review.md) records the independent 2026-10-24 audits,
scores, exact defects, own-test limits and supplied generation/isolation facts
for `glm-5.3-flash-free-{low,high,max}`. High's excluded notification turn
changed no files; the audited implementation is turn 1.

```sh
python3 .audit/run-glm-audit.py --offline
```

The default command installs/builds/tests all three in random disposable
copies, runs [`glm-audit.mjs`](glm-audit.mjs), then the desktop/390×844
Chromium assertions in [`glm-browser.cjs`](glm-browser.cjs). Omit `--offline`
when npm dependencies are not cached. Max's unchanged own suite uses declared
LCG seed 1; the probe independently asserts the reproducible seed-16 failure
of its assumption that the next random piece cannot be I. Initial unseeded
workflows passed. That own-test limitation affects tests, not correctness.

The probes cover all 28 canonical states, kick tables and actual kicks, ten
actual seeded bags, hold/ghost/drop geometry, lock boundary/reset cap/ledge,
normal/full/mini/B2B/combo/PC scoring, gravity/levels/soft timing, hidden lock-out,
blocked spawn and restart. Browser checks use every required key and real R,
exact phone geometry, low's actual 120 Hz callback and overlapping/clipped
previews. Passing asserts recorded defects as well as conformance.

`--engine-only` explicitly skips browsers; `--effort` selects one run.
CLI/config and outside-checkout `--artifacts-dir` overrides match the recent
audits. Only ports 41000–49999 are used; low/high port constants change only
in temporary server copies, preserving routes/MIME. Named browsers, server
groups and copies are cleaned on success/failure. No run source is changed;
low's tracked pre-existing `build/tests` remains untouched.

[`deepseek-session-analysis.md`](deepseek-session-analysis.md) documents the
two-message implementation cutoff, the excluded user-wait interval, and the
README-only third phase with exact read-only SQLite reproduction queries.

## Engine probes

Build all implementations, then run the common probe from the repository root:

```sh
for project in deepseek-pi luna-codex luna-omp luna-pi sol-codex sol-omp; do
  (cd "$project" && npm test)
done

node .audit/common-audit.mjs
```

The probe checks all 28 canonical SRS piece/orientation coordinate sets,
reproduces the two ledge lock-delay findings, and confirms Luna PI's
level-dependent combo-scoring defect. It asserts the exact audited result, so
it will fail if an implementation changes without the ranking being reviewed.

## Ranking validation

```sh
node .audit/verify-ranking.mjs
git diff --check
```

The validator recomputes every weighted score, verifies the 0–10 half-point scale, checks local Markdown links, and detects malformed table rows.

## Browser audit

[`browser-results.md`](browser-results.md) records the viewport measurements, console results, control sequence, and the Luna Codex overlay probe. The browser pass used the Playwright CLI with Chromium and each implementation's intended `npm start` server.

[`luna-pi-review.md`](luna-pi-review.md) records the new implementation's
source, test, engine-probe, session-isolation, and browser evidence.

## October T3 Code/OpenCode imports

[`october-review.md`](october-review.md) covers Beam, Cat-jam, Gemini-4,
Nemotron, and Space-bunny, imported on 2026-10-20. It includes exact source
directories, T3/OpenCode session IDs, main-agent usage/timing, the scoring
deductions, test limitations, and desktop/mobile browser evidence.

Rebuild and test these five in fresh temporary copies, then run their probes:

```sh
python3 .audit/run-october-audit.py --offline
```

Omit `--offline` if dependencies are not cached. The runner executes every
declared `npm test`, creates a separate temporary CommonJS compile for
Nemotron's engine probes, and runs [`october-audit.mjs`](october-audit.mjs).
The original browser build remains unchanged. A successful probe run confirms
the recorded defects still reproduce; it does not certify a bug-free game.

[`october-browser.cjs`](october-browser.cjs) is the reusable Playwright CLI
snippet for fresh navigation, control input, asset failures, measurements,
and screenshots. See the October record for its invocation and server ports.
No new implementation source was changed to fix an audit finding.

The benchmark CLI also collects these five runs from T3's read-only SQLite
database and generates their `STATISTICS.md` files and README results rows:

```sh
T3_HOME=/Users/david/.t3 python3 scripts/benchmark.py refresh beam
T3_HOME=/Users/david/.t3 python3 scripts/benchmark.py verify beam
```

Whole-turn main-agent tokens, timing, and the recorded reasoning variant are
verified. Overhead, combined usage, cost, and normalized tool-call counts stay
explicitly unverified until their accounting is established.

## October 23 additions

[`oct23-review.md`](oct23-review.md) reviews Opus 5.5 and Muse Spark 1.3
(medium), including the Muse child/parent split and direct evidence that the
child read Gemini-4's source/tests. The completed folders are `opus-5.5` and
`muse-spark-1.3-medium`. Opus's original `opus5.5` implementation folder was
renamed to `opus-5.5`, replacing the README-only placeholder; it is one run.

```sh
python3 .audit/run-oct23-audit.py --offline
T3_HOME=/Users/david/.t3 python3 scripts/benchmark.py verify opus-5.5
T3_HOME=/Users/david/.t3 python3 scripts/benchmark.py verify muse-spark-1.3-medium
```

The fresh-copy runner executes both declared test suites and
[`oct23-audit.mjs`](oct23-audit.mjs). Browser checks reuse the common CLI
snippet. Opus's medium effort is verified against its SDK request log;
Muse's medium child is isolated from the xhigh parent, whose recorded usage
is preserved separately without claiming complete overhead accounting.

The tested keyboard sequence was:

```text
ArrowLeft, ArrowRight, ArrowUp, X, Z, Control, ArrowDown, Space, C
```

Desktop checks used 1280×800; narrow-layout checks used 390×844. Screenshots were reviewed during the audit but are not committed because they contain nondeterministic falling-piece positions and add binary churn without improving reproducibility.

## Claude Haiku 5.5 (low, medium, high, xhigh and max)

[`haiku-review.md`](haiku-review.md) records the 2026-10-24 audits of all five
independent efforts using the same rubric, scoring profile and viewports.
The low/medium addition records both B2B perfect-clear under-awards, both soft
transitions, medium's unsafe hidden locks (including the real-key TypeError),
phone sidebar clipping, own-test rationale and supplied clean isolation facts.
The existing high/xhigh/max findings, scores and assertions are preserved.

```sh
python3 .audit/run-haiku-audit.py --offline
```

The default command installs/builds/tests **all five** in random disposable
copies, runs [`haiku-audit.mjs`](haiku-audit.mjs) and the desktop/390×844
Chromium pass in [`haiku-browser.cjs`](haiku-browser.cjs). Omit `--offline`
if npm packages are not cached. Browsers now run by default; `--browser`
remains compatible, while `--engine-only` explicitly skips them. `--effort`
selects one run. CLI/config and outside-checkout `--artifacts-dir` overrides
match recent audit runners. The runner discovers installed Chromium when
no explicit launch config is supplied.

The low/medium probes cover 28 canonical states, every CW/CCW kick table,
actual T/I kicks, 100 seeded bags, hold/queue, seven obstructed ghosts/drops,
exact lock boundary/reset cap/ledge safety, normal/full/mini/B2B/combo/PC
scores, gravity curve/levels, soft timing, hidden locks, blocked spawn and
restart. Real required keys/R work at both sizes; the unchanged 60/144 Hz
callbacks agree at levels 1/10/15. Medium's known hidden-lock TypeError is
explicitly required in a separate fixture, not ignored as browser noise.
Passing asserts the documented outcomes, including defects, not bug freedom.

Servers use only free ports **41000–49999**. Low, medium and max's hard-coded
port literals change only in disposable server copies; routing, MIME and
application code stay unchanged. Named browsers, process groups and copies
are cleaned on success/failure. Outside-checkout artifacts can be retained
for visual inspection and then deleted. No implementation files or generated
build output are changed in the original run folders.

## Claude Sonnet 5.5 (low, medium, high and xhigh)

[`sonnet-review.md`](sonnet-review.md) records the independent 2026-10-24
audits using the same rubric, fixed deductions, scoring profile and viewports.
It includes every confirmed scoring/timing/hidden-lock-out/layout finding,
own-test coverage and score rationale, and the supplied isolation facts:
low's `../dist/game.js` scan hit is an internal test import false positive;
the other three have no outside access, T3 calls or benchmark lookups.

```sh
python3 .audit/run-sonnet-audit.py --offline
```

This command installs/builds/tests **all four** in fresh disposable copies
and runs [`sonnet-audit.mjs`](sonnet-audit.mjs) plus the desktop/390×844
Chromium pass in [`sonnet-browser.cjs`](sonnet-browser.cjs). Omit `--offline`
if npm dependencies are not cached. Unlike the earlier runners, browser
checks run by default; `--engine-only` explicitly skips them. The CLI defaults
to an installed `playwright-cli` or the local Playwright skill wrapper, and
reuses a locally installed Chromium. `--playwright-cli` and
`--playwright-config` override these choices. `--artifacts-dir` can retain
JSON/screenshots outside the checkout for visual review.

The probes assert all 28 canonical states, both kick directions, bags, hold,
ghost, lock delay/reset cap/ledge safety, gravity/levels, advanced scoring,
hidden lock-out and restart, including the exact recorded defective outcomes.
The browser forwards real commands to observe all required keys, repeats the
soft-drop timer probe through ArrowDown, exercises R after blocked spawn and
asserts measured phone widths/sidebar clipping or xhigh's fitting layout.
Servers use only free ports 41000–49999. Medium's hard-coded port is changed
only in its temporary server copy. Named browsers, server groups and copies
are cleaned on completion/failure; no run implementation is changed.

## Gemini 4 Argon (high)

[`gemini-high-review.md`](gemini-high-review.md) records the independent
2026-10-24 audit of `gemini-4-argon-contributor-high`, using the same rubric,
severity deductions, scoring profile and desktop/phone viewports. It includes
the missing perfect-clear bonus, clipped supporting panels, own-test rationale,
and supplied second-attempt/failed-launch/isolation context without score effects.

```sh
python3 .audit/run-gemini-high-audit.py --offline
```

The runner installs/builds/tests in a disposable copy and runs
[`gemini-high-audit.mjs`](gemini-high-audit.mjs) plus the default desktop and
390×844 Chromium pass in [`gemini-high-browser.cjs`](gemini-high-browser.cjs).
Omit `--offline` if dependencies are not cached. `--engine-only` explicitly
skips browsers; `--playwright-cli`, `--playwright-config` and an outside-checkout
`--artifacts-dir` work as in the Sonnet runner. The unchanged supplied server
uses `PORT` on a free port in 41000–49999. Named browser sessions, server groups
and copies are cleaned on success/failure.

Assertions cover all 28 SRS states, both kick directions, bags, hold/ghost,
lock timing/reset cap/ledge safety, normal/full/mini/B2B/combo/perfect-clear
scoring, gravity/levels, public-action hidden lock-out, blocked spawn and
restart. Browser assertions exercise every required binding, repeated soft
keydowns, active/game-over overlays, real R and exact phone sidebar clipping.
The 800 ms/Down/1 ms probe confirms one row/point without the recent cohorts'
soft-drop timer jump. Passing asserts documented findings, including defects;
it is not a claim of exhaustive correctness.

## Muse Spark 1.3 contributor (minimal, low, medium, high, xhigh)

[`muse-review.md`](muse-review.md) records the independent 2026-10-24 audits
of `muse-spark-1.3-contributor-{minimal,low,medium,high,xhigh}`. Contributor
medium is **from scratch**; the distinct reference-assisted
`muse-spark-1.3-medium` remains 8.40 under its October 23 audit. Both registry
labels are preserved. The record includes every confirmed engine/input/layout
finding, own-test rationale, exact session mappings and supplied isolation
facts without score effects.

```sh
python3 .audit/run-muse-audit.py --offline
```

The default command installs/builds/tests all five in fresh random temporary
copies, runs [`muse-audit.mjs`](muse-audit.mjs), then the desktop/390×844
Chromium assertions in [`muse-browser.cjs`](muse-browser.cjs). Omit `--offline`
when npm packages are not cached. `--engine-only` explicitly skips browser
findings; `--effort` selects one effort for diagnostics. Browser CLI/config
and outside-checkout `--artifacts-dir` overrides match the Sonnet/Gemini
runners. Supplied servers use only free ports 41000–49999; hard-coded port
constants change only in disposable server copies. Named browsers, server
process groups and copies are cleaned on success/failure.

Assertions cover 28 canonical states, both kick directions and low's actual
wrong-kick outcome, ten seeded actual bags, hold/queue/ghost/drop geometry,
lock boundary/reset behavior/ledge safety, normal/full/mini/B2B/combo/PC
scoring, gravity/levels, soft timing, hidden lock-out, blocked spawn and R.
Browser assertions exercise the actual required keys, exact phone geometry,
high's unscored immediate Down row, low's overpainted legend, medium-from-
scratch's clipped I previews and xhigh's overlay lifecycle. A passing run
confirms the recorded outcomes, including defects, rather than certifying
bug-free implementations. No run implementation or registry data is changed.

## GPT-6 Luna (low, medium, high, xhigh, max)

[`gpt6-luna-review.md`](gpt6-luna-review.md) records the independent
2026-10-24 audits of five `gpt-6-luna-*` runs in T3 Code / Codex, standard
tier, with exact findings/scores, test limits, phone/desktop measurements
and supplied isolation context. GPT-5.6 Luna's historical scores are unchanged.

```sh
python3 .audit/run-gpt6-luna-audit.py --offline
```

The default runner installs/builds/tests all five in random disposable copies,
then executes [`gpt6-luna-audit.mjs`](gpt6-luna-audit.mjs) and desktop/390×844
Chromium assertions in [`gpt6-luna-browser.cjs`](gpt6-luna-browser.cjs).
Omit `--offline` when packages are not cached. Medium has no lockfile, so uses
`npm install`; **113 build errors, no emitted game, failing npm test and its
ESM server error are required findings**. Its in-memory diagnostic source
probes and unchanged static page are explicitly not a working delivery.
Xhigh's unchanged bag test must fail **2 pass / 1 fail**; an independent
100-bag probe establishes a broken stack-to-top-out test fixture, not a
randomizer bug. Passing asserts recorded failures as well as conformance.

Coverage includes all 28 states, ordered SRS candidates and actual kicks,
100 actual seeded bags, hold/queue, all seven obstructed drops, precise lock
boundary/cap/ledge safety, full/mini/B2B/combo/PC variants, levels/gravity
curve, soft transitions, public-action hidden lock-out, blocked spawn/reset,
real required keys and the unchanged 60/144 Hz callbacks. Browser checks
assert erased/removed/squashed previews, and high's reachable scrolled queue.

`--engine-only`, `--effort`, CLI/config and outside-checkout `--artifacts-dir`
options match recent runners. Only low's temporary server port is changed;
medium's static server serves HTML/CSS with the missing game module still
404. Free ports 41000–49999, named Chromium sessions, process groups and
copies are cleaned on exit. No implementation source is repaired or edited.

## GPT-5.6 Luna (low, medium, high, xhigh, max)

[`gpt56-luna-review.md`](gpt56-luna-review.md) records independent
**2026-10-25** audits of five `gpt-5.6-luna-*` runs in T3 Code / Codex,
standard tier. It includes exact findings, comparable scores, own-test gaps,
desktop/phone evidence and supplied generation/isolation facts. Historical
Luna records and scores remain unchanged.

```sh
python3 .audit/run-gpt56-luna-audit.py --offline
```

The [runner](run-gpt56-luna-audit.py) installs/builds/tests all five in
random temporary copies, then runs [engine probes](gpt56-luna-audit.mjs)
and [desktop/390×844 Chromium assertions](gpt56-luna-browser.cjs).
All builds/own suites pass. **Medium’s actual browser must fail to start**
because its entry imports CSS as JavaScript; headless engine results are
explicitly diagnostic, never a playable delivery. Passing reproduces
documented defects as well as conforming paths.

Coverage includes all 28 canonical states, 48 ordered kick transitions,
actual wall/floor kicks, 100 seeded engine bags, hold/queue, seven obstructed
ghosts/drop coordinates/points, 499/500 ms locking, natural contact, reset
cap and ledge safety, full/mini/B2B/combo/PC scoring, gravity curve/levels,
soft timing, public-action hidden locks, blocked spawn/reset, real keys
and unchanged 60/144 Hz callbacks. Browser assertions cover low’s clipped
phone support, high’s overlapping next previews, max’s false overlay and
medium’s module-MIME failure.

Omit `--offline` if npm packages are not cached. `--engine-only`,
`--effort`, CLI/config and outside-checkout `--artifacts-dir` options match
recent runners. Only low/medium’s temporary server port literals change;
application and routing/MIME logic remain unchanged. Servers use free
41000–49999 ports; named Chromium sessions/server groups/copies are cleaned.

## GPT-6.1 Sol (low, medium, high, xhigh)

[`gpt61-sol-review.md`](gpt61-sol-review.md) records the **2026-10-25**
audits of four `gpt-6.1-sol-*` runs in T3 Code / Codex, standard tier.
Because GPT-6.1 Sol audited every other run, these were audited by
**Claude Opus 5.5 (high effort)** with the same rubric and calibration; a
first attempt stopped at a rate limit and was re-verified. The record has
exact findings, comparable scores, own-test gaps, desktop/phone evidence
and supplied generation/isolation facts. Historical Sol scores are unchanged.

```sh
python3 .audit/run-gpt61-sol-audit.py --offline
```

The [runner](run-gpt61-sol-audit.py) installs/builds/tests all four in
random temporary copies (asserting 11/16/23/37 own passes), then runs
[engine probes](gpt61-sol-audit.mjs) and
[desktop/390×844 Chromium assertions](gpt61-sol-browser.cjs). Passing
reproduces the documented defects as well as conforming paths.

Coverage includes all 28 canonical states, 48 ordered kick sequences,
actual wall/floor kicks, 100 engine bags, hold, seven obstructed ghosts,
499/500 ms locking, natural contact, reset cap and ledge safety,
full/mini/B2B/combo/PC scoring, gravity curve/levels, soft-drop transition,
public-action hidden lock-out, blocked spawn/reset, real keys, R restart,
unchanged 60/144 Hz callbacks, preview cell aspect and Space after a
clicked header button. Browser assertions reproduce low/medium's stretched
previews and xhigh's focused-button Space capture.

`--engine-only`, `--effort` and outside-checkout `--artifacts-dir` match
recent runners. Only low's temporary server port literal changes. Servers
use free 41000–49999 ports; browsers, server groups and copies are cleaned.
Physical touch hardware, high-DPI devices, native key repeat and other
browsers were not certified.

## GPT-5.6 Sol (low, medium, high, xhigh)

[`gpt56-sol-review.md`](gpt56-sol-review.md) records the **2026-10-25**
audits of four `gpt-5.6-sol-*` runs in T3 Code / Codex, standard tier.
It includes comparable scores, every confirmed engine/browser finding,
own-suite gaps, supplied Sites documentation/isolation/pricing facts and
exact session mappings. Historical Sol Codex/OMP retain 8.20/8.30.

```sh
python3 .audit/run-gpt56-sol-audit.py --offline
```

The [runner](run-gpt56-sol-audit.py) installs/builds/tests all four in fresh
random temporary copies, executes [engine probes](gpt56-sol-audit.mjs), then
[desktop/390×844 Chromium assertions](gpt56-sol-browser.cjs). All four build,
pass their own workflows and start. Passing asserts documented defects as
well as conformance. Omit `--offline` if packages are not cached;
`--engine-only`, `--effort` and outside-checkout `--artifacts-dir` are supported.
It uses installed Playwright/Chromium and downloads no new browser.

Coverage: all 28 states, all 48 ordered non-O kicks, wall/floor outcomes,
100 actual bags, hold/retrieval, seven obstructed ghosts, exact drop points,
499/500 ms lock/cap/failed-action/ledge paths, normal/full/mini/B2B/combo/PC,
gravity curve/levels, soft timing, replacement clocks, refresh independence,
public-action hidden/partial locks, blocked spawn/inert keys and real R.
Browser assertions reproduce low's distorted phone hold and old hold-clock
phase; all phone panels fit in width. Only low/high temporary port literals
change; servers use free 41000–49999 ports. Browsers, process groups and
copies are closed/deleted. No authored implementation is repaired or edited.

## Claude Sonnet 5.6 low / medium — December 22, 2026

[`sonnet56-low-medium-review.md`](sonnet56-low-medium-review.md) records the
independent **GPT-6.1 Sol xhigh** audit of `claude-sonnet-5-6-low` and
`claude-sonnet-5-6-medium`, in that order. Actual model/effort and native session
`01a29ee0-f973-70a0-9f9f-dfc55b47cac2` were read from the reviewer's own Codex
`turn_context`. Scores are **7.90 / 8.80**. Both build, pass all **12 / 17**
unchanged own tests and start in desktop/phone Chromium. Low's browser input
resets normal gravity every frame; both lock prematurely after reset 15;
low also clips phone supporting panels. The review explains why the custom
names and seven distinct piece palettes receive no deduction under the
existing benchmark interpretation. High and xhigh are outside this audit.

```sh
python3 .audit/run-sonnet56-low-medium-audit.py --offline
```

The [runner](run-sonnet56-low-medium-audit.py),
[engine probes](sonnet56-low-medium-audit.mjs),
[browser probes](sonnet56-low-medium-browser.cjs) and
[evidence](sonnet56-low-medium-evidence.json) preserve fresh-copy workflows,
all 28 states/48 kick lists/672 actual rotations, 100 live bags per run,
advanced scoring/PC/HD-SPIN-1, lock/retained/lower-row clocks, hidden locks,
unchanged callbacks at 60/144 Hz and real keys at 1280×800 / 390×844.
All 16 final screenshots were inspected, hashed and deleted. The 17 delivery
hashes per run exclude STATISTICS.md. Installed Playwright/Chromium only;
PORT on free 41000–49999 ports; no server patches or browser downloads.
All owned browsers, servers, temporary copies, logs and PNGs were cleaned.
`--engine-only`, `--effort`, `--record` and interactive `--review` are supported.

## Claude Sonnet 5.6 high / xhigh — December 22, 2026

[`sonnet56-high-xhigh-review.md`](sonnet56-high-xhigh-review.md) records the
independent **GPT-6.1 Sol xhigh** audit of `claude-sonnet-5-6-high` then
`claude-sonnet-5-6-xhigh`. Actual model/effort and native session
`01a29ef2-b2e6-7bf2-9c70-4736411eb42e` were read from the reviewer's own Codex
`turn_context`. Scores are **8.65 / 9.00**. Both build, pass all **14 / 29**
unchanged own tests and start in desktop/phone Chromium. Both lock early
after reset 15. High additionally retains its spent allowance after a
downward SRS kick reaches a new lowest row; xhigh renews it correctly.
Natural gravity, complete scoring and hidden lock-out pass. Both layouts
fit horizontally; xhigh's phone support requires vertical scrolling.
Custom titles and seven distinct palettes receive no deduction under the
existing benchmark presentation interpretation.

```sh
python3 .audit/run-sonnet56-high-xhigh-audit.py --offline
```

The [runner](run-sonnet56-high-xhigh-audit.py),
[engine probes](sonnet56-high-xhigh-audit.mjs),
[browser probes](sonnet56-high-xhigh-browser.cjs) and
[evidence](sonnet56-high-xhigh-evidence.json) preserve fresh-copy workflows,
all 28 states/48 kick lists/672 actual rotations, 100 live bags per run,
advanced scoring/PC/HD-SPIN-1, cap/retained/lower-kick clocks, hidden locks,
natural gravity and unchanged callbacks at 60/144 Hz, and actual keys at
1280×800 / 390×844. Node and served-Chromium engine outcomes match.
All 16 final screenshots were inspected, hashed and deleted. The 18 high
and 19 xhigh delivery hashes exclude STATISTICS.md. Installed
Playwright/Chromium only; PORT on free 41000–49999 ports; no server patches
or browser downloads. All owned browsers, servers, temporary copies, logs
and PNGs were cleaned. `--engine-only`, `--effort`, `--record` and interactive
`--review` are supported.

## Claude Opus 5.6 low / medium — December 22, 2026

[`opus56-low-medium-review.md`](opus56-low-medium-review.md) records the
independent **GPT-6.1 Sol xhigh** audit of `claude-opus-5-6-low` then
`claude-opus-5-6-medium`. Actual model/effort and native session
`01a29f7a-105b-77c0-8067-3804ce8a3275` were read from the reviewer's own Codex
`turn_context`. Both score **8.90**, build, pass all **18 / 21** unchanged
own tests and start in desktop/phone Chromium. Each has one minor finding:
reset 15 locks at 151 ms instead of granting its final delay through 650 ms.
Natural gravity, complete scoring, hidden lock-out, lower-row renewal and
responsive phone supporting panels pass. Different useful test coverage
supports the same own-tests score of 8.0.

```sh
python3 .audit/run-opus56-low-medium-audit.py --offline
```

The [runner](run-opus56-low-medium-audit.py),
[engine probes](opus56-low-medium-audit.mjs),
[browser probes](opus56-low-medium-browser.cjs) and
[evidence](opus56-low-medium-evidence.json) record 28 states, 48 kick lists,
672 actual rotations, seven spawn types, 100 live bags per run, advanced
scoring/PC/HD-SPIN-1, cap/retained/lower-row clocks, hidden locks and actual
keys at 1280×800 / 390×844. Natural gravity and unchanged 60/144 Hz callbacks
at levels 1/2/10/15 pass; Node and served-Chromium outcomes match. All 16
final screenshots were inspected, hashed and deleted. The 17 delivery hashes
per run exclude STATISTICS.md. Installed Playwright/Chromium only; the fixed
PORT literal changes only in disposable server copies to free 41000–49999
ports and is restored before comparison. Every owned browser/server and
temporary copy/log/PNG was cleaned. `--engine-only`, `--effort`, `--record`
and interactive `--review` are supported.

## Claude Opus 5.6 high / xhigh — December 22, 2026

[`opus56-high-xhigh-review.md`](opus56-high-xhigh-review.md) records the
independent **GPT-6.1 Sol xhigh** audit of `claude-opus-5-6-high` then
`claude-opus-5-6-xhigh`. Actual model/effort and native session
`01a29f84-eb34-7da2-a69a-6d7be6098be6` were read from the reviewer's own Codex
`turn_context`. Scores are **8.50 / 8.80**. Both build, pass all **24 / 31**
unchanged own tests and start in desktop/phone Chromium. Both lock early
after reset 15 and mishandle allowance renewal on a downward kick: high
immediately spends one renewed reset; xhigh retains the old spent budget.
High also clips phone supporting panels. Complete scoring, canonical SRS,
natural browser gravity and hidden lock-out pass.

```sh
python3 .audit/run-opus56-high-xhigh-audit.py --offline
```

The [runner](run-opus56-high-xhigh-audit.py),
[engine probes](opus56-high-xhigh-audit.mjs),
[browser probes](opus56-high-xhigh-browser.cjs) and
[evidence](opus56-high-xhigh-evidence.json) record 28 states, 48 kick lists,
672 actual rotations, seven spawn types, 100 live bags per run, advanced
scoring/PC/HD-SPIN-1, cap/retained/lower-row clocks, hidden locks and actual
keys at 1280×800 / 390×844. Natural gravity and unchanged 60/144 Hz callbacks
at levels 1/2/10/15 pass; Node and served-Chromium outcomes match. All 16
final screenshots were inspected, hashed and deleted. The 17 high and 23
xhigh delivery hashes exclude STATISTICS.md. Installed Playwright/Chromium
only; the fixed PORT literal changes only in disposable server copies to
free 41000–49999 ports and is restored before comparison. Every owned
browser/server and temporary copy/log/PNG was cleaned. `--engine-only`,
`--effort`, `--record` and interactive `--review` are supported.

## Kimi K3.2 Flash low / high — December 23, 2026

[`kimi-k32-flash-low-high-review.md`](kimi-k32-flash-low-high-review.md)
records the independent **GPT-6.1 Sol xhigh** audit of `kimi-k3.2-flash-low`
then `kimi-k3.2-flash-high`. Actual model/effort and native session
`01a29ff6-ce1e-7391-9723-b54373f0446d` were read from the reviewer's own Codex
`turn_context`. Scores are **6.50 / 6.35**. Both build, pass all **7 / 11**
unchanged own tests and start in desktop/phone Chromium. Low has one scoring
major and six minors, including off-center O spawn, three clock/allowance
errors, missing hidden lock-out and phone clipping. High has one O-geometry
major and nine minors: hard-drop history, mini B2B, chained PC, three clock/
allowance edges, a soft-entry burst, partial hidden-cell loss and phone
clipping. Both grant the full fifteenth reset and run under natural gravity.

```sh
python3 .audit/run-kimi-k32-flash-low-high-audit.py --offline
```

The [runner](run-kimi-k32-flash-low-high-audit.py),
[engine probes](kimi-k32-flash-low-high-audit.mjs),
[browser probes](kimi-k32-flash-low-high-browser.cjs) and
[evidence](kimi-k32-flash-low-high-evidence.json) preserve fresh-copy workflows,
all 28 states/48 non-O kick lists/672 actual rotations, 100 live bags per run,
advanced scoring/PC/HD-SPIN-1, cap/retained/lower-row clocks, hidden locks,
natural gravity, unchanged 60/144 Hz callbacks and actual required keys at
1280×800 / 390×844. Node and served-Chromium outcomes match. All 16 final
screenshots were inspected, hashed and deleted. The 12 low / 13 high delivery
hashes exclude STATISTICS.md. Installed Playwright/Chromium only; low's fixed
port literal changes only in its disposable server copy, is restored before
comparison, and high honors PORT. All audit ports are free 41000–49999 ports.
Every owned browser/server and temporary copy/log/PNG was cleaned.
`--engine-only`, `--effort`, `--record` and interactive `--review` are supported.

## Kimi K3.2 Flash max — December 23, 2026

The [independent review](kimi-k32-flash-max-review.md) scores
`kimi-k3.2-flash-max` **7.40**: correctness/tests/code/simplicity/browser UX
**6.5/6.5/9.0/8.5/8.5**, seven minors. Actual reviewer **GPT-6.1 Sol xhigh**,
native session `01a2a003-de51-7d43-a430-166809908663`, was verified from the
reviewer's own Codex `turn_context`. Fresh locked install/build, all **15**
unchanged own tests and desktop/phone Chromium starts pass. Findings cover
stale travelling hard-drop spin credit, chained PC bonus, three distinct
clock/allowance errors, partial hidden-cell loss and phone-hidden next queue.
Canonical O/SRS, centered spawns, minis/mini B2B, fresh PCs, soft-entry timing,
hidden lock-out, full reset 15 and fresh restart bags pass.

```sh
python3 .audit/run-kimi-k32-flash-max-audit.py --offline
```

The [runner](run-kimi-k32-flash-max-audit.py),
[engine probes](kimi-k32-flash-max-audit.mjs),
[browser probes](kimi-k32-flash-max-browser.cjs) and
[evidence](kimi-k32-flash-max-evidence.json) record 28 states, 48 kick lists,
672 legal actual rotations, 100 live bags, advanced scoring, retained/lower-row
clocks, hidden locks and real keys at 1280×800 / 390×844, plus desktop DPR 2
preview inspection. Natural gravity and unchanged 60/144 Hz callbacks run;
Node/served-Chromium engine outcomes match in all three contexts. All 12 final
screenshots were inspected, hashed and deleted; 19 delivery hashes excluding
STATISTICS.md remain unchanged. Installed Playwright/Chromium only; the
unchanged server honors PORT in the free 41000–49999 range. All owned audit
copies/processes/logs/PNGs and the shared preview tab were cleaned.
`--engine-only`, `--record` and interactive `--review` are supported.


## Kimi K3.1 Pro max — December 23, 2026

The [independent review](kimi-k31-pro-max-review.md) scores
`kimi-k3.1-pro-max` **6.70**: correctness/tests/code/simplicity/browser UX
**5.0/6.0/9.0/8.5/8.5**, one major and seven minors. Actual reviewer
**GPT-6.1 Sol xhigh**, native session
`01a2a1ef-8824-78e1-a4e4-cc05c07380bc`, was verified from the reviewer's
own Codex `turn_context`. Fresh locked build, all **15** unchanged own
cases and desktop/phone Chromium startup pass. Findings cover inverted
SRS kick Y signs, stale hard/manual-soft history, missing PC bonuses,
three clock/allowance edges, a soft-entry burst and partial I loss beyond
the two-row buffer. Ordinary mini/full scoring, mini B2B, full reset 15,
lower gravity renewal, hidden lock-out and fresh restart bags pass.

```sh
python3 .audit/run-kimi-k31-pro-max-audit.py --offline
```

The [runner](run-kimi-k31-pro-max-audit.py),
[engine probes](kimi-k31-pro-max-audit.mjs),
[browser probes](kimi-k31-pro-max-browser.cjs) and
[evidence](kimi-k31-pro-max-evidence.json) record 28 states, 48 kick lists,
672 actual rotations (161 divergent), 100 live bags, advanced scoring,
retained/lower-row clocks, hidden boundaries, natural gravity, unchanged
60/144 Hz callbacks, actual required keys and touch at 1280×800 / 390×844,
and desktop DPR 2. Node/served-Chromium engine outcomes match in all three
contexts. Phone supporting state remains reachable by vertical scrolling;
the optional clear toast is clipped. All **15 final screenshots** were
inspected, hashed and deleted; **14 delivery hashes**, excluding STATISTICS.md,
remain unchanged. Installed Playwright/Chromium only; the server honors PORT
unchanged on free 41000–49999 ports. All owned copies/processes/logs/PNGs and
the shared preview tab were cleaned. `--engine-only`, `--record` and
interactive `--review` are supported.


## Kimi K3.1 Pro low / high — December 23, 2026

The [independent review](kimi-k31-pro-low-high-review.md) scores
`kimi-k3.1-pro-low` **7.30** and `kimi-k3.1-pro-high` **7.05**. Low has
six minors; high has one SRS major and five minors. Actual reviewer
**GPT-6.1 Sol xhigh**, native session
`01a2a2b2-58c3-76d2-a9a4-ce387a1365e4`, was verified from the reviewer's
own Codex `turn_context`. Both pass fresh locked installs/builds, unchanged
own tests (low's smoke script / high's 9 named tests) and desktop/phone
startup. Low has correct kick data/contact timing but omits PC bonuses and
rejects legal above-buffer SRS placements; high has two bad I kick lists, stale hard/manual-soft history, three clock/
allowance edges and premature above-buffer partial top-out. Both pass
mini/full recognition, mini B2B, centered spawns, final reset 15 and fresh
restart bags; high also passes fresh and chained PCs and soft entry.

```sh
python3 .audit/run-kimi-k31-pro-low-high-audit.py --offline
```

The [runner](run-kimi-k31-pro-low-high-audit.py),
[engine probes](kimi-k31-pro-low-high-audit.mjs),
[browser probes](kimi-k31-pro-low-high-browser.cjs) and
[evidence](kimi-k31-pro-low-high-evidence.json) record 28 normalized states,
48 kick lists, 672 actual rotations and 100 live bags per run; advanced
scoring, retained/lower-row clocks, hidden locks, natural gravity, unchanged
60/144 Hz callbacks, required keys and responsive layout at 1280×800 /
390×844, plus desktop DPR 2. All Node/served-Chromium engine results agree.
Low's first-fit oracle respects its negative-y ceiling; a separate canonical
upward I kick demonstrates the ceiling defect. All 30 final screenshots were
inspected, hashed and deleted; 11 low / 16 high delivery hashes exclude STATISTICS.md
and remain unchanged. The final legal lower-kick fixture replay preserved
exact screenshot hashes. Installed Playwright/Chromium only; both servers
honor PORT unchanged on free 41000–49999 ports. All owned temporary copies,
processes/logs/PNGs and the shared preview tab were cleaned. `--engine-only`,
`--effort`, `--record` and interactive `--review` are supported.


## GLM-5.4 low — December 26, 2026

The [independent review](glm54-low-review.md) scores `glm-5.4-low` **7.25**:
correctness/tests/code/simplicity/browser UX **6.0/7.0/9.0/8.5/8.0**, eight
grouped minors. Actual reviewer **GPT-6.1 Sol xhigh**, native session
`01a2b1fc-38a7-7343-82ad-ebf66d73be15`, was verified from the reviewer's
own Codex `turn_context`. Fresh locked build, all **26 unchanged own tests**
and desktop/phone Chromium startup pass. Findings cover stale and side-facing
spin qualification, chained PC bonus, three distinct clock/allowance edges,
soft-entry burst, hidden locking and restart opening bags. All 28 canonical
states, 48 ordered kick lists, 672 sampled rotations and 236 additional
forced-candidate fixtures pass. Four T candidate fixtures remain explicitly
unconstructed, without being counted as conformance failures. Fresh PCs,
ordinary B2B/combo/old levels, final reset 15, lower gravity renewal and
ordinary partial-hidden retention pass. MiMo V2.6 Pro default and Muse Ember
1.1 low remain pending outside this audit.

```sh
python3 .audit/run-glm54-low-audit.py --offline
```

The [runner](run-glm54-low-audit.py), [engine probes](glm54-low-audit.mjs),
[browser probes](glm54-low-browser.cjs) and [evidence](glm54-low-evidence.json)
record 100 live bags, obstructed ghosts/hold/drops, advanced scoring,
retained/lower-row clocks, hidden locks, natural gravity, unchanged 60/144 Hz
callbacks and required keys at 1280×800 / 390×844, plus desktop DPR 2.
All 455 engine outcome records agree between Node and served Chromium in
all three contexts. Six final screenshots were inspected, hashed and deleted;
19 delivery hashes excluding STATISTICS.md remain unchanged. The phone
cabinet fits but scales text small; desktop stat values crowd/overlap labels.
Installed Playwright/Chromium only. The fixed server port is the sole copied
configuration edit, restored before hash comparison; the repository delivery
is unchanged. Final recording used free port 48556. All owned temporary
copies/processes/logs/PNGs and the shared preview tab were cleaned.
`--engine-only`, `--record` and interactive `--review` are supported.


## MiMo-V2.6-Pro default / Muse Ember 1.1 low — December 26, 2026

The [independent review](mimo-v26-pro-muse-ember-low-review.md) scores
`mimo-v2.6-pro-default` **6.95** (5.5/6.5/9.0/8.5/8.0; nine minors) and
`muse-ember-1.1-low` **6.65** (5.0/5.5/9.0/9.0/8.5; two majors, four minors).
Actual reviewer **GPT-6.1 Sol xhigh**, native session
`01a2b207-9857-7d51-b4e7-a562bf551a27`, was verified from the reviewer's
own Codex `turn_context`. Both pass fresh locked installs/builds, unchanged
own suites (**21 / 16 cases**) and desktop/phone Chromium startup.
MiMo has correct SRS and ordinary minis/full spins, but spin/PC omissions,
three lock-clock/allowance edges, soft entry, off-center O spawn, a lost
above-buffer mino and clipped Lines/advanced stats. Muse has two wrong I kick
lists and grouped advanced-scoring omissions, soft entry, downward-kick
renewal and above-low retained-state errors, plus clipped phone support.
Muse's precise contact timing and no-descent same-height retention pass.

```sh
python3 .audit/run-mimo-v26-pro-muse-ember-low-audit.py --offline
```

The [runner](run-mimo-v26-pro-muse-ember-low-audit.py),
[engine probes](mimo-v26-pro-muse-ember-low-audit.mjs),
[browser probes](mimo-v26-pro-muse-ember-low-browser.cjs) and
[evidence](mimo-v26-pro-muse-ember-low-evidence.json) record 28 normalized states,
48 kick lists, 672 sampled rotations, 236 additional forced candidates,
100 live bags, advanced scoring, reset/contact/retained/lower-row clocks,
hidden boundaries and restart per run. Four static-stack T kick candidates
remain explicitly unconstructed. All **459 / 457** Node outcome records agree
with served Chromium at 1280×800 / 390×844 and desktop DPR 2. Actual required
keys, natural gravity, unchanged 60/144 Hz callbacks and 12 inspected final
screenshots support the findings. All **14 / 12** delivered-file hashes
excluding STATISTICS.md remain unchanged. Installed Playwright/Chromium only;
MiMo honors PORT, while only Muse's copied server port literal is changed and
restored. Every owned temporary copy/server/browser/log/PNG and the shared
preview tab was cleaned. `--engine-only`, `--effort mimo|muse`, `--record` and
interactive `--review` are supported. Prior scores are unchanged.

## Muse Ember 1.1 minimal / medium — December 26, 2026

The [independent review](muse-ember-11-minimal-medium-review.md) scores
`muse-ember-1.1-minimal` **5.35** (4.0/4.5/6.5/7.5/8.0; two majors, six minors)
and `muse-ember-1.1-medium` **5.75** (2.0/7.0/9.0/8.5/9.0; two majors, ten minors).
Actual reviewer **GPT-6.1 Sol xhigh**, native session
`01a2b2ee-5ea2-7950-bd2f-17c9ae6ce418`, was verified from the reviewer's own
Codex `turn_context`. Minimal has incorrect non-I geometry, broad scoring
omissions, contact/retained/renewal errors, missing hidden lock-out, ineffective
input suspension and clipped phone support. Medium has five wrong I kick lists,
blocked-spawn relocation, three scoring edges, soft entry, retained/renewal and
restart-bag errors, paused lateral input, refresh-dependent repeat and clipped
phone support. **High, xhigh and max remain unscored**, outside this review.

```sh
python3 .audit/run-muse-ember-11-minimal-medium-audit.py --offline
```

The [runner](run-muse-ember-11-minimal-medium-audit.py),
[engine probes](muse-ember-11-minimal-medium-audit.mjs),
[browser probes](muse-ember-11-minimal-medium-browser.cjs) and
[evidence](muse-ember-11-minimal-medium-evidence.json) record 28 states,
48 kick lists, 672 sampled and 236 forced rotations, 100 live bags and
hold/ghost/drop/scoring/gravity/clock/top-out/restart checks per delivery.
Four candidate fixtures per run remain explicitly unconstructed. Minimal's
altered shapes make 13 canonical fixture groups illegal; setup failures are
recorded separately and native legal controls supply spin, hidden-lock,
spawn/terminal, B2B/PC and descent evidence. They are never counted as extra
bugs or presented as passing canonical certification. All **427 / 457** canonical
outcome records plus supplemental native outcomes agree between Node and
served Chromium at desktop, phone and DPR 2. Fresh offline locked installs,
builds and unchanged suites pass (minimal's nine smoke groups; medium's
17 cases). Independent npm workflows run concurrently; timing/browser probes
run serially. All **24 final screenshots** were inspected, hashed and deleted.
All **9 / 12** delivery hashes excluding STATISTICS.md remain unchanged.
Only copied server port literals change and are restored. Every owned temp
copy/server/browser/log/PNG was removed; unrelated dev servers were untouched.
Prior scores are unchanged. Quota recording and archival belong to the parent.

## Muse Ember 1.1 high / xhigh — December 26, 2026

The [independent review](muse-ember-11-high-xhigh-review.md) scores high **6.55**
(4.5/6.0/9.0/9.0/8.5; one major, eight minors) and xhigh **7.00**
(5.5/6.5/9.0/8.5/8.5; nine minors). Actual reviewer **GPT-6.1 Sol xhigh**, native
session `01a2b31d-9f52-7160-b1c4-e31e8548eb20`, was verified from the reviewer's
own Codex `turn_context`. High has two swapped I kick lists, mini-B2B and
chained-PC errors, stale soft-entry time, reset renewal/retention errors,
held-input release failure, a persistent overlay and phone clipping. Xhigh's
SRS and soft entry pass; its mini/history/PC scoring edges, contact/renewal/
retention, premature partial-hidden top-out, stuck inputs and persistent
overlay remain. **Muse Ember max and GLM-5.4 high remain unscored.**

```sh
python3 .audit/run-muse-ember-11-high-xhigh-audit.py --offline
```

The [runner](run-muse-ember-11-high-xhigh-audit.py),
[engine probes](muse-ember-11-high-xhigh-audit.mjs),
[browser probes](muse-ember-11-high-xhigh-browser.cjs) and
[evidence](muse-ember-11-high-xhigh-evidence.json) record 28 states, 48 kick lists,
672 sampled and 236 forced rotations, 100 live bags and complete delivered
npm workflows per run. Four static-stack T kick candidates remain explicitly
unconstructed. All 457 Node outcomes per run agree with served Chromium at
1280×800 / 390×844 and desktop DPR 2. Actual required keys, natural gravity,
unchanged 60/144 Hz callbacks and 21 inspected final screenshots support the
findings. All 10 / 12 delivery hashes excluding STATISTICS.md remain unchanged.
Independent install/build/test/engine work runs concurrently; browser timing
checks run serially. Only copied server ports change and are restored; every
owned temp copy/server/browser/log/PNG is removed. Actual headless tab switching
did not emit window blur; target-correct synthetic events plus source inspection
establish held-input failures. Prior scores are unchanged. Quota recording and
archival remain the parent's work.

## Muse Ember 1.1 max — December 26, 2026

The [independent review](muse-ember-11-max-review.md) scores max **7.20**
(6.0/6.5/9.0/8.5/8.5; one major and five minor findings). Actual reviewer **GPT-6.1 Sol xhigh**,
native session `01a2b32a-aa45-7f40-9302-24157ef01ee8`, was verified from the
reviewer's own Codex `turn_context`. SRS, mini/full scoring, B2B/combos,
fresh/chained perfect clears, hidden locks, focus cleanup and overlay visibility
pass. Stale travelling-drop spin credit, soft-entry jumps, contact time,
downward-kick reset renewal and retained lock-state loss remain. A narrow
independent gravity re-check adds a major: later fall periods are too short,
including 37/22/12/6/3 ms at levels 11–15 versus 42.976/28.218/18.153/11.439/7.059 ms.
At 60 Hz level 15 moves five rows on frame one rather than two. Re-checker
**GPT-6.1 Sol xhigh**, native session `01a2b334-e4cf-7af0-98bf-3474216d68cd`,
was independently verified from its own `turn_context`; original attribution
is preserved. This follows the Luna later-curve major and introduces no new
fast-floor rule. Other category scores are unchanged.
**GLM-5.4 high remains unscored.** Prior scores are unchanged.

```sh
python3 .audit/run-muse-ember-11-max-audit.py --offline
```

The [runner](run-muse-ember-11-max-audit.py),
[engine probes](muse-ember-11-max-audit.mjs),
[browser probes](muse-ember-11-max-browser.cjs) and
[evidence](muse-ember-11-max-evidence.json) record 28 states, 48 kick lists,
672 sampled and 236 forced rotations, 100 live bags and complete delivered
npm workflows. Four static-stack T kick candidates remain unconstructed.
All 457 Node outcomes, including nine independent formula mismatches grouped
as one gravity finding, agree with served Chromium at 1280×800 / 390×844 and
desktop DPR 2. Actual keys, natural gravity, unchanged 60/144 Hz callbacks,
interval fallback, per-level 60 Hz gravity traces and nine inspected final
screenshots support the review.
All 11 delivery hashes excluding STATISTICS.md remain unchanged; the native
server honors PORT without edits. Own tests and Node probes run concurrently;
browser timing checks run serially. Every owned temp copy/server/browser/log/
PNG is removed and unrelated dev servers are untouched. Phone layout reflows
without horizontal clipping but requires substantial vertical scrolling.
Headless tab switching does not establish OS focus transfer; target-correct
window blur confirms release. Quota recording and archival belong to the parent.

## GLM-5.4 high — December 26, 2026

The [independent review](glm54-high-review.md) scores high **7.80**
(7.0/7.5/9.0/8.5/8.5; six minor findings). Actual reviewer **GPT-6.1 Sol xhigh**,
native session `01a2b33f-b56a-7663-a936-cf5036286d9e`, was verified from the
reviewer's own Codex `turn_context`. Canonical SRS, all 20 formula-based
gravity levels, ordinary spin classification, fresh/consecutive B2B perfect
clears, hidden lock-out and restart bags pass. Travelling hard-drop spin
credit, B2B continuity across non-clears, soft-entry phase, airborne lock-clock
retention, lower reset renewal and phone canvas distortion remain. Only this
run is newly scored; all 150 prior entries stay unchanged.

```sh
python3 .audit/run-glm54-high-audit.py --offline
```

The [runner](run-glm54-high-audit.py), [engine probes](glm54-high-audit.mjs),
[browser probes](glm54-high-browser.cjs) and [evidence](glm54-high-evidence.json)
record offline locked install/build and all 26 unchanged own passes, 28 states,
48 kick lists, 672 sampled and 236 forced rotations, 100 live bags and exact
engine/scoring/clock fixtures. Four T candidates remain explicitly unconstructed.
All 477 engine outcomes agree with served Chromium at 1280×800 / 390×844 and
desktop DPR 2. Real required keys, aligned keyboard/frame clocks, 60/144 Hz
gravity, per-level formula traces, timed DAS/handover, repeat suppression,
window-blur release, game over and R support the audit. Six final screenshots
were opened, inspected, hashed and deleted. The whole phone cabinet fits but
its cells stretch to aspect ratio 0.596667. All 18 delivered hashes excluding
STATISTICS.md stay unchanged. Own tests and Node probes run concurrently;
browser timing checks run serially. Only copied server ports change and are
restored; all owned copies/processes/logs/PNGs are removed, and the shared
preview tab was closed. Registry, pricing and statistics are preserved.
Quota recording and isolated run-project archival remain parent work.

## GLM-5.4 max — December 27, 2026

The [independent review](glm54-max-review.md) scores max **7.60**
(6.5/7.5/9.0/8.5/8.5; seven minor findings). Actual reviewer **GPT-6.1 Sol xhigh**,
native session `01a2b94d-344f-7543-b53d-0954f278049e`, was verified from the
reviewer's own Codex `turn_context`. Canonical SRS, travelling/zero-travel
spin history, ordinary mini/full/B2B/combo scoring, hidden lock-out and
ordinary lower-row reset renewal pass. Missing perfect clears, soft-entry
phase, early contact time, airborne retained-clock erasure, one spent reset
after a downward kick, restart bag reuse and clipped phone panels remain.
All 151 prior ranking entries retain identical data. The live level-15 cap
is explicit and unscored under the established Astra calibration.

```sh
python3 .audit/run-glm54-max-audit.py --offline
```

The [runner](run-glm54-max-audit.py), [engine probes](glm54-max-audit.mjs),
[browser probes](glm54-max-browser.cjs) and [evidence](glm54-max-evidence.json)
record offline locked install/build and all five unchanged own smoke suites /
252 assertions, 28 states, 48 kick lists, 672 sampled and 236 forced rotations,
100 live bags and exact independent scoring/gravity/clock expectations. Four
T candidates remain explicitly unconstructed. All 506 engine records agree
with served Chromium at 1280×800 / 390×844 and desktop DPR 2. Formula helpers
are checked at every level 1–20; actual fall and 60 Hz traces record requested
and effective levels, including the delivered cap at 15. Real required keys,
60/144 Hz gravity, DAS/handover, repeat suppression, blur release, game over
and R support the audit. Six final screenshots were opened, inspected,
hashed and deleted. The phone board fits with square cells, but hold/HUD
are off the left and most of next is beyond the right edge. All 23 delivery
hashes excluding STATISTICS.md stay unchanged. Only the copied server port
changes and is restored; all owned copies/processes/logs/PNGs are removed,
and the shared preview tab was closed. Registry, pricing and statistics
are preserved. Quota recording and isolated project archival remain parent work.

## Step 5 low and high — December 29, 2026

The [independent review](step-5-low-high-review.md) scores low **4.45**
(0.0/5.5/9.0/9.0/6.5) and high **4.55** (0.0/6.0/9.0/9.0/6.5).
Both fail delivered startup despite passing npm workflows: low serves dist
without copying its root HTML/CSS and returns 404; high's constructor callback
reads game before assignment and throws before any rendering or controls.
Actual reviewer **GPT-6.1 Sol xhigh**, native session
`01a2c39e-9fb8-7541-8d8d-3fc2350e29a4`, was verified from its own turn_context.

Low has one critical, two major and seven minor findings; high has one critical,
two major and six minor. Diagnostic engines reveal low's inverted SRS kicks,
broad scoring omissions in both, high's wrong gravity table and update phases,
and lock/B2B/partial-hidden errors. Low also suppresses horizontal key repeats
and skips the fourth phone preview. Repaired diagnostic pages are identified
explicitly and earn no delivered startup pass. Registry browser-failure
recommendations are in the review; registry/pricing/statistics stay unchanged.

```sh
python3 .audit/run-step-5-low-high-audit.py --offline
```

The [runner](run-step-5-low-high-audit.py),
[engine probes](step-5-low-high-audit.mjs),
[browser support](step-5-low-high-browser.cjs) and
[evidence](step-5-low-high-evidence.json) record 511 Node records per run,
matching shared desktop/390×844 Chromium digests, independent gravity at
all levels 1–20, 28 SRS states, 48 kick lists, 672 sampled and 236 constructed
rotations, 100 live bags and exact scoring/timing/hidden fixtures. Four T
candidates remain unconstructed. Low's 12 own smoke blocks and high's 19 cases
pass unchanged. Seven returned screenshots were inspected. All 27 delivered
hashes excluding STATISTICS.md match, and all owned temporary copies, servers,
logs and the shared browser tab were removed. Prior ranking entries remain
unchanged. Audit quota recording and run-project archival belong to the parent.

## Step 5 max — December 30, 2026

The [independent review](step-5-max-review.md) scores max **6.80**
(5.0/6.5/9.0/8.5/8.5; one major and seven minor findings). Actual reviewer
**GPT-6.1 Sol xhigh**, native session `01a2c409-8191-7420-b161-f458b7fd1a5d`,
was verified from its own Codex `turn_context`. Delivered startup and all
18 own smoke tests pass. Z3 has a disconnected mino; zero-drop spin history,
fifth-test promotion, mini and chained-PC arithmetic, retained lock time,
lower-row reset renewal, partial lock-out and modest mid-level gravity errors
remain. Real Down entry clears its phase, and all phone previews remain
accessible by scrolling; raw-API soft bursts and the terminal floor are unscored.

```sh
python3 .audit/run-step-5-max-audit.py --offline
```

The [runner](run-step-5-max-audit.py), [engine probes](step-5-max-audit.mjs),
[browser probes](step-5-max-browser.cjs) and [evidence](step-5-max-evidence.json)
record 532 Node outcomes matching served Chromium at 1280×800 DPR 1/2 and
390×844 DPR 2, all 28 states and 48 ordered kick lists, 672 sampled rotations,
236 constructed kick fixtures (four T candidates unconstructed), 100 live bags,
independent scoring/clocks/hidden fixtures and actual falling at every level
1–20. Natural play precedes synthetic-clock real-key/RAF checks; scrolled
phone pointer controls and all five previews work. Natural/shared preview and
13 saved screenshots were inspected, hashed and deleted. All 18 delivered
hashes excluding STATISTICS.md remain unchanged; all owned copies, servers,
browsers, logs and images were removed, and the shared preview tab was closed.
All 154 prior ranking entries retain identical data. Registry, pricing and
statistics remain unchanged. Reviewer quota recording and isolated project
archival belong to the orchestrator.

## Step 5 medium and xhigh — December 30, 2026

The [independent review](step-5-medium-xhigh-review.md) scores medium **6.65**
(5.0/5.5/9.0/9.0/8.5; one major, seven minor) and xhigh **6.55**
(4.5/6.0/9.0/9.0/8.5; two major, five minor). Actual reviewer
**GPT-6.1 Sol xhigh**, native session `01a2c8d6-82dd-7560-8a68-c46601fdcec1`,
was verified from its own Codex turn_context. Both delivered games start and
play, and all 12/15 unchanged own tests pass. Medium has broad missing scoring,
a level-zero start, unrestricted hold, early landing locks, reset-clock/budget
and partial-hidden errors, plus stretched next previews. Xhigh has 20 wrong
JLSTZ kick lists, broad spin-scoring errors, new-level multiplication, chained-PC,
reset-clock/budget and partial-hidden errors. Terminal gravity floors are explicit
and unscored under the established calibration.

```sh
python3 .audit/run-step-5-medium-xhigh-audit.py --offline --engine-only
```

The [runner](run-step-5-medium-xhigh-audit.py),
[engine probes](step-5-medium-xhigh-audit.mjs),
[browser support](step-5-medium-xhigh-browser.cjs) and
[evidence](step-5-medium-xhigh-evidence.json) record 534 Node checks per run,
matching shared desktop/390×844 Chromium digests, all 28 states/48 kick lists,
672 sampled and 236 constructed rotations, 100 live bags and independent
scoring/lock/hidden probes. Four T candidates remain explicitly unconstructed.
Actual falling is measured at every level 1–20; natural starts and first clears
retain delivered levels. Shared screenshot timeouts are recorded, with installed
Playwright/Chromium used for real keys/touch, clean page/assets and images.
Twelve final PNGs were inspected; all 14 were hashed and deleted. All 27 delivered
hashes excluding STATISTICS.md remain unchanged. Both temporary servers, random
copies, browser contexts and shared tabs were removed. All 155 prior ranking
entries and protected registry/pricing/statistics files are preserved. Reviewer
quota recording, audit-record and isolated project archival remain parent work.
