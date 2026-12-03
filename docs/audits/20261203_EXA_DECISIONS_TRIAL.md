# The Exa Decisions trial: typed answers on sixty "would change our mind" lines

**Date:** 3 Dec 2026 · **Read against:** `main` at `b8f1389c` (fetched 07:25 UTC) · **Branch:** `claude/exa-decisions-trial`
**Status:** PRE-REGISTRATION. The scripts, the counting rules (§4) and the bars (§4.4) are committed before the first Exa request. A dry run with a fake Exa came first (§5). Results follow in a later commit. No product code changes.

**One deviation, stated up front.** The product's Exa client, `queryExa` (`api/helpers/exaClient.js:21`, VERIFIED), sends the body it is given unchanged, but returns only `results`, `costDollars`, `searchType` and `requestId` (`exaClient.js:48-53`, VERIFIED). It drops the response's `decisions`, which hold the answers this trial is about. The client is called and not edited. To read the answers, the run wraps `fetch` for its own process only (`scripts/experiments/exa-decisions-trial/trial.mjs` `tappedFetch`). The wrapper:

- refuses any address but Exa's `/search`, and any request without a label;
- applies the cap;
- runs the leak scan over the exact bytes about to be sent;
- sends once;
- reads a copy of the response and hands the original back to `queryExa`.

It also passes `timeoutMs: 60000`, the client's own option, because the default 8 seconds may be too short once Exa is judging answers as well as searching. No test, flag, rule or fenced file changes, and nothing under `api/` or `src/` changes.

---

## 1. What the trial found, in plain terms

*Pending: written after the run.*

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
- **Joining two events with "or":** 58 of 60 contain the word "or" (a word-bounded match). 42 contain ", or", the usual way a line joins two separate events. The other 16 use "or" without a comma: some inside one event ("phones, cars or industrial equipment"), some between two.
- **Lines that name one of their own companies:** 21 of 60, by the product's own test `namesCompany` (`api/_utils/sharedResearch/companies.js:89`, VERIFIED): the symbol, the core name, or a distinctive word of it. The other 39 say "its", "these chip makers", "either company", "the utility" or name no company at all. They are reported apart (§4.3), because each question carries only the line, while the company names are in the search query.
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
