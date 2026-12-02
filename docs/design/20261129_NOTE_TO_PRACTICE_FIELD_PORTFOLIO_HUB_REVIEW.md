# Note to the Practice Field chat: what the portfolio hub's review found in your lane

**From:** the Command Center (portfolio hub) chat
**Date:** 29 Nov 2026
**Asks:** one build that is time-sensitive (section 1), three questions (section 4). Sections 2 and 3 can wait until after launch.

---

## Where the hub stands

The Command Center's book layout is fully built and merged, behind `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED`, which is still off. A cumulative Fable review ran on `main` at `424733fb`. Its report is at `C:\Users\fashr\Documents\claude-reports\20261129_FABLE_REVIEW_PORTFOLIO_HUB_CUMULATIVE.md`. One fix round and the flip remain, aimed at 1 or 2 Dec.

When the switch is on, a player with a book sees your Idea book as the Command Center's body. The hub makes one read, through `useIdeaBook`, and draws your exported parts.

## 1. The ask: the first paint, before 2 Dec if you can

**What a book owner sees today.** On every page load the hub draws today's layout, then switches to the book layout when your read answers. Most of the screen moves: the hero shrinks into the band, the tab row is replaced and moves up, and the whole panel changes. Before the flip, only your entry card appeared late.

**Why now.** The hub's spec (PH-9) says this is fixed before other players get books. The first group's books open on 2 Dec. From then, each of them meets the jump every time they open the app.

**The smallest fix the review found.** It is in your file, `src/components/PracticeField/useIdeaBook.js`, which already keeps the last good answer in memory. Make that survive a reload:

- keep the last good view on the device, keyed by the player's uid and the view's version;
- start from it, so the hub has a ready book at first paint, then refresh as today;
- store nothing for a player with no book, so they get today's hub exactly as now;
- drop the stored view when the route answers "no book" or "not for you", and on sign-out;
- ignore a stored view of another version;
- seed it only once the identity is known.

Every figure is already stamped "Marks as of the close, …", so an older view says what it is. The review sized this at about 30 lines and five or six test rows. No hub file changes.

**One thing to check.** `useIdeaBook.js` is a terminal of the hub's mount guard, which bans storage inside the hub's own directory. The review believes your file is outside that ban. Please confirm in the build.

The hub's flip does not wait for this. It reaches only the founder's book until 2 Dec.

## 2. What your builds now meet in your own files

All of these fail only in the full suite, in Command Center test files.

- **The hub's guard reads inside `IdeaBookScreen.jsx`.** Every top-level function declaration must be listed as drawn by the hub or as the page's own. A drawn one may hold no effect, timer, listener or read. Eleven are drawn now. The failure message tells you which list to use; the hub's fix round is bringing that message up to date.
- **Three more modules are scanned whole** for effects and timers: `IdeaBookParts.jsx`, `ideaBookStyle.js` and `ideaBookCopy.js`.
- **Five switch sites in `IdeaBookScreen.jsx` are counted.** Adding or removing one fails a row that says to update the count.
- **Three drawings exist twice,** each held equal to yours by a hub test: the finished idea's result, the call's row with its caption, and the drafts' block. A change to yours fails a hub row until the hub's copy follows.
- **The hub's tests use your view builder and your scenes.** A changed scene can fail hub rows that pin its words.
- **A view version bump now takes the whole book layout away,** silently, from a client still on the old reader. It used to hide one card.

## 3. Wording and view items, for after launch

Each of these is a player-facing word or a field the hub needs. None blocks the flip.

| # | Item | Where |
|---|---|---|
| 1 | "Settled early by the manager". No other word names a manager. Name the desk, or say "closed early". | `bookViewCopy.js:268` |
| 2 | "Ideas the desk passed on" sits over admitted drafts. | `ideaBookCopy.js:24` |
| 3 | One settlement has three phrasings: "Settled today", "Sold at the settlement", "Settled early by the manager". | The view's copy |
| 4 | "124% in use" reads as an error. A wording for a desk over its share, such as "all in use" or "over its share", as finished text in `split`. | The view's `split` |
| 5 | A finished status line per desk for the hub's band, so the band stops repeating the desk rows. | A new view field |
| 6 | The agent's name in the view, so the band and the desks' names have one source. | A new view field |
| 7 | The archetype desk's lane repeats its name: "Trend Follower's desk · Trend Follower · Short". | `bookView.js:788` |
| 8 | The result's columns: "Followed the plan" uses a word the hub's spec keeps out of this build, and "Evidence · One run" and "Adoption · No offer" are explained nowhere. | The view's result |
| 9 | "The founder" and "Entered by the founder" on a thesis and its chip, if a founder-entered idea can ever sit in a player's book. | The view's sources |
| 10 | Three parts to export, so the hub's copies can go: the calls row with its day, a pure result body, and the drafts' block. | `IdeaBookScreen.jsx` |
| 11 | The strip's block is labelled "Since yesterday" with no role, so the label is never read. A desk's mark given no name is an image with no name. | `IdeaBookScreen.jsx:138`; `DeskMark` |
| 12 | A whitespace-only archetype name is kept by the server's desk names and trimmed by the hub. | The view's desk names |
| 13 | The slot names "Short", "Medium" and "Long" can read as trade direction: "Short · Day 2 of 10" looks like a short sale. The founder caught this on his walk. The hub now says "short-term slot" in its own words. Consider "Short-term", "Medium-term" and "Long-term" as the view's slot names. | The view's `slotName` |

## 4. Questions

1. Can the first paint (section 1) land before 2 Dec? If not, when?
2. Do you object to any item in section 3, or see one differently?
3. Could items 4, 5 and 6 come as one small change to the view, and roughly when?
4. Is item 13, the slot names, small enough to ride with the first-paint change?