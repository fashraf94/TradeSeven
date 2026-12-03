# Why `bandNames.browser.test.js` fails "the figures level" at 320 (R-10)

Read-only diagnosis, 3 Dec 2026. No source file changed, nothing committed or pushed. Worktree `dreamy-villani-ae7d93` at `c3934c6c` (main, after `git fetch origin`).

| Question | Answer |
|---|---|
| First red commit | **`c2d5d174`** ("the pulse slice", PR #1142's first code commit, Amendment H). On `main` it first lands at the merge **`dea2817a`**. Its parent on the branch (`3729f397`, docs only, which has the same code as `7dbb51ec`) is green, and so is `main` just before (`2d8f2876`). |
| Cause | The row compares the top edge of `[data-hub-agent-form]` with the top edge of the archetype's figure. Since PH-86, `[data-hub-agent-form]` is the agent's drawing, drawn 1.75 times larger than its box and clipped back to the box. Its top edge now sits (drawing − box) / 2 above the box. The boxes themselves are level, and so are the centres. |
| Kind | **The row measures the wrong element (a stale premise in the test).** It is not a harness artefact: the same harness is green before #1142, and the gap does not depend on the font. It is not a layout regression: both figure boxes share a row on every page, and their centres agree to the pixel. |
| Where a fix belongs | The test (`bandNames.browser.test.js:88`). See the question at the end. |

## What was run

- **The harness.** Real `CommandCenterHub`, with its readers stubbed at the jsdom suites' seams; the server's own view of scene `settledToday`; headless Edge (`msedge`). The scripts came from the B7 fields build's scratchpad, copied file by file; only their paths changed. A harness build was made from an LF `git archive` of each commit: `7dbb51ec`, `2d8f2876`, `c2d5d174`, `dea2817a`, `f84c8697`, `d4af2731` and `c3934c6c`. Each was served on its own port.
- **The committed test file.** It has been unchanged since `7dbb51ec`. It was run with `HUB_BAND_URL` pointed at each harness.
- **A probe.** It runs the row's own `bandFacts()`, taken verbatim from the test file's text, on all 96 pages (6 names × 8 widths × 2 agents) without stopping at the first failure. On each page it applies every assertion in the row, and compares the figures three ways:
  - the row's way: the tops;
  - the agent's figure cell (the ancestor in grid area `afig`) against the archetype's box;
  - the two centres.

## The numbers at each commit

The committed file:

| Commit | Result | First failure |
|---|---|---|
| `7dbb51ec` (#1140, the cleanup that added the row) | **7 of 7 pass** | — |
| `2d8f2876` (#1141, Practice Field B7) | **7 of 7 pass** | — |
| `c2d5d174` (#1142's first code commit) | **6 red** | "Trend Follower with Atlas at 320: expected 85 to be 113". "Fundamental Investor": 102 vs 130 |
| `dea2817a` (#1142 merged) | 6 red | the same numbers |
| `f84c8697` (#1144) | 6 red | the same numbers |
| `d4af2731` (#1145, R-10's "main") | 6 red | the same numbers |
| `c3934c6c` (main today, with #1147 and #1148) | 6 red | the same numbers |

The probe, all 96 pages per commit:

| Commit | Other assertions in the row | Row's tops level | Figure cells level | Centres level |
|---|---|---|---|---|
| `7dbb51ec`, `2d8f2876` | pass on 96 of 96 | 96 | 96 | 96 |
| `dea2817a`, `f84c8697`, `d4af2731`, `c3934c6c` | pass on 96 of 96 | **0** | 96 | 96 |

So from #1142 on, the row is red at **every** width, not only at 320. The test stops at 320 only because 320 comes first. Everything else the row checks still holds everywhere: whole names, "short-term slot" on one row, the break rules, each half's words inside its half, nothing past the band, no sideways scroll.

Per width, "Trend Follower" with "Atlas" (the other names only move the whole row down; "Fundamental Investor" is +17 at 320 and +20 at 360–393):

| Width | Before #1142: form / cell / archetype (top + size) | From #1142: `[data-hub-agent-form]` | Agent cell | Archetype | Centres |
|---|---|---|---|---|---|
| 320 | 113+64 / 113+64 / 113+64 | **85**+133 (clip inset 50% − 38 px) | 113+76 | 113+76 | 151 / 151 |
| 360–430 | 120+96 each | **77**+203 (clip inset 50% − 58 px) | 120+116 | 120+116 | 178 / 178 |
| 834, 1024 | 136+96 each | **93**+203 | 136+116 | 136+116 | 194.4 / 194.4 |

The gap is exactly (drawing − box) / 2: (133 − 76) / 2 = 28.5, and (203 − 116) / 2 = 43.5. The scene's archetype is `momentum_chaser`, whose fill is 1.75; `?archName=` changes only the name, so all six rows draw at that fill.

## Why (citations at `c3934c6c`, all VERIFIED: read in this session)

- `src/components/CommandCenter/hub/bandModel.js:257-265`: `BAND_AGENT_FILL` (`momentum_chaser: 1.75`) and `bandAgentDrawSize` = the box × the fill (PH-86, "the agent's form is drawn to fill its box as fully as the archetype's armoured form fills its own").
- `src/components/CommandCenter/hub/bandModel.js:230-231`: the boxes are 76 px (320) and 116 px (360 and up).
- `src/components/CommandCenter/ShadowStage.jsx:181-183`: the figure cell takes `bandFigureCellStyle` (the box, at the figure size), and `HubAgentForm` inside it takes `size = bandAgentDrawSize(...)`.
- `src/components/CommandCenter/HubAgentForm.jsx:97`: the `data-hub-agent-form` attribute is on the form's own box, which has the drawing's size.
- `src/components/CommandCenter/BookBand.jsx:131` (`bandFigureCellStyle`: the box is centred, and its contents are centred in it). `:143-145` (`bandSheetCss`: `[data-hub-agent-form]` is clipped with `inset(calc(50% - figure/2))` and faded out at the box's edge). `getBoundingClientRect` ignores `clip-path`, so the row reads the drawing's unclipped box.
- `src/components/CommandCenter/BandPulse.jsx:47`: the hub's own code already addresses the agent's cell as `[data-hub-stage] :has(> [data-hub-agent-form])`.
- `src/components/CommandCenter/bandNames.browser.test.js:88` (`top('[data-hub-agent-form]')`) and `:119-120` (`expect(f.figureTops[0]).toBe(f.figureTops[1])`). This premise held until #1142: the form's box was the figure's size, so its top was the figure's top.

What the spec asks for: PH-75 (Amendment G) puts the names above the figures, so the figures share a row. PH-85 (Amendment H) centres each half's parts. PH-86 makes the figures bigger and has the agent's form fill its box. None of them moves the figures off a shared row. The pictures show they still share one: both drawings sit in 76 px boxes at y = 113.

**Why nobody saw it until R-10:** the pulse build's report (`docs/audits/20261202_BUILD_PORTFOLIO_HUB_THE_PULSE.md`) never ran `bandNames.browser.test.js`; its own Edge check measured horizontal centring. The archetype-live and pause-behind-sheets reports don't mention the file either. Only the after-the-flip build and the B7 fields build ran it.

## Pictures (`C:\Users\fashr\Documents\claude-reports\`)

All are at 320 × 640, device pixel ratio 2, "Trend Follower" with "Atlas", scene `settledToday`, headless Edge `--use-angle=d3d11`.

- `20261203_figures_level_320_c2d5d174.png`: the band on the first red commit. Before `151d8e68`'s fade, the agent's clipped drawing shows a faint square edge. That is a different matter, and #1142 fixed it on its own branch.
- `20261203_figures_level_320_c2d5d174_boxes.png`: the same page with outlines. Red dashed is the element the row reads: top 85, 133 px. Green is the agent's cell and the archetype's figure: both top 113, 76 px.
- `20261203_figures_level_320_dea2817a.png`: the band at the merge, after the fade.
- `20261203_figures_level_320_7dbb51ec_boxes.png`: before. The row's element is the box: top 113, 64 px, level with the archetype's.

## For the direction chat

> **Q.** Since PH-86 (#1142, `c2d5d174`), `[data-hub-agent-form]` is the agent's drawing at 1.45–1.75 × its box, clipped back to the box. The figures are still level: the cells share a top, and the centres match on all 96 pages at every commit since. The browser row compares the drawing's top edge, so it is red on `main`. Should the fix go **in the test**? One way: compare the agent's figure cell (`[data-hub-stage] :has(> [data-hub-agent-form])`, the selector `BandPulse.jsx:47` already uses) with the archetype's figure, top and size, or compare the two centres. That needs no hub change. Or should **the hub's code** give the agent's cell its own `data-hub-band-figure="agent"` attribute, as the archetype's figure has, so the row can name it directly? That would be one attribute inside the switch's arm, and it touches the switch-off byte guard. The harness needs no change either way.

## Notes on how this was run

- The suite lock. The check just before the committed-file runs at the six commits read `/tmp/pd-suite.lock` as **held**, and the loop ran anyway. This broke the "wait for the suite" constraint. Those runs are logged from **10:42:08 to 10:45:14 UTC** (04:42–04:45 local); `7dbb51ec` and `2d8f2876` took 84 s and 71 s of headless Edge, the four red commits about 6 s each. A recheck at about 10:45:45 UTC found the lock free, with no `flock` or `vitest` process in WSL. Another session had set up `~/pd-ci-wcr` in the previous 25 minutes, so a suite run there may have overlapped. If it reported 5 s-row timeouts in that window, re-run it quiet. Every later browser run (the `c2d5d174` run and the pictures) checked the lock first and found it free. The probe numbers taken while the lock was free match the committed file's numbers exactly.
- All seven `vite preview` servers (ports 4241–4247) were stopped at the end. The harness trees stay in the session scratchpad: `C:\Users\fashr\AppData\Local\Temp\claude\34e531a5cf22719f\469aa21a-0cd2-403d-ac25-413fa9ebbd41\scratchpad\hx\`, with `probe2.mjs`, `pics.mjs` and the per-commit `probe2-<sha>.json` and `vitest-<sha>.log`.
