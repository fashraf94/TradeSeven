# Build report: the portfolio hub, the flip

**Date:** 30 Nov 2026 (the build prompt's date; the runs' clocks read 30 Nov UTC, 29 Nov on the machine's own zone) · **Branch:** `claude/portfolio-hub-the-flip`, cut from `origin/main` `e51c4f0c` (PR #1134 merged) · **Code commit:** `077fddf4` · **Run by:** Claude Code (Opus 5.5), a fresh local session.

**Preamble.**
- `git fetch origin` was the first step, and was run again before the push: `main` had not moved (`e51c4f0c`).
- No stop was hit:
  - **ST-1:** PR #1134 is on `main`. `e51c4f0c` is its merge, and its head `bbcca0fc` is an ancestor of `main`.
  - **ST-2:** the full suite passed at the head. No file outside section 4 needed a change.
  - **ST-3:** the way-back build matches `main`'s in all 64 non-map files.
- Three files changed, all three listed in section 4. No hub source, no server file, no other flag, no Vercel setting. `claude/portfolio-hub-s3-smoke` was not touched.
- The PR is a draft on Hold. It was not merged or marked ready, and its CI is not watched.

| | Result |
|---|---|
| The switch | `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` is on. A player with an idea book gets the book layout. Everyone else keeps today's hub. |
| Files changed | 3: the switch, its pin test, the flag-pin guard. Plus this report. |
| Full Linux suite at the head | Exit 0. 40,962 rows: 40,759 passed, **0 failed**, 203 skipped. |
| `test:rules` / `lint:gate` | 889 of 889 / exit 0, 0 problems. |
| The new row (edit 5) | Turns red alone when one of the four needed switches is off, and its message names that switch. |
| The way back | With the literal and its value row at `false`, all **64 of 64** non-map build files are byte-identical to `main`'s build. |
| Real browser | Headless Edge at 390 and 1440. A book owner sees the book layout. A player with no book sees today's hub, word for word as on `main`. No page error. |
| Practice Field B7 (first paint) | **Not on `main`, and no PR found.** |
| Refuter | 4 findings confirmed, all wording; 3 fixed and 1 kept by choice (A3), none touching behaviour. Every behaviour check held. |

---

## 1. What changed, by file

| # | File | What |
|---|---|---|
| 1 | `src/config/commandCenterPortfolioFlags.js:33` | The literal, `false` to `true`. |
| 2 | `src/config/commandCenterPortfolioFlags.js:10-31` | The docstring rewritten, in four parts. **What it does now** (`:13`): one read of the book decides the layout; a ready read with a book gets the book layout, everything else gets today's hub. **The four switches it needs** (`:18`): `AGENT_FORM_ARMORY_ENABLED`, `PER_GAME_LOADOUT_ENABLED`, `AGENT_FORM_HUB_ENABLED`, `PRACTICE_FIELD_SCREEN_ENABLED`; turning one off means turning this one off in the same commit. **The doors** (`:24`): `SHARED_RESEARCH_MODE` and `EXPLORE_MODE` only add or remove doors. **Rollback** (`:27`): revert the PR, or the literal and its value row back to `false`. The `Pinned by:` line stays directly above the export. |
| 3 | `src/config/commandCenterPortfolioFlags.test.js:46` | The value row, to `true`. |
| 4 | the same file, `:55-61` and the header `:1-10` | The guard row turned around: the guard still scans the module, and the dark-by-design entry is gone (`not.toMatch`). The header now tells what the flip did, not what it will do. The value-neutral sample row (`:63`) is kept. |
| 5 | the same file, `:16-41`, `:74-77` | New: while this switch is on, the four needed switches are on. On failure it names each switch that is off and says "Turn COMMAND_CENTER_PORTFOLIO_HUB_ENABLED off (src/config/commandCenterPortfolioFlags.js and its value row in this file) in the same change." The four values are imported from their own modules. A row of samples (`:79`) proves the check bites for each switch, and lets a needed switch be off while this one is off. |
| 6 | `src/config/flagPinGuard.test.js:135-141` | The `DARK_BY_DESIGN` entry removed. Its "ships off" comment is replaced by an "intentionally absent" note, in the Idea book screen switch's form. Every other entry and note is unchanged, the Shared Research B7a note (`:414` on) included. |

**One trap avoided.** The flag-pin guard reads every bare `expect(SOME_ENABLED).toBe(true|false)` in any test file as a pin. Each pinned flag's docstring must then name the pinning file after `Pinned by:`. Four bare pins in edit 5 would have forced edits to `agentFormFlags.js`, `perGameLoadoutFlags.js` and `practiceFieldScreenFlags.js`, which is ST-2. So the row compares a list (`expect(off).toEqual([])`), which the guard's pattern does not match. A precedent is `agentFormFlags.test.js:79`. The refuter ran the guard's own pattern over the new file: one pin only, this switch's.

## 2. Practice Field B7 (the first paint)

**Not on `main`, and no PR found.** Searched:
- `main`'s last 400 commit messages for "practice", "first paint" and "B7". The only B7 is Shared Research B7a (PR #1133).
- The remote branches: `practice-field-*` runs from B0 to B6, plus the fast battery and the flip allowlist. No B7.
- The last 25 PRs in any state, and all 9 open PRs.
- A PR search for "first paint".

Per PH-67 the flip does not wait for it. Until it lands, a book owner sees today's hub for a moment before the book layout replaces it (review answer B).

## 3. The checks

The WSL runs used a worktree of `~/pd-ci` at the exact commit, with Node 20.20.2 and `TZ=UTC`. The suite ran with 8 workers under the suite lock. The builds used LF `git archive` trees on Windows.

| Check | Where | Exit | Counts |
|---|---|---|---|
| Full Linux suite | WSL, `077fddf4` | 0 | 1,739 files (1,725 passed, 14 skipped). 40,962 rows: 40,759 passed, **0 failed**, 203 skipped. 7 min 19 s. |
| `test:rules` | WSL, `077fddf4` (JDK 21, Firestore emulator) | 0 | 48 files, 889 passed |
| `lint:gate` | WSL, `077fddf4` | 0 | 0 problems, 0 warnings |
| Edit 5 with `PER_GAME_LOADOUT_ENABLED` off | WSL scratch tree | 1 | 1 failed, 5 passed. The failing row is "while it is on, the four switches it needs are on…". Its message: "PER_GAME_LOADOUT_ENABLED is off while COMMAND_CENTER_PORTFOLIO_HUB_ENABLED is on: … Turn COMMAND_CENTER_PORTFOLIO_HUB_ENABLED off … in the same change." |
| Edit 5 with `PRACTICE_FIELD_SCREEN_ENABLED` off | WSL scratch tree | 1 | 1 failed, 5 passed. The same row, naming `PRACTICE_FIELD_SCREEN_ENABLED`. |
| Control, nothing planted | WSL scratch tree | 0 | 6 passed |
| **The way back** | literal and value row set to `false` in an archive of `077fddf4`, `vite build`, compared with a build of `main` `e51c4f0c` | 0 / 0 | The same 125 files in both. **64 of 64 non-map files byte-identical** (`cmp`). Only the source maps differ, by the tree folder's name. |
| The head's build carries the book layout | `vite build` of `077fddf4` | 0 | The hub chunk (`CommandCenterHub-df6bk2It.js`) holds `data-hub-layout`, `data-hub-book-tabs`, `data-hub-band-open` and "short-term slot". None of the four is in `main`'s build. |
| Real browser | headless Edge (`--use-angle=d3d11`), production `vite build` of the real hub at `077fddf4`; readers stubbed at the jsdom suites' seams, the book from the server's own B5 views | 0 | See below |

**The browser, scene by scene:**

| Width | Player | Layout | Tabs on screen | Page errors |
|---|---|---|---|---|
| 390 | book owner (settledToday) | **book** | Overview · Ideas · Setups · Partnership; the band | 0 |
| 390 | book owner (full) | **book** | the same | 0 |
| 390 | admitted, no book | today | Overview · Research · Partnership · Loadout | 0 |
| 390 | not admitted (the route's 404) | today | the same | 0 |
| 1440 | book owner (settledToday, full) | **book** | Overview · Ideas · Setups · Partnership; the band | 0 |
| 1440 | no book / not admitted | today | today's desktop areas | 0 |

- **Sideways scroll:** none in any scene.
- **Today's hub, the same as on `main`:** for both players without a book, at both widths, the hub's whole text was compared with the same harness built from `main`. It is identical once the two clock lines are masked (the screens were taken a minute apart).
- **The one console line** is a 404 for `/favicon.ico`. The browser asks the harness's static server for it, and the harness page has no icon. The server logged it as its only miss in both trees. It is not a page error: there was no `pageerror` and nothing in the page's own error list.

The earlier commit `c3905278`, before the refuter's wording fixes, also passed the full suite (40,962 rows, 0 failed), `test:rules` (889), `lint:gate` (0), both mutants and the control, and its way-back build was 64 of 64. Every check above was run again on the final commit.

**What the browser check is not.** It is the real hub, built for production, with its readers stubbed as the jsdom suites stub them. It is not the full app signed in against Firestore. A Vercel preview admits nobody (the allowlists are set for Production only) and shares the production database, so it was not used.

## 4. The refuter's findings

One refuter worked on its own read-only snapshot of `c3905278`, over five lenses: the spec's letter and the docstring's facts, the new row's integrity, the guard, the rollback, and text hygiene.

| # | Finding | Verdict | What was done |
|---|---|---|---|
| A1 | The docstring said that with any of the four switches off "the book layout draws dead or broken parts". For the Idea book screen switch, answer D says the opposite: the read never starts, so every player gets today's hub. | CONFIRMED | Fixed. The docstring now says the first three draw dead or broken parts, and that with the screen switch off no player gets the book layout. The row's message says "needs all four switches on". |
| A2 | The tab order was written "Overview, Ideas, Partnership and Setups"; the built order is Overview · Ideas · Setups · Partnership (`hub/bookTabs.js:23`). | CONFIRMED | Fixed. |
| A3 | Edit 5 added two rows, not one: the needed-switches row and its sample row. | CONFIRMED (a choice) | Kept. The sample row is how the new row proves it bites for each switch (BUILD_RULES §2: "a row that cannot fail under the defect it names is not a guard"). It lives in a section-4 file and reads no live switch. |
| A4 | "Or revert the flip PR" sat beside "the entry stays out", but a revert puts the entry back. | CONFIRMED | Fixed. The two ways back are now written apart: a revert restores everything, the entry included; the literal-only rollback leaves the entry out. |
| A5 | The guard note's "build prompt of 30 Nov 2026" could not be checked against git. | Not a defect | That is the prompt's own date. |
| — | One guard note line was 137 characters, where its neighbours stop at about 120. | Cosmetic | Rewrapped. |
| A6 | Are the research and Explore doors drawn only behind their switches? | REFUTED | Yes: `researchActionsOf` needs the research door, and the "Explore" door is drawn only at `'on'`. |
| A7 | Is every read of the switch a literal the build folds? | REFUTED by inspection | Yes. The way-back build (64 of 64) is the machine proof. |
| A9 | Does removing the entry lose anything? | REFUTED | Nothing outside the pin file reads it. |
| B | Does the new row bite? | REFUTED (it bites) | Each of the four switches was planted off: 1 failed, 5 passed each time, the message naming the switch. With this switch off as well, 6 of 6 passed. |
| C | Does the new file add a pin of another flag, or blind the guard? | REFUTED | One pin only. With the entry planted back, 2 rows fail, the right two. |
| D | Does the literal-only rollback pass? | REFUTED (it passes) | The 7 flag and hub guard files: 179 of 179. |
| E | Text hygiene | REFUTED | No CR bytes, no literal escapes, lint 0. |

Every planted file was restored byte-exactly; the refuter checked with `sha256sum -c` and `git hash-object`. After the fixes the 7 files passed 179 of 179 on Windows, and the full checks were run again at `077fddf4` (§3).

## 5. How to roll back

Two ways. Each gives every player today's hub and the entry card exactly as before:

1. **Revert this PR.** Everything goes back as it was before the flip, including the guard's dark-by-design entry.
2. **Or change two lines in one commit.** Set `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` back to `false` in `src/config/commandCenterPortfolioFlags.js`, and its value row back to `toBe(false)` in `src/config/commandCenterPortfolioFlags.test.js`. The guard's entry stays out: the switch is a kill switch now.

The way-back build in §3 proves the second path. It leaves the shipped files byte-identical to `main`'s today.

If one of the four needed switches ever has to go off, this switch goes off in the same commit. The new row fails until it does.

## 6. Notes for the founder

- **Index row.** The prompt allows only the section-4 files and this report, so `docs/README.md` has no row for this report yet. A row for the next docs change:
  `| \`audits/20261130_BUILD_PORTFOLIO_HUB_THE_FLIP.md\` | Build report, the portfolio hub's flip (Claude Code, Nov 30, 2026; \`main\` \`e51c4f0c\`): COMMAND_CENTER_PORTFOLIO_HUB_ENABLED on, configuration only; the checks, the way back and the refuter's findings. |`
- **Still open from the fix round:**
  - Q-1: at 390 the 96 px figures break "Trend Follower" as "Followe / r". The 390 picture shows it.
  - Q-2 to Q-5.
  - The after-flip cleanups CF-11, CF-12, CF-14 and CF-16.
  - The pulse slice (PH-70).
- **The smoke branch** `claude/portfolio-hub-s3-smoke` retires with the flip (PH-42). It was not touched here.

---

## Summary for the direction chat

> **The flip: done, on a draft PR on Hold. Branch `claude/portfolio-hub-the-flip`, code commit `077fddf4`.**
>
> - **The change:** `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` is on. Every player with an idea book gets the book layout in the Command Center. Everyone else keeps today's hub. It is configuration only: the switch, its pin test and the flag-pin guard.
> - **The new guard row:** while the switch is on, the armory, per-game loadout, hub-figure and Idea book screen switches must be on. If one goes off, the row fails and says to turn the portfolio switch off in the same change.
> - **The checks at the head:**
>   - full Linux suite 40,962 rows, **0 failed**;
>   - `test:rules` 889 of 889;
>   - `lint:gate` 0;
>   - the new row turns red alone when a needed switch is off.
> - **The way back:** with the literal and its value row at `false`, the build is byte-identical to `main`'s in **64 of 64** non-map files.
> - **In Edge, at 390 and 1440:** a book owner sees the book layout; a player with no book sees today's hub, the same text as on `main`; no page error.
> - **The founder's waiver, word for word from Amendment F:** "PH-66: The phone timing of PH-15 and PH-20 is waived for the flip. The archetype's figure stays a still on phones until it is measured."
> - **Practice Field B7 (first paint):** not on `main`, no PR found. Per PH-67 the flip does not wait for it.
> - **The refuter:** 4 findings confirmed, all wording; 3 fixed and 1 kept by choice. Every behaviour check held.
> - **No stop hit.** Not merged, not marked ready, CI not watched.
