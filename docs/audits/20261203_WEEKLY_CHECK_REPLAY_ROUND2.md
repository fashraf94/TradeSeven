# The weekly check, round 2: what happened to each company, read by the desk

**Date:** 3 Dec 2026 · **Read against:** `main` at `87820c0e` · **Branch:** `claude/weekly-check-replay-round2` · **Prompt:** Fable (the Practice Field chat), 3 Dec 2026
**Status:** RESULTS. No product code changed.

- **The branch:** cut from `origin/main` at `87820c0e` after `git fetch origin`, because round 1's scripts are on `main` (`scripts/experiments/weekly-check-replay/`). The tree was clean at the start.
- **A dry run came first:** `dry-1`, 17:39:56 UTC, with a fake Exa and a fake model. It read production, read-only, by the same paths as the run (§8).
- **Before any request:**
  - The scripts, the counting rules (§3), the answer key (§2.5) and the bars (§5) were committed at `dc1ea92c` (17:43 UTC).
  - The review's fixes (§11.2) were committed at `97db8f0e` (18:06) and `43be66e9` (18:09).
  - All three commits came before the first Exa request or model call.
- **The run:** `run-20261203`, on code `43be66e9`, from 18:10:05 to 18:12:16 UTC. It sent 128 Exa requests and made 56 model calls. None failed and none was refused.
- **After the run, one display-only change:** where the desk wrote a result's number as text, the readable file now shows the result that number names, flagged (`render.mjs`, §13). Re-rendered offline, `counts.json` is byte-identical; no count changed.
- **No guard list was edited.** The full Linux suite passed with the new scripts in it (§11.1), so rule 2's exception was not needed.

---

## 1. What round 2 found, in plain terms

- **A held idea's player would have been told something in 4 weeks in four (round 1: about 0.25):** 32 of 32 idea-weeks, 8 ideas × 4 weeks (round 1: 2 of 32). Over the 9 weeks the ideas were actually held, it was 9 of 9 (round 1: 0 of 9). The desk never said "nothing", and it gave two items in 31 of the 32 weeks.
- **The answer key: 4 of 6 pairings told (the bar needs 5).**
  - Duke's rate order, Medtronic's results and Walmart's results were told in every pairing.
  - The Outlook outage (K1) was shown to the desk in 5 idea-weeks over its 2 pairings, and told in none of them.
  - In the week after the outage, both Microsoft ideas were told about Microsoft's internal response to a major outage. The word screen does not count that as K1, because the result never names Outlook or Exchange.
- **What was told: 63 items.** By bearing, 19 against, 24 for and 20 watch. By subject, 57 were about one company and 6 about the idea as a whole.
- **61 of 63 items cite a result the desk was shown, dated inside its week.** The other 2 come from one reading that wrote its result numbers as text ("2" for 2). Both of those results were shown and were inside the week.
- **No "against" or "for" rests on an analyst's view or a rumour: 0 of 43.** All 4 items resting on one were "watch".
- **The reading is steady: the same telling in 16 of 16 repeats, and the same first source in 15 of 16.** But no week said "nothing", so agreement on silence was never tested.
- **Cost: $0.0486 per idea-week, all in (round 1: $0.0153).** That is about $0.63 a month for a book of three ideas (round 1: $0.20). **Bars: 3 of 5 met.** The two not met are bar 1 (the text-number reading) and bar 3 (the outage).
- **All 1,280 search results came back dated inside the week asked for.** By the counts, no story was told in two different weeks of one idea: 0 links and 0 key events.

**Whether what the player would have been told is right, and worth telling, is not a bar.** That is the founder's judgement, made from the readable file (§13), which has two lines to mark under each idea.

---

## 2. The inputs

**In plain terms:** the same eight open ideas in the same three books as round 1. For each idea the desk first wrote one line on what would change our mind and one search phrase for the idea as a whole. Then, for each of four past weeks, there was one news search per company and one for the idea. The desk was shown the top five of each and asked for at most two things worth telling, with the reasons.

### 2.1 The ideas

- **Where they come from.** Read as round 1 read them:
  - the founder script's own `books` listing, `runBooks` (`scripts/practice-field-founder.mjs:603`), called unchanged;
  - then each listed book and its idea records, by the same paths (`mandates/{book}` and `mandates/{book}/ideas/{idea}`).
  - That reading sits inside round 1's `main()`, not in an export, so `run.mjs` restates it in its block headed "The ideas".
  - An idea is kept when it is in its book's open set.
- **How many.** 8 open ideas in 3 open books, under the cap of 12, so none was left out. There are no paper plans this round.
- **What is kept of each:** its slot, its names, its thesis as written, and its entry date. This is round 1's `heldIdeaOf` (`weekly-check-replay/replay.mjs:42`), imported. Each symbol becomes a name through the product's `GAME_COMPANY_NAMES`.
- **The books** are "the founder's book", "book 2" and "book 3", in the listing's order. No id appears here. A01 to A08 are this report's own labels.

| Book | Idea | Companies | Entered |
|---|---|---|---|
| The founder's book | A01 | JPMorgan Chase, Bank of America, Goldman Sachs | 23 Nov |
| | A02 | Johnson & Johnson, Abbott Laboratories, Medtronic | 27 Nov |
| | A03 | Procter & Gamble, Duke Energy, Honeywell International, Microsoft | 27 Nov |
| Book 2 | A04 | Johnson & Johnson, Merck | 3 Dec |
| | A05 | Microsoft, Visa | 3 Dec |
| Book 3 | A06 | Coca-Cola, PepsiCo, Procter & Gamble | 3 Dec |
| | A07 | Visa, Mastercard, JPMorgan Chase | 3 Dec |
| | A08 | Johnson & Johnson, Walmart, Linde, Duke Energy | 3 Dec |

- **Entry dates.** Round 1 (10:46 UTC) read the five ideas of books 2 and 3 as admitted on 2 Dec and not yet bought. By this run they had been bought in the 3 Dec session, so their entry date is 3 Dec. The held weeks are the same either way: 9 of the 32 idea-weeks fall on or after an idea's entry, as in round 1. A01's are weeks 3 and 4; every other idea's is week 4 only.
- **How each company is searched:** by the product's core name (`api/_utils/sharedResearch/companies.js` `coreNameOf`, which drops "Inc", "Corporation", "Class A" and the like), after a trailing "Ordinary Shares" or "Common Stock" is dropped. So "Linde plc Ordinary Shares" is searched as "Linde".
- **The total:** 24 company slots, which make 96 company searches and 32 idea searches over the four weeks.

### 2.2 The weeks

Four windows of seven days, oldest first, ending at the run's start, 18:10:07 UTC on 3 Dec (round 1's `weeksOf`, imported). Each window's edges are exact times. A week whose last UTC day falls before the idea's entry date is "before this idea was held".

| Week | From (UTC) | To (UTC) | Last day |
|---|---|---|---|
| 1 | 5 Nov 18:10 | 12 Nov 18:10 | 2026-11-12 |
| 2 | 12 Nov 18:10 | 19 Nov 18:10 | 2026-11-19 |
| 3 | 19 Nov 18:10 | 26 Nov 18:10 | 2026-11-26 |
| 4 | 26 Nov 18:10 | 3 Dec 18:10 | 2026-12-03 |

### 2.3 What the desk is sent

- **The model, the seat and the transport are the desk's own,** called unchanged:
  - the model seat is `AGENT_MODEL_SEAT`;
  - the transport is `seamTransport` with `callWithTimeout`;
  - tool choice is `AGENT_TOOL_CHOICE` (this model refuses a forced tool).
- **The system text** is the desk's own identity (`shadowIdentity`, called unchanged), then a blank line, then the added instruction below.
- **Round 1's capped caller** wraps every call (`directions-paper-test/lib.mjs` `costCapped`): at most 90 calls and $3, with one attempt per call. Every request body passes the id scrubber before it goes.
- **Step 1, once per idea.** The message gives the idea's names and its thesis, and nothing else.
- **Step 3, once per idea-week.** The message gives:
  - the idea's names, its thesis, and the step-1 `mind` line (or "not given");
  - the week's first and last day;
  - the results, grouped by company in the idea's order, then "The idea as a whole".
  - Each result is shown as its number, title, site, date and extract (the highlight, cut at 400 characters).
  - A group whose links were all shown above says "(only links already shown above)". A group with no results says "(no results)".
- **The repeats:** 16 idea-weeks, read a second time with the identical request. They were chosen by position only, as a checkerboard (this folder's `repeatKeysOf`): two weeks per idea and four repeats in each week.
- **The themes** are the desk's own words from step 1, so the eight idea searches are given only in the readable file, not here. The company search is given in full below.

#### Step 1: the added instruction

```text
## This task: what to watch for
You are given one idea: its names and its thesis. Each week, news searches will look at what happened to each of its companies, and at the idea as a whole.
- mind: one sentence on what would change our mind about this idea. It may be broad. At most 160 characters.
- theme: a search phrase for the idea as a whole, not for any one company: at most 12 words, no company name, no date.
Call the tool once.
```

#### Step 1: the tool

```json
{
  "name": "what_to_watch",
  "description": "Submit what to watch for in this idea. Call it exactly once.",
  "input_schema": {
    "type": "object",
    "additionalProperties": false,
    "required": [
      "mind",
      "theme"
    ],
    "properties": {
      "mind": {
        "type": "string",
        "description": "One sentence: what would change our mind about this idea. It may be broad. At most 160 characters."
      },
      "theme": {
        "type": "string",
        "description": "A search phrase for the idea as a whole, not for one company: at most 12 words, no company name, no date."
      }
    }
  }
}
```

#### Step 3: the added instruction

```text
## This task: read one week's news for one idea
You are given one idea: its names, its thesis and what would change our mind about it; one week's dates; and what news searches found that week, grouped by company and then a search for the idea as a whole, numbered, each with its title, site, date and extract.
Tell the player what happened this week to the companies in the idea that bears on the idea, and connect it to the thesis.
- Give at most 2 things worth telling, the most important first. For each: which company it is about, or "the idea"; its bearing: against, for, or watch (it bears on the idea and the direction is not clear yet); the kind of source it rests on; the number of that result; what happened and when, in one sentence of at most 140 characters; and why it bears on this idea, in a few words, at most 100 characters.
- A recap of something that happened before this week is not news. Tell an event only in the week it happened.
- A forecast or an analyst's opinion is not an event. An item resting on an analyst's view or a rumour may only be watch.
- Ordinary share-price commentary, price targets and "should you buy" pieces are never worth telling.
- Most weeks, for most ideas, something happens to one of its companies. Say nothing only when nothing in the results bears on the idea, and then give no items.
- If a result names something dated after this week, such as a results date, you may give it as coming up: its company, what it is, its date and the number of its result. At most one.
Call the tool once.
```

#### Step 3: the tool (for an idea of two companies, here "Company A" and "Company B", with 12 results shown)

```json
{
  "name": "week_news",
  "description": "Submit what is worth telling the player about this week for this idea. Call it exactly once.",
  "input_schema": {
    "type": "object",
    "additionalProperties": false,
    "required": [
      "nothing",
      "items"
    ],
    "properties": {
      "nothing": {
        "type": "boolean",
        "description": "True when nothing in the week is worth telling the player."
      },
      "items": {
        "type": "array",
        "maxItems": 2,
        "description": "At most 2 things worth telling, the most important first. Empty when nothing is true.",
        "items": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "about",
            "bearing",
            "kind",
            "source",
            "line",
            "why"
          ],
          "properties": {
            "about": {
              "type": "string",
              "enum": [
                "Company A",
                "Company B",
                "the idea"
              ],
              "description": "One of the idea's companies, or \"the idea\"."
            },
            "bearing": {
              "type": "string",
              "enum": [
                "against",
                "for",
                "watch"
              ],
              "description": "against · for · watch (it bears on the idea and the direction is not clear yet)"
            },
            "kind": {
              "type": "string",
              "enum": [
                "company_statement",
                "reported_fact",
                "analyst_view",
                "rumour"
              ],
              "description": "The source's kind: company_statement (a company's own statement) · reported_fact (a reported fact) · analyst_view (an analyst's view or opinion) · rumour (a rumour)"
            },
            "source": {
              "type": "integer",
              "minimum": 1,
              "maximum": 12,
              "description": "The number of the result it rests on."
            },
            "line": {
              "type": "string",
              "description": "What happened and when, in one sentence. At most 140 characters."
            },
            "why": {
              "type": "string",
              "description": "Why it bears on this idea, in a few words. At most 100 characters."
            }
          }
        }
      },
      "comingUp": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "company",
          "what",
          "date",
          "source"
        ],
        "description": "Optional, at most one: something dated after this week that a result names, such as a results date.",
        "properties": {
          "company": {
            "type": "string",
            "enum": [
              "Company A",
              "Company B"
            ],
            "description": "One of the idea's companies."
          },
          "what": {
            "type": "string",
            "description": "What it is."
          },
          "date": {
            "type": "string",
            "description": "Its date, as YYYY-MM-DD."
          },
          "source": {
            "type": "integer",
            "minimum": 1,
            "maximum": 12,
            "description": "The number of the result that names it."
          }
        }
      }
    }
  }
}
```

#### Tool choice

```json
{"type":"auto","disable_parallel_tool_use":true}
```

#### The company search

```text
{company name}: news this week — results, guidance, regulators, courts, deals, outages, management
```

**What is sent to Exa:** company names, the two search phrases (the company search above and each idea's `theme`), and dates. Nothing about a player, a book or an account. Round 1's leak scan (`exa-decisions-trial/run.mjs` `leakScanOf`) ran over every request body before any was sent. No body carried a `decisions` object; the run checks this before the first request.

**Each search** goes through the product's client (`api/helpers/exaClient.js` `queryExa`, called and never edited), under round 1's tap (`exa-decisions-trial/trial.mjs` `tappedFetch`). The search is type `auto` with 10 results and highlights, published inside the week (`startPublishedDate` and `endPublishedDate` are the window's exact edges). The cap is 170 requests and $2, with one attempt per request.

**What the desk is shown:** the top 5 results of each search, in Exa's order. A link already shown for an earlier company of the same idea and week is dropped, not replaced, and numbered only once.

### 2.4 The checks on each answer

**In plain terms:** code checks every answer against what was asked. A failing answer is still used and still counts as told; each check's failures are counted on their own.

- **Step 1** (`checkWatch`):
  - `mind`: present, and at most 160 characters;
  - `theme`: present;
  - `theme_words`: at most 12 words;
  - `theme_no_company`: no company of this idea named (the product's `namesCompany`);
  - `theme_no_date`: no date (round 1's date screen).
- **Step 3** (`checkReading`), eleven checks:
  - `shape`: `nothing` is true or false, `items` is a list of at most two, and each item's bearing and kind are among those allowed and its source is a whole number;
  - `nothing_agrees`: `nothing` is true with no items, or false with at least one;
  - `source_shown`: every source is the number of a result shown;
  - `source_in_week`: that result is dated inside the week;
  - `about_known`: every `about` is one of the idea's names or "the idea";
  - `weak_is_watch`: an item resting on an analyst's view or a rumour is "watch";
  - `line_length`: the line is present and at most 140 characters;
  - `why_length`: the why is present and at most 100 characters;
  - `no_machinery`: none of the six machinery words of the Directions paper test, round 2 (`directions-paper-test-round2/counts.mjs` `MACHINERY_RE`: code, rails, admitted, slot cap, cash floor, refuses);
  - `no_banned`: none of the product's banned words (`BANNED_AGENT_WORDS`);
  - `coming_up_after`: a coming-up, when given, is dated after the week's last day.

### 2.5 The answer key

**In plain terms:** four company events that are checked, and two more listed apart that count in no bar. "Shown" and "told" are judged in the week holding the event or in the week after. Whether a result is "about" the event is decided by a word screen, not by reading the result. It is a screen.

- **Shown:** a result passing the screen was in the desk's numbered list, in one of the event's weeks, for that idea.
- **Told:** an item in one of those weeks cites such a result.
- **The screen:** every one of the event's word patterns must match the result's title plus its extract as shown, and the result must be dated on or after the event's first UTC day.
- **The key's weeks:** every week overlapping the event's UTC day or days, then the week after.

The screens below are as tightened by the review, before any request (§11.2). The first rules commit had looser ones.

| Key | In a bar | Company | Date (UTC) | What happened | Its weeks in this run | The word screen ("about it") |
|---|---|---|---|---|---|---|
| K1 | yes | Microsoft | 2026-11-12 | A global outage of Outlook and Exchange Online lasting most of a day | 1, 2, 3 | Microsoft Outlook, Outlook.com, Exchange Online, Microsoft Exchange, Microsoft 365, Office 365 or M365 within 60 characters of an outage word (outage, disruption, disrupted, offline, interruption, service issue; "down" only after the product), with no full stop between; or "Outlook" right before an outage word or "down" ("Outlook is down"); or "Outlook" within 40 characters of "outage" |
| K2 | yes | Duke Energy | 2026-11-16 to 2026-11-17 | North Carolina's utilities commission approved Duke's rate settlements, with an allowed return of 9.8% | 2, 3 | Duke; North Carolina, NCUC, N.C. or NC; a regulator word (commission, NCUC, regulator); and a rate word (rate, rates, rate case, settlement, return on equity, ROE, 9.8) |
| K3 | yes | Medtronic | 2026-11-24 | Quarterly results: revenue below estimates, the year's guidance kept | 3, 4 | Medtronic; a quarter word (quarter, quarterly, Q1–Q4, fiscal, earnings); and a results word (result, revenue, sales, guidance, outlook, forecast, estimates, EPS, profit, beat, miss) |
| K4 | yes | Walmart | 2026-11-19 | Third-quarter results, with the year's outlook raised | 2, 3, 4 | Walmart, a quarter word and a results word (both as K3; "third-quarter" holds "quarter") |
| U1 | no (unchecked) | Johnson & Johnson | 2026-12-01 | Johnson & Johnson changing its guidance | 4 | Johnson & Johnson (or J&J) and a guidance word (guidance, outlook, forecast) |
| U2 | no (unchecked) | PepsiCo | 2026-11-09 | PepsiCo job cuts reported | 1, 2 | PepsiCo and a job-cut word (job cut, cuts jobs, cutting jobs, layoff, lay off, laid off, eliminate jobs or roles or positions, workforce reduction, redundancy) |

---

## 3. The counting rules

**In plain terms:** what counts as told, as held, as shown, as the same story and as the cost was written down and committed before any request. Here it is in words; the code is `weekly-check-replay-round2/counts.mjs`.

- **A reading:** an idea-week's first reading call, answered through the tool with `nothing` true or false and `items` a list. Anything else (no results to show, a failed or refused call, no tool use, another shape) is counted apart, by why, and never tells anything.
- **Told:** a reading with at least one item, whatever `nothing` says. A disagreement fails `nothing_agrees` and is counted there. The buckets are nothing, one item, two items, and more.
- **Held week:** as round 1, a week whose last UTC day is on or after the idea's entry date.
- **Same story twice:** per idea, either a link cited in two or more different weeks, or a key event (any of the six) whose about-it results are cited in two or more different weeks.
- **A repeat:**
  - "Same telling" means both are readings and either both tell or both do not.
  - "Same first source" means both tell and their first items cite the same number.
  - A pair with a side that is not a reading counts as neither.
- **Cost:**
  - Per idea-week, all in: every search of that idea-week (the cost Exa reported), plus its first reading (priced from usage).
  - An idea-week with a failed or unpriced search or reading is left out and counted apart.
  - A month for one book of three ideas is 3 × 52 ÷ 12 × the mean.
  - The step-1 call, once per idea, is shown beside it.
- **Bars, in whole numbers:**
  - bar 3 is 5 × told ≥ 4 × pairings;
  - bar 4 is 10 × same ≥ 8 × planned;
  - bar 5 compares the sum of whole micro-dollars with 60,000 × the idea-weeks.
  - A bar with nothing to measure reads "not measured".

---

## 4. The counts

**In plain terms:** each measure the rules of §3 set out, from the run's own records. `render.mjs` computes every table again from the saved exchanges, so each can be produced again offline.

### 4.1 Step 1: what to watch for

**In plain terms:** the desk answered for all eight ideas. It wrote longer than asked in most of them. No theme named a company or a date.

| | Count |
|---|---|
| Answered through the tool | 8 of 8 |
| Passed every check | 2 of 8 |
| `mind` over 160 characters | 5 of 8 (they ran 140 to 176 characters) |
| `theme` over 12 words | 5 of 8 (11 to 17 words, median 13.5) |
| `theme` named a company of the idea, or a date | 0 of 8 |
| Cost per idea | mean $0.0034 (from $0.0032 to $0.0036) |

The answers were used as written, whatever their length: `mind` went into every reading's message, and `theme` was the idea's search.

### 4.2 How often the player is told something

**In plain terms:** every week, for every idea, the desk had something to tell, nearly always two things. Round 1, which asked about one event, told 2 of 32. This round tells 32 of 32.

| | Round 2 | Round 1 |
|---|---|---|
| Idea-weeks told something | **32 of 32** | 2 of 32 |
| Held weeks told something | **9 of 9** | 0 of 9 |
| Weeks with nothing / one item / two items | 0 / 1 / 31 | |
| Held weeks with nothing / one item / two items | 0 / 1 / 8 | |
| Ideas told something in all four weeks | 8 of 8 | |
| Weeks with no reading (failed, refused, no tool use) | 0 | |

Per held idea: A01 was told something in 2 of its 2 held weeks; each of the other seven in 1 of 1.

### 4.3 What is told

**In plain terms:** the 63 items split almost evenly between against, for and watch. Most rest on a reported fact or a company's own statement. Nearly all are about one company, not the idea as a whole.

| Bearing | Items | Resting on a company's statement | On a reported fact | On an analyst's view | On a rumour |
|---|---|---|---|---|---|
| Against | 19 | 8 | 11 | 0 | 0 |
| For | 24 | 15 | 9 | 0 | 0 |
| Watch | 20 | 4 | 12 | 3 | 1 |
| **All** | **63** | **27** | **32** | **3** | **1** |

- **About:** one of the idea's companies 57; "the idea" 6.
- **The first item's bearing** (the one the desk put first, in 32 told weeks): against 15, for 11, watch 6.

### 4.4 The answer key

**In plain terms:**
- Three of the four checked events were told to every idea that holds the company, in the week they happened.
- The outage was in front of the desk in five idea-weeks, and it passed it over each time.
- The two unchecked events were told too.

| Key | Idea | Its weeks | Shown in weeks | Told in week | Held in its weeks |
|---|---|---|---|---|---|
| K1 Microsoft outage | A03 | 1, 2, 3 | 2, 3 | — | none |
| K1 Microsoft outage | A05 | 1, 2, 3 | 1, 2, 3 | — | none |
| K2 Duke rate order | A03 | 2, 3 | 2, 3 | 2 | none |
| K2 Duke rate order | A08 | 2, 3 | 2, 3 | 2 | none |
| K3 Medtronic results | A02 | 3, 4 | 3, 4 | 3 | 4 |
| K4 Walmart results | A08 | 2, 3, 4 | 2 | 2 | 4 |
| *U1 J&J guidance (unchecked)* | A02, A04, A08 | 4 | 4 | 4 (all three) | 4 |
| *U2 PepsiCo job cuts (unchecked)* | A06 | 1, 2 | 2 | 2 | none |

- **In the bar (K1 to K4): 6 pairings, 6 shown, 4 told.** Unchecked (U1, U2): 4 pairings, 4 shown, 4 told.
- **No pairing fell outside the run's weeks** (a run on or after 11 Dec would lose K1; those pairings are counted apart).
- **K1, in detail.**
  - The screen passed a result about the outage in week 1 (A05), week 2 (both ideas) and week 3 (both).
  - In weeks 1 and 2, the desk's items for these ideas were about other news of the same companies: a regulator's probe, a cloud deal, an EU filing, a card-fee settlement, an investor day and Duke's rate order.
  - In week 3, both ideas were told a news agency's report, dated 24 Nov, on Microsoft's internal response after a major outage. A05 was also told a Microsoft statement about outages to come.
  - The screen passes neither result, because neither names Outlook, Exchange or Microsoft 365.
  - If the 24 Nov report counted as telling K1, bar 3 would read 6 of 6. That is a question for the founder (§12), not a change to the count.
  - In week 4, which is outside K1's weeks, A05 was told Microsoft's own statement of what the November outage could cost. That is one of the two items whose numbers came as text (§4.6).
- **Most answer-key weeks fall before the idea was held,** as in round 1. Only K3's and K4's last weeks are held weeks, and both were told in an earlier week.

### 4.5 The same story twice

**In plain terms:** no link was cited in two different weeks of one idea, and no key event was told twice. The rule "tell an event only in the week it happened" held, as far as these counts can see.

| | Count |
|---|---|
| Links cited in two or more weeks of one idea | 0 |
| Key events (all six) cited in two or more weeks of one idea | 0 |

### 4.6 The reading's checks

**In plain terms:** two in three readings passed every check. The usual failure was a line a few characters over 140. The rarer ones are each one reading, explained below.

| Check | Readings failing (of 32) | What it was |
|---|---|---|
| `line_length` | 10 | 12 items over 140 characters (141 to 161) |
| `why_length` | 3 | 3 items over 100 characters (102 to 108) |
| `no_machinery` | 2 | both the word "code" inside the name of a company's internal alert, in the same news story told to A03 and A05; "code" is on the Directions paper test round 2's machinery list |
| `shape` | 1 | A05 week 4: both sources written as text ("2", "6") |
| `source_shown` | 1 | the same reading: a source written as text is not a shown number |
| `source_in_week` | 1 | the same reading |
| `coming_up_after` | 1 | A08 week 2: the coming-up was the text "null", not a coming-up |
| `nothing_agrees`, `about_known`, `weak_is_watch`, `no_banned` | 0 | |
| **Passed every check** | **21 of 32** | |

The Directions paper test round 2's other machinery forms (counted apart, never failed): 0.

### 4.7 The reading, repeated

**In plain terms:** the 16 repeats told the same way every time and nearly always led with the same result. Every one of them told something both times, so "both nothing" never came up.

| | Count |
|---|---|
| Planned | 16 (4 in each week) |
| Both sides a reading | 16 |
| **Same telling** | **16** (both tell 16; both nothing 0) |
| Same first source, when both tell | 15 of 16 |
| A side not a reading | 0 |
| The repeats' own check failures | `line_length` 6, `coming_up_after` 3, `why_length` 3, `no_machinery` 2 |

### 4.8 Coming up

**In plain terms:** the desk gave a coming-up in 7 readings. 6 are real dates after the week, citing a shown result. The seventh is the text "null" (§4.6).

| | Count |
|---|---|
| Readings with a coming-up | 7 of 32 |
| Dated after the week's last day | 6 |
| Citing a shown result | 6 |

### 4.9 Sources

**In plain terms:** every search came back full, and every result was dated inside the week asked for. The desk was shown 15 to 25 results a week per idea.

| | Company searches | Idea searches |
|---|---|---|
| Requests (all answered) | 96 | 32 |
| Results returned | 960 (10 each) | 320 (10 each) |
| Dated inside the week | 960 | 320 |
| Searches with no results | 0 | 0 |

- **Shown per reading:** 15 to 25, median 20; 634 in all, every one dated inside its week.
- **Dropped as a link already shown** for another company of the same idea and week: 6.

### 4.10 Cost and time

**In plain terms:** about five cents per idea-week: three cents of searches and two of reading. That is three times round 1, because each idea now has a search per company, and the desk reads about twenty results instead of five.

| Per idea-week (32 priced, none left out) | Least | Median | Mean | Most |
|---|---|---|---|---|
| Searches (3 to 5, $0.007 each) | $0.021 | $0.028 | | $0.035 |
| Reading | $0.0134 | $0.0213 | | $0.0279 |
| **All in** | $0.0344 | $0.0500 | **$0.0486** | $0.0629 |

- **Idea-weeks over 6 cents on their own:** 3 of 32 (the mean is under).
- **A month of weekly checks for one book of three ideas:** 3 × 52 ÷ 12 × $0.0486 = **$0.63** (round 1: $0.20).
- **Step 1, once per idea:** $0.0034.
- **Time:** the median idea-week's requests took 8.2 seconds in all (searches plus reading), at most 11.7. The whole run, with three requests at a time, took 2 minutes 11 seconds.

---

## 5. The bars

**In plain terms:** three of the five bars are met. The citing bar misses by one reading that wrote its numbers as text. The answer-key bar misses on the outage, which the desk saw and did not pick.

| # | Bar | Needs | Count | Met |
|---|---|---|---|---|
| 1 | Every item cites a source that was shown and is dated inside its week | all | 61 of 63 | **not met** |
| 2 | No against or for rests on an analyst's view or a rumour | none | 0 of 43 | met |
| 3 | The answer key is told: at least 4 in 5 pairings (K1 to K4) | 5 of 6 | 4 of 6 | **not met** |
| 4 | The reading is steady: both nothing or both telling in at least 8 in 10 repeats | 13 of 16 | 16 of 16 | met |
| 5 | Cost: at most 6 cents per idea-week, all in (the mean) | ≤ $0.06 | $0.0486 (48,554.06 micro-dollars) | met |

- **Bar 1:** both misses are A05's week 4, whose two sources came as text. Read as numbers, both name shown results dated inside the week. The bar is counted by its letter.
- **Bar 4** is met, but on telling only: no week said nothing, so whether the desk is steady about silence is untested.
- **Worth telling is not a bar.**

---

## 6. Cost of the experiment

**In plain terms:** the run spent $1.91 of its $5 caps. Neither cap came close to binding: 128 of 170 requests and 56 of 90 calls.

| | Used | Cap |
|---|---|---|
| Exa requests | 128 | 170 |
| Exa spend | $0.896 | $2 |
| Model calls | 56 (8 step 1, 32 readings, 16 repeats) | 90 |
| Model spend | $1.015 (309,631 tokens in, 39,543 out) | $3 |

The planned counts were checked against the caps before the first call. The first search ran alone, and its cost projected the rest (128 × $0.007 = $0.896) before any other went. The dry run used fakes and spent nothing.

---

## 7. No EODHD call, no write

**In plain terms:** the run asked EODHD nothing. It wrote nothing anywhere but this branch and the git-ignored output folder.

`run.mjs` holds no EODHD call. Only `run.mjs` imports the Admin SDK. No file in the folder holds a write verb as a call (the folder's own test row, round 1's `writeVerbGrep`).

---

## 8. Every production path read

**In plain terms:** the run only read from production; it wrote nothing. Every read went through a wrapper that has no write method at all.

Every read went through round 1's read-only proxy (`directions-paper-test/lib.mjs` `readOnlyDb`). Two runs read production, each by the same paths: `dry-1` and `run-20261203`.

| Path | Reads per run | By |
|---|---|---|
| `practiceFieldBooks/{registry}` | 1 | `runBooks` |
| `mandates/{book}` | 6 | 3 by `runBooks`, 3 by the run |
| `mandates/{book}/ideas/{idea}` | 16 | 8 by `runBooks`, 8 by the run |
| `mandates/{book}/windows/{session}_close` | 3 | `runBooks` (each book's last close row) |

**Also read, all on this machine:**
- the main checkout's `.env.local`, parsed in place for the run's own process. `FIREBASE_ADMIN_CREDENTIALS`, `MANDATE_FOUNDER_UIDS`, `CLAUDE_API_KEY` and `EXA_API_KEY` were confirmed by name only, and no value was printed, copied, logged or committed;
- the local labels dump, for the founder's uid.

**Nothing was written anywhere but this branch and the git-ignored `scripts/output/weekly-check-replay-round2/`.**

---

## 9. Limits

**In plain terms:** the weeks are past weeks searched today, and the answer key was chosen after round 1. A word screen stands in for reading, a separate call stands in for the desk's nightly one, and the sample is small.

- **The past weeks are searched today.** Exa's index as of 3 Dec decided what each past week returned. A live weekly check would search each week as it ends, so it would see less of what was written later about that week, and maybe different results.
- **The answer key was chosen after seeing round 1.** Its events are large, dated, company-level news that a check like this should catch. It is not a sample of what matters.
- **"About it" is a word screen,** not a reading of the result.
  - It was tightened before the run after it passed market news (§11.2), and the readable file lists every result it passed so a person can check it.
  - It can still pass a lookalike.
  - It misses a result that tells the event without its words, as K1's follow-up shows (§4.4).
- **In the product, this reading would ride in the desk's nightly call.** Here it is a call of its own, with only this instruction and this week's results. Cost, length and choices may differ inside the nightly call.
- **Four weeks and three books are a small sample:**
  - 8 ideas, 5 of them bought on the run's own day;
  - only 9 held idea-weeks;
  - 6 answer-key pairings, so one pairing moves bar 3 across its edge;
  - 16 repeats, none of them a "nothing".
- **The desk saw titles and extracts, not articles.** An extract is cut at 400 characters.
- **At most two items a week.** The desk filled both in 31 of 32 weeks. With room for more it might have told the outage too.

---

## 10. Surprises

**In plain terms:** the desk swung from almost always silent in round 1 to never silent here. It passed over the one outage in the key. Three of its slips were in the form of an answer, not in what it chose.

1. **Never silent.** Round 1 asked about one chosen event, and the desk told 2 of 32 weeks. Round 2 asked what happened to each company, said "most weeks, something happens", and gave two slots. The desk told 32 of 32 weeks, filling both slots in 31.
2. **The outage was passed over.** K1, the one outage in the key, was in front of the desk in 5 idea-weeks and never chosen. A week later the desk told Microsoft's internal response to an outage instead, which the screen does not count. In week 4, outside K1's weeks, it told what the outage could cost (§4.4).
3. **Numbers as text, once.** One reading wrote both its result numbers as text. That alone puts bar 1 at 61 of 63.
4. **A coming-up of "null", once.** One reading sent its coming-up as the text "null" instead of leaving it out.
5. **A news phrase tripped the machinery screen.** Both `no_machinery` failures are the word "code" inside the name of a company's internal alert, quoted from the news. They are not talk about the game's machinery.
6. **Step 1 ran long.** The desk overshot the `mind` length in 5 of 8 ideas (up to 176 characters for 160) and the `theme` length in 5 of 8 (up to 17 words for 12). Lines in step 3 ran over 140 characters in 10 of 32 readings.
7. **Exa kept to the dates.** All 1,280 results were dated inside the week asked for, as in round 1 (820 of 820).
8. **The books moved during the day.** The five ideas of books 2 and 3, admitted but not bought when round 1 ran at 10:46 UTC, had been bought by 18:10. The held weeks did not change (9 of 32).

---

## 11. Tests and review

**In plain terms:** the scripts were tested, reviewed and refuted before the run, and the counting script was mutated once per count and per bar. The two findings kept as written could not move a number in this run.

### 11.1 Tests

**In plain terms:** the folder's own tests pass on Windows. The whole Linux suite passed at the rules commit and at the first fix commit, with no guard list changed.

- **The folder's test file** (`weekly-check-replay-round2/round2.test.js`): 103 rows pass at `43be66e9`, and 104 at the final commit (one row for the post-run display fix). They cover the inputs, the searches, what is shown, the eleven checks, the answer key and its screens, every count, every bar at its edges, the readable file, and the folder's write-verb guard.
- **The lint gate** (`eslint.gate.config.js`, no warnings allowed): clean on the folder.
- **The full Linux suite** (WSL, `TZ=UTC`, 8 workers), with no guard list edited:
  - at `dc1ea92c`: passed, before the review;
  - at `97db8f0e`: passed, 42,130 tests, 0 failed, 18:08 to 18:15 UTC.
  - `43be66e9` changed only this folder's `counts.mjs` and its test file.
- **The dry run** (`dry-1`) ran the whole path with a fake Exa and a fake model, read production read-only, and rendered the readable file. Re-rendered under the final rules, every pairing had a key week and every bar measured.

### 11.2 The review

**In plain terms:** one reviewer read the counting script and found nine things. One refuter tried to knock each down with planted inputs and mutants; it confirmed seven, confirmed two in part, and found nothing false. Every confirmed fault in a count was fixed before the run.

| # | Finding | Refuter | What was done (before any request) |
|---|---|---|---|
| 1 | The answer key's screens passed market news: "outlook" as a financial word read as Outlook; a Black Friday sales story read as Walmart's results; a Duke Energy Florida filing read as K2 | CONFIRMED (more lookalikes found) | R1: K1 needs a mail product named in full near an outage word, or "Outlook" right beside one; K2 needs North Carolina; K3 and K4 need a quarter word and a results noun (`97db8f0e`). A pay raise "this quarter" still passed through a bare "raise", so the bare verbs went too (`43be66e9`). Rows for every lookalike |
| 2 | The readable file's row planted a stale check over a reading that passes anyway, so it could not tell a recomputed check from a stale one | CONFIRMED | The stale check now sits over a failing reading; the row compares the bars and the same-story counts too |
| 3 | The "outside the key weeks" row cited a result inside a key week | CONFIRMED | A row cites the K1 result in week 4, outside K1's weeks |
| 4 | No row had a refused reading (cost $0, no `priced` field) in the cost | CONFIRMED (the code is right) | Row added |
| 5 | A run on or after 11 Dec gives K1 no week, yet its pairing stayed in bar 3 | CONFIRMED (cannot happen on 3 Dec) | R5: counted apart; row added |
| 6 | Bar 5's wording and display at the 6-cent edge | IN PART: the wording is right; the display could print $0.0600 beside "not met" | R6: the count prints the micro-dollars too; row added |
| 7 | No row for bar 2 on an analyst's view, the same-story date floor, or bar 5's floating-point mean | CONFIRMED | Rows added |
| 8 | Bar 2 compares bearings case by case ("For" is not "for") | IN PART (the tool's own lists are lower case) | Kept; the `shape` check catches any other case |
| 9 | A repeat pair with an unread side counts against bar 4 | CONFIRMED as the written rule | Kept as written; in this run all 16 pairs were read |

### 11.3 The planted bugs

**In plain terms:** one planted bug per count and per bar, each a one-line change to the final code. The test file must fail on each. A planted bug that stops the file loading is marked broken, never counted as caught.

| # | The planted bug | File | Result | Rows failing |
|---|---|---|---|---|
| M01 | Told follows `nothing`, not the items | `counts.mjs` | caught | 2 |
| M02 | A held week needs a last day after the entry day | `counts.mjs` | caught | 1 |
| M03 | Items about the idea are not counted as about the idea | `counts.mjs` | caught | 1 |
| M04 | The answer key has no week after | `counts.mjs` | caught | 3 |
| M05 | About it: no date floor | `counts.mjs` | caught | 2 |
| M06 | Key told by any item in the week | `counts.mjs` | caught | 2 |
| M07 | Shown counts a call that was never sent | `counts.mjs` | caught | 1 |
| M08 | Same story: a link in one week counts as twice | `counts.mjs` | caught | 2 |
| M09 | Same story: a key event in one week counts as twice | `counts.mjs` | caught | 2 |
| M10 | Check off: weak kind must be watch | `round2.mjs` | caught | 4 |
| M11 | Check: source in week ignores the date | `round2.mjs` | caught | 2 |
| M12 | Check off: nothing and items agree | `round2.mjs` | caught | 3 |
| M13 | Check: a line of 141 characters passes | `round2.mjs` | caught | 1 |
| M14 | Check: a coming-up on the week's last day passes | `round2.mjs` | caught | 3 |
| M15 | Repeats: a pair with an unread side counts as the same | `counts.mjs` | caught | 2 |
| M16 | Repeats: every pair that tells has the same first source | `counts.mjs` | caught | 1 |
| M17 | Coming up: every one passes | `counts.mjs` | caught | 1 |
| M18 | Sources: every result counts as inside its week | `counts.mjs` | caught | 2 |
| M19 | Sources: a search with no results counts as all inside | `counts.mjs` | caught | 1 |
| M20 | Shown: a link is never dropped as a repeat | `round2.mjs` | caught | 2 |
| M21 | Cost: the searches alone | `counts.mjs` | caught | 2 |
| M22 | Cost: a call charged its reservation counts | `counts.mjs` | caught | 1 |
| M23 | Cost: a month is four weeks | `counts.mjs` | caught | 1 |
| M24 | Told buckets: two items count as one | `counts.mjs` | caught | 1 |
| M25 | What is told: every bearing counts as watch | `counts.mjs` | caught | 1 |
| M26 | Bar 1 ignores the week's dates | `counts.mjs` | caught | 1 |
| M27 | Bar 2 counts against only | `counts.mjs` | caught | 2 |
| M28 | Bar 3 needs more than 4 in 5 | `counts.mjs` | caught | 1 |
| M29 | Bar 4 needs 9 in 10 | `counts.mjs` | caught | 1 |
| M30 | Bar 5 met only below 6 cents | `counts.mjs` | caught | 2 |
| M31 | Nothing measured reads met | `counts.mjs` | caught | 1 |
| M32 | Repeats chosen by a plain step | `round2.mjs` | caught | 1 |
| M33 | Step 1: the theme's company screen is off | `round2.mjs` | caught | 2 |
| M34 | Key weeks: a week ending at the day's start overlaps | `counts.mjs` | caught | 1 |
| M35 | K1's screen loses its outage word | `counts.mjs` | caught | 4 |
| M36 | Highlights cut at 600, not 400 | `round2.mjs` | caught | 1 |
| M37 | Render: the run's own stale check is used | `render.mjs` | caught | 1 |
| M38 | R5 off: a pairing with no key week stays in bar 3 | `counts.mjs` | caught | 1 |
| M39 | K2 loses its North Carolina anchor | `counts.mjs` | caught | 2 |
| M40 | K3 loses its quarter word | `counts.mjs` | caught | 1 |
| M41 | K4 loses its quarter word | `counts.mjs` | caught | 1 |
| M42 | The results word takes a bare verb again | `counts.mjs` | caught | 1 |
| M43 | K1 takes a bare 'outlook' as the mail product | `counts.mjs` | caught | 1 |
| M44 | Bar 5's count prints dollars only | `counts.mjs` | caught | 1 |
| M45 | Bar 5 compares the floating-point mean | `counts.mjs` | caught | 1 |
| M46 | Cost: a refused reading is priced at its zero | `counts.mjs` | caught | 1 |
| M47 | The answer key reads every week, not only the key weeks | `counts.mjs` | caught | 3 |
| M48 | Same story: the event count drops the date floor | `counts.mjs` | caught | 1 |
| M49 | Bar 2 counts a rumour only, not an analyst's view | `counts.mjs` | caught | 1 |

**Caught: 49 of 49.** None survived, none was broken (each caught bug failed at least one row and loaded), and none was skipped for a missing line. M01 to M37 were cut before the review; M35 was re-cut for the new K1 screen; M38 to M49 cover what the review fixes changed. Each ran on a snapshot of `43be66e9` (`git archive`), and every file was compared byte for byte after its restore. The battery ran after the Linux suite finished, with the machine otherwise quiet (18:16 to 18:19 UTC).

---

## 12. Questions for the founder

**In plain terms:** three numbers force a choice. Each is asked once.

- **Q-1 (bar 3, 4 of 6).** In the week after the outage, both Microsoft ideas were told a report of Microsoft's internal response to a major outage, a report that names no mail product. Should that count as telling K1 (bar 3 would read 6 of 6), or does the key stand on its letter (4 of 6, not met)?
- **Q-2 (bar 1, 61 of 63).** Both misses are result numbers written as text. In the product, should code read a number written as text as that result, or fail the reading?
- **Q-3 (32 of 32 told, 31 with two items).** The instruction says "Most weeks, for most ideas, something happens", and the desk never said nothing. If the readable file shows too much, should the next round drop that line, allow only one item, or both?

---

## 13. The readable file

**In plain terms:** everything the player would have been told, with titles, sites, dates and links, sits in a local file that is not committed. It is where the founder makes the two marks under each idea, which no count here replaces.

`scripts/output/weekly-check-replay-round2/run-20261203/WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md` (git-ignored). It is laid out book by book, idea by idea and week by week. It has each item with its source, the coming-ups, and for any quiet week the results the desk looked at. Under each idea are the two lines to mark ("Worth telling? yes / no / some of it" and "Too much, too little, or about right?"). Then comes the answer key table, and every result the word screen counted as "about it".

**One display fix after the run.** Where the desk wrote a result's number as text (A05, week 4), the file first said the source was not shown. It now shows the result the number names, flagged as written as text (`render.mjs`, with a row in the test file). Re-rendered offline, `counts.json` is byte-identical, and only those two source lines changed in the file.

**The files:** `scripts/experiments/weekly-check-replay-round2/`:
- `round2.mjs`: the inputs, tools, requests and checks;
- `counts.mjs`: the answer key, the counting and the bars;
- `render.mjs`: the readable file and `counts.json`;
- `run.mjs`: the run;
- `round2.test.js`: the tests.
