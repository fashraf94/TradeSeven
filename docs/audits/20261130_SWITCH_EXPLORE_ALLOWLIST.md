# Switch — Explore to the allowlist (`EXPLORE_MODE` `'off'` → `'allowlist'`)

**Date:** Nov 30, 2026 · **Branch:** `claude/explore-allowlist-switch`, cut from `origin/main` `fc71c8ab` after `git fetch origin` · **Prompt:** `docs/specs/20261129_SWITCH_PROMPT_EXPLORE_ALLOWLIST.md` (commit `00701fd1`) · **Change commit:** `6c4d828d`

This is the founder's one-line runway step that `src/config/exploreFlags.js` describes under RUNWAY. No behaviour is written here: it was built and reviewed in Explore Build 1 (#1106), Build 2 (#1125) and the follow-ups (#1129).

**In plain terms:** on the Search page, a player the research server admits (the founder and FT_QA) now gets the Explore tab in front. Everyone else's Search page looks as it does today, and the nav still says "Search" for everyone.

## 1. Verdict

| What | Result |
|---|---|
| The change | `src/config/exploreFlags.js:49`: `EXPLORE_MODE = 'allowlist'`; its RUNWAY sentence (`:33-37`) now says `'off'` shipped with Build 1 and `'allowlist'` is live as of this PR. The pin row (`src/config/exploreFlags.test.js:26-30`) moved in the same commit. 2 files, 9 lines added, 8 removed. |
| `flagPinGuard.test.js` note | **Not changed.** Its `EXPLORE_MODE intentionally ABSENT` note (`src/config/flagPinGuard.test.js:423-438`) describes the runway steps; it never states the current value, so the prompt's condition for editing it is not met. |
| Rows that read the real switch | **None failed** in the full suite (§4). No flag mock changed; no file under `src/components/` changed. |
| `npm run lint:gate` | PASS (exit 0, 0 warnings), Linux, at `6c4d828d`. |
| Full suite (WSL, `TZ=UTC`, `--maxWorkers=8`, suite lock) | **PASS** at `6c4d828d`: 1,730 files passed, 15 skipped (1,745); 41,002 rows passed, 220 skipped, **0 failed**; 428 s. Node 20.20.2. |
| `npm run test:rules` | **PASS, unchanged**: 48 files, 889 rows passed at `6c4d828d`; the same 48 / 889 at `main` `fc71c8ab` (WSL, JDK 21). |
| Minified build + bundle diff vs `main` | Both build (exit 0). The entry chunk's export list is identical (654 names). Real content changes: the literal itself in the entry, and the Explore branches now kept in the `SearchDiscover` chunk. With `'allowlist'` the Search page can now request the Explore chunks (§5). |
| Mutant: literal back to `'off'`, pin left at `'allowlist'` | **KILLED** by the first row (`expected 'off' to be 'allowlist'`); the title-check row also failed. 12 rows: 2 failed, 10 passed. Restored byte for byte (SHA-256 `6044400655c5…` before and after; `git status` clean). |
| Review | Not mandatory under BUILD_RULES §2 at this size: the cumulative branch diff is 4 files, 161 lines added and 8 removed (2 code files with 17 lines; the prompt and this report make up the rest), against a threshold of ≥10 files or ≥1,500 lines. None was run. |
| Fenced files | None called, none edited. No file under `api/`, `scripts/`, `firestore.rules` or `firestore.indexes.json` changed. `EXPLORE_COMPARE_ROUTE` and its pin are untouched (still `false`). |

## 2. Conditions

### 2.1 The founder's statement (preamble 3) — attested, not checked

The founder attests, Nov 29, 2026. This session cannot check production and did not try.

- `npm run deploy:rules` and `npm run deploy:indexes` were run from `main` against the `tradeseven` project.
- Both pilot stories are published: `ai-buildout` (overview, version 6) and `dominion-data-centers` (deep, version 2), `publishedAt 2026-11-30T01:05:07.166Z`; 12 of 12 sources matched by machine; 4 of 4 carried figures sourced.

### 2.2 The repo checks (preamble 4) — VERIFIED at `fc71c8ab`, read-only

| Check | Where | Result |
|---|---|---|
| `firestore.rules` holds the bookmarks block | `firestore.rules:160-173` `match /users/{userId}/exploreBookmarks/{storyId}` (owner reads and deletes; create/update carry exactly four keys) | VERIFIED |
| `firestore.rules` holds the stories block | `firestore.rules:182-185` `match /exploreStories/{storyId}`: read only when signed in and `resource.data.status == 'published'`; no client writes | VERIFIED |
| `firestore.indexes.json` holds the stories index | `firestore.indexes.json:31-44`: `exploreStories`, `status` ASCENDING, `publishedAt` DESCENDING | VERIFIED |
| `EXPLORE_MODE` is `'off'` on `main` | `src/config/exploreFlags.js:48` at `fc71c8ab` | VERIFIED |
| `EXPLORE_COMPARE_ROUTE` is `false` on `main` | `src/config/exploreFlags.js:72` at `fc71c8ab` | VERIFIED |
| `SHARED_RESEARCH_MODE` is `'allowlist'` or `'on'` | `src/config/sharedResearchFlags.js:50`: `'allowlist'` | VERIFIED |

All true; no STOP.

## 3. What the Search page now does that it did not at `'off'`

Read from the code at `6c4d828d` (VERIFIED). Unchanged by this PR: the nav label (`BottomNav.jsx:130`, `DesktopSidebar.jsx:251` say "Explore" only at `'on'`), and the hub's Explore door (`CommandCenter/hub/hubFlags.js:60-61` `exploreDoorOpen()` is true only at `'on'`). So outside the Search page, nothing changes for anyone.

### 3.1 Every visitor who opens the Search page

1. **The page first draws exactly as today.** `SearchDiscover.jsx:40` starts on today's first tab (id `'explore'`, the market movers list, which today is labelled "Explore"; it is renamed "Markets" only once the new Explore tab is added). The heading says "Discover", with today's tabs and today's search bar. Nothing waits on Explore.
2. **The browser now fetches four small script files** it never fetched at `'off'`: `ExploreRuntime` (3.8 KB), `exploreSources` (10.2 KB), `sharedResearchService` (1.9 KB) and `loadoutService` (0.5 KB), about 16 KB minified in all (`SearchDiscover.jsx:279-284` mounts `ExploreRuntime` whenever the switch is not `'off'`; the four are its preload list in the build). Loading them makes no request of its own: `exploreSources.js` only defines functions and a React context.
3. **It makes one research read:** `GET /api/forge/shared-research?list=explore` (`useExploreResearch.js:44`, sent once per player at `:54-60`; the call is `sharedResearchService.js:74`), once per visit to the Search page, and again only if the signed-in player changes while the page is open. No timer, no retry of its own.
4. **Stories and bookmarks are NOT read before admission is known.** `ExploreRuntime.jsx:139-141`: the stories read and the bookmarks read are enabled only when `admitted`, and at `'allowlist'` `admitted` is true only once the research read has answered `ready`. A player who is not admitted never triggers either Firestore read.

### 3.2 What the research read answers, and what each player sees

The server's gate (`api/_utils/sharedResearch/gate.js:122-147`) decides; Explore's client only reads the answer (`exploreView.js:125` `researchViewOf`).

| Player | The server answers | The client's view | What they see |
|---|---|---|---|
| Admitted (the founder, FT_QA: `SHARED_RESEARCH_MODE` `'allowlist'` and on the server's list) | 200 `{ quota, items, agent }` | `ready` → admitted for the rest of this page visit | The Explore tab is added **first**, the old "Explore" tab is renamed "Markets", and the heading says "Explore". If the player has not tapped anything on the page yet (a click, or Enter/Space on a control), the Explore tab opens by itself (`SearchDiscover.jsx:53-55`); if they already tapped, they stay where they are and the tab is there to choose. At that moment the page reads the published stories (one `getDocs`) and the player's bookmarks (one read), whether or not the tab is open (`ExploreRuntime.jsx:139-141`); opening the tab loads its file (85 KB). |
| Signed in, not admitted | 404 `{ error: 'disabled' }` after sign-in is checked (`gate.js:132-134`) | `gated` → not admitted | **Today's page, unchanged**: no Explore tab, no "Markets" rename, heading "Discover", no stories or bookmarks read. Nothing tells them anything happened. |
| Research read fails (no answer within 35 s, 401, 429, a 5xx, a malformed body) | — | `failed` → not admitted | Today's page, unchanged. No retry is made. An admitted player whose read fails on this visit simply sees today's page until the next visit. |
| No signed-in player (if the page is reached signed out) | 401 from `requireAuth` (`gate.js:130`); no token is sent (`fetchWithAuth.js:20-22`) | `failed` | Today's page, unchanged. |

**Cost of the step for players who are not admitted:** one extra GET per Search page visit, answered with a 404 by the gate before any database read: the gate verifies the sign-in token (`api/_utils/authMiddleware.js:34`, Firebase Auth `verifyIdToken`) and then checks the player against a list read from the server's environment variable `COCKPIT_ALLOWLIST_UIDS` (`gate.js:107-116` → `api/_utils/callRecords/mode.js:73-80` and `api/_utils/hypothesisRecords/gate.js:28-35` → `api/_utils/callRecords/allowlist.js:47-53`); no Firestore document is read. The quota read in the route (`api/forge/shared-research.js:227`) happens only after the gate. The IP rate limit in `applySecurityMiddleware` counts it like any other GET to that route.

### 3.3 On the Vercel preview of this branch, nobody is admitted

The admit list is the server environment variable `COCKPIT_ALLOWLIST_UIDS`, which (as last checked on Nov 27, 2026, names and environments only) is set for **Production only**, not for Preview. So on this branch's preview, every account, the founder's included, gets the 404 `disabled` answer and today's Search page with no Explore tab. That is the expected result there, not a broken flip: the preview proves the build and the not-admitted path only. The admitted path (the Explore tab in front for the founder and FT_QA) can be seen only in production after the merge, or on a preview after the founder adds that variable to Preview and redeploys (the founder's call; this session changes no environment variables).

## 4. Rows that changed

| File | Row | Change | Reason |
|---|---|---|---|
| `src/config/exploreFlags.test.js:26-30` | "is 'off' — one step back at a time ('on' → 'allowlist' → 'off') by moving the literal and its pin together; at 'off' the page is today's and nothing of Explore loads" | Title now begins "is 'allowlist' — …"; both expectations now `'allowlist'` | The pin row moves with the literal (its own comment; BUILD_RULES §2). The title-check row (`:38-49`) requires the title to name the shipped value. |

No other row changed. **The full suite found no row that read the real switch and expected `'off'`**: every Explore suite holds its own mode in its own mock (`explore.build2.off.jsdom.test.jsx` holds `'off'`), and the nav rows in `leagueHide.nav.jsdom.test.jsx` still pass because at `'allowlist'` the nav still says "Search". A first sweep on Windows (`vitest related src/config/exploreFlags.js`: 52 files, 1,799 rows) was also all green.

## 5. The bundle diff (minified production build, `main` `fc71c8ab` vs `6c4d828d`, both built on Linux)

| Chunk | `main` | this PR | What differs |
|---|---|---|---|
| Entry `index-*.js` | 5,095,231 B | 5,095,252 B (+21) | Only the literal: unminified, `exploreMode()` at `'off'` had been folded to `return "off"`; now it is `const EXPLORE_MODE = "allowlist"` and `return EXPLORE_MODE`. Every other difference in the minified file is a renamed local. **Export list identical: 654 names, the same exported aliases.** |
| `SearchDiscover-*.js` | 23,891 B | 24,390 B (+499) | At `'off'` the build had dropped Explore's branches. Now kept: the Explore tab and the "Markets" rename once admitted, the "Explore" heading, the hidden tab row inside a story, the lazy `ExploreTab` render, and the `ExploreRuntime` mount. Its imports from the entry are the same. |
| `sharedResearchService-*.js` | 1,873 B | 1,873 B | The same two imports from the entry, listed in the other order. No content change. |
| The other 60 files | — | — | Identical once the content-hash in imported file names is masked (5 byte-identical; 55 differ only in those names, because the entry's hash moved). `index.html` and the CSS are the same. |

**What this means:** at `'off'` the Explore files (`ExploreRuntime`, `ExploreTab`, `exploreSources`) were already in the build but nothing requested them. With `'allowlist'`, the Search page now requests `ExploreRuntime` and its three small dependencies for every signed-in visitor, and `ExploreTab` (85 KB) only for an admitted player who opens the tab (§3.1).

Method: both trees built with `vite build` in WSL (Node 20.20.2); compared by chunk name with content hashes masked; the entry and `SearchDiscover` also built unminified (`--minify false`) and diffed line by line, which is where the "only the literal" and "Explore branches kept" statements come from.

## 6. Rollback

One line PR, the same shape as this one in reverse: `src/config/exploreFlags.js` `export const EXPLORE_MODE = 'allowlist';` → `'off'`, and in the same commit the first row of `src/config/exploreFlags.test.js` back to `"is 'off' — …"` with both expectations `'off'`. At `'off'` the page is today's for everyone and nothing of Explore loads. The RUNWAY sentence may stay as written (it records history) or note the rollback. The mutant in §1 is the proof that the pin catches a literal moved without it.
