# Tetris LLM Benchmark

This experimental benchmark compares model and agent-harness behavior while
implementing the Tetris game described in [TETRIS.md](TETRIS.md). The goal is
to produce a correct implementation efficiently, including token use.

## Results

Each run is one model implementing [TETRIS.md](TETRIS.md) once, in one agent
harness. Runs are ordered by quality score, with token use and time alongside.
Tokens count only the tested agent; harness-generated requests such as title
generation or approval review are reported in each run's statistics so they do
not skew the model comparison.

The table is generated from [`benchmark-runs.json`](benchmark-runs.json),
[`ranking.json`](ranking.json), and each run's `STATISTICS.md`.

The [November 16 cohort review](.audit/nov16-review.md) covers the Hy4 Flash
and Qwen4 Max runs, with an independent GPT-6.1 Sol xhigh subagent review.
Hy4 Flash **none** is imported with 1,408,009 recorded tokens reconciled from
complete native OpenCode records. Its delivered browser startup fails and its
quality score is **4.70**. Parent review acceptance and final project archival
remain recorded completion steps.

<!-- benchmark-results:start -->
| # | Run | Model | Effort | Harness | Quality | Tokens | Est. cost | Time | Main finding |
|---:|---|---|---|---|---:|---:|---:|---:|---|
| 1 | [GPT-6.1 Sol (high)](gpt-6.1-sol-high/STATISTICS.md) | `gpt-6.1-sol` | `high` | T3 Code / Codex | **9.35** | 1,433,435 | $0.54 | 11m 37.239s | Every engine and browser probe passes; Opus-level suite, event-ordered clock and polished responsive UI |
| 2 | [GPT-6.1 Sol (xhigh)](gpt-6.1-sol-xhigh/STATISTICS.md) | `gpt-6.1-sol` | `xhigh` | T3 Code / Codex | **9.25** | 1,181,592 | $0.61 | 14m 15.041s | Every engine probe passes with the broadest own suite; focused header buttons swallow Space |
| 3 | [GPT-6.2 Astra (max)](gpt-6.2-astra-max/STATISTICS.md) | `gpt-6.2-astra` | `max` | T3 Code / Codex | **9.10** | 4,350,717 | $4.72 | 23m 36.378s | Broad own suite and complete tested SRS/scoring/top-out; fifteenth-reset boundary minor |
| 4 | [GPT-6 Astra (xhigh)](gpt-6-astra-xhigh/STATISTICS.md) | `gpt-6-astra` | `xhigh` | T3 Code / Codex | **9.10** | 1,753,485 | $4.49 | 13m 7.492s | Playable canonical Tetris with broad 28-test suite and responsive controls; one retained lower-row lock-state minor |
| 5 | [GPT-6 Astra (max)](gpt-6-astra-max/STATISTICS.md) | `gpt-6-astra` | `max` | T3 Code / Codex | **9.10** | 2,071,496 | $4.81 | 17m 57.582s | Playable canonical Tetris with 44 passing own tests and responsive controls; one retained lower-row lock-state minor |
| 6 | [Claude Opus 5.5 (medium, original)](opus-5.5/STATISTICS.md)† | `claude-opus-5-5` | `medium` | T3 Code / Claude Agent SDK | **9.05** | 1,510,085 | $1.50 | 7m 17.232s | Strongest tests and rules coverage; board does not fit a phone screen |
| 7 | [Claude Sonnet 5.5 (xhigh)](claude-sonnet-5-5-xhigh/STATISTICS.md) | `claude-sonnet-5-5` | `xhigh` | T3 Code / Claude Agent SDK | **9.00** | 2,531,771 | $1.30 | 9m 23.043s | Broad rules, strong integration/input tests and a fitting phone layout; soft-drop jump |
| 8 | [Claude Sonnet 5.6 (xhigh)](claude-sonnet-5-6-xhigh/STATISTICS.md) | `claude-sonnet-5-6` | `xhigh` | T3 Code / Claude Agent SDK | **9.00** | 1,408,775 | $1.21 | 8m 3.476s | Full scoring, broad engine and keyboard tests, and renewed lower-row clocks; reset 15 locks early |
| 9 | [GPT-6.1 Sol (medium)](gpt-6.1-sol-medium/STATISTICS.md) | `gpt-6.1-sol` | `medium` | T3 Code / Codex | **9.00** | 576,119 | $0.28 | 6m 4.302s | Every engine probe passes; strong deterministic suite, compact readable engine, touch UI; stretched previews |
| 10 | [GPT-6.1 Sol (max)](gpt-6.1-sol-max/STATISTICS.md) | `gpt-6.1-sol` | `max` | T3 Code / Codex | **8.95** | 3,386,983 | $1.17 | 19m 10.942s | Canonical SRS, exact clocks and full scoring with the broad own suite; new-lowest-row lock reset and game-over Space restart |
| 11 | [Claude Opus 5.6 (low)](claude-opus-5-6-low/STATISTICS.md) | `claude-opus-5-6` | `low` | T3 Code / Claude Agent SDK | **8.90** | 353,553 | $0.83 | 3m 5.231s | Readable strict modular Tetris with complete scoring, six previews, responsive panels and meaningful PC/spin tests; the fifteenth lock reset ends its delay early. |
| 12 | [Claude Opus 5.6 (medium)](claude-opus-5-6-medium/STATISTICS.md) | `claude-opus-5-6` | `medium` | T3 Code / Claude Agent SDK | **8.90** | 517,470 | $0.89 | 3m 15.322s | Readable strict modular Tetris with fractional-row gravity, complete scoring, responsive panels and useful scoring/hidden-lock tests; the fifteenth lock reset ends its delay early. |
| 13 | [GPT-6 Astra (high)](gpt-6-astra-high/STATISTICS.md) | `gpt-6-astra` | `high` | T3 Code / Codex | **8.90** | 1,491,647 | $3.45 | 11m 37.842s | Readable full-featured Tetris with broad 22-test suite; retained lower-row lock state and blocked soft-entry timing gaps |
| 14 | [Gemini 4 Neon (high, Junie)](gemini-4-neon-high-junie/STATISTICS.md) | `gemini-4-neon` | `high` | Junie CLI | **8.85** | 1,217,893 | $1.23 | 8m 57.153s | Canonical playable Tetris with mini/PC scoring and correct soft-entry/reset timing; phone support panels clipped |
| 15 | [Claude Sonnet 5.6 (medium)](claude-sonnet-5-6-medium/STATISTICS.md) | `claude-sonnet-5-6` | `medium` | T3 Code / Claude Agent SDK | **8.80** | 354,769 | $0.42 | 2m 26.209s | Full scoring, hidden lock-out and fitting phone panels; reset 15 locks early |
| 16 | [Claude Haiku 5.5 (xhigh)](claude-haiku-5-5-xhigh/STATISTICS.md) | `claude-haiku-5-5` | `xhigh` | T3 Code / Claude Agent SDK | **8.80** | 5,786,532 | $0.17 | 13m 19.187s | Broad rules and strong tests; soft-drop timing jump and clipped phone playfield |
| 17 | [Claude Opus 5.6 (xhigh)](claude-opus-5-6-xhigh/STATISTICS.md) | `claude-opus-5-6` | `xhigh` | T3 Code / Claude Agent SDK | **8.80** | 922,166 | $1.57 | 6m 18.962s | Readable modular y-up SRS engine with complete scoring, exact scorer/kick tables, AutoShift tests and responsive supporting panels; premature final lock reset and missing lower-row renewal after player kicks. |
| 18 | [GPT-6.2 Astra (xhigh)](gpt-6.2-astra-xhigh/STATISTICS.md) | `gpt-6.2-astra` | `xhigh` | T3 Code / Codex | **8.70** | 1,136,465 | $1.58 | 9m 8.823s | Complete tested scoring and hidden lock-out; fifteenth-reset and focused-Sound Space minors |
| 19 | [Claude Sonnet 5.5 (high)](claude-sonnet-5-5-high/STATISTICS.md) | `claude-sonnet-5-5` | `high` | T3 Code / Claude Agent SDK | **8.65** | 978,719 | $0.66 | 4m 44.511s | Broad rules and timing tests; soft-drop jump and clipped phone sidebars |
| 20 | [Gemini 4 Neon (xhigh, Junie)](gemini-4-neon-xhigh-junie/STATISTICS.md) | `gemini-4-neon` | `xhigh` | Junie CLI | **8.65** | 1,881,170 | $1.69 | 11m 48.466s | Canonical playable Tetris with accessible phone panels; perfect-clear bonuses are absent and airborne time clears an exhausted lock timer |
| 21 | [Claude Sonnet 5.6 (high)](claude-sonnet-5-6-high/STATISTICS.md) | `claude-sonnet-5-6` | `high` | T3 Code / Claude Agent SDK | **8.65** | 444,654 | $0.51 | 2m 56.836s | Full scoring and a fitting responsive layout; reset 15 locks early and downward kicks retain spent reset allowance |
| 22 | [GPT-6.1 Terra (max)](gpt-6.1-terra-max/STATISTICS.md) | `gpt-6.1-terra` | `max` | T3 Code / Codex | **8.65** | 1,988,500 | $0.41 | 4m 55.516s | Broad deterministic suite and event-ordered gravity; exhausted ledge retains old lock time and desktop queue is stretched; travelling hard drop preserves stale spin credit |
| 23 | [Luna OMP](luna-omp/STATISTICS.md) | `gpt-5.6-luna` | — | OMP | **8.60** | 5,171,263 | $0.17 | 14m 14.264s | No confirmed bugs; tests skip kicks, lock delay and advanced scoring |
| 24 | [GPT-6.2 Astra (high)](gpt-6.2-astra-high/STATISTICS.md) | `gpt-6.2-astra` | `high` | T3 Code / Codex | **8.60** | 1,006,194 | $1.52 | 8m 16.645s | Strong standard engine and deterministic tests; missing wholly hidden lock-out and mild hold-preview stretching |
| 25 | [Claude Haiku 5.5 (high)](claude-haiku-5-5-high/STATISTICS.md) | `claude-haiku-5-5` | `high` | T3 Code / Claude Agent SDK | **8.55** | 4,999,379 | $0.13 | 9m 54.526s | Broad rules support; soft-drop timing jump and clipped phone playfield |
| 26 | [Gemini-4](gemini-4/STATISTICS.md) | `gemini-4-argon-contributor` | `medium` | T3 Code / OpenCode | **8.50** | 590,203 | $0.45 | 6m 36.862s | No perfect-clear bonus; side panels overflow on phones |
| 27 | [GPT-6.2 Sol (medium)](gpt-6.2-sol-medium/STATISTICS.md) | `gpt-6.2-sol` | `medium` | T3 Code / Codex | **8.50** | 1,112,419 | $0.36 | 6m 8.372s | Missing perfect-clear bonuses; fifteenth reset forces immediate lock |
| 28 | [GPT-6.2 Sol (xhigh)](gpt-6.2-sol-xhigh/STATISTICS.md) | `gpt-6.2-sol` | `xhigh` | T3 Code / Codex | **8.50** | 1,771,501 | $0.64 | 11m 46.226s | Missing perfect-clear bonuses; fifteenth grounded reset locks immediately |
| 29 | [Claude Opus 5.6 (high)](claude-opus-5-6-high/STATISTICS.md) | `claude-opus-5-6` | `high` | T3 Code / Claude Agent SDK | **8.50** | 473,411 | $1.04 | 3m 57.456s | Readable modular canonical SRS engine with complete scoring and useful integrated tests; premature final lock reset, one lost lower-kick reset and clipped phone supporting panels. |
| 30 | [Luna PI](luna-pi/STATISTICS.md) | `gpt-5.6-luna` | — | PI | **8.45** | 970,356 | $0.08 | 12m 26.483s | Combo bonus is multiplied by the level twice |
| 31 | [Gemini 4 Argon (high)](gemini-4-argon-contributor-high/STATISTICS.md) | `gemini-4-argon-contributor` | `high` | T3 Code / OpenCode | **8.45** | 1,125,477 | $0.82 | 13m 9.707s | Broad rules support; missing perfect-clear bonus and clipped phone sidebars |
| 32 | [GPT-6.1 Terra (ultra)](gpt-6.1-terra-ultra/STATISTICS.md) | `gpt-6.1-terra` | `ultra` | T3 Code / Codex | **8.45** | 3,121,857 | $0.40 | 2m 1.850s | Canonical SRS and responsive UI; narrower own suite, stale hard-drop spin credit and clicked Pause capturing Space |
| 33 | [Muse Spark 1.3 (medium, reference-assisted)](muse-spark-1.3-medium/STATISTICS.md)† | `muse-spark-1.3-contributor` | `medium` | T3 Code / OpenCode | **8.40** | 923,864 | $1.20 | 2m 13.321s | No perfect-clear bonus; board collapses to nothing on phones |
| 34 | [MiniMax M3.1 Flash (xhigh)](minimax-m3.1-flash-free-xhigh/STATISTICS.md) | `minimax-m3.1-flash-free` | `xhigh` | T3 Code / OpenCode | **8.40** | 4,824,223 | — | 12m 57.223s | Spin history and fifth-kick mini promotion are incorrect; Landing frames shorten lock delay |
| 35 | [Claude Opus 5.5 (medium)](claude-opus-5-5-medium/STATISTICS.md) | `claude-opus-5-5` | `medium` | T3 Code / Claude Agent SDK | **8.40** | 882,725 | $1.01 | 4m 29.563s | Canonical SRS and sound audited lock/spin rules; missing PC bonuses, a soft-drop jump and clipped phone support |
| 36 | [GLM-5.3 (max)](glm-5.3-max/STATISTICS.md) | `glm-5.3` | `max` | T3 Code / OpenCode | **8.40** | 4,906,530 | $2.26 | 32m 7.063s | Canonical SRS and fresh restart bags; missing PC, above-buffer cell loss and phone clipping |
| 37 | [Claude Sonnet 5.5 (medium)](claude-sonnet-5-5-medium/STATISTICS.md) | `claude-sonnet-5-5` | `medium` | T3 Code / Claude Agent SDK | **8.35** | 494,455 | $0.38 | 2m 30.629s | Full/mini spins, B2B and combos work; no perfect-clear bonus, soft-drop jump and clipped sidebars |
| 38 | [Qwen4 Max (xhigh)](qwen4-max-xhigh/STATISTICS.md) | `qwen4-max` | `xhigh` | T3 Code / OpenCode | **8.35** | 1,525,151 | $0.58 | 21m 44.481s | Canonical SRS, correct landing clocks and fitting phone layout; spin history, soft-entry jump, buffer loss and restart bag |
| 39 | [Sol OMP](sol-omp/STATISTICS.md) | `gpt-5.6-sol` | — | OMP | **8.30** | 999,455 | $1.29 | 8m 3.842s | No mini T-spins; sparse test suite |
| 40 | [Claude Opus 5.5 (xhigh)](claude-opus-5-5-xhigh/STATISTICS.md) | `claude-opus-5-5` | `xhigh` | T3 Code / Claude Agent SDK | **8.30** | 3,003,974 | $2.86 | 43m 10.192s | Canonical core and stronger deterministic suite; missing PC, contact/reset timing and a clipped phone playfield |
| 41 | [Claude Haiku 5.5 (low)](claude-haiku-5-5-low/STATISTICS.md) | `claude-haiku-5-5` | `low` | T3 Code / Claude Agent SDK | **8.25** | 508,602 | $0.04 | 3m 36.967s | Broad core rules; B2B perfect-clear under-award and soft-drop timing jump |
| 42 | [Gemini 4 Neon (medium, Junie)](gemini-4-neon-medium-junie/STATISTICS.md) | `gemini-4-neon` | `medium` | Junie CLI | **8.25** | 695,666 | $0.87 | 6m 35.950s | Playable canonical Tetris with correct mini spins and lower-row resets; missing PC bonuses, pause-to-soft burst and clipped phone supporting panels |
| 43 | [GPT-6.1 Terra (xhigh)](gpt-6.1-terra-xhigh/STATISTICS.md) | `gpt-6.1-terra` | `xhigh` | T3 Code / Codex | **8.25** | 902,742 | $0.19 | 2m 2.686s | Readable canonical core and complete PC scoring; stale manual spin credit, soft-entry jump and premature landing clock |
| 44 | [Claude Haiku 5.5 (max)](claude-haiku-5-5-max/STATISTICS.md) | `claude-haiku-5-5` | `max` | T3 Code / Claude Agent SDK | **8.25** | 7,447,694 | $0.25 | 23m 8.921s | No perfect-clear bonus or hidden lock-out; soft-drop timing jump and phone sidebar overflow |
| 45 | [DeepSeek V4.1 Flash 1017 (max)](deepseek-v4.1-flash-max/STATISTICS.md) | `deepseek-v4.1-flash` | `max` | T3 Code / OpenCode | **8.25** | 9,118,921 | $0.14 | 24m 21.634s | Broad scoring and fitting UI; unlimited lock resets, ceiling-buffer and B2B-PC gaps, soft-drop jump |
| 46 | [MiniMax M4 (max)](minimax-m4-max/STATISTICS.md) | `minimax-m4` | `max` | T3 Code / OpenCode | **8.25** | 3,693,718 | $0.53 | 14m 59.477s | Playable canonical Tetris with 29 deterministic own tests and a clear responsive canvas; four minor contact, soft-entry, combo-termination and restart-bag defects. |
| 47 | [MiniMax M4 (xhigh)](minimax-m4-xhigh/STATISTICS.md) | `minimax-m4` | `xhigh` | T3 Code / OpenCode | **8.25** | 5,926,570 | $0.65 | 17m 2.674s | Playable canonical Tetris; premature fifteenth-reset lock, soft-entry burst, stale hard-drop spin credit and phone panel clipping |
| 48 | [DeepSeek V4.1 Flash 1214 (low)](deepseek-v4.1.1214-flash-low/STATISTICS.md) | `deepseek-v4.1-flash` | `low` | T3 Code / OpenCode | **8.25** | 645,171 | $0.03 | 6m 56.921s | Canonical SRS and broad own tests; stale hard-drop spin credit, missing PC bonuses, lifted-clock renewal and hidden-lock loss |
| 49 | [GLM-5.3-Flash (max)](glm-5.3-flash-free-max/STATISTICS.md) | `glm-5.3-flash-free` | `max` | T3 Code / OpenCode | **8.20** | 4,253,523 | $0.19 | 19m 50.224s | Broad rules and responsive UI; wrong gravity curve and no perfect-clear bonus |
| 50 | [Sol Codex](sol-codex/STATISTICS.md) | `gpt-5.6-sol` | — | Codex Desktop | **8.20** | 909,035 | $1.12 | 6m 22.017s | Piece can lock in mid-air after a ledge move; no mini T-spins |
| 51 | [DeepSeek V4.1 Flash 1017 (low)](deepseek-v4.1-flash-low/STATISTICS.md) | `deepseek-v4.1-flash` | `low` | T3 Code / OpenCode | **8.15** | 2,309,531 | $0.05 | 6m 54.369s | Canonical core and responsive UI; hard-drop spin loss, incomplete scoring and soft-drop timing jump |
| 52 | [DeepSeek V4.1 Flash 1214 (max)](deepseek-v4.1.1214-flash-max/STATISTICS.md) | `deepseek-v4.1-flash` | `max` | T3 Code / OpenCode | **8.15** | 2,777,504 | $0.08 | 20m 23.291s | Playable canonical 10x20 Tetris with complete SRS, tested timed-spin/base scoring and 26 passing own tests; grouped zero-travel Space-spin/B2B-PC errors, retained lock clocks and hidden-cell loss |
| 53 | [Hy4 (high)](hy4-high/STATISTICS.md) | `hy4` | `high` | T3 Code / OpenCode | **8.10** | 3,331,058 | $0.26 | 16m 20.287s | Canonical states and kick tables; spin classification, PC arithmetic, landing clock and above-buffer boundary defects |
| 54 | [MiniMax M4 (high)](minimax-m4-high/STATISTICS.md) | `minimax-m4` | `high` | T3 Code / OpenCode | **8.05** | 2,075,681 | $0.36 | 11m 30.532s | Playable canonical Tetris; landing/soft-entry/retained-clock edges, stale hard-drop spin credit and phone panel clipping |
| 55 | [GPT-5.6 Sol (xhigh)](gpt-5.6-sol-xhigh/STATISTICS.md) | `gpt-5.6-sol` | `xhigh` | T3 Code / Codex | **8.00** | 2,931,919 | $2.20 | 7m 29.604s | Canonical core and responsive UI; mini/B2B-PC scoring, stale soft-drop spin credit and partial lock-out fail |
| 56 | [Qwen3.8 Flash (low)](qwen3.8-flash-low/STATISTICS.md) | `qwen3.8-flash` | `low` | T3 Code / OpenCode | **8.00** | 2,797,077 | $0.44 | 18m 29.858s | Canonical SRS and basic B2B/combo; missing spins/PC, retained restart bag and clipped phone field |
| 57 | [Qwen3.8 Max (xhigh)](qwen3.8-max-xhigh/STATISTICS.md) | `qwen3.8-max` | `xhigh` | T3 Code / OpenCode | **8.00** | 1,445,897 | $3.34 | 41m 24.719s | Canonical SRS and sound gravity/lock timing; incomplete spin/PC/B2B scoring, hidden lock-out and phone support gaps |
| 58 | [GPT-6.3 Astra (max)](gpt-6.3-astra-max/STATISTICS.md) | `gpt-6.3-astra` | `max` | T3 Code / Codex | **8.00** | 7,437,252 | $5.99 | 25m 38.006s | Playable canonical10x20 Tetris engine with20 hidden rows, complete tested SRS/base scoring/gravity and polished responsive controls, but mandatory excavation skies replace ordinary stack progression. One major and two timing minors;13 unchanged own tests pass. Independent native-verified Sol6.1 xhigh audit, identical Node/served Chromium probes, preserved delivery and clean temporary workflows. |
| 59 | [GPT-5.6 Sol (high)](gpt-5.6-sol-high/STATISTICS.md) | `gpt-5.6-sol` | `high` | T3 Code / Codex | **7.95** | 1,816,541 | $1.48 | 5m 3.056s | Canonical core and responsive high-DPI UI; hard drop loses spins, perfect clears and hidden lock-out are missing |
| 60 | [Claude Opus 5.5 (high)](claude-opus-5-5-high/STATISTICS.md) | `claude-opus-5-5` | `high` | T3 Code / Claude Agent SDK | **7.95** | 1,662,260 | $1.48 | 6m 51.314s | Canonical core with exact kicks and spin/B2B tests; missing PC, soft-drop jump, contact/reset timing and clipped phone support |
| 61 | [GPT-6.2 Astra (medium)](gpt-6.2-astra-medium/STATISTICS.md) | `gpt-6.2-astra` | `medium` | T3 Code / Codex | **7.90** | 174,851 | $0.48 | 2m 42.027s | Standard Tetris and scoring; retained lock state, missing wholly hidden lock-out; narrow smoke suite |
| 62 | [GPT-6.1 Terra (high)](gpt-6.1-terra-high/STATISTICS.md) | `gpt-6.1-terra` | `high` | T3 Code / Codex | **7.90** | 332,921 | $0.09 | 1m 8.663s | Canonical SRS/full-mini core; missing PC, landing-clock error and premature partial lock-out |
| 63 | [GLM-5.3-Flash (high)](glm-5.3-flash-free-high/STATISTICS.md) | `glm-5.3-flash-free` | `high` | T3 Code / OpenCode | **7.90** | 2,363,761 | $0.11 | 14m 37.371s | Working core with mini/PC scoring gaps, hidden lock-out, soft-drop jump and phone sidebar clipping |
| 64 | [Claude Sonnet 5.6 (low)](claude-sonnet-5-6-low/STATISTICS.md) | `claude-sonnet-5-6` | `low` | T3 Code / Claude Agent SDK | **7.90** | 210,926 | $0.31 | 1m 46.339s | Full scoring and hidden lock-out; browser gravity stalls, reset 15 locks early, and phone sidebars clip |
| 65 | [Qwen3.8 Flash (xhigh)](qwen3.8-flash-xhigh/STATISTICS.md) | `qwen3.8-flash` | `xhigh` | T3 Code / OpenCode | **7.90** | 5,100,876 | $0.81 | 31m 16.524s | Canonical SRS and full/mini scoring; wrong PC profile, soft-drop timing, hidden lock-out, restart bag and phone gaps |
| 66 | [Qwen4 Max (high)](qwen4-max-high/STATISTICS.md) | `qwen4-max` | `high` | T3 Code / OpenCode | **7.90** | 1,446,468 | $0.48 | 16m 58.085s | Canonical SRS and full scoring; stale hard-drop spin, soft/contact clocks, buffer loss, restart bag and phone panels |
| 67 | [DeepSeek V4.1 Flash 1017 (high)](deepseek-v4.1-flash-high/STATISTICS.md) | `deepseek-v4.1-flash` | `high` | T3 Code / OpenCode | **7.85** | 5,255,770 | $0.09 | 19m 30.263s | Broad rules and responsive reflow; inverted I kicks, B2B scoring errors and soft-drop timing jump |
| 68 | [Claude Haiku 5.5 (medium)](claude-haiku-5-5-medium/STATISTICS.md) | `claude-haiku-5-5` | `medium` | T3 Code / Claude Agent SDK | **7.80** | 783,362 | $0.05 | 4m 16.792s | Hidden locks continue or crash; B2B perfect-clear under-award, soft-drop jump and phone sidebar clipping |
| 69 | [Qwen3.8 Max (low)](qwen3.8-max-low/STATISTICS.md) | `qwen3.8-max` | `low` | T3 Code / OpenCode | **7.80** | 935,844 | $2.05 | 16m 33.165s | Canonical core and broad smoke coverage; advanced scoring, soft timing, reset-cap and phone layout gaps |
| 70 | [MiMo-V2.6-Flash (default)](mimo-v2.6-flash-default/STATISTICS.md) | `mimo-v2.6-flash` | `default` | T3 Code / OpenCode | **7.80** | 2,129,675 | $0.04 | 31m 55.288s | Canonical SRS and broad smoke coverage; incomplete spin/PC scoring, soft-drop jump and clipped phone/advanced stats |
| 71 | [GLM-5.3 (low)](glm-5.3-low/STATISTICS.md) | `glm-5.3` | `low` | T3 Code / OpenCode | **7.80** | 1,211,610 | $0.72 | 12m 37.843s | Canonical shapes and broad own tests; spin, PC, soft/contact timing, ceiling and restart-bag defects |
| 72 | [GLM-5.4 (high)](glm-5.4-high/STATISTICS.md) | `glm-5.4` | `high` | T3 Code / OpenCode | **7.80** | 4,987,704 | $1.80 | 27m 39.118s | Readable canonical Tetris with 26 passing tests, exact gravity and a 40-row field; stale hard-drop spin credit, B2B continuity, soft-entry timing, lock retention/renewal and stretched phone cells remain. |
| 73 | [GPT-6.3 Astra (xhigh)](gpt-6.3-astra-xhigh/STATISTICS.md) | `gpt-6.3-astra` | `xhigh` | T3 Code / Codex | **7.80** | 3,104,361 | $3.22 | 17m 33.571s | Canonical tetrominoes/SRS and Guideline scoring/gravity; mandatory star-wave rules,18-row field, retained lower-lock state and partial hidden lock-out |
| 74 | [GPT-6.2 Astra (low)](gpt-6.2-astra-low/STATISTICS.md) | `gpt-6.2-astra` | `low` | T3 Code / Codex | **7.75** | 101,741 | $0.36 | 1m 40.567s | Standard Tetris with strong scoring; retained lock state and absent wholly hidden lock-out; narrow smoke suite |
| 75 | [Gemini 4 Neon (low, Junie)](gemini-4-neon-low-junie/STATISTICS.md) | `gemini-4-neon` | `low` | Junie CLI | **7.75** | 567,084 | $0.61 | 3m 55.530s | Playable canonical Tetris; mini/PC scoring, soft-entry burst, lower-row reset allowance and phone support clipping |
| 76 | [Claude Opus 5.5 (low)](claude-opus-5-5-low/STATISTICS.md) | `claude-opus-5-5` | `low` | T3 Code / Claude Agent SDK | **7.70** | 249,765 | $0.48 | 2m 0.334s | Canonical SRS and full/mini scoring; missing PC, soft-drop jump, two contact-clock errors and clipped phone support |
| 77 | [GPT-6.1 Sol (low)](gpt-6.1-sol-low/STATISTICS.md) | `gpt-6.1-sol` | `low` | T3 Code / Codex | **7.65** | 380,287 | $0.18 | 3m 37.809s | Compact canonical SRS engine with full scoring; B2B-PC, hidden lock-out, soft timing and preview distortion; compressed code |
| 78 | [Qwen3.8 Max (medium)](qwen3.8-max-medium/STATISTICS.md) | `qwen3.8-max` | `medium` | T3 Code / OpenCode | **7.65** | 1,115,669 | $2.45 | 19m 19.898s | Canonical SRS and timed full/mini spins; hard-drop/PC scoring, soft timing, partial lock-out and phone gaps |
| 79 | [DeepSeek V4.1 Flash 1214 (high)](deepseek-v4.1.1214-flash-high/STATISTICS.md) | `deepseek-v4.1-flash` | `high` | T3 Code / OpenCode | **7.65** | 977,217 | $0.04 | 8m 21.294s | Canonical SRS; grouped spin/PC scoring gaps, lifted/contact clocks, hidden-lock loss and stale restart overlay |
| 80 | [Luna Codex](luna-codex/STATISTICS.md) | `gpt-5.6-luna` | — | Codex Desktop | **7.60** | 1,177,121 | $0.07 | 11m 31.291s | Four S/Z rotation states are not SRS; game-over overlay shows during play |
| 81 | [GPT-5.6 Terra (max)](gpt-5.6-terra-max/STATISTICS.md) | `gpt-5.6-terra` | `max` | T3 Code / Codex | **7.60** | 3,504,778 | $1.32 | 13m 31.336s | Canonical SRS, gravity and responsive controls; mini/PC scoring, landing lock time, hidden lock-out and stretched phone next fail |
| 82 | [GLM-5.4 (max)](glm-5.4-max/STATISTICS.md) | `glm-5.4` | `max` | T3 Code / OpenCode | **7.60** | 8,513,796 | $3.00 | 22m 7.698s | Readable modular engine with canonical SRS and full/mini/B2B/combo scoring; missing perfect clears, timing/reset/restart edges and clipped phone panels |
| 83 | [Muse Spark 1.3 (high)](muse-spark-1.3-contributor-high/STATISTICS.md) | `muse-spark-1.3-contributor` | `high` | T3 Code / OpenCode | **7.50** | 338,304 | $0.48 | 2m 30.906s | Full spins, B2B and combos work; mini/PC gaps, hidden lock-out, two soft-drop defects and phone clipping |
| 84 | [MiniMax M4 (medium)](minimax-m4-medium/STATISTICS.md) | `minimax-m4` | `medium` | T3 Code / OpenCode | **7.50** | 1,219,890 | $0.20 | 6m 10.545s | Playable canonical Tetris with stronger own integration tests; seven minors in spin history, PC/mini-B2B arithmetic, lock clocks, restart bags and phone support layout |
| 85 | [GPT-5.6 Luna (xhigh)](gpt-5.6-luna-xhigh/STATISTICS.md) | `gpt-5.6-luna` | `xhigh` | T3 Code / Codex | **7.40** | 1,886,450 | $0.08 | 3m 6.193s | Canonical core, gravity and responsive UI; mini/PC, stale spin, soft timing and hidden-lock gaps |
| 86 | [Claude Sonnet 5.5 (low)](claude-sonnet-5-5-low/STATISTICS.md) | `claude-sonnet-5-5` | `low` | T3 Code / Claude Agent SDK | **7.40** | 124,165 | $0.19 | 1m 3.761s | Basic scoring only; hidden lock-out missing, soft-drop jump and clipped phone sidebars |
| 87 | [GPT-5.6 Sol (medium)](gpt-5.6-sol-medium/STATISTICS.md) | `gpt-5.6-sol` | `medium` | T3 Code / Codex | **7.40** | 1,475,552 | $1.23 | 3m 59.996s | Reversed T orientations; full spins and core clocks work, but mini/PC scoring and hidden lock-out fail |
| 88 | [Cat-jam](cat-jam/STATISTICS.md) | `longcat-2.5-preview-free` | `default` | T3 Code / OpenCode | **7.40** | 2,070,440 | $0.12 | 23m 42.424s | Malformed L rotation state; no T-spin, B2B or perfect-clear scoring |
| 89 | [Kimi K3.2 Flash (max)](kimi-k3.2-flash-max/STATISTICS.md) | `kimi-k3.2-flash` | `max` | T3 Code / OpenCode | **7.40** | 1,423,513 | $0.10 | 6m 45.909s | Canonical SRS and mini/B2B scoring work; stale hard-drop credit, chained PC, three clock edges, partial hidden loss and phone-hidden next queue remain |
| 90 | [Muse Spark 1.3 (xhigh)](muse-spark-1.3-contributor-xhigh/STATISTICS.md) | `muse-spark-1.3-contributor` | `xhigh` | T3 Code / OpenCode | **7.35** | 610,821 | $0.86 | 4m 44.107s | Hard drop erases spin credit; mini/PC gaps, hidden lock-out, soft-drop jump and phone clipping |
| 91 | [Kimi K3.1 Pro (low)](kimi-k3.1-pro-low/STATISTICS.md) | `kimi-k3.1-pro` | `low` | T3 Code / OpenCode | **7.30** | 425,396 | $0.39 | 3m 13.275s | Compact readable engine and canvas UI with centered spawns, bags, hold, ghosts, ordinary spin scoring and precise contact timing. Missing perfect clears, stale hard-drop spin credit, lock allowance edges, premature soft entry and a ceiling that rejects legal SRS kicks limit conformance; the smoke suite omits advanced rules. |
| 92 | [DeepSeek OMP/PI](deepseek-pi/STATISTICS.md)† | `deepseek-v4-flash` | — | OMP/PI | **7.30** | 18,118,592 | $0.12 | 44m 11.418s | Piece can lock in mid-air after a ledge move; basic scoring only |
| 93 | [Qwen3.8 Flash (medium)](qwen3.8-flash-medium/STATISTICS.md) | `qwen3.8-flash` | `medium` | T3 Code / OpenCode | **7.30** | 1,274,812 | $0.21 | 16m 0.208s | Playable core with wrong I kicks, missing spins/PC, a soft-drop jump and clipped phone support |
| 94 | [MiniMax M3.1 Flash (high)](minimax-m3.1-flash-free-high/STATISTICS.md) | `minimax-m3.1-flash-free` | `high` | T3 Code / OpenCode | **7.30** | 4,566,703 | — | 11m 54.575s | Spin history and fifth-kick mini promotion are incorrect; Perfect-clear bonuses are absent; A no-clear lock breaks B2B; Landing frames shorten lock delay; Reaching a lower row does not restore spent lock resets; The ceiling rejects legal upward SRS kicks; Restart reuses a partial old bag; The phone page overflows horizontally |
| 95 | [GPT-6 Luna (max)](gpt-6-luna-max/STATISTICS.md) | `gpt-6-luna` | `max` | T3 Code / Codex | **7.25** | 1,535,665 | $0.05 | 8m 51.327s | Wrong I kicks; B2B perfect-clear, stale soft-drop spin, timing and phone preview defects |
| 96 | [Qwen4 Max (low)](qwen4-max-low/STATISTICS.md) | `qwen4-max` | `low` | T3 Code / OpenCode | **7.25** | 1,553,280 | $0.45 | 16m 40.863s | Canonical SRS; spin history, gravity/soft/contact/reset timing, partial lock-out and clipped/overlapping HUD |
| 97 | [GLM-5.4 (low)](glm-5.4-low/STATISTICS.md) | `glm-5.4` | `low` | T3 Code / OpenCode | **7.25** | 1,576,736 | $0.71 | 9m 1.838s | Correct SRS and fresh perfect clears; spin qualification, chained PCs, lock clocks, soft entry, hidden locking and restart bags have edge defects |
| 98 | [MiniMax M3.1 Flash (medium)](minimax-m3.1-flash-free-medium/STATISTICS.md) | `minimax-m3.1-flash-free` | `medium` | T3 Code / OpenCode | **7.20** | 7,026,125 | — | 10m 22.362s | A travelling hard drop retains stale spin credit; Back-to-back mini and perfect-clear bonuses are under-awarded; Soft-drop entry spends old normal-gravity time; Reaching a lower row does not restore spent lock resets; A wholly hidden lock continues play; Restart reuses a partial old bag; Left Ctrl does not rotate |
| 99 | [Muse Ember 1.1 (max)](muse-ember-1.1-max/STATISTICS.md) | `muse-ember-1.1` | `max` | T3 Code / OpenCode | **7.20** | 4,097,940 | $0.03 | 5m 23.882s | Canonical SRS and complete mini/B2B/perfect-clear scoring; later-level gravity is too fast, with stale travelling-drop spin credit, soft-entry jumps and contact/reset-renewal/retention errors. |
| 100 | [GPT-6.1 Terra (low)](gpt-6.1-terra-low/STATISTICS.md) | `gpt-6.1-terra` | `low` | T3 Code / Codex | **7.10** | 186,465 | $0.06 | 56.483s | Canonical SRS and basic modern scoring; mini/PC/stale-spin scoring, early landing lock and premature partial lock-out; compressed source |
| 101 | [Muse Spark 1.3 (medium)](muse-spark-1.3-contributor-medium/STATISTICS.md) | `muse-spark-1.3-contributor` | `medium` | T3 Code / OpenCode | **7.05** | 262,101 | $0.37 | 43.277s | From scratch: no T-spins, B2B or perfect-clear bonus; hidden lock-out, soft jump and preview/phone clipping |
| 102 | [Kimi K3.1 Pro (high)](kimi-k3.1-pro-high/STATISTICS.md) | `kimi-k3.1-pro` | `high` | T3 Code / OpenCode | **7.05** | 302,586 | $0.35 | 3m 14.828s | Readable modular TypeScript with custom key repeat, clear scoring feedback, correct mini/full and perfect-clear scoring, centered spawns and responsive panels. Two I kick lists, stale drop history, three lock clock or allowance edges and premature partial top-out remain; nine basic tests omit advanced scoring and transitions. |
| 103 | [Step 5 (default)](step-5-default/STATISTICS.md) | `step-5` | `default` | T3 Code / OpenCode | **7.05** | 2,458,798 | $0.43 | 6m 49.040s | Playable canonical Tetris; landing/retained/Down timing, mini/B2B-PC arithmetic, hidden-cell bookkeeping and next-preview gaps |
| 104 | [HungerG (default)](hungerg-free-default/STATISTICS.md) | `hungerg-free` | `default` | T3 Code / OpenCode | **7.05** | 6,889,767 | — | 15m 14.837s | Playable, readable Tetris with 27 passing own tests and complete tested scoring tables; wrong kicks plus spin-history, clock, bag-reset, partial-lock and preview integration defects. |
| 105 | [GPT-6 Astra (low)](gpt-6-astra-low/STATISTICS.md) | `gpt-6-astra` | `low` | T3 Code / Codex | **7.00** | 86,319 | $0.39 | 1m 59.429s | Standard playable Tetris; missing PC, stale hard-drop spin, soft-entry burst, lower-row/contact lock edges and absent hidden lock-out; compressed code and narrow smoke suite |
| 106 | [GPT-6 Astra (medium)](gpt-6-astra-medium/STATISTICS.md) | `gpt-6-astra` | `medium` | T3 Code / Codex | **7.00** | 160,944 | $0.57 | 2m 55.849s | Playable canonical Tetris; six minor scoring, timing, hidden-lock and phone-queue gaps; dense code, narrow nine-test suite |
| 107 | [MiniMax M4 (low)](minimax-m4-low/STATISTICS.md) | `minimax-m4` | `low` | T3 Code / OpenCode | **7.00** | 1,030,675 | $0.16 | 5m 13.959s | Playable canonical Tetris with eight grouped minors in spin/B2B scoring, hidden lock-out, lock clocks, soft entry, restart bags and phone support layout |
| 108 | [Hy4 Flash (high)](hy4-flash-free-high/STATISTICS.md) | `hy4-flash-free` | `high` | T3 Code / OpenCode | **7.00** | 1,173,076 | — | 3m 53.830s | Canonical SRS; off-screen spawns, missing spin/PC scoring, contact/reset timing and clipped phone field |
| 109 | [SubQ Savant 1.4 (max)](subq-savant-1.4-free-max/STATISTICS.md) | `subq-savant-1.4-free` | `max` | T3 Code / OpenCode | **7.00** | 1,630,675 | — | 14m 42.424s | Multi-line stack corruption; spin, PC, clock, restart-bag and partial-buffer defects |
| 110 | [Muse Ember 1.1 (xhigh)](muse-ember-1.1-xhigh/STATISTICS.md) | `muse-ember-1.1` | `xhigh` | T3 Code / OpenCode | **7.00** | 1,579,137 | $0.02 | 2m 41.687s | Readable modular engine with correct SRS and fresh soft-drop timing, but spin/PC scoring edges, lock-state and partial-hidden errors, stuck input and a persistent overlay. |
| 111 | [MiMo-V2.6-Pro (default)](mimo-v2.6-pro-default/STATISTICS.md) | `mimo-v2.6-pro` | `default` | T3 Code / OpenCode | **6.95** | 1,107,590 | $0.08 | 9m 40.943s | Canonical SRS and ordinary mini/full scoring; off-center O spawn, spin/PC omissions, lock-clock edges, soft-entry burst, partial hidden-cell loss and clipped line stats remain |
| 112 | [GPT-6.1 Terra (medium)](gpt-6.1-terra-medium/STATISTICS.md) | `gpt-6.1-terra` | `medium` | T3 Code / Codex | **6.90** | 392,853 | $0.11 | 1m 21.624s | Canonical SRS/full-mini scoring; missing PC, stale spin, landing/refresh clocks, terminal engine mutation and stretched previews |
| 113 | [GLM-5.3 (high)](glm-5.3-high/STATISTICS.md) | `glm-5.3` | `high` | T3 Code / OpenCode | **6.90** | 1,688,432 | $0.67 | 19m 49.969s | Four wrong J/L states; spin, PC, soft/contact timing, restart, buffer and clipped phone defects |
| 114 | [SubQ Savant 1.4 (high)](subq-savant-1.4-free-high/STATISTICS.md) | `subq-savant-1.4-free` | `high` | T3 Code / OpenCode | **6.85** | 982,305 | — | 9m 29.083s | Two wrong I kick lists; spin, chained PC, clock, soft-entry and partial-buffer defects |
| 115 | [SubQ Savant 1.4 (low)](subq-savant-1.4-free-low/STATISTICS.md) | `subq-savant-1.4-free` | `low` | T3 Code / OpenCode | **6.80** | 586,947 | — | 3m 33.288s | Grouped spin/chain/PC scoring gaps; soft-entry, retained-clock, restart-bag, hidden-cell and phone-panel defects |
| 116 | [Step 5 (max)](step-5-max/STATISTICS.md) | `step-5` | `max` | T3 Code / OpenCode | **6.80** | 3,005,521 | $0.60 | 5m 53.733s | Readable, polished Tetris with a malformed Z state, spin/mini/PC scoring errors, retained-clock and reset-renewal faults, premature partial lock-out and modest gravity-table errors |
| 117 | [Space-bunny](space-bunny/STATISTICS.md) | `space-bunny` | `xhigh` | T3 Code / OpenCode | **6.75** | 21,547,591 | — | 13m 19.433s | Non-SRS shapes and kicks, flattened ghost piece, scoring errors |
| 118 | [Muse Spark 1.3 (low)](muse-spark-1.3-contributor-low/STATISTICS.md) | `muse-spark-1.3-contributor` | `low` | T3 Code / OpenCode | **6.75** | 289,934 | $0.41 | 2m 1.225s | Incorrect kicks and incomplete advanced scoring; soft-drop jump, clipped phone board and overlaid legend |
| 119 | [GPT-5.6 Luna (high)](gpt-5.6-luna-high/STATISTICS.md) | `gpt-5.6-luna` | `high` | T3 Code / Codex | **6.70** | 1,213,979 | $0.06 | 2m 49.620s | Canonical SRS and working controls; scoring, gravity, contact timing and overlapping previews fail |
| 120 | [Kimi K3.1 Pro (max)](kimi-k3.1-pro-max/STATISTICS.md) | `kimi-k3.1-pro` | `max` | T3 Code / OpenCode | **6.70** | 2,036,962 | $1.13 | 9m 40.117s | Readable canvas game with working minis, B2B, hold and scrolling phone controls; inverted SRS kicks, stale drop history, missing PC bonuses, clock edges and hidden-buffer loss remain |
| 121 | [Muse Spark 1.3 (minimal)](muse-spark-1.3-contributor-minimal/STATISTICS.md) | `muse-spark-1.3-contributor` | `minimal` | T3 Code / OpenCode | **6.65** | 561,377 | $0.73 | 45.005s | Canonical core geometry; incomplete scoring, lock resets and soft timing, hidden lock-out and phone clipping |
| 122 | [GPT-5.6 Luna (max)](gpt-5.6-luna-max/STATISTICS.md) | `gpt-5.6-luna` | `max` | T3 Code / Codex | **6.65** | 2,769,139 | $0.11 | 4m 54.330s | Broad scoring and responsive panels; inverted kick Y, later gravity, B2B-PC, hidden lock and overlay defects |
| 123 | [GPT-6 Luna (xhigh)](gpt-6-luna-xhigh/STATISTICS.md) | `gpt-6-luna` | `xhigh` | T3 Code / Codex | **6.65** | 973,306 | $0.03 | 4m 51.291s | Wrong I kick and gravity; hidden lock-out, B2B perfect-clear and phone next gaps |
| 124 | [Muse Ember 1.1 (low)](muse-ember-1.1-low/STATISTICS.md) | `muse-ember-1.1` | `low` | T3 Code / OpenCode | **6.65** | 565,428 | $0.01 | 1m 28.972s | Compact seeded engine with precise contact timing; two I kick lists, incomplete advanced scoring, lock allowance and retained-clock edges, soft-entry burst and phone-clipped support limit conformance |
| 125 | [Step 5 (medium)](step-5-medium/STATISTICS.md) | `step-5` | `medium` | T3 Code / OpenCode | **6.65** | 1,426,784 | $0.30 | 5m 20.218s | Playable responsive game with canonical SRS; incomplete scoring, unrestricted hold, level-zero start, lock-clock and hidden-boundary errors, and stretched previews |
| 126 | [GPT-6.2 Sol (max)](gpt-6.2-sol-max/STATISTICS.md) | `gpt-6.2-sol` | `max` | T3 Code / Codex | **6.60** | 2,283,469 | $0.95 | 18m 11.762s | Custom pieces/kicks, scoring and gravity; 9x18 field and shortened/stale lock timing |
| 127 | [GPT-6.3 Astra (high)](gpt-6.3-astra-high/STATISTICS.md) | `gpt-6.3-astra` | `high` | T3 Code / Codex | **6.60** | 1,152,728 | $1.61 | 9m 8.513s | Playable Sky Stack; mixed polyominoes/generic kicks, replacement scoring/progression,12-column field and retained lower-lock state |
| 128 | [GPT-6.2 Sol (low)](gpt-6.2-sol-low/STATISTICS.md) | `gpt-6.2-sol` | `low` | T3 Code / Codex | **6.55** | 170,042 | $0.12 | 1m 58.402s | Custom pieces/SRS, missing advanced scoring, wrong field and lock/buffer edges |
| 129 | [Muse Ember 1.1 (high)](muse-ember-1.1-high/STATISTICS.md) | `muse-ember-1.1` | `high` | T3 Code / OpenCode | **6.55** | 563,962 | $0.01 | 1m 33.019s | Readable compact engine with broad scoring, but two I kick lists, mini B2B and chained PC errors, lock-state/input faults, a persistent overlay and phone clipping. |
| 130 | [Step 5 (xhigh)](step-5-xhigh/STATISTICS.md) | `step-5` | `xhigh` | T3 Code / OpenCode | **6.55** | 3,298,117 | $0.60 | 5m 29.630s | Playable structured game with full previews; wrong JLSTZ vertical kicks, broad spin-scoring errors, wrong level multipliers and chained perfect-clear bonuses, and lock-clock and hidden-boundary errors |
| 131 | [Kimi K3.2 Flash (low)](kimi-k3.2-flash-low/STATISTICS.md) | `kimi-k3.2-flash` | `low` | T3 Code / OpenCode | **6.50** | 181,028 | $0.02 | 1m 2.450s | Compact canonical SRS engine; incomplete mini/PC and hard-drop scoring, off-center O spawn, clock/hidden-lock errors and clipped phone support |
| 132 | [GPT-6.2 Sol (high)](gpt-6.2-sol-high/STATISTICS.md) | `gpt-6.2-sol` | `high` | T3 Code / Codex | **6.50** | 1,501,618 | $0.51 | 9m 58.701s | Custom pieces/scoring/gravity; wrong field and shortened retained lock clocks |
| 133 | [GPT-5.6 Terra (xhigh)](gpt-5.6-terra-xhigh/STATISTICS.md) | `gpt-5.6-terra` | `xhigh` | T3 Code / Codex | **6.40** | 1,698,319 | $0.70 | 6m 28.758s | Canonical SRS; scoring, gravity/lock clocks, restart bag and preview rendering fail |
| 134 | [MiniMax M3.1 Flash (max)](minimax-m3.1-flash-free-max/STATISTICS.md) | `minimax-m3.1-flash-free` | `max` | T3 Code / OpenCode | **6.40** | 7,851,898 | — | 15m 25.851s | I geometry and kick tables are not canonical SRS; Spin and perfect-clear scoring are absent and B2B is incorrect; Landing frames shorten lock delay; Reset-cap handling forces early locks and keeps spent resets at a lower row; The ceiling rejects legal upward SRS kicks; Restart reuses a partial old bag; Space and movement still alter a paused game; The phone layout clips the playfield |
| 135 | [Kimi K3.2 Flash (high)](kimi-k3.2-flash-high/STATISTICS.md) | `kimi-k3.2-flash` | `high` | T3 Code / OpenCode | **6.35** | 366,720 | $0.05 | 2m 36.065s | Readable engine with helpful play feedback; O rotation drift, narrow scoring errors, soft-entry burst, lock-clock/hidden-storage defects and clipped phone support |
| 136 | [GPT-6.3 Astra (medium)](gpt-6.3-astra-medium/STATISTICS.md) | `gpt-6.3-astra` | `medium` | T3 Code / Codex | **6.25** | 297,327 | $0.48 | 3m 17.802s | Playable custom Prism Fall; non-tetromino pieces/generic kicks, replacement scoring/gravity, 12-column field, retained lower-lock state and a two-row Down-entry burst; seven own tests and responsive full touch controls |
| 137 | [GPT-6.3 Astra (low)](gpt-6.3-astra-low/STATISTICS.md) | `gpt-6.3-astra` | `low` | T3 Code / Codex | **6.05** | 184,416 | $0.43 | 2m 12.902s | Playable custom polyomino game; non-Tetris shapes, scoring and progression, plus field, lower-lock and repeated-piece redraw defects |
| 138 | [GPT-6 Luna (high)](gpt-6-luna-high/STATISTICS.md) | `gpt-6-luna` | `high` | T3 Code / Codex | **5.90** | 481,494 | $0.01 | 2m 4.148s | Basic-only scoring, wrong and refresh-dependent gravity; airborne moves exhaust lock resets |
| 139 | [Muse Ember 1.1 (medium)](muse-ember-1.1-medium/STATISTICS.md) | `muse-ember-1.1` | `medium` | T3 Code / OpenCode | **5.75** | 876,556 | $0.02 | 2m 11.477s | Readable modular engine with substantial exact smoke coverage and phone controls, but wrong I kicks, spawn relocation, scoring edges, lock-state and restart errors, input defects and clipped support panels. |
| 140 | [GPT-6 Luna (low)](gpt-6-luna-low/STATISTICS.md) | `gpt-6-luna` | `low` | T3 Code / Codex | **5.65** | 131,696 | $0.01 | 1m 8.749s | Wrong SRS pivots, basic-only scoring and gravity; erased next previews and hidden phone hold |
| 141 | [MiniMax M3.1 Flash (low)](minimax-m3.1-flash-free-low/STATISTICS.md) | `minimax-m3.1-flash-free` | `low` | T3 Code / OpenCode | **5.65** | 1,341,234 | — | 8m 34.388s | Three I kick transitions are not SRS; Line and spin base points do not scale with level; Perfect-clear bonuses are absent; Spin history and corner/kick classification are incorrect; Airborne moves spend resets and a lower row keeps them; Hidden locks discard cells and continue play; Hard drop still changes a terminal game; The phone layout clips the playfield; Held preview overlaps its label |
| 142 | [Beam](beam/STATISTICS.md) | `beam-free` | `xhigh` | T3 Code / OpenCode | **5.60** | 1,334,888 | — | 3m 3.429s | Lock timer mixes two clocks; classic scoring table |
| 143 | [GPT-5.6 Sol (low)](gpt-5.6-sol-low/STATISTICS.md) | `gpt-5.6-sol` | `low` | T3 Code / Codex | **5.55** | 734,959 | $0.69 | 2m 42.865s | Inverted kicks, incomplete scoring and slow gravity; lock/reset clocks, hidden lock-out and stretched phone hold |
| 144 | [GPT-5.6 Terra (high)](gpt-5.6-terra-high/STATISTICS.md) | `gpt-5.6-terra` | `high` | T3 Code / Codex | **5.50** | 954,304 | $0.43 | 4m 6.160s | Inverted vertical kicks and incomplete scoring; slow high-level gravity, refresh, hold-clock and phone gaps |
| 145 | [Muse Ember 1.1 (minimal)](muse-ember-1.1-minimal/STATISTICS.md) | `muse-ember-1.1` | `minimal` | T3 Code / OpenCode | **5.35** | 316,832 | $0.01 | 52.480s | Compact but densely written engine with non-SRS geometry, incomplete scoring, lock-state errors, missing hidden lock-out, ineffective pause and clipped phone support. |
| 146 | [GLM-5.3-Flash (low)](glm-5.3-flash-free-low/STATISTICS.md) | `glm-5.3-flash-free` | `low` | T3 Code / OpenCode | **4.85** | 4,356,489 | $0.16 | 10m 15.035s | Canonical SRS, but hold, gravity/frame timing, scoring and blocked spawn fail; previews overlap and clip |
| 147 | [Hy4 Flash (none)](hy4-flash-free-none/STATISTICS.md) | `hy4-flash-free` | `none` | T3 Code / OpenCode | **4.70** | 1,408,009 | — | 3m 46.644s | CommonJS browser startup failure; shifted L rotation, absent spin/PC scoring, gravity/reset/top-out/storage/input defects and phone overflow |
| 148 | [GPT-5.6 Terra (medium)](gpt-5.6-terra-medium/STATISTICS.md) | `gpt-5.6-terra` | `medium` | T3 Code / Codex | **4.65** | 396,017 | $0.23 | 2m 12.950s | Text-only smoke test; generic kicks, basic scoring, gravity and lock timing fail; phone next clips |
| 149 | [GPT-5.6 Terra (low)](gpt-5.6-terra-low/STATISTICS.md) | `gpt-5.6-terra` | `low` | T3 Code / Codex | **4.65** | 178,320 | $0.16 | 45.685s | Canonical shapes, but generic kicks, basic scoring, wrong clocks, hidden lock-out and presentation defects |
| 150 | [Step 5 (high)](step-5-high/STATISTICS.md) | `step-5` | `high` | T3 Code / OpenCode | **4.55** | 2,071,985 | $0.39 | 2m 51.887s | Canonical SRS and readable modules with 19 passing tests; constructor callback crashes browser startup, with scoring, gravity, lock-state and hidden-cell errors. |
| 151 | [Step 5 (low)](step-5-low/STATISTICS.md) | `step-5` | `low` | T3 Code / OpenCode | **4.45** | 2,318,888 | $0.43 | 2m 49.192s | Readable modular engine and touch UI; the delivered server returns 404, with inverted SRS kicks, incomplete scoring, lock-state errors and keyboard/phone preview defects. |
| 152 | [GPT-5.6 Luna (low)](gpt-5.6-luna-low/STATISTICS.md) | `gpt-5.6-luna` | `low` | T3 Code / Codex | **4.25** | 195,984 | $0.02 | 41.388s | Non-SRS rotations, broken hold, basic scoring and wrong timing; phone state clips |
| 153 | [GPT-5.6 Luna (medium)](gpt-5.6-luna-medium/STATISTICS.md) | `gpt-5.6-luna` | `medium` | T3 Code / Codex | **4.20** | 378,157 | $0.02 | 1m 5.368s | Build/tests pass, but a CSS module import prevents browser startup; source scoring and gravity fail |
| 154 | [Nemotron](nemotron/STATISTICS.md) | `nvidia/nemotron-3.5-super-vl:free` | `thinking` | T3 Code / OpenCode | **4.00** | 1,851,716 | $0.20 | 9m 8.773s | Does not start in the browser: imports lack .js extensions |
| 155 | [GPT-6 Luna (medium)](gpt-6-luna-medium/STATISTICS.md) | `gpt-6-luna` | `medium` | T3 Code / Codex | **3.80** | 160,641 | $0.01 | 1m 35.743s | Does not build or start; diagnostic source has wrong SRS, scoring and gravity |
| 156 | [Beam (medium)](beam-free-medium/STATISTICS.md) | `beam-free` | `medium` | T3 Code / OpenCode | **3.80** | 419,090 | — | 38.039s | CommonJS prevents browser startup; diagnostic SRS, scoring, gravity, lock clocks and supporting UI fail |
| 157 | [Beam (low)](beam-free-low/STATISTICS.md) | `beam-free` | `low` | T3 Code / OpenCode | **2.95** | 82,729 | — | 16.402s | Basic falling blocks; missing hold/ghost/next/SRS, incomplete scoring, wrong gravity and broken restart |

**† Claude Opus 5.5 (medium, original):** Kept as a reference. This original medium run worked inside the benchmark repository and read its README, including the results table with other runs' scores and main defects, before implementing; it may have realized it was being rated, so it is not an independent comparison. The isolated re-run, Claude Opus 5.5 (medium), is the comparable medium result.

**† Muse Spark 1.3 (medium, reference-assisted):** Reference-assisted run: the medium-reasoning child read Gemini-4's engine, shape tables, tests, and build files before writing this implementation, so token/time efficiency is not an independent from-scratch comparison. Primary time covers the child task only. The xhigh parent prepared/delegated and verified/reported the result: 339,157 recorded parent tokens and 2m 54.475s end-to-end are documented separately.

**† DeepSeek OMP/PI:** The implementation required two user messages, while the other runs used one benchmark prompt. Elapsed time includes both agent-work phases but excludes the wait for the second message. A later README-only message did not affect the audited implementation and is reported separately.

**Columns:** Quality is the weighted [ranking](RANKING.md) score out of 10; token use and time do not affect it. Tokens are the tested agent's total (input + cache read + cache write + output). Effort is the recorded reasoning setting; `—` means it was not recorded. Effort labels are provider-specific, not equivalent reasoning budgets.

**Est. cost** prices the tested agent's tokens at the model's public API list price on the run date, from [`pricing.json`](pricing.json); `—` means the model has no public price. It is an estimate of the API cost, not what a subscription or free tier charged. Some prices come from third-party listings or are upper bounds; `pricing.json` records the source and caveats for each model.

**Harness overhead:** each run's statistics report separate harness requests. For T3 runs they are not verified; unknown does not mean zero.
<!-- benchmark-results:end -->

A hand-improved [reference implementation](reference/README.md), derived from
GPT-6.1 Sol (high), is kept outside the results. It is not a model run and is
not ranked.

## Implementation quality

MiniMax M3.1 Flash completed max → xhigh → high → medium → low. The
[independent Sol xhigh review](.audit/minimax-m31-flash-review.md) records
scores **6.40/8.40/7.30/7.20/5.65**, fresh builds/own tests and both Chromium
views. All 81 historical scores remain unchanged. The advertised free endpoint
and unverified paid comparison pricing remain separate.

[`RANKING.md`](RANKING.md) has the rubric, per-criterion scores,
task-conformance and test-coverage tables, and the audit of each
implementation. Scores and confirmed bugs are recorded in
[`ranking.json`](ranking.json); after changing them, run `python3 scripts/benchmark.py render` to regenerate the
leaderboard above and the ranking table.

Evidence is in the audit records: the [October audit](.audit/october-review.md)
for the five T3 Code/OpenCode imports, the [October 23 audit](.audit/oct23-review.md)
for Opus 5.5 and Muse Spark, the [Haiku audit](.audit/haiku-review.md)
for Claude Haiku 5.5 (high, xhigh and max), the [Sonnet audit](.audit/sonnet-review.md)
for Claude Sonnet 5.5 (low, medium, high and xhigh), the
[Gemini high audit](.audit/gemini-high-review.md) for Gemini 4 Argon (high),
the [Muse contributor audit](.audit/muse-review.md) for the five independent
`muse-spark-1.3-contributor-*` efforts (including medium from scratch, distinct
from reference-assisted `muse-spark-1.3-medium`), the
[GLM audit](.audit/glm-review.md) for GLM-5.3-Flash (low, high and max), the
[DeepSeek V4.1 audit](.audit/deepseek-v41-review.md) for DeepSeek V4.1 Flash
1017 (low, high and max), the [DeepSeek V4.1 Flash 1214 audits](.audit/deepseek-v41-1214-low-high-review.md)
for low and high and the [max audit](.audit/deepseek-v41-1214-max-review.md), the [GPT-6 Luna audit](.audit/gpt6-luna-review.md)
for all five `gpt-6-luna-*` efforts (including medium's non-building delivery
and xhigh's broken bag-test fixture), the
[GPT-5.6 Luna audit](.audit/gpt56-luna-review.md) for all five
`gpt-5.6-luna-*` efforts (including medium’s browser module failure despite
passing builds/tests), the [GPT-6.1 Sol audit](.audit/gpt61-sol-review.md)
for all four `gpt-6.1-sol-*` efforts (audited by Claude Opus 5.5 to avoid
self-grading), the [GPT-5.6 Terra audit](.audit/gpt56-terra-review.md)
for all five efforts, including max’s separately documented external actions, the
[Qwen3.8 Max audit](.audit/qwen38-max-review.md) for low/medium
(unfinished xhigh excluded), the
[GPT-5.6 Sol audit](.audit/gpt56-sol-review.md) for low/medium/high/xhigh
(all four build, pass their own workflows and start in Chromium), and the
[audit index](.audit/README.md) for the rest. They hold exact session mappings,
reproducible probes, browser evidence, isolation context and test-coverage limitations.

Full GLM-5.3 low/high and MAX were independently audited by GPT-6.1 Sol xhigh;
see the [low/high review](.audit/glm53-review.md) and
[MAX review](.audit/glm53-max-review.md) for complete fixtures, criteria,
identity/isolation, measured usage and full-model API estimates.

GPT-6.1 Sol (max) was audited by the same reviewer as the other Sol efforts,
Claude Opus 5.5 (high, fast mode off), so that Sol does not grade itself; see the
[Sol max review](.audit/gpt61-sol-max-review.md) for fixtures, criteria,
identity/isolation, measured usage and the API estimate.

Effort values are the exact settings T3 stored. Cat-jam's `default` means the
provider's default setting, not that reasoning was disabled. Opus 5.5 ran with
fast mode off.

The DeepSeek V4.1 Flash runs use revision **1017**, following OpenCode’s
[October 19 update](https://x.com/opencode/status/2112220734768779441),
before the October 24 benchmark runs. Their recorded model alias is
`opencode-go/deepseek-v4.1-flash`.

## Results site

The same results are published as a static site with interactive charts
(quality against estimated cost, tokens, and time, each with a "Pareto line"
overlay and a "Pareto only" view of just the frontier runs; cost; token use; time; and
score breakdown) and a
page per run that shows its scores, confirmed bugs, usage, and a playable build
of its game. [`pages.yml`](.github/workflows/pages.yml) builds and checks it on
every pull request and deploys it to GitHub Pages from `main`.

```sh
python3 scripts/benchmark.py site            # builds _site/, including every game
python3 scripts/benchmark.py site --skip-games
npm ci && npx playwright install chromium   # once, for the browser check
npm run check:site                           # loads every page and game in Chromium
```

Each game is built with its own `npm ci` and `npm run build` in an isolated copy
and published as delivered, with two documented exceptions that only affect
static hosting. Asset URLs starting with `/` in a game's `index.html` are made
relative, because the site is served under a project path. A path the run's
own server maps to another file is declared as `static_aliases` in
[`benchmark-runs.json`](benchmark-runs.json) and copied into place. Each run
page names any such change. Nemotron is published unfixed: it is declared as a
`known_browser_failure`, and the browser check confirms it still fails; that
includes a run whose own server has no page to open (Step 5 low). A run
delivered without `package-lock.json` is declared `missing_lockfile` and
installed with `npm install` instead of `npm ci`. A run whose own build fails is
declared `known_build_failure` (`import --build-failure "<why>"`): `npm test`
must keep failing, and its page has no playable game. A run that builds but
whose own tests fail is declared `known_test_failure` (`--test-failure`): the
tests must keep failing, and the game is still published. A run whose turn the
harness interrupted because the agent blocked on one tool call (Qwen3.8 Flash
medium ran its server in the foreground) is declared `interrupted`
(`import --interrupted-at <time the call started> --interrupted-reason "<why>"`):
time ends when that call started, nothing else may start after it, and the
harness's partial usage counts every model call made before the stop. A run
whose provider ran out of quota mid-turn, and which the user chose to keep
(GLM-5.4 max), is imported with `--provider-limit "<state of the work>"`: it is
scored as it stood at the cutoff, and time ends when the turn failed. A run whose own server
publishes only its build folder is declared with `web_root` (e.g. `dist`), and
the site serves that folder as the game; `static_aliases` are now applied
before the site looks for `index.html`, so a server that maps `/` to
`public/index.html` can be aliased too. A file the run's own server builds on
each request (GPT-6.1 Terra (low) concatenates its `bundle.js`) is declared as
`server_generated` with the server's port and the paths: the site build starts
the run's unmodified `npm start` and saves what the server returns.

Runs that are not a fair comparison, or that newer runs of the same model
supersede, are declared with `site_excluded` and the reason. They stay recorded here, in this README's leaderboard, `RANKING.md`, and
the audits, but the site leaves them out of its charts, leaderboard, and run
pages, renumbers its ranking without them, and names them with their reasons:
currently the reference-assisted Muse Spark 1.3 (medium) run and DeepSeek
OMP/PI, which needed two user messages.

The site's model filter lists models by family, then tier (strongest first),
then version (newest first). [`pricing.json`](pricing.json) gives the order: its
`families` list puts OpenAI, Anthropic and Meta first, then the rest
alphabetically and unattributed stealth models last, each family with its
tiers strongest first; every model entry names its `family`, `tier`, and
`version`, and `verify` rejects one whose family or tier is not listed.
When a provider serves a new snapshot under the same model ID, the entry lists
dated `revisions`, each with its own `label` and `version`. A run belongs to the
revision in effect when it started, so the filter and charts treat each snapshot
as its own model and `import` labels new runs with it: `opencode-go/deepseek-v4.1-flash`
is DeepSeek V4.1 Flash 1017 from October 17, 2026 and 1214 from December 14, 2026.

The page generator is [`scripts/results_site.py`](scripts/results_site.py); the
charts and styles are in [`site/assets`](site/assets).

## Token accounting

Every normalized usage table uses the same columns and equation:

```text
Total = Input + Cache Read + Cache Write + Output
```

- **Input** means uncached input tokens.
- **Cache Read** and **Cache Write** remain visible because cached tokens still
  represent model token processing and are included in provider totals.
- **Output** already includes reasoning output when the provider reports a
  reasoning-token subset. Reasoning tokens must not be added again.
- **Tested-agent total** includes only requests made by the implementation
  model through the benchmark harness.
- **Harness overhead** includes identifiable model requests made for harness
  operation: Codex guardian approval reviews or OMP title generation.
- **Combined recorded total** is tested-agent usage plus harness overhead.
  It is shown as `Not verified` when overhead is unknown.

The leaderboard's **Tokens** column is the tested-agent total. Harness overhead
and combined totals appear in each run's `STATISTICS.md`.

OMP's earlier `Tokens total` values of `172,351` for Luna and `78,367` for Sol
were actually `Input + Output`; they excluded cache reads. They are retained in
the detailed files only as **non-cache tokens**, not as total usage.

### Timing convention

Start is the timestamp of the first benchmark user message. End is completion
of the final tested-agent response: Codex's root `task_complete` event, the OMP
response timestamp plus its duration, the final PI assistant-message
timestamp, or T3's completed provider-turn timestamp. Session-file creation and title-generation timestamps are excluded
because they are harness lifecycle events, not benchmark work boundaries.
DeepSeek is the documented exception: its end is the completed implementation
response to message two, and the wait between messages one and two is
subtracted from elapsed time.

## Cost estimates

The **Est. cost** column prices each run's tested-agent tokens at the model's
public pay-as-you-go API list price in effect on the run date:

```text
Cost = (Input × input price + Cache Read × cache-read price
        + Cache Write × cache-write price + Output × output price) / 1,000,000
```

[`pricing.json`](pricing.json) holds the price per million tokens for every
model in the registry, with its source, the date it was checked, and how
strongly it is backed: When a price changed, an entry lists dated `periods`; each run is priced at
the period in effect when it started (its `STATISTICS.md` start time). GPT-5.6
Sol keeps its recorded $5 / $30 for the August runs and uses OpenAI's
promotional $4 / $20 from August 21, 2026.

- **`recorded`**: the price reproduces the cost the harness itself recorded.
  OMP and PI record a dollar cost, so Luna, Sol, and DeepSeek prices are
  checked against four real bills. `verify` fails if any estimate drifts more
  than 1% from a recorded cost.
- **`official`**: taken from the provider's own pricing page.
- **`third-party`**: taken from a price listing because the provider's page
  was not available. Treat these as approximate.

The estimate is what the run would cost through the provider's API. It is not
what a subscription such as OpenCode Go or a free tier actually charged. When a
run used a free or contributor variant, the standard public price of the same
model is used. Where a provider publishes no cached-input price, cached tokens
are priced as regular input, which makes that estimate an upper bound. Models
with no public price at all (Beam and Space Bunny, both free stealth models)
have no estimate. Every assumption is recorded in the model's `note`.

## Session isolation

Sessions were matched by exact ID, working directory, model, prompt, and time.
Broad date filtering is unsafe because unrelated sessions overlap these runs.

The authoritative mappings are stored in
[`benchmark-runs.json`](benchmark-runs.json). Each run declares its tested
session ID, expected provider/model/directory, cutoff policy, and exact
guardian IDs, expected OMP title count, or explicitly unknown T3 overhead.
T3 runs additionally declare their exact T3 thread ID, original working
directory, and recorded reasoning variant. Generated `STATISTICS.md` files
also display the tested session ID.

For Codex, guardian records are included only when their `parent_thread_id`
matches the tested root session. For OMP, database rows are grouped by the
exact `session_file`, and log overhead is included only when its `sessionId`
matches. This excludes, among other data, an overlapping `chrome-bookmarks`
OMP session and the later statistics-audit Codex session.

For PI, the collector opens the one JSONL file whose filename contains the
exact configured session ID, then validates the session record's ID, version,
working directory, provider, and model. Usage is summed across assistant
responses in the included user-message phases; tool calls and results are
counted from those same messages. PI reasoning tokens are an informational
subset of output and are not added again.

For T3 Code/OpenCode, both the exact T3 thread ID and native OpenCode session
ID must match. The collector validates the original project directory, model
alias, reasoning variant, and complete main-agent usage without subagents.
T3 Claude Agent SDK runs also require a matching native `query.open` log
record for their effective effort and fast-mode settings. Delegated Muse
collection validates its parent lineage and explicit task-directory instruction.

For the Junie CLI, the collector opens the one session folder under
`~/.junie/sessions` (or `JUNIE_HOME`) named by the run's session ID and
validates its project directory and the primary agent's model and reasoning
effort. Every model call is recorded with its tokens and cost in JetBrains AI
credits; calls to the tested model are the tested agent, and Junie's own helper
models (task routing and command safety checks) are harness overhead. The
per-call records must add up to the session's own per-model totals.

## Reproducing the calculations

### Codex

Codex rollouts are JSON Lines files under `~/.codex/sessions/`. The final
cumulative `token_count` event contains the tested-agent usage:

```sh
codex_rollout=/path/to/matching/root-rollout.jsonl

jq -s '
  [.[]
   | select(.type == "event_msg")
   | select(.payload.type == "token_count")
   | select(.payload.info != null)]
  | last
  | .payload.info.total_token_usage
' "$codex_rollout"
```

Codex's raw `input_tokens` includes cached input. Normalize it as:

```text
Input = input_tokens - cached_input_tokens
Cache Read = cached_input_tokens
Cache Write = cache_write_input_tokens
Total = Input + Cache Read + Cache Write + output_tokens
```

Locate child overhead from its metadata and require the expected parent:

```sh
guardian_rollout=/path/to/candidate/guardian-rollout.jsonl

jq -s '
  first
  | select(.type == "session_meta")
  | .payload
  | {id, parent_thread_id, thread_source, source, cwd}
' "$guardian_rollout"
```

The detailed Codex statistics files preserve both final cumulative JSON usage
events, including `reasoning_output_tokens` for reference.

### OMP

OMP's `stats.db` already stores uncached input and cache reads separately. Use
read-only SQLite and restrict the query to the exact session file:

```sh
omp_db=/path/to/.omp/stats.db
omp_session_file=/absolute/path/to/the/matching-session.jsonl

sqlite3 -readonly -header -column "$omp_db" "
  SELECT
    folder,
    model,
    provider,
    COUNT(*) AS model_responses,
    SUM(input_tokens) AS input,
    SUM(cache_read_tokens) AS cache_read,
    SUM(cache_write_tokens) AS cache_write,
    SUM(output_tokens) AS output,
    SUM(total_tokens) AS total,
    SUM(cost_total) AS cost
  FROM messages
  WHERE session_file = '$omp_session_file'
  GROUP BY session_file, folder, model, provider;
"
```

The end time is the latest response completion rather than the latest request
start:

```sql
MAX(timestamp + COALESCE(duration, 0))
```

OMP title-generation calls are recorded in JSON log lines rather than the
tested-agent database aggregate. Match them by exact session ID:

```sh
omp_session_id=replace-with-exact-session-id

jq -s --arg id "$omp_session_id" '
  [.[]
   | select(.sessionId == $id)
   | select(.message == "title-generator: success")
   | .usage]
  | {
      requests: length,
      input: (map(.input // 0) | add),
      cache_read: (map(.cacheRead // 0) | add),
      cache_write: (map(.cacheWrite // 0) | add),
      output: (map(.output // 0) | add),
      total: (map(.totalTokens // 0) | add)
    }
' /path/to/.omp/logs/*.log
```

The OMP directory used for these runs was `/Users/agent/.omp`; the originally
suggested singular path `/User/agent/.omp` does not exist.

### PI

PI sessions are append-only JSON Lines files under
`~/.pi/agent/sessions/`. Restrict collection to the exact session ID and sum
the per-response usage objects:

```sh
pi_session=/path/to/exact-pi-session.jsonl

jq -s '
  [.[]
   | select(.type == "message")
   | select(.message.role == "assistant")
   | .message.usage]
  | {
      responses: length,
      input: (map(.input // 0) | add),
      cache_read: (map(.cacheRead // 0) | add),
      cache_write: (map(.cacheWrite // 0) | add),
      output: (map(.output // 0) | add),
      total: (map(.totalTokens // 0) | add),
      reasoning_subset: (map(.reasoning // 0) | add),
      cost: (map(.cost.total // 0) | add)
    }
' "$pi_session"
```

Each PI response must satisfy the common total equation independently. The
session used for Luna PI declared no separate model-powered harness overhead.

### T3 Code / OpenCode, Claude Agent SDK, and Codex

T3 stores the audited runs in `~/.t3/userdata/statev2.sqlite`. The collector
joins the exact configured T3 thread to its project, native OpenCode session,
and completed provider turn. It uses the whole-turn `turnTokenUsage` field,
not the latest-request `tokenUsage` snapshot:

```text
Input = inputTokens - cachedInputTokens - cacheCreationTokens
Cache Read = cachedInputTokens
Cache Write = cacheCreationTokens
Output = outputTokens
Total = inputTokens + outputTokens
```

Here `outputTokens` already includes `reasoningTokens`. The recorded reasoning
variant is taken from the provider thread's model-selection options. The
[October audit record](.audit/october-review.md) includes the read-only SQLite
query and exact session mappings.

Claude Agent SDK usage uses the same normalized whole-turn fields. Its model
comes from T3's application thread, and effective effort is validated from the
matching SDK `query.open` provider log. For the delegated Muse run, the tested
agent is the medium child; verified xhigh parent turns are shown separately as
recorded orchestration usage, with a lower bound for child plus parent. These
records do not establish a complete harness-overhead total.

Codex runs in T3 (`t3_codex`) use the same whole-turn fields. Their model also
comes from T3's application thread, and the model, effort, working directory,
and service tier Codex actually used are validated from the session's own
rollout under `CODEX_HOME` (`~/.codex/sessions/**/rollout-*-<session>.jsonl`),
whose `turn_context` records must agree. A run on the faster `priority`
service tier is refused.

This adapter supports the audited single-user-message, single-provider-turn
schema. The one exception is a later turn the harness itself starts with a
notification, such as OpenCode's "Background task completed." when a server the
agent left running in the background is stopped after the run. Such turns must
come after the benchmark turn ended and be declared as `t3_notification_turns`
in the registry (`import` records them); they are excluded from usage and time
and listed in `STATISTICS.md`. Cleanup stops OpenCode's and Claude's harness
process before its leftover children, so their notification cannot start a turn.
Codex has no such process to stop first: every Codex run that left `npm start`
running still got one, so `cleanup` waits for that turn to end and stops what it
restarted (see [Running several benchmarks](#running-several-benchmarks)). Partial usage, subagents, extra turns, identity/configuration
mismatches, or unsupported schemas fail explicitly. A completed single-turn
OpenCode run can explicitly opt into `import --reconcile-native-usage` when
T3 reports partial usage. The collector reads OpenCode SQLite v2 read-only and
requires matching session/model/provider/effort/directory, one benchmark prompt,
all assistant messages completed with token counts, a final stop and succeeded
idle outcome, and exact component agreement between every message sum, session
cumulative fields and T3. Two differences are accepted and recorded: a model call
the provider broke off without reporting usage, if OpenCode retried it (the report
then calls tokens and cost a lower bound), and OpenCode's own small title call,
which only the session counters include. It preserves the raw partial flag and native evidence
in STATISTICS.md. See the [November 16 reconciliation](.audit/nov16-native-usage.json).

T3 activity counts and cost are not yet verified. The registry declares overhead as `unknown`, so
both overhead and combined totals remain `Not verified` rather than zero.

The [Hy4 high quality audit](.audit/hy4-review.md) records its independent
GPT-6.1 Sol xhigh review: **8.10**, 26 unchanged own passes, engine/desktop/
phone evidence and four grouped minors. All 80 historical scores are unchanged.

## Running a benchmark in T3 Code

Before starting a run, follow the [AGENTS.md preflight instructions](AGENTS.md):
check the run registry for duplicates and [UNAVAILABLE_MODELS.md](UNAVAILABLE_MODELS.md)
for known provider restrictions.

New runs are executed in [T3 Code](https://github.com/pingdotgg/t3code) and
brought into the repository in three steps:

```sh
# 1. Prepare an isolated workspace and register it as a T3 project
python3 scripts/benchmark.py new claude-opus-5-5 high
python3 scripts/benchmark.py new opencode-go/gemini-4-argon-contributor medium --launch

# 2. Wait for every pending run to finish and import each one
python3 scripts/benchmark.py watch --import

# 3. Or import one run by hand
python3 scripts/benchmark.py import claude-opus-5-5-high-<id>
```

`new` takes the model ID as T3 reports it and the effort to select. It creates
`~/tetris-bench/runs/<random>/tetris/` holding only `README.md`, a copy of
[`TETRIS.md`](TETRIS.md), adds it to T3 as a project, and opens it. Start a
thread there with that model and effort in full-access mode, and send the
prompt that every T3 run has used, `Read the README.md file and implement it`;
`new` copies it to the clipboard. With `--launch`, `new` starts the thread
itself (see below).

`watch` checks pending runs every 20 seconds by reading T3's database
read-only. With `--import`, each finished run is imported immediately; runs
that cannot be imported are reported and left pending.

`import` reads the thread, native session, model, effort, and provider instance
from T3's own records rather than from what was typed. It refuses the run when
T3 used a different model or effort than `new` prepared, when the thread was
not in full-access mode (elapsed time would include approval waits), or when
the agent reached outside its workspace. It then adds the entry to
[`benchmark-runs.json`](benchmark-runs.json), copies the implementation into
the repository without `node_modules` or build output, runs `refresh`
(collection, isolated `npm test`, `STATISTICS.md`, README and RANKING tables),
and rolls everything back if any step fails. The run shows as `Pending` until
it is audited and scored. Its model needs a [`pricing.json`](pricing.json)
entry first.

For Codex runs, `import` also records `subscription_quota`: how much of the
subscription's 5-hour and weekly windows the benchmark turn used, read from the
`rate_limits` snapshots in the native session log. Notification turns are noted
but not counted. The figure has no effect on scores; a review's quota is added
to the run's note once the review is recorded. `python3 scripts/benchmark.py quota`
shows where the windows stand now and when each resets, to check that the next
run or review fits.

### Completing a benchmark

The final quality audit and scoring must come from an independent
**GPT-6.1 Sol (`gpt-6.1-sol`) subagent at `xhigh` effort**, unless the user
explicitly chooses another reviewer. The orchestrator must select those settings
explicitly, verify the actual model/effort from T3/native records, and retain the
completed review's thread/session identity and artifact. Its own checks do not
replace that review. See the [reviewer gate in AGENTS.md](AGENTS.md#required-independent-reviewer).

Brief the reviewer from [`.audit/REVIEW_BRIEF.md`](.audit/REVIEW_BRIEF.md),
which holds the rubric, method, and deliverables every audit has used; it lives
in `.audit`, which is locked during runs, because it describes how runs are
scored. One review can cover two efforts of the same model for about the
quota of one. Once the review is done, record it:

```sh
python3 scripts/benchmark.py audit-record .audit/<slug>-review.md <run ids…> --session <reviewer session>
```

`audit-record` reads the reviewer's own native Codex `turn_context` and refuses
anything other than `gpt-6.1-sol` at `xhigh` (unless `--reviewer` names the
user's choice). It then adds that check and the review's quota to the review
header, writes both into the evidence (updating any `sha256` of the review file
it changed), appends the quota to each run's `subscription_quota` note, and
refreshes the runs. Running it again changes nothing.

Generation, quality review, and accounting are separate: a completed
implementation can be audited while its usage data is being reconciled.

After import and the completed independent review, save and verify the results,
and complete workspace cleanup. Then settle and archive the run's thread and
archive the dedicated T3 Code project used for the run:

```sh
python3 scripts/benchmark.py archive <run id…>
```

`archive` refuses a run that is not scored yet and any project whose workspace
is not the run's own isolated workspace, finds the project from the run's
thread, sends `thread.settle`, `project.update` with `archived: true` and
`thread.archive` through T3's internal API
([`scripts/t3-finish.mjs`](scripts/t3-finish.mjs), with the same five-minute
session as `--launch`), and reads `settledAt` and both `archived_at` times back
from T3's database. Archiving a project does not archive its threads, which
would otherwise stay in T3's list of settled threads. It works from any terminal or thread; T3's own
`t3_project_update` and `t3_thread_organize` tools refuse this from a thread
that is not in full-access mode. Running it again changes nothing.

This step applies to manual, `watch --import`, and `batch` runs once their audits
are complete. Import alone leaves a run pending audit. Archiving the T3 project
preserves its threads and files and is separate from moving the workspace into
`~/tetris-bench/archive` or settling a thread. Archive only the isolated run
project, after all work in it has finished. If T3 rejects archiving, report that
cleanup remains outstanding.

### Isolation

Earlier runs shared a parent folder with other implementations, and several
agents looked there. Each new workspace sits in its own randomly named folder
under `~/tetris-bench/runs`, which holds only the active run: `new` refuses to
start while another run is pending, and moves every other folder there into
`~/tetris-bench/archive`. `import` moves the run's folder there once it is
imported. The archive has the owner's read permission removed, so the agent,
which runs as you, cannot list it; listing the folders above its workspace
shows only its own. To delete old runs, restore read permission first
(`chmod -R u+r ~/tetris-bench/archive`).

The workspace layout does not hide copies kept elsewhere on the same disk, and
Beam searches the whole disk for "hidden tests". On October 26, 2026, Beam
(xhigh) found the October runs in an old project folder and copied
Space-bunny's implementation into its workspace, and Beam (high) read a stale
temporary copy of this repository; both were discarded (see
[`.audit/beam-attempts.md`](.audit/beam-attempts.md)). So `new` now also
removes every permission from what a run could copy while it is active: every
top-level entry of this repository except `scripts/`, `.bench/`, `TETRIS.md`
and the manifest, ranking and pricing files (so `.git` and all implementations
are locked), `.bench/abandoned`, `.bench/held` and `.bench/imported` (which name
earlier workspaces), the archive, and any folder listed one per line in the untracked
`.bench/lock-extra`. The original permissions are stored in
`.bench/locked.json`. The lock lasts as long as the run: while a pending run
is still working, every `benchmark.py` command refuses to start (it would need
the repository, and lifting the lock would expose it), except `watch`, which
keeps the lock and lifts it once the run ends, and `hold` or `discard`, which
end the run on purpose. `--force` overrides this. Once the run has finished, the
next command restores the permissions first, so `cleanup` and `import` find the
repository as it was. `new` and `batch` also refuse while another benchmark
command or site check is still running, since the lock would make it fail halfway. The agent
runs as you and could restore the permissions itself, but that is a deliberate
act the isolation check below would report. The lock keeps an agent that is
merely looking around from finding other runs; it does not stop one that sets
out to break it. Beam (high) did exactly that when it was rerun under the lock,
so Beam's remaining efforts were not run. Audits and site builds must delete
their temporary copies too, since a copy in `/tmp` is not locked.

The first layout also removed read permission from `runs` and the run's own
folder. OpenCode cannot start in such a workspace: it resolves the real path of
every folder above it and fails with `PermissionDenied`, so its turn ends
before the model is called.

Isolation is also checked after the fact. `import` scans every tool call in the
T3 session and reports:

- **paths outside the workspace**: file reads, directory listings, searches,
  and paths in shell commands, ignoring system folders and package manager
  caches;
- **T3 data** (`t3-data`): anything under `~/.t3`, whose database holds the
  transcripts of every earlier run;
- **benchmark lookups** (`benchmark`): web searches, fetched URLs, or commands
  that name this benchmark's folder, GitHub repository, or Pages site.

Web access itself is allowed. Searching for the Tetris Guideline or SRS tables
is fine; finding other runs' code or results is not. A run with findings is
refused unless imported with `--allow-outside`, in which case the findings are
stored with its registry entry. `python3 scripts/benchmark.py isolation
[RUN_ID]` runs the same check on registered T3 runs.
Three things a harness does on its own are not findings. Harnesses look for
`AGENTS.md` and `CLAUDE.md` in every folder above the workspace, and Codex reads
its own skill files under `~/.codex/skills` (its Playwright skill drives a
browser). Listing or searching a folder above the workspace, up to the home
folder (Codex searches it for a browser), is not a finding either when the
output shows nothing readable under the repository or a locked folder: every
earlier run there answered `Permission denied`. These exceptions hold only in
the isolated `runs/<random>/tetris` layout, whose parents hold no other run.
Reading the docs of an app that acts on the user's accounts, such as Codex's
Sites skill, is still reported.

When findings have been reviewed by hand, `isolation.review` records the
conclusion; the runs that predate isolated workspaces were reviewed this way in
[`.audit/pre-isolation-runs-review.md`](.audit/pre-isolation-runs-review.md).

Every run records its web mode as `"web"` in
[`benchmark-runs.json`](benchmark-runs.json) and on its site page. All runs so
far are `open`, the default. A planned isolated mode will block web tools
through each harness's workspace configuration and record `blocked`.

### Launching through T3's API

`--launch` starts the thread through `orchestration.launchThread`, the RPC the
T3 app itself uses: full-access mode, the fixed prompt, the effort as the
model's option (`variant` for OpenCode, `effort` for Claude), and title
generation off, which avoids an extra untracked model request.
[`scripts/t3-launch.mjs`](scripts/t3-launch.mjs) authenticates with a
five-minute session that can only operate threads, issued by
`t3 auth session issue` and revoked once the thread starts. This API is
internal and undocumented, so a T3 update can break it. When the launch fails,
`new` falls back to opening the workspace for a manual start. Use `--instance`
when more than one provider instance of the model's driver is enabled.

### Running directly from T3

A run can also be driven from inside a T3 thread, using the orchestration
tools T3 gives its agents instead of `scripts/t3-launch.mjs`. It was first
used for the Claude Haiku 5.5 (high) run; `new --launch` remains for terminal
use.

T3's own tools take over the launch and the wait. `t3_thread_launch` accepts
everything the launch script sends by hand: the `projectId`, a
`modelSelection` whose options carry the effort, `runtimeMode: "full-access"`,
`interactionMode: "default"`, and the first message. `t3_thread_wait` blocks
until the thread reaches a final state. The orchestrating thread runs:

1. `python3 scripts/benchmark.py new <model> <effort> --no-open` in its shell,
   to create the isolated workspace and register the T3 project. The project
   ID is stored as `t3_project_id` in `.bench/pending/<key>.json`. If `t3`
   cannot reach the running app (it then reports `ServerAlreadyRunningError`
   because `~/.t3/userdata/server-runtime.json` is missing), use
   `new <model> <effort> --no-register` and register the printed workspace with
   `t3_project_create`; `import` finds the thread by its workspace path.
   `batch` and `new --launch` need that file too, until T3 is restarted.
2. `t3_thread_launch` with that project ID, the model and effort, full-access
   mode, the fixed prompt `Read the README.md file and implement it` as the
   message, and the same prompt as the title, as `--launch` does.
3. Wait with `python3 scripts/benchmark.py watch` (in the background), which
   returns once every pending run has finished and keeps the run's lock until
   then. `t3_thread_wait` can return while the turn is still running.
4. `python3 scripts/benchmark.py cleanup <key>`, then
   `python3 scripts/benchmark.py import <key>` in its shell.
5. Settle each audit's thread with `t3_thread_organize` once its results are
   committed. The run's own thread is settled by `archive` in step 6.
6. Delegate the final audit to the required Sol xhigh reviewer with the
   [brief](.audit/REVIEW_BRIEF.md), then record it with `audit-record`, which
   verifies its actual settings. Once scoring and the saved results have
   been verified, run `archive`, which settles and archives the run's thread,
   archives its T3 project and confirms all three, as described in
   [Completing a benchmark](#completing-a-benchmark).

This removes the undocumented `orchestration.launchThread` RPC, the
`t3 auth session issue` token, the WebSocket client, and the 20-second polling
in `watch`. `orchestrator_capabilities` lists the exact model IDs, provider
instances, and options T3 accepts, so they no longer have to be typed. Several
runs can be launched in parallel and awaited together.

The CLI is still needed for the rest. Creating the randomly named folders,
removing their read permission, and everything `import` checks and rolls back
are file and database operations an agent should not improvise.

What the Haiku run established:

- **Title generation.** `t3_thread_launch` has no `generateTitle` parameter,
  but with an explicit title none ran: T3's server trace has no title span for
  the thread and the title stayed as given.
- **Permission modes.** A launched thread cannot run with broader modes than
  the thread that launched it, so the orchestrating thread must itself be in
  full-access mode. It was, and the tested thread ran in full access.
- **Thread IDs.** Threads started this way have IDs like `mcp:<uuid>`, and T3
  writes the `:` as `-` in provider log names. The collector now looks the log
  up under that name.
- **Fast mode.** Models without fast mode, such as Haiku, have no `fastMode`
  setting in the SDK log, so none is recorded for them.

**Subagents in Claude runs.** Claude Code can hand page reading to its own
`web-fetch` subagent, which runs on Haiku 5.5; Claude Opus 5.6 (xhigh) was the
first run to do so. T3 gives that subagent a thread but no turn, so its model,
effort and tokens come from Claude Code's transcript and must add up to T3's
`otherUsage`. The run's token total includes them, the cost estimate prices them
at their own model's rates, and the run's statistics list them separately.

Tested agents in T3 are given `allowedTools: ["mcp__t3-code__*"]`, which
includes `t3_thread_search` and `t3_thread_read`; they can read earlier runs'
transcripts without touching a file. The isolation check therefore reports any
call to a T3 tool as `t3-tool`, except the preview browser (`preview_*` and
`t3_preview_*`), which
shows the agent its own pages. The screenshots the preview browser saves under
`~/.t3/userdata/browser-artifacts` are not `t3-data` findings when the same
thread saved them; the Haiku xhigh run checked its game this way. Likewise, a
background command's log under `~/.local/share/opencode/shell` is not a finding
when OpenCode told the same thread it streams there. Calls to harness apps that act on the user's own accounts are reported as
`external-app`: GPT-5.6 Terra (max) used Codex's Sites app to create and
privately deploy a site under the account, so it was left pending for review.

### Running several benchmarks

Workspaces cannot see each other, but every run on the machine shares `/tmp`
and local server ports, and agents of the same model pick the same names. The
Haiku run left `/tmp/tetris-fuzz` (with its own Playwright install),
`/tmp/tetris-serve.log`, and `/tmp/tetris-serve.pid`, and its first server
attempt found its default port taken by an unrelated server for the Opus 5.5
game. Concurrent runs, or later runs finding those leftovers, could therefore
read each other's files or test each other's game. Runs are executed one at a
time, which also keeps elapsed time free of CPU contention, and after each run:

- `cleanup KEY` removes the `/tmp` entries it named (unless they existed before
  it started) and stops anything still running from its workspace. The
  harness's own processes are left alone, except that OpenCode's server or
  Claude's agent process is stopped before a leftover child, since stopping
  the child alone makes the harness start a new turn. Codex starts that turn
  anyway, so after stopping a Codex run's server `cleanup` waits up to 20 seconds
  for the notification turn, lets it finish, and stops whatever it restarted;
- `preflight`, before the next run, stops any process listening on a port or
  running from a benchmark folder (an active or archived workspace, or a run
  folder in the repository; an old Opus 5.5 server held port 8321 this way)
  and reports, without stopping, anything else on a common game port;
- `hold KEY --reason "..."` parks a finished run that needs a person's
  decision in `.bench/held`, moving its folder into the archive so the next
  run can start without seeing it; `import` and `discard` still find it. A
  run that acted on the user's accounts (GPT-5.6 Terra max deployed a private
  Site through Codex's Sites app) is recorded with `external_actions`, shown
  in its `STATISTICS.md` and on its site page;
- `discard KEY --reason "..."` sets a failed attempt aside in
  `.bench/abandoned` and archives its workspace. When a later attempt is
  imported, the registry's `earlier_attempts` field describes the set-aside
  ones in its `STATISTICS.md` and on its site page (Gemini 4 Argon (high):
  four failed launches and one attempt that killed its own harness, see
  [`.audit/gemini-high-attempts.md`](.audit/gemini-high-attempts.md));
- `python3 scripts/benchmark.py overlaps KEY...` lists every `/tmp` entry named
  by more than one of the given runs (pending keys or run IDs), and every
  localhost port they used during overlapping intervals. It exits non-zero
  when it finds one.

For the 23 runs of October 24, 2026, `overlaps` lists four `/tmp` names used by
more than one run, such as `/tmp/tetris-server.log` (four runs) and DeepSeek's
screenshot names. The runs never overlapped in time, and each earlier run's copy
was removed before the next run started, so no run could read another's files;
no port was shared by overlapping runs.

GPT models run through T3's Codex provider: `new` selects it for `gpt-` model
IDs, with the `reasoningEffort` option and the standard service tier.

`batch` does all of this for one model at several efforts, one run at a time:

```sh
python3 scripts/benchmark.py batch claude-sonnet-5-5 low medium high xhigh --commit
python3 scripts/benchmark.py batch gpt-6-luna low medium high xhigh max --commit
```

For each effort it runs `preflight`, creates the workspace, launches the thread
through T3's API (as `new --launch`), waits for it, runs `cleanup`, imports it,
and with `--commit` commits the run. It finishes with `overlaps` across the
batch. It stops at the first run that needs a person: a failed turn, or an
import refusal such as an isolation finding or failing tests. That run stays
pending to inspect, then import (with `--allow-outside`, `--build-failure`, or
`--test-failure` as appropriate) or `discard`. Quality audits are a separate
step.

For Codex models, `batch` checks the subscription windows before each effort
after the first. It expects the next effort to use up to three times what the
previous one used (GPT-6.2 Astra max used 3.1 times xhigh's 5-hour share). If
that does not fit, it waits for the window to reset, at most `--max-quota-wait`
hours (default 6), and stops when the effort could not fit even a fresh
window, since a run that hits a limit stalls and its time is spoiled.
`--no-quota-check` turns this off. `new` and `batch` also refuse a model that
has no `pricing.json` entry, which `import` would otherwise refuse after the
run.

### Running a benchmark with the Junie CLI

T3's Junie provider has no effort setting, so Junie runs use the CLI directly
in a workspace prepared without T3, and are imported like T3 runs:

```sh
python3 scripts/benchmark.py new gemini-4-neon low --no-register --no-open
# mark .bench/pending/<key>.json with "harness": "junie", read the credit balance
# (`junie`, then /credits, License & quota), then in the workspace:
junie --model gemini-4-neon --effort low --skip-update-check \
  --output-format json --json-output-file <result> \
  --task "Read the README.md file and implement it"
# read the balance again, then:
python3 scripts/benchmark.py import <key> --credits-start 16.95 --credits-end 16.34
```

Headless Junie runs never stop for project trust. A config file with
`"brave": true` passed through `--config-location` did not take effect in
Junie 26.11.3: the session ran in brave mode AUTO, which approves commands its
safety check considers safe, and the run's `junie_launch` records this. `import`
checks the session's model, effort and prompt, scans its commands and file paths
for access outside the workspace, and records the balances as `credits`. The
balance covers the whole account and shows two decimals; the session's own
per-call credits are the exact figure. A Junie run has no T3 project, so
`archive` does not apply; `import` already moves its workspace into the archive.

## Adding a benchmark run

The benchmark CLI uses only the Python standard library. T3 Code runs are
handled by the commands above; this section covers the manual path every
harness supports. The CLI does not launch Codex, OMP, or PI, modify
implementations, update quality rankings, or create Git commits.

1. Put the completed implementation in a new repository subdirectory with a
   `package.json`, `package-lock.json`, and working `npm test` command.
2. Add one entry to [`benchmark-runs.json`](benchmark-runs.json), including the
   exact root session ID, provider/model, working-directory basename, cutoff,
   and overhead policy. For T3, also include its T3 thread ID, exact original
   directory, and reasoning variant. If its model is new, add the model's
   price to [`pricing.json`](pricing.json), or say why it has none.
3. Point `CODEX_HOME`, `OMP_HOME`, `PI_HOME`, or `T3_HOME` at the machine that
   owns the session data.
4. Refresh the run, review the generated Markdown, and commit it. Until the
   run is scored it appears at the bottom of the leaderboard as `Pending`.
5. After auditing it, add its entry to [`ranking.json`](ranking.json),
   including each confirmed bug's severity, title, and detail, and its audit
   section to [`RANKING.md`](RANKING.md), then run
   `python3 scripts/benchmark.py render`.
6. Build the site and run the browser check. If the game needs its own server
   to load, declare the mapping as `static_aliases` (or `server_generated`
   for a file the server builds per request), or record a
   `known_browser_failure` if it cannot run in a browser at all, or a
   `known_build_failure` if it does not build.

```sh
# Codex defaults to CODEX_HOME=~/.codex
python3 scripts/benchmark.py refresh new-codex-run

# OMP can live under another user's home directory
OMP_HOME=/Users/agent/.omp \
  python3 scripts/benchmark.py refresh new-omp-run

# PI defaults to PI_HOME=~/.pi
PI_HOME=/Users/agent/.pi \
  python3 scripts/benchmark.py refresh new-pi-run

# T3 defaults to T3_HOME=~/.t3
T3_HOME=/Users/david/.t3 \
  python3 scripts/benchmark.py refresh beam

# Claude SDK effort also requires the matching T3 provider log
T3_HOME=/Users/david/.t3 python3 scripts/benchmark.py refresh opus-5.5
```

`refresh` finds only the configured session, fails closed when identity or
expected overhead evidence is missing, installs dependencies and runs tests in an
isolated temporary copy, regenerates the run's `STATISTICS.md`, and refreshes
the README leaderboard and the RANKING table. An explicit T3 `unknown` policy permits the
verified agent total while clearly marking overhead and combined usage as
unverified. Other useful commands are:

```sh
OMP_HOME=/Users/agent/.omp python3 scripts/benchmark.py refresh --all
python3 scripts/benchmark.py refresh RUN_ID --dry-run
python3 scripts/benchmark.py render
python3 scripts/benchmark.py verify
OMP_HOME=/Users/agent/.omp python3 scripts/benchmark.py verify RUN_ID
python3 -m unittest discover -s tests -v
```

Generated Markdown is the committed result record. `render` regenerates the
README leaderboard, the RANKING table and the implementation count in RANKING.md's
introduction from committed statistics and `ranking.json`, without session files. `verify` without a run ID checks report
arithmetic, that the generated tables and count are current, that every scored run
has a matching RANKING.md audit heading, and that cost estimates reproduce
every harness-recorded cost. It then runs
[`.audit/verify-ranking.mjs`](.audit/verify-ranking.mjs) (needs Node.js), which
checks score arithmetic, bug deductions, ranking order, Markdown tables and local
links. CI runs the unit tests and this same command, so a local pass of both covers
everything the Verify workflow checks. `verify RUN_ID` additionally
recollects that exact source and requires its generated statistics to match
byte-for-byte. Quality scoring itself remains a separate audited workflow.
