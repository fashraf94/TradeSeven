# Offered directions: the area step's fix, the harness's link step, and a capital that carries no information: build record

- Date: December 24, 2026 (finished after midnight, Central time)
- Branch: `claude/offered-directions-area-fix`, cut from `origin/main` at `3efc710d3b9a82ebd5f348d0e32c302953df7eba`. The letter names `3498fab63`; main had moved on by pull requests 1238, 1239 and 1241 when the branch was cut. Main had not moved again when this was written.
- The code is final at `2b937e91887b5757ec23a658d5413b8cf0471d4f`. One commit after it, `d5ae337d3b5fab0231042bf3b2de2fc4558fa5e3`, adds test rows only. The planted bugs, the lint gate, the build comparison and the full suite ran on that one. This record comes after both and changes no code.
- Letter followed: "Offered directions: both pages in one paste (the area-step fix, then the capital rule)", the plan thread, December 24, 2026, 8:05 PM CT. Part I is the area step and the harness. Part II is the capital rule. Where they differ, Part II wins.
- **The second paid run was made once**, on December 25, 2026, from 11:41 AM to 11:59 AM CT, on `de4276ec40cee1dfe2b16c6c7b9e6c01e09ea565` (the commit before this line), after the plan thread's page of 11:38 AM CT and the founder's own typed "go". It did not halt. 71 of 72 forms ran whole: one read was aborted after 10 seconds and its form went no further. It spent $4.1037, and both runs together $6.8568 of the $10.00 cap. Its counts page is committed whole, byte for byte as the run wrote it: `docs/audits/20261225_OFFERED_DIRECTIONS_RUN2_COUNTS.md`. Everything below was written before the run and speaks of it as still to come.
- **The repair of December 25, 2026** is in sections 13 and 14: the exam thread's ruling on a name typed first, built as one clause, and the five fixed lines the founder approved. It cost $0: no paid call, no form run again. The code is final at `6a9e43f61fd42cb2a99e338d16f224741da5a8c7`. The full suite ran once on that commit. The record's sections 1 to 12 are as they were written on December 24 and 25, but for four short notes that point here.

VERIFIED means it was checked on the final code in this session. ASSUMED means it was not, and why is said.

## 1. Verdict table

| Question | Answer |
|---|---|
| Is the build finished, up to the stop before the run? | Yes. |
| Does the area step now ask for the area's companies? | Yes: in its search text, its lines and its answer's field descriptions. The words version is 2. The old and new words are side by side in section 3. |
| Does a first capital still turn a direction into an idea? | No. On the 74 short directions, on both lists, a first capital, Title Case and all capitals now take the route small letters take. Before, on the research list, 17, 19 and 25 of them became ideas. |
| Does the rule let anything else through? | Yes, and the letter's own sentences disagree about it. A company's own name typed first ("Union Pacific rivals") is now a direction for at least 42 of the game's 228 companies, as it already is in small letters. **It needs a ruling before the merge** (question 3). **It was ruled on December 25, and the ruling is built: section 13.** It should not touch the run: no text of the 36 names a company, and none of the 72 stored reads changed its route. |
| Does any stored read route differently? | Two of 430, both runs of one read-b case (`RB-T1`), on the research list: an idea became a direction. None of the 72 forms of the first run. |
| Can a player see any of this today? | No. The research form is off for everyone (`SHARED_RESEARCH_FORM_MODE` is `'off'`), and this branch changes no switch. |
| Does the harness take the form one step further? | Yes: one link step when the route's own next step is `link`, and nothing after it. The cap is $10.00 over every real run together. |
| Did a dry run work on the final code? | Yes: 72 of 72 forms ran whole, no request left the machine, no key was read. |
| Did the tests pass? | Yes. The full suite ran once, on Linux, on `d5ae337d3`: exit code 0. Test files: 2,050 passed, 16 skipped, none failed. Rows: 56,637 passed, 231 skipped, none failed. The touched tests are in it: 90 files, 3,710 rows passed and 2 skipped. Those 2 check this PC's own folder paths, so they are skipped on Linux. They pass on Windows, on the same commit. The lint gate over the whole repository: exit code 0. The suite's own last lines are in section 12. |
| Planted bugs | 70 were planted, one at a time, and 69 were caught by a failing row. The one that was not changes no result. All five the letter names were caught. |
| Review | Three fresh readers on another model. The last was told to refute the others' findings, and refuted none. 21 findings, all confirmed. Each was fixed, or stands as a question or a known limit (section 9). |
| Does the live site's bundle change? | Not its code. The site built on Linux from main and from the final commit has 129 files each. 128 are the same, byte for byte. The one that differs is a source map (`sharedResearch-*.js.map`), which holds the text of the changed constants file. |
| What happens next | The plan thread reads the diff and answers questions 1 to 3. The founder types "go" for the second run, or does not. The founder merges. |

## 2. The files changed

| File | What changed |
|---|---|
| `api/_utils/sharedResearch/formPrompt.js` | The area step's search text and its lines |
| `api/_utils/sharedResearch/formSchema.js` | Five field descriptions of the area answer |
| `api/_utils/sharedResearch/formRoute.js` | The capital rule |
| `src/constants/sharedResearch.js` | The area words' version: 2 |
| `api/_utils/sharedResearch/formPrompt.area.test.js` (new) | The area words pinned as text; every other kind held to main's words |
| `api/_utils/sharedResearch/formRoute.capitals.test.js` (new) | The capital rule's rows, with the 74 directions |
| `formPrompt.pin.test.js`, `formSpend.test.js`, `form.direction.test.js` (same folder), `api/forge/shared-research.formRead.route.test.js` | Pins that move with the area words and their version |
| `scripts/experiments/offered-directions-run/`: `drive.mjs`, `seams.mjs`, `run.mjs`, `print.mjs`, `fakes.mjs`, `mocks.mjs`, `offered.run.mjs` | The link step, what became of each name, the counts, the $10.00 cap |
| Same folder: `harness.test.js`, `offeredRun.dry.test.js`, `offeredRun.real.test.js` | Their tests |
| `scripts/experiments/agent-evals/e2-research-exam/`: `formDefinitions.mjs`, `formHarness.mjs`, `run.mjs`, `directionsA.mjs` | A case can ask to stop after its read |
| Same folder: `directionsExam.test.js` | Its tests |

No fenced file was changed. No switch, no database rule, no store and no schedule was changed. `form.js`, `formWords.js`, the 36 texts of the catalogue and the approved lines are as they were.

## 3. The area step's words, old and new

The ruling: "The area's companies are the ones whose own business the area names." The words below are taken from main's code and from the final code by a script, not typed.

### The search text

| | Text |
|---|---|
| Old | which companies sell into [the area], and who buys from them: [the player's words] |
| New | the main listed companies in [the area], what they sell and who pays them: [the player's words] |

### The step's lines

**Line 1**

- Old: This step looks in the area the player named. The player stated no idea to test, so there is no money flow and no premise: find who sells into this area. Work in this order:
- New: This step looks in the area the player named. The player stated no idea to test, so there is no money flow and no premise: find the area's companies. The area's companies are the ones whose own business the area names. When the area names a product or a service, they are the companies that make or provide it. When the area names a kind of business, they are the companies that run that business, and their customers are whoever pays them. A company that sells goods, equipment, software or services to the area's businesses is not one of the area's companies: it goes to context, with one line on why. The one exception is an area whose own words name supplying (equipment or parts for something): there the suppliers are the area's companies. Work in this order:

**Line 2 (unchanged)**

- 1. findings: at most 6, each one fact a search item states in at most 250 characters, citing its item number. A fact no item states is not written.

**Line 3**

- Old: 2. sellers: every company the search shows selling into the area, by name, with its symbol only from the list.
- New: 2. sellers: every one of the area's companies the search shows, by name, with its symbol only from the list. A company that runs the business the area names belongs here: never file it as a buyer of the area.

**Line 4**

- Old: 3. candidates: at most 3 companies on the list that sell into the area, each with role Product owner or Supplier, a sells line (what it sells into the area and who buys it) and one link: a finding about that one company, from this step or on the record. Name the listed sellers into the area even when no item in this step names them: give such a candidate link null, and the next step searches for each missing link. A company the player names is never a candidate here. ifRight: gains when growth in the area brings that company more sales; loses when it is losing customers, share or sales in it. Only a company that gains is a candidate.
- New: 3. candidates: at most 3 of the area's companies on the list, each with role Product owner or Supplier, a sells line (what it sells and who pays it) and one link: a finding about that one company, from this step or on the record. Name the area's listed companies even when no item in this step names them: give such a candidate link null, and the next step searches for each missing link. A company the player names is never a candidate here. ifRight: gains when growth in the area brings that company more sales; loses when it is losing customers, share or sales in it. Only a company that gains is a candidate.

**Line 5**

- Old: 4. context: the other companies named or found (a buyer, a partner, a competitor, a company off the list), at most 5, each with one line on why.
- New: 4. context: the other companies named or found (a company that sells to the area's businesses, unless the area's own words name supplying; a customer; a partner; a company off the list), at most 5, each with one line on why. A company in the business the area names is one of the area's companies: never write it here as a buyer of the area.

**Line 6**

- Old: 5. plain: one or two plain sentences on what the search shows. When no company on the list sells into the area, say so plainly.
- New: 5. plain: one or two plain sentences on what the search shows. When none of the area's companies is on the list, say so plainly.

### The area answer's field descriptions

21 descriptions; 5 changed, 16 unchanged (21 on main; fields added or removed: 0).

**`sellers`**

- Old: Every company the search shows selling into this area: by name, with its symbol only from the list.
- New: Every one of the area's companies the search shows, the companies whose own business the area names: by name, with its symbol only from the list. A company that runs the business the area names belongs here, never among the area's buyers.

**`candidates`**

- Old: At most 3 companies on the list that sell into this area: each one gains as the area grows.
- New: At most 3 of the area's companies on the list: each one gains as the area grows. Never a company that sells goods, equipment, software or services to the area's businesses, unless the area's own words name supplying.

**`candidates.sells`**

- Old: What it sells into this area and who buys it, one sentence, at most 200 characters.
- New: What it sells and who pays it, one sentence, at most 200 characters.

**`context`**

- Old: At most 5 companies named or found that are not candidates (buyers, partners, competitors, companies off the list).
- New: At most 5 companies named or found that are not candidates (companies that sell to the area's businesses, unless the area's own words name supplying; customers; partners; companies off the list). Never a company in the business the area names as a buyer of the area.

**`plain`**

- Old: One or two plain sentences on what this search shows. If no company on the list sells into this area, say so plainly.
- New: One or two plain sentences on what this search shows. If none of the area's companies is on the list, say so plainly.

Schema size as sent: 3568 bytes on main, 3968 now.

**The version.** `FORM_AREA_WORDS_VERSION` went from 1 to 2 (`src/constants/sharedResearch.js:310`). A stored form keeps the version it was written under, and so do the recorded fixtures. The read's words are still version 1 and the form's version 3.

**The cost of the longer words.** The answer's schema grew by 400 bytes and the step's six lines by about 860. At the model's price that is less than a tenth of a cent for each area step.

**What holds the words in place** (`formPrompt.area.test.js`, and the last one in `offeredRun.dry.test.js`; VERIFIED):

- The search text, the six lines and the five changed descriptions are pinned as text.
- No text of the area step holds "sell into", "sells into" or "selling into".
- Every text that sends a seller to the area's businesses elsewhere also carries the one exception, "supplying".
- Every other kind's words are held to hashes taken from main's own code: find, link, fill, retry, the read, and the sixteen area descriptions that did not change.
- No catalogue id, catalogue text or spare text is in the step's words. The words needed no example, so there is none in them.

## 4. The capital rule, as built

`capitalsLoweredOf` (`formRoute.js:105`) lowers the capitals that carry no information. `countsIn` (`formRoute.js:124`) then reads the text again: a company read by `strict` counts only if it is still named by strict, everyday or lower case. It is used in two places, both only for a read the model calls a direction or "none":

- the player's own words (`formRoute.js:208`)
- the model's area words (`formRoute.js:224`)

| The letter's case | What the code does | Example |
|---|---|---|
| The first word | Its first letter is lowered, and nothing else in it | "Uranium" is read as "uranium" |
| A first word wholly in capitals, two letters or more, in ordinary text | Kept | "GO stores are expanding" stays an idea |
| A one-letter first word | Lowered | |
| Every word begins with a capital | The first letter of each word whose other letters are small is lowered | "Cloud Storage" is read as "cloud storage" |
| A word wholly in capitals inside such a text | Kept | "Chips Like NVDA" stays an idea |
| The whole text in capitals | Everything is lowered | "ELECTRICITY FOR DATA CENTERS" is a direction |
| A capital inside ordinary text | Kept, with its full weight | "rivals of DoorDash" stays an idea |

**One thing the letter does not spell out.** The route already let the model repeat, in its area words, a company's name that the player's words hold only as a whole phrase ("waste management stocks"). With a first capital that name is read another way and the exemption was lost, so the same words became an idea. The exemption now looks at the player's words both as typed and lowered. Without it the letter's promise ("exactly what a player typing the same words in small letters gets today") would not hold.

**What the rule also lets through.** The strict reading looks only at the first letter of a company's name. When the name opens the text, that letter is the first capital, so the letter's own test ("lower those capitals and read again") undoes a name typed in full:

| The text, with the model calling it a direction | List | Main | Now |
|---|---|---|---|
| "[Name] rivals", a game company | both | an idea for 226 of 228 | an idea for 184: 42 are now directions, 33 of them names of two words or more |
| "[Name] rivals", a research-only company | research | an idea for 2,226 of 2,241 | an idea for 743: 1,483 are now directions, 779 of them names of two words or more |
| "rivals of [Name]", any company | research | an idea for 2,452 of 2,469 | the same |
| the model's area is "[Name]" alone, which the player never typed, a game company | both | an idea for 226 of 228 | an idea for 172 |
| the model's area is "[Name]" alone, a research-only company | research | an idea for 2,226 of 2,241 | an idea for 217 |

Every text that moved is already a direction on main when it is typed in small letters. A company the player's own words name still goes to context and is never proposed. Each company is counted once, by its listed name. A shorter name can do the same ("American Water rivals"), so 42 is the least it can be.

The letter says two different things about such a name, so this is question 3 and not a decision of mine. Rows in `formRoute.capitals.test.js` hold what is built.

**What did not change.** VERIFIED by rows and planted bugs:

- A read the model calls an idea stays an idea, and an event word or a figure still forces one.
- The `one_company` branch reads names as typed.
- `named` is stored with every reading, capitals as typed.
- A game company that the hand list or the everyday names read ("nvidia chips") is an idea in every casing. The letter says this of every game company. It was not so on main either: in small letters, all 42 above are directions there today. That comes from earlier rulings, not from an oversight. Seven of them were ruled off the hand list, which the founder approved on December 13. The other 35 are read in small letters only as a whole phrase, and the route leaves such a text to the model on purpose ("waste management stocks").

**Version.** The route's rule has no version constant of its own, so none was raised. The `wordsVersion` a route stores is the read's words, and those did not change.

## 5. The harness

`scripts/experiments/offered-directions-run/`:

- **One more step.** After the area step, when the route's own function says the form's next step is `link`, the driver makes that one step through the same handler, seams, tickets and ledger. It asks once and never again. No choice, no fill and no plan is ever posted. A form with nothing waiting ends after its area step, as before.
- **What became of each waiting name.** The record and the print say it, name by name: a candidate, still waiting, context with its reason code, or left out because the form's context was full. The last one is an outcome the form can produce that the letter does not list.
- **The counts page** adds, by numbers only: link steps asked for, run and failed; names waiting before and after; what they became; and forms by candidates kept after the last step.
- **The bar did not move.** "Brought back fewer than two" is still read from the form as its area step left it, so the two runs can be compared.
- **The cap** is $10.00 over every real run together (`seams.mjs:51`). The first run's $2.7531 counts against it. A link step's search and its model call each pass the same largest-charge check before they are sent, and each refusal has its own test row.
- **Dry mode** runs the link step too, and lets no request through.

### The dry run on the final code

| What | Count |
|---|---|
| Forms that ran whole | 72 of 72 |
| Link steps asked for, run, failed | 72, 72, 0 |
| Model calls and searches answered by the made-up fakes | 216 and 144 |
| Requests the guard let through, and refused | 0 and 0 |
| Keys read | none |
| Halted | no |

Its answers are made up and say nothing about any text.

### The second run's command and expected cost

**Not to be run without the plan thread's word and the founder's typed "go".** From the branch's folder:

```
OD_MODE=real OD_FOUNDER_SAID_GO=yes OD_OUT=<a new folder's name> node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/offered-directions-run/vitest.offered.config.mjs
```

**Expected: about $4.30.** The likely range is $2.80 to $5.30.

- The read, the area search and the area call cost $2.75 for 72 forms in the first run. The longer words add less than ten cents.
- In the first run, 53 of the 72 forms had names waiting after the area step. The four link steps of the December 16 sitting cost $0.0281 each on average, search and model call together ($0.0276 to $0.0289, read from its saved records, numbers only). 53 of them come to about $1.50.
- If no form has names waiting, the run costs about $2.80. If all 72 do, about $4.80, or $5.30 if each link step costs as much as an area step.
- $7.2469 is left under the cap, so the expected run fits.
- The cap cannot be passed. If every call cost the largest charge it can, about $0.25 a form, the run would halt after about 28 forms. The first run's model calls cost 42% of theirs, and its searches 12%.
- The first run took 13 minutes. This one should take about 20.

All 36 texts run again, twice each, run 1 over all 36 before run 2.

## 6. The three free proofs of the capital rule

### Proof 1: every stored read, through main's route and the new one, on both lists

| Stored reads | How many | Main's route gives the stored route again | Differences, research list | Differences, game list |
|---|---|---|---|---|
| read-a | 288 | 288 | none | none |
| read-b (the read-step pack) | 48 | 48 | `RB-T1`, run 1 and run 2: idea (`names_company`) before, direction after | none |
| directions-a | 22 | 22 | none | none |
| the 72 forms of the first run | 72 | 72 | none | none |

**The files used are not committed files.** The letter says to use committed files by name, but the model's answers of those sittings were never committed. The saved run folders on this PC were read by name: records and requests only, no print and no chat page. None of them is under `scripts/experiments`.

- read-a: `.claude/worktrees/adoring-noyce-80344b/scripts/output/agent-evals/e2-research-exam/sittings/read-a/real-read-a-1`
- read-b: `.claude/worktrees/determined-greider-189d54/scripts/output/agent-evals/e2-research-exam/sittings/read-b/run-20261216`
- directions-a: the same worktree, `sittings/directions-a/run-20261216`
- the 72 forms: `C:/Users/fashr/pd-measurements/offered-directions/runs/real-20261224-1/records`

### Proof 2: the 74 short directions, in five casings

Ideas out of 74, before and after, with the model's answer held the same:

| Casing | Research list, model says direction | Research list, model says none | Game list, model says direction | Game list, model says none |
|---|---|---|---|---|
| small letters | 0 to 0 | 0 to 0 | 0 to 0 | 0 to 0 |
| a first capital | 17 to 0 | 17 to 0 | 1 to 0 | 1 to 0 |
| Title Case | 19 to 0 | 19 to 0 | 1 to 0 | 1 to 0 |
| all capitals | 25 to 0 | 25 to 0 | 1 to 0 | 1 to 0 |
| small letters, the area in Title Case | 17 to 0 | 0 to 0 | 1 to 0 | 0 to 0 |

For each of the 74, on both lists, the route with a first capital and the route in Title Case equal the route in small letters. None differs. The counts before are the letter's own.

**All capitals, apart.** Of the 25 on the research list, eight were read by a word that is itself a listed symbol: gold mining (GOLD), electricity for data centers and power for data centers (FOR), car insurance and car parts (CAR), fast food (FAST), life insurance (LIFE), rare earth metals (RARE). They are directions now too.

**The last five**, before and after. Where a cell says "idea to direction", the company is still stored in `named`, so it still goes to context.

| Text | List | small letters | first capital | Title Case | all capitals | small letters, area in Title Case |
|---|---|---|---|---|---|---|
| american water | research | direction | idea to direction | idea to direction | idea to direction | idea to direction |
| american water | game | direction | idea to direction | idea to direction | idea to direction | idea to direction |
| first solar power | research | direction | idea to direction | idea to direction | idea to direction | direction |
| first solar power | game | direction | direction | direction | direction | direction |
| global payments | research | direction | idea to direction | idea to direction | idea to direction | direction |
| global payments | game | direction | direction | direction | direction | direction |
| dollar stores | both | direction | direction | direction | direction | direction |
| target shoppers | research | direction | idea to direction | idea to direction | idea to direction | idea to direction |
| target shoppers | game | direction | direction | direction | direction | direction |

"american water" on both lists, and "global payments" on the research list, open as a company's own form in every casing, before the read step. The rows above say what the route would do, and those texts do not reach it.

### Proof 3: the table test, in my own words

`formRoute.capitals.test.js` has 161 rows, the 74 directions' own among them. The table's texts are made up. Every kind the letter lists is there:

| The letter's kind | A row |
|---|---|
| A first-word capital of an ordinary word that begins a listed name | "Paper cups and plates": a direction |
| Title Case | "Paper Cups And Plates": a direction |
| All capitals | "PAPER CUPS AND PLATES": a direction |
| The same word with its capital in the middle | "cups made of Paper": still an idea |
| A game company's name first | "Nvidia chips for servers": still an idea |
| A symbol in capitals in the middle | "i like the cups that CCK makes": still an idea |
| A model area in Title Case that repeats the player's words | a direction |
| A model area that adds a company in ordinary case | "paper cups from Crown": still an idea |

Two of these kinds hold for the names in the rows and not for every name: "a game company's name first" and "a model area that adds a company in ordinary case". Where the company's name opens the text or the area, and only its capitals give it away, the answer is now a direction (section 4, question 3).

## 7. The two answers for the exam thread

**1. Can the sitting's harness stop a case after the read step? Yes, now.** Before this branch only a whole sitting could (read-a and read-b), not one case inside a sitting that runs whole forms.

- A case asks for it with one field in its row: `"stopAfter": "read"` (`formDefinitions.mjs:213`).
- That form is opened and read: one model call, no search. It stops there as `read_only`, with the route the read stored, and it is counted.
- Any other value in the field is refused before anything is sent, so a misspelt ask cannot run a whole form by accident.
- A read cost $0.0027 on average in the first run, so 16 sentences run twice (32 reads) should cost about $0.09. The most the plan allows for them is $0.22.
- A sentence that names one company outright opens as that company's form. It sends no read, and stops as `no_read`.
- The page and the bars D-1 to D-4 name such forms and leave them out, because no step ran in them. D-5, the route table and the count of "none" read their routes.

**2. Which list do the sitting's forms run on? The research list,** the pilot's. All 430 stored reads above opened on it: read-a, read-b, directions-a, and the first run's 72 forms.

## 8. Planted bugs

70 bugs were planted on `d5ae337d3`, one at a time in each of four plain git worktrees on Linux. A worktree holds committed files only, so nothing was copied from `scripts/experiments` as it lies on this PC. Each file was edited back to its exact text, checked by hash. **69 were caught, every one by a failing row,** none by a crash or a file that would not load. Eight control runs with nothing planted stayed green.

| Where | Planted | Caught |
|---|---|---|
| The area step's words, and the other kinds' words | 13 | 13 |
| The capital rule | 22 | 21 |
| The run's harness and its pages | 21 | 21 |
| The exam's harness and its page | 14 | 14 |

- **The letter's five for the capital rule** were all caught: the rule applied to an idea reading, the rule applied to the `one_company` branch, a mid-sentence capital lowered, `named` stored lowered, and the area words not read by the rule.
- **The one not caught** removes a shortcut for a text with no capital to lower. It changes no result, because the same answer is then worked out the long way. It is an equal program, not a gap in the tests.

## 9. Review

Three fresh readers, all on Sonnet and none of them the builder's model. (The builder was Claude Fable 5.2 up to `7d436e535` and Claude Opus 5.6 after it.) Each had the letter whole, a list of files by name, and leave to read only. They got no snapshot of their own, because Part I says no snapshot may copy `scripts/experiments`.

1. **The first reader** read the whole branch at `d2f55dc6e`: 7 findings.
2. **The second reader** read the four commits that answered them: 8 findings. The same reader then read the next three commits: 3 findings.
3. **The refuter** was told to prove the 18 grades wrong, and to read the last two commits first. It refuted none. It called 16 settled and two not settled: 1-7 (it had not seen this record's words for all the fixed lines) and 2-7 (a row was still missing). It listed four new items. One of them is 2-7's missing row, so the table has three new rows for it.

The last commit, `d5ae337d3`, answers the refuter with test rows only. No reader has read it.

21 findings: 21 CONFIRMED, 0 REFUTED. Each was checked against the code before anything changed.

**What the readers did beyond their briefs.** The second reader called two more pure functions, searched the constants file and ran `git status`, `git log` and `git diff`. The refuter ran `git show` on some commits without naming one file, read `formWords.js`, searched the constants file, and asked its advisor tool once. No file with a barred name is in any of those commits. Neither changed anything in the repository.

| # | Finding | Grade | What was done |
|---|---|---|---|
| 1-1 | A first capital lost the exemption for a name the model repeats: "Global payments" became an idea where small letters gave a direction | CONFIRMED | Fixed, with rows |
| 1-2 | A form stopped after its read moved the bars D-1 to D-4 as if it had run whole | CONFIRMED | Fixed: the bars leave it out and name it |
| 1-3 | A first word with a capital inside it ("DoorDash") kept its first capital, against the letter's case 1 | CONFIRMED | Built to the letter; question 6 |
| 1-4 | A header comment in `print.mjs` was untrue about a failed link step | CONFIRMED | Fixed, with a row |
| 1-5 | One of the link step's two cap refusals was never tested | CONFIRMED | Two rows |
| 1-6 | "only" in the candidates description said more than the lines | CONFIRMED | Removed |
| 1-7 | `area_not_proposed` reads wrong after the fix | CONFIRMED | No code change, as the letter says; words proposed for it and four more |
| 2-1 | The row "one link step and no more" could not fail | CONFIRMED | Rewritten |
| 2-2 | The exam page never said why a bar left a form out | CONFIRMED | Fixed: it says so first |
| 2-3 | Two forms read on the route alone counted as "the same stock" | CONFIRMED | Fixed: "not read" |
| 2-4 | A comment gave a wrong reason | CONFIRMED | Reworded |
| 2-5 | No row had D-4's own case asking | CONFIRMED | A row |
| 2-6 | "Waste Management stocks" is a direction | CONFIRMED | It follows the letter's test; question 3 |
| 2-7 | No row held that only the first letter of the text is lowered in ordinary text | CONFIRMED | Two rows. The refuter showed they were not enough, and a third settled it |
| 2-8 | The context line and description gave the area rule without its one exception | CONFIRMED | Fixed, with a row that holds the two together |
| 3-1 | The exam page printed "chosen no stock" for a form that stopped after its read | CONFIRMED | Fixed: "stock not read" |
| 3-2 | Such a run that was not counted printed "Candidates: none" | CONFIRMED | Fixed: "not read" |
| 3-3 | A row's title was untrue | CONFIRMED | Reworded |
| 4-1 | A game company's own name, typed first, is a direction | CONFIRMED | Counted over every listed company; pinned as built; question 3 |
| 4-2 | So is a model area that is a company's own name | CONFIRMED | The same |
| 4-3 | A console line still prints `chosen none` for a form that stopped after its read | CONFIRMED | Left (section 11) |

## 10. Questions

### To settle before the go

1. **May the link step keep its own words for this run?** They still speak of an idea, and a direction has no idea to be right. The letter says not to change them, so they are as they were:
   - Its search asks "what they sell for this, and who buys it" (`formPrompt.js:176`).
   - Its line says a candidate "gains when the player's idea being right brings it more sales", and "Only a company that gains stays a candidate" (`formPrompt.js:66`).
   - Its answer's field says "What it sells into the idea and who pays for it" (`formSchema.js:95`).

   My advice is to leave them. On December 16 the same words ran on three directions, and all five names that were waiting became candidates. The counts page will show what becomes of each waiting name this time.
2. **Is proof 1 good enough?** The letter asks for committed files. The model's answers of those sittings were never committed, so the saved run folders were read by name (section 6). The December 16 folder was read once more, by a script that printed numbers only, for what its link steps cost and what became of the names that waited.

### To settle before the merge

**Question 3 was ruled on December 25, 2026, and the ruling is built: section 13.** What follows is the question as it was asked.

3. **Should a company's own name, typed first, still make a direction an idea?** The same goes for a model area that opens with a company's name. "Union Pacific rivals" is the example, and section 4 has the counts. The letter says both:
   - **A direction. This is what is built.** The test in code: "lower those capitals and read again. The company counts only if it is still named by strict, everyday or lower case." And: "exactly what a player typing the same words in small letters gets today". Proof 2 asks the same of "American water" on the game's list, where it is a game company's name.
   - **An idea.** "Game companies stay caught in any casing by the hand list and the everyday names." In proof 3: "a game company's name first: still an idea", and "a model area that adds a company in ordinary case: still an idea". And: "A capital inside text written in ordinary case keeps its full weight." What the letter gives up knowingly is only "a company found only on the wider list, named by one word".

   My advice is to run on what is built, and to rule before the merge. If such names should be ideas when they are typed with their capitals, each repair has a cost:
   - **A clause in the rule.** In ordinary text, a capital on a later word of the name keeps its weight. That brings back 32 of the 42, or 34 if a capital after a hyphen counts ("Coca-Cola"). It leaves "Phillips 66" and the seven one-word names ("Dow", "Match", "News" and four more). Small letters stay as they are. This rule would lie between main's and the one built here, and those two already agree on all 72 stored reads, so no route of the first run would move.
   - **More names on the hand list or among the everyday names.** This would catch small letters too, and so it would undo the earlier rulings (section 4). Some of the 35 are ordinary areas, such as "waste management" and "public storage", and they would become ideas however they are typed. Both lists are also read outside the route. The stored reads would have to be replayed.

### For the exam thread, before its next sitting

4. **`directions-a` will not run on this code.** That sitting is declared for area words version 1, and its harness refuses any other. The declaration was left alone. The next sitting has to declare version 2.
5. **The bars and forms read on the route alone.** D-1 to D-4 leave them out. That is the careful choice. The next sitting may want its own bars.
6. **Two smaller readings of the capital rule, built to its letter:**
   - "DoorDash rivals" becomes a direction, because that name is read only by its own capitals and the first one is lowered. "rivals of DoorDash" stays an idea, and so does "FedEx trucks", which is read in any casing.
   - Capitals the letter does not name keep their weight. With a second sentence that begins with a capital, 1 of the 74 still becomes an idea on the research list. With only the last word capitalized, 2 do.

### For the founder: five fixed lines that read wrong after the fix

**The founder approved all five on December 25, 2026, and they are changed: section 14.** What follows is the proposal as it was written.

None was changed. The first three are the letter's. The last two were found on the way.

| Where | Now | Proposed |
|---|---|---|
| `form.js:778`, `area_not_proposed` | It sells into this area, but it was not proposed as a candidate. | It is one of this area's companies, but it was not proposed as a candidate. |
| `form.js:779`, `area_not_seller` | It was named here, but not among the sellers found in this area. | It was named here, but it is not one of this area's companies. |
| `formWords.js:123`, `FORM_NO_AREA_SELLER` | No company on the list was found selling into this area. | None of this area's companies was found on the list. |
| `ideaEvents/words.js:34`, `READ_DIRECTION_LINE` | Your words were read as an area, so the research looks for companies selling into it. | Your words were read as an area, so the research looks for the companies in it. |
| `ideaEvents/words.js:41`, `STEP_AREA_LINE` | The research looked for companies selling into this area. | The research looked for this area's companies. |

## 11. What differs from the letter, and known limits

- **More of the exam's harness changed than the letter asked for.** The letter asks for the stop after the read, with a test. The way `directions-a`'s bars and page read such a form was changed too, because without it they counted a form that ran no step as a miss or a match. With no case asking, the facts, the readings and the page are the same as main's, but for one new list in the readings that is then empty: checked on three dry runs and 2,000 mixed-up variants of their facts, page text against page text.
- **The folder guard's list is unchanged.** Rows that read the catalogue moved into a test file the guard already lists.
- **One progress line was left.** For a case that stops after its read, the exam harness's console still prints `candidates [] chosen none steps none` before `stop read_only`. It is not on any page.
- **The catalogue's own test** still reads names in the 36 texts more strictly than the route now does. That is the safe side, and it was left.
- **The dry run** uses one real company of the game's list as a stand-in, so that the link step has a name to work on. It says nothing about that company.
- **Files read twice.** This session's context was summarized partway, and some files read before that were read again.
- **ASSUMED:** that a link step in this run costs what the four of December 16 did, and that about as many forms will have names waiting as in the first run. The new area words may change that number.

## 12. Commands

```
# the touched tests (Windows)
node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run scripts/experiments/offered-directions-run scripts/experiments/agent-evals/e2-research-exam api/_utils/sharedResearch api/_utils/offeredDirections api/_utils/ideaEvents api/forge/shared-research.formRead.route.test.js

# the full suite (WSL, Node 20, a plain worktree of the commit)
TZ=UTC flock /tmp/pd-suite.lock node node_modules/vitest/vitest.mjs run --maxWorkers=8

# a dry run, safe at any time
OD_MODE=dry OD_OUT=<a new folder's name> OD_OUT_PARENT=<a scratch folder> node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config scripts/experiments/offered-directions-run/vitest.offered.config.mjs
```

The full suite's own last lines, on `d5ae337d3` (Linux, Node 20, UTC, 8 workers):

```
exit=0
Test Files  2050 passed | 16 skipped (2066)
Tests  56637 passed | 231 skipped (56868)
Start at  06:13:59
Duration  669.20s (transform 114.04s, setup 0ms, import 863.53s, tests 3914.94s, environment 259.91s)
```

## 13. The repair of December 25, 2026: a capital on a later word of a name

- Page followed: "Offered directions: after the run, the exam thread's four rulings and one small repair", the plan thread, December 25, 2026, 11:41 AM CT, changed 1:47 PM and 1:48 PM CT.
- Cost: $0. No paid call was made and no form was run again.
- The repair is four commits: `c6f7cbcf6` (the clause), `2ca40080f` and `ca8d7c615` (what a reader found, round by round), and `6a9e43f61` (comment lines only). Every number in this section is from the last of them, unless a line names another.

### The ruling, and the clause that builds it

Question 3 of section 10 is ruled. The exam thread's words: "A capital on a later word of a name is a capital inside the sentence, so it keeps its weight: 'Home Depot rivals' stays an idea, as on main today. Title Case and all capitals stay as built." And, ruled the same day at 1:55 PM CT: "A capital after a hyphen inside a name counts as a later word's capital."

The clause is `namedFirstWithALaterCapital` (`api/_utils/sharedResearch/formRoute.js:182`), read by `countsIn` (line 206). The rule of December 24 stopped counting a company that the strict test names only by a capital that carries no information. The clause counts it again in one case:

- the text is in ordinary case (not every word with a capital, not wholly in capitals);
- its first word begins with a capital;
- from that word on, the typed words are the listed name's own words, in the name's order, starting at any word of the name ("Home Depot" for a name listed as "The Home Depot Inc");
- and one of those words after the first holds a capital.

`countsIn` serves the player's words and the model's area words, so the clause reads both.

| Typed | Main | As built on Dec 24 | Now |
|---|---|---|---|
| "Union Pacific rivals" | idea | direction | idea |
| "Union pacific rivals" (the first capital alone) | idea | direction | direction |
| "union pacific rivals" | direction | direction | direction |
| "Union Pacific Rivals", "UNION PACIFIC RIVALS" | idea | direction | direction |
| "Coca-Cola rivals" | idea | direction | idea |
| "Coca-cola rivals" | idea | direction | direction |
| "Dow rivals" | idea | direction | direction |
| "Dow Inc rivals" (a word of its listed name, with its capital) | idea | direction | idea |
| "Dow Chemical rivals" (a capital on a word that is not its name's) | idea | direction | direction |
| "Phillips 66 rivals" (the later word has no capital to carry) | idea | direction | direction |
| "Union Pacific's, and its rivals" | idea | direction | idea |
| "Union Pacific,and its rivals" (no space after the comma) | idea | direction | idea |
| a model area "Union Pacific rivals", for the words "freight trains" | idea | direction | idea |
| a model area "Union Pacific" and nothing else (every word capital) | idea | direction | direction |

The clause can only bring back an idea that main gives. It adds to what the strict test counts, and main counts every strict reading, so no text is an idea now that is not one on main. The sweeps below found none.

`capitalsLoweredOf` now reads a text's casing through one helper, `casingOf` (line 107), which the clause shares. Its results are unchanged: its own rows pass as they were.

### How the clause reads a name's words

The first clause compared words too strictly, and a reader found it (below). The clause now reads words the way main's own name reader spells them:

- **A listed name's words** end at white space and at a hyphen or dash. That is the ruling: it names the hyphen and no other mark.
- **A typed text is read two ways.** Once like a listed name. And once with its words ending where main's name reader ends them, at every mark but "&" and an apostrophe. So a mark typed with no space after it does not hide a word: "Union Pacific,and its rivals".
- **Each word is compared in two spellings:** with its apostrophes left out ("Macys" is "Macy's"), and with a possessive ending left off too ("Pacific's," is "Pacific").
- **A "&" that stands alone is the word "and"**, in the typed text and in the listed name. A listed name may also be read without its "and" or "&" ("Church Dwight" for "Church & Dwight"). An "and" that the listed name does not hold is an ordinary word: "Match and Group chats" is a direction.

**My readings, beyond the letter's examples.** The letter's examples are names typed exactly as listed. Reading a possessive ending, a missing apostrophe, "and" for "&" and a mark with no space as the same name is my reading of "a company's name typed first". Each brings back only an idea that main gives. The "and" and "&" forms touch companies of the research list only: no game company's route depends on them.

**Limits kept on purpose:**

- A capital inside the first word is not a later word's capital. "DoorDash rivals" stays a direction, as built.
- A capital after a mark that is no hyphen, inside one word of a listed name, is not a later word's capital. "Monday.Com rivals" stays a direction, and a row holds it there. Of the research-only names still directions, 105 hold a capital inside a word or after such a mark. None is a game company.
- The clause passes over a full stop or a comma between two words of a name. "Match. Group chats are growing" is an idea, as on main.
- A model area that is a bare name with every word capital stays a direction. That is the ruling's "Title Case and all capitals stay as built".

**One miss, left.** A listed word that itself holds a mark, typed as listed and then followed by a mark with no space ("Alarm.com Holdings,and rivals"), is still a direction, where main gives an idea. Neither way of reading the text matches it. Ten names are missed this way, all on the research list only. With the space typed, each is an idea. The comments over the clause name the case.

**One typed form changed between the first clause and now, on purpose.** A "&" typed where the listed name holds none ("Kinder & Morgan rivals") was passed over by the first clause, so that text was an idea. A "&" is a word now, so it is a direction, as "Kinder and Morgan rivals" is. By the reader's sweep this is 17 of the game's names and 1,392 research-only names. No stored read depends on it: on the first clause, none of the 502 stored reads differed from the route as built.

### The counts, over every listed company

"[Name] rivals", where the name is the listed name without its company-form words and without a leading "The":

| Companies | An idea on main, a direction as built on Dec 24 | Brought back by the clause | By a later word's capital | By a capital after a hyphen only | Still a direction |
|---|---|---|---|---|---|
| The game's 228, on either list | 42 | 34 | 32 | 2 | 8 |
| The 2,241 found only on the research list | 1,483 | 783 | 774 | 9 | 700 (693 of them one word) |

- **The two game companies the hyphen brings back:** Coca-Cola and Sherwin-Williams.
- **The eight game companies whose own name, typed first with its capitals, is still a direction:** Progressive, Phillips 66, Booking, Dow, Mosaic, Southern, Match, News. Seven are one word. The eighth has a number for its second word. The word after the name does not matter: "rivals", "stock" and "and its suppliers" give the same eight.
- Typed with the whole listed name, seven of the eight are ideas again, because the listed name has a later word with a capital ("Dow Inc", "Booking Holdings", "Match Group"). Only "Phillips 66" is left.
- Two more game names are directions when typed first, and were on main too, so the rule did not cause them: "Williams" and "Packaging Corp of America".
- Controls, the route now against the route as built, over every company on both lists: the name with its later capitals in small letters, every word with a capital, all capitals, small letters, and the name inside the text ("rivals of [Name]"). None differs.
- A model area that is the name alone: the rule of Dec 24 moved 54 of the game's names, and the clause brings back 1, a name with a small word inside it, whose text is in ordinary case ("Bank of America"). The others are texts where every word has a capital, which stay as built.

The same names in other typed forms. "Back" is how many of the moved names are ideas again:

| Typed form | Companies | Moved by the rule of Dec 24 | Back, first clause | Back, now |
|---|---|---|---|---|
| "[Name],and its rivals" (no space after the comma) | the game's 228 | 42 | 0 | 34 |
| | research-only 2,241 | 1,482 | 88 | 782 |
| "[Name]'s, and its rivals" | the game's 228 | 42 | 0 | 34 |
| | research-only 2,241 | 1,470 | 89 | 777 |
| "and" typed for the name's "&" | research-only, 44 names | 24 | 17 | 24 |
| the name's "&" left out | research-only, 44 names | 24 | 24 | 24 |
| an "and" the name does not hold ("Kinder and Morgan rivals") | the game's 119 names of two words or more | 6 | 0 | 0 |

Over thirteen typed forms and every listed company, no name the first clause brought back is a direction now, and no text is an idea that main does not give. The thirteen: the name as above; the whole listed name; the name followed by a comma with no space, or by a possessive ending and a comma; the name with its full stops left out, or typed as spaces; with its "&" left out, or typed as "and"; with its "and" left out, or typed as "&"; with its other marks left out, or typed as spaces; and with an "and" it does not hold.

### The proofs again

**Proof 1.** The same stored reads, with the second run's 72 added. The script printed and wrote ids, counts and route names only. The read-b folder was read once for this, as the exam thread allowed. **That pass ran on the first clause, `c6f7cbcf6`, before the reader's findings. A second pass over the read-b folder ran on the last commit: it is below the table.**

| Stored reads | How many | The route gives the stored route again | Differs from main's route | Differs from the route as built |
|---|---|---|---|---|
| read-a | 288 | 288 | none | none |
| read-b (the read-step pack) | 48 | 46 | `RB-T1`, run 1 and run 2: still directions | none |
| directions-a | 22 | 22 | none | none |
| the 72 forms of the first run | 72 | 72 | none | none |
| the 72 forms of the second run | 72 | 72 | `nuclear-power`, run 2 (below) | none |

- No read moved from the route as built: 0 of 502, on either list.
- `nuclear-power`, run 2: main's route would have made it an idea by the model's area words. The area has five words in ordinary case and begins with a capital, and main's strict test read a company from that first capital alone. This is what the rule of Dec 24 was for. The clause does not touch it.

**What holds for the last commit.** The read-a and directions-a folders were not opened a second time. The read-b folder was, once more, on the exam thread's later word (the last bullet).

- 499 of the 502 reads take the same route on main and as built. The route now can only lie between those two, so they cannot have moved.
- `nuclear-power`, run 2, is in this build's own run folder. It was replayed on the last commit: still a direction.
- **`RB-T1`, run 1 and run 2, are still directions on the last commit.** The first stop report asked for one more pass, because the clause was widened twice after the first one. The exam thread allowed it (the plan thread's page of December 25, 2026, 5:00 PM CT): one pass over every stored read of the read-b folder, on `6a9e43f61`. It ran once, at 5:03 PM CT, by the same script, which printed and wrote ids, counts, list names and route names only. The folder was not opened again after it. Its counts:
  - 48 stored reads, all opened on the research list. The saved reply was read for all 48.
  - On the research list, 2 reads differ from main's route: `RB-T1`, run 1 and run 2. Main makes each an idea (`names_company`). The last commit makes each a direction, as the exam thread's key expects. The other 46 get the route main gives them.
  - None of the 48 differs from the route as built on December 24.
  - On the game list, none of the 48 differs from main's route.
  - The 48 by route, on the research list. Main: 14 directions, 2 ideas by a named company, 8 ideas by the model's own reading, 16 none, 8 one company. The last commit: 16 directions, 8 ideas by the model's own reading, 16 none, 8 one company.

**Proof 2.** The 74 short directions in five casings, on both lists, for a direction reading and for a none reading, on the last commit. The numbers are those of section 6, and the script's output file is byte for byte the one made on the first clause. A first capital and Title Case equal small letters for every one of the 74.

**Proof 3.** `formRoute.capitals.test.js` now has 286 rows (161 before the repair). The new rows are the clause's own table on both lists, companies of the wider list alone, the row for the first capital alone, and a row for each finding of the reader. Two rows that held the built answer to question 3 were changed to the ruled one: "Waste Management stocks" and "Union Pacific rivals" are ideas again.

**No route of either paid run moved.** The forms of both runs were replayed through the route of the last commit. First run: 72 of 72 stored routes given again. Second run: 72 of 72, of which 71 are directions and one is the read that was aborted (stored as an idea, `read_failed`, and replayed as a failed read).

### Planted bugs on the clause

27 bugs were planted in `formRoute.js`, one at a time, and the rows of `formRoute.capitals.test.js` were run on each. **All 27 were caught by a failing row.** A control that changes a comment word and no result stayed green, and the file was back to its hash after every plant. This is the run on the last commit.

| What was planted | How many | Caught |
|---|---|---|
| The clause itself: the clause gone; a hyphen no word break; any later word counts, with or without a capital; any later capital counts, the name's or not; Title Case read too; the name matched from its first listed word only; a possessive ending never left off; the first word's own capital counted; the capital read from the first word; the clause read for every kind of reading; the shared casing helper wrong in two ways | 12 | 12 |
| The reader's first findings, each put back: a possessive ending left off only at the very end of a word; U+2018 not read; U+2019 not read and capitals not matched; a name typed without its apostrophe missed | 4 | 4 |
| The reader's second findings and each way of reading a name's words: a typed text read one way only, each way; a listed name split at every mark; the listed name read only with its "and", or only without; "and" left out of the typed text; a "&" no word; a mark alone kept as a word; an apostrophe ending a word; a "&" ending a word; both typed readings required | 11 | 11 |

One planted bug was not caught at first. Leaving a possessive ending off only at the very end of a word had become harmless in every row, because the second way of reading a typed text covers a mark after the ending. It still matters where an apostrophe follows the ending, so a row for a possessive ending inside single quotation marks was added, and it catches the bug.

Earlier rounds, each on the code of its time: 12 of 12 on the first clause, and 18 of 18 after the first findings.

### The reader

One fresh reader on Sonnet 5.6, read-only, with a file list and the plan thread's two pages word for word. Its brief forbade the app's advisor by name, and it reports that it did not use it. It read three times, each time the newest commits only, and answered as text.

| Pass | What it read | Findings | Must fix | Should fix | Note |
|---|---|---|---|---|---|
| 1 | the first clause (`c6f7cbcf6`) and `d5ae337d3`, the last commit no reader had read | 6 | 1 | 2 | 3 |
| 2 | the first fix (`2ca40080f`) and the five lines (`c9827c3eb`) | 4 | 0 | 2 | 2 |
| 3 | the second fix (`ca8d7c615`) and the third line's row (`89579c3d6`) | 3 | 0 | 0 | 3 |
| All | | 13 | 1 | 4 | 8 |

I checked each of the 13 against the code, most by running its own example: 13 CONFIRMED, 0 REFUTED.

| Pass | Grade | Finding | What was done |
|---|---|---|---|
| 1 | Must fix | A possessive ending followed by a mark, or written with U+2018, hid the name's word: "Union Pacific's, and its rivals" was a direction. | Fixed in `2ca40080f`, with rows. |
| 1 | Should fix | A name typed without its apostrophe ("Macys Inc rivals"), and "and" typed for "&", did not match the listed words. | Built in `2ca40080f`, with rows. |
| 1 | Should fix | No row covered the first finding. | Rows added. |
| 1 | Note | The clause passes over a full stop or a comma between two words of a name. | Left: main gives an idea for those texts too. |
| 1 | Note | One row's title said more than the row could show. | Renamed. |
| 1 | Note | A model area that is a bare name with every word capital stays a direction. | Left: it is the ruling. |
| 2 | Should fix | A mark with no space after it glued the name's word to the next: "Union Pacific,and its rivals" was a direction. | Fixed in `ca8d7c615`, with rows. |
| 2 | Should fix | The third of the five lines had no row holding its words. | Row added in `89579c3d6`. |
| 2 | Note | "and" was left out of any typed text, so "Match and Group chats" read as the name "Match Group". | Tightened in `ca8d7c615`, with rows. |
| 2 | Note | The comment over the third line still said "selling into the area". | Changed in `89579c3d6`. |
| 3 | Note | The one known miss is wider than I had said: not one research-only name but nine. My own count is ten. | Left as a known limit. The comments name it (`6a9e43f61`). |
| 3 | Note | A "&" typed where the name holds none ("Kinder & Morgan rivals") was an idea under the first clause and is a direction now. My commit message said nothing was lost. | It is on purpose: an "and" or "&" that the name does not hold is an ordinary word. The next commit's message corrects the sentence. |
| 3 | Note | A "&" or a "+" typed against a word with no space is passed over, so "Kinder+Morgan rivals" is an idea. | Left: main gives an idea too. |

- On `d5ae337d3` it found nothing wrong: the two rows that commit changed are the two the ruling overturns.
- On the five lines it found the words exact, no old sentence left outside this record, no path from any of the five into a model request, and no way for a route to move.
- It found no text that is an idea now and a direction on main, and no way for the clause to throw.
- **Not covered by the reader:** accented letters written as two characters, full-width letters, and names of more than five words in its own sweep. It ran no tests and judged the rows by reading them.

### Checks

All on the last commit, `6a9e43f61`, unless a line names another.

- **The full suite, once,** after the last code edit, on Linux (WSL, Node 20, UTC, 8 workers, under the suite lock). Its start time is in UTC: 4:01 PM CT.

```
exit=0
Test Files  2068 passed | 16 skipped (2084)
Tests  57660 passed | 231 skipped (57891)
Start at  22:01:05
Duration  556.67s (transform 99.16s, setup 0ms, import 837.68s, tests 3049.09s, environment 249.64s)
```

- **The touched tests and the whole-repo guard tests,** on Linux, before the suite: `Test Files  289 passed (289)`, `Tests  15467 passed | 2 skipped (15469)`, exit code 0.
- **The lint gate,** the whole repository, on Linux: exit code 0.
- **Main has moved on** since the branch last took it in: 28 commits, pull requests 1236 and 1244, at `8fa0b7b33`. No file is in common with this branch and a test merge is clean. Main was not merged into the branch in this round: the page does not ask for it. On the test-merged tree, which is on no branch, the touched tests ran on Linux with every whole-repo guard test, one of them new from main: `Test Files  290 passed (290)`, `Tests  15550 passed | 2 skipped (15552)`, exit code 0. The lint gate on it: exit code 0. The full suite did not run on the merged tree.
- **On Windows,** the touched folders (143 test files). Before the second fix: 143 passed, 6,411 rows. On the last two code commits the same run twice had rows that timed out, in 8 files each time and 10 files between the two runs, while the PC was running slowly. No row failed for any other reason. Those 10 files run alone: 10 passed, 902 rows, none failed.
- **The route's time for one read,** measured in one process: main 2.2 ms, the pushed head 7.1 ms, the last commit 5.2 ms, on the research list. The clause adds no time that can be measured. The rule of December 24 reads the names twice, which is where the time over main comes from.
- **The every-company sweeps** ran on `89579c3d6`. The last commit changes comment lines only.
- **A dry run** on the last commit: 72 of 72 forms ran whole and no request left the machine. Its 72 routes and 72 stops are those of the dry run made before the five lines changed.

### The plan thread's answers after the run, and the exam thread's other rulings

- **The one form that did not run is left as it is.** It stays reported as not run. Making it up would need a new page and a new typed "go".
- **What stopped that read.** The limit is the route's own: `FORM_READ_MODEL_MS`, 10 seconds (`src/constants/sharedResearch.js:312`), applied by the read step (`api/forge/shared-research.js:1520`). The harness sets no time limit on a model call. The other 71 reads of the second run took 5.1 seconds at their slowest, and half took under 2 seconds. A player whose read is aborted gets the ordinary idea form: the route answers as usual and shows no error.
- **Ruling 2: `RB-T1` moving is accepted.** It is a theme the exam thread's key expects as a direction.
- **Ruling 3: the seal.** No sentence and no text of a request from the read-b sitting's folder was printed or written outside that folder: only ids and route names left it. So the pack stays sealed for a blind read of the read step's words. For the route's code it is from now a regression set.
- **Ruling 4: directions-3** will declare area words version 2, read bars D-1 to D-4 on whole forms only, and grade the cases that stop after the read on the route alone.
- **The second repair was not built.** No name was added to the hand list or to the everyday names.

### A question for the plan thread

7. **May `RB-T1` be read once more, on the last commit?** The one allowed pass over the read-b folder ran on the first clause. The clause was then widened twice on a reader's findings. One more pass, ids and route names only, would show whether the two reads of `RB-T1` are still directions. Without it, that one line of proof 1 stands for the first clause only.

   **Answered on December 25, 2026, 5:00 PM CT: yes, one pass, over every stored read of that folder.** It ran, and both reads are still directions. The counts are under "The proofs again".

### The exam thread's answers to the stop report

From the plan thread's page of December 25, 2026, 5:00 PM CT. Nothing to build.

- **The readings added on the reader's findings are accepted:** a name's words compared as the name reader spells them (a possessive ending, a dropped apostrophe, a mark typed with no space); a "&" standing alone is the word "and"; an "and" or "&" the name does not hold is an ordinary word and ends the name's run.
- **The hyphen,** at 34 of the 42: as ruled.
- **The eight game names that stay directions** when typed first with their capitals are accepted. They are listed by name under "The counts, over every listed company", so the pilot's counts can be read against them.
- **The three known limits are accepted as limits:** a capital inside the first word; a capital after a mark that is no hyphen; ten research-only names in one typed form.
- **The read-b pack stays sealed** for a blind read of the read step's words.

## 14. The five fixed lines, as the founder approved them

- Page followed: "Offered directions: the founder approved the five corrected lines. Put them into this round", the plan thread, December 25, 2026, 2:30 PM CT.
- The approval: on a card, December 25, 2026, 2:29 PM CT, the founder's words "Yes, use them as written". The five are the proposals of section 10, word for word.
- Commits: `c9827c3eb` (the five lines and the rows that held the old words) and `89579c3d6` (a row for the third line, and its comment).

| Where it is now | Was | Is |
|---|---|---|
| `api/_utils/sharedResearch/form.js:779`, `area_not_proposed` | It sells into this area, but it was not proposed as a candidate. | It is one of this area's companies, but it was not proposed as a candidate. |
| `api/_utils/sharedResearch/form.js:780`, `area_not_seller` | It was named here, but not among the sellers found in this area. | It was named here, but it is not one of this area's companies. |
| `api/_utils/sharedResearch/formWords.js:124`, `FORM_NO_AREA_SELLER` | No company on the list was found selling into this area. | None of this area's companies was found on the list. |
| `api/_utils/ideaEvents/words.js:36`, `READ_DIRECTION_LINE` | Your words were read as an area, so the research looks for companies selling into it. | Your words were read as an area, so the research looks for the companies in it. |
| `api/_utils/ideaEvents/words.js:43`, `STEP_AREA_LINE` | The research looked for companies selling into this area. | The research looked for this area's companies. |

The page names the last two at lines 34 and 41. The merge of main moved them two lines down.

**Every place an old sentence stood**, outside `scripts/experiments`. Each old sentence was searched for once over the tracked files:

| Old sentence of | In code | In a test row | Anywhere else |
|---|---|---|---|
| `area_not_proposed` | `form.js` | `form.direction.test.js:284` | section 10 of this record |
| `area_not_seller` | `form.js` | `form.direction.test.js:308` | section 10 of this record |
| `FORM_NO_AREA_SELLER` | `formWords.js` | none: every test read the constant by name | section 10 of this record |
| `READ_DIRECTION_LINE` | `ideaEvents/words.js` | `ideaEvents/words.test.js:64` | section 10 of this record |
| `STEP_AREA_LINE` | `ideaEvents/words.js` | `ideaEvents/words.test.js:71` | section 10 of this record |

- All four test rows now hold the new words. The table of section 10 keeps the old ones, as the record of what was proposed.
- **No screen copy held any of the five.** Nothing under `src/` spells them: the screens show what the server stores.
- **The third line had no row holding its words**, so a mistyped sentence would have passed every test. The reader found it. A row now holds it word for word (`form.direction.test.js:319`).
- Two comments were changed with the lines: the one over `FORM_NO_AREA_SELLER`, which called the words a placeholder and described the end as "selling into the area", and a new one over the two reasons in `form.js`.

**None of the five is sent to the model, and no route can move.**

- The two reasons are the `why` of a context entry. The third line opens the partner's stored text when a direction ends with no company. The last two are lines of the idea's timeline.
- Every model request of shared research is built by one of four writers: the form step's (`formPrompt.js`), the older steps' (`stepPrompt.js`), the read and question steps' (the player's own words), and the plan check's (`planChecks/paid.js`). None reads a context entry's `why`, a step's stored text, a run's ending line or a timeline line.
- The route is decided before any of the five is written, and reads none of them.
- A dry run before and after the change: the same 72 routes and the same 72 stops.
- The reader tried to find a path from any of the five into a model request and found none.
