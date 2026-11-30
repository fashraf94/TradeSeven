# Fable review: Portfolio hub, the cumulative review before the flip

**Date:** 29 Nov 2026 · **Reviewed:** `origin/main` at `424733fb` (PR #1132 merged; slice 4 with slice 5 in). `git fetch origin` was the first step. · **Role:** reviewer. Nothing was committed, pushed, commented or changed in the repo.

**What I ran, beyond reading:**
- **The flip's four edits, then the full Linux suite** (WSL, a scratch worktree at `424733fb`, Node 20.20.2, `TZ=UTC`, 8 workers, under the suite lock; the worktree is removed). Reason: the last whole-suite run with the switch on was slice 1's. Slice 3 ran three directories. Slices 2, 4, 5 and the merge ran none. Result: **2 rows failed** (finding CF-1).
- **The design of record, rendered** in headless Edge into the session scratchpad, to compare its frames with the merged build's pictures.

**Not redone:** the switch-off build comparisons, the planted-bug batteries, `lint:gate`, `test:rules`. I had no reason to doubt them. **Not run:** `test:rules` with the switch on, and the "literal alone" control; both belong to the fix round's re-run (CF-1).

---

## 1. Verdict

1. **Ready after the fixes listed. Not ready as it stands.**
2. **One blocker:** the flip is not "four edits and nothing else" on the merged build. Flipping the switch turns two more test rows red, and one of them points at a small real defect from slice 4. Both are small to fix, and they belong in the fix round, so the flip itself stays four edits and a docstring.
3. **Everything else holds.** A player with no book still gets today's hub. Nothing has to be torn out. The rest is fix-round polish, three additions to the flip PR, and work that can follow.

---

## 2. Findings

| ID | What a player or a later builder would meet | Where | Grade |
|---|---|---|---|
| **CF-1** | **The flip PR, made as the reports describe it, would turn `main` red for every other open PR.** With the switch on, two rows fail. (a) The per-game loadout switch's kill-switch row: with that switch off, the hub must never read the League door's "open on Loadout" intent, but the book scope now takes it whatever that switch says, and the phone opens on Loadout. No player meets this today, because the door marks the intent only while that switch is on. (b) A row that lists the readers' section names exactly; the switch adds `market`. | (a) `src/components/CommandCenter/HubBookScope.jsx:34-37`; `CommandCenterHub.jsx:430`, `:670`; the row: `CommandCenterHub.loadouts.jsdom.test.jsx:738-745`. (b) `hub/useHubReaders.js:240`; the row: `hub/useHubReaders.s4.integration.jsdom.test.jsx`, "S4's sections and actions ride in the same return". Run: 40,678 rows, 40,473 passed, **2 failed**, 203 skipped, 366 s. | **Blocker** |
| **CF-2** | **A book owner sees today's hub for a moment, then nearly the whole screen moves, on every page load.** The spec says this is fixed before other players get books; it is not built. The facts and the smallest fix are in answer B. | `HubBookScope.jsx:31-32`; `PracticeField/useIdeaBook.js:62` | **After** the flip; the founder decides before 2 Dec |
| **CF-3** | **If the armory, per-game loadout or hub-figure switch is ever turned off alone while this one is on, a book owner's hub breaks.** On a phone today's hero comes back, saying "Shadow", over the four book tabs, and the band, the split bar and both band sheets are gone. On the desktop the Deploy card's loadout line does nothing. All three ship on today. | `CommandCenterHub.jsx:531-547` (the armory-off arm has no band), `:760-772` (the per-game-off arm selects a hidden area); `ShadowStage.jsx:180-184`; `hub/hubCopy.js:686` | **With the flip** (one pin row and the docstring) |
| **CF-4** | **The flip's own preconditions name a phone timing that was never done.** PH-20 lists it. Slice 2 left it out, and the archetype's figure is a still on phones, so the phone draws one live figure, smaller than today's. It needs the founder's word that the still stands. | Spec PH-15, PH-20; slice 2 report R-13; `hub/bandModel.js:135-137` | **With the flip** (a waiver, in the PR's text) |
| **CF-5** | **On a phone, pressing a finished idea's row shows nothing until its sheet appears.** The pressed state added after my slice 3 review covers the Overview and Setups only. The Finished rows on Ideas and Partnership came later and were left out. | `BookLayout.jsx:183`; `PracticeField/IdeaBookScreen.jsx:457`; `ideaBookStyle.js:38` | **Before** (fix round, small) |
| **CF-6** | **An idea that settled today is listed twice on the Ideas tab:** under "In the portfolio", with every name "Sold at the settlement", and again under "Finished ideas". | `hub/bookTabs.js:97-100`; `sections/BookIdeas.jsx:98-116`, `:203-205`; picture `390-ideas-whole.png` | **Before** (fix round, small; or the founder's call to keep) |
| **CF-7** | **The Partnership tab opens by telling the player it does not exist.** "Partnership isn't part of this release…" sits directly over the History the tab now ships. | `hub/hubCopy.js:132`; `panels/PartnershipPanel.jsx:27`; `BookLayout.jsx:189-197` | **Before** (the founder's words; small) |
| **CF-8** | **The archetype's sheet says the same thing three times.** "Who runs your short slot", then "Trend Follower / runs your short slot", then "Trend Follower's desk · Trend Follower · Short". The last line's doubled name is built on the server for the Idea book's Desks page, where it sits under the desk's name. | `BookSheets.jsx:69-80`, `:121-138`; `api/_utils/practiceField/bookView.js:788` | **Before** (fix round, small) |
| **CF-9** | **A Practice Field builder who trips the hub's guard is told the hub draws four of their parts. It draws six, and three more modules are scanned whole.** The message is the only instruction they get, and it fails only in the full suite. | `commandCenterHub.mount.guard.test.js:1583-1595`, `:689` | **Before** (fix round, with the stale comments) |
| **CF-10** | **A Practice Field change to how a result, a call or a draft is drawn will turn a Command Center test red.** The hub holds its own copy of all three drawings, each held equal to the Idea book's by a test. | `BookSheets.jsx:37-66`; `sections/BookSetups.jsx:41-69`; `sections/BookIdeas.jsx:134-159` | **Note** (for the Practice Field chat) |
| **CF-11** | **The entry card's second copy can never draw once the switch is on.** A read with a book gives the book layout, which draws no card; any other read has no book. So the cleanup is a deletion, not the merge slice 1 proposed, and it leaves the switch-off build untouched. | `sections/ActivitySection.jsx:92-96`; `PracticeField/IdeaBookEntry.jsx:90-127`; `IdeaBookEntry.twoCopies.test.js` | **After** (a cleanup PR right after the flip) |
| **CF-12** | **From 1 Jan 2027 the header can call a market holiday "Market open".** The market calendar the header reads ends with 2026. Today's hub never showed this word; the book layout puts it on the first line. | `src/utils/marketSchedule.js:12`; `hub/bookHeader.js:18-24` | **After** (separate task, before 31 Dec) |
| **CF-13** | **A player whose app still holds an older reader loses the whole book layout, with no message, when the view's version next moves.** The read fails as "wrong version", and a failed first read gives today's hub. Before the flip only a card vanished. | `PracticeField/useIdeaBook.js:46-50`; `hub/hubLayout.js:26-27` | **Note** (for the Practice Field chat) |
| **CF-14** | **The agent's figure keeps moving under every sheet but the armory's, behind a blurred backdrop.** That is the costliest thing left on a phone. Today's sheets do the same over a larger figure, so it is no regression. | `CommandCenterHub.jsx:510`, `:716`; `HubSheet.jsx:102` | **After** (measure, then pause behind any sheet) |
| **CF-15** | **A book owner who is not on the research list gets an Ideas tab with no door at all.** No "Work an idea" (research is allowlisted), no "Explore" (it is off). The tab is then a longer copy of what the Overview's rows already open. Who in the first group is on both lists is a Vercel setting I cannot see. | `sections/BookIdeas.jsx:41-53`; `CommandCenterHub.jsx:987-988`; `hub/hubFlags.js:60-62` | **Note** (the founder checks the two lists) |
| **CF-16** | **A copy string is pinned by the guard and drawn nowhere.** "Today's brief" was the agent's sheet's heading until the brief's own heading replaced it. | `hub/hubCopy.js:789`; `hubCopy.guard.test.js:807-809` | **After** |
| **CF-17** | **Leaving a tab and coming back closes whatever the player had opened there:** an opened name on the Overview, the unfolded "What each desk considered". Today's phone tabs do the same. | `BookLayout.jsx:206` (`key={tab}`); `sections/BookOverview.jsx:92` | **Note** |
| **CF-18** | **The founder cannot walk the preview yet.** Vercel's Preview has neither allowlist, so the smoke preview shows today's hub to every account. Open since slice 3. | Integration report Q-2 | **Note** (the founder's action before the walk) |

---

## 3. Answers

### A. The flip for a player with no book — sound; nothing needs a fix

Every difference I found, however small. None is visible.

1. **One wrapper element.** The hub sits inside a `<div data-hub-layout="today">` that draws no box (`HubBookScope.jsx:41`).
2. **The book read moves from the card to the shell.** One request on mount, as today. Three timing differences:
   - on a phone it no longer reads again each time the Overview tab comes back;
   - it reads at mount even when the hub opens on Loadout;
   - for a player admitted without a book, a window refocus reads even while the Overview is off screen. A player the route answers 404 for is never asked again.
3. **Two extra redraws of the shell in the first second.** The shells listen to the read, so they redraw as it goes idle, loading, answered (`CommandCenterHub.jsx:464`, `:696`). Today only the card redrew. A player admitted without a book also gets one redraw per window refocus (S3F-14).
4. **The League door's intent is taken one step earlier,** by the scope instead of the shell (`HubBookScope.jsx:34-37`). Same tab, same one-shot. The case with the per-game switch off is CF-1.
5. **An invisible scope around the stage** hands the band its two open actions (`CommandCenterHub.jsx:500`, `:789`). No element is added.
6. **The market state is read with its instant** and handed out with the sections (`hub/useHubReaders.js:157-158`, `:240`). One read, as today.
7. **Three checks run in each render and do nothing:** the book sheets' lapse, the intent's settle, the armory's close (`CommandCenterHub.jsx:464-468`).
8. **The card's site draws the second copy of the card,** handed the shell's read. With no book it draws nothing, as today's does.
9. **Everyone downloads the book layout's code** in the hub chunk. No report I read gives the size.
10. **Focus, scroll, words, order:** no change.

**The parity rows still hold the whole.** Six cases at two sites; the drawn hub and everything outside it must equal the switch-off drawing, character for character (`CommandCenterHub.portfolioSwitch.jsdom.test.jsx:193-232`). They compare one settled scene: no games, no Huddle, no research. For the rest I read every later switch site in a file that scene does not exercise (`DeploySection.jsx:175`, `HuddleSheet.jsx:29`, `Armory.jsx:448`, `HubAgentForm.jsx:92`, `hub/useHubSheets.js`). Each tests the layout, not just the switch, so none can reach a player without a book.

### B. The flip for a book owner: the first second

**What they see, on a phone at 390.** Today's hub draws first. When the read answers:

| Part | What happens |
|---|---|
| Header | The title and its buttons stay. The first line changes from "… · Flash" to "… · Market open". |
| The figure | The same element; it never restarts. It shrinks from today's hero (200 px or more) to 76 px and moves to the band's left edge. |
| The hero's words | "Shadow · your research partner", the status line and the three summary lines go. The agent's name, the archetype's half and the split bar arrive. |
| Tab row | Replaced. "Overview · Research · Partnership · Loadout" becomes "Overview · Ideas · Setups · Partnership", and moves up, because the band is 171 px where the hero was much taller. The third and fourth tabs change meaning. |
| The panel | Replaced whole: today's Overview list becomes the book line, the desk rows and the table. |
| Strip and bottom nav | Stay where they are. |

**On the desktop:** the band takes the full width, the Deploy card drops from the top right to beside the tabs, the next-action card goes (it becomes the "Needs you" strip), and Games and Activity leave the side column for under the table.

**Focus.** Kept on the header's buttons and the strip. Lost to the page if it was on today's tab row or inside today's panel (S3F-13). **Scroll.** The pane keeps its offset, but everything under it has changed height, so a player who scrolled lands somewhere arbitrary. **A tap in flight** can land on something else; a hold cannot commit by accident. **The screen reader's live region** is replaced in that moment, so an announcement made then is lost.

**How often, how long.** Once per page load. Coming back to the hub inside the same load draws the book layout at once (`useIdeaBook.js:32`, `:62`). The moment lasts as long as one request to `/api/practice-field/book`. No report measured it in production.

**Who meets it.** At a flip before 2 Dec: the accounts that hold a book today. From 2 Dec: every player in the first group, each time they open the app.

**The smallest fix I can find.** Keep the last good view on the device, and start from it.
- **Where:** `PracticeField/useIdeaBook.js`. It already keeps the last good answer in memory for exactly this; the change makes that survive a reload (`localStorage`, keyed by uid, holding the view's version).
- **What a player sees:** from the second load on a device, the book layout at first paint, drawn from the last view, then refreshed. Every figure is already stamped "Marks as of the close, …", so an older view says what it is. On the first load on a device, the switch happens once.
- **No placeholder for a player with no book:** nothing is stored for them, so they get today's hub exactly as now. A stored view is dropped the moment the route answers "no book" or "not for you".
- **Hub guards:** none touched; no hub file changes. It is the Practice Field's file, so it is that chat's lane.
- **Care needed:** the stored view is seeded only once the identity is known; a view of another version is ignored; it is cleared on sign-out.
- **Size:** small to medium. About 30 lines and five or six rows.

**For the decision.** The flip does not need this. If the flip lands before 2 Dec it reaches only today's book owners. Accepting the jump for the first group is safe, since nothing breaks, but it is the first thing each of them will see every morning, and the spec's own rule is to fix it first. I would task the fix to the Practice Field chat now and let it land when it lands.

### C. The spec, line by line

**Spec §2's surfaces**

| Surface | Status |
|---|---|
| Header | Built as PH-49 rules it. The phone's short date (PH-61) is not built yet. |
| The band | Built. The status lines are each desk's strip text (PH-47), not §5's wording. |
| The split bar | Built; read-only; the server's figures, the hub's "in use" (PH-45). |
| Tabs | Built. |
| Overview | Built. The Huddle chip sits by the band (PH-32). The brief moved to the agent's sheet (slice 4). |
| Ideas | Built, in the order PH-57 rules. |
| Setups | Built (PH-62). |
| Partnership | Built. No filter control is drawn (slice 4 R-1, accepted by PH-54). |
| Sheets | Built: the result, the agent's, the archetype's. |
| Game strip | Unchanged on the phone. **The desktop's "Take it into battle" card is today's Deploy card under its own words** ("Deploy", "Send Atlas into a game"). The label "Take it into battle" is drawn nowhere, and no ruling covers that. |

**The rulings**

| # | Status |
|---|---|
| PH-1 | Built; the chip's place changed by PH-32. |
| PH-2 | Built: the server's figure. |
| PH-3 | Built: no pulse. |
| PH-4 | Built differently under PH-47. The guard row with a real name exists. |
| PH-5 | Built; completed by PH-50. |
| PH-6 | Built; no filter control (PH-54). |
| PH-7 | Built. |
| PH-8 | Built; made exact by PH-27. |
| PH-9 | Built as ruled. **Its fix is not built** (answer B). |
| PH-10 | Built. |
| PH-11 | Built. It holds only while the other switches are on (CF-3). |
| PH-12 | Built; made exact by PH-26. Heavier than drawn (S3F-8). |
| PH-13 | Superseded by PH-24. |
| PH-14 | Done: PR #1117. |
| PH-15 | Built: a still on phones. **The timing was not done** (slice 2 R-13, accepted by PH-43). See CF-4. |
| PH-16 | Built differently under PH-49. |
| PH-17 | Built. |
| PH-18 | Built differently: the band's two rows by PH-47, the bar's label by PH-45. Every other §5 string is pinned. |
| PH-19 | Built. |
| PH-20 | Built: off. Of its three preconditions, this review is done, the timing is not (CF-4), the walk is ahead (CF-18). |
| PH-21 | Done. |
| PH-22 | Standing: two copies. See F. |
| PH-23 | Built and pinned. |
| PH-24 | Done. |
| PH-25 | Superseded: slices 4 and 5 replaced the stand-ins. |
| PH-26 | Built. |
| PH-27 | Built. |
| PH-28 | Built. |
| PH-29 | Superseded by PH-50. |
| PH-30 | Built. With the switch on it also fires with the per-game switch off (CF-1). |
| PH-31 | Standing. |
| PH-32 | Built. |
| PH-33 | Built: "Hold to deploy", and the pressed state. The pressed state misses the Finished rows (CF-5). |
| PH-34 | Followed. |
| PH-35 | Built. |
| PH-36 | Built. Awaits the walk: at 834 the book line starts 608 px down. |
| PH-37 | Superseded by slice 4: the halves are buttons. |
| PH-38 | Built. |
| PH-39 | Built; narrowed by PH-45. |
| PH-40 | Built. |
| PH-41 | Built. |
| PH-42 | Followed. |
| PH-43 | Readings accepted; nothing to build. |
| PH-44 | Built: 154 px at 320. |
| PH-45 | Built and pinned. |
| PH-46 | Standing: two sources for the agent's name. |
| PH-47 | Built. |
| PH-48 | Built. |
| PH-49 | Built. |
| PH-50 | Built. One "Shadow" is left, in the armory's intro line, reachable only with the per-game switch off (CF-3). |
| PH-51 | Built. |
| PH-52 | Built; the exception is PH-56. |
| PH-53 | Followed. |
| PH-54 | Readings accepted. |
| PH-55 | Built; held equal by a test (CF-10). |
| PH-56 | Built. |
| PH-57 | Built. |
| PH-58 | Built: not drawn. |
| PH-59 | **Not built: waits for the fix round's decision** (§4). |
| PH-60 | Standing. |
| PH-61 | **Not built yet: the fix round.** |
| PH-62 | Accepted as built. |
| PH-63 | Done. |

**Promised and missing, with no ruling to cover it:** the label "Take it into battle" (spec §2), and the phone timing as a precondition of the flip (PH-20; the figure staying a still is covered, the precondition is not). Nothing else.

### D. The other switches

| Switch (today) | Turned off while the portfolio switch is on | A control that does nothing? |
|---|---|---|
| `AGENT_FORM_ARMORY_ENABLED` (on) | **Phone:** today's hero returns, with "Shadow · your research partner" and the three summary lines, over the four book tabs. No band, no split bar, no way to open the agent's or the archetype's sheet. **Desktop:** the band stays; the Deploy card's loadout line selects a hidden area. | **Yes:** the desktop's loadout line. |
| `PER_GAME_LOADOUT_ENABLED` (on) | **Desktop:** the same dead loadout line. **Both:** the Deploy card and the Huddle sheet say "your agent"; the armory can show "…the armor Shadow wears…". The phone's strip still opens the Loadout sheet. | **Yes:** the desktop's loadout line. |
| `AGENT_FORM_HUB_ENABLED` (on) | The desktop band draws the old Shadow canvas at the hero's size inside a 120 px cell. It also forces the armory off, by its own pin. | Broken drawing. |
| `PRACTICE_FIELD_SCREEN_ENABLED` (on) | **Safe.** The read never starts, so every player gets today's hub, with no card. | No. |
| `SHARED_RESEARCH_MODE` (allowlist) | **Safe.** Outside admission the Ideas tab draws no "Work an idea" and no "Being worked", and the agent's sheet draws no "Worth exploring". | No. |
| `EXPLORE_MODE` (off) | **Safe.** The "Explore" door is drawn only at `'on'`. | No. |
| The Huddle and Scouting Board switches (on) | **Safe.** Their chip, sheet and link are not offered. | No. |

**What the flip should pin.** One row in the switch's own pin test: while this switch is on, the armory, per-game loadout, hub-figure and Idea book screen switches are on. A rollback of one of them then fails with a message that says to turn this one off in the same change. That is cheaper and safer than building the dead arms. The band's suite already goes red on such a rollback (27 to 38 rows), but with no instruction.

**What the docstring should state:** what the switch does now; the four switches it needs, and that turning one off means turning this off in the same commit; that the research and Explore switches only add or remove doors; and the rollback.

### E. Rolling back — sound

- **Does every player get today's hub, the card and the full-window screen, exactly as before?** Yes, by construction. Every switch read is a literal test the build folds away, and each slice's switch-off build was byte-identical to `main`'s in every non-map file, the merge included.
- **Is that path tested today?** Yes, and it stays tested after the flip. The bundle rows rewrite the literal to `false` in memory before they check the fold (`portfolioHub.flagOffBundle.test.js:44`). The parity suite holds the switch behind a getter; one hub suite pins it off; every book suite pins it on in its own mock. A rollback is two lines: the literal and its value row.
- **One thing changes after the flip:** the hub suites that do not mock the switch will then run with it on. The switch-off state keeps the bundle rows and the parity rows, not the whole hub suite. So the flip PR should build once with the literal back at `false` and compare with `main`'s build.
- **Does anything a book owner did leave a mark the old layout mishandles?** No. The tab and the open rows live in the page and are gone. "Later" writes the same session marker today's card writes. Armor, lists, traits, a Huddle confirmation and research are the same writes today's hub makes. The kept read is in memory only.

### F. The flip PR

**Before it, in the fix round** (so the flip stays configuration only):
1. CF-1(a): the book scope takes the League door's intent only while the per-game loadout and armory switches are on. A one-expression fix in `HubBookScope.jsx`, with its pinned lines in the two flag censuses.
2. CF-1(b): `useHubReaders.s4.integration` pins the switch off in its own mock, as the s3 suite does.
3. Then the proof: the full Linux suite and `test:rules` with the four edits applied (0 failed), and the control, the literal alone (exactly three rows red).

**The flip PR itself:**

| # | File | Edit |
|---|---|---|
| 1 | `src/config/commandCenterPortfolioFlags.js:23` | The literal, to `true`. |
| 2 | the same, `:10-21` | The docstring, rewritten (answer D). Today it describes slice 1: "hands the same read to the entry card". |
| 3 | `src/config/commandCenterPortfolioFlags.test.js:28` | The value row, to `true`. |
| 4 | the same, `:42`, and its header `:4-9` | The guard row turned around; the header speaks of a flip still to come. |
| 5 | `src/config/flagPinGuard.test.js:136-137` | The dark-by-design entry removed. |
| 6 | the same, `:135` | The "ships off" comment replaced by an "intentionally absent" note, as the screen switch has at `:129-134` (S3F-15). |
| 7 | `commandCenterPortfolioFlags.test.js` | New: the pin row of answer D (CF-3). |
| 8 | The PR's text | The founder's waiver of the phone timing (CF-4). The checks: the full suite at the flip's head; the control; one build with the literal back at `false`, compared with `main`'s. |

**Nothing else belongs in it.** The smoke branch retires with the flip (PH-42).

**PH-22, the two copies of the card: a cleanup right after, not in the flip.** The cleanup is a deletion (CF-11): the second copy cannot draw with the switch on. Remove `IdeaBookEntryView`, its 14 doubled rows and the two-copies test; the hub's site draws nothing inside a scope. The default card, which the switch-off build uses, stays byte for byte, so the way back is untouched. Keeping it out of the flip keeps a rollback a clean two-line revert. Do not make the merge slice 1 proposed: it would change the switch-off build, and with it the proof of answer E.

### G. The Practice Field lane

**What the next Practice Field build meets:**
1. **The hub's guard reads inside `IdeaBookScreen.jsx`.** Every top-level function must be listed as drawn by the hub or as the page's own. A drawn one may hold no effect, timer, listener or read. Eleven functions are drawn now. It fails only in the full suite, in a Command Center file. The message is good but stale (CF-9).
2. **Three more modules are scanned whole:** `IdeaBookParts.jsx`, `ideaBookStyle.js`, `ideaBookCopy.js`. An effect or a timer added anywhere in them fails the hub's guard.
3. **Five switch sites in `IdeaBookScreen.jsx` are counted.** Adding or removing one fails the bundle row, which says to update the count.
4. **Three drawings exist twice** (CF-10): the result, the call's row with its caption, and the drafts' block. A change to the Idea book's version fails a hub row until the hub's copy follows. A change to a shared word in `IDEA_BOOK_COPY` carries through on its own.
5. **The hub's tests are fed by the server's own view builder and scenes.** A changed scene can fail hub rows that pin its words.
6. **A view version bump** now takes the whole book layout away from a stale client (CF-13).

**The four ruled items. The code gives no reason against any of them.**
- **A per-file taker row: agree.** The pattern is already in the guard for the screen's parts (`mount.guard.test.js:1538-1543`).
- **Exit with the built `CallWord`: agree.** The hub's result sheet already draws it (`BookSheets.jsx:58`).
- **The caption from `IDEA_BOOK_COPY.afterClose`: agree.** `setups.callCap` and its equality pin then go.
- **The mark in "Runs your short slot": agree, with one fact.** The built part is the desk's mark, a small ringed dot that is the same for every archetype (`IdeaBookParts.jsx`, `DeskMark`). It is not the armored figure the design draws there. It will match the desk rows and the two sheets, not the mock-up. Hand it the desk's name, or a screen reader meets an image with no name.

### H. Every word a book owner reads

Words with no mark are plain and true as far as I can judge. Tags: **Hub** (a hub fix), **PF** (a Practice Field change), **Founder** (his call).

| Where | The words | Mark | Tag |
|---|---|---|---|
| **Header** | "{date} · Market open / After hours / Market closed"; "Command Center" | "After hours" is shown all morning before the open. The first line breaks inside "Market open" at 390 until PH-61. | Founder; Hub |
| **Band** | The agent's name; "your research partner"; the archetype's name; "runs your short slot" | — | |
| | The two status lines ("held 3 · passed on 3 drafts", "held 2") | **Repeat** the desk rows just under them, word for word. | PF (the view carries band words, PH-47) |
| | "Atlas's desk 70%", "Cash 10%", "Trend Follower's desk 20%" | — | |
| | "35% in use", "**124% in use**" | Reads as an error. It is true by PH-2: held value over the desk's share. The design wrote "all in use". | PF; Founder |
| **Tabs** | Overview · Ideas · Setups · Partnership | — | |
| **Overview** | The book line: the value, "+$22.55 · +0.02% today", "Since 1 Sep", "SPY", "Cash", "Paper money. Your agents run this book; you watch." Paused: "Code still sells at lines." | — | |
| | "Needs you" titles and actions: "Open your live game", "Your game is deployed", "Review your … game in the Film Room", "Huddle ready", "Play your first BaggerBomb game against a CPU"; "Open game", "Open Film Room", "Open huddle", "Hold to deploy", "Later" | — | |
| | Desk rows: "{desk} · opened / admitted / held n / called Exit on … / … sold at its line by code / passed on n drafts" | — | |
| | Table: Symbol, Mark, To its line, P/L Open, P/L Day; "Short", "Day 2 of 10", "Entering", "Bought today", "Settled today"; "vs XLE"; "4.0% away" | — | |
| | Name sentences: "Buys at the next session's first window", "Sold at its line by code · {date}", "Below its line · code sells at the next session's first window", "Sold at the settlement · {date}", "Bought today · first mark at tonight's close", "Waiting on data", the delisting lines | One settlement has three phrasings across the hub: "Settled today", "Sold at the settlement", "Settled early by the manager". | PF |
| | An open slot: "Short · open · Trend Follower's desk looks tonight." | — | |
| | The opened detail: Name, Entry, Now, Line; Shares; Position value; Gap; "vs SPY"; "Today's call" / "Last call"; HOLD / EXIT; "{desk} · after the close, {date}"; the source chips | "The founder · 19 Nov" and "Entered by the founder" would mean nothing to a player. Today only the founder's book has them. | PF |
| | "Marks as of the close, {date}." | — | |
| | Under the table: "No games yet", "Your first BaggerBomb game against a CPU starts from Deploy, below.", "Recent activity · your last 10 games and current loadout", the history row | — | |
| **Ideas** | "Work an idea"; "Explore"; "Being worked"; "Research in progress · last update … · 3 findings"; "Continue" | — | |
| | "In the portfolio"; "{slot} · {names}"; "No ideas in the portfolio yet." | An idea settled today sits here and under "Finished ideas" (CF-6). | Hub; Founder |
| | "Finished ideas"; the row: "Long · **Settled early by the manager**" | Who is "the manager"? No other word in the hub names one. It is the desk that called Exit. | PF |
| | "What each desk considered", then "{desk}", then "**Ideas the desk passed on**" | Two headings that disagree, and the second sits over an admitted draft. | PF |
| | "3 drafts · 1 admitted · 1 not chosen · 1 refused"; "Admitted", "Not chosen", "Refused: {reason}"; the 48 refusal reasons | I read all 48. None marked. | |
| **Setups** | "{Archetype}'s desk: what it holds, what it wrote and what it considered."; "Runs your short slot · {archetype}" | The name three times in three lines with the card under them. Mild. | Founder |
| | The idea card; "Open. {desk} looks for an idea at tonight's close."; "written after the close, {date}" | A failed check's sentence is drawn twice (accepted, slice 5 R-10). | |
| | "Ideas the desk passed on" | As above. | PF |
| **Partnership** | "**Partnership isn't part of this release.** A preference will only ever stand once you confirm it." | Untrue on a tab that ships (CF-7). | Founder, then Hub |
| | "**History**" over "**Finished ideas**" | Two headings for one list. | Hub |
| **Result sheet** | "Finished · Long · 60 sessions"; "{how it ended} · {date}"; Lines: Held / Line hit / Not seen; Result: Ahead / Behind / Inconclusive / Not measurable | — | |
| | Process: "**Followed the plan**"; Evidence: "One run"; Adoption: "No offer" | "Plan" is a word §5 keeps out of this build, and no plan is shown anywhere. "Evidence" and "Adoption" are explained nowhere. All three are the server's (slice 4 R-4). | PF; Founder |
| **Agent's sheet** | "{Agent}" / "Your research partner"; "Daily Regime Brief", "Brief for … · Generated …"; "Worth exploring"; "Work an idea"; "Its desk"; "Atlas's desk · Medium · Long"; "Open Ideas" | The stories look like a list to tap and are not (PH-59). The brief shows no sentence until tapped; the design shows its first line. | Founder |
| **Archetype's sheet** | "Who runs your short slot"; "Trend Follower"; "runs your short slot"; "Its desk"; "**Trend Follower's desk · Trend Follower · Short**"; "Open Setups" | CF-8. | Hub |
| **Deploy card, strip, Loadout sheet** | "Send Atlas into a game"; "Next deploy carries"; "Ready to deploy"; "Hold to deploy" and its two helper lines | — | |
| | "**Speculator · No book · open market**"; "NO BOOK"; "No book · open market. Deploy works without one."; "Choose a list" | "No book" is said five times in the Loadout sheet of a player whose hub is their Idea book. "Book" here means a watchlist. And "Speculator", the battle archetype, sits one card from "Trend Follower", the book's. | Founder (the loadout's words) |
| **Armory, Huddle** | "{Agent} · fitted preview"; "Huddle with {Agent}"; the Huddle's "Game plan" | "Game plan" is ruled outside §5 (PH-31). | |

### I. The pictures against the design

Compared: the merged build's 390 and 1440 pictures with the design's frames, rendered from the file. Tags: **Ruled**, **Fix round**, **Later**.

| Where | What a player would notice | Tag |
|---|---|---|
| Header, 390 | The first line takes two lines and breaks inside "Market open". The design: "FRI 27 NOV · MARKET OPEN" on one. | Fix round (PH-61) |
| Band, both | No pulse, no side lights. | Ruled (PH-3) |
| Band, both | The statuses are the desk's strip text; the design has "2 ideas running · 2 being worked" and "3 setups running". | Ruled (PH-47) |
| Split bar | "Atlas's desk 70%" for the design's "Atlas 70%"; "124% in use" for "all in use"; not a button. | Ruled (PH-39, PH-41, PH-45) |
| Overview, both | No "A result is in · Read it · 2 more" strip. The build's strip is today's next action, and heavier. | Ruled (PH-12); its weight: the walk (S3F-8) |
| Overview, both | Desk rows and slot headers carry a small dot; the design draws each desk's own figure. | Ruled (PH-10) |
| Overview, 1440 | The table has the built "To its line" gauge, not the design's setup rows. | Ruled (PH-10); Later |
| Desktop, right column | "Deploy / Send Atlas into a game", not "Take it into battle" with "Battles as …". | Later (no ruling names the label) |
| Ideas, both | No heading with its ring and line; no counts beside the section names. | Ruled (PH-41) |
| Ideas, both | One door, full width, where the design has two side by side. | Ruled (PH-51) |
| Ideas, both | "Being worked" is one line and Continue; the design has a card per item with a chip and a quoted question. | Ruled (PH-41) |
| Ideas, 390 | **Each idea is the full built detail,** where the design draws a compact card of about 90 px. The tab is about 2,490 px tall against the design's 1,300. | Later (a compact card is a new part); look at it on the walk |
| Ideas, both | "What each desk considered" is last, not inside "Being worked". | Ruled (PH-57) |
| Ideas, 1440 | Two columns of full detail; the design has three lanes. | Ruled (PH-54) |
| Setups, both | No "Change", tests, chart, "Up next" or playbook. The idea, the note and the drafts instead. | Ruled (PH-7, PH-11) |
| Setups, both | No mark in "Runs your short slot"; Exit drawn like Hold. | Fix round (ruled) |
| Partnership, both | The reserved line and History. The design has a preference card, "Whose ideas and setups did what" and a filter. | Ruled (PH-6; spec §5, §9) |
| Partnership, both | "History" over "Finished ideas". | Fix round |
| Agent's sheet | The brief is a closed row; the design shows its first sentence and "Read the full brief". | Later; look at it on the walk |
| Agent's sheet | Stories are a headline and a reporter; the design has chips, quoted questions and "Open Explore". | Ruled (PH-51, PH-59) |
| Archetype's sheet | A name and a desk line; the design has six archetype tiles and "Runs it now". | Ruled (PH-11) |
| The split's sheet | Not built. | Ruled (PH-11, PH-39) |
| Everywhere | The Idea book's parts set their numbers in the system's mono face; the hub's labels are in JetBrains Mono. Two mono faces share a screen. | Later |

### J. Keyboard and screen reader, end to end

Walked by reading: header, band, tabs, each panel, each sheet. **Nothing stops a keyboard or screen-reader user.** The order is the header's controls, the agent's half, the archetype's half, the tabs, the panel, the strip. Every sheet traps focus, closes on Escape and returns focus to what opened it; a sheet opened over the Loadout sheet returns to its own control.

**Three things that mislead:**
1. **Each half's name is heard twice** (slice 4 R-7): once from the figure's image name, once from the button. The desk line in both sheets does the same: "Atlas's desk mark", then "Atlas's desk". (`HubAgentForm.jsx:92`; `BookBand.jsx:191`; `BookSheets.jsx:73`.)
2. **Focus drops to the page when the book layout arrives or leaves** while focus is on a tab or a row that goes away (S3F-13). With answer B's jump this is once per page load for a keyboard user who has already moved.
3. **The live region is replaced when the layout changes** (slice 2 R-9). A deploy's phase announced in that same moment is lost.

**Polish:**
- No headings inside the tabs. The section names are plain text, so heading navigation finds only "Command Center" and a sheet's title.
- The agent's sheet is named "Your research partner"; the name "Atlas" is in the eyebrow, outside the dialog's name. The result sheet is named "Finished idea result"; the idea's names are its title, not its name.
- The Overview's desk rows sit in a block labelled "Since yesterday" with no role, so the label is never read (`IdeaBookScreen.jsx:138`; the Practice Field's).
- The Setups panel has no control; Tab lands on the panel and moves on. Correct, but silent.

### K. Cost on a phone — sound; one thing to measure later

**Drawn, against today's hub:**
- **One live figure, as today, but at 76 px** where today's hero is 200 px or more. The archetype's figure is a still. Behind the armory's sheet both pause.
- **The Overview** is the book line, two desk rows and a table of a dozen rows or so, each a button. Small. Under it, today's lists.
- **The Ideas tab** is the heaviest panel: each idea's full detail at once. A few hundred elements, no images, no timers. Long to scroll, not slow to draw.
- **A tab change** fades the new panel in, on opacity alone.

**Redrawn:**
- The whole shell, with the open panel, redraws whenever the shell does: a poll of live games, a hold's progress, one per window refocus. Nothing is memoised, as in today's panels. At this size it does not matter.
- No hub file gained a timer, a listener or an observer.

**The one thing I would measure on a mid-range phone:** a sheet sliding up over a moving figure behind a blurred backdrop (CF-14). Today's History and Activity sheets already do this. The book layout opens sheets far more often.

### L. The tests as a whole

- **Did an earlier slice's row become unable to fail?** Three places:
  1. **The second copy of the card.** Its 14 doubled rows and the two-copies test still run and can still fail, but since slice 3 they test a component that cannot draw with the switch on (CF-11).
  2. **Slice 5's "the hub cannot reach these parts" premise.** Slice 4 opened them hub-wide, and no row pins which hub file may take which. Already held for the fix round.
  3. **The copy pin on "Today's brief"** holds a string nothing draws (CF-16).
- **Are slice 1's parity rows still testing what matters?** Yes: the whole drawn hub and the page outside it, character for character, for all six fall-through cases at both sites. Their limit is one quiet scene, with no game, Huddle or research. I covered the rest by reading (answer A). One parity run on a busier scene would make that permanent.
- **The gap that mattered** was not a row but a run: nobody ran the whole suite with the switch on after slice 1. That is CF-1.
- **Under load:** on Linux at 8 workers, 0 failed at every final head, and in my run only CF-1's two. On Windows under load, `backingBetaFlags.test.js` timed out once at the merge, and slice 3 recorded eleven 5-second timeouts, green on rerun. `shadowCpuQuoteIntegrityFlags.test.js` fails on any CRLF checkout.

---

## 4. The fix round's list

| Item | Answer | Size |
|---|---|---|
| The phone header's short date (PH-61) | **Agree.** The header knows it is the phone's; the date needs a short form. It will still take two lines at 320. | Small |
| Whether a "Worth exploring" story opens "Work an idea" (PH-59) | **Disagree, for now.** The research sheet opens only on its start view or on a session (`SharedResearchSheet.jsx:92`, `:105`). A tapped story would open the general list, and the player would have to find the story again. Leave the stories as text with the one door until the sheet can take a story, or Explore opens. | Small as a tap to the start view; medium if the sheet takes a story |
| The four Practice Field parts and the per-file taker row | **Agree, all five.** One fact on the mark (answer G). | Small each |
| The "Needs you" strip is heavier (S3F-8) | **Change.** Wait for the walk. If he wants the design's line: a text action for the open and review kinds; the hold stays a button, because a hold cannot be a text link; "Later" stays. | Small to medium |
| The book layout assumes other switches (S3F-9) | **Agree,** as a pin row and the docstring, in the flip PR (CF-3). Do not build the dead arms. | Small |
| The stale "ships off" comment and the docstring (S3F-15) | **Agree,** in the flip PR. | Small |
| Stale comments on slice 3's stand-ins (R-2) | **Agree.** Add the guard's message, which matters more than the comments (CF-9). | Small |
| Two copies of the archetype desk's id (R-4) | **Agree.** There are four: `bandModel.js:59`, `bookTabs.js:82`, `BookSetups.jsx:29`, and the literal in `bookTabs.js:37`. | Small |
| Partnership's two headings (R-8) | **Change.** Drop the hub's visible "History" and keep the part's "Finished ideas"; the section keeps a spoken name. Hiding the part's heading would add a sixth switch site to the Practice Field's file. | Small |
| Each band half's name is heard twice (R-7) | **Agree.** While the halves are buttons, hide the two figures' image names from readers; the button already says the name, the role and the status. | Small |

**The whole list, with mine, in three groups**

**Before the flip (the fix round)**
1. **CF-1: the two rows the flip turns red, then the full switch-on run and its control.** The blocker.
2. The phone header's short date (PH-61).
3. The four Practice Field parts and the per-file taker row.
4. CF-5: the pressed state on the Finished rows.
5. CF-6: an idea settled today, listed twice.
6. CF-7: the Partnership tab's opening line (the founder's words), with Partnership's two headings.
7. CF-8: the archetype's sheet's repeated line.
8. CF-9 and the stale comments.
9. Each band half's name heard twice.
10. The founder's walk (CF-18: the preview's two allowlists first). The "Needs you" strip's weight is decided there.

**In the flip PR**
1. The four edits.
2. The docstring, rewritten (S3F-15, S3F-9).
3. The "ships off" comment (S3F-15).
4. CF-3: the pin row for the four needed switches.
5. CF-4: the founder's waiver of the phone timing, in the PR's text.
6. The checks: the full suite at the flip's head, the control, and one build with the literal back at `false`.

**After the flip**
1. CF-2: the first second (the Practice Field's lane; ideally before 2 Dec).
2. CF-11: the entry card's cleanup, right after (PH-22).
3. The four copies of the archetype desk's id.
4. CF-16: the unused "Today's brief" string.
5. CF-14: pause the figures behind any sheet, after measuring.
6. CF-12: the market calendar for 2027, before 31 Dec.
7. PH-59: a story that opens its own research, when the sheet can take one.
8. The words tagged for the Practice Field chat (§6).
9. A compact idea card for the Ideas tab, and the brief's first line in the agent's sheet, if the walk asks for them.

---

## 5. For the founder's walk

In the order you would meet them on your phone:

1. **Open the app cold and watch the first second.** Today's hub appears, then most of the screen changes. Judge whether the first group can live with that each morning.
2. **Read the header's first line.** The date and "Market open" break across two lines until the short date is built.
3. **Read the band's two small lines, then the two desk rows under the tabs.** They say the same thing twice. Also look for a figure such as "124% in use".
4. **Tap the agent's half.** The brief shows no words until you tap it, and the stories under "Worth exploring" cannot be tapped.
5. **Tap the archetype's half.** The sheet says who runs the short slot three ways and offers one door.
6. **On the Overview, press a desk row, an idea's header and a name.** Check the row darkens under your thumb and the detail opens under it. If a "Needs you" strip shows, judge its weight.
7. **Open Ideas and scroll to the bottom.** It is long. Press a row under "Finished ideas": nothing shows under your thumb, then the result opens. Read its words: "Settled early by the manager", "Followed the plan", "Adoption · No offer".
8. **Open Setups.** It is thin. Find "Ideas the desk passed on" over a draft marked "Admitted".
9. **Open Partnership.** The first sentence says the tab is not part of this release. Under it, "History" sits over "Finished ideas".
10. **Tap the strip's left side to open the Loadout.** Count "No book". Change the armor, close it, and check you land back in the Loadout sheet.

---

## 6. For the Practice Field chat

Every item tagged as a Practice Field change, to paste:

1. **"Settled early by the manager"** (`api/_utils/practiceField/bookViewCopy.js:268`). No other word names a manager. Name the desk, or say "closed early".
2. **"Ideas the desk passed on"** (`src/components/PracticeField/ideaBookCopy.js:24`) sits over admitted drafts. In the hub it also sits under "What each desk considered".
3. **The archetype desk's lane repeats its name** (`bookView.js:788`: "{archetype} · Short"). Beside the desk's name it reads "Trend Follower's desk · Trend Follower · Short". The hub will stop drawing the lane in its sheet; a lane without the name would let it come back.
4. **"124% in use."** A wording for a desk over its share: the design's "all in use", or "over its share".
5. **The band's status words.** The view should carry a finished status line per desk for the band (PH-47), so the band stops repeating the desk rows.
6. **The agent's name in the view** (PH-46), so the band and the desks' names have one source.
7. **The result's columns:** "Followed the plan" uses a word the hub's spec keeps out of this build, and "Evidence · One run" and "Adoption · No offer" are explained nowhere a player can see.
8. **One settlement, three phrasings:** "Settled today" (the slot's line), "Sold at the settlement" (a name's line), "Settled early by the manager" (History).
9. **"The founder" and "Entered by the founder"** on a thesis and its chip, if a founder-entered idea can ever sit in a player's book.
10. **Three parts to export, so the hub's copies can go:** the calls row with its day (PH-62), a pure result body (PH-55), and the drafts' block. Until then a change to any of the three fails a Command Center row.
11. **The first paint** (the hub's PH-9): keep the last good view on the device in `useIdeaBook.js` and start from it, keyed by uid and view version, cleared on "no book", "not for you" and sign-out. Small to medium. The spec wants it before other players get books; the first group's open on 2 Dec.
12. **A view version bump** now takes the whole book layout away, silently, from a client still on the old reader, where it used to hide one card.
13. **What a Practice Field build meets in its own files:** the hub's guard reads inside `IdeaBookScreen.jsx` (every top-level function listed as drawn or page-only; a drawn one may hold no effect, timer, listener or read); `IdeaBookParts.jsx`, `ideaBookStyle.js` and `ideaBookCopy.js` are scanned whole for the same; five switch sites are counted. All of it fails only in the full suite.
14. **Two small accessibility items in the parts:** the strip's block is labelled "Since yesterday" with no role, so the label is never read (`IdeaBookScreen.jsx:138`); a desk's mark given no name is an image with no name (`IdeaBookParts.jsx`, `DeskMark`).
15. **Carried from slice 5's report:** a whitespace-only archetype name is kept by the server's desk names and trimmed by the hub.
