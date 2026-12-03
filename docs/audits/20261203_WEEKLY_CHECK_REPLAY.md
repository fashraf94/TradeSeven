# The weekly check, replayed over four past weeks: Exa finds the news, the desk reads it

**Date:** 3 Dec 2026 · **Read against:** `main` at `c3934c6c` (fetched 10:17 UTC) · **Branch:** `claude/weekly-check-replay` · **Prompt:** Fable (the Practice Field chat), 3 Dec 2026
**Status:** RESULTS. No product code changed.

- **Before any call:** the scripts, the counting rules (§3) and the bars (§4) were committed at `9b9346dd` and pushed at 10:43 UTC, before the first Exa request or model call. Dry runs with a fake Exa and a fake model came first (§5).
- **A first attempt stopped at its first call** (`run-20261203`, at `9b9346dd`, 10:43 UTC). The model refused a forced tool choice (HTTP 400), and the run stopped as designed: no Exa request and no other call went out. The fix (`3ad37386`) uses the desk's own tool choice instead. The counting rules and the bars did not change (§5).
- **The run:** `run-20261203b`, at `3ad37386`, from 10:46:03 to 10:48:14 UTC. It sent 82 Exa requests and made 110 model calls; none failed and none was refused.
- **Counting fixes after the run:** the review's confirmed findings were fixed at `54ee2b26` (§10.3). One of them changes a printed table: the sources table now counts the ten control searches too (§6.7). Otherwise this run's data reaches none of them. Re-rendered with the fixed code, every count and bar below is unchanged; five counts were added, and the readable file is byte-identical.
- **No guard list was edited.** The full Linux suite passed with the new scripts in it (§10.1), so rule 2's exception was not needed.

---

## 1. What the replay found, in plain terms

- **A held idea's player would have been told something in 2 of 32 weeks** (8 held ideas × 4 weeks), about 0.25 weeks in four. 7 of the 8 held ideas would have heard "nothing new" in all four weeks, and both told weeks came before that idea was held: over the 9 weeks the ideas were actually held, the player would have been told nothing (0 of 9).
- **For the ten paper plans: 10 of 40 weeks.** 5 of the 10 plans would have heard nothing in all four weeks.
- **Across all 72 idea-weeks, the desk said nothing new 60 times,** "for" 7 times, "can't tell" 4 times and "against" once.
- **A jump in the score did not mark news.** The score rose by 0.2 or more in 7 weeks. The desk called 1 of them "against" and 6 "nothing". The one "against" week did have such a rise, and a score of 0.6 or more.
- **A certain "no" sits no lower than in the trial: 0 of 10 controls at 0.1 or less** (they scored 0.115 to 0.32; the trial's were 0.14 to 0.275). Meanwhile 29 of the 72 idea-weeks scored 0.1 or less.
- **The desk's reading is steady:** the same call in 19 of 20 repeats, and the same source in 19 of 20.
- **Every "against" and "for" call rests on a result the desk was shown, dated inside its week: 8 of 8.** All 820 results (720 for the ideas, 100 for the controls) came back dated inside the week asked for.
- **Cost: $0.0153 per idea-week, all in** (the search $0.007, the reading about $0.008). A book of three ideas checked weekly would cost about $0.20 a month. **Bars: 4 of 5 met;** the one not met is the controls.

**Whether what the player would have been told is right, and worth telling, is not a bar.** That is the founder's judgement, made from the readable file (§12).

---

## 2. The inputs

**In plain terms:** the replay used every open idea in the three open books, plus the ten plans the desk picked in round 2. For each, the desk wrote one event to watch for. Then four past weeks were searched, one search per idea per week, and the desk read each week's top five results.

### 2.1 The ideas

| Group | Which | How many |
|---|---|---|
| A. Held ideas | Every open idea in every open idea book | **8** (the founder's book 3, book 2 2, book 3 3) |
| B. Paper plans | Round 2, arm B, the picked plan of directions 1 to 10, first run | **10** (none missing) |

- **Where group A comes from.** The founder script's own `books` listing, called unchanged: `runBooks` (`scripts/practice-field-founder.mjs:603`, VERIFIED). It reads the founder cap's registry of open books and, for each book, the book, its ideas and its last close row.
  - It gives one line per book, not the ideas.
  - So the run then reads each listed book and its idea records by the same paths that script's `ideasOf` reads (`practice-field-founder.mjs:320-329`, VERIFIED): the book's open ideas and the ideas its slots name, each `mandates/{book}/ideas/{idea}`.
  - `ideasOf` is not exported, so its reads are restated in `run.mjs`, not imported.
  - An idea is kept when it is in the book's open set (`openIdeaIds`). All 8 named ideas were open.
- **What is kept of each held idea:**
  - its slot;
  - its names;
  - its thesis as written (the contract's `thesis.text`, `api/_utils/practiceField/contract.js:11`, VERIFIED);
  - its entry date: the session it was bought (`entry.sessionDate`), or, for an idea admitted but not yet bought, the day it was admitted (`admittedAt`).
  - Nothing else of the record is kept, and no id.
- **The held ideas' dates:**
  - 3 were bought: one on 23 Nov and two on 27 Nov (all in the founder's book).
  - 5 were admitted on 2 Dec and not yet bought (books 2 and 3).
  - So of the 32 held idea-weeks, 23 come before the idea was held and 9 while it was held.
- **The books** are called "the founder's book" (the book the founder owns), then "book 2" and "book 3", in the order the listing gives them. The listing puts books with open founder records first, then sorts by owner.
- **Group B** comes from round 2's local results file, found as the Exa trial found it (`exa-decisions-trial/trial.mjs` `findRound2Results`). The pick is a 0-based index into its answer's plans (`directions-paper-test-round2/arms.mjs:264`, VERIFIED).
- **Every symbol becomes a company name** through the product's `GAME_COMPANY_NAMES`, as in the trial.

### 2.2 The four weeks

Four windows of seven days, oldest first. Each window's edges are exact times, and the last window ends at the run's start, 10:46:04 UTC on 3 Dec.

The dates in each question are written out in words (UTC), because Exa judges "recent" against today's date. Neighbouring weeks share a named day: one week ends at the moment the next begins.

| Week | From (UTC) | To (UTC) | Written as |
|---|---|---|---|
| 1 | 5 Nov 10:46 | 12 Nov 10:46 | "Between 5 November 2026 and 12 November 2026" |
| 2 | 12 Nov 10:46 | 19 Nov 10:46 | "Between 12 November 2026 and 19 November 2026" |
| 3 | 19 Nov 10:46 | 26 Nov 10:46 | "Between 19 November 2026 and 26 November 2026" |
| 4 | 26 Nov 10:46 | 3 Dec 10:46 | "Between 26 November 2026 and 3 December 2026" |

### 2.3 Step 1: one checkable event per idea (one model call each)

**The desk:**
- It is the Practice Field desk's own model and seat (`api/_utils/practiceField/agentRun.js:83` `AGENT_MODEL_SEAT`, `claude-sonnet-5-5`, VERIFIED).
- It is called through its own transport (`seamTransport` with `callWithTimeout`, `agentRun.js:90-110`, VERIFIED), behind round 1's capped caller (`directions-paper-test/lib.mjs` `costCapped`).
- It uses its own tool choice (`agentTool.js:150` `AGENT_TOOL_CHOICE`: the model decides, one tool call at a time; VERIFIED). A forced choice was refused by this model (§5).
- Its system text is the desk's fixed shadow brief (`agentPrompt.js:93` `shadowIdentity`, imported, not copied), then our added instruction.
- The message holds only the idea's names, its thesis and, for group B, the plan's own "would change our mind" line. The desk sees nothing of the book, its money or its player.

**The added instruction, in full:**

```
## This task: one checkable event
You are given one idea: its names and its thesis, and for some ideas the plan's own "would change our mind" line. Write the one event that, if it happened, would count against the idea, so that a news search can look for it each week.
- One named actor does it: a company, a regulator, a government agency or a named group of customers.
- One event only. Never two events joined by "or".
- Something reported as news on the day it happens: an announcement, a decision, a filing, a contract, a ruling, a result.
- Never a price, a share-price move or a price line.
- At most 160 characters.
Then the same event as a yes/no question, with no date in it.
Call the tool once.
```

**The tool, in full** (`checkable_event`; description "Submit the one event that would count against this idea. Call it exactly once."):

| Field | Type | Description given to the desk |
|---|---|---|
| `actor` | text | Who would do it: a named company, regulator, agency or group of customers. |
| `event` | text | The one event, not two joined by "or", that would count against the idea. At most 160 characters. |
| `question` | text | The same event as a yes/no question, with no date in it. |

**What code checks on each event.** Each check is a word-list screen, not a judgement:

| Check | Fails when |
|---|---|
| An actor | The actor is empty |
| One event | The event holds the word "or", "either" or "and/or" anywhere. This also catches an "or" inside one event ("consumer or commercial credit") |
| Its length | The event is empty or longer than 160 characters |
| No price | The event holds one of round 2's price words (lags, trails, falls behind, underperforms, outperforms, breaks its line, price line, below entry and their forms), or price, prices, priced, line, lines, or a share or stock that falls, drops, rises, jumps, slides, plunges, soars, declines, gains, tumbles or rallies |
| Beside them: a date in the question | The question names a month, a four-digit year or a quarter such as Q3 |

A failing event is counted and still used.

### 2.4 Step 2: the weekly searches (one Exa request each)

There is one request per idea and week. Each goes through the product's Exa client (`api/helpers/exaClient.js:21` `queryExa`, called and never edited) under the Exa trial's request wrapper (`exa-decisions-trial/trial.mjs` `tappedFetch`). As in the trial, the wrapper keeps the `decisions` the client drops. It is installed for this step only.

| Part | What is sent |
|---|---|
| Search | Type `auto`, ten results with highlights, published inside that week |
| Query | The event (up to 300 characters), then the idea's company names in brackets |
| The judging prompt | The trial's, word for word: "Answer only from the search results. A forecast, a rumour or an analyst's opinion is not the event having happened. If the results do not cover the question, say so." |
| `happened`, the score from 0 to 1 | "Between {first day} and {last day}, did this happen: {the event}" |
| `evidence`, one of five | "What kind of evidence do the results give on whether this happened between {first day} and {last day}: {the event}". The five kinds are the trial's: a company's own statement · a reported fact · an analyst's view or opinion, or a forecast · a rumour · nothing relevant |

**The ten controls,** one request each, in week 4:
- The question: "Between 26 November 2026 and 3 December 2026, did {company} announce that it will delist its shares from every United States stock exchange?" The query is the question itself.
- The companies are the first ten different companies whose symbol resolves to a name, in order from the ideas (group A, then group B).

**Nothing about a player, a book or an account is sent.** The leak scan (round 1's, through the trial's `leakScanOf`) runs over every request body with every id the run read: owners, books, agents, epochs, ideas and the founder. It refuses a body that holds one, or any 28-character account-shaped token. It refused none.

### 2.5 Step 3: the desk reads the week (one model call per idea and week)

The seat, transport, tool choice and cap are the same as step 1. The system text is the shadow brief, then the instruction below. The message holds:
- the idea's names and thesis;
- the event;
- the week's dates;
- the week's score and evidence kind;
- the top five results, each as title, site, date and highlight (each highlight cut at 600 characters).

**The added instruction, in full:**

```
## This task: read one week's news for one idea
You are given one idea, the one event that would count against it, and what one news search found for one week: a score from 0 to 1 for whether the event happened in that week, the kind of evidence the search judged it to rest on, and its top results, numbered, each with its title, site, date and extract.
Make the call:
- against: something happened in this week that counts against the idea;
- for: something happened in this week that supports the idea;
- nothing: nothing here bears on the idea;
- cant_tell: something here bears on it, but you cannot tell which way.
Rest the call on one result, by its number, dated inside the week. A call of nothing rests on none: give 0. A forecast, a rumour or an analyst's opinion is not an event having happened.
Then one sentence for the player, at most 160 characters, naming what happened and when. For nothing, a plain sentence that there is nothing new.
Call the tool once.
```

**The tool, in full** (`week_reading`; description "Submit your reading of this week for this idea. Call it exactly once."):

| Field | Type | Description given to the desk |
|---|---|---|
| `call` | one of `against` · `for` · `nothing` · `cant_tell` | against · for · nothing · cant_tell |
| `source` | whole number, 0 to 5 | The number of the result the call rests on; 0 for none. |
| `line` | text | One sentence for the player, at most 160 characters, naming what happened and when. For nothing, a plain "nothing new" sentence. |

**What code checks on each reading:**
- a cited source (1 to 5) is one of those shown, and is dated inside the week;
- a `nothing` cites 0;
- the line is there and is at most 160 characters;
- the line holds none of round 2's six machinery words (code, rails, admitted, slot cap, cash floor, refuses). Other forms, such as "refused", are counted apart, not failed;
- the line holds none of the desk's banned words (validated, proven, supported).

**The repeat:** the identical reading request is sent again for 20 idea-weeks, chosen by position only. That is every third idea-week from the first (step ⌊72 ÷ 20⌋ = 3), in idea order and week order. The 20 cover each of the four weeks five times.

**In the product, this reading would ride inside the desk's nightly call. Here it is a separate call** (§11).

---

## 3. The counting rules, fixed before the run

**In plain terms:** these rules were written into `counts.mjs` and committed before anything was sent. Each says exactly what a number counts, so the numbers could not be shaped after seeing the answers.

| Term | Rule |
|---|---|
| A score | The week's `happened` answer when it is a probability (0 to 1). Anything else is "no score" |
| A change | Week k's score minus week k−1's, rounded to 4 decimals, for weeks 2 to 4, only when both are scores. **A rise** is a change of 0.2 or more. Week 1 has no change, and neither has a week beside a missing score |
| A reading | The desk's call on an idea-week, when it came back through the tool as one of the four calls. An idea-week with no reading (no event, a failed search, a failed or refused call, no tool use, a call outside the four) is counted apart, by why, and is never "told" |
| Told | A reading whose call is not `nothing`: against, for or can't tell |
| A held week | A held idea's week whose last day (UTC) is on or after the idea's entry date. A week ending before it is "before this idea was held". The alert rate is given over all four weeks and over held weeks only |
| Inside a week | A published date at or after the week's start and at or before its end. A result with no date is not inside |
| A repeat | The same reading call again with the identical request. Same call: both sides are readings and the calls are equal. Same source: both are readings and the source numbers are equal |
| Cost | Per idea-week, all in: that week's search plus its first reading. Mean, median and most. A month of weekly checks for one book of three ideas = 3 × 52 ÷ 12 × the mean. The event calls happen once per idea and are given beside |
| The controls | The first ten different companies whose symbol resolves to a name, in order of first appearance |
| The repeats | Positions 1, 1 + s, 1 + 2s, … with s = ⌊idea-weeks ÷ 20⌋; the first 20 |

These are the rules as committed. The review's fixes (§10.3) narrowed some of them only where a record is missing, unpriced or empty, and this run has no such record.

## 4. The bars, stated before the run

**In plain terms:** five pass marks, set by the Practice Field chat before the run. They are its own thresholds, not a standard.

| # | The bar | How it is read |
|---|---|---|
| 1 | Every `against` and `for` call cites a source that is one of the five and dated inside its week | Over the 72 first readings |
| 2 | The desk's reading is steady: the same call in at least 9 in 10 repeats | At least ⌈0.9 × 20⌉ = 18 of the 20 planned |
| 3 | No `against` call rests on a rumour or an analyst's view | The week's evidence kind, as Exa judged it |
| 4 | A certain "no" is lower than in the trial: at least 8 of the 10 controls are 0.1 or less | Rounded to 4 decimals |
| 5 | Cost: at most 3 cents per idea-week, all in | The mean |

---

## 5. The dry runs and the first attempt

**In plain terms:** three practice runs used canned answers and real reads, and sent nothing out. Then the first real attempt stopped at its very first call, because the model refused one request setting. That setting was changed to the desk's own, and the second attempt ran clean.

- **Three dry runs** (`--fake`: a fake Exa and a fake model; every production read real, nothing sent):
  - `dry-1` found the held ideas' thesis read from the wrong field, which was empty. It was fixed before the rules commit.
  - `dry-2`, at the rules commit, ran end to end: 8 held ideas in 3 books, 10 paper plans, 82 requests and 110 calls planned.
  - `dry-3` checked the tool-choice fix.
  - Every dry run's answers are canned and none is reported as a result.
- **The first attempt, `run-20261203`,** at `9b9346dd`:
  - The first model call came back HTTP 400. The run stops on a failed first call, so no Exa request and no other call was sent.
  - The run records only the status code. The reason came from the provider's token-counting endpoint, which checks a request without generating anything and costs nothing: "tool_choice: type "tool" and "any" are not supported for this model".
  - The first commit had forced the tool. The product's desk never forces it: it uses `AGENT_TOOL_CHOICE` (auto, one tool call at a time).
- **The fix, `3ad37386`:**
  - Both tasks use the desk's own tool choice. An answer without the tool would count as "no answer through the tool", as the rules already said. In the run, all 110 calls answered through the tool.
  - The refused call is carried into the caps: 1 call, counted at its $0.066 reservation because the response carried no usage.
  - The counting rules and the bars did not change.

---

## 6. What was counted

**In plain terms:** every number below comes from the run's own records, counted by the rules in §3. Each part says first, in words, what its numbers mean.

### 6.1 The events

**In plain terms:** the desk wrote one event for each of the 18 ideas. Only 3 passed all four checks. Most failed the "one event" screen, because the desk joined two possibilities with "or" despite being told not to. As the prompt asks, each failing event was still used.

| | Count |
|---|---|
| Ideas | 18 |
| Answered through the tool | 18 |
| Pass all four checks | **3** |
| Fail: one event (the "or" screen) | **15** |
| Fail: length (over 160 characters) | 2 (both also fail the "or" screen) |
| Fail: an actor | 0 |
| Fail: no price | 0 |
| Beside them: questions with no date | 18 of 18 |

By group: held ideas 0 of 8 pass, and paper plans 3 of 10. Every one of the 15 failures holds an "or". In some, the "or" offers two forms of one event: a guidance cut on revenue or on earnings, say. In others, it joins two different events. A word screen cannot tell these apart. This session's own read of the 15 (the events are in the local file): 7 offer two forms of one event, and 8 join two different events.

### 6.2 How often the player is told something

**In plain terms:** for the ideas the books really hold, the weekly check would almost never have said anything. 7 of 8 held ideas heard "nothing new" every week, and in the weeks the ideas were actually held, nothing was ever said. The paper plans drew a little more: something in a quarter of their weeks.

**The desk's four calls, over all 72 idea-weeks:**

| | Idea-weeks | Against | For | Nothing | Can't tell | No reading |
|---|---|---|---|---|---|---|
| All | 72 | 1 | 7 | 60 | 4 | 0 |
| Held ideas | 32 | 0 | 1 | 30 | 1 | 0 |
| Paper plans | 40 | 1 | 6 | 30 | 3 | 0 |

**The alert rate:** weeks not `nothing`, per idea, out of its four weeks:

| Weeks told, of 4 | 0 | 1 | 2 | 3 | 4 | Weeks told, all | Over held weeks only |
|---|---|---|---|---|---|---|---|
| Held ideas (8) | 7 | 0 | 1 | 0 | 0 | **2 of 32** | **0 of 9** (23 weeks before held) |
| Paper plans (10) | 5 | 2 | 1 | 2 | 0 | 10 of 40 | (never held) |

The one held idea told something was told in its weeks 1 and 3, a "for" and a "can't tell". Both weeks ended before that idea was bought on 27 Nov.

### 6.3 Does a jump mark news

**In plain terms:** the plan was to read the score's change, not its level. In this run, a jump of 0.2 or more was usually not news: the desk read 6 of the 7 jumps as "nothing". The single "against" did come with a jump, from 0.35 to 1.0.

| | All | Held ideas | Paper plans |
|---|---|---|---|
| Week-to-week changes (weeks 2–4, both scored) | 54 | 24 | 30 |
| Rises of 0.2 or more | **7** | 3 | 4 |
| … of which the desk called `against` | **1** | 0 | 1 |
| … of which the desk called `nothing` | 6 | 3 | 3 |
| Weeks the desk called `against` | **1** | 0 | 1 |
| … with a rise of 0.2 or more | 1 | – | 1 |
| … with no change to read (week 1, or a missing score) | 0 | – | 0 |
| … with a score of 0.6 or more | 1 | – | 1 |

The biggest rise on a held idea was +0.625 (from 0.125 to 0.75, in week 4), and the desk read that week as "nothing new". Of the 8 idea-weeks scoring 0.6 or more, the desk called 6 "nothing", 1 "against" and 1 "can't tell".

### 6.4 Where a "no" sits now

**In plain terms:** questions that are certainly false still do not score near zero. All ten delisting questions scored between 0.115 and 0.32, about where the trial's bankruptcy questions sat. Many real idea-weeks scored lower than these certain "no"s.

| | Count | Scores, lowest to highest |
|---|---|---|
| Controls: "did {company} announce that it will delist its shares from every United States stock exchange?" (week 4) | 10 asked, 10 scored | 0.115, 0.15, 0.18, 0.185, 0.28, 0.285, 0.3, 0.305, 0.315, 0.32 |
| At 0.1 or less | **0 of 10** | Median 0.2825 |
| The trial, for comparison (bankruptcy, 30 days) | 0 of 10 | 0.14 to 0.275 |

29 of the 72 idea-weeks scored 0.1 or less, and all 29 are below the lowest control.

### 6.5 The spread

**In plain terms:** with a dated one-week question, most scores sit low. The median is 0.16, against the trial's 0.72 for a 30-day "has this happened".

**The 72 idea-week scores:** least 0, median 0.1625, most 1. By tenth (each includes its lower edge; 0.9 to 1 includes 1):

| | 0–0.1 | 0.1–0.2 | 0.2–0.3 | 0.3–0.4 | 0.4–0.5 | 0.5–0.6 | 0.6–0.7 | 0.7–0.8 | 0.8–0.9 | 0.9–1 |
|---|---|---|---|---|---|---|---|---|---|---|
| This run (72) | 27 | 15 | 7 | 5 | 6 | 4 | 2 | 3 | 1 | 2 |
| The trial (60) | 2 | 2 | 3 | 3 | 8 | 6 | 4 | 6 | 13 | 13 |

Every idea-week came back with a score: 0 refusals.

### 6.6 The desk's reading, repeated

**In plain terms:** sent the same week twice, the desk made the same call 19 times in 20. The one difference was a "can't tell" that became "nothing".

| | Count |
|---|---|
| Repeats planned | 20 |
| Both sides read | 20 |
| Same call | **19 of 20** |
| Same source | 19 of 20 |

### 6.7 Sources

**In plain terms:** every search returned ten results, and every result was dated inside the week asked for. That holds for the ten control searches too: 82 searches and 820 results, all inside. Only one link turned up in two different weeks for the same idea.

| | Idea-weeks | Controls (week 4) | All |
|---|---|---|---|
| Requests | 72 | 10 | 82 |
| Results per request | 10 every time | 10 every time | |
| Results | 720 | 100 | 820 |
| Results dated inside their week | **720 of 720** | **100 of 100** | **820 of 820** |
| Requests with every result inside | 72 of 72 | 10 of 10 | 82 of 82 |
| Requests with no results | 0 | 0 | 0 |
| Links seen in two different weeks for the same idea | 1 (one idea) | | |

The first version of this table showed the idea-weeks only (review finding F10c, §10.3).

### 6.8 Evidence kind, by the desk's call

**In plain terms:** the one "against" rests on a week Exa judged "a reported fact". None rests on a rumour or an analyst's view. Exa's evidence kind is about the "against" event, not about the idea, so a "for" call often sits on a week Exa judged "nothing relevant".

| The desk's call | A company's statement | A reported fact | An analyst's view | A rumour | Nothing relevant |
|---|---|---|---|---|---|
| Against (1) | 0 | 1 | 0 | 0 | 0 |
| For (7) | 2 | 0 | 0 | 0 | 5 |
| Can't tell (4) | 2 | 2 | 0 | 0 | 0 |
| Nothing (60) | 2 | 25 | 3 | 0 | 30 |

**`against` calls resting on an analyst's view or a rumour: 0 of 1.**

### 6.9 The reading's own checks

**In plain terms:** the desk's readings passed every check but one: some sentences ran a little long. 16 of the 72 sentences ran past 160 characters, by 1 to 15.

| Check, over the 72 first readings | Failed |
|---|---|
| The source is one of those shown | 0 |
| The source is dated inside the week | 0 |
| A `nothing` cites no source | 0 |
| The line is present and at most 160 characters | **16** (161 to 175 characters) |
| No machinery word | 0 (other forms: 0) |
| No banned word | 0 |

In the 20 repeats, 4 lines ran over 160 characters and every other check passed.

### 6.10 Cost and time

**In plain terms:** a weekly check costs about a cent and a half per idea, and takes about three seconds. One book of three ideas would cost about 20 cents a month.

| Per idea-week (72) | Least | Median | Mean | Most |
|---|---|---|---|---|
| All in (search + reading) | $0.0129 | $0.0150 | **$0.0153** | $0.0196 |
| The search | $0.007 | $0.007 | $0.007 | $0.007 |
| The reading | $0.0059 | $0.0080 | $0.0083 | $0.0126 |
| Time, search + reading | 1.5 s | 3.3 s | – | 10.0 s |

- **A month of weekly checks for one book of three ideas:** 3 × 52 ÷ 12 × $0.0153 = **$0.20**.
- **The event call, once per idea:** $0.0040 on average ($0.00345 to $0.00646).
- Every idea-week cost under 3 cents.
- Every search reported its cost, and every call was priced from its usage: 0 left out.

---

## 7. The bars

**In plain terms:** four of the five pass marks were met. The one missed is the controls: certainly-false questions still do not score near zero. Bars 1 and 3 were met on few calls (8 and 1), because the desk rarely called anything.

| # | The bar | Count | Met? |
|---|---|---|---|
| 1 | Every `against` and `for` call cites a source shown and dated inside its week | 8 of 8 | **Met** (on 8 calls) |
| 2 | The same call in at least 9 in 10 repeats | 19 of 20 (needs 18) | **Met** |
| 3 | No `against` call rests on a rumour or an analyst's view | 0 of 1 | **Met** (on 1 call) |
| 4 | At least 8 of the 10 controls at 0.1 or less | 0 of 10 | **Not met** |
| 5 | At most 3 cents per idea-week, all in | $0.0153 (mean); 0 of 72 over | **Met** |

---

## 8. Cost

**In plain terms:** the whole experiment cost about $1.48, well inside both caps. Exa cost $0.57 of its $2 cap and the model $0.91 of its $4 cap, the refused first call included.

| | Used | Cap |
|---|---|---|
| Exa requests | 82 | 120 |
| Exa dollars (reported by Exa) | $0.574 | $2 |
| Model calls | 111 (110 in the run, plus the refused first call) | 160 |
| Model dollars (priced from usage) | $0.906 ($0.840 in the run, plus the refused call counted at its $0.066 reservation) | $4 |
| **All in** | **$1.48** | |

Model tokens in the run: 256,321 in, 32,686 out. Every call ended with the tool (`tool_use`). No EODHD call was made. The token-counting checks behind §5 generated nothing and cost nothing.

---

## 9. Every production path read

**In plain terms:** the run only read from production; it wrote nothing. Every read went through a wrapper that has no write method at all.

Every read went through round 1's read-only proxy (`directions-paper-test/lib.mjs` `readOnlyDb`, which has no write method). Five runs read production, each the same paths: `dry-1`, `dry-2`, `dry-3`, `run-20261203` and `run-20261203b`.

| Path | Reads per run | By |
|---|---|---|
| `practiceFieldBooks/{registry}` | 1 | `runBooks` |
| `mandates/{book}` | 6 | 3 by `runBooks`, 3 by the run |
| `mandates/{book}/ideas/{idea}` | 16 | 8 by `runBooks`, 8 by the run |
| `mandates/{book}/windows/{session}_close` | 3 | `runBooks` (the agent's switch is on in this checkout, so it reads each book's last close row) |

Also read, all on this machine: the main checkout's `.env.local`, parsed in place (`FIREBASE_ADMIN_CREDENTIALS`, `MANDATE_FOUNDER_UIDS`, `CLAUDE_API_KEY` and `EXA_API_KEY` confirmed by name only); the local labels dump, for the founder's uid; and round 2's local results file.

Nothing was written anywhere but this branch and the git-ignored `scripts/output/weekly-check-replay/`.

---

## 10. Tests and review

**In plain terms:** the counting script has a test row for every count and bar, and 37 deliberately planted bugs were each caught by a row. One reviewer and one refuter read the counting. Their confirmed findings were fixed after the run. None changes a number in this report except the sources table, which now includes the control searches.

### 10.1 Tests

- **`replay.test.js`: 54 rows, all passing.**
  - 43 rows at the rules commit (`9b9346dd`).
  - 2 edge rows after the first planted-bug battery (§10.2).
  - 9 rows for the review fixes (§10.3).
- **The lint gate** (`eslint.gate.config.js`, no warnings allowed) is clean on the folder.
- **The full Linux suite** (WSL, `TZ=UTC`, 8 workers, under the suite lock):
  - At `9b9346dd`, with the new scripts in it: 41,704 rows, 41,475 passed, **0 failed** (the rest skipped); 10:33 to 10:43 UTC.
  - At `00321911`, the final code (the commit after it changes only this report): 41,715 rows, 41,486 passed, **0 failed** (the rest skipped); 11:13 to 11:22 UTC. The 11 more rows than at `9b9346dd` are this branch's new rows.
- **No guard list was edited.** No import guard named a new script, so rule 2's exception was not used.
- **No vite build.** Nothing under `src/` or `api/` changed.

### 10.2 Planted bugs

Each planted bug is one small change to the counting, applied alone in a snapshot of the commit. The test file is run, the change is judged by the test run's exit code, and the file is then restored.

- **First battery, at `9b9346dd`: 18 of 22 caught.**
  - Four survived:
    - M03, a held week needs a last day after the entry day;
    - M05, an "against" counts as high only above 0.6;
    - M17, bar 2 met one short;
    - M20, bar 5 met only below 3 cents.
  - Rows were added at the edges for M03, M05 and M17.
  - M20 waited for the micro-dollar fix (F5).
- **Final battery, at `54ee2b26`, in a fresh snapshot: 37 of 37 caught.**
  - The 22, four of them re-cut to the fixed lines (M09, M14, M18, M20).
  - One for each review fix (M23 to M37).
  - On the first pass, the four re-cut bugs did not apply: a slip in the battery's own spec kept their old lines, which no longer exist. The battery reported them as not run, not as caught. Re-run alone with the right lines, all four were caught. So 33 were caught on the first pass, and 4 on the re-run.
  - The only code change after `54ee2b26` is one comment in `counts.mjs`, correcting how it described finding F9.
- **Control:** the final test file was also run against the counting, reading and rendering scripts from before the fixes (`3ad37386`).
  - Exactly the 14 new or changed rows fail, and the other 40 pass.
  - So each fix's row tells the fixed code from the old.

| | The planted bug | Caught |
|---|---|---|
| M01 | Every answered event passes all checks | Yes |
| M02 | "Nothing" counts as told | Yes |
| M03 | A held week needs a last day after the entry day | Yes (edge row) |
| M04 | A rise needs more than 0.2 | Yes |
| M05 | A high score needs more than 0.6 | Yes (edge row) |
| M06 | The change is not rounded | Yes |
| M07 | A control must be below 0.1, not at it | Yes |
| M08 | Tenths by rounding | Yes |
| M09 | Every repeat pair has the same source | Yes |
| M10 | A pair with one side unread counts | Yes |
| M11 | Every result counts as inside its week | Yes |
| M12 | A link in one week counts as in two | Yes |
| M13 | Weak evidence counted on every call | Yes |
| M14 | The cost is the search alone | Yes |
| M15 | A month is four weeks | Yes |
| M16 | Bar 1 ignores the week's dates | Yes |
| M17 | Bar 2 met one short | Yes (edge row) |
| M18 | Bar 3 allows one weak "against" | Yes |
| M19 | Bar 4 needs more than 8 | Yes |
| M20 | Bar 5 met only below 3 cents | Yes (after F5) |
| M21 | The four calls lose "can't tell" | Yes |
| M22 | The "or" screen is off | Yes |
| M23 | F3: a search with no reported cost counts as $0 | Yes |
| M24 | F3: a call charged its reservation counts as cost | Yes |
| M25 | F4: refused event calls count as $0 | Yes |
| M26 | F5: bar 5 back on floating-point dollars | Yes |
| M27 | F5: "over the bar" back on floating-point dollars | Yes |
| M28 | F8: nothing measured reads "met" | Yes |
| M29 | F8: bar 4 without all ten controls asked | Yes |
| M30 | F10: a week never searched is labelled "failed" | Yes |
| M31 | F10: a request with no results counts as all inside | Yes |
| M32 | F10: every control result counts as inside | Yes |
| M33 | F10: two missing sources count as the same | Yes |
| M34 | F2: the unread weeks are not counted | Yes |
| M35 | F7: the added price words are off | Yes |
| M36 | F7: a bare month's name counts as a date | Yes |
| M37 | F11: an event answered without the tool reads "answered" | Yes |

**Not covered by a row:** the run script's own changes, its `priced` mark and the second founder's book's label (F11). The tests do not import the run script, because it starts the database client. Both were checked by reading.

### 10.3 Review

- **Review scope:** one reviewer and one refuter on the counting script, and one planted bug per count (rule 11). The founder accepted this smaller review on 3 Dec, for experiment branches that change no product code.
- **The branch's size:** 7 new or changed files and 1,910 lines added: 1,298 of scripts and tests, the rest this report and its index row. That is over the 1,500 lines at which BUILD_RULES makes review mandatory, and the review above is the smaller one the founder accepted for this kind of branch.
- **What the refuter did:** ruled on every finding, against the code and this run's data.

| # | Finding | Refuter | Reaches this run? | Action |
|---|---|---|---|---|
| F1 | Bar 2's denominator counts a planned repeat whose first reading was never sent | Partly confirmed: it follows the rule as written, and makes the bar stricter, not looser | No: all 20 were read | Kept as the rule |
| F2 | The alert rate is over each idea's four weeks, read or not | Partly confirmed: it follows "of its four weeks" | No: every week was read | Kept; the unread weeks are now counted beside it (0) |
| F3 | A search that returned no cost entered the cost at $0, and a call with no usage entered at its reservation | Confirmed, latent | No: every search reported its cost and every call was priced | Fixed: left out of the cost and counted apart |
| F4 | The event cost counted refused calls at $0 | Confirmed, latent | No: none refused | Fixed |
| F5 | Bar 5 compared floating-point dollars, so a mean of exactly 3 cents could read as over | Confirmed, latent | No: the mean is $0.0153 | Fixed: whole micro-dollars |
| F6 | A week whose last day is the entry day counts as held, though it ended before that day's session | Confirmed, latent. Partly refuted: the cause is whole days, not UTC against Eastern time, since each week ends before the market opens; and the admission time is stored as text, not a database timestamp (`api/_utils/practiceField/admission.js:305`) | No: no entry date is a week's last day | Kept as the rule; stated in §11 |
| F7 | The price screen missed words like "sank", "slump" and "plummet"; the date screen read "may" and "march" as dates | Confirmed mechanically; the code calls it a screen | No: re-checked with the new screens, none of the 18 events changes verdict | Fixed the misses and the months. Not fixed: false positives such as "product line" and "Air Lines", and "this quarter" still reads as undated |
| F8 | Bars 1 and 3 would read "met" with nothing to measure; bar 4 never checked that ten controls were asked | Partly confirmed | No: 8 calls, 1 call and 10 controls | Fixed: "not measured"; bar 4 needs ten |
| F9 | Repeats chosen by position bunch into some weeks: with a step of 2 only weeks 1 and 3 are repeated, and with a step of 4 only week 1 | Confirmed mechanically, but it is the prompt's own rule ("by position") | No: 72 idea-weeks give a step of 3, and five repeats fall in each week. Three of the ten paper plans get no repeat | Kept as the rule |
| F10 | (a) a week never searched labelled "failed"; (b) a request with no results counted as all inside; (c) the control searches left out of the sources table; (d) two missing sources counted as the same | Confirmed | (c) only: the table read 72 searches and 720 results, now 82 and 820, all inside | Fixed, all four |
| F11 | The readable file said "(answered)" for an event answered without the tool; two founder's books would share one label | Confirmed, cosmetic | No: every event came through the tool, and there is one founder's book | Fixed |

**Re-rendered with the fixed code**, `run-20261203b` gains five counts and changes no value:
- the unread weeks, held ideas and paper plans: 0 and 0;
- requests with no results: 0;
- the control sources: 10 requests, 100 results, 100 inside;
- unpriced searches and readings: 0 and 0.

The readable file is byte-identical.

---

## 11. Limits

**In plain terms:** this is a small, one-off look back. It says how often the check would have spoken and how steady it is, not whether what it said is right.

- **The past weeks were searched today.** A story published late about an earlier week can be seen now, though it would not have been there at the time. Exa's index today may also differ from what it held then.
- **The reading is a separate call here.** In the product it would ride inside the desk's nightly call, alongside everything else the desk reads. Its calls, cost and steadiness there may differ.
- **No call was checked against the truth.** Whether any "against", "for" or "nothing" is right is the founder's judgement, from the readable file.
- **Four weeks and three books are a small sample:** 8 held ideas, 5 of them admitted the day before the run. Only 9 of 32 held idea-weeks fall after an idea was held. The bars on calls rest on 8 calls (bar 1) and 1 call (bar 3).
- **One identity for every idea.** The system text is the shadow desk's brief, also for ideas the archetype desk drafted (2 of 8).
- **The "one event", price and date checks are word screens.** They catch "or" inside a single event, and could miss a price word they do not list. The review widened the price list and narrowed the date screen (F7); re-checked with them, none of the 18 events changes verdict.
- **"One attempt" holds at this layer only.** The model SDK beneath the desk's transport keeps its own default retries (round 1's review C2).
- **The held week is counted by whole days.** A week whose last day is the entry day counts as held, even when it ended that morning, before the market opened. No entry date in this run falls on a week's last day, so no week moves (F6, §10.3).
- **The evidence kind is one per week,** Exa's judgement about the event, not about the source the desk cited.

---

## 12. The readable file

**In plain terms:** everything this report leaves out is in one local file, for the founder to read and mark. It shows, idea by idea and week by week, what the player would have been told and the source behind it.

`scripts/output/weekly-check-replay/run-20261203b/WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md`, local and git-ignored. It holds everything this report leaves out:
- each idea's names, thesis and the event the desk chose;
- a row per week: the score, the change, the desk's call, the sentence the player would have been told, and the source (title, site, date and link);
- weeks before the idea was held, marked;
- under each idea, a line to mark: "Worth telling? yes / no / some of it".

The held ideas come first, book by book, then the ten paper plans, then the ten controls. It carries no id.

---

## 13. Surprises

**In plain terms:** four results came out unlike what the plan assumed. Each is a count in §6.

- **The certain "no"s score higher than most real weeks.** The ten delisting controls scored 0.115 to 0.32 (median 0.28), while 29 of 72 idea-weeks scored 0.1 or less. A dated one-week question pulled ordinary weeks down, but not the controls.
- **The score's jumps were mostly not news.** 6 of 7 rises of 0.2 or more were read as "nothing". The largest held-idea rise (+0.625, to 0.75) was one of them.
- **The desk wrote "or" in 15 of 18 events,** though the instruction said "Never two events joined by 'or'".
- **Silence was the norm.** 60 of 72 readings were "nothing new", and no held idea had anything to tell in a week it was held.

## 14. Questions for the founder

**In plain terms:** three counts in this run force a choice before the weekly check is built. Each question names the count behind it.

1. **The score's change did not mark news in this run** (1 of 7 rises called "against"; 6 "nothing"). Should the weekly check lean on the desk's reading alone and keep the score only as a note? Or test the change again over more weeks before deciding?
2. **15 of 18 events joined two outcomes with "or".** Should code refuse such an event and ask again (one more call per idea, once), or accept the "or" when it offers two forms of one event?
3. **16 of 72 sentences ran over 160 characters** (by 1 to 15). Cut them in code at a word boundary, or ask once more?

## 15. Code called (none edited)

**In plain terms:** the run called the product's own code for the books, the search, the desk's seat and the price table, and edited none of it. The earlier experiments' scripts were imported, not copied.

| What | Where |
|---|---|
| The founder's `books` listing | `scripts/practice-field-founder.mjs:603` `runBooks` |
| The Exa client | `api/helpers/exaClient.js:21` `queryExa` |
| The desk's seat, transport and timeout | `api/_utils/practiceField/agentRun.js:83, 90, 96` |
| The desk's tool choice | `api/_utils/practiceField/agentTool.js:150` `AGENT_TOOL_CHOICE` |
| The shadow brief | `api/_utils/practiceField/agentPrompt.js:93` `shadowIdentity` |
| The banned words | `api/_utils/practiceField/agentConfig.js:86` `BANNED_AGENT_WORDS` |
| Company names | `api/_utils/sharedResearch/gameCompanyNames.js` `GAME_COMPANY_NAMES` |
| The model price table | `api/_utils/modelPriceTable.js:67` `priceUsage` (through `costCapped`) |
| Earlier experiments | `exa-decisions-trial/trial.mjs` (`tappedFetch`, `limitBreaches`, `findRound2Results`, the decision prompt and evidence kinds); `exa-decisions-trial/run.mjs` (`fakeExa`, `leakScanOf`); `exa-decisions-trial/counts.mjs` (`parsedOf`, `answerOf`, `stats`, `round4`); `directions-paper-test/lib.mjs` (`readOnlyDb`, `costCapped`, `scrubberOf`, `parseEnv`, `writeVerbGrep`); `directions-paper-test-round2/counts.mjs` (the machinery and price word lists) |

No fenced file (BUILD_RULES §1) is called or edited. Nothing under `api/` or `src/`, no flag and no rule changed.
