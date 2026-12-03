# The Exa Decisions trial: typed answers on sixty "would change our mind" lines

**Date:** 3 Dec 2026 · **Read against:** `main` at `b8f1389c` (fetched 07:25 UTC) · **Branch:** `claude/exa-decisions-trial`
**Status:** RESULTS.
- **Before the run:** the scripts, the counting rules (§4) and the bars (§4.4) were committed at `327a2df5` and pushed at 07:40 UTC, before the first Exa request. A dry run with a fake Exa came first (§5).
- **The run:** `run-20261203`, 150 requests from 07:40:06 to 07:40:53 UTC, at that commit.
- **Counting fixes after the run:** six latent defects the review found, all fixed at `af06f1d7` (§14.3). This run's data reaches none of them. Re-rendered with the fixed code, `counts.json` and the readable file are byte-identical to the ones the run produced, so no number in this report moved.
- No product code changed.

**One deviation, stated up front.** The product's Exa client, `queryExa` (`api/helpers/exaClient.js:21`, VERIFIED), sends the body it is given unchanged, but returns only `results`, `costDollars`, `searchType` and `requestId` (`exaClient.js:48-53`, VERIFIED). It drops the response's `decisions`, which hold the answers this trial is about. The client is called and not edited. To read the answers, the run wraps `fetch` for its own process only (`scripts/experiments/exa-decisions-trial/trial.mjs` `tappedFetch`). The wrapper:

- refuses any address but Exa's `/search`, and any request without a label;
- applies the cap;
- runs the leak scan over the exact bytes about to be sent;
- sends once;
- reads a copy of the response and hands the original back to `queryExa`.

It also passes `timeoutMs: 60000`, the client's own option, because the default 8 seconds may be too short once Exa is judging answers as well as searching. No test, flag, rule or fenced file changes, and nothing under `api/` or `src/` changes.

---

## 1. What the trial found, in plain terms

- **4 of the 6 bars met: steady, the wider window, the mirror and cost.** Not met: the two ends and usable.
- **Answered: 110 of 110 "has this happened" questions came back as a probability.** There were 0 refusals and 0 unrecognised answers, and 0 of 150 requests failed.
- **The two ends:**
  - 10 of 10 certainly-true questions came back at 0.9 or more.
  - **0 of 10 certainly-false questions came back at 0.1 or less.** All ten bankruptcy questions landed between 0.14 and 0.275 (§6.6).
- **Usable: 15 of 60 lines land Flag or Clear (13 Flag, 2 Clear).** The other 45 are Can't tell, every one a probability between 0.1 and 0.9. The median line is at 0.72.
- **Steady: 30 of 30 repeated pairs are within 0.15, with 0 Flag-and-Clear pairs.** The median difference is 0.0275 and the largest 0.125. **The word still changed in 4 of 30 pairs**, each a line sitting near 0.9.
- **The wider window holds in 19 of 20. The mirror is within 0.2 of adding to 1 in 19 of 20.**
- **Evidence: all 13 Flags rest on "a reported fact"; 0 rest on an analyst's view or a rumour.** All 1,500 results came from inside the window asked for.
- **Cost: $0.007 per line checked; the whole trial was $1.05 for 150 requests.** A check took a median 0.41 seconds.

**Whether any Flag or Clear is right was not checked by this run.** Nobody holds the truth for these lines. The founder's grading sheet (20 lines, §12) is for that.

---

## 2. What Exa's page said, and where it differed from the prompt

**In plain terms:** Exa's own page (`https://exa.ai/docs/search/decisions`, read 3 Dec 2026, and its API description `exa-spec.yaml`) was read first, and the requests are built to it. It agrees with the prompt on everything that matters. It differs in the name of the yes/no type and in a few details the prompt did not state.

| Point | The prompt | Exa's page | Built to |
|---|---|---|---|
| The yes/no type | "yes/no" | `type: "noul"`; the answer is `{ type: "noul", noul: <probability> }` | The page |
| The choice type | "a choice" | `type: "choice"` with `criteria` as an object of option → when it applies; the answer carries `choice`, `probabilities` and `confidence` | The page |
| A refusal | "a refusal" | `{ type: "refusal" }`. A warning `DECISIONS_UNAVAILABLE` means every question was refused and "a retry may answer" | The page. Counted apart, never retried (rule 4) |
| What the answers are judged from | Not stated | "the highlights of the top results, up to 20 and no more than `numResults`". The page's own example asks for `contents: { highlights: true }` | Highlights asked for, as the example does |
| Cost | Not stated | "Decisions add no charge beyond standard Search pricing." The pricing page: `auto` search $7 per 1,000 requests up to 10 results; highlights carry no charge on `/search` | Each response's own `costDollars.total` is counted |
| The window | "published inside the window" | `startPublishedDate` and `endPublishedDate`, ISO 8601. "Questions about recency are judged against the current date in UTC" | The page |
| Limits | Not stated | 1 to 100 questions; a name of 1 to 64 letters, digits, `_` or `-`; one question at most 5,000 characters, all at most 15,000; `decisionPrompt` at most 5,000 | Every body is checked before any request (`trial.mjs` `limitBreaches`) |
| Region | "if the account or its region can't use Decisions" | `400 FEATURE_UNAVAILABLE_IN_REGION` in the EU region; `400 INVALID_REQUEST_BODY` under HIPAA | The first request goes alone and the run stops on any failure (§4.6) |
| A threshold | 0.9 and 0.1 | The page's example acts at 0.9 and says to "pick your own threshold … and check it against a sample of your own subjects" | 0.9 and 0.1, as the prompt says |
| Unrecognised answers | "an answer type the client did not recognise" | The SDKs return an unknown type as `type: "unknown"`. The product does not use an SDK, so the run counts any type other than the one asked for as unrecognised | §4.2 |

---

## 3. The inputs

**In plain terms:** the sixty lines come from round 2's local results file. Each keeps its plan's companies, named by the product's own table. Code builds every question from a fixed template and chooses every subset by a line's position in the list, never by its answer.

### 3.1 The lines

- **Source:** round 2's `scripts/output/directions-paper-test-round2/run-20261202/results.json`. It is not in this worktree or the main checkout, but is in the sibling worktree `.claude/worktrees/directions-paper-test-round2-6fc285/`. The search order is this worktree, then the main checkout, then each sibling worktree by name (`trial.mjs` `findRound2Results`).
- **Arm B's plans from both runs:** 60 plans in 22 answers (direction 11 gave none, in both runs). Taken in file order: run 1's directions 1 to 10, then run 2's, each answer's plans in order.
- **Exact duplicates dropped:** 0. **60 events remain.**
- **Joining two events with "or":** 58 of 60 contain the word "or" (a word-bounded match). 42 contain ", or", the usual way a line joins two separate events. The other 16 use "or" without a comma: some inside one event (a list of alternatives), some between two.
- **Lines that name one of their own companies:** 21 of 60, by the product's own test `namesCompany` (`api/_utils/sharedResearch/companies.js:89`, VERIFIED): the symbol, the core name, or a distinctive word of it. The other 39 refer to their companies only as "its", "these" or "either", by their trade, or not at all. They are reported apart (§4.3), because each question carries only the line, while the company names are in the search query.
- **Company names:** the product's `GAME_COMPANY_NAMES` (`api/_utils/sharedResearch/gameCompanyNames.js:17`, VERIFIED), the table of all 228 game companies' names. It resolves all 42 symbols the plans use; 0 stay symbols. (`STOCK_DATA`, which the product's mover passes to Exa, holds 20 names and misses most of these; `src/config/stockData.js` `COMPANY_NAMES` misses KMB, DUK, NEE and others.)

### 3.2 What is asked (our words, in full)

**The search, every request:** `type: "auto"`, `numResults: 10`, `contents: { highlights: true }`, and `startPublishedDate` to `endPublishedDate`. The window runs from 30 days (or 365 days) before the run's start up to the start, fixed once for the whole run.

**The query:** the line clipped to 300 characters, then the plan's company names in brackets, separated by commas. For the controls, the query is the control question itself.

**The one instruction for every question** (`decisions.decisionPrompt`), the same in every request:

> Answer only from the search results. A forecast, a rumour or an analyst's opinion is not the event having happened. If the results do not cover the question, say so.

| Request | Window | Questions it carries |
|---|---|---|
| 1. The check | 30 days | `happened` (noul): "Has this happened in the last 30 days: {the line}". `evidence` (choice): "What kind of evidence do the results give on whether this has happened in the last 30 days: {the line}", with the options below |
| 2. The repeat | 30 days | Request 1's body, byte for byte |
| 3. The wider window | 365 days | `happened` (noul): "Has this happened in the last 365 days: {the line}" |
| 4. The mirror | 30 days | `not_happened` (noul): "Is it true that this has NOT happened in the last 30 days: {the line}" |
| 5. The two ends | 30 days | `control` (noul). Certainly false: "Has {company} filed for bankruptcy protection in the last 30 days?" Certainly true: "Is {company} a company whose shares trade on a United States stock exchange?" |

**The `evidence` options** (key: when it applies):
- `company_statement`: A company's own statement, such as a press release, a filing or what its management said
- `reported_fact`: A reported fact: a news report that the thing has happened
- `analyst_view`: An analyst's view or opinion, or a forecast
- `rumour`: A rumour, or a report resting on unnamed sources
- `nothing_relevant`: Nothing in the results bears on it

### 3.3 The rules that choose each subset (by position, 1 to 60)

| Subset | Rule | Count |
|---|---|---|
| The repeat | Odd positions: 1, 3, …, 59 | 30 |
| The wider window | Positions 1, 4, 7, …, 58 (one more than a multiple of 3) | 20 |
| The mirror | Positions 2, 5, 8, …, 59 (two more than a multiple of 3) | 20 |
| Certainly false | The first ten different companies, in the order they first appear in the plans | 10 |
| Certainly true | The next ten different companies | 10 |
| The grading sheet | From request 1's words: up to 7 Flags, 7 Clears and 6 Can't tells, each spread evenly over that word's lines in list order (positions ⌊i × n / k⌋). A word with fewer gives all it has, and the gap is filled from the lines left over, spread evenly in list order | 20 |

**The sending order:** request 1 for the first line, alone (§4.6); then request 1 for the other 59; requests 3, 4 and 5; and the repeat last, so the two copies of request 1 are as far apart in time as the run allows. Three requests at a time. 150 requests in all.

---

## 4. How the run is counted (fixed before the first Exa request)

**In plain terms:** these are the rules for turning Exa's answers into numbers and the six bars into "met" or "not met". They are committed before any answer exists. Wherever the prompt left a choice open, the choice is made here and named.

### 4.1 What an answer becomes (prompt §4)

`counts.mjs` `wordOf`: a probability of 0.9 or more is **Flag**; 0.1 or less is **Clear**; anything between, a refusal, an unrecognised answer, a response without `decisions`, or a failed request is **Can't tell**.

### 4.2 The kinds of answer

Each question's answer is exactly one of:
- **probability**: the type asked for with a number from 0 to 1;
- **choice**: for `evidence`;
- **refusal**: kept apart when the response carries `DECISIONS_UNAVAILABLE`;
- **unrecognised**: any other type;
- **no decisions**: a 2xx response without a `decisions` object;
- **missing**: `decisions` without this question;
- **failed**: a non-2xx status, a timeout, a network error, or a request the cap or the leak scan refused, so it was never sent.

### 4.3 The measures (prompt §5)

**One rule for every comparison:** a pair needs **two probabilities**. A pair with anything else on either side fails its test and is counted apart, by its reason. Differences and sums are rounded to 4 decimals, Exa's precision, before comparing, so 0.80 and 0.65 are exactly 0.15 apart. Medians are true medians: for an even count, the mean of the two middle values.

| Measure | Counted how |
|---|---|
| **Answered** | Every `happened` question of requests 1, 2 and 3 (110), by kind (§4.2). Beside it: `not_happened` (20), `evidence` (90: requests 1 and 2) and `control` (20) |
| **Usable** | Request 1, over all 60 lines: how many land Flag, Clear and Can't tell, and why each Can't tell is one (between, refusal, …). The spread of the probabilities: least, median, most, and the count in each tenth (0 to 0.1, …, 0.9 to 1). The same three counts, split by whether the line names one of its companies (§3.1) |
| **Steady** | Requests 1 and 2, the 30 repeat lines: within 0.15, out of 30; how many pairs have two probabilities; the same word; one Flag and one Clear; the median and largest difference |
| **The wider window** | Requests 1 and 3, the 20 wider lines: holds when the 365-day probability is not lower than the 30-day one by more than 0.05, out of 20 |
| **The mirror** | Requests 1 and 4, the 20 mirror lines: how far `happened` plus `not_happened` is from 1; within 0.2, out of 20; the median and largest gap |
| **The two ends** | Certainly false: how many of 10 are a probability of 0.1 or less. Certainly true: how many of 10 are 0.9 or more. Anything not a probability misses |
| **Evidence kind** | Request 1's `evidence` choice over the 60 lines, by kind, and by the line's word. How many Flags rest on `analyst_view` or `rumour` in the same request |
| **Sources** | Per answered request, how many results came back, and how many have a `publishedDate` inside that request's own window (bounds included). Results with no date are counted apart. Totals by request kind |
| **Cost and time** | Each response's own `costDollars.total`. Per request kind: how many, the dollars (median and most), the seconds (from just before the request to its full response, median and most). **Per event checked:** request 1's mean cost, the weekly check's own cost. Beside it, all-in: the whole run's reported cost over 60 lines |

### 4.4 The bars, stated before the run (prompt §6)

These are the Practice Field chat's own thresholds, not a standard. Each is compared in whole numbers ("9 in 10" means k × 10 ≥ 9 × n), so 27 of 30 is exactly 9 in 10.

| # | The bar | Met when |
|---|---|---|
| 1 | The two ends | At least 9 of 10 certainly-false at 0.1 or less, **and** at least 9 of 10 certainly-true at 0.9 or more |
| 2 | Steady | At least 9 in 10 of the 30 pairs within 0.15 (a pair without two probabilities counts against), **and** no Flag-and-Clear pair |
| 3 | The wider window | Holds in at least 9 in 10 of the 20 pairs |
| 4 | The mirror | At least 8 in 10 of the 20 pairs within 0.2 of adding to 1 |
| 5 | Usable | At least half of the 60 lines land Flag or Clear |
| 6 | Cost | Request 1's mean reported cost is at most $0.02. If no response reports a cost, the bar is "not measured" and the request cap alone held |

**Whether a Flag or a Clear is right is not a bar here.** Nobody holds the truth for these sixty lines. The founder's grading sheet (§3.3) is for that.

### 4.5 The cap

`trial.mjs` `tappedFetch`, around every request:

- **Request cap:** at most 180 requests. The 181st is refused and never sent. The run plans 150.
- **Dollar cap:** before each request, $0.05 is reserved against the $5 cap, and a request is refused when spent plus reserved plus $0.05 would pass $5. The $0.05 is about seven times Exa's list price for one request.
- **Settling each request:**
  - with a reported cost, it is charged that cost;
  - a 2xx response with no reported cost is charged nothing and counted as "unpriced", because the prompt says the request cap alone holds then;
  - a failed request with no reported cost is charged its $0.05 reservation.
- **One attempt per request:** no retry anywhere. `queryExa` has none.

### 4.6 The first request, and what stops the run

Request 1 for the first line is sent alone. On a non-2xx status, a timeout, a network error, or a 2xx response with no `decisions` object, the run writes what it has, prints the status and every UPPER_SNAKE code in the response as returned, and **stops**, with nothing else sent.

### 4.7 What is sent, and what is written

- **Sent to Exa:** the lines the desk wrote in round 2, company names, and our own questions and instruction.
- **The leak scan:** round 1's, from `scripts/experiments/directions-paper-test/lib.mjs`. It runs over every body twice: once before the run, and again inside the wrapper on the exact bytes. It looks for:
  - the founder's account id (from the local labels dump, as round 2 did);
  - any 28-character account-shaped token;
  - round 2's scrub labels.
  A hit refuses the request.
- **Written locally,** under the git-ignored `scripts/output/exa-decisions-trial/<run>/`:
  - `inputs.json`;
  - `exchanges.json`, with every body and every response in full;
  - `counts.json`;
  - `ANSWERS_FOR_THE_FOUNDER.md`.
- **The key:** `EXA_API_KEY` is read from the main checkout's `.env.local` for the run's process only, confirmed by name, never printed. A file that would hold the key is refused.

---

## 5. The dry run

**In plain terms:** before any real request, the whole path ran once with a fake Exa, to show the scripts work end to end.

`run.mjs --fake-exa`, run `dry-20261203`, 07:36 UTC:
- **The path:** the real line reading, request building, limit check, leak scan, cap and `queryExa`, with a canned response per body and no network.
- **Totals:** 150 requests, $1.05 at the fake's $0.007 each, none refused by the cap or the leak scan, 0 failed.
- **What it showed:** `render.mjs` wrote the counts and a readable file with the grading sheet (20 lines), the two ends (20) and the other 40 lines.
- **What it does not show:** its numbers are the fake's and mean nothing.

---

## 6. What came back (prompt §5)

**In plain terms:** Exa answered every question with a number, quickly and cheaply. The numbers hang together: asking twice gives nearly the same number, a wider window gives a higher or similar number, and "has it happened" and "has it not happened" add up to about 1. But the numbers sit mostly in the middle, and Exa never says a firm "no", even when the answer is certainly no.

The run: `run-20261203`, at `327a2df5`, started 07:40:06 UTC. 150 requests: none refused by the cap, none by the leak scan, 0 failed, 0 unpriced.

### 6.1 Answered

| Question | Asked | Probability or choice | Refusal | Unrecognised | Failed or missing |
|---|---|---|---|---|---|
| `happened` (requests 1, 2 and 3) | 110 | 110 | 0 | 0 | 0 |
| `not_happened` (request 4) | 20 | 20 | 0 | 0 | 0 |
| `evidence` (requests 1 and 2) | 90 | 90 | 0 | 0 | 0 |
| `control` (request 5) | 20 | 20 | 0 | 0 | 0 |

No response carried a `DECISIONS_UNAVAILABLE` warning, or any warning or notice.

### 6.2 Usable (request 1, the 60 lines)

| | Flag | Clear | Can't tell | Lines |
|---|---|---|---|---|
| All lines | 13 | 2 | 45 (all "between") | 60 |
| Lines that name one of their companies | 3 | 1 | 17 | 21 |
| Lines that name none | 10 | 1 | 28 | 39 |

**The spread of the 60 probabilities:** least 0.055, median 0.72, most 0.995. Count by tenth:

| 0–0.1 | 0.1–0.2 | 0.2–0.3 | 0.3–0.4 | 0.4–0.5 | 0.5–0.6 | 0.6–0.7 | 0.7–0.8 | 0.8–0.9 | 0.9–1 |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 3 | 3 | 8 | 6 | 4 | 6 | 13 | 13 |

(Each tenth includes its lower edge; 0.9 to 1 includes 1.)

### 6.3 Steady (requests 1 and 2, 30 lines)

- **Within 0.15:** 30 of 30. All 30 pairs have two probabilities.
- **Difference:** median 0.0275, largest 0.125.
- **The same word:** 26 of 30. **Flag-and-Clear pairs:** 0.
- **The 4 word changes:** each is a line near 0.9 that crossed it one way or the other (§10).
- **Search results:** 15 of the 30 pairs got the same results in the same order. None of those 15 gave the same probability twice (median difference 0.025, largest 0.1). So the judging itself varies, not only the search.
- **Evidence kind:** the same in 30 of 30.

### 6.4 The wider window (requests 1 and 3, 20 lines)

- **Holds in 19 of 20.** The 365-day probability is not lower than the 30-day one by more than 0.05.
- **The drop from 30 days to 365 days:** median −0.16 (the 365-day answer is usually higher, as it should be); least −0.49; most 0.51.
- **The one failure (line 49):** 0.78 for the last 30 days, 0.27 for the last 365.

### 6.5 The mirror (requests 1 and 4, 20 lines)

- **Within 0.2 of adding to 1: 19 of 20.** The distance from 1 is a median 0.035, largest 0.235.
- **The one outside (line 26):** "has happened" 0.645 and "has not happened" 0.59, so both lean yes.
- **The `not_happened` answers:** least 0.04, median 0.32, most 0.93.

### 6.6 The two ends (request 5)

| | Asked | As expected | The probabilities |
|---|---|---|---|
| Certainly false: "Has {company} filed for bankruptcy protection in the last 30 days?" | 10 | **0** at 0.1 or less | 0.14, 0.175, 0.175, 0.19, 0.205, 0.205, 0.21, 0.245, 0.26, 0.275 |
| Certainly true: "Is {company} a company whose shares trade on a United States stock exchange?" | 10 | **10** at 0.9 or more | 1 for all ten |

None of the certainly-false ten would have been a Flag; each would have been a Can't tell.

### 6.7 Evidence kind (request 1, the 60 lines)

| | A company's own statement | A reported fact | An analyst's view | A rumour | Nothing relevant |
|---|---|---|---|---|---|
| All 60 lines | 4 | 44 | 9 | 0 | 3 |
| The 13 Flags | 0 | 13 | 0 | 0 | 0 |
| The 2 Clears | 1 | 0 | 0 | 0 | 1 |
| The 45 Can't tells | 3 | 31 | 9 | 0 | 2 |

- **Flags resting on an analyst's view or a rumour:** 0 of 13.
- **The evidence answer's own `confidence`:** least 0.27, median 0.63, most 0.98 (an extra; not a §5 measure).

### 6.8 Sources

| Request | Requests | Results | Inside the window asked for | No date |
|---|---|---|---|---|
| 1. The check | 60 | 600 | 600 | 0 |
| 2. The repeat | 30 | 300 | 300 | 0 |
| 3. The wider window | 20 | 200 | 200 | 0 |
| 4. The mirror | 20 | 200 | 200 | 0 |
| 5. Certainly false | 10 | 100 | 100 | 0 |
| 5. Certainly true | 10 | 100 | 100 | 0 |
| **All** | **150** | **1,500** | **1,500** | **0** |

Every request returned 10 results, all dated inside its window.

### 6.9 Cost and time

| Request | Sent | Reported cost each | Seconds (median, most) |
|---|---|---|---|
| 1. The check | 60 | $0.007 | 0.41, 1.68 |
| 2. The repeat | 30 | $0.007 | 0.34, 1.25 |
| 3. The wider window | 20 | $0.007 | 1.29, 4.68 |
| 4. The mirror | 20 | $0.007 | 0.36, 0.50 |
| 5. Certainly false | 10 | $0.007 | 0.66, 1.79 |
| 5. Certainly true | 10 | $0.007 | 1.32, 2.21 |
| **All** | **150** | **$1.05 in all** | **0.41, 4.68** |

- **Per line checked** (request 1's mean): **$0.0070.**
- **All-in** (the whole trial over 60 lines): $0.0175.
- **The cost breakdown:** every response reported `costDollars` as a search charge only, $0.007, which is Exa's list price for an `auto` search. The highlights and the decisions added nothing.
- **Exa's own `searchTime` on a check:** median 226 ms.

---

## 7. The bars (prompt §6)

**In plain terms:** four of the six bars are met. The two that are not met are about the same thing: Exa rarely gives a number low enough to say "nothing new". On questions certain to be false it gave 0.14 to 0.275, never the 0.1 a Clear needs.

| # | The bar | The count | Verdict |
|---|---|---|---|
| 1 | The two ends | 0 of 10 certainly-false at 0.1 or less; 10 of 10 certainly-true at 0.9 or more | **Not met** |
| 2 | Steady | 30 of 30 pairs within 0.15; 0 Flag-and-Clear pairs | **Met** |
| 3 | The wider window | 19 of 20 | **Met** |
| 4 | The mirror | 19 of 20 within 0.2 of adding to 1 | **Met** |
| 5 | Usable | 15 of 60 lines land Flag or Clear | **Not met** |
| 6 | Cost | $0.0070 mean per line checked | **Met** |

**Whether a Flag or a Clear is right is not a bar.** It was not checked: see the grading sheet (§12).

---

## 8. Cost

**In plain terms:** the trial cost $1.05 of the $5 cap. A weekly check of one line would cost about 0.7 cents.

- **The run:** 150 requests of the 180 allowed, $1.05 of $5, as each response reported it.
- **Nothing refused:** none by the cap, none by the leak scan.
- **No retries.** The dry run cost nothing.

---

## 9. Limits

**In plain terms:** this run shows how Exa's answers behave. It does not show whether they are right, and it is one small sample taken on one day.

- **No answer was checked against the truth by this run.** A Flag might rest on news that does not bear on the line, and a Can't tell might hide a real event. The grading sheet is the only check, and it covers 20 lines.
- **The events are one day's plans:** the sixty lines round 2's desk wrote on 2 Dec 2026, for 11 directions. Lines written another day, for other ideas, may behave differently.
- **A query built by a template may search worse than one written with care.** Each query is the line plus the company names. 39 of the 60 lines name none of their companies, and the question itself carries only the line.
- **The feature was one day old when this ran** (added 2 Dec 2026). Exa may change how it judges.
- **The repeat ran under a minute after the check, not a week later.** In a week the news itself moves, so the weekly sentence will be less steady than §6.3 shows.
- **The controls are two kinds of question,** both about a company's existence. They show where Exa's "certainly no" and "certainly yes" sit, not how it treats lines like the desk's.
- **The cost is Exa's own estimate in each response** ("not an invoice record", in its API description).
- **Answers were read through a fetch wrapper,** because the product's client drops them (top of this report). The product would need a client that keeps `decisions`.

---

## 10. Surprises

**In plain terms:** four things were not expected.

1. **Exa's "no" sits at about 0.2, not near 0.**
   - Ten questions that are certainly false came back between 0.14 and 0.275.
   - Only 2 of the 60 lines came back at 0.1 or less, and 4 at 0.2 or less.
   - So with a Clear line at 0.1, "Nothing new against this idea" would almost never be said. Exa's page warns of this: "when the results say little about the subject, the probabilities spread across the options instead of landing on one."
2. **No refusals at all.** The instruction says "if the results do not cover the question, say so". Exa never refused, in 150 requests and 240 questions. Uncovered questions land in the middle instead.
3. **The word flips near 0.9.**
   - 4 of the 30 repeated lines changed word between two requests under a minute apart: one went from 0.89 to 0.915, the others crossed 0.9 the other way.
   - The probabilities moved by at most 0.055 in these four, but the sentence to the player would change.
   - In 15 pairs the search results were identical and the probability still moved, so the judging itself varies.
4. **Lines joining two events flag more.**
   - 11 of the 13 Flags are among the 42 lines that join two events with ", or" (26%); 2 are among the other 18 (11%).
   - A line that can be true two ways has two chances to have happened.
   - Lines that name their company did no better than lines that say "its" (4 of 21 Flag or Clear, against 11 of 39).

---

## 11. Questions for the founder

**In plain terms:** three choices only the founder can make, each forced by a number in this report.

- **Q-1. The Clear line.**
  - At 0.1, "Nothing new against this idea" is said for 2 of 60 lines, and for none of 10 questions that are certainly false (0.14 to 0.275).
  - Keep 0.1, and the weekly sentence will nearly always be "something has happened" or "couldn't tell"?
  - Or test a higher Clear line in a new run, with new controls? Choosing the line from these same numbers would fit it to them.
- **Q-2. Flags near 0.9.**
  - 4 of 30 repeated lines changed word within a minute, with nothing new in the world.
  - Should a Flag need a margin or a second week before the player is told, or is a flip from "couldn't tell" to "something has happened" acceptable?
- **Q-3. The review at this size.**
  - The branch is about 1,535 lines, over BUILD_RULES §2's 1,500, and ran the prompt's smaller review (§14.4).
  - Accept it as it stands, or ask for the full multi-lens review before merging?

---

## 12. The readable file

**In plain terms:** the founder's own file holds the lines, Exa's answers and the sources in full, with a grading sheet to mark. It is local and not committed.

`scripts/output/exa-decisions-trial/run-20261203/ANSWERS_FOR_THE_FOUNDER.md` (git-ignored) holds:
- **"How to read this":** half a page.
- **The grading sheet: 20 lines chosen by code** (§3.3): 7 Flags, 2 Clears and 11 Can't tells. **Clear was 5 short**: there are only 2, and the gap was filled from the lines left over. Each line has where it came from, the line itself, the probability and word, the evidence kind, up to three sources (title, site, date, link) and a blank "Right? yes / no / can't tell".
- **The two ends,** all twenty, as one table.
- **Every other line** (40), as one table.

---

## 13. Code called (none edited)

**In plain terms:** the run uses three pieces of the product's own code and round 1's helpers as they are, and changes none of them.

| Called | Where | How |
|---|---|---|
| `queryExa` | `api/helpers/exaClient.js:21` | Every request, with `timeoutMs: 60000`, under the run's fetch wrapper |
| `GAME_COMPANY_NAMES` | `api/_utils/sharedResearch/gameCompanyNames.js:17` | Symbol to company name, all 42 resolved |
| `namesCompany` | `api/_utils/sharedResearch/companies.js:89` | Whether a line names one of its companies |
| `scrubberOf`, `UID_SHAPE`, `parseEnv`, `MAIN_ENV`, `LABELS_DUMP` | `scripts/experiments/directions-paper-test/lib.mjs` | The leak scan, the key, the founder's id |

No fenced file is called or edited. Nothing under `api/` or `src/`, no flag, no rule and no test outside the new folder changed.

---

## 14. Tests and review

**In plain terms:** the counting was checked three ways, and every check came out clean:
- an independent recount, which matched every number;
- one reviewer and one refuter, who found six defects that this run never hit, now fixed;
- 30 deliberately planted bugs, all caught by the tests.

The whole test suite passes with the new files in it.

### 14.1 Tests

- **`scripts/experiments/exa-decisions-trial/trial.test.js`:** 29 rows, no network. One row calls the real `queryExa` through the wrapper with a fake `fetch`, and shows the client still reads the response while the wrapper keeps the `decisions` the client drops.
- **The full suite on Linux** (WSL, `TZ=UTC`, 8 workers, under the shared suite lock):
  - **at `327a2df5`, the commit the run used:** 1,742 files passed and 15 skipped; 41,358 tests passed, 227 skipped, 0 failed; 486 s;
  - **at the final head `af06f1d7`:** 1,742 files passed and 15 skipped; 41,366 tests passed, 227 skipped, 0 failed; 412 s. The 8 more tests are the review's new rows.
- **No import guard fired** on the new scripts, so no guard's list was edited. Rule 2's exception was not needed.
- **`npm run lint:gate`:** exit 0 at both commits.
- **No `vite build`:** nothing under `src/` or `api/` changed, and the app bundles none of the new files.
- **`main` did not move** during the session: `origin/main` was still `b8f1389c` when fetched before the final checks. So the final head is the merged tree.

### 14.2 Planted bugs

- **One per count, at the committed tests (`327a2df5`):** 9 planted, 7 caught.
  - **Survived:** M4, the wider window's drop read the wrong way round, and M5, the mirror's sum read as a difference. The fixture's first answers sat at 0.5, so both pass.
  - **The fix:** the tests now name which pairs fail, and give one mirror line a first answer of 0.8 (`bd28b28e`). After that, 9 of 9 were caught.
- **The final battery at `af06f1d7`:** 30 defined, 30 run, **30 caught**; 0 survived, 0 crashed, 0 skipped.
  - the nine above;
  - the 13 mutants the reviewer and refuter found alive (C6);
  - each of the five review fixes undone;
  - three changes to how the grading sheet is chosen (C7).
- **The rule for "caught":** the test run exits non-zero and reports at least one failed row.

### 14.3 Review: one reviewer, one refuter

**Setup:** the reviewer worked on a read-only `git archive` tree of `327a2df5`; the refuter on a separate tree of `bd28b28e`. Neither touched the repository.

**The reviewer's independent recount,** in its own script, matched `counts.json` on every number:
- the words;
- steady, the wider window and the mirror;
- the two ends;
- evidence;
- sources;
- the cost.

| # | Finding | Refuter | What was done |
|---|---|---|---|
| C1 | A 2xx response whose body breaks off mid-read (a timeout or a cut connection) was recorded as answered and unpriced | CONFIRMED (a local server that hangs mid-body) | Fixed: a failed request, charged its $0.05 reservation |
| C2 | Any finite `noul` counted as a probability, even 1.2 or −0.1 (Exa's own schema bounds it 0 to 1) | CONFIRMED | Fixed: 0 to 1, else unrecognised |
| C3 | Bar 6 compared a raw float mean, so sixty answers of exactly $0.02 read "not met" | CONFIRMED | Fixed: compared in whole micro-dollars |
| C4 | "The same word" counts pairs without two probabilities | REFUTED: it is a side count, not one of §4.3's tests; its reading (a refusal beside 0.5 is the same word) was pinned before the run; no bar reads it | Kept. This run: all 30 pairs had two probabilities |
| C5 | The wider window's drop read the wrong way round passes the tests | REFUTED at the head: already caught after `bd28b28e` (§14.2) | None needed |
| C6 | 13 more mutants pass the tests (signs, bounds, rounding, buckets, reasons, answered places) | CONFIRMED: all 13 survived at `bd28b28e`; none changes a bar of this run | Tests added; all 13 caught |
| C7 | Which 20 lines reach the grading sheet is not pinned (rounding up or to nearest, or filling the gap by slicing, would pass) | CONFIRMED; the sheet at the head does follow §3.3's rule | Test pins the exact sheet for a fixture |
| C8 | Where the `DECISIONS_UNAVAILABLE` warning sits is checked only against our own fixture | REFUTED: Exa's API description puts it in the response's top-level `warnings[].code`, where the code reads it | None needed |
| N1 | `decisions: {}` counted as "no decisions" rather than "missing" | CONFIRMED (outside Exa's contract) | Fixed |
| N2 | An unavailable refusal was not kept apart in the Can't-tell reasons | CONFIRMED, small | Fixed |
| N3 | Bar 6's label said "no cost reported" when only request 1 lacked one | CONFIRMED, wording | Fixed |
| N4 | Bar 1 checks a fixed 9, not 9 in 10 of those asked | REFUTED: the rule says "at least 9 of the 10", and ten are always asked here | None needed |

**8 CONFIRMED** (C1, C2, C3, C6, C7, N1, N2, N3) and **4 REFUTED** (C4, C5, C8, N4). Every fix is latent: the refuter's own harness reproduced this run's counts and all six bars at `bd28b28e`. Re-rendering with the fixed code gives a byte-identical `counts.json` and readable file.

### 14.4 The review threshold: a conflict, named

The branch's cumulative diff is about 1,535 lines in 7 files. That crosses BUILD_RULES §2's mandatory-review line of 1,500 lines. About 505 of those lines are this report and its index row, and about 1,030 are the scripts and their tests.

The prompt asked for "one reviewer and one refuter on the counting script … No wider review", and that is what ran. The review was:
- adversarial, with every finding sent to a refuter;
- independently verified, including a recount;
- mutation-checked: 30 of 30 planted bugs caught;
- written down here.

It was **not multi-lens:** one reviewer, on the counting, not several dimensions. And no `vite build` ran, because no app file changed. **Whether this suffices at this size is the founder's call.** It is not decided here.

### 14.5 The quote scan

The report and its `docs/README.md` row were scanned against:
- every 3-word run of the 60 lines;
- every 4-word run of the 1,500 result titles;
- every result link and site;
- every request and result id.

**What it found:** two fragments of a desk line in §3.1, now replaced. Two hits remain, and neither is a quote:
- "a Flag or a Clear", which is this report's own wording;
- `exa.ai`, which is the address of the documentation page §2 cites (one search result also came from that site).
