# The check on a followed plan (task 3.2): the rulings on session 1, built

Written 22 December 2026 (US Central). Branch `claude/plan-check-words`, cut from `origin/main` after PR 1211 merged. Main moved while this was built (PRs 1213 and 1215), so it was merged in; that merge changed nothing in the plan-check folder.

## Verdict

| Asked | Result |
|---|---|
| Rulings 1, 2, 3, 8, 10 and 11 built | Yes, all six |
| The fifteen lines of section 3, in `lines.js` with their own keys | Yes, word for word; the words version is now 2 |
| The rule version | Still `plan-check/1` |
| Files touched | Only `api/_utils/planChecks/`, the case shape file and this record |
| The replay's two numbers on session 1's 29 cases | Did not move: 66.7% paid nothing, 0.55 paid steps a check |
| The same two numbers with the four added cases | 62.7% and 0.61 |
| Planted bugs caught | 129 of 129 |
| Fresh review (Sonnet 5.6, read-only) | 13 findings: 1 must fix, 5 should fix, 7 notes. Eight fixed in code, one in the case shape file and the printed line, one was this record not yet written; one is as built and two are questions (sections 5 and 6) |
| Folder tests, the `intervals.js` test, lint gate | 9 files, 385 rows pass; lint clean |
| Whole suite | Not run here, as the page says. CI runs it on the pull request |
| Cost | $0. No model call, no search, no vendor call, nothing live |

Session 2 was not started.

## 1. What each ruling changed

**Ruling 1, a gap past its three brought-forward checks keeps its line.** The news, prices and reading gaps now print their line without the last sentence once the gap no longer brings the next check forward. A late report is as built: standing after its three checks, with no line.

**Ruling 2, the price test that cannot run.**

- The first check that meets the cause has the result `data_gap` and one of the two new lines. A split with no ratio and a listed "not trusted" span get the "can no longer test" line. The other four causes get the "could not test at this check" line.
- From the next check on, while the same cause lasts, the gap is recorded and is not the result and has no line. A read-through is a read-through again and returns a strained plan to `holding`.
- **The flag is named `priceTest`.** It is on every update, on the record, and on the replay's printed line. It reads `{ running: true, why: null, since: null }`, or `{ running: false, why, since }` with the cause and the night a check first met it. A plan with no price wrong-if has `null`.
- When the cause goes away the test runs again from the level's own day, and the flag clears. If it comes back it is said again.
- A move with a part that is not stored is never the result. The move line states the parts that are stored, and the gap is recorded.

**Ruling 3, no filler words.** A report and a move have their own fallback lines. A report's line uses the report's own symbol, so a peer's report names the peer.

**Ruling 8, every update has a line.** A check with no line sends no update. The record says why in `updateNotSent`: `strained_quiet`, `no_line`, or `no_line_with_items` (the one the night script counts). A test runs sixteen kinds of check and holds that none sends an update without a line.

**Ruling 10, back to holding.** The check that returns a strained plan to `holding` after five calm checks sends an update with the new line, once. A move line on the same check wins.

**Ruling 11, a reading that failed three times.** Section 3 below.

## 2. What the last check now leaves for the next

Three new fields, all optional:

| Field | What it holds |
|---|---|
| `priceStopped` | The cause of a price test that cannot run, and the night a check first met it |
| `unread` | For each new thing a paid reading failed on: how many times, and why last |
| `seen.moves` | The unusual moves a check gave up reading (in a replay case: `seenMoves`) |

When `priceStopped` is set, the caller hands in the closes since the level's own day, so the test can run from there if the cause has gone.

## 3. Ruling 11: the rule built, and that it is the simple one

The page asked: "Say in the record if a simpler rule gives the same end." It does, and that is what is built.

**The rule.** Each new thing (a headline, a report, a move) carries a count of the paid readings that failed on it. A failed reading is one a call was made for: a failed turn, an answer that could not be read, a refused claim. At three the thing is never handed to a paid step again. It is then given up: marked as seen, named in the record as not read and why, and shown as an item under "This check could not finish its reading."

This is simpler than tying the rule to the gap's three brought-forward checks, and it gives the same end in the ruling's own case. It also covers what the gap's count cannot: a thing that arrives while another is already failing gets its own three readings.

Four points the ruling does not settle, and what was built:

1. **A check with something else to say first leaves the things waiting.** If the same check finds something (a read-through, something strained), ends the plan, reaches a wrong-if date, or says the price line for the first time, the things are not given up yet. They are not paid for and not shown; the next check that can say the short line gives them up. This came from the review: without it a read-through beside them would have been turned into a gap and lost.
2. **Beside any other gap the short line wins.** Those gaps are said again on a later check; this one is said once.
3. **One check gives up at most five things,** the number an update shows. Any others wait the same way.
4. **A count stays until the thing is read or given up.** A check that made no call on it (a rest turn, a refused budget, a night the news was not read) neither adds to it nor clears it. So "three in a row" means three failed readings of that thing, with unpaid checks in between not counted.

## 4. The replay

Rewritten by hand: case 10 (it now has the "can no longer test" line and the flag) and case 21 (its fifth check now says the "back to holding" line and sends an update).

Added by hand, one each:

| Case | What it shows |
|---|---|
| 31 | The price test said once, then standing; a read-through on the later check returns a strained plan to `holding` |
| 32 | A move with the fund's move not stored |
| 33 | A peer's report and code's fallback line for it |
| 34 | Three failed readings (a refused claim, an unreadable answer, a failed turn), then the headline shown as an item on the fourth check with no paid step |

The two numbers, printed by the replay test:

- Session 1's 29 cases alone: 42 checks ran, 28 paid nothing (66.7%), 23 paid steps (0.55 a check). **Unchanged.**
- All 33 cases: 51 checks ran, 32 paid nothing (62.7%), 31 paid steps (0.61 a check). The four added cases are mostly about paid readings, which is why the share is lower.

## 5. Proof

**Planted bugs.** 129 bugs, at least one for each rule built and each new line, were planted one at a time on a full copy of the code's final commit (`ba05d02a9`, which has main merged in). Each run was the folder's tests and the `intervals.js` test. All 129 were caught; none crashed and none failed to plant. An earlier run on the commit before it caught 128 of 129: the one that got through made the record still list a given-up price move as a new unusual move, with nothing a player sees changed. A test row was added for it, and all 129 were then run again on the new final commit.

**Tests.** On the final commit the folder's tests and the `intervals.js` test pass: 9 files, 385 rows. With the rest of the plan-wake folder, whose census main changed: 21 files, 775 rows. Lint gate on the folder: clean.

**Fresh review.** One reviewer on Sonnet 5.6, read-only, on the diff, with the rulings page word for word and none of the builder's reasoning. It confirmed the fifteen lines character by character, the replay's counts by hand, and that the diff stays inside its files. Its findings and what was done:

| Finding | What it said | Done |
|---|---|---|
| W-1, must fix | A thing's count was lost on a night whose readings did not return it, so it could be paid three more times | Fixed, with tests |
| W-2 | A headline at three, behind twenty newer ones, was marked seen but never named or shown | Fixed, with tests |
| W-3 | More than five things given up at once: all marked seen, only five shown | Fixed: five at a check, the rest wait |
| W-4 | If the first check that meets the price cause is also strained, the price line is never said | Question 1 below |
| W-5 | A night whose "not trusted" list was not read made a lasting split be said a second time | Fixed, with tests |
| W-6 | The case shape file said more than the code did about a thing given up beside another gap | Fixed in code and file |
| W-7 | A night that could not test the stop did not record its gap | Fixed |
| W-8, W-9 | Things given up were shown under another line; a read-through beside them became a gap | Fixed by the waiting rule (section 3) |
| W-10 | A headline with no stored publication still prints "source not stated" | Question 3 below |
| W-11 | "Three in a row" is counted per thing, not per gap | As built; section 3, point 4 |
| W-12 | Three small points in the case shape file and the printed line | Fixed |
| W-13 | This record was not yet written | Written |

The review ran on the first commit (`df17b8211`). The fixes above came after it (`c01230719`), and the planted bugs were run on the code after the fixes.

## 6. Questions for the founder

1. **The price line when the first check is strained.** Ruling 2 says the first check that meets the cause "has the result `data_gap`", and from the next check on the gap "has no line". If that first check also finds something strained, or reaches a wrong-if date, the result is `strained` by the order of results, and the price line is never said. The player still learns it from the `priceTest` flag on that update and every later one. Built to the letter. The other reading: the line is owed until a check can say it.
2. **A read-through beside the first meeting of a price cause.** It is a `data_gap` on that one check, by ruling 2(a) and the order of results, though a split with no ratio cannot heal. From the next check on a read-through counts again. Built to the letter.
3. **A headline with no publication.** Session 1's line fills `{publication}` with "source not stated" when a headline carries none. Ruling 3 gives no line for a headline without a publication, so this is left as it was. Say if you want a line without the bracket.
4. **A night that cannot tell.** When the stored prices or the "not trusted" list were not read, the check cannot tell whether an earlier price cause still lasts. Built: the earlier cause is kept, nothing is said again, and the gap is recorded as held. The ruling does not name this case.
5. **A late report past its three checks** has no shorter line (ruling 1 gives three, none for a report). In one edge, where the line's promise cannot be kept and no shorter line exists, the check sends no update and the record names it `no_line` or `no_line_with_items`.

## 7. What could not be done

Nothing asked was left out. The whole suite was not run locally, as the page says.
