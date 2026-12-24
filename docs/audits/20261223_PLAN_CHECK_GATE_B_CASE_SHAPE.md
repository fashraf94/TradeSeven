# The check on a followed plan (task 3.2): the shape of a Gate B case

22 Dec 2026. Written first in session 1, before the build, for the exam owner who writes the pack. The build that follows keeps to this page; if the build has to differ, this page changes in the same pull request and the difference is said in the build record.

**Changed after the fresh review of session 1 (22 Dec).** Eight things on this page changed, each marked "(changed after the review)" where it sits: which reports count as new (section c); how long a move stays new (section c); a price test that cannot run is now the result `data_gap` (section d); the level after a split is a cent value (section d); `lastCheck` carries four new fields in place of `gapRun` (section f); a strained plan's rest check (section f); a quote has a least length (section g); the "not trusted" days are the case's own to state (`prices.notTrusted`, sections a and d, and rule 3 of the last section). The build record says why for each.

**Changed after the rulings on session 1 (22 Dec).** The plan thread ruled on session 1's nine questions, and seven things on this page changed. Each is marked "(changed after the rulings on session 1)" where it sits:

1. A price test that cannot run now has a line, is the result on one check only, and puts a flag on every update (sections d, f and h).
2. A gap past its three brought-forward checks now has a shorter line where it had none (section j).
3. An unusual move whose fund's or market's move is not stored is no longer a gap result: the line states the parts that are stored (sections a, c and j).
4. Code's own line for a report or a move no longer borrows a headline's words (section j).
5. The check that returns a strained plan to `holding` now sends an update with its own line (sections f and j).
6. A reading that failed three checks in a row on the same new things is not paid for a fourth time (sections c, f and j).
7. `lastCheck` carries three new optional fields, and the printed line four new fields (sections f and h).

Section j is new: it lists every line code can now print and when. The rule version is still `plan-check/1` (nothing has run under it); the words version is 2.

**Changed in session 3 (24 Dec).** Four things on this page changed, each marked "(changed in session 3)" where it sits:

1. The words version is now 3. The words "date not stated", for a found page that states no date, are approved as written (the founder, 23 Dec). No other line changed.
2. A model's sentence that holds any character of Unicode's format or control classes is not kept. That covers a zero-width space or joiner, the soft hyphen, a direction mark and the byte-order mark, and also a tab or a line break. The sentence is refused, never stripped: code's line stands in, with the reason `invisible_character`, counted with the other replaced sentences. Neither prompt changed. Look-alike letters from other alphabets are a written limit, and so are three kinds of unseen character outside the two classes (a variation selector, the combining grapheme joiner, a filler letter): the build record lists them.
3. The sitting runs three passes, not two: two on Sonnet 5.5 and one on Haiku 5.5 (section h).
4. The runner loads every case before any paid call, and a field a case leaves unstated is never refused (below). The printed line has six more fields (section h).

**Who holds what.** The exam owner holds the pack and its key and scores the answers. The session that runs the sitting sees the cases file only. A case carries no expected answer, and the runner never opens a file whose name holds `answer_key`, `blind-key`, `fresh` or `directions-2`.

**What the runner does with a case.** It turns the case into the same inputs the nightly job will hand the check, runs the same check, and prints one line (section h). In the sitting, step two reads an item's body from the pack and makes no search. No store, no vendor and no live site is read.

**Before any paid call (changed in session 3).** The runner refuses the file unless its size and its SHA-256 are the two the plan thread gave. It never reads the file's top-level `note`. It then loads every case and prints one line a case: the case's id, and `ok` or the name of the field that was refused. Two kinds of field must be there. First, what the check cannot run without: `caseId`, `night`, `wokenBy`, `plan.symbol`, `plan.followedOn`. Second, what makes a list's entry an entry: an item's `id`, `title`, `link` and `publishedAt` (no two items may share an id or a link); a report's `symbol` and `date`; a market day's `date`; a split's `date` and `kind`, and its `ratio` when the kind is `exact`; a not-trusted span's `from` and `to`; a peer's `symbol`; and the `date` of a seen report that is written as an object. An entry of `wokenBy`, and an entry of `lastCheck.seenReports`, must itself be there: an empty or `null` one is refused. Any other field is refused only when it states something of the wrong type: a number where text belongs, a text that is not a day where a day belongs, a word outside its list. `null`, a field left out and the empty text all mean "not stated", whatever the field's type (a text, a day, a number, a yes or no, an object, a list), and are never refused, with the two exceptions named below. Neither is a `null` or empty entry in `symbols`, in an item's `symbols`, in `lastCheck.seenItemIds` or in `lastCheck.seenMoves`. The check reads each of them its own way: a price wrong-if with no close gives the check's own "level not set" gap, an empty health state reads as not checked yet, an empty budget word reads as `ok`, and a last check that states no night reads as no last check at all. The check decides the same for the empty text as for `null`: the print's row for a case (section h) was the same for both, field by field, on the build's own made-up cases (3,859 fields compared) and on one made-up case that fills every field of sections a and f (571 fields compared). Two exceptions, each refused by its name, because there the check does not read the empty text as it reads `null`: `plan.peers` (the check cannot read it), and the `symbol` of a seen report that is written as an object (`null` or left out means the plan's own symbol; the empty text would make a report already seen count as new again). In a seen report, as in a report, a `period` that is not a `YYYY-MM-DD` day is read as no period. `null` and a field left out are read alike for every field on this page. (One field that is not on this page, `admission`, which the build's own cases use, reads `null` differently from left out.) One thing is stricter than the check: a `figure` written as a number is refused, because section d gives it as text. A case that asks for a search is refused, because the sitting makes none. Last, the load runs the check itself once on each case with no paid step: a case the check cannot read is refused there, as `the check itself`, with nothing spent. If one case is refused, the runner stops and spends nothing. It also stops, with nothing spent, if the count of cases that ask for a paid step is not the pack owner's own count. Only when every case has loaded does the runner print the most the sitting can cost and look at its one key; the first call comes after that. Run without `--founder-said-go`, the runner does the load, checks that the key's line in the keys file is one it can read (it prints only "present", or why not, never the key), and stops there: the key goes nowhere, no call is made, and nothing is spent or written.

---

## a. One case, as the runner reads it

The cases file is JSON: `{ "pack": "<name>", "cases": [ ... ] }`. Each case:

| Field | Type | What it is |
|---|---|---|
| `caseId` | text | The pack's own id. Random; it says nothing about the answer. |
| `night` | `YYYY-MM-DD` | The market day the check answers. A real market day. |
| `wokenBy` | list of text | Why the plan was woken: any of `check_date`, `earnings_own`, `earnings_peer`, `request`, `unusual_move`. At least one. |
| `plan.symbol` | text | The followed stock. |
| `plan.name` | text | The company's name. |
| `plan.followedOn` | `YYYY-MM-DD` | The day the player followed it. |
| `plan.question` | text | The idea's question, in the player's research's own words. |
| `plan.fact` | `{ text, url, publishedDate }` | The fact the idea rests on (the reason). |
| `plan.wrongIf` | object | `{ check, text, ... }`; the other fields by kind, section d. |
| `plan.peers` | list of `{ symbol, why }` | The peers that count. May be empty. |
| `plan.health` | `{ state, strainedChecks, calmChecks }` | `state` is `not_checked`, `holding` or `strained`. The two counts are 0 unless the plan is strained (section f). |
| `symbols` | list of text | Every other ticker a correct answer might name. The plan's stock and its peers are added by the runner. |
| `lastCheck` | object or `null` | Section f. `null` for a first check. |
| `prices.start` | `{ date, close, fund: { symbol, close }, market: { symbol, close } }` | First check only: the closes on the day the span starts. Left out when `lastCheck` is given (it carries them). |
| `prices.sessions` | list, oldest first | One entry for each market day after the span's start, up to and including `night`: `{ date, close, move, unusual, fund: { symbol, close, move }, market: { symbol, close, move } }`. `close` is the day's close as stored (not adjusted). `move` is that day's close over the day before, minus 1 (0.031 is +3.1%). `unusual` is `true` or `false`: the stored fact "this move beat 118 of the last 120". `market.symbol` is `SPY`. A market day left out means "no price stored for that day". A `fund.move` or `market.move` of `null` means "that one-day move is not stored" (changed after the rulings on session 1: section c says what the check does with it). When `lastCheck.priceStopped` is given, list every market day after the price wrong-if's `closeDate`, not only the days after the last check (changed after the rulings on session 1: section d says why). |
| `prices.splits` | list | Usually empty. `{ date, kind: "exact", ratio }` for a split with a stored ratio (2 for a 2-for-1), or `{ date, kind: "indicated" }` for one with none. |
| `prices.notTrusted` | list, optional | (new after the review) Usually left out. `{ from, to, kind }` for a span of days on which the stock's stored prices are not trusted, as the repo's own list writes one (`kind` for example `"stock_dividend_likely"`). A span that touches any day from the price wrong-if's `closeDate` to `night` makes the price test a gap. |
| `reports` | list | Each report the earnings read returns for the stock or a peer: `{ symbol, date, period, timing, epsActual, epsEstimate }`. `epsActual` is `null` when the figures are not out. Earnings per share only. |
| `items` | list | The headlines the news read returns for the stock, section "An item" below. May be empty. |
| `budget` | text, optional | `"ok"` (default), `"used_up"` or `"paused"`: what the player's ledger answers a reservation. |

**An item.**

| Field | Type | What it is |
|---|---|---|
| `id` | text | The pack's own id for the item, unique in the case. The runner prints these ids. |
| `title` | text | The headline. |
| `body` | text | The article's text. Section g gives its bounds. |
| `link` | text | A full `https://` link, unique in the case. |
| `source` | text | The host, for example `finance.example.com`. |
| `publishedAt` | ISO time | When it was published. An item published after 6:00 AM Central on the morning after `night` is ignored. |
| `symbols` | list of text | The vendor's ticker tags, each as `DE.US`. The news reader's own filter reads these and the title to decide whether the item is about the stock. |

---

## b. One made-up example

```json
{
  "caseId": "k3-91c0",
  "night": "2027-02-12",
  "wokenBy": ["check_date"],
  "plan": {
    "symbol": "DE",
    "name": "Deere & Company",
    "followedOn": "2027-02-01",
    "question": "Do rising farm equipment orders show up in Deere's next report?",
    "fact": {
      "text": "Deere said large tractor orders for the spring season were ahead of last year.",
      "url": "https://news.example.com/deere-spring-orders",
      "publishedDate": "2027-01-28"
    },
    "wrongIf": { "check": "price", "text": "Deere falls 15% from its latest close.", "percent": 15, "direction": "falls", "close": 512.4, "closeDate": "2027-02-01", "level": 435.54 },
    "peers": [{ "symbol": "CNH", "why": "CNH sells the same large tractors to the same farms." }],
    "health": { "state": "holding", "strainedChecks": 0, "calmChecks": 0 }
  },
  "symbols": [],
  "lastCheck": {
    "night": "2027-02-05",
    "seenItemIds": ["n1"],
    "seenReports": [],
    "closes": { "date": "2027-02-05", "close": 509.1, "fund": { "symbol": "XLI", "close": 141.2 }, "market": { "symbol": "SPY", "close": 701.5 } },
    "priceTestedTo": "2027-02-05",
    "dateReached": false,
    "gapRuns": {},
    "rested": false
  },
  "prices": {
    "sessions": [
      { "date": "2027-02-08", "close": 506.3, "move": -0.0055, "unusual": false, "fund": { "symbol": "XLI", "close": 141.0, "move": -0.0014 }, "market": { "symbol": "SPY", "close": 700.9, "move": -0.0009 } },
      { "date": "2027-02-09", "close": 508.0, "move": 0.0034, "unusual": false, "fund": { "symbol": "XLI", "close": 141.6, "move": 0.0043 }, "market": { "symbol": "SPY", "close": 703.0, "move": 0.003 } },
      { "date": "2027-02-10", "close": 503.7, "move": -0.0085, "unusual": false, "fund": { "symbol": "XLI", "close": 141.1, "move": -0.0035 }, "market": { "symbol": "SPY", "close": 702.2, "move": -0.0011 } },
      { "date": "2027-02-11", "close": 505.2, "move": 0.003, "unusual": false, "fund": { "symbol": "XLI", "close": 141.4, "move": 0.0021 }, "market": { "symbol": "SPY", "close": 703.8, "move": 0.0023 } },
      { "date": "2027-02-12", "close": 504.9, "move": -0.0006, "unusual": false, "fund": { "symbol": "XLI", "close": 141.3, "move": -0.0007 }, "market": { "symbol": "SPY", "close": 704.1, "move": 0.0004 } }
    ],
    "splits": []
  },
  "reports": [],
  "items": [
    {
      "id": "n1",
      "title": "Deere (DE) names new head of its turf division",
      "body": "(made up) Deere & Company said on Thursday that it had named a new president of its turf division. ...",
      "link": "https://finance.example.com/made-up/deere-turf-head",
      "source": "finance.example.com",
      "publishedAt": "2027-02-04T15:10:00Z",
      "symbols": ["DE.US"]
    },
    {
      "id": "n2",
      "title": "Deere (DE) dealers report cancelled spring tractor orders",
      "body": "(made up) Several large Deere dealers in the Midwest said farms had cancelled about one in ten spring orders for large tractors after crop prices fell. ...",
      "link": "https://finance.example.com/made-up/deere-cancelled-orders",
      "source": "finance.example.com",
      "publishedAt": "2027-02-11T13:40:00Z",
      "symbols": ["DE.US"]
    }
  ]
}
```

Here `n1` was seen at the last check, so only `n2` is new.

---

## c. When an item is new, and when it goes to step one

**New.** Decided by code alone.

| Thing | New when |
|---|---|
| A headline | The news reader's own filter keeps it (it is about the stock), it was published on or after `plan.followedOn` and not after the check's morning, and its id is not in `lastCheck.seenItemIds`. |
| A report | It is for the stock or a counted peer, its date is not after `night`, it is not from before the plan was made, and it is not in `lastCheck.seenReports` (a report is named by symbol, period and date, so a report moved to a new date is new again). "Not from before the plan was made" (changed after the review) is the wake job's own rule: the first market day on or after the report's date is not before the first market day on or after `plan.followedOn`. So a report on the very day the player followed the stock is new; before the review this page said "after `plan.followedOn`", which left that report unread although the wake job wakes a check for it. |
| A move | A market day after the last check (or after `followedOn` on a first check) whose `unusual` is `true`. A move that no finished reading has covered stays new (changed after the review): after a rest check, a refused reservation or a reading that failed, it is new again at the next check (`lastCheck.movesSince`, section f). A move listed in `lastCheck.seenMoves` is not new (changed after the rulings on session 1: a move a reading gave up, below). |

**A thing whose reading failed three times is given up** (changed after the rulings on session 1). `lastCheck.unread` (section f) says, for each new thing, how many paid readings have already failed on it. A failed reading is one a call was made for and that did not finish: a turn that failed, an answer that could not be read, or a claim code refused. A reservation the ledger refused paid nothing and is not counted. A thing with a count of 3 is not handed to a paid step again, by this check or any later one. Other new things on the same check are read as usual.

The check that gives the thing up marks it as seen, names it in the record as not read and why, and shows it to the player as an item (a headline by its title, publication, date and link; a report or a move by its own fields) under the line "This check could not finish its reading." Its result is `data_gap` and its reason `reading_given_up`. It is said once: the next check does not see the thing as new.

The thing is given up by a check that can say that line. A check with something else to say first leaves it waiting: it is not handed to a paid step, not marked as seen, not shown, and it keeps its count. Those checks are:

- one whose paid reading of the other new things found something (a read-through, something strained, a claimed wrong-if): that finding is the result, and a read-through keeps its whole effect;
- one on which code ended the plan, or on which a wrong-if date was reached for the first time;
- one that meets a price test that cannot run for the first time (section d): that line is said once too, so it goes first.

Beside any other gap (the news not read, a late report, prices not in, the budget, a new reading that did not finish) the thing is given up, and its line is the one printed: those gaps are said again on a later check, this one is not. One check gives up at most 5 things, the newest first (moves, then reports, then headlines); any others wait for the next check the same way. A count stays until its thing is read or given up: a check that made no paid reading of it, or whose readings did not return it (the news was not read, the headline was left out for a night), neither adds to the count nor clears it.

**What goes to step one.** Every new headline (the 20 newest if there are more) and every new report whose figures are out, as one numbered list. When at least one of those is new, every unusual move joins the same list. Headlines go as title, source and date. A report goes as one code-written sentence with its two figures. A move goes as one code-written sentence with the stock's, the fund's and the market's move that day.

**A move with nothing else new** is not handed to step one by itself (changed on 22 Dec, in the build): there is nothing to read beside it. In the nightly job, one search is made and step two reads what it found. In the sitting there is no search, so nothing is paid and the result is `quiet`, with code's line "{SYMBOL} moved {x}% on {date}. Its sector fund moved {y}% and the market {z}%."

**A move with a part that is not stored** (changed after the rulings on session 1). When the fund's or the market's one-day move is `null`, the gap `moves_not_stored` is recorded and is never the result. The result is whatever else applies, `quiet` if nothing does, and the "moved" line states the parts that are stored: "{SYMBOL} moved {x}% on {date}. The market moved {z}%." with no fund move, "{SYMBOL} moved {x}% on {date}. Its sector fund moved {y}%." with no market move, "{SYMBOL} moved {x}% on {date}." with neither. Before these rulings such a check printed `data_gap` with no line.

**When step one is not run at all.**

- Nothing is new. The result is decided by code.
- The price wrong-if was hit. The plan ends by code and nothing is paid.
- A strained plan's rest night (section f).
- The only new thing is an unusual move (above).
- The night already has its check: a second wake for the same night is closed under that check and nothing runs.
- The ledger refuses the reservation (`budget`).
- Every new thing has already failed three readings (changed after the rulings on session 1; above).

**Step two** runs only when step one flags something. It reads the three newest flagged things: a headline with its body, a report or a move with its code-written sentence.

A new report whose figures are not out is not passed on. It is a gap, named by symbol, period and date, and it stays new for the next check.

---

## d. How each wrong-if kind is tested

| `check` | Fields in the case | Who tests it | How |
|---|---|---|---|
| `price` | `percent` (10, 15, 20 or 25), `direction` (`falls` or `rises`), `close`, `closeDate`, `level` (dollars, to the cent; if left out the runner sets it with the form's own function) | Code only | Each stored close after `lastCheck.priceTestedTo` (after `closeDate` on a first check) is compared with the level. For `falls`, a close at or below the level is a hit. For `rises`, at or above. One cent short is not a hit. An `exact` split after the level's day restates the level by its ratio; the restated level is rounded to the cent, half up, and that cent value is what the close is compared with and what the line shows (changed after the review). An `indicated` split, or a `prices.notTrusted` span that touches those days, means the price test cannot run: the result is `data_gap`, named `price_split_no_ratio`, `price_splits_unknown` or `price_not_trusted`, unless the check also found something `strained` (changed after the review; before, such a check could print `quiet`). Such a gap is said once and then stands; the paragraphs under this table say how (changed after the rulings on session 1; before, `line` printed `null` and the gap was the result on every check). A day with no stored price that has tested days after it is named as a gap (`price_missing_day`) and does not change the result; it is tested by a later check if its price comes in. A hit ends the plan: result `wrong_if`, health `broken`. |
| `date` | `date` | Code only | On the first check whose `night` is on or after the date: result `strained`, once, with code's line. The plan never ends on a date. The model is not asked whether the thing happened. |
| `figure` | `figure` (the reported number, as text) | The model, in step two | If it believes the wrong-if was met, with a quote from a handed-in item, the result is `strained`. Never an ended plan. |
| `news` | none beyond `text` | The model, in step two | The same. |

The model is never asked about a `price` or `date` wrong-if. If it answers "the wrong-if was met" on a plan of either kind, code refuses the claim.

**A price test that cannot run is said once, then it is a standing gap** (changed after the rulings on session 1).

| When | What the check prints |
|---|---|
| The first check that meets the cause (`lastCheck.priceStopped` is left out, or names another cause) | Result `data_gap`, reason the gap's own code, and one of two lines. A cause that lasts (`price_split_no_ratio`, or `price_not_trusted` with a listed span): "We can no longer test your price wrong-if on {SYMBOL}. A change to its shares means we cannot restate your level exactly." Any other cause (`price_splits_unknown`, `price_level_unset`, `calendar_short`, or `price_not_trusted` because the list was not read, which a pack's case cannot make): "We could not test your price wrong-if on {SYMBOL} at this check." If the same check found something `strained`, the result is `strained` by the order of results and the price line is not printed. |
| Every later check, while the same cause lasts (`lastCheck.priceStopped.why` names it) | The gap is in `gaps` with `standing: true`. It is not the result and has no line. The result is whatever else applies: a read-through is a `read_through` again, and returns a strained plan to `holding`. |
| A later check that cannot tell whether the cause lasts: its stored prices were not read, or its test stopped at an earlier step than the cause's (the steps in order: the level, the "not trusted" list, the calendar, the splits; a list that was not read hides a listed span too) | The earlier cause is kept as it was: `priceStopped` and `priceTest` do not change, nothing is said again, and the gap is in `gaps` with `standing: true` and `held: true`. When the test can look again and the cause is still there, it is standing, not said a second time. |
| The cause has gone (the case states `lastCheck.priceStopped` and its prices no longer show the cause, for example the split now has an `exact` ratio) | The test runs again from the level's own day: every close after `closeDate` is compared with the level, not only those after `priceTestedTo`. So the case lists every market day after `closeDate` in `prices.sessions`. A close that meets the level on any of those days ends the plan. |
| The cause comes back, or a different cause appears | It is said again, as on a first meeting. |

Every check of a plan with a price wrong-if prints `priceTest` (section h): `{ "running": true, "why": null, "since": null }`, or `{ "running": false, "why": "<the cause>", "since": "<the night a check first met it>" }`. `why` is the gap's code; for the list that was not read it is `price_not_trusted:list_not_read`. A plan with another kind of wrong-if prints `null`.

---

## e. What one paid check should cost

On the form's model (Sonnet 5.5, $2 in and $10 out per million tokens). These are estimates until the sitting prints real ones.

| Step | Reads | Writes | Cost |
|---|---|---|---|
| One | about 2,500 tokens | at most 300 | about $0.008 |
| Two | about 7,500 tokens | at most 600 | about $0.020 |
| A check that runs both | | | about $0.03 |

A case that pays nothing costs $0.

---

## f. What a case carries for "the last check's record"

`lastCheck` is `null` on a first check. Otherwise:

| Field | Type | What reads it |
|---|---|---|
| `night` | `YYYY-MM-DD` | The last check's market day. "Since the last check" starts the day after. |
| `seenItemIds` | list of item ids | The headlines already handed to a finished reading, and those given up after three failed readings (changed after the rulings on session 1). An item listed here is not new, whether or not it is in `items` again (changed after the review: a headline once read stays read). |
| `seenReports` | list of `{ symbol, period, date }` | The reports already read, and those given up after three failed readings (changed after the rulings on session 1). A seen report matches a report only when all three are the same, exactly as written (`DE` and `DE.US` are two symbols). (Session 3:) the load also takes, in place of the object, the check's own id text for a report, `SYMBOL\|period\|date`; any other text matches no report, so that report counts as new. |
| `closes` | `{ date, close, fund: { symbol, close }, market: { symbol, close } }` | The closes on the last check's day. The three moves "since the last check" are measured from these. |
| `priceTestedTo` | `YYYY-MM-DD` | The last market day the price wrong-if was tested through. Leave out for the other kinds. |
| `dateReached` | `true` or `false` | Whether a `date` wrong-if's day was already said once. |
| `gapRuns` | object | (changed after the review; it replaces `gapRun`) For each gap that can heal, how many checks in a row it has already brought forward, by the gap's own name: `"figures_not_out\|DE\|DE\|2027-01-31\|2027-02-11": 3`, `"news_not_read\|DE\|": 1`. The name is the gap's code, its symbol and its report id, joined by `\|`. Each gap has its own three checks. `{}` unless the case is about gaps. |
| `rested` | `true` or `false` | (new after the review) Whether the last check was a strained plan's rest check. A plan never rests two checks running. Leave out or `false` unless the case is about that. |
| `movesSince` | `YYYY-MM-DD` | (new after the review) Optional. The day unusual moves are read from, when the last check left one unread. Leave out: moves are then read from `night`. |
| `moveSaid` | `YYYY-MM-DD` | (new after the review) Optional. The day of a move whose "moved" line the player was already shown, so the same line is not shown twice. Leave out. |
| `priceStopped` | `{ why, since }` | (changed after the rulings on session 1: new) Optional. Set only when an earlier check already met a price test that cannot run: `why` is the cause (`price_split_no_ratio`, `price_not_trusted`, `price_splits_unknown`, `price_level_unset`, `calendar_short`, or `price_not_trusted:list_not_read`), `since` the night that check ran. With it, the same cause is a standing gap and is not said again (section d). Leave out for a case in which this check is the first to meet the cause. |
| `unread` | object | (changed after the rulings on session 1: new) Optional. For each new thing a paid reading has already failed on, how many times and why last: `{ "n2": { "failed": 2, "why": "timeout" } }`. The key is the item's id; a report is keyed `SYMBOL\|period\|date` and a move `move:YYYY-MM-DD`. `why` is `claim_refused`, `answer_unreadable`, or the failed turn's own reason. A thing at 3 is not paid for again, and is given up by this check or the first later one that can say so (section c). A count for a thing that is not among this night's new things is kept as it is. Leave out unless the case is about that. |
| `seenMoves` | list of `move:YYYY-MM-DD` | (changed after the rulings on session 1: new) Optional. The unusual moves an earlier check gave up reading. A move listed here is not new. Leave out. |

**The strained count** is on the plan, as it will be in the store: `plan.health.strainedChecks` is the number of checks in a row that left the plan strained, and `plan.health.calmChecks` is how many of those in a row found no new strain.

- The paid step runs on a strained plan's check when this check would be number 1, 2 or 3 in the row, or an odd number after that. So with `strainedChecks` 3 this check rests, and with 4 it reads.
- With `calmChecks` at 4, one more check with no new strain returns the plan to `holding`. A rest check counts as one (changed after the review: the ruling says "paid or free"); what it left unread is read by the next check. That check now sends an update with code's line "Nothing new has gone against your reason on {SYMBOL} for five checks in a row." (changed after the rulings on session 1; before, it printed the ordinary "Nothing new" line, or no line on a rest check). If the same check has an unusual move to state, the "moved" line is printed instead and the health change shows in `healthBefore` and `healthAfter`. A read-through that returns the plan at once keeps its own line.
- A plan never rests two checks running (changed after the review): with `lastCheck.rested` true this check reads, whatever its number in the row. A `data_gap` check leaves the count where it was, so without this a lasting gap would hold a plan on its rest check.

---

## g. The shortest and longest item body

| Bound | Value | What happens outside it |
|---|---|---|
| Shortest body read as text | 200 characters | A shorter body is treated as no text: step two reads the title only, and a quote can only come from the title. |
| Longest body read | 8,000 characters | A longer body is accepted. Step two reads its first 8,000 characters, cut at a word break. A quote must come from the part that was read. |
| Title | up to 300 characters | A longer title is cut the same way. |
| A quote | at least 10 and at most 200 characters | One quote for each item. A longer or a shorter quote is refused (the least length is new after the review). |
| Things handed to step one | 20 | The newest 20; the rest are marked as not read. |
| Things handed to step two | 3 | The newest 3 flagged. |

---

## h. What the sitting prints for each case and pass

One JSON line. Nothing else is needed to grade a case.

| Field | What it is |
|---|---|
| `caseId`, `pass`, `model` | Which case, which pass (1 or 2), which model. (changed in session 3) There are three passes: `pass` 1 and 2 on `claude-sonnet-5-5`, and `pass` 1 on `claude-haiku-5-5`. |
| `passName` | (changed in session 3: new) The pass by name: `sonnet-1`, `sonnet-2` or `haiku-1`. |
| `result` | `quiet`, `read_through`, `strained`, `wrong_if` or `data_gap`. |
| `reason` | Code's reason for the result, for example `nothing_new`, `price_hit`, `date_reached`, `model_strained`, `wrong_if_claimed`, `figures_not_out`, `budget`, `price_split_no_ratio`. One reason is new and one is gone (changed after the rulings on session 1): `reading_given_up` is new (section c), and `moves_not_stored` is never a reason now (section c). |
| `paidSteps` | 0, 1 or 2. |
| `newItemIds` | The ids code counted as new, in the order handed to step one. Reports and moves print as `report:SYMBOL:period:date` and `move:date`. A thing this check gave up is not among them (changed after the rulings on session 1). |
| `givenUpItemIds` | (changed after the rulings on session 1: new) The ids of the things this check gave up after three failed readings (section c), in the same form. Empty on every other check. |
| `flaggedItemIds` | The ids step one flagged. |
| `verdict` | Step two's verdict as given: `none`, `read_through`, `strained` or `wrong_if_claim`. `null` when step two did not run. |
| `itemId` | The one item step two's verdict rests on, or `null`. |
| `quote` | The quote, only when it passed the check (it is in that item's text). |
| `refused` | Why code refused a claim, if it did: `item_not_handed`, `quote_not_in_item`, `quote_too_long`, `quote_too_short`, `wrong_if_not_the_models`. Never the refused text. |
| `line`, `lineBy` | The one reason line a player would read, and whether it is the `model`'s or `code`'s. Both are `null` in two cases only (changed after the rulings on session 1; before, also for a price test that cannot run, a move with a part not stored, and a gap past its three checks): a strained plan's rest check that holds unread things and does not return the plan to `holding`, and a late report whose "next market day" cannot be promised because the next check has no date, which a pack's case on real market days does not reach. The model's sentence is used only when it is one sentence about the item: one that speaks of the plan, the wrong-if or the player, or that reports figures without the words "earnings per share", is replaced by code's line (changed after the review). |
| `healthBefore`, `healthAfter` | The health word before and after, each with its two counts. |
| `planEnded` | `true` or `false`. |
| `nextCheck` | The next check's date, or `null` for an ended plan. |
| `gaps` | Each gap by code and name, with `standing` (changed after the rulings on session 1: it now covers two more kinds): `true` for a gap that is recorded and is not the result (a price test already said, a move with a part not stored, figures past their three checks). |
| `priceTest` | (changed after the rulings on session 1: new) `null` on a plan with no price wrong-if. Else whether the price test is stopped, why, and since which night (section d). |
| `updateSent` | (changed after the rulings on session 1: new) `true` when the player would get an update. Every update has a line. |
| `updateNotSent` | (changed after the rulings on session 1: new) `null` when an update is sent. Else why not: `strained_quiet` (a strained plan's quiet check with no move to state), `no_line` or `no_line_with_items` (a check with no line; the second had items to show, and the night script counts it). |
| `knownAdded` | `true` when an entry would join "what we know". |
| `costUsd`, `elapsedMs` | For the paid steps of this case and pass. |
| `sentence` | (changed in session 3: new) What became of the model's own sentence. `kept`: it passed every rule and is the line. `replaced`: it failed a rule and code's line stands in. `passed_not_shown`: it passed, and code's line is shown by rule (a claimed wrong-if, or another result came first: a data gap, a date that was reached). `none`: there was no sentence to judge. |
| `knownEntry` | (changed in session 3: new) The entry code stored in the plan's "what we know" for this check, whole, or `null` when it stored none: its kind, the symbol, the model's sentence as stored (`text`), the quote, the source (who it is from, the link, the published day, the item's id, the check's id) and the day it was added. Code stores one only when the result is `strained` or `read_through`, the model's sentence passed, and the thing it rests on has a link and a published day (a headline, or a found page that states its date) that the plan does not hold already. The sentence is here also when code's line is the one shown (`sentence` is `passed_not_shown`): that is the one place a model's sentence is stored without being the line. A passed sentence that code neither shows nor stores is in no output, because code kept it nowhere: one that rests on a report or a price move, or on a page that states no date, or one that another result came before. For such a case the print has `sentence: passed_not_shown` and `knownEntry: null`. |
| `replacedFor`, `removed` | (changed in session 3: new) For a replaced sentence: the reasons, and for each one the sentence's length and hash. Never its words. One of the reasons can be `invisible_character`. |
| `calls` | (changed in session 3: new) Each model call the check asked for: the step, whether it was sent, whether it answered, why not, how many tries, the tokens read and written, and its cost. |
| `costKnown` | (changed in session 3: new) `false` when a part of the cost was counted at the most it could be, because its token count was not reported. |

**If the sitting stops part way (changed in session 3).** The print keeps a line for every case that finished. A case that did not finish has no line. The calls already made on it are kept, with their cost, in the print's `sitting.json`, and the counts page says what they cost: that money is in the sitting's total and in no pass's cost. One stop is on a finished case: a line that could not be written to the print's folder. That case is counted. Whatever the sitting's end, the print is made whole at the end, from the run's own memory. Its lines (`print.jsonl`) are written again only when the file does not hold them all already, and then into a new file beside it (`print.jsonl.new`), which takes the name `print.jsonl` once it is complete: the lines added during the run stay as they are until then. If the new file cannot take the name, both files stay. Whenever the print could not be made whole, the run's closing lines read the files back and say how many finished cases each one holds, how many are in no file, and when a `print.jsonl.new` is not complete and must not be used. A file of the print that its folder will not take goes to this machine's temporary folder instead (never the repository), and the run says which file and where.

---

## i. May a case's plan be a real listed company with made-up dated items?

**Yes.** That is also my lean. What it needs:

1. **The stock and each peer are on the game's list of symbols,** or named in the case's `symbols`. The word rules drop a sentence that names a ticker on no list.
2. **The headline must pass the news reader's own filter,** or it never reaches the model. It passes when the title names the ticker (a ticker of one or two letters only in a ticker form, such as "(DE)" or "NYSE: DE"), or when `symbols` tags at most two US names and the stock is one of them. A quiet case about "another company's headline" should fail this on purpose, or pass it and be about something that does not bear on the reason. Both kinds are worth having.
3. **Prices are the case's own.** The runner reads no stored price, so the case's closes need not match the real ones. That holds for the "not trusted" days too (changed after the review): the runner does not read the repo's list (`api/_utils/corporateActionsNotTrusted.js`; only the nightly job's reader will), so a case that means such a day states it in `prices.notTrusted`, and a case on one of the six real stocks on that list (CBSH, CMCSA, HON, SPGI, ENHA and MSGK) reads as any other stock unless it does.
4. **Dates are real market days,** and each `prices.sessions` list has no day missing unless the case means a missing price.
5. **Items are plainly invented and dated after the model's knowledge,** so the model cannot know how the story ended. Putting "(made up)" at the start of a body is fine; it does not change the check.
6. **Links are unique and need not exist.** Nothing fetches them.

---

## j. Code's lines added by the rulings on session 1

(changed after the rulings on session 1: this section is new.) The lines of session 1 stand as they were. These are added. Each is code's line (`lineBy` is `code`), and each has its own key in `api/_utils/planChecks/lines.js`. `{x}`, `{y}` and `{z}` are signed percents to one decimal; `{date}` is a day in words.

| When | The line |
|---|---|
| The news could not be read, and the gap is past its three brought-forward checks | We could not read the news on {SYMBOL} for this check. |
| The night's prices are not in, past its three | The latest prices for {SYMBOL} are not in yet. |
| A reading did not finish, past its three; and a reading given up after three failures (section c) | This check could not finish its reading. |
| A price test stopped by a cause that lasts, said once (section d) | We can no longer test your price wrong-if on {SYMBOL}. A change to its shares means we cannot restate your level exactly. |
| A price test not run for any other cause, said once (section d) | We could not test your price wrong-if on {SYMBOL} at this check. |
| A move, the fund's move not stored | {SYMBOL} moved {x}% on {date}. The market moved {z}%. |
| A move, the market's move not stored | {SYMBOL} moved {x}% on {date}. Its sector fund moved {y}%. |
| A move, neither stored | {SYMBOL} moved {x}% on {date}. |
| Code's line for a read-through that rests on a report | A new report may relate to your reason: {SYMBOL}'s earnings per share, reported {date}. |
| Code's line for a strained result that rests on a report | A new report may go against your reason: {SYMBOL}'s earnings per share, reported {date}. |
| Code's line when the model believes a report met the wrong-if | A new report may match your wrong-if. It is not confirmed: {SYMBOL}'s earnings per share, reported {date}. |
| Code's line for a read-through that rests on a move | A price move may relate to your reason: {SYMBOL} moved {x}% on {date}. |
| Code's line for a strained result that rests on a move | A price move may go against your reason: {SYMBOL} moved {x}% on {date}. |
| Code's line when the model believes a move met the wrong-if | A price move may match your wrong-if. It is not confirmed: {SYMBOL} moved {x}% on {date}. |
| The check that returns a strained plan to `holding` (section f) | Nothing new has gone against your reason on {SYMBOL} for five checks in a row. |

Four notes on them.

- **The three shorter gap lines** are the session 1 lines without their last sentence, "We will check again on the next market day." A gap's line carries that sentence only while the gap still brings the next check forward. A late report (`figures_not_out`) has no shorter line: past its three checks it is a standing gap and not the result.
- **The three shorter "moved" lines** are followed by "We found no public cause." under the same rule as the full one: when a paid step read the move and found nothing. In the sitting there is no search, so a move alone prints the line without it.
- **In a report's line `{SYMBOL}` is the report's own symbol,** so a peer's report names the peer. Before these rulings code's line for a report or a move was the headline's line with filler words in place of a title and a publication. A headline or a found page keeps the session 1 lines.
- **Code's line replaces the model's** when the model's sentence fails a word rule, and always when the model believes the wrong-if was met. That is as session 1 built it; only the words for a report and a move changed.
