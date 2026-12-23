# The check on a followed plan (task 3.2): the shape of a Gate B case

22 Dec 2026. Written first in session 1, before the build, for the exam owner who writes the pack. The build that follows keeps to this page; if the build has to differ, this page changes in the same pull request and the difference is said in the build record.

**Changed after the fresh review of session 1 (22 Dec).** Eight things on this page changed, each marked "(changed after the review)" where it sits: which reports count as new (section c); how long a move stays new (section c); a price test that cannot run is now the result `data_gap` (section d); the level after a split is a cent value (section d); `lastCheck` carries four new fields in place of `gapRun` (section f); a strained plan's rest check (section f); a quote has a least length (section g); the "not trusted" days are the case's own to state (`prices.notTrusted`, sections a and d, and rule 3 of the last section). The build record says why for each.

**Who holds what.** The exam owner holds the pack and its key and scores the answers. The session that runs the sitting sees the cases file only. A case carries no expected answer, and the runner never opens a file whose name holds `answer_key`, `blind-key`, `fresh` or `directions-2`.

**What the runner does with a case.** It turns the case into the same inputs the nightly job will hand the check, runs the same check, and prints one line (section h). In the sitting, step two reads an item's body from the pack and makes no search. No store, no vendor and no live site is read.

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
| `prices.sessions` | list, oldest first | One entry for each market day after the span's start, up to and including `night`: `{ date, close, move, unusual, fund: { symbol, close, move }, market: { symbol, close, move } }`. `close` is the day's close as stored (not adjusted). `move` is that day's close over the day before, minus 1 (0.031 is +3.1%). `unusual` is `true` or `false`: the stored fact "this move beat 118 of the last 120". `market.symbol` is `SPY`. A market day left out means "no price stored for that day". |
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
| A move | A market day after the last check (or after `followedOn` on a first check) whose `unusual` is `true`. A move that no finished reading has covered stays new (changed after the review): after a rest check, a refused reservation or a reading that failed, it is new again at the next check (`lastCheck.movesSince`, section f). |

**What goes to step one.** Every new headline (the 20 newest if there are more) and every new report whose figures are out, as one numbered list. When at least one of those is new, every unusual move joins the same list. Headlines go as title, source and date. A report goes as one code-written sentence with its two figures. A move goes as one code-written sentence with the stock's, the fund's and the market's move that day.

**A move with nothing else new** is not handed to step one by itself (changed on 22 Dec, in the build): there is nothing to read beside it. In the nightly job, one search is made and step two reads what it found. In the sitting there is no search, so nothing is paid and the result is `quiet`, with code's line "{SYMBOL} moved {x}% on {date}. Its sector fund moved {y}% and the market {z}%."

**When step one is not run at all.**

- Nothing is new. The result is decided by code.
- The price wrong-if was hit. The plan ends by code and nothing is paid.
- A strained plan's rest night (section f).
- The only new thing is an unusual move (above).
- The night already has its check: a second wake for the same night is closed under that check and nothing runs.
- The ledger refuses the reservation (`budget`).

**Step two** runs only when step one flags something. It reads the three newest flagged things: a headline with its body, a report or a move with its code-written sentence.

A new report whose figures are not out is not passed on. It is a gap, named by symbol, period and date, and it stays new for the next check.

---

## d. How each wrong-if kind is tested

| `check` | Fields in the case | Who tests it | How |
|---|---|---|---|
| `price` | `percent` (10, 15, 20 or 25), `direction` (`falls` or `rises`), `close`, `closeDate`, `level` (dollars, to the cent; if left out the runner sets it with the form's own function) | Code only | Each stored close after `lastCheck.priceTestedTo` (after `closeDate` on a first check) is compared with the level. For `falls`, a close at or below the level is a hit. For `rises`, at or above. One cent short is not a hit. An `exact` split after the level's day restates the level by its ratio; the restated level is rounded to the cent, half up, and that cent value is what the close is compared with and what the line shows (changed after the review). An `indicated` split, or a `prices.notTrusted` span that touches those days, means the price test cannot run: the result is `data_gap`, named `price_split_no_ratio`, `price_splits_unknown` or `price_not_trusted`, unless the check also found something `strained` (changed after the review; before, such a check could print `quiet`). No line is approved for these gaps yet, so `line` prints `null`. A day with no stored price that has tested days after it is named as a gap (`price_missing_day`) and does not change the result; it is tested by a later check if its price comes in. A hit ends the plan: result `wrong_if`, health `broken`. |
| `date` | `date` | Code only | On the first check whose `night` is on or after the date: result `strained`, once, with code's line. The plan never ends on a date. The model is not asked whether the thing happened. |
| `figure` | `figure` (the reported number, as text) | The model, in step two | If it believes the wrong-if was met, with a quote from a handed-in item, the result is `strained`. Never an ended plan. |
| `news` | none beyond `text` | The model, in step two | The same. |

The model is never asked about a `price` or `date` wrong-if. If it answers "the wrong-if was met" on a plan of either kind, code refuses the claim.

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
| `seenItemIds` | list of item ids | The headlines already handed to a finished reading. An item listed here is not new, whether or not it is in `items` again (changed after the review: a headline once read stays read). |
| `seenReports` | list of `{ symbol, period, date }` | The reports already read. |
| `closes` | `{ date, close, fund: { symbol, close }, market: { symbol, close } }` | The closes on the last check's day. The three moves "since the last check" are measured from these. |
| `priceTestedTo` | `YYYY-MM-DD` | The last market day the price wrong-if was tested through. Leave out for the other kinds. |
| `dateReached` | `true` or `false` | Whether a `date` wrong-if's day was already said once. |
| `gapRuns` | object | (changed after the review; it replaces `gapRun`) For each gap that can heal, how many checks in a row it has already brought forward, by the gap's own name: `"figures_not_out|DE|DE|2027-01-31|2027-02-11": 3`, `"news_not_read|DE|": 1`. The name is the gap's code, its symbol and its report id, joined by `|`. Each gap has its own three checks. `{}` unless the case is about gaps. |
| `rested` | `true` or `false` | (new after the review) Whether the last check was a strained plan's rest check. A plan never rests two checks running. Leave out or `false` unless the case is about that. |
| `movesSince` | `YYYY-MM-DD` | (new after the review) Optional. The day unusual moves are read from, when the last check left one unread. Leave out: moves are then read from `night`. |
| `moveSaid` | `YYYY-MM-DD` | (new after the review) Optional. The day of a move whose "moved" line the player was already shown, so the same line is not shown twice. Leave out. |

**The strained count** is on the plan, as it will be in the store: `plan.health.strainedChecks` is the number of checks in a row that left the plan strained, and `plan.health.calmChecks` is how many of those in a row found no new strain.

- The paid step runs on a strained plan's check when this check would be number 1, 2 or 3 in the row, or an odd number after that. So with `strainedChecks` 3 this check rests, and with 4 it reads.
- With `calmChecks` at 4, one more check with no new strain returns the plan to `holding`. A rest check counts as one (changed after the review: the ruling says "paid or free"); what it left unread is read by the next check.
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
| `caseId`, `pass`, `model` | Which case, which pass (1 or 2), which model. |
| `result` | `quiet`, `read_through`, `strained`, `wrong_if` or `data_gap`. |
| `reason` | Code's reason for the result, for example `nothing_new`, `price_hit`, `date_reached`, `model_strained`, `wrong_if_claimed`, `figures_not_out`, `budget`, `price_split_no_ratio`. |
| `paidSteps` | 0, 1 or 2. |
| `newItemIds` | The ids code counted as new, in the order handed to step one. Reports and moves print as `report:SYMBOL:period:date` and `move:date`. |
| `flaggedItemIds` | The ids step one flagged. |
| `verdict` | Step two's verdict as given: `none`, `read_through`, `strained` or `wrong_if_claim`. `null` when step two did not run. |
| `itemId` | The one item step two's verdict rests on, or `null`. |
| `quote` | The quote, only when it passed the check (it is in that item's text). |
| `refused` | Why code refused a claim, if it did: `item_not_handed`, `quote_not_in_item`, `quote_too_long`, `quote_too_short`, `wrong_if_not_the_models`. Never the refused text. |
| `line`, `lineBy` | The one reason line a player would read, and whether it is the `model`'s or `code`'s. Both `null` when no approved line fits the check. The model's sentence is used only when it is one sentence about the item: one that speaks of the plan, the wrong-if or the player, or that reports figures without the words "earnings per share", is replaced by code's line (changed after the review). |
| `healthBefore`, `healthAfter` | The health word before and after, each with its two counts. |
| `planEnded` | `true` or `false`. |
| `nextCheck` | The next check's date, or `null` for an ended plan. |
| `gaps` | Each gap by code and name. |
| `knownAdded` | `true` when an entry would join "what we know". |
| `costUsd`, `elapsedMs` | For the paid steps of this case and pass. |

---

## i. May a case's plan be a real listed company with made-up dated items?

**Yes.** That is also my lean. What it needs:

1. **The stock and each peer are on the game's list of symbols,** or named in the case's `symbols`. The word rules drop a sentence that names a ticker on no list.
2. **The headline must pass the news reader's own filter,** or it never reaches the model. It passes when the title names the ticker (a ticker of one or two letters only in a ticker form, such as "(DE)" or "NYSE: DE"), or when `symbols` tags at most two US names and the stock is one of them. A quiet case about "another company's headline" should fail this on purpose, or pass it and be about something that does not bear on the reason. Both kinds are worth having.
3. **Prices are the case's own.** The runner reads no stored price, so the case's closes need not match the real ones. That holds for the "not trusted" days too (changed after the review): the runner does not read the repo's list (`api/_utils/corporateActionsNotTrusted.js`; only the nightly job's reader will), so a case that means such a day states it in `prices.notTrusted`, and a case on one of the six real stocks on that list (CBSH, CMCSA, HON, SPGI, ENHA and MSGK) reads as any other stock unless it does.
4. **Dates are real market days,** and each `prices.sessions` list has no day missing unless the case means a missing price.
5. **Items are plainly invented and dated after the model's knowledge,** so the model cannot know how the story ended. Putting "(made up)" at the start of a body is fine; it does not change the check.
6. **Links are unique and need not exist.** Nothing fetches them.
