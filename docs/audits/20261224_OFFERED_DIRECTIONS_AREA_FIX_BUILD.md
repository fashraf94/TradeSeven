# Offered directions: the area step's fix, the harness's link step, and a capital that carries no information: build record

- Date: December 24, 2026 (finished after midnight, Central time)
- Branch: `claude/offered-directions-area-fix`, cut from `origin/main` at `3efc710d3b9a82ebd5f348d0e32c302953df7eba`. The letter names `3498fab63`; main had moved on by pull requests 1238, 1239 and 1241 when the branch was cut. Main had not moved again when this was written.
- The code is final at `2b937e91887b5757ec23a658d5413b8cf0471d4f`. One commit after it, `d5ae337d3b5fab0231042bf3b2de2fc4558fa5e3`, adds test rows only. The planted bugs, the lint gate, the build comparison and the full suite ran on that one. This record comes after both and changes no code.
- Letter followed: "Offered directions: both pages in one paste (the area-step fix, then the capital rule)", the plan thread, December 24, 2026, 8:05 PM CT. Part I is the area step and the harness. Part II is the capital rule. Where they differ, Part II wins.
- **The second paid run was made once**, on December 25, 2026, from 11:41 AM to 11:59 AM CT, on `de4276ec40cee1dfe2b16c6c7b9e6c01e09ea565` (the commit before this line), after the plan thread's page of 11:38 AM CT and the founder's own typed "go". It did not halt. 71 of 72 forms ran whole: one read was aborted after 10 seconds and its form went no further. It spent $4.1037, and both runs together $6.8568 of the $10.00 cap. Its counts page is committed whole, byte for byte as the run wrote it: `docs/audits/20261225_OFFERED_DIRECTIONS_RUN2_COUNTS.md`. Everything below was written before the run and speaks of it as still to come.

VERIFIED means it was checked on the final code in this session. ASSUMED means it was not, and why is said.

## 1. Verdict table

| Question | Answer |
|---|---|
| Is the build finished, up to the stop before the run? | Yes. |
| Does the area step now ask for the area's companies? | Yes: in its search text, its lines and its answer's field descriptions. The words version is 2. The old and new words are side by side in section 3. |
| Does a first capital still turn a direction into an idea? | No. On the 74 short directions, on both lists, a first capital, Title Case and all capitals now take the route small letters take. Before, on the research list, 17, 19 and 25 of them became ideas. |
| Does the rule let anything else through? | Yes, and the letter's own sentences disagree about it. A company's own name typed first ("Union Pacific rivals") is now a direction for at least 42 of the game's 228 companies, as it already is in small letters. **It needs a ruling before the merge** (question 3). It should not touch the run: no text of the 36 names a company, and none of the 72 stored reads changed its route. |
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
