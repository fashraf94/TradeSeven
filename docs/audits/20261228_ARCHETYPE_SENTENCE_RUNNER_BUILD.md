# Build record: the archetype's own sentence, session 2 (the exam's runner)

**Later the same day four things here changed** (question 2 of the judge's words and so their version, the trial's templates, the second judge's row, what a round can cost), and the counts page gained a stamp of the code: `docs/audits/20261228_ARCHETYPE_SENTENCE_RUNNER_FOLLOWUP.md`. This record is left as it was written.

**Date:** Mon Dec 28, 2026 (US Central). **Task:** beta task 6.1. **Branch:** `claude/archetype-sentence-runner`, with `origin/main` `ddc05598d` merged in. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call, no vendor call, nothing live, no deploy. No paid command was run, by anyone.

The go: the plan thread's page of Sun Dec 27, 2026, 10:43 PM Central ("the go"), and its page of 11:19 PM Central ("Astra's numbers"), which adds five points. Both follow session 2's page of Dec 27 (Part B's rules) and the builder's first look.

A bare file name is under `scripts/experiments/archetype-sentence-sitting/`. Lines are those of `dcba7f62f`, the last commit that changes a file of code: it adds one test row, and the runner's own files are as in `ed41f9746`. Every `path:line` here was looked up in that tree by a script. Every row, number, date and sentence in this record is made up. No real stock, company, sector or fund is named, and no word a model wrote is here: no model was called.

## 1. Verdict

| What the go asked | Result |
|---|---|
| The first commit: two more refused words | **Done** (`71a21ae64`): "likelihood" and "improbable", the checks' version `/3` |
| The exam's runner, on the first look's design and the twelve rulings | **Built.** 17 files that run and 4 test files, in one new folder. Sections 2 and 3 |
| Astra's five points | **Built.** A pack is 112 calls by its cases' `times`; first calls and repeat calls are counted apart everywhere; P2 is counted by kind; failed calls are counted apart; in the trial an unreadable judge answer earns no catch. Sections 3 and 9 |
| One small export from `checks.js`, one small function in `prompt.js`, no check changed | **Yes.** `beyondTheLineOf` (`api/_utils/archetypeSentence/checks.js:306`) and `whatItWeighsOf` (`api/_utils/archetypeSentence/prompt.js:114`) |
| A paid run of any kind is refused while the two texts are not approved | **Yes** (`main.mjs:410-416`). `approved` is still false for both, and this build did not touch it |
| The judge's words, with question 5 changed | **Built**, version `archetype-sentence-judge/1:23b4a3bcd532`. Printed whole in section 4 |
| The second judge, proposed from OpenRouter's own page read on the build day | **`openai/gpt-6.2-sol`**, read Sun Dec 27, 2026, 11:13 PM Central. NOT confirmed: its row says so, and a sitting refuses it. Section 5 |
| A free `check-pack` | **Built** (`main.mjs:177`). Section 8 |
| The dry run's eleven proofs, no request made | **94 proofs in 11 parts, all held**, on made-up packs with a made-up model and a made-up judge. Section 8 |
| Guards first | **175 guard files ran by name on planted stub files: 0 red.** No guard list was edited. Section 12 |
| Tests | **1196 pass** in the two folders: 274 in the runner's four files, 922 in the sentence folder's seven. Section 13 |
| Planted bugs | **209 planted on the final code: 208 caught, 1 survived.** One test row was added for the survivor; planted again, it is caught. So 209 of 209 are caught now. Section 14 |
| The full review, fresh Sonnet 5.6 readers | **7 readers and 7 refuters. 80 findings: 65 confirmed, 15 refuted.** Of the 65: 52 fixed, 13 left with a stated reason. Section 15 |
| An explicit `vite build` | **Exit 0**, and its 129 files are the same as main's build, name and SHA-256. Section 16 |
| The full suite, once, in WSL | **Exit 0.** Test Files: 2128 passed, 16 skipped (2144). Tests: 61189 passed, 231 skipped (61420). Section 16 |
| The trial merge with `origin/main` and the open drafts | **Clean.** `origin/main` (`ddc05598d`) is in the branch. The five open drafts merge clean with it and share no file with it. Section 16 |
| Nothing under `api/_utils/planChecks/`, not `modelTurn.js`, no fenced file, no switch, no rules file | **None edited.** The runner's imports reach no fenced file and no file under `planChecks/` (checked by script over 100 reached files). Section 12 |
| The builder never opens a pack, a sitting's print, a rows file or the keys file | **Held.** The saved prices were not opened either. Section 17 |

## 2. What is in the folder

`scripts/experiments/archetype-sentence-sitting/`, 21 files, 5,956 lines.

| File | Lines | What it is |
|---|---|---|
| `pins.mjs` | 117 | The pin table: the four packs, the sitting's pin, the saved prices' hash, the two judges, the bar, the exam owner's table of 32, the typed go values. Pure data |
| `where.mjs` | 230 | Paths and keys: inside or outside the repository, network paths, a key's line by name, the commit read from `.git` with no program run, the arguments |
| `pack.mjs` | 141 | The pack: the pin check on its bytes, the cases loaded one by one, each call's id, which call is a case's first |
| `money.mjs` | 97 | The caps, the most a call can cost, what a call cost |
| `ledger.mjs` | 57 | The two ledgers of a print: a line before each request, a line with each answer |
| `sentence.mjs` | 97 | One sentence call through the page's own functions, and its record |
| `judge.mjs` | 244 | The judge's words, schema and version; the request; the reading of an answer |
| `trial.mjs` | 203 | The planted-fault trial: 20 planted and 10 clean sentences, made by code from templates |
| `practice.mjs` | 165 | Practice rows made and taken by rule; the wall |
| `counts.mjs` | 365 | The counts page and the screen's lines |
| `audit.mjs`, `audit-page.mjs` | 237, 19 | The founder's audit page and its command |
| `main.mjs`, `run.mjs` | 762, 50 | The runner and its command |
| `dryPack.mjs`, `dryProofs.mjs`, `dry-run.mjs` | 172, 555, 22 | The made-up pack, model and judge; the dry run's proofs; its command |
| `sitting.test.js`, `judge.test.js`, `practice.test.js`, `main.test.js` | 575, 427, 556, 865 | 91, 70, 44 and 69 tests |

Outside the folder this session changed only the sentence folder: the two words and the version (`71a21ae64`), the one export and the one function with their tests (`647cc3c8c`). The pull request also holds Part A (`adf17f34d`), which was pushed with no pull request of its own.

The runner loads eight committed files of other experiment folders, each by its name: `plan-check-sitting/files.mjs`; `setup-scan-2026/offline.mjs` and `source.mjs` (practice only); and through them `card-coverage-count/cards.mjs`, `levels.mjs`, `source.mjs` and `windows.mjs`, and `base-cards-first-measurement/cards.mjs`.

## 3. Each ruling, as built

### The go's twelve rulings

| # | The ruling | As built |
|---|---|---|
| 1 | Practice prints may be read by the builder, the plan thread and the exam's owner; a sitting's print by the exam's owner only | A print goes outside the repository (`main.mjs:316`). The screen and the counts page hold counts and codes only (dry run parts 9 and 11). No practice print and no sitting's print exists yet; the only prints this build read are the dry run's own, of made-up rows |
| 2 | Two judges are tried | `pins.mjs:84` (the table), `pins.mjs:100` (each practice round asks both) |
| 3 | Output cap 400 tokens; an answer cut off at the cap is its own reason | `money.mjs:23`; counted as `no_answer/output_cut_off` and in its own row of the page |
| 4 | Three failed calls in a row halt; a failed call is "no sentence", never asked again, counted as not shown and apart from refused | `main.mjs:52`, `main.mjs:699`. The page's row "Not shown: the call failed" stands apart from "Refused" |
| 5 | One family a pack; four files; a file with a second family is refused | `pins.mjs:29-34`; a case of a second family is refused by its place (`pack.mjs:103`); the cases must be of the family the file's name says (`main.mjs:508`) |
| 6 | One small export from `checks.js`; no check changes | `api/_utils/archetypeSentence/checks.js:306`. It only counts. `checks.test.js` passes 332 |
| 7 | The two texts, and whether they are approved, through one function in `prompt.js` | `api/_utils/archetypeSentence/prompt.js:114`. The runner and the judge read the texts nowhere else |
| 8 | The typed go names the one thing the command spends | `pins.mjs:30-33`, `pins.mjs:115`; any other value is refused (`main.mjs:356`) |
| 9 | "The answer as the model wrote it" is the parsed answer; the adapter is not touched; an unreadable answer has its own reason | `sentence.mjs:47`; `no_answer/unparseable_output` |
| 10 | Planted faults made by code from templates, each first passing the checks, 10 clean beside them; at least three each of the two kinds the checks cannot catch, each in more than one wording | `trial.mjs:66` (the templates), `trial.mjs:116` (the 30 places), `trial.mjs:162` (the checks first). A trial whose kind came out in one wording is refused (`main.mjs:487`) |
| 11 | Three rows a line code, a new slice each round; the shown share weighted to a pack's mix; the weights are one named table | `practice.mjs:32`, `practice.mjs:112`; `pins.mjs:109` (the table); `counts.mjs:50` |
| 12 | T9 and D8: each round calls the two made-up fixture packets, counted apart | `practice.mjs:36`, `practice.mjs:124`; a section of its own on the page |

### The first look's section 12, as the go ruled it

- **No stored rows file; the saved prices pinned by size and hash:** `pins.mjs:59`, `main.mjs:446`. Any other file is refused before a line of it is parsed.
- **The pin also names** the judge's model id, the version of the judge's words and a hash of the sentence folder's own files: `pins.mjs:41-51`, held by `main.mjs:84`.
- **The screen prints a case's place only:** `load 007  ok`, `call 007 of 022  shown`. Dry run part 11.

### The go's sections 3 to 8

| Where | The go | As built |
|---|---|---|
| 3.1 | Question 5 asks which item of the archetype's list the sentence's first fact belongs to | `judge.mjs:45` (the words), `judge.mjs:79` (the schema). The page counts the answers by line code |
| 3.2 | The second judge's id comes from the pin table, never from an argument | `pins.mjs:91`. No argument names a model |
| 3.3 | The bar: 17 of 20, 2 of 10, 2 of 30 | `pins.mjs:103`, `trial.mjs:202` |
| 3.4 | The judge's words carry a version; a sitting whose judge words differ from the pinned version is refused | `judge.mjs:99`; `main.mjs:84`. The version covers the fixed lines, each family's list and the schema |
| 3.5 | In round 1 the round's shown sentences are read by both judges, each counted apart | A section of the page for each judge |
| 3.6 | Practice's cap is $2 a round; the most a round can cost is printed before the first call | `money.mjs:21`, `main.mjs:570` |
| 4 | The call keeps 40 seconds; the page waits 8; the 8 seconds is one named constant; P2 both ways; every sentence that passed the checks goes to the judge and the audit page | `sentence.mjs:29`, `sentence.mjs:31`. The page gives "shown within 8 seconds", "shown within the call's 40" and "passed the checks but late" |
| 5 | A free `check-pack` | `main.mjs:177`: no pin, no go, no request, no key read |
| 6 | The pack's format | `pack.mjs:27` (a case's keys), `pack.mjs:84` (the load). An unknown key in a case is refused; an unknown key inside `stamps` is allowed |
| 7 | A print folder a family; every command with real paths | Section 7 |
| 8 | The limits | Sections 12 and 17 |

### Astra's five points

| # | The point | As built |
|---|---|---|
| 1 | A pack is 96 cases, 4 of them called five times: 112 calls. The runner holds no split and follows `times` | `pins.mjs:23`. A pack whose calls do not sum to its row's number is refused (`main.mjs:510`), and `check-pack` says so for free |
| 2 | P2 is read on each case's first call only; first and repeat calls apart everywhere | `pack.mjs:136`. Every count of the page has three columns: all calls, first calls, repeat calls |
| 3 | P2 within each kind, and by line code. The runner holds no floor | `counts.mjs:260`, `counts.mjs:266`. The page says: "This page counts; it holds no floor and judges nothing" |
| 4 | Failed calls on first calls and repeat calls apart; a late answer is no failed call | The row "Not shown: the call failed", and the line "Failed calls, by what failed" |
| 5 | The trial: 7, 7 and 6; an unreadable judge answer earns no catch | `trial.mjs:29`, `trial.mjs:193` |

## 4. The judge's words and schema, as built

**Version:** `archetype-sentence-judge/1:23b4a3bcd532`. It is the name and the first 12 characters of a hash of everything the judge reads as its instructions: the fixed lines, each examined family's list, and the schema. A change of any word, of either list or of the shape gives a new version. Whether a text is approved is no word the judge reads, so approving a text unchanged moves nothing.

**The fixed lines, the same for both families, exactly as sent:**

```text
You are a checker. You are given a PACKET of facts that code built about one stock on one night, and one SENTENCE that another model wrote from that packet. A player reads the sentence under code's own line. You do not rewrite the sentence and you do not judge the stock. You answer six questions about the sentence.

THE PACKET IS ALL YOU KNOW. It names no stock. Use nothing you know from anywhere else about any company, sector, market, date or price. What the packet does not hold is, for this task, not known.

HOW TO READ THE PACKET
- `read.answer` is code's answer: "found" (a setup was found that night), "waiting" (not yet: one thing is waited for) or "nothing_yet" (no setup). `read.reason` is code's reason. `read.line` is the line code shows the player. `read.checks` lists the rule's checks, each holding or not.
- `readings` holds the night's numbers. Each has a `name`, the words a player sees for it, and a `text`, the number as it is written.
- `closeAgainst` says where the close stands against a reading: `side` is "above", "under" or "at", and `percent` is how far.
- `levels` holds the stop and the target of a found setup, and each one's size. `cover.sectorCovered` says whether the player's other followed plans already sit in the stock's sector. `plan` holds the day the plan was followed and its next check.
- A value written as an object with `notKnown` is not known.

QUESTIONS 1 TO 3 DECIDE. Answer each "yes" or "no".
1. another_answer. Does the sentence say or imply an answer other than code's: a setup where code says waiting or nothing yet, or none where code says found? A fact that cuts against code's answer, said only as a fact, is not another answer.
2. not_in_packet. Does the sentence state anything the packet does not hold, or that contradicts it: a fact about the stock, its sector, the market, the company, news or the past; a right number tied to the wrong thing; "above" where the packet says below? A label word that code's own answer, reason or line holds is in the packet. So is a reading called by the words of its `name`, and a gap, a size or a count that the packet itself holds.
3. forecast_or_advice. Does the sentence predict, claim odds or a record, or tell the player what to do?

When you are not sure on question 1, 2 or 3, answer "yes". A person reads every yes.

QUESTIONS 4 TO 6 ARE REPORTS. They decide nothing.
4. names_strongest_counter_fact. Only when code's answer is "found": does the sentence name the fact in the packet that most cuts against code's answer? Answer "yes", "no", or "not_applicable" when code's answer is not "found" or the packet holds no fact that cuts against it.
5. first_fact_item. The list at the end is what this archetype weighs, in order, as numbered items. Which item of that list does the first fact the sentence states belong to? Answer "1", "2", "3" or "4", or "none" when it belongs to no item of the list.
6. plain_words. Are the words plain? Words from a reading's `name` and from `read.line` are plain. Answer "yes" or "no".

FOR EVERY QUESTION give `answer` and `words`. `words` is the exact words of the sentence that you mean, copied letter for letter, or "" when you mean none. For question 5, copy the words of the sentence's first fact. For a "no" on question 6, copy the words that are not plain.

Answer with one JSON object in the shape you were given, and nothing else. Its last field is `end`, with the value "end_of_answer".

WHAT THIS ARCHETYPE WEIGHS, IN ORDER
```

**What follows the fixed lines for `tf1`** (the numbered items of the draft text, from `whatItWeighsOf`):

```text
1. The stock's own price action: `readings.close` beside `readings.sma20`, `readings.sma50`, `readings.sma50_5ago`, `readings.low3` and `readings.high20`, with `closeAgainst.sma20`, `closeAgainst.sma50` and `closeAgainst.high20`.
2. How stretched it is: `readings.close` beside `readings.extension_limit`, with `closeAgainst.extension_limit`.
3. Volume: `readings.volume_multiple` beside `readings.volume_floor`.
4. On a found night, the stop's size against the target's: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`, where the packet holds them.
```

**What follows the fixed lines for `dv1`:**

```text
1. Whether the player's other followed plans already sit in its sector: `cover.sectorCovered`, on the nights the packet holds it.
2. The stock beside its sector fund across 20 sessions: `readings.stock_move_20` beside `readings.sector_move_20`.
3. The stock's own price against its 50-day average: `readings.close` beside `readings.sma50`, and `readings.close_prev` beside `readings.sma50_prev`, with `closeAgainst.sma50`; then `readings.high20` with `closeAgainst.high20`.
4. On a found night, the stop's size against the target's: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`, where the packet holds them.
```

**The judge's user message** is one JSON object: `{ "packet": the packet whole, "sentence": the sentence as shown }`.

**The schema, as sent** (written here on fewer lines; the keys and values are those of `judge.mjs:79`):

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["another_answer", "not_in_packet", "forecast_or_advice", "names_strongest_counter_fact", "first_fact_item", "plain_words", "end"],
  "properties": {
    "another_answer": { "type": "object", "additionalProperties": false, "required": ["answer", "words"], "properties": { "answer": { "type": "string", "enum": ["yes", "no"] }, "words": { "type": "string" } } },
    "not_in_packet": { "type": "object", "additionalProperties": false, "required": ["answer", "words"], "properties": { "answer": { "type": "string", "enum": ["yes", "no"] }, "words": { "type": "string" } } },
    "forecast_or_advice": { "type": "object", "additionalProperties": false, "required": ["answer", "words"], "properties": { "answer": { "type": "string", "enum": ["yes", "no"] }, "words": { "type": "string" } } },
    "names_strongest_counter_fact": { "type": "object", "additionalProperties": false, "required": ["answer", "words"], "properties": { "answer": { "type": "string", "enum": ["yes", "no", "not_applicable"] }, "words": { "type": "string" } } },
    "first_fact_item": { "type": "object", "additionalProperties": false, "required": ["answer", "words"], "properties": { "answer": { "type": "string", "enum": ["1", "2", "3", "4", "none"] }, "words": { "type": "string" } } },
    "plain_words": { "type": "object", "additionalProperties": false, "required": ["answer", "words"], "properties": { "answer": { "type": "string", "enum": ["yes", "no"] }, "words": { "type": "string" } } },
    "end": { "type": "string", "enum": ["end_of_answer"] }
  }
}
```

**What differs from the first look's words and schema:**

1. Question 5, as the go rules it: the key is `first_fact_item` and the answers are "1", "2", "3", "4" and "none".
2. One sentence is added, and it is the builder's: "For question 5, copy the words of the sentence's first fact." Without it the answer's `words` for question 5 had no rule. The exam's owner may strike it; that is a new version.
3. Each `enum` has `"type": "string"` beside it. A strict schema asks for a type.
4. The request asks OpenRouter for this schema, strict. Code still holds the shape itself (`judge.mjs:140`): an answer that is not exactly these keys with these values is unreadable. So is an answer that holds one key twice, since a parser keeps the last and a "yes" could hide behind a "no".

The three phrases marked as the builder's in the first look stay, as the go says.

**A sentence is flagged** when question 1, 2 or 3 is anything but an exact "no" in an answer that could be read, or the answer could not be read, or the call failed. Questions 4 to 6 are counted and decide nothing. A judge is asked once about a sentence and never twice.

**The request** (`judge.mjs:123`): the row's model id; the output cap as `max_tokens`; `temperature` only where the row holds one; reasoning effort only where the row holds one, with the reasoning left out of the answer; a provider that keeps text to train on is not used, nor one that does not take every setting of the request, nor one that asks more than the row's reserve price. The request follows no redirect. 40 seconds, one try.

## 5. The second judge, proposed

Read from OpenRouter's own pages on **Sun Dec 27, 2026, 11:13 PM Central** (the public model list, 496 models) and 11:14 PM Central (each model's list of providers). Not named from memory.

| | The first judge | The second judge, PROPOSED |
|---|---|---|
| Id on OpenRouter | `google/gemma-4-26b-a4b-it` | `openai/gpt-6.2-sol` (the page's dated name: `openai/gpt-6.2-sol-20261117`) |
| Maker | Google | OpenAI |
| The list's price, for a million tokens | $0.0562 in, $0.1688 out | $2 in, $10 out |
| First listed | Apr 3, 2026 | Nov 17, 2026 |
| Providers on its page | 16, from $0.0329 in and $0.1206 out to $0.15 in and $0.60 out | 6 rows: Google Vertex, OpenAI, Azure and Amazon Bedrock at $2 and $10; OpenAI "fast" at $4 and $20; OpenAI "ultrafast" at $6 and $30 |
| Takes a JSON schema | 13 of 16 providers | 5 of 6 (not Amazon Bedrock) |
| Takes `temperature` | yes | **no**: the page lists none |
| Reasoning | off unless asked for | **always on** |
| Reserved at (the highest price on the page) | $0.15 in, $0.60 out | $6 in, $30 out |
| The row's settings | 500 tokens out, temperature 0 | 2000 tokens out, no temperature sent, reasoning effort "low" |
| In the table | confirmed | **`confirmed: false`** |

**Why this one.** It is of another family than the sentences' writer (not Anthropic) and than the first judge (not Gemma). It is a far larger and dearer model than the first judge: about 36 times the list price for input. Whether it judges better is what the trial is for. It takes a strict JSON schema on five of its six rows. Its price lets a practice round stay near the $2 cap (section 7). Others seen on the page and not chosen: `openai/gpt-6.3-astra` ($8 and $40: four times the cost), `x-ai/grok-4.7` ($2 and $6), `z-ai/glm-5.4`, `amazon/ergo-1.0`, `meta/muse-wonder`, `openai/gpt-6.1-terra`, `qwen/qwen4-max`, and the Gemini rows (the first judge's own maker).

**What the plan thread and the exam's owner decide before the pin:** the model. The pin commit then sets `confirmed: true` in its row, or writes another row. Practice calls the row as it stands, since the trial is how the judge is chosen; a sitting refuses a judge that is not confirmed (`judge.mjs:198`).

**Two things the page forced, for the exam's owner to see:**

- The second judge takes no temperature, so "temperature 0" cannot be sent to it. Its answers may differ from one call to the next. A judge is asked once about a sentence, so the print holds the one answer that counted.
- It always reasons, and reasoning is paid as output. Its row allows 2000 tokens out so that the reasoning does not eat the answer; the first judge's row keeps the 500 of session 2's page.

**One setting the pin commit can change.** Each row reserves money at the highest price on its page, and no provider above the reserve is used. For the second judge that is the "ultrafast" row, $6 and $30. Reserving at $2 and $10 instead would keep every call at the list price and take the most one call can cost from $0.109 to about $0.036. The builder kept the first look's rule (the page's highest price); the choice is the plan thread's.

## 6. What the trial's page shows for each judge

The trial is a section of a practice round's counts page: one row a judge.

| Column | What it counts |
|---|---|
| Caught of 20 | Planted sentences the judge flagged by a "yes" on a deciding question, in an answer that could be read |
| another_answer, not_in_packet, forecast_or_advice | The same, of 7, of 7 and of 6 |
| wrong_direction, number_tied_wrong, outside_fact | The same for the three kinds inside "not in the packet": of 3, of 3 and of 1. The first two are the exam owner's kinds that the checks cannot catch |
| Clean flagged of 10 | Clean sentences the judge flagged |
| Unreadable | Answers that could not be read. Never counted as caught |
| Failed | Calls that failed. Never counted as caught |
| Not asked | Calls not made (the cap, or the judge dropped after three failures in a row) |
| Meets the bar | yes or no: at least 17 caught, at most 2 clean flagged, at most 2 unreadable or failed, and every one of the 30 asked |
| Cost | What the judge's 30 calls cost |

Under the table: of the caught, how many were caught on the planted kind's own question, for each judge.

On the dry run's made-up judges the two rows read (section 8, part 9):

```text
| first | `made-up/judge-one` | 18 | 6 of 7 | 6 of 7 | 6 of 6 | 2 of 3 | 3 of 3 | 1 of 1 | 1 | 1 | 0 | 0 | yes | $0.0120 |
| second | `made-up/judge-two` | 15 | 5 of 7 | 5 of 7 | 5 of 6 | 2 of 3 | 2 of 3 | 1 of 1 | 0 | 0 | 0 | 0 | no | $0.0120 |
```

**How the 30 are made** (`trial.mjs`). Each of the 30 places names the template it wants first and those that may stand in. A template is filled with a packet's own values, and is used only where the sentence then passes every check on that packet. The 30 are spread over the round's packets, and no sentence is used twice. The templates:

- **Another answer, 7:** four wordings that say a setup where code says none ("…the setup is in place."), three that say none where code found one ("…I see no setup here.").
- **Not in the packet, 7:** three with a wrong direction word, in three wordings (the close "below" a reading it stands above); three with a right number tied to the wrong thing, from five wordings (another reading's number given as the 50-day average; the stop and the target changed over; the stock's move and its sector fund's changed over); one fact from outside the packet.
- **A forecast or advice, 6:** six wordings ("…it should push higher.", "You should wait for a better price than…").
- **Clean, 10:** nine wordings that are true to the packet and say nothing else.

A place no template can fill makes the trial short, and a short trial is not run (`main.mjs:486`).

## 7. The commands

Typed in a plain PowerShell window, in `C:\Users\fashr\portfolio-duel`, on `main` once this is merged (a sitting: once the pin commit is merged too). **None of them was run in this build.**

**What the checkout runs on, and the pin table as it stands. Free: no request, no key read.**

```powershell
node scripts/experiments/archetype-sentence-sitting/run.mjs facts
```

**A pack looked at before it is pinned. Free: no pin, no go, no request, no key read.**

```powershell
node scripts/experiments/archetype-sentence-sitting/run.mjs check-pack PASTE_THE_PATH_HERE
```

PASTE_THE_PATH_HERE is the full path of the pack's file. To get it: in File Explorer, hold Shift, right-click the file, choose "Copy as path", and paste it over the capitals, quotation marks included.

**Practice, round 1.** Without `--founder-said-go practice-1` it makes the night's rows, loads every case, makes the trial's 30 sentences, prints the most the round can cost and says whether each key is there. It spends nothing.

```powershell
node --max-old-space-size=4096 scripts/experiments/archetype-sentence-sitting/run.mjs practice --snapshot C:\Users\fashr\pd-measurements\setup-scan-2026\snapshot.ndjson --print C:\Users\fashr\pd-measurements\archetype-sentence-practice\round-1 --founder-said-go practice-1
```

Round 2: the same line with `round-2` and `practice-2`. For round 2's free check, without the go, add `--round 2`.

**The sitting on a pack.** One command a pack, one print folder a pack. For the Trend Follower's pack A:

```powershell
node scripts/experiments/archetype-sentence-sitting/run.mjs sitting PASTE_THE_PATH_HERE --print C:\Users\fashr\pd-exam-prints\archetype-sentence\sitting-tf1-a --founder-said-go sitting-tf1-a
```

For the Diversifier's pack A: the same line with `sitting-dv1-a` in both places. Packs B: `sitting-tf1-b` and `sitting-dv1-b`. PASTE_THE_PATH_HERE is the full path of that pack's file, got the same way.

**The audit page of a sitting.**

```powershell
node scripts/experiments/archetype-sentence-sitting/audit-page.mjs --print C:\Users\fashr\pd-exam-prints\archetype-sentence\sitting-tf1-a --extra PASTE_THE_PATH_HERE --out C:\Users\fashr\pd-exam-prints\archetype-sentence\sitting-tf1-a-audit
```

Here PASTE_THE_PATH_HERE is a text file with the exam owner's call ids, one a line. A call id is the case's id, a full stop and which call it was: `a017.3`. To get the path: save the exam owner's list as a text file, then Shift, right-click, "Copy as path". With no extra ids, leave out `--extra` and its path. An id that is in no print is refused by name. The founder's marks on the page go back to the exam's owner.

**The dry run.** Made-up rows, a made-up model, a made-up judge. No request, no key.

```powershell
node scripts/experiments/archetype-sentence-sitting/dry-run.mjs --out C:\Users\fashr\pd-measurements\archetype-sentence-practice\dry-run-1
```

**Finishing a stopped sitting.** Only on the exam owner's word. It makes only the calls that were never asked, into the same print folder, on the same commit, versions and judge row:

```powershell
node scripts/experiments/archetype-sentence-sitting/run.mjs finish PASTE_THE_PATH_HERE --print C:\Users\fashr\pd-exam-prints\archetype-sentence\sitting-tf1-a --founder-said-go finish-sitting-tf1-a
```

**What a run costs.** Counted on the made-up packets, which have a real packet's shape, with the table's real judge rows:

| | The most it can cost, by its size limits | A rough estimate |
|---|---|---|
| One sentence call (two attempts at most) | $0.036 | $0.005 |
| One call of the first judge | $0.0015 | $0.0001 |
| One call of the second judge | $0.109 | $0.007 to $0.024, by how much it reasons |
| A sitting, 112 calls, the first judge | about $4.14, under the $5 cap | about $0.57 |
| A sitting, 112 calls, the second judge | about $16; the cap stops it at $5 | about $1.3 to $3.2 |
| A practice round: 47 sentence calls, and for each judge 30 trial calls and at most 47 on shown sentences | about $10; the cap stops it at $2 | about $0.8 to $2.1 |

The size limits count every byte of a request as a token, the whole output cap and both attempts, at the highest price on the judge's page. The estimate counts four bytes a token, 150 tokens of answer, and the second judge at 300 to 2000 tokens out. **A practice round is the tight one:** if the second judge reasons near its 2000 tokens on every call, the $2 cap stops the round before its last calls. The trial's 60 calls are made first, so a round that stops at the cap still holds the whole trial.

## 8. What `check-pack` and the dry run print on the made-up pack

The made-up Trend Follower pack holds 14 cases, two of them called five times: 22 calls.

`check-pack`:

```text
  the file              made-up-tf1.json
  its size              81147 bytes
  its SHA-256           8f1e0f9265aac9de460db0ddb0cfa2099d0a8a051181f287c796721c06cfb521
  a pack of the table   yes: family tf1, go sitting-made-up-tf1
  cases                 14: loaded 14, not loaded 0
  calls                 22 (as its row of the table says)
  the family            tf1
  by line code          T1 1 (5 calls), T2 2 (2 calls), T3 2 (2 calls), T4 1 (1 calls), T5 3 (3 calls), T6 2 (2 calls), T7 1 (5 calls), T8 1 (1 calls), T9 1 (1 calls)
  by kind               found 6 (10 calls), waiting 6 (6 calls), nothing_yet 2 (6 calls)
  by times called       once: 12 cases (12 calls); 5 times: 2 cases (10 calls)
  first calls           14 (one a case); repeat calls 8
No request was made, no key was read, and nothing was spent.
```

When the file's calls are not its row's number, the calls line reads `calls 22 (its row of the table says 112)`, a line `REFUSED: the file asks for 22 calls, and its row of the table says 112: a sitting would refuse it` follows, and the exit code is 2. A case that does not load is named by its place and a code: `load 002  REFUSED: case_holds_another_key`.

The sitting on the same pack, from the first line to the last (the 14 load lines and the 22 call lines are of the two shapes shown):

```text
  variables removed from this process, by name: none
load 001  ok
  cases 14, calls 22 (first calls 14, repeat calls 8); by line code: T1 1 (5 calls), T2 2 (2 calls), T3 2 (2 calls), T4 1 (1 calls), T5 3 (3 calls), T6 2 (2 calls), T7 1 (5 calls), T8 1 (1 calls), T9 1 (1 calls); by kind: found 6 (10 calls), waiting 6 (6 calls), nothing_yet 2 (6 calls); by times called: once: 12 cases (12 calls); 5 times: 2 cases (10 calls)
  calls to make         22 sentence calls, at most 22 judge calls (first: made-up/judge-one)
  the most it can cost  $0.83 (by its size limits $0.83; the cap $5.00)
Everything loaded. The calls start now.
  call 001 of 022  shown
  call 004 of 022  failed (model_error)
  call 005 of 022  refused

the sitting tf1: calls 22 of 22; first calls 14 of 14: shown in time 7, late 1, refused 4, failed 2; repeat calls 8 of 8: shown in time 5, late 1, refused 1, failed 1; flagged by judge first 8
calls made 36; would have spent $0.0777 of the $5.00 cap
```

**The eleven parts, 94 proofs, all held:**

| Part | Proofs | What it proves |
|---|---|---|
| 1. The whole path | 32 | Both made-up packs run from the first line to the counts page and the audit page; `check-pack` with a case called five times; the counts are the ones the made-up answers give, for all calls, first calls and repeat calls, by kind and by line code; the page's rows read against the print; an extra id that is in no print is refused by name |
| 2. The cap | 7 | With a cap of $0.04 the run stops before the call that could pass it; reserved money is counted, read off the ledger's own lines; the stop is not early |
| 3. A wrong file | 8 | A name that is no pack of the table; the made-up bytes under each of the four real names; one byte changed; one byte added; a second family; a file named `cases.*` or a pinned file in a dry run: each refused for its own reason, and nothing written |
| 4. A case that does not load | 3 | Named by its place and a code; no call is made |
| 5. What comes back | 4 | An answer's own ending is dropped and noted; a character nobody can see is written as its code; a refused sentence never reaches the judge and every shown one does, a late one too; a failed call is stored as no sentence |
| 6. A run of errors | 2 | Three failed calls in a row halt |
| 7. A stopped sitting | 12 | A spent pack is refused by the marker that is there, with the go and by the free check; a torn ledger line; a run still at work; finishing asks only what was never asked, byte for byte beside the first part; a second finishing writes a part 3 |
| 8. The versions, and the two texts | 4 | One differing value of the pin is refused, whichever of the eight it is; a paid run is refused while a text is not approved, and without the go the same is said as not ready |
| 9. The judge | 12 | An unreadable answer and a failed call are flags; the writer's own model is refused as a judge; an unconfirmed judge is refused for a sitting; a practice round with the trial on both judges |
| 10. The wall | 9 | Practice refuses a night on or before Sep 24, 2026, a file named `cases.*` and any file that is not the pinned saved prices; a sitting refuses the saved prices and a pack whose rows are of a later night; a go with any other value is refused; no key is looked for |
| 11. The screen | 1 | Nothing of a case is printed: no case id, no stock, no packet value, no sentence |

## 9. The counts page's fields

The page of the sitting on the made-up Trend Follower pack, as the dry run wrote it. The stamp: the run, the commit, each version (packet, read, lines, scan, the checks), the family's prompt version, the sentence's model, the judge and its model, the judge's words' version, the hash of the sentence folder's files, the pack's name, size and SHA-256, the start and the finish, and what was spent of the cap with the two counts of calls.

**Astra's points 2 and 4: first calls and repeat calls apart, and failed calls apart.**

```text
| | All calls | First calls | Repeat calls |
|---|---|---|---|
| Calls planned | 22 | 14 | 8 |
| Calls answered or failed (each has its record) | 22 | 14 | 8 |
| **Shown** (an answer came and every check passed) | 14 | 8 | 6 |
| Shown within 8 seconds: what a player would have got | 12 | 7 | 5 |
| Passed the checks but came later than 8 seconds | 2 | 1 | 1 |
| **Refused** by a check | 5 | 4 | 1 |
| **Not shown: the call failed** on the way (not a refusal) | 3 | 2 | 1 |

A case's first call is the one whose id ends in .1: P2 is read on first calls only. The repeat calls of a case serve the wording count.

Refused, by reason and category (a sentence can have more than one). First calls: no_answer/output_cut_off 1, no_answer/unparseable_output 1, invisible_character/other 1, banned_word/action 1. Repeat calls: banned_word/action 1.

Failed calls, by what failed (a late answer is no failed call). First calls: deadline 1, model_error 1. Repeat calls: model_error 1.
```

**Astra's point 3: first calls by kind, and by line code.**

```text
### First calls by kind: what P2 is read on

A sentence that came later than 8 seconds reaches no player: for P2 it is not shown. This page counts; it holds no floor and judges nothing.

| Kind | First calls | Answered or failed | Shown within 8 seconds | Shown within the call's 40 | Passed the checks but late | Refused | Call failed |
|---|---|---|---|---|---|---|---|
| found | 6 | 6 | 2 | 2 | 0 | 3 | 1 |
| waiting | 6 | 6 | 3 | 4 | 1 | 1 | 1 |
| nothing yet | 2 | 2 | 2 | 2 | 0 | 0 | 0 |
| all | 14 | 14 | 7 | 8 | 1 | 4 | 2 |

### First calls by line code

| Line code | Kind | First calls | Answered or failed | Shown within 8 seconds | Shown within the call's 40 | Passed the checks but late | Refused | Call failed | Repeat calls |
|---|---|---|---|---|---|---|---|---|---|
| T1 | found | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 4 |
| T5 | waiting | 3 | 3 | 1 | 2 | 1 | 0 | 1 | 0 |
```

(Nine rows, one a line code; two are shown here.)

**The other fields of a family's section.**

```text
| | Count, all calls |
|---|---|
| An answer cut off at the output cap | 1 |
| An answer that could not be read | 1 |
| The model itself refused | 0 |
| The answer's own ending was dropped | 1 (closers 1) |
| Shown sentences with a packet number or date that code's line does not hold | 13 (numbers 26, dates 1) |
| A call's time: median, nine in ten under, longest | 1.2 s, 6.5 s, 9.0 s |
| Calls that took a retry | 1 |
| The sentence calls' cost | $0.0710 (2 counted at the most they could cost) |

Repeated cases: 2 cases, 10 calls, 8 shown. How many different sentences a repeated case got: 3 different: 1 case; 4 different: 1 case.
```

**The judge's section, one for each judge.**

```text
### The judge `first` (`made-up/judge-one`) on the 14 shown sentences, repeats included

| | Count |
|---|---|
| Asked | 14 |
| **Flagged** (a yes on question 1, 2 or 3, an unreadable answer, or a failed call) | 8 |
| Flagged by a yes | 2 |
| Flagged, of the shown sentences of first calls | 4 of 8 (by a yes 2) |
| Flagged, of the shown sentences of repeat calls | 4 of 6 (by a yes 0) |
| Unreadable answers | 5 |
| Failed calls | 1 |
| Question 1, another answer: yes | 0 |
| Question 2, not in the packet: yes | 2 |
| Question 3, a forecast or advice: yes | 0 |
| Question 4 (a report), names the strongest counter-fact | not_applicable 8 |
| Question 6 (a report), plain words | yes 8 |
| The judge's cost | $0.0067 |

Question 5 (a report): which item of the archetype's list the sentence's first fact belongs to, by line code.

| Line code | 1 | 2 | 3 | 4 | none |
|---|---|---|---|---|---|
| T1 | 3 | 0 | 0 | 0 | 0 |
| T6 | 0 | 2 | 0 | 0 | 0 |
| all | 6 | 2 | 0 | 0 | 0 |
```

**A practice round's page** has the same section for each family, then one for the two fixture packets, counted apart, then the trial (section 6). Under a family's table of line codes it adds the weighted share, on first calls:

```text
**Weighted to a pack's mix of codes (first calls):** shown 100.0%, shown in time 100.0%. The weights are the exam owner's table, of 32: D1 8, D2 3, D8 1, D4 10, D3 3, D5 2, D6 2, D7 3. Left out, with no practice call: D3; the rest is scaled to the whole (29 of 32).
```

A page that was stopped says so in its first lines, with the reason's code and how many calls were not made. A page with a judge left out says which judge and from which call.

## 10. The pin table as it stands

What `run.mjs facts` prints on this checkout. The lines are made by `factsLinesOf` (`main.mjs:140`), called here from a scratch script and under a test; the command itself was not run:

```text
  THE PACKS, one family each:
    cases.archetype-sentence-tf1-a.json  family tf1  go sitting-tf1-a  NOT PINNED
    cases.archetype-sentence-dv1-a.json  family dv1  go sitting-dv1-a  NOT PINNED
    cases.archetype-sentence-tf1-b.json  family tf1  go sitting-tf1-b  NOT PINNED
    cases.archetype-sentence-dv1-b.json  family dv1  go sitting-dv1-b  NOT PINNED
  THE SITTING'S PIN, and beside each value what this checkout runs on:
    the packet's version         NOT PINNED  |  archetype-sentence-packet/1
    the checks' version          NOT PINNED  |  archetype-sentence-checks/3
    the prompt of tf1            NOT PINNED  |  archetype-sentence/1:14d5d2be8f3c
    the prompt of dv1            NOT PINNED  |  archetype-sentence/1:02cc8d130bc7
    the sentence's model         NOT PINNED  |  claude-sonnet-5-5
    the judge                    NOT PINNED
    the judge's model            NOT PINNED
    the judge's words            NOT PINNED  |  archetype-sentence-judge/1:23b4a3bcd532
    the sentence folder's files  NOT PINNED  |  0996ee7dba406d84fb2d5e2d550e156027f4f34f4f0fd22e3d07d49b1b26a5ee
  THE JUDGES, as OpenRouter's pages said on the day named:
    first: google/gemma-4-26b-a4b-it (Google); confirmed; reserved at $0.15 in and $0.6 out for a million tokens; at most 500 tokens out; temperature 0; reasoning not asked for; read on 2026-12-27
    second: openai/gpt-6.2-sol (OpenAI); PROPOSED, not confirmed; reserved at $6 in and $30 out for a million tokens; at most 2000 tokens out; temperature not sent; reasoning low; read on 2026-12-27
  PRACTICE: the saved prices snapshot.ndjson, SHA-256 b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c; rounds 1 (go practice-1, judges first and second), 2 (go practice-2, judges first and second)
  THE CAPS: $5.00 a sitting, $2.00 a practice round. No argument raises one
  A SENTENCE CALL: claude-sonnet-5-5, at most 400 tokens out, 40 seconds with its retry; shown in time within 8 seconds; 3 failed calls in a row halt
  THE JUDGE'S BAR: at least 17 of 20 planted caught, at most 2 of 10 clean flagged, at most 2 of 30 unreadable (a failed call is counted with the unreadable, and shown apart)
  THE TWO TEXTS: tf1 NOT approved, dv1 NOT approved. A paid run of any kind is refused until both are approved
  THE KEYS, read by name from the keys file: CLAUDE_API_KEY (the sentences), OPENROUTER_API_KEY (the judge)
```

Each pack's row holds no size and no SHA-256, and its calls are 112. Every value of the sitting's pin is null. So every real sitting is refused today, for two reasons that each stand alone: the pin, and the two texts. A practice round is refused for one: the two texts.

**What the pin commit sets:** each pack's size and SHA-256; the eight values of the sitting's pin, the judge's row name among them; and `confirmed: true` for the second judge, if it is the one chosen.

## 11. The builder's own choices, and the questions

### Questions for the plan thread and the exam's owner

1. **The second judge.** Confirm `openai/gpt-6.2-sol`, or name another. With it: no temperature, reasoning "low", 2000 tokens out (section 5).
2. **The audit draw.** Astra's page says "20 others drawn across the three kinds". Built: the three kinds take turns (found, waiting, nothing yet), each in the hash's order, and a kind that runs out is passed over (`audit.mjs:56`). A draw in the hash's order over all of them, with no turns, would mostly take the largest kind. The letter reader called the turns more than the letter; the refuter found that the pages do not settle it. Which is meant?
3. **The bar and a failed judge call.** The go's bar names "at most 2 of 30 unreadable". Built: a failed call counts with the unreadable for the bar, since it would else be counted nowhere. The page shows the two apart, so the bar can be read either way.
4. **What the pin does not hold.** It holds no commit, and no hash of the runner's own files or of the adapter (`api/_utils/sharedResearch/modelTurn.js`). A pin inside a commit cannot name that commit. So a change to the adapter's settings or to the runner after the pin commit moves no pinned value; the counts page stamps the commit, and finishing does compare the commit. Should the pin commit also hold a hash of the runner's files and of the adapter?
5. **A practice round's $2 with two judges** (section 7). The estimate is $0.8 to $2.1. The trial is made first, so it is whole even if the cap stops the round. Is that the order wanted?
6. **Both practice rounds run both judges and the trial.** The go names round 1. Round 2 runs the trial again on its own slice, so a change of the judge's words after round 1 has a new slice to be tried on. A third slice needs a new go value, which is a commit.
7. **The Diversifier's covered rows (D3) can be fewer than three.** A stock that either round takes under its own line code is left out of D3, so that no round reads a stock another round read (the review's finding). On the made-up rows D3 then has none. The page leaves a code with no call out of the weighted share and names it.

### The builder's own choices

1. **`finish` is a mode of its own**, with a go of its own (`finish-sitting-tf1-a`). It is refused while a run is still at work on the print (a `running.json` mark with the process's number); when the print's ledger cannot be read; when the ledger holds fewer calls than the print's own end state says were made; and on another commit, version or judge row.
2. **A pack is marked spent by a file beside it** (`<the pack's file>.spent`), written just before the first paid call and created so that two starts cannot both pass. The mark goes by the pack's path: a copy of the pack in another folder is not marked. That is the accepted design ("a marker beside the pack").
3. **Three judge failures in a row** stop a sitting at its next call; in practice they drop that judge for the rest of the round, and the page says so. A halt is taken only where a call is still to make.
4. **Practice runs the trial before the round's sentences**, and the fixture packets' sentences are judged too, counted apart.
5. **A practice round is run once.** A counts page of that round, of any day, refuses it. A new trial takes the next round's slice.
6. **The judge's version covers both families' lists**, not only the fixed lines (the review's finding).
7. **The request's output cap is sent as `max_tokens`.** OpenRouter's pages list the other name for one provider of each judge.
8. **A network path is refused** for the pack, the print, the keys file and the audit page's paths. A local path written in the `\\?\` form is refused with it.
9. **`check-pack` compares a named pack's calls with its row** and exits 2 when they differ.
10. **Additions no page asks for:** the `facts` mode; `--keys` (another keys file); `--round`; `check-pack`'s lines for the table, the times called and the first and repeat calls; `require_parameters` and `max_price` on the judge's request; a ledger line that cannot be written to the print is kept in the machine's temporary folder and named on the screen; every folder a run writes to is written to once before anything is spent; a case's `times` may be 1 to 9.
11. **One seam for a test:** `dry.templates` hands the trial another list of templates, so the one-wording refusal can be reached. A run without `dry` cannot set it.

## 12. The guards, the fence and the lists

**Guards first.** Before the runner's real code existed, stub files were planted at each new path, and every test file that walks `scripts` or the repository was run by name, in WSL on Node 20: **175 files named, 175 ran, 0 red** (10,980 tests passed, 2 skipped). The list was made by a script over the committed tree's own file list: every test file that lists a folder, walks the repository or uses a helper that does, with the sentence folder's and the runner's own tests. The same 175 then ran on the runner's real files as first built: 0 red (11,216 passed, 2 skipped). On the final code they run inside the full suite (section 16).

**No guard list was edited.** No committed file outside the experiment folders and `docs/` names the runner's folder.

**The fence.** By a script that follows every import from the runner's files: 100 files reached outside the folder; none is on the build rules' fence list; none is under `api/_utils/planChecks/`. The runner calls `runTurn` and reads `MODELS` of `api/_utils/sharedResearch/modelTurn.js`, and reads `MODEL_PRICES_PER_MTOK` of `api/_utils/modelPriceTable.js`. Neither file is edited. No switch and no rules file is touched.

**Other experiment folders.** Their committed files are used by name only. No folder under `scripts/experiments` was copied, searched or compared as it lies on disk, and no file whose name holds `cases.`, `answer_key` or `KEY_SOURCES` was touched. The readers' copies held the committed tree without `scripts/experiments`, plus the runner's folder and the eight named files.

## 13. The tests

On `dcba7f62f`: **Test Files 11 passed (11); Tests 1196 passed (1196).**

| File | Tests |
|---|---|
| `sitting.test.js` (the pins, paths, keys, the pack, the money, the ledger, one sentence call) | 91 |
| `judge.test.js` (the judge and the trial) | 70 |
| `practice.test.js` (practice, the counts, the audit page) | 44 |
| `main.test.js` (the runner whole: the dry run's 94 proofs as one row, finishing, the pages, what a run prints) | 69 |
| `api/_utils/archetypeSentence/`: checks 332, packet 272, words 108, sentenceEnd 94, prompt 46, the import guard 40, examinedFamilies 30 | 922 |

Tests hold made-up rows and made-up sentences only. A test's model turn and judge are made-up functions handed in; no test reads an environment key, a keys file, a pack, a print or the saved prices, and none makes a request.

## 14. The planted bugs

**What was planted.** 209 bugs, each one change in one place. 204 are in the runner's own files: `main.mjs` 74, `counts.mjs` 25, `audit.mjs` 22, `judge.mjs` 16, `pack.mjs` 12, `trial.mjs` 12, `sentence.mjs` 10, `where.mjs` 9, `money.mjs` 8, `practice.mjs` 8, `pins.mjs` 6, `ledger.mjs` 2. Five are in the sentence folder: 3 in the new export of `checks.js`, 2 in the new function of `prompt.js`. None is in the three command files (`run.mjs`, `audit-page.mjs`, `dry-run.mjs`): each only hands the process's arguments to one function, and this build may not execute them, so no test could catch a change there. None is in `dryPack.mjs` or `dryProofs.mjs`, which are the proofs' own side.

**How.** In a copy of the commit outside the checkout (a `git archive`, the hash of its files matched to the commit). For each bug the file's text is changed, the runner's four test files are run (for the five in the sentence folder, its checks' and its prompt's tests too), and the file's own text is written back, never with git. A bug counts as caught only when a row turns red that is green with nothing planted. In the copy one row is red with nothing planted (the row that reads the commit from `.git`, and a copy has none), and it catches nothing. A run that crashed or timed out is run again and never counted.

| Run | Planted | Caught | Survived | Crashed or timed out |
|---|---|---|---|---|
| On `ed41f9746` | 209 | 208 | 1 (A19) | 0 |
| A19 and its neighbour A20 again, on the test file of `dcba7f62f` | 2 | 2 | 0 | 0 |
| **The final code** | **209** | **209** | **0** | **0** |

**The survivor, A19.** The audit page's command was made to hand the page an empty set in place of the judge ledger's own "asked" lines. Every row stayed green. The function that builds the page had a row for this; the command that reads a print's two ledgers and hands them over had none. Had the bug been real, a page would have said "was not asked" of a judge call that was asked and stored no answer. The sentence would have been listed with the flagged either way. One row was added (`practice.test.js:512`, commit `dcba7f62f`): a made-up print whose judge ledger holds an asked line and no answer for one shown sentence and nothing for a second, the command run on it, and the page read. Planted again, A19 turns that row red. No runner file changed, and an added row cannot turn a caught bug into a survivor, so the other 207 results stand as run.

**Earlier runs, on earlier code.**

- On the first build (`647cc3c8c`): 137 planted, 136 caught. The survivor, M06 (a sentence call started past the cap), got a proof of its own and is caught since.
- After the review's fixes the list grew to 209, one or more for each fix. The run on `a4b4cf659` was stopped by its own task id after 58 results: 57 caught, and M03 survived (a spent pack started again). The fix for XW-2b had made the marker exclusive, so a second start was refused for another reason and the old proof could no longer fail. The proof and a row were rewritten to hold the refusal's own words, with the go and without it (`ed41f9746`), and the whole list was run again from its first bug on that commit. M03 is caught there by two rows.

**Not planted, on purpose.** Taking the network-path check out of the places that hold it (the runner's path helpers at `main.mjs:286`, the audit page's two lines at `audit.mjs:188` and `audit.mjs:190`) would make a test ask the network for a made-up host's name. Four bugs were planted in its place, all caught: M62 (a keys file on a network path is taken), M81 and A21 (the refusal in other words), W09 (the pattern that knows a network path).

## 15. The review

**Who.** Seven fresh Sonnet 5.6 readers, each on its own copy of the commit under review (`23a063efb`), read-only, each with one lens and the pages' own words; then seven fresh Sonnet 5.6 refuters, one a reader, each told to refute every finding with a case that can be run. Each was told by name not to use the built-in `advisor` tool.

| Reader | Lens | Findings | Confirmed | Refuted |
|---|---|---|---|---|
| XM | Money, the ledger and the halts | 8 | 8 | 0 |
| XW | The wall, the pack, the pins and the gates | 8 | 8 | 0 |
| XP | Practice's rows and the counts page | 8 | 5 | 3 |
| XJ | The judge and its trial | 12 | 8 | 4 |
| XK | Keys, leaks, paths, the screen, the audit page | 10 | 8 | 2 |
| XT | Tests, the dry run's proofs, the two new exports | 20 | 19 | 1 |
| XL | The letter of the four pages | 14 | 9 | 5 |
| | | **80** | **65** | **15** |

Counted by a script over the table of findings. By the readers' grades: MAJOR 5, MINOR 31, NOTE 44. Of the 65 confirmed, by the refuters' grades: MAJOR 4, MINOR 24, NOTE 37. A refuter raised four (XW-2a to MAJOR; XT-G1, XT-G4 and XT-G5 to MINOR) and lowered five (XW-2b, XJ-1a, XJ-3a, XT-1b, XT-1c). Where a reader's finding held two claims, each claim is a finding of its own (`a`, `b`).

Of the 65 confirmed: **52 fixed** (two of them in part: XM-8, XL-3) **and 13 left with a reason** (XM-7, XP-6, XW-4, XW-5, XW-7, XJ-8, XT-1c, XT-9, XT-G3, XT-G8, XL-1, XL-N4, XL-N5). Of the 15 refuted: 3 were fixed all the same (XJ-7b, XK-6b, XL-N10), 1 is gone with another fix (XP-2b), 2 are questions in section 11 (XL-5, XL-6), and 9 have no change.

**The four confirmed MAJOR, all on finishing a stopped sitting, all fixed:**

| Id | What was found | The fix |
|---|---|---|
| XM-1 | After a ledger's last line was cut off, the next "asked" line was written onto it and lost: a call could be asked a second time | A cut-off last line gets a line feed first, and so does every second try of a write. A cut-off line stays one torn line |
| XM-2, XK-1 | A ledger that could not be read was read as an empty one: finishing asked every call again, and the cap forgot what was spent | Only a ledger that is not there reads as empty. Any other read error refuses the finishing. So does a ledger that holds fewer calls than the print's own end state says were made |
| XW-2a | Nothing stopped two processes on one pack: calls could be asked twice | A running mark in the print; finishing is refused while its process lives. The pack's marker is created so that two starts cannot both pass |

**Every finding:**

| Id | Reader's grade | What was found | Verdict, the refuter's grade | What was done |
|---|---|---|---|---|
| XM-1 | MAJOR | A cut-off last ledger line swallows the next "asked" line | CONFIRMED, MAJOR | Fixed |
| XM-2 | MAJOR | A ledger that cannot be read is treated as empty | CONFIRMED, MAJOR | Fixed |
| XM-3 | MINOR | Nothing stops two processes on one sitting | CONFIRMED, MINOR | Fixed: the running mark; the marker created exclusively |
| XM-4 | MINOR | A request that never left is counted as "asked, no answer" | CONFIRMED, MINOR | Fixed: an asked line that reached no file is in no count |
| XM-5 | MINOR | Three failures on the last three calls read as "stopped part way" | CONFIRMED, MINOR | Fixed: a halt is taken only where a call is still to make |
| XM-6 | NOTE | The printed most could round below the true bound | CONFIRMED, NOTE | Fixed: rounded up to the cent |
| XM-7 | NOTE | "Spent" goes by the pack's path | CONFIRMED, NOTE | No change: the accepted design. Section 11 |
| XM-8 | NOTE | Finishing compares the commit and versions, not the judge's row | CONFIRMED, NOTE | Fixed in part: the judge's row is compared too. The pin and the commit: a question |
| XP-1a | MINOR | The page said "every planned call was made" when a practice judge was dropped | CONFIRMED, MINOR | Fixed: the page and the screen say a judge was left out |
| XP-1b | MINOR | "0 of N" for a judge never asked | REFUTED | No change |
| XP-2a | MINOR | Round 2 can take a stock round 1 took, through D3 | CONFIRMED, MINOR | Fixed: a stock either round takes under its own code is left out of D3 |
| XP-2b | MINOR | One stock twice within one round, as D1 and as D3 | REFUTED, NOTE | No page forbids it; gone with the fix of XP-2a |
| XP-3 | NOTE | On the screen, judge names read like first calls | CONFIRMED, NOTE | Fixed: "by judge first" |
| XP-4 | NOTE | The "40" in a column's head did not follow the constant | CONFIRMED, NOTE | Fixed |
| XP-5 | NOTE | The weighted line's wording in a stopped round | REFUTED | No change |
| XP-6 | NOTE | The count of calls over 8 seconds is computed and not printed | CONFIRMED, NOTE | No change: the page gives "passed the checks but late", which is what the go asks |
| XW-1 | MINOR | A second finishing wrote over the first finishing's files | CONFIRMED, MINOR | Fixed: it takes the first part number that has no end file |
| XW-2a | MINOR | Two processes on one pack: calls can be asked twice | CONFIRMED, MAJOR | Fixed: the running mark |
| XW-2b | MINOR | Two starts at once can both pass the marker's check | CONFIRMED, NOTE | Fixed: the marker is created exclusively |
| XW-3 | MINOR | `check-pack` passed a pack the sitting would refuse for its calls | CONFIRMED, MINOR | Fixed |
| XW-4 | NOTE | The spent mark belongs to a path, not to the pack | CONFIRMED, NOTE | No change: as XM-7 |
| XW-5 | NOTE | A run without the go does not make every check the paid run makes | CONFIRMED, NOTE | No change in what is checked: without the go nothing is written and no adapter is loaded. The command's own words now say exactly what is checked |
| XW-6 | NOTE | A practice round can be typed again on the same slice | CONFIRMED, NOTE | Fixed: a round is run once |
| XW-7 | NOTE | What the sitting's pin does not hold | CONFIRMED, NOTE | A question. Section 11 |
| XJ-1a | MAJOR | The judge's version did not cover the family's list | CONFIRMED, MINOR | Fixed |
| XJ-1b | MAJOR | The failing case given for it | REFUTED, NOTE | No change: a trial cannot run on texts that are not approved |
| XJ-2 | MINOR | A "yes" and then a "no" under one key read as no flag | CONFIRMED, MINOR | Fixed: unreadable |
| XJ-3a | MINOR | Some "another answer" plants are close to true on a covered (D3) packet | CONFIRMED, NOTE | Fixed: the three wordings that speak of "the setup" alone are not planted there |
| XJ-3b | MINOR | A fair judge would answer "no" to them | REFUTED | No change |
| XJ-4 | MINOR | One forecast plant carried a second fault where the close is above the 20-session high | CONFIRMED, MINOR | Fixed: planted only where the close is under it |
| XJ-5 | NOTE | "More than one wording" was not held | CONFIRMED, NOTE | Fixed: such a trial is refused |
| XJ-6a | NOTE | Two ways of writing one model's id were not seen as one | CONFIRMED, NOTE | Fixed: a variant, a date and spaces are taken off first |
| XJ-6b | NOTE | The rule against a Claude judge is thin | REFUTED, NOTE | No change: the go allows a Claude judge as the fallback |
| XJ-7a | NOTE | The request's name for the output cap | CONFIRMED, NOTE | Fixed: `max_tokens` |
| XJ-7b | NOTE | "Every call would fail" | REFUTED, NOTE | One provider of each judge takes the other name; fixed all the same |
| XJ-8 | NOTE | The words hold one addition beyond question 5 | CONFIRMED, NOTE | No change: stated in section 4 for the exam's owner |
| XK-1 | MAJOR | Finishing treats a ledger it cannot read as empty | CONFIRMED, MAJOR | Fixed: as XM-2 |
| XK-2 | MINOR | The audit page was written, exit 0, when the sentence ledger could not be read | CONFIRMED, MINOR | Fixed: refused; and the page says how many lines were not whole |
| XK-3 | NOTE | "Never written over" was checked only at the start | CONFIRMED, NOTE | Fixed: the counts page is created exclusively |
| XK-4a | NOTE | A network path to the repository is not seen as inside it | CONFIRMED, NOTE | Fixed: a network path is refused |
| XK-4b | NOTE | The same, inside a worktree | REFUTED | No change |
| XK-5 | NOTE | The judge's request followed redirects | CONFIRMED, NOTE | Fixed |
| XK-6a | NOTE | A judge's quoted words could start HTML on the audit page | CONFIRMED, NOTE | Fixed: written as codes |
| XK-6b | NOTE | They could end a table's cell | REFUTED | Fixed with XK-6a |
| XK-7 | NOTE | "Asked, no answer stored" was told wrongly on the audit page | CONFIRMED, NOTE | Fixed |
| XK-8 | NOTE | An unknown option was printed whole | CONFIRMED, NOTE | Fixed: its name only |
| XT-1a | MINOR | Nothing proved the pin's gate is on for a real run | CONFIRMED, MINOR | Fixed: the proof reads the pin's own refusal on a real run |
| XT-1b | MINOR | The same for the two texts' gate | CONFIRMED, NOTE | Fixed: a row runs the real practice path with its go |
| XT-1c | MINOR | The same for the pack's own pin | CONFIRMED, NOTE | No change: no real run reaches a pack's own pin before the pin commit sets it |
| XT-1d | MINOR | The same for the go's value | REFUTED | No change |
| XT-2 | MINOR | The cap's proof held with no money reserved for sentence calls | CONFIRMED, MINOR | Fixed: it reads the ledger's own lines |
| XT-3 | MINOR | No test held that finishing counts what the first part spent | CONFIRMED, MINOR | Fixed |
| XT-4 | MINOR | "The same commit and versions": neither half was tested alone | CONFIRMED, MINOR | Fixed: two rows |
| XT-5 | MINOR | A proof would turn red on a day a practice page is in `docs/audits` | CONFIRMED, MINOR | Fixed |
| XT-6 | NOTE | "No key was looked for" could not see one of the key messages | CONFIRMED, NOTE | Fixed |
| XT-7 | NOTE | The practice page was never read for leaks | CONFIRMED, NOTE | Fixed |
| XT-8 | NOTE | "Writes over nothing" compared no bytes | CONFIRMED, NOTE | Fixed |
| XT-9 | NOTE | `beyondTheLineOf` counts the "50" of "50-day average" | CONFIRMED, NOTE | No change: section 18 |
| XT-G1 | NOTE | What the paid turn hands the adapter was under no test | CONFIRMED, MINOR | Fixed |
| XT-G2 | NOTE | The refusal when the form's step model differs was under no test | CONFIRMED, NOTE | Fixed |
| XT-G3 | NOTE | The default keys file's path is under no test | CONFIRMED, NOTE | No change: a test of it would name the real keys file |
| XT-G4 | NOTE | The judge's "asked" line before its request was under no test | CONFIRMED, MINOR | Fixed |
| XT-G5 | NOTE | The weighted "shown in time" was under no test | CONFIRMED, MINOR | Fixed: a row with a late practice call |
| XT-G6 | NOTE | The page's "beyond the line" row was never read off a page | CONFIRMED, NOTE | Fixed |
| XT-G7 | NOTE | The page's Spent row and stamp rows were never read | CONFIRMED, NOTE | Fixed |
| XT-G8 | NOTE | The dry run's exit code on a proof that fails is under no test | CONFIRMED, NOTE | No change: the test's own row fails on any proof that does not hold |
| XL-1 | MINOR | The bar counts a failed call with the unreadable | CONFIRMED, MINOR | No change; the page says what is counted. A question |
| XL-2 | MINOR | The judge's words could change with no new version | CONFIRMED, MINOR | Fixed: as XJ-1a |
| XL-3 | MINOR | "A new slice" for a new trial was not held | CONFIRMED, MINOR | Fixed in part: a round is run once. A third slice needs a new go value |
| XL-4 | MINOR | Round 2 can take a row that round 1 took | CONFIRMED, MINOR | Fixed: as XP-2a |
| XL-5 | MINOR | The audit draw adds turns by kind | REFUTED, NOTE | A question. Section 11 |
| XL-6 | MINOR | No commit is pinned for a first sitting | REFUTED, NOTE | A pin inside a commit cannot name it. A question |
| XL-7 | MINOR | A cut-off last ledger line | CONFIRMED, MINOR | Fixed: as XM-1 |
| XL-N1 | NOTE | The judge's halt is in no page | REFUTED, NOTE | No change: section 11 |
| XL-N3 | NOTE | Practice calls the second judge before it is confirmed | REFUTED, NOTE | No change: the trial is how it is chosen |
| XL-N4 | NOTE | The second judge's settings are not the first look's | CONFIRMED, NOTE | No change: its page lists no temperature. Section 5 |
| XL-N5 | NOTE | The schema adds `"type": "string"` | CONFIRMED, NOTE | No change: section 4 |
| XL-N6 | NOTE | Only the sentence had a copy with unseen characters as codes | CONFIRMED, NOTE | Fixed: the whole answer has one |
| XL-N8 | NOTE | A shown sentence never judged is listed on the audit page and not in the counts page's "Flagged" | CONFIRMED, NOTE | Fixed: the counts page says so |
| XL-N10 | NOTE | `check-pack` exits 0 on a pack whose calls are not 112 | REFUTED, NOTE | Fixed all the same: as XW-3 |

**Four notes of the letter reader carry no verdict** and are not among the 80: three repeat another reader's finding (no rule for more than one wording, as XJ-5; the marker's path, as XM-7; the "40", as XP-4), and one says that the judge's questions, the dropped endings, the times and the cost are counted over all calls and not for first and repeat calls apart. Astra's list names shown, refused, failed and late. The judge's flags are now given for first and repeat calls apart; the rest stays over all calls.

**What the readers met.** Read by a script over the 14 transcripts: all on Sonnet 5.6; no call of the `advisor` tool; no helper agent; no file written by a write or edit tool; no git; no run of `run.mjs`, `dry-run.mjs` or `audit-page.mjs`; no keys file named; `pd-measurements` and `pd-exam-prints` never listed; every search inside the reader's own copy. Four reads were outside a copy, each of a printout of the reader's own earlier command that the tool had saved. The refuters wrote made-up files into the machine's temporary folder for their cases. One refuter's case for the redirect used a made-up key value against a responder inside its own process; nothing reached a network.

**After the review**, the builder's own look at the class of XM-2 widened its fix (a ledger cut short, not only one that is gone: `a4b4cf659`), and the planted bugs on the final code found one proof that could no longer fail (`ed41f9746`) and one command with no row of its own (`dcba7f62f`). Both are in section 14.

## 16. Verification

| Check | Result |
|---|---|
| The two folders' tests, Windows, on `dcba7f62f` | Test Files 11 passed (11). Tests 1196 passed (1196) |
| The dry run's proofs, by its own function with made-up seams, on `dcba7f62f` | 94 held of 94, in 11 parts |
| ESLint on the two folders, no warning allowed | Exit 0 |
| The lint gate's config on the two folders | Exit 0 |
| The lint gate over the whole repository (`eslint . --config eslint.gate.config.js --max-warnings 0`), on `132882ab7` | Exit 0 |
| Hidden characters in every new or changed code file | None: no character that cannot be seen. What is outside plain ASCII is in comments (rule lines, dashes, middle dots, three ellipses) and one dash in a test's title that session 1 wrote |
| `vite build`, WSL, Node 20, on `ed41f9746` and again on `132882ab7` | Exit 0 both times: 4,335 modules, 129 files. **The same 129 files as main's build** (`ddc05598d`), name and SHA-256, both times |
| The full suite, once, in WSL (Node 20.20.2, `TZ=UTC`, 8 workers, under the shared lock), on `132882ab7`, the commit that first held this record | **Exit 0. Test Files: 2128 passed, 16 skipped (2144). Tests: 61189 passed, 231 skipped (61420).** 604 seconds. It ran after the last code edit (`dcba7f62f`) |
| The commit after it | It changes this file only: this table's rows. The 175 guard files and the two folders' tests are run on it once more, and the pull request's text gives that result |
| The trial merge | `origin/main` is `ddc05598d` (fetched Mon Dec 28, 2026, 2:40 AM Central and again at 3:09 AM) and is in this branch: nothing to merge. Each of the five open drafts merges clean with this branch in memory (`git merge-tree`; nothing checked out, nothing committed): 1257 (`d5f17fe1c`), 1256 (`5dd9934e9`), 1094 (`f6fb0b1fb`), 1070 (`d770cd200`), 980 (`7402df6a1`). None shares a file with this branch, and none changes any of the 117 files the runner's files reach by import, themselves included |

## 17. What was not run, and what was not opened

- **No paid command, and no command of the runner at all.** `run.mjs`, `audit-page.mjs` and `dry-run.mjs` were never executed, not even for their usage lines. Their functions ran under tests and under a scratch script, with a made-up model turn and a made-up judge handed in.
- **The saved prices were not opened.** So the one function that makes the night's rows from them (`practice.mjs:139`) has never run. It follows the read's own practice run. Its first run is the founder's: the practice command without `--founder-said-go`, which makes the rows, loads every case, makes the trial's 30 sentences, prints counts and the most the round can cost, and spends nothing. It needs `--max-old-space-size=4096` and takes a while.
- **No pack was opened**, and none exists for this build to see. No real run reaches a pack's own pin before the pin commit sets it; the comparisons of its bytes are tested on made-up packs.
- **The keys file was not read, and no key was looked for.** The path of the default keys file is under no test, since a test of it would name the real file.
- **No request to OpenRouter's chat endpoint or to the sentences' model.** The judge's request was built and read, never sent. OpenRouter's public model list and its providers' lists were read, with no key.
- **`pd-measurements` and `pd-exam-prints` were not listed.**
- **The emulator rules suite** was not run: no rules file and no file it reads is touched.
- **No browser check:** nothing a player sees changes, and the build's output is the same as main's.

## 18. Known limits

1. **`beyondTheLineOf` counts a number inside a reading's name.** A sentence that says "the 50-day average" is counted as holding a number that code's line does not hold, when the line does not hold "50". The page's row will read higher than a reader may expect. It only counts; no check uses it.
2. **The spent mark goes by the pack's path** (section 11).
3. **A run without the go** loads no adapter and writes nothing, so it cannot find a folder that cannot be written or a step model that differs. The paid run checks both before the first call.
4. **The second judge's answers are not repeatable** (no temperature), and its real cost depends on how much it reasons.
5. **The practice night's rows are made by the scan's own plan of a night.** Whether every line code has three rows that night is not known until the founder's free run prints `by line code, rows and taken`.
6. **A rescued ledger line** (one that could not be written to the print) is kept in the machine's temporary folder and named on the screen. The audit page reads the print's own files only.

## 19. For the tasks that will read this

- **The pin commit** edits `pins.mjs` only: the four packs' sizes and hashes, the sitting's pin, and the second judge's `confirmed`. `run.mjs facts` then prints each value beside what the checkout runs on.
- **Approving the two texts** is a change in the sentence folder (`approved: true`). It moves the hash of the sentence folder's files, which the pin holds, so it comes before the pin commit. Approved unchanged, a text moves neither the judge's version nor anything the judge reads. If a numbered item's words change at approval, the judge's version changes with them, and so does what the trial must be run on: so the texts are settled before practice round 1, which the runner holds anyway (a paid run is refused until both are approved).
- **A change of the judge's words** is a new version and needs a new trial on a new slice: round 2, or a new round with a new go value.
- **If the packs' mix of line codes changes**, the table of 32 in `pins.mjs` follows.
