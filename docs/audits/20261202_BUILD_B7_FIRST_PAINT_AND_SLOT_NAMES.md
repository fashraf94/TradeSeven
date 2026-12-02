# Build B7 — the book's first paint, the slot names, and two small view additions

**Date of the run:** 2 Dec 2026 · **Branch:** `claude/practice-field-b7-first-paint` (pushed from the session worktree's `claude/practice-field-b7-first-paint-41269a` with `HEAD:`) · **Base:** `origin/main` `7dbb51ec` (fetched first, and again before the final checks: unchanged). It already holds the hub's fix round (PR #1134, merged `e51c4f0c`), the hub's flip (PR #1135, `179d9acb`: `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` on) and the hub's cleanup after the flip (PR #1140, `7dbb51ec`). · **Prompt:** "Build B7 … (V2)" of 29 Nov 2026 · **Founder's approval:** rulings B7-1 and B7-2 (the stored view), with every condition of the reply's §2.1, approved 29 Nov 2026 (prompt V2, change 1).

| Question | Answer |
|---|---|
| Does a book owner's hub draw the book at its first paint? | **Yes, from the second visit on.** The last good view of the player's own book is kept on the device, and the hub draws it at its very first render, then reads at once as before (§1.1). On a first visit, or after one of the removal cases, the hub behaves as it does today. |
| Can a stored view reach another player, or outlive its owner's session? | **No.** It is drawn only for the uid it was saved for. It is removed at sign-out itself, when anyone else (or no one) is signed in, including through another tab, and in every other case of B7-2 (§1.1). Two of the review's findings were here (A1, A2); both are fixed and pinned (§7). |
| Does the reader behave as before when storage is unavailable or the switch is off? | **Yes.** Storage that is missing or throws gives the same reads as `main`; with the switch off the reader makes no storage call at all (§2.3). |
| The slot names? | **"Short-term", "Medium-term", "Long-term"** in every word the view writes; the keys are unchanged. Eight hub test rows moved, words only (§3). The agent's own prompt still says "the medium idea" (after launch). |
| "124% in use"? | **The view now says "All in use"** at or over the share (`use.text`), decided by the same cents as the full bar. The hub draws it in its cleanup; until then the band still composes "124% in use" (§11). |
| The agent's name? | **`agent { name }`** in the view, by the desks' own rule; only ever the caller's own agent. |
| Did any figure move? Did the version change? | **No, and no.** On the 13-session run, 240 of 4,097 leaves differ from `main`: 201 slot words, 26 `use.text`, 13 `agent.name`, nothing else. The version stays 3 (§1.5). |
| The hub's guard on storage? | **It does not reach our files**; no allowlist change, no hub file changed (§4). |
| The rebase and the flipped run? | **Nothing to rebase:** `main` already held the hub's fix round, flip and cleanup, so the ordinary suite is the flipped run (§5). |
| Blockers | **None.** Two review lenses and a refuter: 15 findings, 13 confirmed and 2 the refuter's own; 3 fixed (A1, A2, B5), the rest recorded or for the hub chat (§7). Battery: 44 mutants, 43 killed, 1 survived (equivalent in the app) (§8). Checks (§9): the final full Linux suite 41,136 passed, 0 failed; lint, build and the rules suite (889) exit 0. |
| Anything for you to rule? | **Three questions (§12).** The founder's approval of B7-1 and B7-2 (29 Nov) is recorded above. |

## 1. In plain terms

### 1.1 The first paint (B7-1, B7-2)

Until now a book owner's Command Center drew today's layout on every page load, then jumped to the book layout when the book's read answered. The view lived only in the page's memory.

Now the last good view of the player's **own** book is kept on their device. On the next page load the reader starts from it, so the hub has the book at its very first render, and it reads at once behind it, as before. Every figure on it is stamped "Marks as of the close, …", so an older view says what it is.

**When the hub first renders.** App shows its loading screen until Firebase's auth has answered and the player's profile is read (`src/App.jsx:8875`, `src/contexts/UserContext.jsx:61-80`). The identity source answers from the same auth event, before the profile read finishes. So by the hub's first render the identity is known, and the stored view is drawn at that render, not one frame later. The reader also covers an identity that resolves after mount: it puts the stored view in state during the render that first knows the identity, so no frame of today's layout is committed first.

**What is stored on a device.** One record at most, under one fixed key (`practiceField.ideaBook.lastGoodView`) in `localStorage`, never one per player. It holds exactly four things:
- `uid`: the signed-in player who asked;
- `version`: the view's version (3);
- `savedAt`: when it was saved (the device's clock);
- `view`: the view the route answered.

Nothing else: no token, no credential, and no other player's data.

**When it is written:** after a read that answers with a book, for the player who asked, once the reader's stale-answer check has let it through, and only once the page has actually drawn that answer (review A1: an answer the page cannot draw is never kept, so a bad answer cannot be seeded again on every load). Never for "no book", a 404, an error, or an answer the reader drops. A read that was still out when the record was removed (a sign-out, for instance), or that answers after the reader has gone, never writes it back.

**When it is drawn:** only once the identity is known, only when the stored uid is that player's, the version is the reader's, and it was saved at most 7 days ago. The read then starts `ready` with that view, marked `seeded: true`. The answer replaces it and the mark goes.

**Every case that removes it (B7-2):**

| Case | Where |
|---|---|
| The route answers "no book" (`{ book: null }`) | the reader, on the answer |
| The route answers 404 ("not for you") | the reader, on the answer |
| Another player is signed in on the device | the identity source, on the change, whether or not a reader is mounted (review A2); and the reader, when that identity resolves. It is never drawn for them, in any render |
| Nobody is signed in (the identity resolves to nobody) | the identity source, whether or not a reader is mounted; and the reader |
| The stored version is not the reader's (or the view inside is another version) | the reader, when the identity resolves |
| It is not valid JSON, or not the record's shape (a field more or less, a view with no book line or groups) | the reader, when the identity resolves |
| It was saved more than 7 days ago, or in the future (a clock set back) | the reader, when the identity resolves |
| The route refuses the view as another version (`view_version`) | the reader, on the answer (reading R-2) |
| **Sign-out itself** | the app's sign-out path (`authService.signOut`), in a `finally` |
| A sign-out in another tab, or a session that ended on its own | the identity source (`authIdentity.js`), when the identity becomes nobody (reading R-3) |

**What never touches storage:** with the screen's switch off, the reader reads, writes and removes nothing. While the identity is not yet known, nothing is read and nothing is removed. If storage is missing, full or throws (even on the `localStorage` property itself), the reader behaves exactly as it did on `main`, and no error reaches the player.

**A refresh that fails after a seed** keeps the view on screen with its error, by the reader's existing rule. The record stays (reading R-1).

### 1.2 The slot names (B7-3)

The slots are now named **"Short-term", "Medium-term" and "Long-term"** in every word the view writes: the group headers ("Short-term · Day 2 of 10"), the slot labels ("Short-term · 10 sessions"), the open-slot lines ("Long-term · open · Atlas’s desk looks tonight."), the desks' lanes ("Medium-term · Long-term", "Trend Follower · Short-term"), History, and the words that replace an idea's id in a desk's own words ("the short-term idea"). The slot keys stay `short`, `medium` and `long`, and are never shown.

**One gap remains, as the reply said.** The agent's own instructions still ask it to name an idea "the medium idea", and the full scene's note says "…while the short slot is full." A desk's own words are shown as written (save B6's two replacements), so a note can still say "the short slot" until the prompt changes after launch.

### 1.3 A desk over its share (B7-4)

Each desk part of the split gains `use.text`, its finished words: **"83% in use"**, or **"All in use"** when the desk is at or over its share. "All in use" is decided by the same cents that fill the bar (the bar is full exactly then), so the words and the bar never disagree (BUILD_RULES §9). `use.amount`, `use.of`, `use.pct` and `use.bar` are unchanged, so "$24,857 of $19,900" still shows a desk that has grown past its share. A waiting book line still carries `use: null`. A book worth $0 has no percent and no words (`text: null`). **Nothing draws `use.text` yet:** the hub takes it in its cleanup once B7 is merged.

### 1.4 The agent's name (B7-5)

The view carries a new top-level field, **`agent: { name }`**: the agent's given name by the same rule the desks' names use (`plainGivenName`), or `null` when there is no usable one. It is only ever the caller's own agent's name (the reader already checks the owner). No new read. The agent's desk's name and `agent.name` come from the one rule, so they always agree.

### 1.5 The version (B7-6)

The view's version **stays 3**. B7 adds two fields and changes words; under the reply's rule an added field or a changed word never bumps it. A client still on the old reader ignores the two new fields.

## 2. Changes by file

### 2.1 Code

| File | What changed |
|---|---|
| `src/components/PracticeField/ideaBookStore.js` (new) | The one record: the key `:30`, the 7-day limit `:32`, the four fields `:34`; the storage getter guarded `:39`; the generation `:51`, moved by every removal `:56-57`; `keepStoredIdeaBookOnlyFor` (review A2) `:71`; the record's checks `drawable` `:94`; `readStoredIdeaBook` (reads only; says whether to drop) `:113`; `storeIdeaBook`, refused after a removal `:136-137`, writing exactly `{ uid, version, savedAt, view }` `:142`. Imports nothing. |
| `src/components/PracticeField/useIdeaBook.js` | The header (B7's rules) `:15-38`; `startOf`, the seed `:79`; signed out told apart from not known yet `:93-96`; the seed put in state in the render that first knows the identity `:101`; the generation taken when a read begins `:118`; the answer kept once drawn (review A1) `:131`, `:150-155`; "no book" and 404 remove it `:134`; a `view_version` refusal removes it `:140`; nobody removes it `:160`; a record this identity may not draw removed `:165`. |
| `src/firebase/authService.js` | `signOut`: one import `:17`, one call in a `finally` `:182`, after Firebase has signed out or failed to. |
| `src/services/authIdentity.js` | One import `:30`, one call on every identity change `:46` (`keepStoredIdeaBookOnlyFor(uid)`). |
| `api/_utils/practiceField/bookViewCopy.js` | `SLOT_NAMES` `:51`, `IDEA_IN_DESK_WORDS` `:78`, `DESK_LANES` `:84`, `SPLIT_USE` `:91`. |
| `api/_utils/practiceField/bookView.js` | The header (B7) `:82`; the version's note `:113` (still 3); `use.text` in `deriveSplit` `:973`; `agent: { name }` `:1095`. |

No fenced file (BUILD_RULES §1) was touched or called anew. No rule, index, switch or `PRACTICE_FIELD_MODE` changed. No change to what an idea costs, holds or earns, and none to the agent's prompt or tool.

### 2.2 Every sign-out path

| Path | Ends in | B7's call |
|---|---|---|
| App's sign-out buttons (`src/App.jsx:10454`, `:10773`) | `UserContext.logout` (`src/contexts/UserContext.jsx:117-125`) → `authService.signOut` (`src/firebase/authService.js:173`) | `clearStoredIdeaBook()` in its `finally` (`:182`) |
| A sign-out in another tab, a revoked or expired session, or a page opened signed out | Firebase's auth state → the identity source (`src/services/authIdentity.js` `onAuthUser`) | `keepStoredIdeaBookOnlyFor(uid)` (`:46`) |
| `src/test/FirebaseTest.jsx:58` (`auth.signOut()`) | nothing imports this file: it is not a path of the app | none |

No other call to Firebase's `signOut` exists in `src/`.

### 2.3 Tests

| File | Rows | What they pin |
|---|---|---|
| `src/components/PracticeField/useIdeaBook.firstPaint.jsdom.test.jsx` (new) | 45 | The seed at the very first render (the reader, the entry card, the hub's book scope deciding "book"); an identity resolving late (the first committed read is the seed); the answer replacing it; exactly 7 days drawn and a millisecond more removed; every removal case, one row each, storage checked after (12 record shapes among them); another uid never drawn in any render; the identity unknown and the switch off touching no storage call at all; storage throwing on the getter, on read, on write and on remove behaving as `main`; full storage; a failed read and a 503 keeping the seeded view and the record; the record's four fields; a stale answer and a read out at a removal never written; one record at most; review A1 (an undrawable answer never kept, both ways; an answer after unmount never kept); version 3 drawn and stored. |
| `src/components/PracticeField/ideaBookStore.signOut.jsdom.test.jsx` (new) | 9 | Through the real modules: `UserContext.logout` → `authService.signOut` removes it with no reader mounted; a failing Firebase sign-out still removes it; a read out at sign-out never writes it back; the identity source removing it on nobody (another tab), on a page opened signed out, on another player (review A2, both orders) and on an unreadable record; the owner's own sign-in keeping it; storage that throws never reaching the identity source. |
| `api/_utils/practiceField/bookView.b7.test.js` (new) | 28 | B7-3: the names, every scene (named, fallback, agent off) with no old slot name in the view's own words (the scan planted both ways), the lanes, a desk's words, the known gap pinned. B7-4: one cent under, at, one cent over, 124%, 0%, the waiting line, $0, every scene. B7-5: named, eight unnamed cases, the longest name, every scene, through the reader (another owner's agent: null). B7-6: version 3, the view's keys. |
| Our rows moved to the new words | — | `bookView.test.js`, `bookView.b6.test.js`, `bookView.e2e.test.js`, `bookView.hub.test.js` (also takes `agent` out of its "as before" comparison), `IdeaBookScreen.jsdom.test.jsx`. |

## 3. The hub's rows moved (rule 6)

The hub's tests draw our scenes through our view builder. Exactly these rows pinned a slot word B7 changed, and only those words moved. No other hub file changed.

| File | Line | Was | Now |
|---|---|---|---|
| `src/components/CommandCenter/CommandCenterHub.bookLayout.jsdom.test.jsx` | 648 | `'Medium idea detail'` | `'Medium-term idea detail'` |
| same | 654 | `'Medium idea detail'` | `'Medium-term idea detail'` |
| `src/components/CommandCenter/CommandCenterHub.bookSetups.jsdom.test.jsx` | 252 | `'Short'` | `'Short-term'` |
| same | 253 | `` `Short${…}` `` | `` `Short-term${…}` `` |
| same | 281 | `'Short'` | `'Short-term'` |
| same | 375 | `'Short'` (in the panel's words) | `'Short-term'` |
| same | 385 | `'Short'` (in the panel's words) | `'Short-term'` |
| `src/components/CommandCenter/CommandCenterHub.bookSheets.jsdom.test.jsx` | 656 | `'Trend Follower · Short'` | `'Trend Follower · Short-term'` |

The hub's rows that pin "% in use" compose it from `use.pct`, which did not change, so none moved. `hubCopy.guard.test.js` passes literal `'Medium'` and `'Short · 10 sessions'` into the hub's own builders (`:791-792`, `:802`, `:852`); they draw no scene, did not fail, and were left alone.

## 4. The guard's answer on storage

The hub's mount guard (`src/components/CommandCenter/commandCenterHub.mount.guard.test.js`) does **not** reach `useIdeaBook.js` or the new store module. Its import walk stops at every permitted terminal without entering it (`:720`), and `src/components/PracticeField/IdeaBookEntry.jsx` is one (`:673`), as are `src/services/authIdentity.js` (`:582`) and `src/contexts/UserContext.jsx` (`:568`), which reach the store through the two new imports. Its storage and activity rows scan only the hub's own directory (`:870-873`, `:1754-1767`). **No allowlist entry was needed, and no hub file changed.**

Proved with plants in a scratch copy of `68df12aa`, the guard run each time (78 rows):

| Plant | Result |
|---|---|
| none (control) | 78 passed |
| a `localStorage` read appended to `useIdeaBook.js` | 78 passed: outside the ban |
| a `localStorage` read appended to `HubBookScope.jsx` (a hub file) | 2 red: "every file in the directory … no activity" and "no hub file but Later's names a storage" |
| `HubBookScope.jsx` importing the store module directly | 1 red: "the hub module's whole import graph stays in its directory" |

## 5. The rebase and the flipped run

`main` already held the hub's fix round (PR #1134), its flip (PR #1135) and its cleanup (PR #1140) when B7 started, so B7 was cut from that `main` (`7dbb51ec`) and needed no rebase. This is rule 7's third case: the flipped run **is** the ordinary suite (the hub's switch is on in `main`), and rule 9 has nothing left to edit. No scratch tree and no flip edits were used. `origin/main` was fetched again before the final checks: still `7dbb51ec`.

## 6. The fit test and the pictures

**The harness.** The B3/B5 harness was gone from the earlier sessions' scratchpads, so it was rebuilt. The real `IdeaBookScreen` draws server-built views (`buildBookView` of the scenes, through the screen's own `width` and `initial` props, "the picture sheet's states"), with the app's CSS (`index.css`, `tokens.css`, `holographic.css`), in headless Edge at 2× pixels, from an LF `git archive` of `68df12aa`. The screen's and the view's code did not change after it (checked against the frozen `cdbfe3cb`). Inter is not installed here, so Segoe UI and Consolas draw, as in B3 and B5. Each frame was drawn twice, from `main`'s views and from B7's, and its words compared (visible text and every `aria-label`). Where the old pictures exist, the rebuilt frames match their size to a pixel (`390-sample` 844 px, `390-nameOpen` 1,095 against 1,096, `390-ideaOpen` 1,322 against 1,323).

**The fit test (brief §2).** The longest archetype name in the registry ("Fundamental Investor") with three 20-character agent names ("Supercalifragilistic", "WARRENBUFFETTWANNABE" and twenty "W"s), at 320 and 390. Fourteen frames each: the positions with groups and the long-term open slot, every slot open (the longest open-slot line, "Short-term · open · Fundamental Investor’s desk looks tonight."), a slot settled today, the short-term and the medium-term idea open, the Desks tab (the lanes "Fundamental Investor · Short-term" and "Medium-term · Long-term") on two days, the History list and all six History sheets. **84 frames: 0 overflow** (no element or text rectangle past the frame's edge, no sideways scroll), **and no "-term" word split at its hyphen** in our screen. The split check is proved by a planted control (a 70 px box splits "Medium-term"; a 300 px box does not).

**One wrap to note:** at 320 the History sheet's spaced capitals eyebrow, "FINISHED · SHORT-TERM · 10 SESSIONS", now takes two lines ("SESSIONS" on the second). It breaks between words and nothing overflows (reading R-9).

**The pictures, re-shot in place** in `docs/audits/20261123_B3_PICTURES/`: **55 of its 60 frames show a slot name, and all 55 changed words**. They are re-shot, the desktop frames included (`desk-full`, `desk-newBook`, `960-full`, `1120-full`), since this brief does not limit the widths. **0 of the 55 overflow** (on `main` too). One frame grew: `320-history-320-a-not-measurable-result` (the History list behind it, 741 → 790 px, the longer slot names wrapping). The five not re-shot carry no slot word: `320-entry-card`, `390-entry-card`, `390-page-loading`, `390-page-empty`, `390-page-error`. The two sheet frames are viewport shots at the old 901 px height, as before.

## 7. The review (BUILD_RULES §2)

The cumulative diff is 20 files and about 1,350 lines, so the review was mandatory. Two lenses ran in parallel on their own `git archive` snapshots of `68df12aa`, read-only on git and on the working tree, with `main` (`7dbb51ec`) beside them for comparison. Every finding then went to one refuter, on the same snapshots, told to refute each with a repro.

- **Lens A, the stored view:** every way it could be shown to the wrong player, outlive its owner's session, make the reader differ from `main` with storage unavailable or the switch off, store more than the four fields, or show a view it should not, including races, remounts, two tabs and every sign-out path.
- **Lens B, the view's words and the two new fields:** every place a slot name reaches a player (the view, the client, the hub's own copies), `use.text` at its edges, `agent.name`'s privacy and rule, the version, a leaf-by-leaf comparison of the 13-session run with `main`, and the moved hub rows.

**Nothing reached the blocker bar.** Lens B's leaf comparison of the 13-session run: 4,097 leaves, **3,857 the same, 240 different, 0 of another kind**: 201 slot words, 26 `use.text`, 13 `agent.name`. **No figure changed.**

| Id | Finding | Refuter | Disposition |
|---|---|---|---|
| A1 | A stored view the hub cannot draw is seeded again on every load (the record was written before the answer's render; a render that throws commits nothing, so nothing drops it). Through the real hub gate: the legacy shell, 0 book requests, until sign-out or 7 days. | CONFIRMED | **Fixed** (`cdbfe3cb`): an answer is kept only after the render that draws it commits. Reviewer A's bad-answer rows, run on the fix, now fail (the answer is no longer kept). The remaining path is R2. |
| A2 | One player to another with no sign-out between (Firebase can answer so in a background tab) left the first player's record; a reader unmounted with a read out could write it back after another tab's sign-out. | CONFIRMED (meets the letter of "left on a device after its owner signed out") | **Fixed** (`cdbfe3cb`): the identity source keeps the record only for the player now signed in, and an answer that lands after unmount is never kept. Reviewer A's cross-tab rows, run on the fix, now fail (the record no longer stays). |
| A3 | A deploy rolled back to before B7 leaves stored views through sign-outs (`main`'s sign-out does not clear). | CONFIRMED | Recorded: the safe way back is the screen's switch (§10, R-4), not a deploy rollback. |
| A4 | With the switch off, the sign-out path and the identity source still call `removeItem` on the one key. | CONFIRMED, not on the bar (the reader touches nothing) | Recorded as reading R-4. |
| A5 | A seeded view stays on any failed refresh (offline, 401, 503, `view_version`), and nothing reads `read.error` or `seeded`. | CONFIRMED (404 is the only "not for you") | As the brief says; readings R-1, R-2. |
| A6 | The hub's League-door loadout intent settles on the seed: on a "no book" refresh the sheet opens and then closes, and today's Loadout tab still holds the intent. | CONFIRMED | For the hub chat (§11). |
| B1 | The hub's agent sheet desk line (`BookSheets.jsx:73-84`, "{desk} · {lane}") can break "Medium-/term" at its hyphen at 320 with a 17- to 20-character agent name. Never at 390. | CONFIRMED at 320 | For the hub chat (§11): a hub file (rule 6). Not an overflow. |
| B2 | The agent's prompt still says "the medium idea", so a desk's note can mix it with "the long-term idea". | CONFIRMED | The known gap (§1.2), pinned by a row; question Q-2. |
| B3 | The hub's band composes "124% in use" from `pct` and never reads `use.text`. Passing `text` through the band's `inUse()` would give "All in use in use". | PARTLY: "100% in use" only within 1% over | For the hub chat's cleanup (§11). |
| B4 | The hub's agent sheet names the agent from two sources (its first agent, and the book's attribution agent). | CONFIRMED, before B7 | For the hub chat: `agent.name` is the one source (§11). |
| B5 | B7's old-slot-name scan over-matched "too long" and missed "Short.". | CONFIRMED at `68df12aa` | **Fixed** (`a8dbca4c`): case-true, planted both ways. The tighter scan then caught a desk's own "the short slot", now pinned as the known gap. |
| B6 | Stale comments and example inputs with the old words in hub files. | CONFIRMED | For the hub chat (§11); hub files. |
| B7 | The research view's horizons say "Swing" and "Positional" where the book now says "Short-term" and "Medium-term"; "Long-term" agrees. | CONFIRMED, before B7 (B7 narrowed it) | Recorded; question Q-3. |
| R1 | `use.text` and `agent.name` change nothing a player sees yet. | (refuter's own) | As planned: the hub draws them in its cleanup (V2 change 4). |
| R2 | The version staying 3 while the view grows: a later client that reads a new field without a guard would crash on a view stored before it shipped, and that crash would stick for up to 7 days per device. | (refuter's own) | Recorded as question Q-1, with a fix. Since A1's fix, only a view this same build has already drawn is ever stored, so it takes a future unguarded change. |

## 8. The battery

The fast battery (`scripts/practice-field/battery/run-battery.mjs`, tiered, 4 trees × 4 workers) on the frozen code `cdbfe3cb`, with `--prior` the last Practice Field battery's results (B6's fix round). The row set is the battery's five default paths plus `src/components/PracticeField`, `src/services/authIdentity.test.js`, every hub `CommandCenterHub.book*` suite, `CommandCenterHub.portfolioSwitch` and `hub/hubLayout.test.js`: **2,647 rows in 83 files**, baseline green (two rows timed out under the battery's own load and passed alone, as the runner allows). 44 mutants: one per removal case of B7-2 (fourteen, plus four for the identity source after review A2), six on the record and its write (the generation, a removal's generation, full storage, a field more, the generation taken late, the storage getter unguarded), two for review A1 (kept before drawn; kept whatever was drawn), five on the seed (the mark, the render-time seed, the seed at mount, the switch off, unknown read as nobody), and nine on the view (the three slot words, "All in use" at the share and at $0, its words, the agent's name raw or missing, another owner's agent named).

**First run: 41 killed, 3 survived, 0 broken, 0 errored** (37 min; 30 decided by the first tier, 11 by the quick tier, 2 by the full row set, 1 in the quiet phase).

| Survivor | Why it lived | Action |
|---|---|---|
| X02 (the record's own version unchecked) | Every row changed the view's version too, which the view-inside check caught. | Row added (`8d9efe6f`): a record that says 2 while its view says 3. |
| X06 (the limit 8 days) | The age rows read the limit from the module's own constant. | Rows now use 7 days as a literal and pin the constant to it (`8d9efe6f`). |
| W08 (keep the answer whatever read was committed) | The guard is defensive. The kept answer is set in the same synchronous step as `setRead(next)`, and the only other writers of the read cannot land in that same render: a stale sequence's answer is dropped before it, a refocus read keeps the same object, and a change of identity there means another player or nobody, which moves the generation and refuses the write (A2). It is reached in every keeping row, and no sequence in the app was found where it decides. | Recorded as equivalent in the app; kept as a guard. |

**Second run, the three survivors, on `8d9efe6f`** (`--only`, with the first run as `--prior`; baseline 2,648 rows in 83 files, green): **X02 killed, X06 killed** (both in the first tier, by the new rows), **W08 survived** again on the full row set.

**Final: 44 mutants, 43 killed, 1 survived (W08, equivalent in the app, above), 0 broken.** Every target file in every tree was the commit's bytes after each run.

## 9. The checks

All on Linux (WSL Ubuntu, Node 20.20.2, the CI's own), in a worktree of the shared clone at the commit, its `node_modules` a link to a real install for `main`'s lockfile (`6d01297094c2`), tree clean. `c53340bb` is the code frozen at `cdbfe3cb` plus the battery's two test rows (`8d9efe6f`) and the pictures; the commit after it is this report and its index row.

| Check | Command | Exit | Result |
|---|---|---|---|
| The full suite, final | `TZ=UTC flock /tmp/pd-suite.lock npx vitest run --maxWorkers=8` at `c53340bb` | **0** | Test Files **1735 passed** \| 15 skipped (1750) · Tests **41136 passed** \| 227 skipped (41363) · 435.9 s. The hub's switch is on (`main`'s flip): this is the flipped run (§5). |
| The full suite, early | the same, at `68df12aa` (before the review's fixes) | 0 | 1735 passed · 41128 passed · 0 failed · 432.1 s. |
| Lint | `npm run lint:gate` at `c53340bb` | **0** | no error, no warning. |
| Build | `npx vite build` at `c53340bb` | **0** | 4,281 modules transformed (`main` 4,280: the store module), 125 files, the same four CSS syntax warnings as `main` at `7dbb51ec`. Built again on the pushed head (the report's commit) before the push. |
| Rules | `npm run test:rules` at `c53340bb` (Temurin 21.0.13, the cached emulator) | **0** | Test Files **48 passed** (48) · Tests **889 passed** (889). `firestore.rules`, `firestore.indexes.json` and `test/rules/` unchanged from `main`. |

**Still passing, as the brief asks:** the 13-session run's figures to the cent (`api/_utils/practiceField/bookView.e2e.test.js`, its slot words moved only); the endpoint's privacy rows (`api/practice-field/book.test.js`, `book.players.test.js`) untouched and green; every hub suite green in the full run.

No real Firestore, model or EODHD call was made; no `.env` file, environment variable or credential was read. The network was used for `git fetch` and `git push` only. The picture harness used no Firebase.

## 10. Readings

| # | Reading | Why |
|---|---|---|
| R-1 | **A failed refresh after a seed keeps the `seeded` mark.** The view on screen is still the stored one, so the mark stays true; the answer clears it. | The brief says the mark goes "when the read answers"; a failure is not an answer with a view. |
| R-2 | **A `view_version` refusal removes the stored record.** The view on screen stays for this page's life (the reader's rule), but the next load does not seed a view this reader can never refresh. | Otherwise a server bump would keep a stale view on every load for 7 days. |
| R-3 | **The identity source also removes the record** (one import, one call, `authIdentity.js:46`), whenever the identity becomes nobody or another player. | A sign-out in another tab, or a session that ends on its own, never runs this tab's sign-out path; the identity source is the one place every change arrives, mounted hub or not. |
| R-4 | **The sign-out clears run whatever the screen's switch says.** They only ever remove the one key, and with the switch off nothing is written, so they remove nothing. | A record written while the switch was on must still go at sign-out after the switch is turned off. So **the safe way back is the screen's switch**, not a deploy rollback: a build before B7 has no clear (A3). |
| R-5 | **A record saved in the future is removed** (a clock set back), as is one more than 7 days old. | Otherwise a clock set back would keep a record forever. |
| R-6 | **`agent` is always an object**, `{ name }`, with `name` null when there is no usable name. | One shape for the hub to read. |
| R-7 | **`use.text` is null when the share is worth $0**, as `pct` is. | No percent, no words. |
| R-8 | **One record per device.** Another player signing in replaces it: the first player's is removed when the identity changes, and theirs is written once drawn. | The brief: "never one per player". |
| R-9 | **At 320 the History sheet's eyebrow wraps** "FINISHED · SHORT-TERM · 10 SESSIONS" onto two lines. | The words are longer. No overflow (§6). |
| R-10 | **A seeded read counts as "answered" for the hub** (`BookLayout.jsx` `SETTLED`): the League door's loadout sheet opens on the seed (A6). | Hub-side; the reader marks the seed so the hub can wait for the answer if it chooses. |

## 11. For the hub chat (no hub file changed here)

- **Draw `use.text` as it comes** (B3). The band's `inUse(pct)` must not wrap it: "All in use in use". Until then the band says "124% in use".
- **Draw `agent.name`** for the band and the agent's sheet (B4): it is the same rule as the agent's desk's name.
- **The agent sheet's desk line can split "Medium-/term"** at 320 with a 17- to 20-character name (B1, `BookSheets.jsx:73-84`). The band's keep-whole helper (`bandKeepWhole`) already does this for its own role line.
- **The loadout intent settles on a seed** (A6, R-10). If the hub wants to wait for the answer, `read.seeded` is there.
- **A safety net for R2:** the hub gate's catch could remove the stored view, so a view the hub cannot draw never sticks.
- **Stale words** (B6): `BookSheets.jsx:69,71` comments; `hubCopy.guard.test.js:791-792, 802, 852, 920` example inputs and a comment.

## 12. Questions for the founder

| # | Question | Our recommendation |
|---|---|---|
| Q-1 | **R2: should B7 also make a stored view that the page cannot draw heal itself?** Today, since A1's fix, only a view this build has drawn is ever stored. A later client that reads a new field without a guard could still crash on a view stored before it shipped, every load, for up to 7 days or until sign-out. The fix in our files: take the record out of storage while the seed is drawn and put it back once that render commits (or the hub gate's catch removes it). | A small follow-up in the next Practice Field build, or the hub's safety net; not before 2 Dec. |
| Q-2 | **The agent's prompt still says "the medium idea"** (B2). Is changing it after launch, as the reply planned, still the intent, with no interim change? | Yes: after launch, with the other wording items. |
| Q-3 | **The research view's "Swing" and "Positional"** sit beside the book's "Short-term" and "Medium-term" for the same horizons (B7, before this build). Align them? | Ask the Shared Research chat; it is their copy. |

