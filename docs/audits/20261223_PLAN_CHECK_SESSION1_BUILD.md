# Beta task 3.2, the check on a followed plan: session 1's build record (the pure check and its replay)

Date: 22 Dec 2026, US Central. Branch `claude/plan-check`, cut from main at `9a221274c` (the merge of pull request
1209, the wake job), with main merged in twice: at `cd752dfe3` (pull request 1210, the setup scan's measurement) before
the review's last change, and at `55f07672e` (pull request 1212, the setup scan's job) when the founder asked for the
branch to be brought up to date. The full suite and the lint gate were run again on that second merge. The founder's page "Task 3.2, the check on a followed plan: rulings on Phase 0, and the go for session
1" (22 Dec 2026) is the go; the build prompt of the same day and its rules stand under it. The review of this build is
`20261223_PLAN_CHECK_SESSION1_REVIEW.md`.

No model call, no search, no vendor call, no read or write of the live database, no request to the live site: $0. The
paid step is a function the caller hands in, and every test hands in one whose answers are written in the test.

## 1. The verdict first

| Check | Result |
|---|---|
| Session 1 built | Yes: the case shape file (pushed first), the pure check, the one input to `intervals.js`, the replay with its 30 cases |
| The full suite (Linux, Node 20, UTC, 8 workers) | Exit 0 on the merged tree, commit `9ce84113d` (the branch with main at `55f07672e` in it), started 9:59 PM Central on 22 Dec. The `Test Files` line: 1928 passed, 16 skipped (1944). Tests: 49,372 passed, 231 skipped. Before that merge: exit 0 at `c88281ca5`, started 6:20 PM Central, 1918 passed, 16 skipped (1934). The one commit after the last run changes only this page |
| Lint | `lint:gate` exit 0 on the whole repository, on Linux, at `9ce84113d` (and at `c88281ca5` before the merge) |
| "Only code ends a plan" | VERIFIED three ways: every wrong-if kind against eleven model answers and three healths never ends a plan (`check.test.js`); the source has one statement that makes an ending, read from the price test's hit and nothing else (`planChecks.guards.test.js`); the planted bugs that let a model's answer end a plan, break its health or pay after the ending are all caught (section 11). The fresh review looked for an input that lets a model end a plan and found none |
| Allowlist, rules, schedule | Not touched: session 1 has no store, no job and no write. They are session 2's |
| Guard lists changed | Two, each named by a ruling, each shown whole in section 10: the nightly prices' import guard (ruling 15) and the wakes' census (ruling 16). A third guard, the setup scan's on the "not trusted" list, was **not** changed: section 4, question 5 |
| Planted bugs | 126 planted one at a time on a copy of the final commit (`c88281ca5`): **126 caught, 0 not caught, 0 crashed.** They include the fresh reviewer's eight that the first tests missed. Not run again after the second merge of main: that merge changed no file in the folder and no file the folder imports, and the folder's tests are green on it |
| The fresh review, on another model | 23 findings, no blocker. A second reader tried to refute each: 13 confirmed, 6 confirmed in part, 4 refuted. Every confirmed finding is fixed or is a question below; three of the four refuted ones were changed anyway. The review record has each one |
| Fenced files | None edited, none needed |
| The pull request | Draft, on Hold: https://github.com/fashraf94/TradeSeven/pull/1211. The founder reads CI, marks ready and merges |

**Nine questions for the founder** are in section 4. None blocks merging session 1, which is dark and has no caller;
all nine should be ruled before session 2 writes anything a player can read.

## 2. What was built

Everything is in `api/_utils/planChecks/`. No file outside it imports it yet (a test holds that until session 2 adds
its job by name).

| File | What it is |
|---|---|
| `model.js` | The names, the limits and the ids: the five results and their order, the four health words, the five calm checks, the three checks a gap may bring forward, the quote's least and greatest length (10 and 200 characters), the twelve `monitor` entries. A check's id is made from the plan and the night, so a check run twice is the same check |
| `lines.js` | The approved player-readable lines of the go's section 4, word for word, each a function of the facts it states |
| `source.js` | The one door to the nightly prices' library (ruling 15): the split arithmetic, in exact whole cents |
| `free.js` | The free step: the price test, the date test, new reports, new headlines, unusual moves, the three moves side by side, the gaps and how each is ruled, a strained plan's paying turns |
| `paid.js` | The two paid steps: what each is asked, the shape of its answer, and the checks on that answer |
| `check.js` | `runCheck`: the order of everything, the result, the health, the line, "what we know", the next check's date, the record and the player's update |
| `replay.js` | Turns a written-down case into the check's inputs, runs it with canned answers, and counts the two numbers. It is also what session 3's sitting will run |
| `__fixtures__/replayCases.js` | The 29 written-down cases (42 checks), every expected value written by hand |
| the tests | `check.test.js`, `free.test.js`, `paid.test.js`, `lines.test.js`, `model.test.js`, `replay.test.js`, `planChecks.guards.test.js`, and `wakeRunMeets.test.js` (case 30) |

Outside the folder: `api/_utils/planWakes/intervals.js` gains one input (section 10), with three rows in its test; two
guard lists gain one entry each (section 10); and the case shape file changed in nine places (section 4, "The case
shape file").

**What the caller hands in.** The stored plan; its open wakes; the night and its close; the time; whether the owner is
admitted now; the symbols that count (the stock and its peers); the last check's carried record (or none, for a first
check); the readings (the stored prices of the stock, its sector fund and SPY with any splits; the earnings calendar's
answer; the news); the "not trusted" list's answer for the stock, as a function; whether a search can be made; and a
function that makes a paid step. `runCheck` reads no clock, no store and no network: a test of the source holds that
for every file in the folder.

## 3. The check as built, result by result

A check does not run at all, and nothing is paid, when: the plan is not being followed (`plan_ended`); the owner is not
admitted now (`not_admitted`); there is no open wake (`no_wakes`); the night already has its check
(`night_already_checked`, which names the first check's id so the caller can close the late wake under it); or a later
night was already checked (`night_before_last_check`).

Otherwise the order is: the free step; then, only if code has not just ended the plan, the paid step when something
new could bear; then the result, which is the first of these five that applies.

### `wrong_if`: a stored close at or past the price level

- **Who decides:** code alone (`free.js` `priceTestOf`). It walks every market day after the day the level was set (or
  after the last day an earlier check tested with no day missing before it), up to the night, and compares each
  stored close with the level. Closes only. A close exactly on the level counts.
- **A split** between the level's day and a close restates the level by the stored ratio. **The restated level is a
  cent value:** it is rounded to the cent, half up, in exact whole-number arithmetic, and that same cent value is what
  the close is tested against and what the line shows. So the line can never say "above" a level it prints as equal,
  and a reverse split whose ratio is stored as a rounded number (1 for 3 is stored as 0.333...) still ends the plan on
  a close exactly at the level. (Changed after the review, finding R-1. The cost: after a split whose restated level
  is not a whole cent, a plan can end on a close up to half a cent short of the unrounded level.)
- **A day whose price was not in** is tested when it comes in: the next check starts again from the last day that had
  no missing day before it.
- **What follows:** nothing is paid, even if there is news, and even on a strained plan's rest check. The plan ends:
  `ends = { by: 'code', reason: 'wrong_if_price', at, day, close, level, side, storyLine }`. Health becomes `broken`.
  There is no next check.
- **The line:** code's. "{SYMBOL} closed at ${close} on {date}, {below, above or at} your wrong-if level of ${level}.
  This plan has ended."

### `strained`: something may go against the reason

Three ways in, and none of them ends a plan:

1. **The day of a date wrong-if has come.** Code's line, once: "The date in your wrong-if, {date}, has passed. We could
   not confirm whether it happened." The next check does not say it again.
2. **The model read a new item as going against the reason.** The line is the model's own sentence when it passes
   every check, else code's: "A new item may go against your reason: {title}, {publication}, {date}."
3. **The model believes a news or figure wrong-if was hit.** Always code's line, whatever the model wrote: "A new item
   may match your wrong-if. It is not confirmed: {title}, {publication}, {date}." The item, its link, its date and one
   quote go with it.

Health becomes `strained`; the count of strained checks in a row goes up by one and the calm count returns to zero.
The next check is the next market day.

### `data_gap`: something could not be read

Each gap has a name. The ones that make the result `data_gap`:

| Gap | Its line | Brings the next check to the next market day |
|---|---|---|
| `news_not_read` | "We could not read the news on {SYMBOL} for this check. We will check again on the next market day." | Yes |
| `figures_not_out` (the report's day has come, its figures have not) | "{SYMBOL}'s report for {period} was due {date}. Its figures are not out yet. We will check again on the next market day." | Yes |
| `prices_not_in` (the night's own price is missing) | "The latest prices for {SYMBOL} are not in yet. We will check again on the next market day." | Yes |
| `earnings_not_read` (the calendar read failed) | "This check could not finish its reading. We will check again on the next market day." | Yes |
| `reading_not_finished` (a paid turn failed, its answer could not be read, a claim was refused, or a call was lost) | the same | Yes |
| `budget` (the reservation was refused: the month's limit) | "This month's research budget is used up. This check read prices and dates only." | No |
| `budget_busy` (the reservation was refused because too many were open at once: the ledger's `open_full`) | "This check could not finish its reading. We will check again on the next market day." | Yes |
| `paused` (paid calls are stopped) | "Checks that read the news are paused. This check read prices and dates only." | No |
| `price_split_no_ratio`, `price_splits_unknown`, `price_not_trusted`, `price_level_unset`, `calendar_short` (the price test cannot run at all) | **none is approved** (question 2) | No |
| `moves_not_stored` (an unusual move whose sector fund's or the market's move is not stored, with nothing found on it) | **none is approved** (question 2) | No |

- **Each gap has its own three checks brought forward** (ruling 8). The count is kept for each gap by its own name
  (its code, its stock and its report). On a gap's fourth check in a row it no longer brings the check forward, and a
  report whose figures never came is recorded as standing and no longer makes the result a gap. A different gap, or a
  different report, starts its own three. (Changed after the review, R-3: one count shared by all gaps let a peer's
  report that never got its figures use up the checks owed to the stock's own report.)
- **A line is said only when it is true.** Four of the lines end "We will check again on the next market day." Such a
  line is said only when the next check really is on the next market day. A gap past its three checks, on a plan
  whose own schedule is five days, has no line (question 1).
- **A gap check still shows what was found** (ruling 7). When a check has no line that fits it but did find items,
  the player's update carries the items and no line. With no line and no item there is no update.
- **A standing gap** is recorded on every check, never changes the result and never moves the date: a stock the
  earnings calendar does not know (three symbols), and a market day with no stored price in the middle of the test.
- A gap leaves the health as it was.
- **A failed check never becomes a guess.** A refused reservation, a failed turn, an unreadable answer and a refused
  claim all end as a gap; the headlines, reports and moves that reading should have covered stay new for the next
  check.

### `read_through`: something bears on the reason

The model read a new item as bearing on the reason without going against it. The line is the model's own sentence when
it passes, else code's: "A new item may relate to your reason: {title}, {publication}, {date}." Health becomes
`holding`, at once, whatever it was. The next check follows the plan's own schedule. A read-through found beside a gap
is a `data_gap` by the order of ruling 7: the item is shown, the health is unchanged and nothing joins "what we know"
(question 4).

### `quiet`: nothing that bears

| Why | Paid | The line |
|---|---|---|
| Nothing new at all | nothing | "Nothing new on {SYMBOL} since the last check on {date}." or, for a first check, "Nothing new on {SYMBOL} since you followed it." |
| Step one read the new things and flagged none, or step two read the flagged ones and found nothing | one or two steps | the same |
| An unusual move, with nothing read about it (no search to make, or a strained plan's rest check) | nothing | "{SYMBOL} moved {x}% on {date}. Its sector fund moved {y}% and the market {z}%." |
| An unusual move, and a paid reading found nothing | one or two steps | the same, then "We found no public cause." |
| A strained plan's rest check with new headlines or reports held for the next check | nothing | none (no update is sent) |

A plan that was not strained is `holding` after a quiet check. A strained plan stays strained: each quiet check,
**paid or free, a rest check included**, adds one to its calm count, and the fifth returns it to `holding` (the
constant `CALM_CHECKS_TO_HOLDING`). (Changed after the review, R-8: a rest check that held items was not counted, so
five calm market days could take eight.)

### What the paid step is asked, and how its answers are held

- **Step one** gets the plan's question, fact and wrong-if and a numbered list of at most twenty new things (reports
  with their figures, unusual moves, headlines by title). It answers with the numbers that could bear. A number that
  was not on the list is dropped and counted. Things past the twentieth are named in the record as not read, and are
  marked as seen only once a reading has finished.
- **Step two** gets at most three flagged things with their text (a headline's body from the vendor, cut to fit), and
  answers one of `none`, `read_through`, `strained` or `wrong_if_claim`, with the item's number, one quote and one
  sentence.
- **One search at most,** and only when the caller says it can search and a flagged thing has no text of its own: an
  unusual move with no flagged headline beside it, a report, or a headline with no body (Phase 0's accepted wording;
  question 9).
- **Code refuses, by name, and keeps none of the words:** an item number that was not handed in; a quote that is not
  in that item's text; a quote over 200 characters or under 10; and "the wrong-if was met" on a plan whose wrong-if is
  a price, a date or not set. A refused claim makes the check a `data_gap` (the reading did not finish).
- **The model's sentence** is held first to the form's own word rules (advice, forecasts, price targets, other
  tickers, dates, length, numbers that are not in the item), then to three rules of this task (added after the
  review, R-2 and R-15): it is refused when it speaks of the plan, the wrong-if or the player; when it is more than
  one sentence; and, for an item that is reported figures, when it does not say "earnings per share". A sentence that
  fails leaves only why it failed, its length and a hash, and code's line is shown instead. Whether a plan has ended
  and whether a wrong-if was met are code's alone to say.
- **A strained plan pays on checks one, two and three of its row, then on every second one, and never rests two
  checks running.** A rest check reads nothing paid. What it did not read (headlines, reports and unusual moves
  alike) stays new for the next check. Code's own tests (the price level, the date) run on a rest check as on any
  other.

### "What we know"

One entry a check at most, and only when the result is `read_through` or `strained`, and only the model's own sentence
that passed, with its quote, the item's link and date, and `from: 'monitor'`. Nothing is added when the sentence
failed, when the item has no link (a report or a move), when the link is already known, or when the result is a gap.
At twelve `monitor` entries the oldest `monitor` entry leaves; an entry from the form or the map never does.

### The next check

Always moved, through the wake job's own function `nextCheckAfterCheck`: five market days for a plan that is holding,
the next market day for one that is strained or that met a gap that can heal, and a report's own day when one falls
inside the interval. An ended plan has none. An earnings read that failed is handed to that function as "not read",
never as "no report".

### Reports and the day the plan was made

A report is the check's to read when its market day is not before the market day the plan was made, by the wake job's
own rule (its D-10). So a report on the very day the player followed the stock is read. (Changed after the review,
R-4: the first build took only reports dated after that day, while the wake job wakes a check for a report on it, so
that wake would have been closed with the report unread.)

### The record

Every check returns a record (`fantasytrades.check/1`) that a second reader can replay: the plan's id and revision,
the night and its close, the wakes answered and why, what the last check left, the wrong-if as tested, every reading
with its source and date, what was new against the last check and which of it step one was really sent, each decision
of code with its reason and rule version (`plan-check/1`), each paid step with its prompt version, model, cost and
time, what it was handed (by id, length and hash), the search as it was asked and each page it found with its source
and date, the gaps with each one's count, the result, the health before and after, the line, the items, the three
moves, and what is carried to the next check. A headline's body is never in it: only its length, its hash and at most
one quote. A headline once read stays on the "seen" list whether or not the vendor returns it again, so nothing is
paid for twice; the list holds 300, and the ones the vendor no longer returns leave first.

## 4. Questions for the founder, and where the build differs from the go or the go was silent

### The nine questions

1. **What does the player read on a gap check that is not brought forward?** Four approved lines end "We will check
   again on the next market day." After a gap's third check in a row that is no longer true on a plan whose own
   schedule is five days. As built: no line; the update, if items were found, shows the items alone.
   **Proposal:** the same line without its last sentence ("We could not read the news on {SYMBOL} for this check.").
2. **What does the player read when the price wrong-if cannot be tested, or a move cannot be stated?** Phase 0's
   accepted default makes a split with no exact ratio a `data_gap`, and the go ties the "not trusted" days to it. No
   line was approved for it. As built: the result is `data_gap`, named for the cause, on every check while the cause
   lasts, with no line. Two things follow that the founder should know. First, a split with no ratio never heals, so
   from that day every check of that plan is a `data_gap` unless it is `strained`. Second, by ruling 7's order a
   read-through on such a plan is shown as an item only, and does not return a strained plan to `holding`.
   **Proposal:** approve one line, said once, such as "We can no longer test your price wrong-if on {SYMBOL}: its
   share count changed and we have no exact ratio." After it is said once the gap is standing: recorded on every
   check, no longer the result. The same question holds for `moves_not_stored` (an unusual move whose sector fund's
   or the market's move is not stored): **proposal:** "{SYMBOL} moved {x}% on {date}." with the parts that are stored.
3. **The words that fill `{title}` and `{publication}` when the item is not a headline.** The three approved fallback
   lines were written for a headline. For a report code fills them with "{SYMBOL} earnings per share" and "the
   earnings calendar"; for a move, "{SYMBOL} price move" and "stored prices". So a player can read "A new item may
   relate to your reason: DE earnings per share, the earnings calendar, Thursday, February 11." Those filler words
   were not approved. **Approve them, or give the words.**
4. **Two places where two rulings pull apart.** (a) Ruling 2 says a read-through "returns it at once" to `holding`;
   ruling 7 puts `data_gap` before `read_through`. As built the order wins: a read-through beside a gap leaves the
   health as it was. (b) Phase 0's accepted cadence says a gap night neither adds to a strained plan's count nor
   resets it, and that the plan pays only every second check after its third. Together those hold a strained plan
   with a lasting gap on its rest check for good: it would never read the news again. As built: a plan never rests
   two checks running. **Confirm both, or rule otherwise.**
5. **One guard entry for session 2.** The price test must ask the repo's "not trusted" list (the go's addition to
   ruling 3). That file is the setup scan's, and the setup scan's guard test holds that only the scan reads it. No
   ruling names that guard, so I did not change it: in session 1 the pure check takes the list's answer as an input,
   and nothing in the folder imports the file. Session 2's reader, `api/_utils/planChecks/source.js`, must import it.
   **May session 2 add that one path to the list in `api/_utils/setupScan/setupScanImportGuard.test.js`?** (My first
   build imported the file directly and that guard row was red on the branch; the full suite would have shown it,
   and the merge of main showed it first.)
6. **The check job's start.** A check and the wake job's 6:45 AM run can collide on a night the 5:45 run left partial
   (section 6). **Proposal for session 2:** the check job starts at 7:00 AM Central, after the wake job's last run.
7. **`open_full` is not told as "the month's budget".** Rule 6 says a refused reservation is a `data_gap` whose reason
   is the budget. The ledger also refuses when twenty reservations are open at once (`open_full`), which clears in
   minutes and is not the month's money. As built it is still a `data_gap`, its name is `budget_busy`, its line is
   "This check could not finish its reading. We will check again on the next market day.", and the check is tried
   again the next market day. **Confirm.**
8. **An update with items and no line.** It exists only where no approved line fits (questions 1 and 2). If both get
   a line, it never occurs. Task 3.3 should know of it until then. **Confirm, or say that such a check sends nothing.**
9. **One search for a move only when no headline was flagged beside it.** Ruling 4 says one search "only when a
   flagged thing has no text"; Phase 0's accepted wording lists "an unusual move with no headline". The first build
   searched for a flagged move even when a flagged headline with its own text sat beside it. As built now: no search
   then. The second reader judged the first behaviour arguable under ruling 4. **Confirm.**

### Decisions the go did not make (no question; say if any is wrong)

1. **A move with nothing else new is not handed to step one.** A move has no text for a model to weigh. With no search
   available the check pays nothing and states the three moves; with a search, step two reads the move and what one
   search finds.
2. **A refused claim is a `data_gap`, "the reading did not finish".** The flagged items stay new for the next check.
3. **A wrong-if claim is always said in code's words.** The model's sentence, when it passed, still goes to "what we
   know".
4. **Wording inside two lines.** `{period}` reads "the period ending {date}", or "its latest period" when the
   calendar gives none. `{x}`, `{y}` and `{z}` are signed and to one decimal ("-9.4", "+0.4").
5. **A lost call** is handed back by the caller as failed, at its reserved cost, marked "cost unknown"; the check
   counts it as a paid step and the result is a gap. Whether the ledger has its own rule for a lost call is session
   2's to read (ruling 9).
6. **Woken for a move the stored facts do not mark as unusual** (addition 1): the check states the night's own three
   moves.
7. **A strained plan's quiet check sends an update only when it has a move to state.** The same "moved" line is not
   said twice for the same day.
8. **The level after a split is a cent value, rounded half up** (section 3, `wrong_if`).
9. **A quote has a least length of ten characters.** A one-letter quote is "in the text" of anything and shows
   nothing.
10. **The three rules on the model's sentence** (section 3). The one-sentence rule reads a full stop followed by more
    words as a second sentence, so a sentence with an abbreviation in the middle ("Deere & Co. said...") is replaced by
    code's line. That errs toward code's words.
11. **The fund's or the market's move is not stated when its symbol changed between the two days** ("over the same
    closes", addition 2).
12. **The replay prints its two numbers as one line** each time its test runs (`plan-check replay: ...`), and the same
    line is held against the hand count. There is no script under `scripts/` for it: session 2's night script is
    where the live numbers go (addition 8).

### The case shape file

`docs/audits/20261223_PLAN_CHECK_GATE_B_CASE_SHAPE.md` was pushed first, before the build, as the go asked. It has
changed in nine places since, each marked where it sits; **the exam owner should read them before writing the pack:**

- in the build: a move with nothing else new is not handed to step one (in the sitting such a case is `quiet` with
  code's "moved" line);
- after the review: which reports count as new; how long a move stays new; a price test that cannot run is the result
  `data_gap`; the level after a split is a cent value; `lastCheck` carries `gapRuns` and `rested` (and two optional
  fields) in place of `gapRun`; a strained plan's rest check; a quote's least length; and the "not trusted" days are
  the case's own to state (`prices.notTrusted`), because the runner does not read the repo's list.

## 5. The replay

Twenty-nine written-down cases of made-up plans and nights, some of them chains of nights on one plan: 42 checks and 3
cases where no check runs. Every expected result, reason, line, health, date and count was written by hand in the
fixture before the code was run against it; the totals are a hand count too. After the review three cases were rewritten by hand to the rulings' letter (10, and the rest checks of 19 and 20). Case 30 is a test on the wake job's own
in-memory database (section 6).

| Cases | What they hold |
|---|---|
| 01, 02 | A quiet night, and a headline about another company: nothing paid |
| 03, 04 | A peer's report and the stock's own report: read and decided by the paid step |
| 05, 06 | Figures not out: a gap by name; three days running, then standing and the plan's own schedule |
| 07 to 10 | The price wrong-if: at the level, one cent short, across a split, and a split with no ratio (a gap by its name, with no line) |
| 11 | A date wrong-if: the day before, the day of (strained once), the day after |
| 12 to 15 | A model that claims the wrong-if, cites an item it was not handed, quotes words that are not there, or writes a line that fails the word rules |
| 16 to 18 | A refused reservation, paid calls stopped, a failed news read |
| 19 to 21 | A strained plan's paying turns, an item held over a rest turn, and five calm market days back to holding |
| 22 | A report that moved to a new day (F-1): a gap on its first day, read once on its new day |
| 23, 24, 26 | No check: an ended plan, an owner no longer admitted, a wake that arrives after the night's check |
| 25, 29 | An unusual move with no headline, and a check woken for a move that ends with nothing found (addition 1) |
| 27 | A stock the earnings calendar does not know: a standing gap |
| 28 | A paid call lost in a crash: a gap, and no second call |

**The two numbers.**

- **28 of 42 checks paid nothing: 66.7%.**
- **23 paid steps in 42 checks: 0.55 a check.**

The review's fixes did not move either number: they changed results, counts and lines, not which checks pay.

**What they imply for a month at five plans.** A plan that is holding is checked every five market days, about 4.3
times a month, so five plans are about 22 checks. At the replay's rate that is about 12 paid steps a month. At Phase
0's estimates for the form's model (about 0.8 cents for step one and 2 cents for step two) the replay's own mix costs
0.72 cents a check, so **about 16 cents a player-month**; a plan strained all month adds about 34 cents. Both sit
inside the 11 to 62 cents the go accepted, well under the target of about $3.

These are not a forecast. The replay's cases were chosen to cover the rules, so eventful nights are over-counted, and
its costs are estimates, not bills. The first live week prints the real share and the real costs (session 2's night
script, addition 8), and session 3's sitting prints real costs for both models.

## 6. The wake job's second run and a check on the same plan (addition 5)

Shown by test (`wakeRunMeets.test.js`), on the wake job's own in-memory database, with its own run, reader and close.
Nothing in the wake folder was changed.

| The order | What happens |
|---|---|
| **A.** The first run (5:45 AM) completed the night; a check ran; the second run (6:45 AM) starts | The second run reads the night's document, sees it complete and stops: no write, no vendor request. The check's raised revision is never looked at |
| **B.** The first run left the night partial; a check finished; then the second run reads | No collision. The run reads the plan at its new revision and decides on that. If it opens a wake for the night already checked, the check answers `night_already_checked` and the caller closes the wake under the first check's id: one plan and one night, one check, nothing paid twice |
| **C.** The first run left the night partial; the check commits **between** the second run's read of the plans and its writes | **A real collision.** The run decided on the old revision, so all of its writes for that plan are refused together (`rev_moved`), none half-made. It is counted on the night's document, which stays partial. The earnings wake the run would have opened is never written, and the next night's run does not make it up, because the wake job counts a report as answered by the check of its night |

**What the collision costs.** No report is missed: the check reads the earnings calendar itself and records what it
read (F-1's first duty), which the same test shows. What is lost is the wake job's own record that an earnings wake
was opened that night, and the night's document says partial with `writes_not_applied` although the plan was in fact
checked. It can happen only on a night the first run could not complete, and only when a check's write lands inside
the few seconds of the second run.

**The proposed cure (session 2, no change to the wake folder):** start the check job after the wake job's last run of
the morning, not fifteen minutes after its first. Phase 0 proposed a window from 6:00 AM Central, which overlaps the
6:45 run; a window that opens at 7:00 AM Central (8:00 in summer time) cannot meet it. If the founder prefers the
earlier start, the other cure is for the check job to skip, until its next run, any plan whose night is still partial.
I recommend the later start: it is one line of a schedule and removes the case.

## 7. Known limits

- **F-4** (two reports for one stock in the calendar's answer): left as it is, by the founder's ruling. The check's
  own duties under F-1 are built: it reads the report itself, a report on the day the plan was made included; it
  brings the next check forward when it cannot, with three checks for each report of its own; it never closes a wake
  (the pure check closes nothing; session 2's write closes only the wakes a check answered); and it compares reports
  against what earlier checks recorded, so a report moved to a new day is a new report (case 22).
- **The form's word rules let some forecasts through.** The model's sentence is held to the form's own rules by
  calling them, not by copying them (rule 12). Those rules catch advice, price targets, other tickers and dates, but a
  plain forecast such as "X will fall next quarter as orders drop" passes them. The prompt tells the model to state
  only what the item says. How often a forecast gets through is for Gate B to measure; tightening the rules would be
  a change to the form's shared code.
- **A split of the sector fund or of SPY is not restated.** The three moves side by side restate the stock's own
  earlier close across a stored split. The readings carry no split answer for the fund or for SPY, so a split of
  either between two checks would show as a false move. Session 2's reader can hand those in; funds of this kind
  split rarely.
- **A price test that cannot run lasts.** Section 4, question 2.
- **The "not trusted" list is not read in session 1.** The pure check takes the list's answer from its caller; with
  none handed in, a price wrong-if is a gap by name. The replay and the sitting use the days a case states. The
  nightly job's reader reads the real list (session 2, question 5).

## 8. For task 3.3 (what the player sees)

**Every check raises the plan's revision** (session 2's write does it). So the cards must read the plan again before a
player's stop: a stop sent against the revision the card first loaded will be refused once a check has run.

**What a player's update holds, field by field** (`fantasytrades.update/1`, one a check at most):

| Field | What it is | Whose words |
|---|---|---|
| `updateId`, `checkId`, `planId`, `userId` | Ids. The update's id is made from the check's | code |
| `symbol`, `night`, `at` | The stock, the market day checked, when the check ran | code |
| `result` | One of `quiet`, `read_through`, `strained`, `wrong_if`, `data_gap` | code |
| `health.before`, `health.after` | Two of `not_checked`, `holding`, `strained`, `broken` | code |
| `wokenBy` | Why the check ran: `check_date`, `earnings_own`, `earnings_peer`, `request`, `unusual_move` | code |
| `line` | The one sentence to show, or **nothing** (`null`) where no approved line fits the check (section 4, questions 1 and 2): the card then shows the items alone | |
| `line.text` | The sentence | **the model's** only when `line.by` is `model`; else code's |
| `line.by`, `line.code` | `model` or `code`; for code's lines, which of the approved lines it is | code |
| `items[]` | What the result rests on, five at most. A headline or a found page: title, link, source, publication, date, and one quote. A report: its day, period and the two earnings-per-share figures. A move: the three moves of its day | code, from the vendor's data. **The quote is the article's own words**, at most 200 characters, checked to be in the text |
| `moves` | The stock's, its sector fund's and SPY's move over the same closes since the last check. No difference is computed and no cause is written | code |
| `figures` | `earnings_per_share_only` whenever an item is a report: the figures are earnings per share and nothing else (ruling 5). A model's sentence about a report is shown only when it says "earnings per share" itself | code |
| `knownAdded` | Whether an entry joined "what we know" | code |
| `planEnded` | True only when code ended the plan on its price wrong-if | code |
| `nextCheckDate` | The next check's day, or none for an ended plan | code |
| `wordsVersion` | The version of code's lines | code |

**Which lines are the model's.** Only two can be: the line of a `read_through` and the line of a `strained` result
that came from the model's reading, and only when its sentence passed every check (one sentence, about the item, never about the plan, the wrong-if or the player). Every other line is code's: all
`quiet` lines, every `data_gap` line, the price ending, the passed date, and the "may match your wrong-if. It is not
confirmed" line. A "what we know" entry made by a check always carries the model's own sentence, its quote and its
link.

**When there is no update.** A check that did not run; a strained plan's quiet check with no move to state; and a check
that has no line and found no item (section 4, questions 1 and 2). The check's record exists in each case that ran.

## 9. For the archetype (the plan's health)

The four health words, and what moves a plan between them:

| Word | Meaning | How a plan gets there |
|---|---|---|
| `not_checked` | Followed, no check has run | The form's own start |
| `holding` | The last check found nothing against the reason | A quiet check or a read-through on a plan that was not strained; a read-through on a strained plan, at once; a strained plan's fifth check in a row with no new strained result, paid or free |
| `strained` | Something may go against the reason; not confirmed | A model's strained reading; a model's belief that a news or figure wrong-if was hit; the day of a date wrong-if |
| `broken` | Code ended the plan on its price wrong-if | A stored close at or past the level. Nothing else |

A gap never changes the word, and a read-through found beside a gap does not either (section 4, question 4). The count of strained checks in a row is `health.strainedChecks`; the calm count beside
it is `health.calmChecks`.

## 10. The diffs asked for whole

### `api/_utils/planWakes/intervals.js` (ruling 8: the one added input)

The rule version is not raised: with the input left out, every answer is exactly as before, and a test holds that
(the same JSON for every option and health, with the input absent, `false`, or any value that is not `true`).

```diff
@@ -9,6 +9,10 @@
 // (5): the form's stored `reviewSessions` (10) is no longer the rule. The rule version stamps every answer, so the table
 // can change later without rewriting what an old night decided. How many strained checks may follow one another is
 // task 3.2's question.
+//
+// Task 3.2 (the plan thread's ruling 8 of 22 Dec 2026) adds ONE input, `atNextSession`: a check that met a gap which
+// can heal by the next market day asks for its next check there, whatever the plan's health. Only `true` asks; left
+// out, every answer is exactly as before. How many checks in a row may ask is task 3.2's rule (planChecks/free.js).
 
 import { sessionAfter, earningsWithinOf } from '../sharedResearch/formSchedule.js';
 import { PLAN_WAKE_RULE_VERSION, isIsoDay } from './model.js';
@@ -18,10 +22,13 @@ import { earningsUnknownReasonOf } from './earnings.js';
 export const CHECK_INTERVAL_SESSIONS = Object.freeze({ follow: 5, hold: 5, trade: 5 });
 /** Sessions to the next check while the plan's `health.state` is `strained` (R-8): the next completed session. */
 export const STRAINED_INTERVAL_SESSIONS = 1;
+/** Sessions to the next check when the check asks for the next market day (task 3.2, ruling 8). */
+export const NEXT_SESSION_INTERVAL_SESSIONS = 1;
 
-/** The interval for an option and a health state; null for an option the table does not hold. */
-export function intervalSessionsOf({ option, healthState }) {
+/** The interval for an option and a health state; null for an option the table does not hold. `atNextSession: true` asks for the next session. */
+export function intervalSessionsOf({ option, healthState, atNextSession = false }) {
   if (typeof option !== 'string' || !Object.hasOwn(CHECK_INTERVAL_SESSIONS, option)) return null;
+  if (atNextSession === true) return NEXT_SESSION_INTERVAL_SESSIONS;
   return healthState === 'strained' ? STRAINED_INTERVAL_SESSIONS : CHECK_INTERVAL_SESSIONS[option];
 }
 
@@ -38,13 +45,14 @@ const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
  * (earnings.js earningsBySymbolOf: `{ bySymbol: { [symbol]: { state: 'read', reports } | { state, reason } } }`).
  * Only a symbol READ gives a date: a symbol that failed, was not read, or is unknown (R-3's list, whatever the answer
  * says) is never "no report"; it is named in `notRead`, and `earningsRead` says `partial` (some read) or `failed` (none).
+ * `atNextSession` (task 3.2): only `true` makes the interval one session; a report date is still read, and cannot be earlier.
  * @returns {{ ok: true, date: string|null, rule: 'earnings'|'interval'|null, earningsSymbol: string|null,
  *   intervalSessions: number, earningsRead: 'ok'|'partial'|'failed', notRead: object[], reason: string|null,
  *   ruleVersion: string } | { ok: false, code: 'option_unknown'|'night_unreadable'|'symbols_unreadable', ruleVersion: string }}
  */
-export function nextCheckAfterCheck({ night, option, healthState, symbols, earnings }) {
+export function nextCheckAfterCheck({ night, option, healthState, symbols, earnings, atNextSession = false }) {
   if (!isIsoDay(night)) return { ok: false, code: 'night_unreadable', ruleVersion: PLAN_WAKE_RULE_VERSION };
-  const intervalSessions = intervalSessionsOf({ option, healthState });
+  const intervalSessions = intervalSessionsOf({ option, healthState, atNextSession });
   if (intervalSessions === null) return { ok: false, code: 'option_unknown', ruleVersion: PLAN_WAKE_RULE_VERSION };
   const entries = Array.isArray(symbols) ? symbols.map((s) => (hasText(s) ? s : isObject(s) && hasText(s.symbol) ? s.symbol : null)) : [];
   if (entries.length === 0 || entries.includes(null)) return { ok: false, code: 'symbols_unreadable', ruleVersion: PLAN_WAKE_RULE_VERSION };
```

### `api/_utils/dailyBars/dailyBarsImportGuard.test.js` (ruling 15: the one door)

```diff
@@ -50,6 +50,8 @@ const ALLOWED_OUTSIDE = new Set([
   // Beta task 5.2 (the setup scan, pure): its one door to this library, and the row reader's own proof on the fake database.
   'api/_utils/setupScan/source.js',
   'api/_utils/setupScan/rows.test.js',
+  // Beta task 3.2 (the check on a followed plan, pure): its one door to this library (the plan thread's ruling 15, 22 Dec 2026).
+  'api/_utils/planChecks/source.js',
 ]);
```

(Main has since added its own entries below this one, for the setup scan's measurement and its store. Both merges kept every entry, the second with no conflict.)

### `api/_utils/planWakes/planWakes.census.test.js` (ruling 16: who imports the wakes' modules)

```diff
@@ -47,7 +47,10 @@
     ['requestStore.js', []],
     ['gate.js', ['api/cron/plan-wake.js']],
     ['model.js', ['api/_utils/playerRemoval/model.js', 'scripts/plan-wake-night.mjs']],
-    ['rules.js', []], ['requests.js', []], ['peers.js', []], ['earnings.js', []], ['intervals.js', []],
+    ['rules.js', []], ['requests.js', []], ['peers.js', []],
+    // Beta task 3.2 (the check on a followed plan, the plan thread's ruling 16 of 22 Dec 2026): the pure check asks which
+    // symbols the earnings calendar does not know, and moves the next check through the wakes' own function.
+    ['earnings.js', ['api/_utils/planChecks/free.js']], ['intervals.js', ['api/_utils/planChecks/check.js']],
   ])('%s', (module, importers) => {
```

No other guard list or shared record was changed. The setup scan's guard on the "not trusted" list was left as it is (section 4, question 5). Rulings 17 to 20 (the event record's kinds, the plan model's health
words and code ending, the flag guard, the count pins, the handler list, the budget line, the removal list, the
allowlist, the rules, the ledger's caller census) are session 2's edits.

## 11. Planted bugs

The build rules ask for planted bugs: a rule is only held by a test if breaking the rule turns a test red. Each bug
below was put into a full copy of the final commit (`c88281ca5`) one at a time, the folder's tests and the
`intervals.js` test were run, and the file was put back byte for byte. "Caught" means at least one test row failed.
A bug whose run crashed or timed out would be run again, never counted; none did.

**126 planted, one at a time, on a copy of the final commit: 126 caught, 0 not caught, 0 crashed, 0 not planted. Baseline 312 tests, exit 0; the same 312 tests green after the last one was taken out.**

| The rule | Planted | Caught | Not caught |
|---|---|---|---|
| Rule 5: one plan and one night, one paid check; who is checked | 4 | 4 | none |
| Rule 6: money reserved first; a refusal is a gap; a failed check never becomes a guess | 7 | 7 | none |
| Rule 7: code owns the price, the date and the calendar | 26 | 26 | none |
| Rule 8: news never ends a plan; only code does | 6 | 6 | none |
| Rule 9: every claim tied to something handed in; failed text kept nowhere | 18 | 18 | none |
| Rule 10: the check can be replayed | 9 | 9 | none |
| Rule 11 and ruling 8: the check date always moves; three checks for a gap | 8 | 8 | none |
| Ruling 2: strained, calm checks and the way back to holding | 11 | 11 | none |
| Ruling 7: the order of results; a gap still shows what was found | 4 | 4 | none |
| Ruling 11: "what we know" | 6 | 6 | none |
| What is new, and what is handed to a paid step | 10 | 10 | none |
| Moves, searches and the lines a player reads | 17 | 17 | none |

- At least one planted bug for each rule of the build prompt's section 1 that code enforces (rules 5 to 11), and for
  each ruling that set a number or an order.
- **Where they came from.** 79 were the builder's own, written with the build; two of those survived their first run
  on the first code (a split on the level's own day; a search asked when none can be made) and got a row each then.
  The fresh reviewer planted 16 of its own and 8 were not caught (B1 to B8, in the review record); each got a row. 37
  more were written for the review's fixes, and 2 for the "not trusted" list being handed in.
- **Re-cut for the final code.** Twelve of the first 79 no longer fitted the code after the review's fixes and were
  written again against the new lines; the whole list was checked to plant (each old text occurs exactly once) before
  the run.
- 39 of the 126 are caught by exactly one row. That is the thin end: a later edit to one of those rows
  could let its bug through, and the battery is the way to find out.
- The list of bugs and the runner are scratch files of this session, not in the repository; the table above is the
  record. The earlier runs were on code that has since changed, so only this last run is counted.

## 12. What is left, and the steps to switch it on later

**Session 2 (waits for its own go):** the two stores (`ideaChecks`, `ideaUpdates`) with their rules blocks, denials
test, removal-list entries and allowlist entries; the job and its schedule entry (after the setup scan's: 51), started
after the wake job's last run (question 6); the switch `PLAN_CHECK_ENABLED`, off, with the job answering "skipped"
before it takes a database handle; the ledger calls on the `monitoring` line, and the rule for a lost call; the one
transaction that closes the wakes, updates the plan (raising its revision), writes the check, the update and the
`check_ran` event; the event record's two kinds and the plan model's health words and code ending; the readers (the
news reader's added option for article text, the earnings reader's figures, the stored prices, and the "not trusted"
list with its guard entry, question 5), each leaving every other caller's answer byte for byte the same; the search
wiring; the night script's lines for the first live week's two numbers; and the wake reason `unusual_move` once
`plan-wake/2` has merged. What the last check leaves for the next one now has four more fields than Phase 0 listed
(each gap's own count, whether the check rested, the day moves are read from, and the day of a move already told);
session 2 stores them with the check.

**Session 3 (waits for its own go):** Gate B's sitting on the exam owner's pack, on both models, with real costs.

**To switch it on, in order, after both:** the founder merges session 2 and deploys the rules; Gate B is read with
Astra; the founder sets `PLAN_CHECK_ENABLED` on; the first live week's two numbers are read from the night script.

## 13. Left as it is, and why

- **No `scripts/` file for the replay.** A script that imports the folder would be its first outside importer; the
  line is printed by the replay's own test and held against the hand count instead.
- **The wake folder,** but for the one input to `intervals.js`. The collision of section 6 is cured by the check job's
  schedule, not there.
- **The setup scan's guard on the "not trusted" list** (section 4, question 5).
- **The form's word rules** (section 7).
- **F-4** (section 7).
- **Two commit messages on the branch say the case shape file's changes are marked "(changed 23 Dec)".** The file
  marks them "(changed after the review)"; the day was 22 Dec.
