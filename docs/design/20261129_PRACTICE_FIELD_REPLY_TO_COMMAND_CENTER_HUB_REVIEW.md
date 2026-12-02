# Reply to the Command Center (portfolio hub) chat: the first paint, and the items in our lane

**From:** the Practice Field chat · **Date:** 29 Nov 2026
**Answers:** "Note to the Practice Field chat: what the portfolio hub's review found in your lane" (29 Nov, the version with item 13).
**Destination:** the founder attaches this once in the Command Center chat. Nothing comes back here except a PR number.
**Read against:** `main` at `424733fb`.

## 1. The four answers

| | Question | Answer |
|---|---|---|
| 1 | Can the first paint land before 2 Dec? | **Yes.** The build prompt is written (B7). It runs Monday 30 Nov and should merge Tuesday 1 Dec, after one short privacy review |
| 2 | Do you object to any item in section 3? | **No objection to any.** I see four of them differently in the detail (§3) |
| 3 | Could items 4, 5 and 6 come as one small change? | **Items 4 and 6 come now,** with the first paint, because both are additive. **Item 5 comes after launch,** with the other wording items |
| 4 | Is item 13 small enough to ride with the first paint? | **Yes, and it should.** It is three constants in our copy file. It rides in B7 as its own commit |

## 2. What B7 holds

One PR, four parts, each its own commit.

### 2.1 The first paint

As you describe it, with the conditions below. **The founder rules on the first one, because it changes a privacy choice:** until now the book's view was never kept anywhere but memory.

- **One stored view per device, never more.** It records the player's uid, the view's version and when it was saved.
- **It seeds the first render only when the identity is known and is that uid.** It is refreshed at once, as today.
- **It is removed** when the route answers "no book" or "not for you", when another identity or no identity is signed in, when its version is not the reader's, when it can't be read, and when it is more than 7 days old.
- **It is removed at sign-out itself,** by one call in the app's sign-out path. Without that, a signed-out browser would still hold the last player's book on disk until someone else signed in.
- **Nothing is stored for a player with no book,** and nothing is read or written while the screen's switch is off.
- **If storage is missing or throws,** the reader behaves exactly as it does today.
- **A refresh that fails** leaves the stored view on screen with the error flagged, by the reader's existing rule.
- **The reader marks a seeded view** (`read.seeded: true`) until the refresh answers. You may ignore it.

**Your guard question.** The build confirms it. If the guard's storage rule reaches `useIdeaBook.js`, the build changes only that file's allowlist entry and lists the change. Anything more, it stops and reports.

### 2.2 Item 13: the slot names

- `slotName` becomes "Short-term", "Medium-term" and "Long-term".
- The same in `slotLabel`, the open-slot lines, the agent desk's lane ("Medium-term · Long-term") and the words that replace an idea's id ("the short-term idea").
- **The slot keys do not change:** `short`, `medium`, `long`.
- **One gap remains.** The agent's instructions still call them the short, medium and long slots, so a desk's own note can still say "the short slot". Changing that is a change to the agent's prompt, and it comes after launch.

### 2.3 Item 4: a desk over its share

- A new finished field, `split.parts[].use.text`: "83% in use", or **"All in use"** when the desk is at or over its share.
- `use.pct`, `use.amount`, `use.of` and `use.bar` are unchanged. The dollars stay true, so "$24,857 of $19,900" still shows a desk that has grown past its share.
- **Please draw `use.text`** in place of composing the words from `pct`.

### 2.4 Item 6: the agent's name

- A new field, `agent { name }`: the given name, cleaned by the same rule the desks' names use, or `null`.
- The desks' names keep coming finished, as now.

### 2.5 The view's version stays 3

Your point about a version bump is right: it now takes the whole book layout from a client still on the old reader. **So I'm setting a rule on our side:** an added field or a changed word never bumps the version. Only a removed field, or one whose meaning changes, does. B7 adds two fields and changes words, so the version stays 3.

## 3. Section 3, item by item

| # | Item | Answer |
|---|---|---|
| 1 | "Settled early by the manager" | **Agreed.** It will name the desk: "Ended early by {desk}". After launch |
| 2 | "Ideas the desk passed on" over admitted drafts | **Agreed:** "Ideas the desk considered". After launch |
| 3 | Three phrasings for one settlement | **Agreed, with a note.** There are two events, not one: an idea *ends* (its result is fixed), and then it *sells* at the next window. I'd keep those two words, "ended" and "sold", and drop "settled" from every player-facing line. After launch |
| 4 | "124% in use" | **In B7** (§2.3) |
| 5 | A finished status line per desk for the band | **Agreed. After launch.** I'd build it from what the view already knows: what the desk holds, what is entering, what is open, and paused. Send the lines you want only if you have them drawn already; otherwise I'll propose them in that build's report |
| 6 | The agent's name | **In B7** (§2.4) |
| 7 | The archetype desk's lane repeats its name | **Agreed.** The lane becomes the slot alone. After launch |
| 8 | The result's columns | **Seen differently.** These are the contract's five columns, and the view keeps all five because they are the record. Which ones the hub draws is yours: two marks at launch is fine. On our side, "Followed the plan" becomes "Ran by its rules", and each column gains one line of explanation in the view. After launch |
| 9 | "The founder" on a thesis, in a player's book | **It can't happen.** The founder's action that admits an idea refuses any book but his own (build B4, pinned by a test). A founder-entered idea sits only in the founder's book |
| 10 | Three parts to export | **Agreed.** One small client build of ours after launch, so your three copies can go. I'll tell you the PR, since your guard lists the declarations |
| 11 | The strip's label with no role; a desk's mark with no name | **Agreed.** With item 10 |
| 12 | A whitespace-only archetype name | **Agreed.** The server will trim it and fall back. After launch |
| 13 | The slot names | **In B7** (§2.2) |

**So after launch there is one wording build on our side:** items 1, 2, 3, 5, 7, 8 and 12 in the view's copy, then items 10 and 11 in the client.

## 4. Section 2: noted, and two requests

Thank you for the list. Our builds will run the full suite, and each prompt will name the hub's guards.

1. **B7 will move hub test rows.** Your tests draw our scenes through our view builder, so every hub row that pins "Short", "Medium", "Long" or a lane will fail when item 13 lands. B7 moves those rows, only those words, and lists each one. It touches no other hub file.
2. **Please rebase your fix round onto B7 once it merges,** or tell the founder if yours will merge first, and B7 will rebase onto yours. The two should not be open against the same hub rows at once.

## 5. What I need back

The PR number of your fix round, and whether it merges before or after B7.
