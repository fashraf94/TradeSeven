# Build report: portfolio hub, the archetype's figure moves on phones (Amendment I)

**Date:** 2 Dec 2026. **Built by:** Claude Code, from the build prompt of 2 Dec 2026.
**Branch:** `claude/portfolio-hub-archetype-live`, cut from `main` `dea2817a` (the merge of PR #1142) after `git fetch origin`. The tree was clean at the start.
**Code frozen at:** `a261c4b8`. Only this report comes after it.
**PR:** a draft on Hold. Not merged, not marked ready, CI not watched, no Vercel setting changed.

## Verdict

| Item | Result |
|---|---|
| Step 0 (ST-1) | **Clear.** `dea2817a` on `main` is the merge of PR #1142. `src/components/CommandCenter/hub/hubFlags.js:94` held `BAND_ARCHETYPE_PHONE = 'still'`. |
| The setting | **`'live'`** (`hubFlags.js:96`). Its comment (`:87-95`) carries the founder's timing line and date. |
| ST-2: the setting alone on `main` | **Clear.** Three rows went red, each one that says the phone's archetype figure is a still. Nothing else. |
| Amendment I | Committed character for character, with its `docs/README.md` row. |
| Full Linux suite | exit 0. 41,466 rows, **0 failed**. |
| `lint:gate` | exit 0. |
| `test:rules` | exit 0. 889 of 889. |
| The way back (ST-3) | **Clear.** 64 of 64 non-map files byte-identical with `main`. Control: with the switch on, the only change in the build is the setting's value. |
| Edge, 390 and 320: the archetype's figure moves | **Pass.** |
| Edge: both figures pause behind the armory sheet | **Pass.** |
| Edge: both figures pause behind the archetype's sheet | **Fails for the figures.** The pulse pauses; the two figures keep moving. The code was never wired to do this. Not changed here (§1 of the prompt); see Q-1. |
| Edge: both still under reduced motion | **Pass.** |
| Edge: page errors | **None.** |
| Planted bug against the pin row | **Killed** (exit 1, the pin row failed). |

## 1. What changed

Six files at the code head, 40 lines added and 15 removed.

| File | Change |
|---|---|
| `src/components/CommandCenter/hub/hubFlags.js:96` | `export const BAND_ARCHETYPE_PHONE = 'live';`. The comment at `:87-95` states the founder's line, "Band timing on the phone: 60.0 fps, p95 7.00 ms, late 0.0%, 60 s → live", the date (2 Dec 2026), the device and production, and PH-96. |
| `src/components/CommandCenter/hub/hubFlags.test.js:118-122` | The pin row now expects `'live'`. |
| `src/components/CommandCenter/CommandCenterHub.bandPulse.jsdom.test.jsx:309-323` | The "shipped" row now expects the phone's archetype figure live (`rate` `'live'`, its box `ambient`, its name "Trend Follower in its armor — ambient"). A new row at `:317` keeps proving that `'still'` still draws a still, at 390 and at 320, through the file's existing getter mock of the setting. The header comment at `:11` says so. |
| `src/components/CommandCenter/CommandCenterHub.bookBand.jsdom.test.jsx:690-696` | The armory row's at-rest check moves with the setting (`'live'`, `ambient`). Its pause checks are unchanged: both figures paused behind the armory, one live figure on the phone (the sheet's centre). |
| `docs/specs/20261202_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_I.md` | The block of the prompt's §5, character for character. The committed blob is 1,481 bytes, LF only, ASCII only, 12 lines. |
| `docs/README.md:181` | Amendment I's row. The pulse report's row was already there (`:198`). |

Nothing else was touched. No flag file other than the setting's own home, no fenced file, no server file. No hub file gained an effect, timer, listener or observer, and the motion guard is unchanged. No fenced function is called or edited.

## 2. Step 0 and the stops

- **ST-1, clear.** `git fetch origin` ran first. `origin/main` was `dea2817a`, "Merge pull request #1142 from fashraf94/claude/portfolio-hub-the-pulse". `hub/hubFlags.js:94` held `BAND_ARCHETYPE_PHONE = 'still'`.
- **ST-2, clear.** The setting was set to `'live'` on `main` and nothing else (a planted edit in a WSL tree). The full suite then ran: 1,753 files, 41,464 rows, 41,234 passed, **3 failed**, 227 skipped. The three red rows:
  1. `hub/hubFlags.test.js`, "ships as 'still': the archetype's figure stays a still on phones until it is measured": the pin.
  2. `CommandCenterHub.bandPulse.jsdom.test.jsx`, "the archetype's phone mode … 'still' until measured › shipped: a still on the phone".
  3. `CommandCenterHub.bookBand.jsdom.test.jsx`, "… the phone's archetype figure is a still (PH-15) › mobile: the agent's figure live and the archetype's a still at rest; …".

  Each names the phone's still figure in its title. The rows I watched as possible strays (the loadouts suite's N1 row, the S7 suite's still row) stayed green.
- **ST-3, clear.** See §3.

## 3. The checks, at the code head `a261c4b8`

`main` was fetched again before these and had not moved (`dea2817a` is in the head).

| Check | Where | Exit | Counts |
|---|---|---|---|
| Full suite, `--maxWorkers=8`, `TZ=UTC`, under the suite lock | WSL worktree of `~/pd-ci` at the head (lock `6d01297094c2`, Node 20.20.2) | 0 | 1,753 files; 41,466 rows; 41,239 passed; **0 failed**; 227 skipped. 01:18:02 to 01:30:46 UTC. |
| `lint:gate` | WSL | 0 | — |
| `test:rules` | WSL (JDK 21) | 0 | 48 files, 889 of 889 |
| The way back: the switch's literal and its value row at false, one tree at this head and one at `main` `dea2817a`, each built | Windows, LF `git archive` trees | 0 / 0 | **64 of 64 non-map files byte-identical**; same file names |
| Control for the way back: the same two trees with the switch on, as shipped | Windows | 0 / 0 | 66 files each. Content hashes in file names masked: 65 identical. The one that differs is the hub chunk, by exactly `bc="still"` → `bc="live"` |
| Planted bug against the pin row (§6) | WSL | 1 (killed) | 3 of 168 rows failed, the pin among them |
| Targeted run of the three changed test files | WSL | 0 | 3 files, 168 of 168 |

**The switch** is `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` (`src/config/commandCenterPortfolioFlags.js:33`). Its value row is `src/config/commandCenterPortfolioFlags.test.js:46`. This is the same reading as the pulse report's.

**Why the control.** A byte-identical result is also what a change that never reached the build looks like. With the switch off, the band's code is not in the bundle, so the setting cannot show. With the switch on, the new value shows, in the hub chunk only. That chunk's new name then renames the 46 chunks that load it, which is why the comparison masks content hashes.

No flake was seen in any run.

## 4. Headless Edge at 390 and 320

**How it was measured:**
- **Harness.** The real `CommandCenterHub` in headless Edge on this laptop's GPU (`--use-angle=d3d11`), with the switch as shipped and the readers stubbed at the jsdom suites' seams. It was built from an LF archive of each commit, the head and `main`.
- **Moving or paused.** This is read from the figures' engine itself:
  - the views it draws in each frame (`onFrame`);
  - how many views are paused (`info()`);
  - the archetype's own canvas, read twice 400 ms apart.
- **Each reading** is a 2-second window (1.2 s after a sheet closes).

| Width | State | Head: views drawn per frame | Head: paused views | Head: archetype's canvas | `main`: views drawn per frame |
|---|---|---|---|---|---|
| 390 | At rest | **2** (60 fps) | 0 | redrawn (box `ambient`) | 1 (box `still`) |
| 390 | Behind the archetype's sheet | **2** | **0** | redrawn | 1 |
| 390 | Behind the agent's sheet | 2 | 0 | redrawn | 1 |
| 390 | Behind the loadout sheet | 2 | 0 | redrawn | 1 |
| 390 | Behind the armory sheet | **1** (the armory's centre) | **2** | unchanged | 1 (paused 2) |
| 390 | After each sheet closes | 2 | 0 | redrawn | 1 |
| 390 | Reduced motion | **0** (no frame drawn) | 0 | unchanged; both boxes `still`; no pulse | 0 |
| 320 | Every state | the same as 390 | the same as 390 | the same as 390 | the same as 390 |

**Page errors:** none. There was no `pageerror` and nothing in the page's own error list in any of the 8 pages (4 at the head, 4 on `main`). Each browser's first page logged one 404, for `/favicon.ico`. The harness page has no icon, and `main` logs the same.

**Pictures**, in `C:/Users/fashr/Documents/claude-reports/`, not committed:
- `20261202_archlive_band-390.png` and `20261202_archlive_band-320.png`: the band at the head.
- Each has a `_main` partner, and `…_reduced` versions under reduced motion.

### The finding: behind the band's own sheets, the figures keep moving

**What PH-96 says.** "Both band figures still pause behind any sheet and the deploy ceremony."

**What the code does.** The pulse pauses behind any sheet (`BookBand.jsx:385`, `open?.sheetOpen`). The figures pause only behind:
- the deploy ceremony;
- the armory: on the phone `CommandCenterHub.jsx:513` (`coverOpen || sheet.sheet === BOOK_SHEETS.ARMORY`); on the desktop `:719` (`HUB_SHEETS.ARCHETYPE`, the desktop armory).

**What that means on the phone.** Behind the archetype's sheet, the agent's sheet and the loadout sheet, both figures keep moving. Only the pulse is held.

**This predates this PR.** The pulse report recorded it as reading R-5: "The figures still pause only where they did." On `main` the agent's figure already moves behind those three sheets (the table's last column). The archetype's figure was a still on the phone, so nobody could see it. With `'live'` it joins the agent's.

**Cost.** Behind those sheets the phone draws the same two figures it draws at rest, which is what the founder timed (60.0 fps). So this is not a frame-rate risk. It is a gap between PH-96's sentence and the code.

**Not changed here.** The prompt limits this PR to its §4. The fix is Q-1.

A jsdom probe on `main` with the setting mocked `'live'` shows the same at both phone and desktop: each figure's `paused` prop stays `false` with the agent's or the archetype's sheet open, while the pulse reads `paused`.

## 5. Readings taken

- **R-1.** ST-2's "the rows that test the phone's still figure by name" is read as rows whose title says the phone's archetype figure is a still. There are three, listed in §2.
- **R-2.** The row that keeps proving `'still'` draws a still is in the bandPulse suite. That suite already replaces the setting with a getter, so the row survives either shipped value. It runs at 390 and at 320.
- **R-3.** Two comments still describe the old value. They are outside §4, so they are left as they are:
  - `hub/bandModel.js:144`: "'still' until it is measured";
  - `BookBand.jsx:256`: "A still on the phone (PH-15)".
- **R-4.** The checks ran at the code head `a261c4b8`. The report commit after it is documentation only. A `vite build` of the pushed head is the last check before the push.
- **R-5.** The Edge readings show behaviour on this laptop, not phone timing. The founder's iPhone timing is the evidence for the rate.

## 6. The planted bug

**The plant.** The setting at `'half'` at the head, in a WSL tree. The three changed test files were then run.

**The result.** Exit 1. Three rows failed:
- the pin, "ships as 'live': the founder's timing on his iPhone, on production, 2 Dec 2026 …";
- bandPulse's "shipped: the phone draws the archetype's figure moving, every frame";
- bookBand's "mobile: both figures live at rest (Amendment I PH-96); …".

**Control.** The same files at the head with no plant: 168 of 168 passed.

## 7. Questions for the founder

- **Q-1. Should both band figures pause behind every sheet, as PH-96 says?**
  - **Today.** They pause behind the armory and the deploy ceremony only. Behind the archetype's sheet, the agent's sheet and the loadout sheet they keep moving; only the pulse is held. This was already true of the agent's figure on `main`. Now it is true of the archetype's figure too.
  - **The fix.** One condition in each shell, in the book layout: pause the band's figures whenever any sheet is open (`sheet.sheet !== null`, alongside `coverOpen`), at `CommandCenterHub.jsx:513` (phone) and `:719` (desktop). Plus rows that pin it.
  - **Recommended:** yes, as its own small PR. It makes PH-96's sentence true, and the phone then draws no hidden motion under a sheet.

---

## Summary for the direction chat

> **The archetype's figure moves on phones: done, on a draft PR on Hold.** Branch `claude/portfolio-hub-archetype-live`, code frozen at `a261c4b8`, cut from `main` `dea2817a`.
> - **The change:** `BAND_ARCHETYPE_PHONE` is `'live'` (`hub/hubFlags.js:96`), with your timing line and date in its comment. The pin and the two rows that said the phone's archetype was a still moved with it. One row still proves `'still'` draws a still. Amendment I is committed character for character, with its index row.
> - **The stops:** none hit. Setting `'live'` alone on `main` turned exactly three rows red, all of them rows that name the phone's still (ST-2).
> - **Checks:**
>   - full Linux suite: 41,466 rows, **0 failed**;
>   - `lint:gate` 0;
>   - `test:rules` 889 of 889;
>   - the way back: **64 of 64** byte-identical with `main`; with the switch on, the only change in the build is `"still"` → `"live"`;
>   - a planted `'half'` turns the pin red.
> - **Headless Edge, 390 and 320:**
>   - the archetype's figure moves (two figures drawn every frame, at 60 fps);
>   - both figures pause behind the armory sheet;
>   - both are still under reduced motion, with no frame drawn;
>   - no page error.
> - **One check failed, and it predates this PR:** behind the archetype's own sheet (and the agent's and the loadout sheet), both figures keep moving. Only the pulse pauses. The code pauses the figures only behind the armory and the deploy ceremony (the pulse report's R-5). The agent's figure already did this on `main`. PH-96's "pause behind any sheet" is not yet true. Not changed here, since the PR is limited to §4.
> - **Q-1:** make the band's figures pause behind every sheet? It is one condition per shell (`CommandCenterHub.jsx:513` and `:719`) plus rows, in its own small PR. Recommended: yes.
