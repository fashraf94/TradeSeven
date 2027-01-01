# Build record: Connections, first build, up to stop 1: the script, its checks, and the file the screens will read

**Date:** Wednesday, December 30, 2026, 10:24 PM US Central. **Branch:** `claude/connections-file`, a draft pull request on Hold, cut from `origin/main` at `d3a6c804a` (fetched again right before this was written: main had not moved; it moved half an hour later, section 13). **The code is frozen at** `c2e90774ecf2797b5c4197b284ced3c8c16b3bdd`.

This is the record of the build up to its first stop, **before any paid call**. No request has left this machine, no key was read, the file with the keys was never opened, and **nothing was spent**. The run that costs money waits for the founder's own typed "go", as the page says.

**What came after stop 1 is in sections 14 and 15:** a first real run on the founder's typed "go", which ended by itself after ten lookups and spent $0.1910; one mend to the words the model is told; then run 1b, the whole run, which spent $2.2147, the two readers, and the sheet (`docs/audits/20261231_CONNECTIONS_SHEET_RUN_1.md`). Nothing on the sheet is approved. Sections 1 to 13 stand as they were written, for the code at `c2e90774e`.

**What came after stop 2 is in section 16:** the design thread's new list, which is the list from now on, and the changes of the script before run 2, as the plan thread's page of December 31, 2026, 12:03 PM asks. No run was made for it and nothing was sent. Nothing in the list or on a sheet is approved. The code is at `42d9c2974`.

**What came after run 2 is in section 17:** a second reading at no cost, the last step at no cost (the plan thread's page of January 1, 2027), and the record as it is written: 50 rows, and the companies of all 28 places. Writing the record was not an approval: the founder approves the sentences and the company lines from the final sheet (`docs/audits/20270101_CONNECTIONS_FINAL_SHEET.md`). Sections 1 to 16 stand as they were written; where they say the record or the made file holds no connection yet, section 17 is the later word.

No app file and no server file is changed. Nothing a player sees changes. The 25 files of this change are all new: 24 under `scripts/connections/` and the made file `src/data/connectionsMap.js`, which holds the 28 places and not one connection yet, and which nothing imports.

Lines are those of `c2e90774e`, set by a script from the committed files, and each was read in this session (VERIFIED). What was taken from somewhere else says so (ASSUMED).

| Asked | Result |
|---|---|
| The page's facts against today's main (page 1 and 2) | **They hold** (section 2). One could not be checked: the drawing's 111 sentences were not given to this build |
| The list, letter for letter (page 3) | **Done.** 28 places, 151 rows, 100 pairs, 130 companies; a test holds the counts, and another holds the file to its hash |
| The script, one lookup at a time (page 4) | **Built** (section 1) |
| Money, keys, hosts (page 4) | **Built, each rule held by rows** (section 4). A real run without the go setting is refused before a key is read |
| The five checks before a row lives (page 5) | **Built** (section 5). Where the page's letter left a gap, the check is stricter, never looser (section 6) |
| Two readers, with 12 planted rows (page 6) | **Built**: the packs, the score, the planted rows. Not run: it needs real rows |
| The sheet (page 6) | **Built**, and shown here on made-up rows (section 3) |
| The record and the made file (page 7) | **Built.** `build.mjs --check` and `record.mjs --check` pass on the committed files |
| What must not move (page 8) | **None of it moved** (section 2) |
| A dry run through all 100 pairs and all 28 places, no request sent (page 6) | **Done**, eleven times in all; the last on the last commit (section 3) |
| The ten planted faults (page 9) | **Each is caught by a row and was edited back** (section 8); 262 faults were planted in all |
| Review (page 9) | **Done**: ten rounds of fresh Sonnet 5.6 readers, each finding handed to a refuter: 153 findings, 105 confirmed and 48 disproved. Every confirmed one is mended, held by a row, or written down as a limit. The last two rounds of reading found nothing grave (section 9) |
| Production build, full suite once in WSL (page 9) | **The build passes**, and all 129 built files have the same hashes as main's build. **The suite: 72,970 rows passed, 0 failed, 231 skipped, in 2,216 test files (the skipped rows are skipped by the tests' own settings, none of them in this folder)** (section 10) |
| Spent | **$0.00** of the $6 cap |
| Questions for the plan thread | Six (section 11) |

## 1. What was built

Everything is under `scripts/connections/`. Nothing in the app reads any of it.

| File | Lines | What it does |
|---|---|---|
| `places.json` | 31 | The page's list, copied letter for letter: 28 places, their 151 rows, their companies |
| `list.mjs` | 147 | Reads the list; makes the 100 pairs; says which group a source fits (`needs`, `boughtBy`, `goesWith`); the order of a run |
| `prompts.mjs` | 165 | The search's question and the two model turns' words and fixed forms |
| `checks.mjs` | 1019 | Which search results may be shown, and the five checks of page 5 |
| `money.mjs` | 313 | The $6 cap, the ledger, the three hosts, the guard on every request |
| `runtime.mjs` | 234 | The three keys by name, taking their values out of every line, the run's folder, one run at a time |
| `run.mjs` | 487 | The run itself: part A (100 pairs), part B (28 places) |
| `fakes.mjs` | 120 | The dry run's made-up search, model and price vendor |
| `readers.mjs` | 459 | The two readers' packs, the 12 planted rows, the score |
| `sheet.mjs` | 302 | The sheet for the design thread |
| `record.mjs` | 457 | `record.json`: every living row with its quote, over every run, with the design thread's answer |
| `build.mjs` | 215 | Makes `src/data/connectionsMap.js` from the record (`--write`), or compares (`--check`). No clock, no network |
| `testing.mjs` | 92 | A dry run for the tests |
| ten `*.test.js` files | 6,269 | 708 rows |
| `record.json` | 35 | The record, empty: 28 places, no row |

**How one pair is looked up** (`scripts/connections/run.mjs:174`). One search with the app's own `queryExa`: eight results with short extracts; code builds the question from both places' `direction` words and two or three of their big companies. Code drops every result with no day, a day more than 36 months back, or from a stock-tip page, a forum, a social site or a video site (`scripts/connections/checks.mjs:257`). Then one turn with the app's own `runTurn` (kind `step`), the results given as data, with the fixed form of the page: `shown`, `item`, `quote`, `buys`, `fact`, `say`, `source`. The model is told the page's three warnings in plain words (`scripts/connections/prompts.mjs:119`). Code then checks the answer (`scripts/connections/checks.mjs:918`). A row that fails one check is out; nothing is repaired, and the model is not asked again.

**How one place is read.** One read a company from the price vendor, then one turn for the place: does each company belong, what it does in at most 40 letters, and the words of the description that say so (`scripts/connections/checks.mjs:983`). Code orders the companies that are left by market value: the smallest under `smaller`, as many as the list's `smaller` still has and at most three; the biggest under `big`, at most four; one in between is a spare, printed and not in the file (`scripts/connections/checks.mjs:1009`). Every company that changed sides is printed, and every one left out, with the reason.

**The vendor's text and the market values stay in the run's folder**, in `places/<id>.json` alone. No line the run prints holds one and no other page it writes does: the other pages hold counts, tickers and the order only. A company's line may share at most four words in a row with the vendor's description, so the description cannot be copied into the file through it.

**A whole run starts with ten pairs from twenty different places.** If fewer than five of them give a row that passes code's checks, the run ends by itself (`scripts/connections/run.mjs:54`).

## 2. The page's facts against main, and what did not move

Main was fetched first and again at the end: `d3a6c804a`, the commit this branch was cut from.

| The page says | On main (VERIFIED) |
|---|---|
| `queryExa` | `api/helpers/exaClient.js:21` |
| `runTurn` | `api/_utils/sharedResearch/modelTurn.js:84` |
| `companiesNamedBy` | `api/_utils/sharedResearch/form.js:713` |
| `RESEARCH_SESSION_UNIVERSE` | `api/_utils/sharedResearch/sessionUniverse.js:446` |
| The patterns to read and not change | `scripts/peer-map/build-peer-map.mjs` and the three files of `scripts/experiments/offered-directions-run/` are there. They were read by name, nothing is imported from that folder, and nothing in it was changed |
| 28 places, 151 rows, 130 companies; 151 rows are 100 pairs | So they are, counted by a script and held by a test (`scripts/connections/list.test.js:17`). The 130 companies stand in 135 places: five stand in two |
| Five places start with none or one smaller company | Design software 0, power plants 1, cars 1, water 1, home internet 0 (`scripts/connections/list.test.js:41`) |
| `offeredId` where an offered direction uses the same text | 14 places have one, 14 have none (`scripts/connections/list.test.js:45`) |
| "Nuclear plants run on uranium." is read as a company unless the first letter is made small | So it is, and with the small letter "Nvidia chips fill data centers" still is: a row holds both |
| None of the drawing's 111 sentences is read as a company | **Not checked**: those sentences were not given to this build |

**What did not move.** The branch changes 25 files against main and every one is new: 24 under `scripts/connections/` and `src/data/connectionsMap.js`. No app file, no server file, no switch, no word a player reads, no rule or index of the database. None of the eleven fenced files of `docs/BUILD_RULES.md` section 1 is touched, and no fenced function is called. Nothing under `api/_utils/archetypeRead`, `archetypeSentence`, `setupScan`, `sharedResearch` or `scripts/experiments` is changed; three modules of the app are imported and read: `sharedResearch/modelTurn.js`, `sharedResearch/sessionUniverse.js` and `sharedResearch/form.js`, and in a real run `api/helpers/exaClient.js`. A test holds that nothing under `src/` or `api/` imports the made file (`scripts/connections/build.test.js:396`).

## 3. The dry run, and three made-up rows as the sheet prints them

A dry run is the script itself with a made-up search, a made-up model and a made-up price vendor. It went through all 100 pairs and all 28 places, eleven times in all (after the first build and after each round of mends), into `pd-connections/dry-1` to `dry-11`; `run-1` is free. The last, on the last commit, printed:

- Pairs looked up: 100 of 100. A row that passed code's checks: 55. The model's own no: 10. Refused by a check: 35 (the made-up model answers wrongly on purpose, so that each check refuses something: a quote that is not in the source, a word that may not be said, a company named in the sentence, a group the source does not fit).
- The first lookups: 5 of 10 gave a row that passed (5 are needed to go on).
- Search results: 800 returned, 200 shown to the model; dropped before the model: no day 100, a forum 100, a social site 100, a stock-tip page 100, a video site 100, too old 100.
- Places run: 28 of 28. Companies asked for: 135; read from the made-up price vendor: 135; left in their place: 100.
- Money: $0.0000, in 128 made-up model calls, 100 made-up searches and 135 made-up reads.
- **Requests that left this machine: 0. Refused by the guard: 0.**

The guard is on in a dry run too, with no host allowed, so a request that tried to leave would have been refused and counted.

Three made-up rows, as the sheet prints them but for one cell: under "Link" the sheet prints a link to a made-up address on a reserved test domain (`[link](https://made-up-times.example/deals/...)`), which is written out in words here. Every word in them is made up; the rows only show the form:

| Place | Group | Place | Sentence | Fact | Quote | Source | Day | Link | Reader 1 | Reader 2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fast links | bought by; seen from Home internet: needs | Home internet | Fast links use home internet in this made-up line. | Made Up Co buys sample parts from Sample Corp for 12 years. | Made Up Co buys sample parts from Sample Corp under a 12 year deal | Made Up Times | 2026-04-30 | (a link to the made-up page) | not read | not read |
| Cooling | needs; seen from Water: goes with | Water | Cooling use water in this made-up line. | Made Up Co buys sample parts from Sample Corp for 12 years. | Made Up Co buys sample parts from Sample Corp under a 12 year deal | Made Up Times | 2026-04-30 | (a link to the made-up page) | not read | not read |
| Power plants | needs; seen from Nuclear fuel: bought by | Nuclear fuel | Power plants use nuclear fuel in this made-up line. | Made Up Co buys sample parts from Sample Corp for 12 years. | Made Up Co buys sample parts from Sample Corp under a 12 year deal | Made Up Times | 2026-04-30 | (a link to the made-up page) | not read | not read |

Where a pair stands on two maps, the group cell names both, as the page asks. After the rows the sheet has the companies (place, company, line, reader 1, reader 2), then what fell out and why, every place left with fewer than three rows, every place left with fewer than two smaller companies, and what was spent.

## 4. Money, keys and hosts

| The page's rule | Where it stands | What holds it |
|---|---|---|
| A real run starts only with the script's own go setting; without it the script refuses before it reads a key | `scripts/connections/run.mjs:92` and the line after it; again inside the run, whoever calls it (`scripts/connections/run.mjs:180`). The keys are read later, in `scripts/connections/run.mjs:456` | Rows in `run.test.js`: a real run without the setting throws, and the function that reads the key file was never called |
| Before each send, the spend so far plus the largest this call can cost is checked against the $6. A call that does not fit is not sent and the run ends | `scripts/connections/money.mjs:44`, `scripts/connections/money.mjs:63`, `scripts/connections/money.mjs:137` | Rows in `money.test.js`: the call is not made, nothing after it is sent, and the largest charge is on the saved ledger before the send |
| The spend of every earlier real run counts | `scripts/connections/runtime.mjs:176`: a run starts from the ledgers of the real runs before it; a call that was in flight when a run died counts as spent | Rows in `runtime.test.js` and `run.test.js` |
| Three keys by name, into the script's own process; "present" or "missing", never a value | `scripts/connections/runtime.mjs:22`, `scripts/connections/runtime.mjs:39` | Rows in `runtime.test.js`; a dry run reads no key file at all |
| Every line printed or saved has the keys' values taken out, and the vendor's web address, because it carries the key | `scripts/connections/runtime.mjs:82`, `scripts/connections/runtime.mjs:92` | Rows in `runtime.test.js` and `run.test.js`: a key's value planted in a printed line, in an error and in a saved page is gone |
| Three hosts and no other; no database, no Firebase, not the live site | `scripts/connections/money.mjs:41`, `scripts/connections/money.mjs:292`: only these three, only https, no redirect followed. The settings a database client would read are cleared from the process (`scripts/connections/runtime.mjs:31`) | Rows in `money.test.js`: a request to any other host is refused and ends the run |
| One money check, one request | The same guard: a check that passes gives one ticket for its host, and the request takes it. A second request on one check is refused and ends the run | Rows in `money.test.js` |
| The run's folder is outside the repository; a run never writes over another | `scripts/connections/runtime.mjs:149`: a folder that exists is refused, and so is one inside a repository | Rows in `runtime.test.js` |
| One run at a time | `scripts/connections/runtime.mjs:214`, for a dry run too | Rows in `runtime.test.js` and `run.test.js` |
| A page found on the web is data | Each result goes to the model as one line of JSON, and the model is told that an instruction inside one is never followed. Code takes from the answer nothing but the fixed form | Rows in `prompts.test.js` and `run.test.js` |

**What a run can cost.** The check before each send uses the largest a call can cost, which is far more than it does cost (it counts every byte of the request as a token). By that arithmetic one pair's lookup is at most $0.1445 (six cents of it the search) and one place's turn at most $0.0580, on the app's own model for a research step (`claude-sonnet-5-5`, $2 and $10 a million tokens in the app's price table). If every call cost its largest, a whole run would come to $16.07, so the cap is not proven in advance: it is held call by call, and a run that reaches it ends by itself with what it has. What a run really costs was not measured: nothing was sent. The page's own estimate is about $2.50. **One assumption to know:** a search is charged what the search vendor's answer reports; if an answer reports nothing, that search counts six cents, and at six cents a search the cap would end the first run after roughly 80 pairs.

## 5. The five checks before a row lives

All in `checks.mjs`. Each is the page's check; section 6 says where it is stricter than the page's letter.

| Check of the page | Where | In plain words |
|---|---|---|
| 1. The quote stands in the result's title or inside one extract, never across two, letter for letter once spaces, quote marks and dashes are evened | `scripts/connections/checks.mjs:331` | 6 to 30 words; whole words only; never across a cut mark of the search |
| 2. Every name and every number in `fact` stands in the quote, the title or the site's name; every capitalised word of `source` stands in the title or in the site's address | `scripts/connections/checks.mjs:611`, `scripts/connections/checks.mjs:696` | A number stands only as the source writes it: "5 million" lends no "5" |
| 3. `say` holds no digit and names no company | `scripts/connections/checks.mjs:865`, `scripts/connections/checks.mjs:884` | Read with `companiesNamedBy` on the wide list with the first letter made small, as the page says, and by three more readings |
| 4. One sentence each, a period at the end, their lengths, and none of the words the page lists, or a form of them | `scripts/connections/checks.mjs:809`, `scripts/connections/checks.mjs:732`, `scripts/connections/checks.mjs:722` | `say` has exactly one period, its last character |
| 5. The listed group fits the source | `scripts/connections/list.mjs:100` | A row is left out of a map whose group the source does not fit; a pair with no map left is out |

## 6. What was chosen where the page left it open

Each of these is the builder's choice. Each refuses more than the page's letter, or settles something the page does not say. The plan thread can overrule any of them.

**The search and its results.**
- A result is also dropped when its link is not https, when its day is after tomorrow, or when it has no text. The search's request also asks the vendor to leave the same sites out and to give nothing older than 36 months, and code drops them again.
- The lists of stock-tip pages, forums, social sites and video sites are the builder's own; the price vendor's own site is never a source.
- A title, an extract or a description that is too long is cut at a whole word.

**The checks.**
- A quote begins and ends at whole words, and never crosses a cut mark. A long dash ends a word, also where words are counted.
- `source` needs at least one name word.
- "would", "shall" and forms such as "grower", "regrow", "unprofitable" are refused beside the page's words. So is the month "May", and so is "nonprofit" (two of the questions in section 11).
- The words neither text may hold are also refused in a company's line.
- Beside the page's reading of `say`, three more look for a company: a list company's name with "s" after it, and the two places' own companies by name and by ticker.
- A number in a fact stands only with the word of size or the percent right after it, as the source writes it, and the model is told so in one sentence. A number written in words is read as its value. A place in a row ("21st", "twenty-first") is no count.
- A company's line may share at most four words in a row with the vendor's description.
- The model is told that "has agreed to" is a plan and not a done thing. This is stricter than the page's three examples and may cost rows.

**The run.**
- The settings are `CN_MODE` (dry unless said), `CN_OUT`, `CN_FOUNDER_SAID_GO`, `CN_CAP_USD` (only ever lower), `CN_PARTS`, `CN_PAIRS`, `CN_PLACES`, `CN_WORDING` and `CN_EXTRA`. The last four are for run 2: only some pairs or places, the search's other words, and companies the design thread names as spares. Settings that contradict each other are refused before anything is made.
- A pair's first place is the one whose map names it first. The first ten pairs are chosen so that all twenty places differ.
- The run's day is the day in US Central.
- Every run takes the one-run-at-a-time lock, a dry run too.

**The readers.**
- Question 3 is asked once for each map a pair stands on. A missing answer counts as "no" for a real row, and as no refusal for a planted one.
- The two company questions are the builder's wording: does the description put the company in this place, and does the line say only what the description says.
- "Disagree" means: one reader said yes to everything about a row and the other did not.
- The packs live in the run's folder. Two of the four planted kinds ("plans to" told as done; one company's case told as everyone's) need words written by hand, in a file in the run's folder; code checks that file's rows and makes the other two kinds itself. Planted rows may be made from an earlier run's rows when a run has fewer than twelve.

**The record, the sheet and the made file, over more than one run.**
- One source (a pair, a link and the quote's words) has one verdict, whichever run found it: a "no" to it in any run takes it out of every run.
- **A pair is in the file as the first run read it, whole.** A later run's row for the same pair is a spare: it stands in its own run's sheet, a line under the table names it, and the file takes it only when the earlier row is out. So no row can reach the file that a sheet has not shown among its rows.
- The design thread's answer to a sheet is kept under that run's name. An answer that names something that is not there is refused whole. A changed sentence goes through code's checks again and needs the fresh reader's yes. A changed sentence for a row that is not the one in the file is named as not used, never passed over.
- A reader's "no" to a company in a place holds in every run. A company or a place the design thread takes out stays out.
- A later run's sheet counts its gaps over every run so far.
- The made file is committed in its empty state. `--check` passes over line ends alone. `CONNECTIONS_READ_ON` is the last run's day.
- Every kept text keeps its long dashes.

## 7. Known limits

**What code does not see, and the two readers and the design thread do.**
- A company on none of our lists that is named in `say` ("OpenAI"). The page's reading does not see it either. The readers' question 4 is for it.
- A company's name written all in small letters in a fact.
- **A span of numbers.** The number rule reads the word right after a number and no further. "$5 to $10 billion" lets a fact say "$5", and so do "between 5 and 10 million", "5 and a half million" and "5MM". The page gives the two readers the whole extract for what a few words leave out; a rule for spans would give a year a false word of size in a common sentence ("from $2 billion in 2023 to $3 billion in 2024"). A question in section 11.
- A unit is not a size: "5 megawatts" passes against "5 gigawatts" when both words stand in the source.
- "20MW" stands when "20" and "MW" each stand somewhere in the quote or the title, not side by side ("20 gigawatts and 5 MW"). Each piece stands in the source, as the page asks; whether the two belong together is for the two readers, who see the whole extract (round 9).
- Two sentences in a fact pass as one in four cases: initials or a short form that end the first ("in the U.S. Data centers"); and, with a space left out or misplaced, a period right after a single letter ("plan A.Amazon pays"), a period right before a small letter or a digit ("power.amazon pays"), or a period that begins a word ("power .Amazon pays", round 9). In `say` none of these passes.
- The four words of share added in round 8 ("halve", "halving", "doubling", "tripling"), written with a capital in the middle of a fact, are read as words of share, which may differ from the source by a plural, and no longer as names, which must match letter for letter. It is the one place where a mend of round 8 lets more through. The reader of round 9 ran 110,592 cases and found it in 336 of them, none a number that no source says.
- A number with letters written onto it ("3M", "21st") stands in the site's name too, as the page's sentence allows, so "3M" needs no more than the address 3m.com. A number that stands by itself and a word of size never stand by the site's name alone.
- Words of share beyond the list ("thrice", "quadruple", "twofold") are not read as numbers.
- A planted row and the real row it was made from are both in a reader's pack, so a careful reader could notice the pair. The page asks for both.

**Where a good row is refused. "A gap is a good result."**
- A sentence that begins with a plain word that is also a list company's short name ("Tower owners rent space."). The plural passes.
- A company called by a word of size or of a place in a row ("First Solar") needs that word in the quote or the title; the site's name alone does not hold it up. Round 6 of the review let it through, round 7 found that this also let a number through, and it was taken out again.
- A short form with a period that is not one of the fourteen on the list ("Pa.", "etc.", "Calif.") makes a fact two sentences for code, before a space and before a comma. So does a listed one with a bracket in front of it ("(Inc.-owned)").
- A source's name must be a whole part of the site's name ("Constellation" at constellationenergy.com is refused when the title lacks it).
- "one" in a fact is a number and must stand in the source. "May 1" is refused when the source writes "May 1st". Digits mixed with number words ("5 thousand" against "five thousand") are refused both ways. "three hundred third-party vendors" lends no 300. "100 tonnes" is refused against "100t".
- The last word before a cut may be a number whose "million" was cut off.
- A link that differs by a last slash or "www." is another source; so is a longer or shorter quote from the same page.
- Letters outside the plain alphabet that have no simple small form (a dotted capital I, a sharp s, full-width letters) are compared as they are.

**Over more than one run.**
- The commands trust the order the run folders are given in: it decides which run's row of a pair comes first, the file's day, and how a company is read.
- An earlier run's sheet cannot be made again with an answer that also names a later run: a sheet is made with every run its answer names.
- A sentence changed for the row that comes first goes out with its place when the same answer leaves that place out, and nothing more is said of it.
- An added company (a spare the design thread names) counts as "smaller", and a very big one can push a list company to the other side. Both moves are printed. A question in section 11.

## 8. Tests and planted faults

**The rows.** 708 rows in ten files, all green on the last commit, on Windows and on Linux. Six of the files set a row's time limit to 30 seconds, the repository's own way: one row that takes under 3 seconds alone ran out of the default 5 once, on a machine busy with another chat's run.

| File | Rows | What it holds |
|---|---|---|
| `list.test.js` | 26 | The list's counts and its text to the letter; the pairs; which group a source fits |
| `checks.test.js` | 338 | Which results may be shown; the five checks of page 5; every mend of the checks |
| `prompts.test.js` | 14 | The search's question, the two turns' words and forms; the largest a call can cost |
| `money.test.js` | 48 | The cap, the ledger, the three hosts, one request on one money check |
| `runtime.test.js` | 31 | The keys by name, their values taken out of every line, the run's folder, one run at a time |
| `run.test.js` | 56 | The go setting; the run through pairs and places; what is printed and what is kept; the settings for run 2 |
| `readers.test.js` | 54 | The packs, the marked extract, the 12 planted rows, the score |
| `sheet.test.js` | 38 | The sheet's tables, gaps, spares and what was spent, over one run and more |
| `record.test.js` | 61 | Which rows live, over runs and answers; changed sentences; what the record refuses |
| `build.test.js` | 42 | The made file's form and rules; a hand edit is a difference; nothing imports it |

**The ten faults the page names.** Each was put into the code, the folder's tests were run, the rows that went red were written down, and the code was edited back. A fault counts as caught only when a row fails by its own words; a run that crashed or ran out of time was run again and never counted.

| Plant | The page's fault | What was planted | In | Result | Rows red | One row that caught it | Edited back, same hash |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P04 | a result with no day | a result with no day is kept | `scripts/connections/checks.mjs` | caught | 9 | run.test.js: a dry run, whole PLANTED: a result with no day never reaches the model, nor an old one, nor one from a tip page, a forum, a social site or a video site | yes |
| P05a | "will" and "every" in a sentence | the sentence is not read for the words neither text may hold ("will") | `scripts/connections/checks.mjs` | caught | 34 | build.test.js: the file's rules (section 7) the word rules of section 5: PLANTED: "will" is refused | yes |
| P05b | "will" and "every" in a sentence | the sentence is not read for its own six words ("every") | `scripts/connections/checks.mjs` | caught | 12 | build.test.js: the file's rules (section 7) the word rules of section 5: PLANTED: "every" is refused | yes |
| P06 | a company named in `say` | the sentence is not read for company names | `scripts/connections/checks.mjs` | caught | 8 | build.test.js: the file's rules (section 7) the word rules of section 5: PLANTED: a company named in the sentence is refused | yes |
| P07 | a group the source does not fit | every group fits | `scripts/connections/list.mjs` | caught | 8 | checks.test.js: a connection through every check PLANTED: leaves a row out of the map whose group the source does not fit, and refuses it when no group fits | yes |
| P07b | a group the source does not fit | buyer and seller are switched in the group check | `scripts/connections/list.mjs` | caught | 30 | checks.test.js: a connection through every check PLANTED: leaves a row out of the map whose group the source does not fit, and refuses it when no group fits | yes |
| P08 | a key's value in a printed line | a key's value is not taken out of a text | `scripts/connections/runtime.mjs` | caught | 7 | runtime.test.js: a key's value is taken out of every text PLANTED: a key's value in a printed line is gone, its name in its place | yes |
| P08b | a key's value in a printed line | the run does not wrap what the process prints | `scripts/connections/run.mjs` | caught | 1 | run.test.js: a key's value never reaches a line or a page PLANTED: a key's value in a page's title, in a client's own printed line and in an error's words is taken out of all of them | yes |
| P09 | a second request on one money check | the guard does not use the ticket up | `scripts/connections/money.mjs` | caught | 3 | money.test.js: the guard on every request PLANTED: a second request on one money check is refused, and that ends the run | yes |
| P09b | a second request on one money check | the guard asks for no ticket | `scripts/connections/money.mjs` | caught | 3 | money.test.js: the guard on every request PLANTED: a second request on one money check is refused, and that ends the run | yes |
| P10 | a hand edit of the made file | one letter of the made file is changed by hand | `src/data/connectionsMap.js` | caught | 2 | build.test.js: the file in the repository is what the committed record makes: nobody has edited it by hand | yes |
| P10b | a hand edit of the made file | --check does not compare the file with what the script writes | `scripts/connections/build.mjs` | caught | 1 | build.test.js: the command PLANTED: a hand edit of the made file is a difference, down to one letter | yes |
| P01 | a quote with one letter changed | the quote check finds any quote in the first extract | `scripts/connections/checks.mjs` | caught | 22 | checks.test.js: check 1: the quote stands in the title or inside one extract PLANTED: refuses a quote with one letter changed | yes |
| P01b | a quote with one letter changed | the quote check reads a capital and a small letter as one | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: check 1: the quote stands in the title or inside one extract PLANTED: refuses a quote with one letter changed | yes |
| P02 | a quote taken from two extracts | the extracts are joined before the quote is looked for | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: check 1: the quote stands in the title or inside one extract PLANTED: refuses a quote taken from two extracts | yes |
| P03 | a source name that stands nowhere | the source's words are not looked for in the title or the address | `scripts/connections/checks.mjs` | caught | 5 | checks.test.js: check 2: the fact's names and numbers stand in the quote, the title or the site's name PLANTED: refuses a source name that stands nowhere | yes |

**All the planted faults.** 262 faults in all: the page's ten in their variants, faults for the build's other rules, and one or more for each mend of the review. The whole battery was run once more at the end, in two halves on two copies of the commit before the last (`9e9fde242`); the last commit adds nine lines to three rows of one test file, and the eight faults it is about were planted again on it. That last run found what no round of the review had. **Four older faults were let pass by every row** (R02b, U11, W04, W05). Each changes what the code does, and in each the real code refuses more than the faulty one. A later mend had come to refuse the rows' cases by another line as well, so the older line had no case left that only it refuses: a number read across the end of the quote and the start of the title was only tried in digits, which a later rule refuses anyway; a period before a long dash and a period after "1a" were only tried where a newer line refuses them too. Each row has such a case again, and each of the four is caught. **Four other faults were broken as plants, not as rows** (S12, S12b, S14, S14c): they put a function into a module that has not imported it since a later mend, so the set-up of four test files threw and their rows were skipped, which is no row failing by its own words. Cut again with the import, each is caught by its own row. **Two are open by design** (E16, E16c): each takes out one of the two refusals that keep a run from writing into a folder that is there already. With one out the other still refuses, so no row goes red; E16b takes out both and is caught. Before the plants: 708 of 708 rows green. After the last one was edited back: 708 of 708 rows green. 262 plants; caught 260; not caught 2; edited back with the same hash 262. Open: E16, E16c. The table of all of them is the appendix at the end.

## 9. The review

`docs/BUILD_RULES.md` section 2 asks for a review by several readers where a change touches ten files or 1,500 lines; this one is 25 files and more than 10,000 lines. It was done as the page says: fresh Sonnet 5.6 readers, read-only, without the built-in advisor, each on its own full copy of the commit it read (without the experiments folder), and each finding handed to another fresh reader whose task was to disprove it by running the code. The grade in the table is that refuter's: CONFIRMED where it could not disprove the finding, REFUTED where the case does not happen, or happens and breaks nothing the page promises.

**Why there were ten rounds.** The first round read the build through five lenses. Every round after it read the mends of the round before, because a mend can make a new fault, and here it did, round after round: the review went on until a round found nothing grave. Rounds 8 and 9 found nothing grave: three small points in round 8, mended by changes that only refuse more, and one in round 9, a limit that is now written down. The reading of mends ended there. Round 10 is of another kind: a reader that plants faults of its own in the code and sees whether a row goes red. After round 9 no line of code changed: the two commits that follow `b4bca870a` change two doc comments in `checks.mjs` and add test rows, and no reader read them. Each row they add was seen to go red on a planted fault (section 8).

- Round 1 on b2fbcd194: 53 findings, CONFIRMED 40, REFUTED 13
- Round 2 on a0b07cb62: 22 findings, CONFIRMED 16, REFUTED 6
- Round 3 on d4a299fd9: 16 findings, CONFIRMED 10, REFUTED 6
- Round 4 on d486d0813: 14 findings, CONFIRMED 10, REFUTED 4
- Round 5 on 6a5d94c80: 14 findings, CONFIRMED 9, REFUTED 5
- Round 6 on 898a4db8d: 12 findings, CONFIRMED 8, REFUTED 4
- Round 7 on 266349672: 8 findings, CONFIRMED 4, REFUTED 4
- Round 8 on 5842358ee: 5 findings, CONFIRMED 3, REFUTED 2
- Round 9 on b4bca870a: 2 findings, CONFIRMED 1, REFUTED 1
- Round 10 on b4bca870a: 7 findings, CONFIRMED 4, REFUTED 3
- All rounds: 153 findings, CONFIRMED 105, REFUTED 48

**Round 1**, on `b2fbcd194`. Five readers on the first build: M what must not move and what must not leave the machine, C the checks of section 5, R the run, F the readers, the record and the sheet, T whether the tests can fail. 53 findings: 40 confirmed, 13 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| M-1 | Taking the keys out of a whole page of JSON could break the page when a text in it held the vendor's address in quotes | CONFIRMED | Mended: each text inside a page is cleaned by itself; the price vendor's own site is never a source |
| M-2 | A company's line could be the vendor's description copied out, which may go into no committed file | CONFIRMED | Mended: at most four words in a row may be shared with the description, and the model is told to use its own words |
| M-3 | A key written in quotes, or with a comment after it, was read with the quotes or the comment | CONFIRMED | Mended |
| C-1 | A quote could begin or end in the middle of a word or a number ("able to supply" inside "unable to supply") | CONFIRMED | Mended: a quote stands as whole words; the same for the words that put a company in a place |
| C-2 | Numbers a fact could tell unseen: a number written in words above twelve, a number with letters ("20MW") | CONFIRMED | Mended |
| C-3 | A name with its capital not at the front ("xAI", "eBay") was not read as a name | CONFIRMED | Mended; a name written all in small letters is still not read (section 7) |
| C-4 | A digit that follows a letter in the source ("Q3") lent its number ("3M data centers") | CONFIRMED | Mended |
| C-5 | A source's word stood "in the address" when it was a few letters of a longer word there | CONFIRMED | Mended: only a whole part of the site's name counts |
| C-6 | A mark standing alone counted as a word of the quote | CONFIRMED | Mended |
| C-7 | Two sentences passed as one in `say` when no space followed the period | CONFIRMED | Mended: the one period of `say` is its last character |
| C-8a | A company on none of our lists ("OpenAI") named in `say` is not seen by code | REFUTED | Stays: the page prescribes that reading; the two readers' question 4 is for it (section 7) |
| C-8b | "Nvidias chips" was not read as the company | CONFIRMED | Mended |
| C-9a | "reinvest", "Growers" and "shall" passed | CONFIRMED | Mended: these forms are refused |
| C-9b | "maybe", "Shareholders", "Stockpiles", "mostly" and "Everyone" pass | REFUTED | Stays: they are other words, and the page asks for forms of the second list only |
| C-10 | Sites kept that the page drops: redd.it, youtube-nocookie.com, a forum named only in the address's folder, a host with a dot at its end | CONFIRMED | Mended |
| C-11a | "3M", "nVent" and "The Register" were refused as a source's name | CONFIRMED | Mended |
| C-11b | "Department of Energy" at energy.gov is refused when the title lacks "Department" | REFUTED | Stays: the page's own letter |
| C-12 | "Tower owners rent space." is refused as the company Tower | CONFIRMED | Stays (section 7): it refuses a good row and lets no bad one through. Round 2 let the plural through |
| R-1 | A later run that could not read a company threw away what an earlier run had read of it | CONFIRMED | Mended |
| R-2 | A run that named only pairs also ran all 28 places, and the other way round | CONFIRMED | Mended |
| R-3 | A model call that was sent and then failed could be recorded as "not sent" | CONFIRMED | Mended |
| R-4 | The counts said "read" for companies asked for | CONFIRMED | Mended: asked, read, left and left out are told apart |
| R-5a | The same extra company could be named twice for one place | CONFIRMED | Mended |
| R-5b | It was then listed twice, on the run's own pages only | CONFIRMED | Mended with R-5a |
| R-6a | The model is told that "has agreed to" is a plan and not a done thing | CONFIRMED | Stays: stricter than the page's three examples; it costs rows and lets none through (section 6) |
| R-6b | That this goes against the page's words | REFUTED | Stays |
| R-7 | Two line-break characters stay raw inside a title shown to the model | REFUTED | Mended all the same: control characters are read as spaces |
| R-8 | A very big company added as a spare pushes a list company to the other side | CONFIRMED | Stays; printed as "changed sides"; a question (section 11) |
| F-1 | A reader saw only the title when the quote stood in the title, and only one extract otherwise | CONFIRMED | Mended: the pack shows the title and every extract the model was shown, the quote marked where it stands |
| F-2 | A planted row that a reader did not answer counted as refused by that reader | CONFIRMED | Mended: only a written "no" counts |
| F-3 | A misspelt part of the design thread's answer was passed over, and its row stayed in | CONFIRMED | Mended: an answer that names what is not there is refused whole |
| F-4a | A changed sentence moved onto another source when a later run read the pair again | CONFIRMED | Mended: the answer to a run's sheet is kept under that run's name and touches that run's rows alone |
| F-4b | A pair taken out stayed out for a later run's new row too | REFUTED | Mended by the same change |
| F-5 | A run with fewer than twelve rows could never be given its twelve planted rows | CONFIRMED | Mended: they may be made from an earlier run's rows |
| F-6 | A planted row and the real row it was made from are both in a reader's pack | REFUTED | Stays: the page asks for both (section 7) |
| F-7 | The same as R-1 | CONFIRMED | Mended |
| F-8 | A bare web address in a text becomes a link on the sheet | REFUTED | Mended all the same |
| F-9 | A later run's sheet counted its gaps over that run alone | CONFIRMED | Mended: over every run so far, with the design thread's answer counted |
| T-1 | No row held that a run takes the one-run-at-a-time lock | CONFIRMED | Mended: every run takes it, and a row holds it |
| T-2 | No row held that a dry run reads no key file | CONFIRMED | Mended: a row |
| T-3 | No row held that the money is set aside before the send | CONFIRMED | Mended: a row |
| T-4 | No row held that the record's command applies the design thread's answer | CONFIRMED | Mended: a row |
| T-5 | The real run's own wiring had no row | CONFIRMED | Mended: the model client's settings and the vendor's read are held by rows |
| T-6 | A ticket left over after a search or a vendor read was not held | CONFIRMED | Mended: a row |
| T-7 | A pattern in a row matched almost anything | CONFIRMED | Mended |
| T-8 | Nothing held the founder's words to the page | CONFIRMED | Mended: the list's file is held by its hash |
| T-9a | That dropped results added to the model's message go unseen, as the reader wrote it | REFUTED | Nothing to do |
| T-9b | No row checked the message the model is sent | CONFIRMED | Mended: a row |
| T-10a | A row's name promises a whole run checked call by call, and it is arithmetic | REFUTED | Stays: six other rows hold the cap |
| T-10b | "Never prints a planted row" has no control | REFUTED | Stays: the sheet is never given a planted row's words |
| T-10c | A row on what a reader is told could not fail | CONFIRMED | Mended |
| T-10d | The made file's rows are checked zero times while it is empty | REFUTED | Stays: the same rules are held on made-up maps |
| T-11 | One row needs the folder the row before it made | REFUTED | Stays: it bites only a run of that row alone |

**Round 2**, on `a0b07cb62`. Three readers on the first mends: NA the checks, NB the run, NC the readers, the record and the sheet. 22 findings: 16 confirmed, 6 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| NA-1 | A number with a mark inside it ("3:1", "7+8") was not looked at | CONFIRMED | Mended: it must stand in the source as that very piece |
| NA-2a | "25" passed when "twenty" and "five" stood apart in the source | CONFIRMED | Mended: a number in words is read as its value, in its place |
| NA-2b | "20MW" stands when "20" and "MW" stand apart in the source | REFUTED | Stays (section 7): the readers read the fact against the quote |
| NA-2c | "twenty-five" let "twenty", "20", "five" and "5" through | CONFIRMED | Mended |
| NA-3 | A too-long text was cut wherever that fell, so "for 200 days" could become "for 20" | CONFIRMED | Mended: the cut is at a whole word |
| NA-4 | A long dash with no spaces joined two words, so a good quote beside one was refused | CONFIRMED | Mended: a long dash ends a word |
| NA-5 | A title the site cut short could not be quoted whole | CONFIRMED | Mended |
| NA-6 | "nonprofit" is refused as a form of "profit" | REFUTED | Stays; told to the founder (section 11) |
| NA-7 | "Towers carry phone signals." was refused as the company Tower | CONFIRMED | Mended for the plural of four plain-word names at a sentence's start |
| NA-8 | A source's name must be a whole part of the site's name ("Constellation" at constellationenergy.com) | REFUTED | Stays (section 7) |
| NA-9 | "one" in a fact is a number and must stand in the source | REFUTED | Stays (section 7) |
| NA-10 | The model was told a stricter rule for a source's name than code holds | REFUTED | Mended all the same |
| NB-1 | A run of places alone printed "The first lookups: 0 of 0" | CONFIRMED | Mended |
| NB-2 | Extra companies for a place the run does not read were passed over | CONFIRMED | Mended: such a run is refused |
| NB-3 | A row was missing for the place half of "sent and then failed" | REFUTED | A row was added; the code was right |
| NB-4 | A key's line that holds a comment alone was read as a key | CONFIRMED | Mended: it is a missing key |
| NC-1 | A later run's sheet told each company's side from that run alone | CONFIRMED | Mended: as the file will hold it |
| NC-2 | A planted "plans to" row kept the base page's title, which may tell the thing as done | CONFIRMED | Mended |
| NC-3 | No row failed when the planted rows' extracts or the quote's marking were taken away | CONFIRMED | Mended: rows |
| NC-4 | The sheet said a missing answer counts as "no", untrue for a planted row | CONFIRMED | Mended |
| NC-5 | A second answer file on the record's command was passed over | CONFIRMED | Mended: refused |
| NC-6 | A reader's "no" to a row found again from the same link and quote left the earlier run's row in | CONFIRMED | Mended: a "no" to a source takes it out of every run |

**Round 3**, on `d4a299fd9`. Three readers on the second mends: PA the checks, PB the run, PC the readers, the record and the sheet. 16 findings: 10 confirmed, 6 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| PA-1 | A tens word and a unit word were one number across a bracket, a slash or a dash ("twenty (five of them new)" was 25) | CONFIRMED | Mended: only a hyphen makes two number words one number |
| PA-2 | "twenty-first" lent 20 | CONFIRMED | Mended: a place in a row is no count, in words and in digits |
| PA-3 | "one hundred twenty-five" lent 25 and 1 | CONFIRMED | Mended: a run of number words is read together and lends no part of itself |
| PA-4 | The last word before a cut may be a number whose "million" was cut off | REFUTED | Stays (section 7) |
| PA-5 | The same quote with dots at its end was "another source", so a "no" to it missed the earlier row | CONFIRMED | Mended: a source is told by its quote's words |
| PB-1 | The wording of one refusal is wrong for one kind of run | REFUTED | Stays: that run is told so by the PB-3 refusal |
| PB-2 | A comment said "a whole run (no pair named)" | REFUTED | Mended: the comment |
| PB-3 | Settings that contradict each other were passed over | CONFIRMED | Mended: refused before anything is made |
| PC-1 | Grave: a reader's pack printed an empty line where the extract with the marked quote belongs, when the quote stood beside a long dash | CONFIRMED | Mended: texts are kept with their long dashes, and no pack is made with a quote that cannot be marked |
| PC-2 | A "no" that came first did not hold when a later run found the same source again | CONFIRMED | Mended: one source has one verdict, whichever run and whatever order |
| PC-3 | The same as PA-5 | CONFIRMED | Mended |
| PC-4 | Run 3's "no" to a second source took the pair out though nobody refused the first | REFUTED | Mended by the same change |
| PC-5 | A planted "plans to" row could keep the base's quote in its rewritten extract | REFUTED | Mended all the same |
| PC-6 | The line for a company a run could not read did not tell its side; the header counts this run alone | REFUTED | Mended in part; the header's count was mended in round 5 |
| PC-7 | The row that was to catch an unmarked quote looked for words that are never printed | CONFIRMED | Mended |
| PC-8 | Three places of the sheet's code that no row held | CONFIRMED | Mended: rows |

**Round 4**, on `d486d0813`. Three readers on the third mends: QA the checks, QB the readers' pack and the run's settings, QC the record and the sheet. 14 findings: 10 confirmed, 4 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| QA-1 | "the one hundred and first plant" let a fact say "one hundred plants" | CONFIRMED | Mended |
| QA-2 | "May 1" is refused when the source writes "May 1st" | REFUTED | Stays (section 7): the safe side |
| QA-3 | Digits mixed with number words ("5 thousand" against "five thousand") are refused both ways | REFUTED | Stays (section 7) |
| QA-4 | No row held that "and" joins number words only after "hundred" or "thousand" | CONFIRMED | Mended: a row |
| QB-1 | A planted "plans to" row could still hold the base's words when its quote ended in a period | CONFIRMED | Mended |
| QB-2 | The marks in a reader's pack can sit at another place than code's check, where the same words stand twice | REFUTED | Stays; the comment says so |
| QB-3 | The run kept each text with its long dashes turned into hyphens, and the record's check then read two words as one, so a row the run passed could fail the whole record | CONFIRMED | Mended: every kept text keeps its long dashes |
| QB-4 | Evening a text twice could change it again | CONFIRMED | Mended |
| QC-1a | The same quote in other capitals was another source, so a refused row could come back | CONFIRMED | Mended |
| QC-1b | A link that differs by a last slash or "www." is another source | REFUTED | Stays (section 7) |
| QC-2 | A source found again gave the record the later run's fact beside the design thread's earlier sentence, a pair no reader saw together | CONFIRMED | Mended in round 4, and replaced by a simpler rule in round 5 (RC-1) |
| QC-3 | A sheet made again with its own answer showed a row another run's "no" had taken out | CONFIRMED | Mended: the row tables are made without the answer to that very sheet |
| QC-4 | Two changes to the code that no row caught | CONFIRMED | Mended: rows |
| QC-5 | A reader's "no" to a company in a place was undone when a later run passed it | CONFIRMED | Mended: it holds in every run |

**Round 5**, on `6a5d94c80`. Three readers on the fourth mends: RA the checks, RB the kept texts, RC the record and the sheet. 14 findings: 9 confirmed, 5 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| RA-1 | "five millionth" lent the count 5. Its refuter saw more: "5 million vehicles" let a fact say "5 vehicles" | CONFIRMED | Mended, the second as a new rule: a number stands with the word of size or the percent right after it, as the source writes it |
| RA-2 | "a hundredth" and "its tenth plant" passed against a source with no such word | CONFIRMED | Mended |
| RA-3 | A source's name with a long dash had no row | REFUTED | A row was added |
| RA-4 | The word counts took a long dash as joining two words, so too long a sentence passed | CONFIRMED | Mended |
| RB-1 | No row could fail for one kept text of a planted row | CONFIRMED | Mended: a row |
| RB-2 | No row for a long dash in a changed sentence and a company's line | CONFIRMED | Mended: a row |
| RB-3 | The same as RA-4 | CONFIRMED | Mended; and a period, a long dash and a new sentence are two sentences |
| RC-1 | Grave: the record could take a sentence and a fact that no sheet had shown among its rows | CONFIRMED | Mended by a simpler rule: a pair is in the file as the first run read it, whole; a later run's row for it is a spare, which stands in its own sheet's table |
| RC-2 | A map this run's own reader took off a row found again was named nowhere | CONFIRMED | Mended |
| RC-3a | A sheet said a source was "in the file already" when the file held another | CONFIRMED | Mended |
| RC-3b | A changed sentence that is not used was passed over | REFUTED | Mended all the same: it is named |
| RC-4 | The same, on the record's command | REFUTED | Mended all the same |
| RC-5 | An answer the record took could make a sheet throw | REFUTED | Mended all the same |
| RC-6 | The sheet's "Companies left in their places" counted this run alone | REFUTED | Mended all the same |

**Round 6**, on `898a4db8d`. Three readers on the fifth mends: SA the checks, SB the record, SC the sheet. 12 findings: 8 confirmed, 4 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| SA-1 | The number rule reads only the word right after a number: "$5 to $10 billion" lets a fact say "$5" | CONFIRMED | Stays (section 7): a stated limit, left to the two readers; a question (section 11) |
| SA-2 | "100 tonnes" is refused against "100t" | REFUTED | Stays (section 7): the safe side |
| SA-3 | "First Solar sells panels to Amazon." was refused at firstsolar.com | CONFIRMED | Mended in round 6; the mend let a number through (TA-1) and was taken out in round 7. Stays as a limit (section 7) |
| SA-4 | Seven parts of the number rule that no row held | CONFIRMED | Mended: rows |
| SA-5 | "Talen sells Amazon power." and "Amazon pays." joined by a short dash passed as one sentence in a fact | CONFIRMED | Mended; the rule was made whole in round 7 (TA-3) |
| SB-1 | The line about an unused sentence said "the file keeps the pair", untrue after the sheet's own answer | CONFIRMED | Mended: the words |
| SB-2 | An earlier run's sheet cannot be made again with an answer that also names a later run | REFUTED | Stays (section 7); the comment says exactly what throws |
| SB-3 | A sentence changed for a pair of a place the same answer leaves out is dropped without a word | REFUTED | Stays; the comment says so |
| SB-4 | Two changes to the code that no row caught | CONFIRMED | Mended: rows |
| SC-1 | The spares' line said "the file keeps each of these pairs as an earlier run read it", untrue once the answer to that very sheet took the pair out | CONFIRMED | Mended: the line tells how the rows of the runs stand |
| SC-2 | The same line named a pair of a place the design thread had left out | CONFIRMED | Mended |
| SC-3 | The same as SB-2 | REFUTED | Stays |

**Round 7**, on `266349672`. Two readers on the sixth mends: TA the checks, TB the record and the sheet. 8 findings: 4 confirmed, 4 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| TA-1 | Grave, and made by a mend of round 6: with "First Solar" let stand in a site's name, "5 Million homes" passed at a site named million.com against a source that says 5 | CONFIRMED | Mended: that mend is taken out again; the line is what the earlier rounds read |
| TA-2 | The same mend let "First plants ..." pass at a site named first-something | CONFIRMED | Mended by the same change |
| TA-3 | "power.- Amazon pays." passed as one sentence in a fact; older than round 6 | CONFIRMED | Mended: a period with a mark right after it ends a sentence, unless the word up to it is a short form |
| TA-4 | Round 6's line newly refused "Inc.-Owned" and "Corp.-Amazon" | REFUTED | Mended by the same change: they pass again |
| TA-5 | Two comments that round 6's mend had made untrue | CONFIRMED | True again with that mend gone |
| TB-1 | A comment said that nothing is told of a sentence changed for a pair of a left-out place | REFUTED | Mended: the comment |
| TB-2 | Two comments said "a row from an earlier run" where the code asks for one that is left | REFUTED | Mended: the comments |
| TB-3 | A comment's list of what throws left one kind out | REFUTED | Mended: the comment |

**Round 8**, on `5842358ee`. One reader on the seventh mends. 5 findings: 3 confirmed, 2 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| UA-1 | A short form that is not on the list is now refused before a comma ("Berwick, Pa., to Amazon"), as it always was before a space | REFUTED | Stays: the safe side. The doc says it and a row pins it (section 7) |
| UA-2 | A listed short form with a bracket in front of it in the same word is now refused ("(Inc.-owned)") | REFUTED | Stays: the safe side. The doc says it and a row pins it |
| UA-3 | Two sentences with the space left out passed in a fact when one digit or a mark stood right before the period ("phase 2.Amazon pays."); older than the mends | CONFIRMED | Mended: one more line, which can only refuse more. A period right after a single letter stays (section 7) |
| UA-4 | The row for two periods in a row could not fail | CONFIRMED | Mended: the row holds two cases that nothing else refuses |
| UA-5 | "halving", "halve" and "doubling" were no words of share | CONFIRMED | Mended: four words added to the list |

**Round 9**, on `b4bca870a`. One reader on the eighth mends. 2 findings: 1 confirmed, 1 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| VA-1 | Two sentences pass in a fact when a period begins a word ("power .Amazon pays."), a kind the doc did not name; older than the mends | CONFIRMED | Stays: it needs a misplaced space. The doc names it now and a row pins it (section 7) |
| VA-2 | "20MW" stands when "20" and "MW" each stand somewhere in the source, not side by side | REFUTED | Stays: each piece stands in the source, as the page asks. The doc says it exactly now, a row pins it, and the pairing is the two readers' (section 7) |

**Round 10**, on `b4bca870a`. The lens that plants faults: 30 of its own, 23 caught by a row, the 7 not caught each to a refuter. 7 findings: 4 confirmed, 3 disproved.

| Id | What was found | The refuter | Decision |
|---|---|---|---|
| X-9 | No row goes red when the run stops asking whether an added company's ticker is retired | REFUTED | No change: today the list holds no retired ticker at all (asked for each of the eleven), so the fault changes nothing; the line is a second lock for a later list |
| X-11 | No row saw that a model call is given its ninety-second limit | CONFIRMED | Row added: every call gets a limit of its own, of that length |
| X-15 | No row saw the upper limit of forty on the words a company's line rests on | CONFIRMED | Cases added to a row: forty pass, forty-one are refused |
| X-20 | One half of a condition on a planted "switched" row can be taken out and no row goes red | REFUTED | No change: the other half refuses the same rows (none of the 100 pairs tells the two apart) |
| X-23 | The record's own "at most four rows in a group" had no row; the made file's has one | CONFIRMED | Row added: a fifth is refused, a fourth is not |
| X-25 | No row saw which run's day the record takes when it is made from two runs | CONFIRMED | Cases added to a row: the last run's day |
| X-27 | The made file's lookup of a row can drop its test of the group and no row goes red | REFUTED | Row added, on a record that the record's own rules refuse; the command cannot reach it |

**What the refuters saw on the way** and is not in the tables: the search may join pieces of a page with "[...]", so a quote could have crossed two pieces (round 1: mended, a quote stands inside one run between such marks); "5 million vehicles" let a fact say "5 vehicles" (round 5: mended, the number rule); "Talen sells power." and "They buy it." joined by a long dash passed as one sentence (round 5: mended); "halves" was no word of share (round 7: mended); "21st" at 21st.com and "5M" at 5m.com stand by the site's name alone (round 8: as the page's sentence allows; the doc says it exactly now, and it is a limit in section 7).

**What the readers checked and found right**, in their own runs: no row in the file that no sheet showed, over 4,000 made-up cases of two and three runs with 10,433 record rows in round 6 and 3,710 in round 7; no "no" of a reader or of the design thread that did not hold, whatever the order of the runs; the fact check never passing a fact the code before a mend refused, over a matrix of 150 facts by 40 sources; each row of the last five rounds failing when the code it is for was taken out; the one new line of round 8's mend only refusing more, over 1,200,000 calls in round 9; no older expected value changed by the last mends.

**The readers themselves.** One reader of round 5 wrote scratch files of its own into the machine's temp folder, against its rule; they were deleted, they held only its own test files, and from round 6 on the rule names the temp folders. In round 6 two readers ran read-only git commands in their copies, which are no repositories; nothing was written. No reader opened a folder it was told not to, by its own report and by the copies checked afterwards: each build file in each copy was compared with the commit, and each was the same. The build's own tests make their temp folders under the machine's temp folder when they run; the readers of the last rounds said so, because their rule names that folder.

**The lens that plants faults** ran last (round 10 in the tables), on its own copy of `b4bca870a`, with the list of every fault the builder had planted, so that it would plant others. It planted 30 faults. 23 were caught by a row and 7 were not. Each of the 7 went to a refuter, which planted it again and graded it: 4 are gaps in the tests (CONFIRMED), all small, and 3 change nothing the code can be given (REFUTED). None of the seven lets a row without a source through, breaks the cap, or lets a key or the vendor's text out. Each gap has a row now. The lens's own first line says "24 caught, 6 not caught"; its table holds 23 and 7, and the table was taken. Its copy and its refuter's were compared with the commit afterwards: every build file the same.

## 10. Checks at the end

| Check | What it showed |
|---|---|
| The full suite, once, in WSL (Node 20, UTC, 8 workers, under the suite lock), at the last commit | 72,970 rows passed, 0 failed, 231 skipped, in 2,216 test files (the skipped rows are skipped by the tests' own settings, none of them in this folder) |
| The tests that walk the repository's files (149 files) and this folder's, in WSL, before the suite | 12,911 of 12,912 rows passed. One row of main's own, an importer census in `src/config/backingBetaFlags.test.js` with a 5-second limit, ran out of time at 8.1 s while two other test runs loaded the machine. It passed in the full suite right after, in 3.3 s, and had taken 2.7 s on a quiet machine with this build's files in place |
| The lint gate over the whole repository, in WSL | exit 0, no warning |
| The production build (`vite build`), in WSL | exit 0. All 129 built files have the same hashes as the build of main (`d3a6c804a`): no byte a player downloads changes |
| The folder's ten test files on Windows | 708 of 708 rows green |
| Both lints on the changed files, on Windows | exit 0 |
| `build.mjs --check` | "src/data/connectionsMap.js matches." |
| `record.mjs --check` | passes: 0 living rows, 28 places |
| The dry run, the eleventh | exit 0; the same printed lines and the same sheet as the tenth; 0 requests left the machine |
| A merge with every open pull request, in memory (eleven, listed from GitHub) | No conflict with any, and none changes a file of this build. #1272 changes `form.js`, which the checks import: both sides' tests on the merged tree, 2,573 rows passed. #1273 changes nothing this build reads: both sides' tests on its merged tree all the same, 1,351 rows passed. Three old dependency pull requests change the package lock; their merges were not installed and run |
| Main | fetched again at the end: still `d3a6c804a`, the commit this branch was cut from |
| Characters | the 25 files and this record hold no character that is never welcome |
| The lines cited in this record | set by a script from the last commit, and checked against it again by script |

## 11. Questions for the plan thread

1. **The month "May".** `may` is on the page's list of words neither text may hold, so "in May 2025" is refused in a fact. Should the month pass?
2. **"nonprofit"** is refused as a form of "profit". Should it pass?
3. **A span of numbers.** Code reads the word right after a number and no further (section 7). Should code read spans too, or is this for the two readers, who see the whole extract?
4. **An added company's side.** A spare the design thread names counts as "smaller"; a very big one can push a list company to the other side (section 7). Should an added company keep the side the design thread gives it?
5. **Links that were refused.** A row whose link a reader refused in run 1 can be found again in run 2 under a slightly different link, and is then another source. Should run 2 leave out every link that run 1's readers refused, by its site and path?
6. **The guard list of the offered directions.** The made file names 14 offered directions by id. No test here imports the catalogue of offered directions to hold those ids to it, because that would need one line in a guard list this page does not name. Should that line be added?

## 12. What was not checked, and what was not run

- **Nothing real.** No search, no model, no price vendor was called. What the search really returns (how extracts are joined, how often a result has no day), how the model answers these words, and what a run costs are all unknown until run 1.
- Whether the price vendor gives a market value in dollars for a company listed abroad, which would change the order of a place.
- The drawing's 111 sentences, which were not given to this build.
- The two readers and the planted rows on real rows: built and tested on made-up rows only.
- The live app, the live database, the live site: nothing here touches them.
- The file with the keys was never opened, by the builder or by any reader. Whether the three keys are in it is first known when a real run prints "present" or "missing".
- The folders the page says not to open were not opened, listed or searched.
- The two last commits were read by no reader. They change two doc comments and add test rows, and no line of code; each added row was seen to go red on a planted fault.
- The merges with three old pull requests that change the package lock (#980, #427, #422) were made in memory and have no conflict, but were not installed and run.

## 13. After this record was first committed

Added Wednesday, December 30, 2026, 11:02 PM US Central, in a second commit that changes this file only. Above, two sentences were made exact (the line on main in the head, and the "Link" cell in section 3); nothing else was changed. No code changed, and still nothing was run for real.

| What | What it showed |
|---|---|
| At the commit that added this record (`779cd56f2`), in WSL | The production build again: exit 0, all 129 built files the same as main's build. The tests that walk the repository's files and this folder's: 12,912 of 12,912 rows passed, on a quiet machine |
| The one row of main's own that ran out of time (section 10) | It did so once more, in a first run of the file-walking tests at that commit, while the builder's own clean-up of old Linux worktrees loaded the disk. Looked at after that: alone it takes 2.1 s at main and 2.0 to 2.4 s on this branch (three runs each, turn about); in the same run of all the file-walking tests on a quiet machine it takes 3.9 s at main and 4.0 s on this branch. So it is near its limit of 5 seconds at main already, in that kind of run, and this build does not move it. Nothing was changed for it |
| Main | Moved: another chat's #1273 was merged at 10:31 PM US Central (main is now `cb2ccb85b`). It changes 15 files and shares none with this build. The branch was left as it is, cut from `d3a6c804a` |
| This branch merged into that main: the tree GitHub tests, made as a scratch commit that stands on no branch and was not pushed | Lint gate over the whole repository: exit 0. Production build: exit 0, all 129 built files the same as the new main's build. The file-walking tests: 12,912 of 12,912 rows. **The full suite a second time: 73,038 rows passed, 0 failed, 231 skipped, in 2,216 test files** |
| The open pull requests, listed from GitHub again before the push (ten, #1273 being merged) | No conflict with any in memory, and none changes a file of this build |
| Main, right before the push | Fetched again: it had not moved again |
| After this second commit | Only the scan of characters and the check of the cited lines were run: it changes this file alone |

## 14. Run 1, and the one mend after it

Added Thursday, December 31, 2026, 12:03 AM US Central. The lines cited in this section are those of `b5c4036fe`. Where an earlier section says that the model is told the lengths code checks, this section stands in its place: since this mend two lengths are told tighter than they are checked.

**Run 1.** Started on the founder's own typed "go" on Wednesday, December 30, 2026, at 11:33 PM US Central, into the folder `run-1`, the whole run, the cap as built. It ended by itself 35 seconds later, as built: of its first ten lookups one gave a row that passed code's checks, and five are needed to go on. No reader was started and no sheet was made. By the plan thread's page of 11:43 PM that night run 1 counts as a trial: its one row is not used, and the folder `run-1` is given to none of the commands that make the packs, the sheet, the record or the file. What it spent counts against the cap.

| What | Count |
|---|---|
| Main, fetched first | still `cb2ccb85b`; it shares no file with this build |
| The three keys | each printed "present"; no value was printed or read |
| Pairs looked up | 10 of 100 |
| A row that passed code's checks | 1 |
| The model's own "no" | 0 |
| Refused by a check | 9 |
| The checks that refused, by name | `fact_too_long` 5, `say_too_long` 3, `source_has_no_name` 3, `fact_name_not_in_source` 2, `no_group_fits` 2, `fact_word` 1, `say_word` 1 |
| Search results | 80 returned, 79 shown to the model; 1 dropped as a forum's |
| Searches that reported a cost of their own | 10 of 10 ($0.007 each); counted at six cents: 0 |
| Places and companies | not run; 0 reads from the price vendor |
| Spent | **$0.1910**: the model $0.1210 in 10 calls, the search $0.0700 in 10 searches |
| Requests that left the machine | 20, to the model's and the search's hosts; refused by the guard: 0 |

What the ten showed. The checks did what the page asks; what failed stands in front of them. The fact was 15 or 16 words in five lookups (code allows 14) and the sentence 14 to 17 in three (code allows 13); in two lookups the lengths were the only cause. In six lookups the model chose a site the builder does not know (the builder's own rough reading of the sites' names, no reader's), and in three of those it gave the site's address, or its name in small letters, as the source's name, which the rule "`source` needs at least one name word" (section 6) refused. In two the model named as the buyer the place the list has as the seller, so no group of the list fitted. In one the fact held two name words that stand neither in the quote nor in the title nor in the site's name. One sentence held "must" and one fact "will".

**The mend** (the plan thread's page of December 30, 11:43 PM: "One small mend to the model's words, then run 1b"). Only what the model is told for a pair changes. No check moves, and neither do the search's question, the eight results, the readers' questions or the first ten's bar of five. Two files changed since stop 1: `scripts/connections/prompts.mjs` and its test file.

| The plan thread's point | What was built | Held by |
|---|---|---|
| The model is told at most 11 words for the fact and 10 for the sentence; code keeps 14 and 13 | Two numbers of their own, `scripts/connections/prompts.mjs:34` and `scripts/connections/prompts.mjs:35`, used in the two lines the model reads. Code's own lengths are untouched (`scripts/connections/checks.mjs:718`, `scripts/connections/checks.mjs:717`) | Two rows: the told lengths are 11 and 10, smaller than the checked ones, and the only lengths in words of a sentence that the model reads; a fact of 11 to 14 words and a sentence of 10 to 13 still pass code, 15 and 14 do not |
| The model is told what a good source is, takes it where one shows the connection, and answers no where only poor ones do | One paragraph in the plan thread's words (`scripts/connections/prompts.mjs:119`) | A row that holds the paragraph letter for letter and where it stands |
| One sentence more in the `source` line: a company's or a paper's name with its capital letter, never a bare web address, never a site's name in small letters | The sentence stands at the end of that line (`scripts/connections/prompts.mjs:127`) | A row |
| The words on data, the three things a source does not show and the list of words stay letter for letter | Unchanged | A row that takes the pair's words without the three changed lines and the new paragraph and compares their hash with the one taken from the commit before the mend (`dc7b5792f`); the same row holds the whole of the pair's words and the words for a place by their hashes |

**Checks on the mend**, at `b5c4036fe`:

| Check | What it showed |
|---|---|
| The folder's ten test files | 713 of 713 rows green: the 708 of stop 1 and 5 new rows |
| Both lints on the build's files | exit 0 |
| `build.mjs --check` and `record.mjs --check` | the made file matches; the record keeps its rules, with 0 living rows |
| A dry run through all 100 pairs and all 28 places, the thirteenth | exit 0; 0 requests left the machine. The same printed lines and the same sheet as before the mend, but for the run's day and the line that now counts run 1's $0.1910 as an earlier real run |
| Planted faults | 18, each planted in a scratch copy, the test file run, and the file put back with the same hash: each told length set to the checked one; a number of its own in the fact line; the paragraph on a good source gone, or without its last sentence, or without the little-known site; the source line's new sentence gone; one word changed in the words on data, in the three things, in the lead of the list of words and in the words for a place; each of code's two lengths moved to the told one; the older words of the fact line and of the source line changed; words added to the fact line, to the say line and to the source line. **18 of 18 caught** |
| Not run | The full suite in WSL. It is owed once after the last code edit, before the last stop (the plan thread's page of December 30, 11:29 PM) |

**The one reader's look.** One fresh Sonnet 5.6 reader, read-only, on its own copy of the mend's first commit, with the plan thread's page word for word. By the plan thread's cap there is one look, one round of mends, and no second look. It found nothing grave: no way the change lets a row without a source through, and no effect on money or on keys. Three small points:

| Id | The point | What was done |
|---|---|---|
| WA-1 | The new words send the model to known papers and to companies' own pages. The check of a source's name, which is unchanged and not this mend's to touch, refuses a name whose words stand neither in the page's title nor in the site's address: a paper known by a name of several words whose address holds only its initials, or a company whose address spells its name with other words. The check did so before the mend | **A limit.** It costs rows and lets none through. Run 1b's refusals named `source_word_nowhere` show how often it bites |
| WA-2 | The row "every other word stands as it stood" leaves three lines out, and the rows that hold those lines hold spans of them: words added to the fact, say or source line were seen by no row | **Mended, in the test file only:** the same row now holds the whole of the pair's words by their hash. Three planted faults of this kind are caught |
| WA-3 | A government's page is named neither among the good sources nor among the poor ones, while the page's question 5 for the readers counts a government as good enough | **A limit, and a question for the plan thread.** The paragraph is the plan thread's letter. It can cost a row where only a government's page shows a connection |

The reader's copy was compared with the commit afterwards: it left no file of its own, and every build file was the same.

## 15. Run 1b, the two readers, and the sheet

Added Thursday, December 31, 2026, 12:21 AM US Central. Counts only: no sentence of the model's, no site's name and no text of the price vendor's stands here. The rows themselves are on the sheet, `docs/audits/20261231_CONNECTIONS_SHEET_RUN_1.md`. **Nothing on it is approved**, and nothing was written into `scripts/connections/record.json` or the made file: `record.mjs --check` still counts 0 living rows.

**Run 1b.** The founder's typed "go" under the plan thread's page of December 30, 11:43 PM covers it once. It started on Thursday, December 31, 2026, at 12:07 AM US Central from the pushed head `55999e824` (main fetched first: still `cb2ccb85b`), into the folder `run-1b`, the whole run, the cap as built. It ended at its end six minutes later, exit 0. The folder `run-1` was given to no command.

| What | Count |
|---|---|
| The three keys | each printed "present"; no value was printed or read |
| The first ten pairs | **7 gave a row that passed code** (5 are needed to go on). The 3 refused, each cause counted once a pair: `fact_word` 2, `quote_not_in_source` 1, `source_has_no_name` 1 |
| All 100 pairs | **46 gave a row that passed code**; the model's own "no" 9; refused by a check 45. No search failed, no model turn failed, no call was not sent |
| The checks that refused, by name, every time | `fact_name_not_in_source` 23, `fact_word` 17, `fact_too_long` 11, `source_word_nowhere` 10, `fact_number_not_in_source` 5, `no_group_fits` 5, `say_word` 5, `quote_length` 4, `quote_not_in_source` 3, `buys_unreadable` 2, `fact_missing` 2, `say_missing` 2, `source_has_no_name` 2, `source_missing` 2, `fact_not_one_sentence` 1, `fact_too_short` 1, `say_too_long` 1, `source_too_long` 1 |
| The same, each cause once a pair | `fact_word` 14, `fact_name_not_in_source` 13, `fact_too_long` 11, `no_group_fits` 5, `say_word` 5, `source_word_nowhere` 5, `fact_number_not_in_source` 4, `quote_length` 4, `quote_not_in_source` 3, the rest 1 or 2 each |
| The words that refused a fact or a sentence | "will" 8, "grow" 3, "price" 2, "rise" 2, and once each "boom", "must", "profit", "stock", "every", "most", "shares" |
| "may" and "nonprofit" | refused nothing in this run |
| Search results | 800 returned, 796 shown to the model; dropped before it: 3 as a forum's, 1 whose link is not https |
| Searches that reported a cost of their own | 100 of 100 ($0.007 each); counted at six cents: 0 |
| Places and companies | 28 of 28 places run; 135 companies asked for and read from the price vendor; code left 98 in their place and left out 37 (24 as not belonging, 13 refused) |
| Spent | **$2.2147**: the model $1.5147 in 128 calls, the search $0.7000 in 100 searches. With run 1: **$2.4057 of the $6.00** |
| Requests that left the machine | 363: 100 to the search's host, 128 to the model's, 135 to the price vendor's; refused by the guard: 0 |

**The mend, counted** (the plan thread's two counts). Of the 91 answers with a connection, 11 facts were still over code's 14 words (8 of 15 words, 3 of 16) and 1 sentence was over code's 13 (14 words); in run 1 it was 5 and 3 of 10. The model wrote more than the told 11 words in 69 facts and more than the told 10 in 54 sentences: the told lengths pull the lengths down, they are not kept. Of the 91 pages the model chose, by the builder's own rough reading of the sites' names (no reader's): 13 a filing, 27 a company's own page, 21 a known paper or trade paper, 4 a filing's text on a site that copies filings, 1 a government's page, and 25 a little-known site. In run 1 six of ten were little-known sites. Two rows were still refused for a source's name without a name word, and 5 pairs for a name word of the source that stands neither in the title nor in the address (the limit WA-1 of section 14).

**The two readers.** Two fresh Sonnet 5.6 readers, each alone, each given the path of its own pack and nothing else; neither saw the other's answers or the model's own "shown". The packs were made from the folder `run-1b` alone: 46 real rows, each with its whole extract and the quote marked in it, 12 planted rows, and 98 companies, in an order of its own for each reader. The brief is the tool's own, word for word, with one practical note added by the builder: that the file is long and is read in parts to its last line, and which ids it holds. Each answered every id, with "yes" and "no" alone.

| What | Count |
|---|---|
| The planted rows | 12, three of each kind (another row's quote, buyer and seller switched, a plan told as done, one company's case told as everyone's), each made from a real row of its own. **Reader 1 refused 12 of 12, reader 2 refused 12 of 12; none passed both.** The readers pass their own check, so no second pair read. No planted row is on the sheet |
| The real rows | 46 read; **32 taken out, 14 live**, on 20 map rows of the list's 151. Two of the 14 lost one of their two map lines |
| The questions that took rows out, each counted once a row | q2 (the fact shows what the sentence says) 20, q3 (the map line is fair) 15, q5 (the source is good enough) 13, q1 (the quote says the fact) 8, q3b (the second map line) 7. Both readers said a "no" on 27 of the 32; one reader alone took out 5 |
| Question 5 | The 13 rows it took out are the 13 that rest on a little-known site by the builder's rough reading; 12 of them got the "no" from both readers. The 14 rows that live rest on 5 filings, 5 companies' own pages, 3 papers or trade papers and 1 filing's text on a site that copies filings |
| How often the two disagree | on 5 of 46 real rows, under the one in five the page names. In each of the five, one reader said "no" to one question (q2 four times, q1 once) and the other said "yes" to all |
| The companies | 98 read; 9 taken out; 89 left, 55 big and 34 smaller |
| Answers missing | 0 |

**The gaps** (the sheet names each place). After both readers, 27 of the 28 places have fewer than three rows, 12 of them none; 15 places have fewer than two smaller companies, 9 of them none.

**What was not checked.** Why question 2 took out the most rows was not looked into by the builder: the design thread reads every row with both readers' answers. The builder's sorting of sites is rough and by name alone. No row was repaired, and the model was not asked again. The full suite in WSL was not run: no code changed after the mend, and it is owed once after the last code edit, before the last stop.

## 16. The design thread's list, and the changes before run 2

Added Thursday, December 31, 2026, 3:02 PM US Central. **No run was made for this section and nothing was sent: $0.** Counts only: no sentence of the model's, no site's name from a run and no text of the price vendor's stands here. Lines are those of `42d9c2974`, set by a script from the committed files (VERIFIED).

**What came in.** The plan thread's page of Thursday, December 31, 2026, 12:03 PM US Central (it takes the place of its 11:50 AM page, whole), its addition of 12:06 PM (change C), and one file from the founder: the design thread's list. The file had the size and the hash the page names (73,972 bytes, SHA-256 `9bac1729b8e2d01462ef87f959939e56049343426a573e2cdfc6130e4acd6fc7`) and is committed byte for byte as `scripts/connections/list.json`; a test holds it to that hash. Under the withdrawn 11:50 AM page nothing had been changed: the branch stood clean at `9041a0ca4`. **Nothing in the list is approved by the founder**, and nothing was written into `scripts/connections/record.json` or the made file's rows: `record.mjs --check` still counts 0 living rows.

**The list in numbers.** 99 pairs: 85 are looked up, 14 live after run 1b and have no question. 7 pairs are left out: not looked up and not in the file. 28 places, 198 map rows (run 1b's list had 151), 148 companies standing 152 times in a place (run 1b: 130 and 135). Seven groups name more than four places. All 100 pair ids of run 1b stand in the list letter for letter: 93 among the pairs, 7 among the left out; 6 pairs are new. No id is worked out from the groups any more: `list.mjs` takes each pair with its id, its two places, its sentence, its reading and its question from the JSON, and only checks that the id is the two places' ids joined (`scripts/connections/list.mjs:124`).

**What each change touched.**

| The page | What was done | Where |
|---|---|---|
| 2.1 Pair ids come from the JSON | The pairs are read from the list's `pairs`; an id that is not its two places is refused | `scripts/connections/list.mjs:183` |
| 2.2 `say` and `uses` are the list's | The model's fixed form holds five parts and neither a sentence nor a buyer; the list's sentence and reading are set beside its answer before the checks, and they win | `scripts/connections/prompts.mjs:60`, `scripts/connections/run.mjs:331` |
| 2.3 `ask` is the search's question | The search is sent the pair's own question. **`CN_WORDING` is no setting any more**: the two wordings are gone, and a run that sets it is refused before anything is made | `scripts/connections/run.mjs:305`, `scripts/connections/run.mjs:118` |
| 2.4 One reading, a row on both maps, four a group | A group holds four rows: the first four that live, in the list's order. A pair cut from one map stays on the other; cut from both, it is out. The sheet names each cut | `scripts/connections/list.mjs:42`, `scripts/connections/record.mjs:405` |
| 2.5 `leftOut` and `state` | A pair with no question is not looked up, and a run that names one is refused. A left-out pair is no pair of the list | `scripts/connections/list.mjs:190` |
| 2.6 `belongs` and `does` | The model is asked the place's own question about a company and answers only whether it belongs and with which words of the description. The company's line is the list's, set beside the answer for the checks | `scripts/connections/prompts.mjs:226`, `scripts/connections/run.mjs:371` |
| 2.7 Companies as the JSON says; no company changes sides | Each company stays on the side the list has it on. A smaller one that is bigger than the place's smallest big one is left out and printed. The record refuses a company on the other side | `scripts/connections/list.mjs:243`, `scripts/connections/record.mjs:587` |
| 3 The rows that live | A row of an earlier run is taken only as far as it was read under today's list: the list's sentence needs the run's readers or a fresh reader's yes to questions 2 and 4, a map line the run's readers or a fresh reader's yes to question 3, and a row whose run read another buyer than the list names is not taken. A fresh reader's yes counts only for the very sentence it was said to (the mend LA-1 below). A changed link comes in with the answer | `scripts/connections/record.mjs:375` |
| 4.1, 4.2, 4.4, 4.5 What the model is told | "Shown" only if ONE result shows what the sentence says; the fact names who or what it is about and never begins with the six openings; a government's or a regulator's own page is a good source; "goes with" in the page's words. The whole of the told words is held by a hash in a test | `scripts/connections/prompts.mjs:43` |
| 4.3 The two limits of the checks that move | A name in the fact, and a word of the source's short name, may stand in any extract of the same result. Numbers stay as they were | `scripts/connections/checks.mjs:632`, `scripts/connections/checks.mjs:723` |
| 4.5 The readers' line | One line of the readers' pack. The five questions are letter for letter as before | `scripts/connections/readers.mjs:193` |
| 4.6 Thirteen more sites left out | Added to the sites the checks drop, and the search is told to leave out the same sites | `scripts/connections/checks.mjs:156` |
| 5 A One second try | Where a check refuses the answer for reasons the model can mend, the same message is sent once more with a block under it: code's reasons by name, each with the word, name or number of the model's own answer that caused it, and the model's own first answer. Never a third. The pair's page keeps both answers and both lists of reasons. The first ten are counted after their second try. The block names at most twelve reasons (the mend LA-7 below) | `scripts/connections/run.mjs:336`, `scripts/connections/prompts.mjs:185` |
| 5 B A source refused on question 2 or 3 alone counts afresh | A source is held out of later runs only on a reader's no to question 1 or 5, or by the design thread. A run is told which earlier runs' refused links to leave out, and a link refused so for a pair is dropped before the model sees the results. The trial folder is never read, however its name is spelt (the mend LA-2 below) | `scripts/connections/record.mjs:108`, `scripts/connections/run.mjs:73` |
| 5 C A reader's no to a company counts for its run | The last run that read a company for a place decides, with that run's readers. A company the design thread took out stays out | `scripts/connections/record.mjs:427` |
| 5 "Also" | The sheet counts the places that hold a company, keeps each run's rows in a table of its own with no row twice, and counts the places with three rows or more. "May" is not built | `scripts/connections/sheet.mjs:57` |

`money.mjs`, `runtime.mjs` and `places.json` are not in the change. In `checks.mjs` nothing moved but the thirteen sites and the two named limits. In `readers.mjs` one line changed.

**Near the part of `run.mjs` that may not be touched.** The page forbids the start of `run.mjs`: the settings' go, the key file, the lock, the ledger, the guard. None of those five was changed, and each is reached in the order it was. Four changes stand beside them, because the page's own orders need them. They are said here so that they can be checked against the diff: (1) where the settings are read, the wording setting became a refusal and a new setting, `CN_REFUSED_FROM`, is read after the go is checked; a real run that looks up pairs must say it (`scripts/connections/run.mjs:119`); (2) a company a run adds must bring its line, since the model writes none; (3) at the run's head the wording is gone and the links to leave out come in, and the choice of a run's pairs, which stands above the lock, takes the pairs the list has a question for, refuses a named pair that has none, and checks each pair's sentence before anything is sent (`scripts/connections/run.mjs:236`); (4) the command reads the refused links of the named earlier runs from their folders after the keys are read and before the run starts (`scripts/connections/run.mjs:553`). It reads files of an earlier run's folder only, sends nothing, and does the same in a dry run.

**Why one company changed sides in run 1b, and why it cannot now.** The old list named four smaller companies for Building crews, and the smaller side holds three. All four belonged. The old order kept the three smallest on the smaller side and set the fourth, STRL, with the big ones, where there was room because one big company had been left out. Now a company's side is the list's and is never worked out from its size: the order is made side by side, a smaller company that is bigger than the place's smallest big one is left out and named on the sheet, and the record refuses a company that stands on the other side than the list's. The new list has STRL on the big side.

**The dry run.** One dry run through all 85 pairs and all 28 places, on the final code (`dry-16`; the one before the mends printed the same lines but for its name). Every answer in it is made up by the script's own stand-in. No key is read and nothing is sent: requests that left the machine 0, refused by the guard 0, spent $0. Second tries are planted behind the stand-in: of every ten pairs, four give a first answer that a check refuses, each in its own way (a quote with one letter changed, a fact with "will", a fact with a name that stands nowhere, a fact that runs too long). The first two are mended on the second try, the third is given again unchanged, and the fourth is followed by the model's own no.

| | |
|---|---|
| Pairs looked up | 85 of 85, each with the list's own question |
| **Second tries asked** | **36** |
| **After the second try** | **18 passed**, the model said no to 9, 9 were refused again, 0 were not sent or failed |
| Never a third | 149 model calls in all: 85 first tries, 36 second tries, 28 places |
| Pairs that passed code's checks in the end | 58; the model's own no 18; refused 9 |
| The first ten | 7 passed, counted after their second try (5 are needed to go on) |
| Map rows | 58 pairs on 116 map rows of the list's 198; 4 map rows cut from a full group |
| Places | 28 of 28 read; 152 companies asked for, 111 left in their places; 28 places hold a company; 23 places have three rows or more |

These are counts of made-up answers. They show that every path runs; they say nothing about what run 2 will find.

**Planted faults.** 46 faults were planted one at a time in the changed code (the two limits and the sites, the told words, the second try, the refused links, the settings, the list's order and sides, the record's rules, the sheet's lines, the readers' line), each in the worktree's own file and each file put back after. 45 reddened a row. The one that did not: a second try asked after the run was halted. The money door refuses to send it either way, so no request and no cent was at stake, but no row held that the pair ends at its first try. A row holds it now, and the same fault planted again reddens it. After the one round of mends all 46 were planted again on the final code: 46 reddened a row, and the tree was as git has it after the last.

**The 14 rows that live, read again (the page's section 3).** Seven of the 14 get the list's sentence, and eight map lines of living rows are new or have another group. A pack of 14 rows was made from the pages of `run-1b`: 10 real rows (a row may bring a sentence and a line) and 4 planted ones, two with another pair's sentence and two with a line turned round. One fresh Sonnet 5.6 reader read it alone and answered with ids, yes and no.

| | |
|---|---|
| Planted rows refused | 4 of 4 |
| Sentences: yes to questions 2 and 4 | 6 of 7 |
| **The one no** | **`heavy-machines__copper`: question 2 no.** The row is not taken under the list's sentence. The list has no question for it, so run 2 does not look it up either: it is the design thread's to settle |
| Map lines: yes to question 3 | 8 of 8 |
| Answers missing | 0 |

The pack, its key and the reader's answers are in the run's own folder, outside the repository, under `run-1b/reread/`. The answer file that the record's command takes is `fresh-reader-answer-with-sentences.json` there: beside each yes it carries the sentence that was read, which the mend LA-1 below asks for. The file made before that mend, `fresh-reader-answer.json`, has no sentences; the record refuses it now, and it is left as it is.

What the record WOULD hold was made as a trial into a scratch file, never into `record.json`: with no fresh answers, 7 living rows on 11 map rows; with them, **13 living rows on 26 map rows**, and four places with three rows or more, Chips among them with four. Of run 1b's companies only those whose line is the list's own are taken, one company in one place, until run 2 has read all 28 places.

**The two links.** Both filings were opened with the chat's own web tool, never with the script, and each row's quote stands on the filing itself letter for letter, once. The record takes a changed link with the answer file (`scripts/connections/record.mjs:270`), and the trial record with both links passes the record's own rules. One limit: with a changed link the record still keeps the title that the run read, the copy's. No screen shows the title.

**The one reader's look.** The page caps the review of this change: one fresh Sonnet reader's look at the whole change, one round of mends, then stop. That is what was done, with one fresh Sonnet 5.6 reader, alone, on a snapshot of `d7eb196aa`, with the page word for word, the diff and run 1b's pair ids. **This is not the review by several readers that `docs/BUILD_RULES.md` asks of a change of this size; the page's cap stands in its place. No second round was made, and nobody has read the mends but the rows that hold them.** The reader was told to look first at two things.

- **Every request a real run sends still goes through the ledger: it holds.** `money.mjs` and `runtime.mjs` are not in the change. A second try is sent the way the first is, through the same seam and the same ledger. Where the cap does not let a second try through, it is not sent, the run halts and the first refusal stands. There is never a third. The first ten are counted after their second try. The go's checks are as they were. `CN_REFUSED_FROM` reads files only, after the keys and before the lock and the guard.
- **No pair id changed: it holds.** All 100 ids of run 1b stand in the list.

Seven findings, none graded high by the reader. Six are mended, one is a limit.

| | The reader's grade | What it found | What was done |
|---|---|---|---|
| LA-1 | medium | A fresh reader's yes was not tied to the sentence it was said to: had the list changed a sentence again, the old yes would have counted for the new one | Mended. The answer carries the sentence that was read, and it must be the list's of today (`scripts/connections/record.mjs:355`) |
| LA-2 | low | The trial folder could be named `Run-1`, `RUN-1` or `run-1.`, which Windows opens as the same folder | Mended, in the run and in the record (`scripts/connections/record.mjs:136`) |
| LA-3 | medium to low | The readers' pack cannot take `run-1b` as an earlier run under the new list: `readers.mjs` reads a run's pages by the list of today and counts 7 too few | **A limit.** The page lets one line of `readers.mjs` change. It matters only if run 2 itself gives fewer than twelve rows, when the planted rows are meant to be made from an earlier run's rows too |
| LA-4 | low | What the design thread took out of a row whose run read another buyer was dropped, so the same source could come back in a later run | Mended: the take-outs are counted first (`scripts/connections/record.mjs:373`) |
| LA-5 | low | A fact with no word in it had no words among the reasons, so it got no second try | Mended (`scripts/connections/prompts.mjs:147`) |
| LA-6 | low | A changed link could point to a site that is never a source | Mended: such a link is refused, as a result from that site is dropped |
| LA-7 | low for money | A test said a second try is never much dearer than the first. For an answer with hundreds of reasons that was untrue: the block grew with them | Mended. The block names at most 12 reasons and 80 letters of a word, and says how many more there are (`scripts/connections/prompts.mjs:174`). The test now holds a fixed sum on top of the first try, under two cents at the most |

The reader planted 11 faults of its own; 9 reddened a row. Of the two that did not, one was a real gap: with two earlier runs named, a command that kept only the last one's refused links passed every row. A row holds it now. The other changes nothing that a run or a file can show, and is left. Each mend was then taken back, one at a time, in the worktree's own file, with the reader's uncaught fault among them: 11 plants, 11 reddened a row.

What the reader did not look at: most of the tests' diff, the list's content, the parts of `checks.mjs`, `build.mjs` and `sheet.mjs` that did not change, the real runs' folders, this record, the suite, the build, the dry run and the cost estimate.

**What run 2 can cost.** Worked out from run 1b's own costs a call: a search $0.0070, a pair's model turn $0.01245 on the mean ($0.01322 at the ninetieth of a hundred, $0.01447 at the dearest), a place's model turn $0.00964 on the mean ($0.01539 at the dearest). Run 2 is 85 searches, 85 pair turns, up to 85 second tries and 28 place turns. $3.5943 is left under the cap.

| The case | Run 2 costs | Left after it |
|---|---|---|
| No second try at all | $1.92 | $1.67 |
| A second try for half the pairs | $2.45 | $1.14 |
| **Every pair needs its second try**, at run 1b's mean a call | **$2.98**; about $3.05 to $3.10 with the block's own words and the 17 more companies | about $0.50 |
| The same, every call at run 1b's ninetieth of a hundred | about $3.22 to $3.32 | about $0.30 |
| The same, every call as dear as run 1b's dearest | about $3.49 to $3.59 | nothing to speak of |

**It fits**, in every case but the last, which no run has come near: there it comes to what is left, to the cent. The money door sets aside the largest a call can cost before it sends it (five to six cents for a pair's call), so in that last case the script itself would end the run under the cap without its last places, because it reads the places after the pairs. Nothing has to be left out beforehand, and nothing was built for it. If the plan thread wants the places safe whatever the pairs cost, the places can be run alone first (`CN_PARTS=places`) and the pairs after; that is two folders, so two runs, and it is the plan thread's to choose. The figure of "a quarter more" for a second try that an earlier test carried is not used here: it was untrue (LA-7).

**The command for run 2.** From the worktree's own folder, at this branch's pushed head, and only after the founder's own typed "go" on the short page, because the last setting is the go's:

`CN_MODE=real CN_OUT=run-2 CN_REFUSED_FROM=run-1b CN_FOUNDER_SAID_GO=yes node scripts/connections/run.mjs`

It makes the folder `run-2` beside `run-1b` under the runs' folder, outside the repository, reads the readers' score of `run-1b` for the links to hold out, and never reads `run-1`. The same command was rehearsed as a dry run on the final code (`dry-17`: made-up answers, no key read, nothing sent) against the real folder `run-1b`: it holds out 19 links, for 19 pairs, that a reader of run 1b refused on question 1 or 5. The second sheet's command was rehearsed with that dry run, `run-1b` and the fresh reader's answers: each run's rows stand in a table of their own. The readers' pack command takes a run of the new list by itself.

**Limits, written down.** What the one round did not close, and what was not checked.

1. **No real call has been made with the new words.** The told words, the smaller fixed form, each pair's own question and the second try have run against the script's stand-in only. The first ten pairs of run 2 are their first real test, and the run ends by itself if fewer than five of them pass after their second try.
2. **The readers' pack cannot borrow rows of run 1b** (LA-3 above).
3. **"The fact never begins with It…" is told to the model and checked by nothing.** Code's check of the fact still lets such a fact through, and no question of the readers asks whether the fact can be read alone. The page allows no other limit of `checks.mjs` to move.
4. A name that begins with a digit is read as a number, so it must stand in the quote or the title and is not found in another extract. That can only refuse a good row.
5. The model is told that a government's or a regulator's own page is a good source. The readers' question 5 does not name governments, and a reader's no to question 5 holds the source out of later runs.
6. Two pages whose addresses differ only after a "?" are held out together. That holds out more, never less.
7. A reason that is the list's own (its sentence, its reading, a group that does not fit) gets no second try: the model cannot mend it. All 99 sentences of the list pass their checks today.
8. The list's line for a company is held to the same check as a model's line was: a line that repeats the price vendor's words refuses the company. Nothing is mended by hand.
9. The readers are shown a place by its name and its direction, as before; the model is asked the list's own question for the place. The readers' two questions about a company did not change, as the page says.
10. A company left out as too big for the smaller side still stands in the readers' pack, though it is in no file.
11. A fresh reader's answers, or a changed link, for a row that is not taken (another buyer, or a run whose row is a spare) are not used, and the command does not say so.
12. The name of the trial folder is known however it is spelt; a link or a junction to it under another name is not seen.
13. On the sheet, the line "Rows that live" counts the run's map rows before a full group is cut (the cut is counted on the next line), and a pair with a spare stands in two runs' tables, once as the row and once as the spare.
14. Sentences in files that the page does not let change are untrue now: in `checks.mjs`, that nothing asks the model again, that a company's line is the model's own, and the words above a function that orders companies by value, which nothing calls any more; in `readers.mjs`, the words about an earlier run's rows (LA-3) and the pack's own line that calls the sentences a model's.
15. `heavy-machines__copper` has no sentence that a reader passed and no question in the list (above).

**Checks at the end.** Thursday, December 31, 2026. All on the final code, `42d9c2974`. This section's own commit comes after it and changes this record and nothing else.

| Check | Result |
|---|---|
| This folder's tests, on Windows | 810 of 810 rows |
| Both lints over the folder and the made file | clean |
| `build.mjs --check` and `record.mjs --check` | The made file matches. The record holds 0 living rows and keeps its rules |
| Main taken in | Fetched right before: main stood at `bebe97ef2`, 41 commits past the branch's base. The branch merges into it with no conflict, and no file of the branch differs in the merged tree. The checks below ran on that merged tree (`a97f07a9d`, a commit that stands on no branch and was never pushed) |
| The lint gate over the whole merged tree, in WSL | clean |
| The production build of the merged tree, in WSL | 129 files, each with the same name and the same hash as in main's build: no screen changes |
| The tests that walk the repository's files, with this folder's, in WSL | 156 test files, 13,014 rows, all passed; this folder's 810 among them |
| **The full suite, once, in WSL** (Node 20.20.2, UTC, 8 workers, under the suite lock) | **75,591 rows passed, 0 failed**, 231 skipped by the tests' own settings (none in this folder), in 2,223 test files, 669 seconds |
| Every other open draft pull request, listed from GitHub again | #1094, #1070 and #980: each merges with this branch's head in memory with no conflict, and none changes a file of this build. #980 changes `package-lock.json` only |

The census in `src/config/backingBetaFlags.test.js` was left as it is, as the earlier page says; its slowest row took 3.2 seconds in this suite. `docs/BUILD_RULES.md` was read again before this commit; main has not changed it since December 28.

**No code edit is expected after this stop, so the suite was run now**, as the page says. This section's commit changes one file under `docs/audits/`. The tests that walk the repository's files are run once more on the tree that holds it; that result stands in the pull request's text and in the stop report, since this file cannot hold a check of its own commit.

The reader's finding LA-3 was run again here and stands: the pack command with `run-1b` named as an earlier run stops with exit 1 and writes nothing.

## 17. The second reading, the last step at no cost, and the record as it is written

Added Friday, January 1, 2027, 5:45 AM US Central. **No run was made for this section and nothing was sent: $0.** No search, no model call through the script, no key read. **$1.5997 of the $6.00 cap stays unspent, and no go covers any run.** Counts only: no sentence and no text of the price vendor's stands here, and no site's name but sec.gov, which the page itself names. Companies are named by their tickers and rows by their pair ids. Lines are those of `b1b155085`, set by a script from the committed files (VERIFIED).

**Writing the record was not an approval.** Nothing in the record, in the file the screens will read or on the final sheet is approved. The founder approves the sentences and the company lines from the final sheet (`docs/audits/20270101_CONNECTIONS_FINAL_SHEET.md`) before anything merges.

### 17.1 The second reading (Thursday, December 31, 2026)

The plan thread's page of December 31, 4:41 PM asked for a second reading at no cost, with one file from the founder (3,748 bytes, its hash begins `cd4659f533e3a8a1`). It was done, reported and pushed at `03763209f`. Its sheet is `docs/audits/20261231_CONNECTIONS_SHEET_RUN_2_READ_AGAIN.md`. In numbers:

| | |
|---|---|
| Sentences the list got from the design thread | 18, set in letter for letter, each held under its own pair by a hash (`scripts/connections/list.test.js:44`) |
| Rows read a second time | 23 of the rows a reader of run 2 took out, by two fresh Sonnet 5.6 readers, each alone, with 12 planted bad rows among them |
| Planted rows refused | Reader A 12 of 12, reader B 12 of 12; none passed both (10 are needed) |
| Rows that live on that reading | **20 of 23**: 15 of the 18 that need reader A's yes, 5 of the 5 that need both |
| Companies read a second time | 42 that run 2's readers took out, by one fresh Sonnet 5.6 reader, with 4 planted companies that do not belong |
| Planted companies refused | 4 of 4 |
| The sixteen that both readers of run 1b passed | 16 of 16 back |
| The other 26 | The reader passed 18; 17 came back (one is too big for the smaller side of its place) |
| One reader's look at the code | Ten findings: eight mended, two left as questions for the plan thread (both answered on January 1, below) |
| After it | 50 pairs on 98 map rows; 16 places with three rows or more; 137 of 152 companies. Nothing was written into the record |

### 17.2 The page of January 1, 2027, and its rulings

The plan thread's page of Friday, January 1, 2027, 2:35 AM accepts the second reading and asks for the last step at no cost. With it came the design thread's answer, `ANSWER_TO_THE_SECOND_READING_JAN1_2027.json`. The copy here has the size and the hash the page names (4,162 bytes, SHA-256 `3e9eaf76219b2b4136573f1d4f123fe1279466278eb06468c746bc8cb167060c`). **The design thread took no row out.**

| The ruling | What was done | Where |
|---|---|---|
| 1. The link of `fast-links__copper` changes to the filing | **Changed.** The filing was opened on sec.gov with the chat's own browser, never with the script. Every word of the quote stands there once; one apostrophe is typographic there and straight in the stored quote, which is the tool's own way of storing such marks | the answer's `link` under run 2 |
| 2. `data-centers__grid-equipment`: open the Eaton filing; change the link only if the quote stands there | **The link stays.** The quote does not stand in that filing: not in its main document, and not in the whole text of the submission. Two looks, then written down. Nothing else was opened on the web | section 17.8 |
| 3. AR, AXTI and OSK come back, each in the place both readers of run 1b passed it for | **Back**, by a rule and not by hand: a company that both readers of an earlier run passed for a place stays when a later run's code left it out. Its value is the later run's where that run has one, else the earlier run's | `scripts/connections/record.mjs:755` |
| 4. ETN comes back: a big company shows no line | **Back**, by a rule: a company on the big side that a run's readers took out comes back on the fresh reader's yes to the place's question alone | `scripts/connections/record.mjs:774` |
| 5. ENSG and MKSI stay out | They stay out, with no change of code: ENSG is too big for the smaller side of its place, and the fresh reader said no to both questions for MKSI | |
| 6. The stricter check of the readers stands, with the six answers of yes, the one line question and the refusal of a failed reading whole | No change | |
| 7. The source refused on `water__power-plants` stays held out | No change | |
| 8. The written limits are accepted | They stand in section 17.8 with the new ones | |

### 17.3 The twelve company lines

The design thread wrote twelve new lines (`companies.newLines`): eleven companies, one of them in two places.

**Code first.** The tool's own checks of a line were run on all twelve before any reader saw them: the length, the words a line may not hold, and that it is not the vendor's text. **All twelve pass; code refused none.** At that time the check was made by a script of this chat's, outside the tool: the review found that the tool itself did not make it at the door a later line comes in by (finding X-1, section 17.9). Since the mend the tool makes it there, against the description the run read (`scripts/connections/record.mjs:154`). A line code refuses counts as a no, whatever its reader said, and the command and the sheet tell it. The mended tool made the record again from both runs: the same bytes, and it refuses none of the twelve.

**One fresh Sonnet 5.6 reader, alone.** It was shown each company's whole description as run 2 read it, and the new line, and asked the tool's own line question, the one all 42 were asked in the second reading: is the line true to the description and plain. It was told that an easier word for the same thing counts as a yes. It was shown no place. It was not told which lines are new, which are planted, or what a no does. The pack's folder has a name that tells nothing.

**Four planted lines.** Each is the list's own line of a company of an unrelated trade, set beside another company's description. Code checks that a planted line shares no word's start with the description it stands beside (`scripts/connections/readers.mjs:583`): the first four letters of each word of three letters or more. That makes a fit by chance unlikely, not impossible: code sees no other word for the same thing, and no three-letter word beside its plural (finding D-2). The measure is the reader's own four refusals. The order of the sixteen comes from a random seed. Which lines were planted was written into a file in run 2's folder before the reader started (3:11 AM).

| | |
|---|---|
| Lines in the pack | 16: the twelve and four planted |
| Planted lines refused | **4 of 4** (3 are needed; had it been fewer, the reading would not count) |
| Answers missing | 0 |
| **The twelve** | **Yes to 11, no to 1** |
| The one no | CRDO in Fast links. By the answer's `ifNo` it stays with run 1b's line, as it stood after the second reading |
| Companies that stay out on a no | None |
| AR, AXTI and OSK | Back whatever the reader says; it passed all three lines, so each shows its new line |

**What a yes does.** The list takes the line: the eleven passed lines are set into `scripts/connections/list.json` byte for byte, and no other byte of the list changed (74,021 bytes before, 74,011 after). A test holds them under their own place and ticker by a hash taken from the design thread's file, and holds that the refused one is not set in (`scripts/connections/list.test.js:59`). The record takes a line the list got after a run only with the reader's yes to that very line, where code's own checks of a line pass, and with the reader's own check passed (`scripts/connections/record.mjs:742`, `scripts/connections/record.mjs:329`). The answer brings all twelve answers, the no too; a no changes nothing.

The code for the reader: the planted lines (`scripts/connections/readers.mjs:591`), the pack (`scripts/connections/readers.mjs:612`) and the score (`scripts/connections/readers.mjs:681`).

### 17.4 The eleven source names

The design thread gave a new short name for the source of eleven rows (`sourceNames`; its twelfth key, `__note`, is its own comment and no name). A name is taken only where the tool's own check of a source's name passes it, with the row's title, the link the record holds and the extracts of the same result (`scripts/connections/record.mjs:658`). **All eleven were taken; the check refused none, and none was left unused.**

**Only the name changed.** The record as the second reading left it, made in memory by the code of `03763209f`, was set beside the written record, field by field: the same 50 pairs in the same order; 39 rows are the same in every field; `source` differs on exactly the eleven named rows; `url` differs on exactly one, `fast-links__copper`; and on one row the words the record keeps as seen for its name changed with the name. No fact, quote, sentence, title or day differs.

### 17.5 The record, the file and the final sheet

The answers of run 1b, run 2, the second reading and this page stand in one answer file in run 2's folder, outside the repository; no earlier answer file was written over. From it:

| Step | Result |
|---|---|
| `record.mjs --write` over run 1b and run 2 with that answer | **Written**: 50 living rows on 98 map rows, the companies of all 28 places |
| `build.mjs --write` | `src/data/connectionsMap.js` holds what the record holds. **`build.mjs` was not changed** |
| `record.mjs --check` and `build.mjs --check` | The record keeps its rules. The made file matches |
| What the command told while it wrote | Two map rows cut from a full group, as before (`materials-and-gases__nuclear-fuel`, `power-plants__building-crews`; each pair stands on its other place's map), and that run 1b holds pages of 7 pairs the list no longer has. Nothing else: no name refused, no name unused, no row left unread |
| Who reads the made file | No app file and no server file imports it |
| The final sheet | `docs/audits/20270101_CONNECTIONS_FINAL_SHEET.md`, made by code from the written record the way the build makes the file (`scripts/connections/sheet.mjs:503`): by place, every living row's sentence, fact, source name, day and link, every smaller company with its line, the big ones by name. Its first lines say that the founder has not approved it |
| No vendor's description on it | Checked the way the last sheet was: the final sheet, the record and the made file against every description of both runs, in runs of 45 letters. No company's line and no company's name shares such a run. That comparison can show nothing about a line, which has 40 letters at most (finding X-2): the lines are held by the rule of four words in a row, by code during a run and, for a line the list got later, by the same check at the record's door (section 17.3). The only shared runs stand in a row's fact or quote, which the record's own check holds to the web source's page; the sheets that are already committed hold the same ones. No market value stands in any of the three |

### 17.6 The final counts

| | |
|---|---|
| Rows in the record | **50 pairs, on 98 map rows** (two map rows are cut because their group is full) |
| Where the rows come from | 14 from run 1b, 16 from run 2 as its own readers left it, 20 from the second reading |
| Places with three rows or more | **16 of 28** (the tab needs 12): Chips 7, Chip-making machines 6, Testing and packaging 3, Materials and gases 7, Memory 5, Power plants 8, Phones 3, Data centers 5, Chip factories 8, Machine parts 3, Grid equipment 3, Power lines 4, Building crews 5, Copper 6, Natural gas 4, Water 4 |
| Is Chips among them | **Yes**, with 7 rows |
| Places with fewer than three | 12: Design software 2, Fast links 1, Cooling 2, Cars 2, Heavy machines 1, Nuclear fuel 2, Pipelines 1, Factory robots 1, Business software 0, Homes 2, Hospitals 2, Home internet 1 |
| Companies in the file | **147 of the 152 the list asks for: 70 smaller, 77 big**, in all 28 places. After the second reading it was 137 (61 and 76) |
| The ten that came in with this step | AXTI, OSK and AR (ruling 3), ETN (ruling 4), and PDFS, RMBS in Memory, MTSI, SPXC, SYM and TDS on their new lines |
| Whose line a smaller company shows | 69 the list's; 1 run 1b's (CRDO in Fast links) |
| The five not in the file | ENSG and MKSI (ruling 5), and PLAB, ANET and SYNA, which run 2's code left out and no earlier run's two readers had passed |
| Places with fewer than two smaller companies | **1**: Design software, with 1. After the second reading it was 5 |
| Links that changed in this step | 1 of the 2 |
| Source names that changed | 11 of 11 |

### 17.7 What was chosen where the page left it open

1. **The answers come in through doors of the answer file, never by hand.** Each ruling that changes what the file holds is a rule of the record's code or an entry of the answer file that the code checks. No row, line or name was edited in the record.
2. **Rulings 3 and 4 are general rules**, not a list of four tickers. The code of `03763209f` and the new code were run over the real runs in memory with the same answer: the rows are the same, and exactly AXTI, OSK, AR and ETN came back, and no other.
3. **The list's line changes only on the reader's yes.** A no leaves the list's line as it was, which gives what `ifNo` says in every case: run 1b's line for a company both of its readers passed, out for the others.
4. **The reader's one question is the tool's own line question**, with the page's sentence about an easier word beside it. The twelve stand as twelve items; the company that stands in two places was read twice, each time alone.
5. **A second reading of a company is held to the line that run read**, and no longer to the list's line of today, because the list's line may change after the reading, as it did here.
6. **The final sheet also shows each row's day**, and is made through the build's own function, so that it cannot show anything the file does not hold.
7. **Run 2's own sheet document was not made again.** The final sheet is the document for the founder. The tool can still print run 2's sheet with the last answer; it says there that one more fresh reader read 12 new lines and passed 11.
8. **The refused line is not in the list.** The list keeps its line for CRDO, and the file shows run 1b's.

### 17.8 Limits, and what was not checked

1. **`data-centers__grid-equipment` keeps a link to a copy on another site.** The quote is not in the filing the page names, so I cannot say where the copy has its text from. The row lives on its readers' yes. It is for the plan thread.
2. Nobody but the one reader has judged the twelve lines, and I cannot see that it read every description to its end. The four planted lines are the only check on that.
3. That the readers were Sonnet 5.6 is what this chat's tool for starting them says.
4. Which answers stand in the answer file is my script's work from the design thread's file, the reader's score and the earlier answer file. Nothing in the tool holds the answer file to the design thread's file; the tests of the list hold the eleven lines to it.
5. The record's own check of a written record cannot tell whether the run named beside an earlier line was a real run (as before).
6. (Closed in the review.) A test now holds the final sheet document to the record (`scripts/connections/sheet.test.js:1667`).
7. The limits of section 16 and of the second reading's report stand as they were: how many readers' yes a row needs comes from the answer file alone; nothing in the tool stops a second reading of a row the design thread said stays out; reader A is known by its place in the answer file.
8. No screen reads the file yet, so nothing was looked at in the app.
9. I did not read the 50 quotes against the web myself, but for the two filings.

### 17.9 The build rules' review, once (Friday, January 1, 2027)

The review the build rules ask of a change this size was run once, after the record was written, over the branch's whole change against main, on commit `46c495b75`.

**Who read.** Seven readers, each alone on its own copy of that commit (an archive of the commit without the experiments folder, the packages linked, its files matched to the commit by hash), each with one lens: the money, the keys, the hosts and the go (M); the run (R); the checks, "no source, no connection" (C); the readers' tool (D); the record (K); the sheets and the made file (S); and the whole across: the allowed files, the documents, what is private (X). Then an eighth, the tests (T), the one reader that changes code, last and on its own copy: it planted faults of its own. **Every finding was then handed to a second reader on a copy of its own, told to refute it with a concrete case.** The readers got the seven pages word for word. All were Sonnet 5.6, by what this chat's tool for starting them says.

**What the readers were forbidden, counted from their own logs.** Twenty-two helpers worked on this review in all: the eight readers, their eight second readers, three readers of the mends and their three second readers (17.10). None opened the web and none started a helper. One reader (lens C) called the advisor tool once, against its rules; by its own word it asked how to go about the work, and each of its eight findings was tried by a second reader who did not call it. One reader (lens M) made an empty file beside its copy and removed it. None opened the runs' folder or any folder it was forbidden: where a log names one, it is a search for the word inside the helper's own copy. The tests' reader noted that one older row asks whether the runs' folder exists, and reads nothing in it.

**The findings, by grade** (counted by script from the readers' own reports):

| Grade given by the reader | Findings | Confirmed by the second reader | Refuted |
|---|---|---|---|
| Blocker | 0 | 0 | 0 |
| Major | 1 | 1 | 0 |
| Minor | 21 | 20 | 1 |
| Note | 14 | 12 | 2 |
| **All** | **36** | **33** | **3** |

The second readers graded the confirmed ones themselves: one major (X-1), 17 minor and 15 notes.

**What was mended, in one round** (each with a test row; the row's name holds the finding's id). The mends to code are commit `b7a875d31`:

| Finding | What was wrong | The mend |
|---|---|---|
| X-1 (major), C-1 | The tool never ran code's own check against the vendor's text on a line the list got after a run. The page says the tool's checks of a line are not loosened. The check had been made for the twelve, but by a script outside the tool | The record's door for such a line makes code's three checks of a line itself, against the description that run read. A line code refuses counts as a no, whatever its reader said; the command and the run's sheet tell it, and it is not counted as passed (`scripts/connections/record.mjs:739`). The border is the run's own: five words in a row |
| K-2 | The record's own rules let a key pass that the record does not write, so a market value or a description added by hand would have stood unseen | The rules refuse every key but the ones the record writes (`scripts/connections/record.mjs:873`) |
| C-2, S-4 | The rules held a written link to "https" only, by what a web-address parser makes of it, and a day to being a calendar day only | A written link is the very https address it is written as, with no blank in it, and from no site that is never a source; a written day lies in the run's 36 months (one month more, since the record holds the day of its last run alone) and not in the days to come (`scripts/connections/record.mjs:950`). The answer's door for a changed link is held the same way |
| C-3 | A company could stand in the record with another name than the list's | A company the list names stands with the list's name (`scripts/connections/record.mjs:976`). Left as it was, on purpose: a company a run adds stands on the smaller side without being on the list; the record holds none |
| D-4 | In the second reading of companies, a planted company counted as refused on a no to its line alone, though a big company comes back on the place's question alone | A planted company counts as refused only on a written no to the place's question (`scripts/connections/readers.mjs:546`). The real second reading refused all four on that very question, so its result stands |
| S-1 | A run's sheet made from readers who failed their own check still opened with its count of living rows | Such a sheet says in its first lines that no row and no company of it counts (`scripts/connections/sheet.mjs:367`) |
| R-1 | A run that stopped on an error of its own was told on its sheet as ended "at its end" | The sheet says so in its first lines and where it tells how the run ended, without the error's own words (`scripts/connections/sheet.mjs:368`). The run's own summary file still says "to the end" beside the error: that file is written by a script this step may not change. Neither real run stopped on an error |
| S-2 | No test held the final sheet document to the record (refuted as a finding, since section 17.8 said so; closed all the same) | A test holds it (`scripts/connections/sheet.test.js:1667`) |
| D-2, X-2, X-3 | Three sentences of this section and two comments claimed more than the code or a check shows | Set right in 17.3 and 17.5 and in the comments |

**The mends changed nothing that is written.** The mended tool made the record again from both runs with the same answer: the same bytes. The made file and the final sheet are unchanged. The mended tool's own check refuses none of the twelve lines.

**What was left, and why.** One round of mends was allowed, and the page names the files this step may change: not the run, the money, the checks, the prompts or the build script, and of the readers' tool only the companies' part.

| Finding | What it is | Why it is left |
|---|---|---|
| K-1 (minor) | A company that a run read with another line than the list's, with no fresh yes to the list's line, is left out even where both readers of an earlier run passed it, or where it is a big company that shows no line | It leaves out and never lets in, and no company of the written record is touched by it: the five that are not in the file are out for other reasons. A test row holds the present reading on purpose. The second reader tried a two-line mend that gives what the pages say, and found that a careless one shows a line nobody read. It is for the plan thread |
| D-1 (minor) | The rows' own check counts a planted row that one reader skipped and the other passed as caught | The rows' part of the readers' tool may not change. In all three real readings of rows both readers refused 12 of 12 planted rows, with no answer missing |
| C-5 (minor) | The limit of section 7 about units says too little: a unit word in small letters is never looked up in the source, and a money sign is not compared | The checks may not change. A script went over the 50 facts: no unit word and no money sign stands in a fact that its quote lacks (one writes "percent" where the quote has the sign) |
| C-6 (minor) | A decimal comma in a source would be read as a number ten times larger | The checks may not change. No quote and no fact of the 50 holds one |
| C-7 (minor, in half) | A company's name and a plain word are compared without their capitals. The other half, a source's name found in another extract, is what a page allows | The checks may not change. The two readers of every row are the net |
| C-4 (note) | The names a row "saw" in another extract vouch for themselves in the written record, which keeps no extract | By design: the vendor's and the web's text stay in the run's folder |
| D-3 (note) | A planted "plan told as done" row always shows one extract | The rows' part may not change; the readers are not told that rows are planted |
| D-5 (note) | An id written twice in a reader's answer is read as its last | None of the 12 real answer files holds an id twice |
| D-6, M-1 (notes) | The readers' command checks little about the folder it is given, writes a second score over the first, and a damaged page's error may print a piece of its text to the terminal | The rows' part may not change. Nothing of it reaches a committed file; a second score is what the page's own second pair of readers needs |
| S-3 (note) | A run's sheet counts its living rows before a place the design thread drops, and names the drop lower down | No place is dropped in the answer the record is made from |
| S-5 (note) | A sheet's cell does not escape a dollar sign, which a viewer may take for maths where two stand in one cell | The final sheet holds none |
| R-2, R-3 (notes) | A pair whose search was never sent counts as looked up; the price vendor is read once a company a place, so a company in two places is read twice | The run and the money seam may not change; the sheet names each pair that was not sent |
| X-4 (note) | The runs' folder is written with its full path in the script | The page itself names that folder; the script may not change |
| C-8, S-2 | Refuted by their second readers | |

**The tests' reader (T) came back after the other mends had been read.** It planted 153 faults of its own in the code of that commit: 135 were caught and 18 survived. It made seven findings from them, none a blocker and none major: six confirmed, one refuted. They are about what the tests hold, not about what the code does. **Its rows were added as the tail of the same one round: test rows only, no code of the tool** (`b1b155085`).

| Finding | What no row saw | What was done |
|---|---|---|
| T-3 (minor) | A description cut to its first 200 letters in the fresh reader's pack, for companies and for lines. The pages say the reader sees the whole description | Two rows: a description of over a thousand letters stands whole in each pack (`scripts/connections/readers.test.js:819`, `scripts/connections/readers.test.js:990`) |
| T-4 (minor) | A smaller company's line printed raw on the final sheet, where a cell mark or a tag in it would break the founder's table | One row (`scripts/connections/sheet.test.js:1773`) |
| T-5 (minor) | The two borders of the counts at the final sheet's head: a place with exactly three rows, a place with exactly two smaller companies. The second reader counted the border in the written record: 4 places with exactly three rows, 12 with exactly two smaller companies | One row with both halves (`scripts/connections/sheet.test.js:1784`). The row that holds the final sheet's document to the record holds both borders too, on today's record |
| T-6 (minor) | Three things a run's sheet would say that are not so: an earlier run's changed source name told as this run's, another run's counts of a later reading, and "in the file" beside a company the answer drops | Three expectations inside two older rows (`scripts/connections/sheet.test.js:1502`, `scripts/connections/sheet.test.js:1625`, `scripts/connections/sheet.test.js:1628`) |
| T-1 (minor; a note by the second reader) | The record changed by hand within its own rules, and the file made again from it: a fact, a quote and a source name that keep the same names, a line with any run named beside it, a company that is not on the list, a row or a company taken out | Left. The record is written by the tool from the runs' folder, and no test may reach that folder. Since the mends the rules refuse a key the record does not write, a name that is not the list's, a link that is not plain https or is from a site that is never a source, and a day outside the window. What is left is limit 5 of 17.8 |
| T-7 (note) | Four faults in the money seam that its rows do not see: two numbers the rows work out with the numbers themselves, one border between answers of the model vendor that stop a run at once and those that do not, and the refusal of a free read once the cap is passed | Left. The money seam may not change in this step, no run is left under any go, and none of the four can spend: the second reader names a row for each, for whoever next opens that file |
| T-2 | Refuted: section 17.8 had said it. Closed all the same by the row of S-2 | |

Six more of its faults survived and were not graded by it: four are equal in effect to the code, two are far-fetched (its own words).

### 17.10 The readers of the mends

Two fresh readers read the mends alone, each on its own copy of the mended commit `b7a875d31`: one the record's code, the other the sheets, the readers' tool and every new test row. Each of their findings then went to a second reader on a copy of its own. **Ten findings, none a blocker and none major. All ten were confirmed: six minor, four notes. None was mended, because the page allows one round.** By each second reader's word none of them can put anything wrong into the written record or the file the screens read: each leaves something out, refuses a write, or misses a warning.

Both readers took each mend out in their copies and saw its row go red; the second planted 23 faults of its own against the mends, and all 23 were caught. Both found the mends inside the files the page allows, and in the readers' tool inside the companies' part.

| Finding | What it is | What a person who runs the tool later would see |
|---|---|---|
| MA-1 (minor) | K-1's gate again, with a new way in through the mend: a later line that its reader passed and code refuses now leaves out a company that both readers of an earlier run passed, where the later run's own code had passed the company | The company is missing, and the sheet says it was read with another line. For the twelve lines of this step code refused none |
| MA-2 (minor) | **A side effect of the new day rule.** Every row is measured from the day of the last run, with one month more. A later run more than about a month after these, from March 2027 on, would make the tool refuse to write the whole record, for a row that was in date when it was read | The write is refused and names the row. The smallest mend: the record keeps the day of its earliest run and measures from that |
| MA-3 (minor) | **A side effect of the new name rule.** The record writes a company's name from the run's page, and the rules hold it to the list's name of today. If the list renames a company after a run, the write is refused | The write is refused and names the ticker. The smallest mend: the record writes the list's name where the list has one |
| MA-4 (note) | A run keeps a search link with a blank inside it; the record's rules now refuse it | The write is refused; the answer's own door for a link can replace it |
| MA-5 (note) | A link with three slashes, or with an unseen format mark at its end, still passes the new link rule | Nothing, unless such a link comes out of a run or an answer. None of the 50 links is one: each reads back the same from a web-address parser (by script) |
| MB-1 (minor) | The new warning at a sheet's top looks at its own run's readers only. A later sheet made over an earlier run whose readers failed says nothing of it | A sheet that looks normal, and then the record command refuses |
| MB-2 (note) | Beside earlier runs, the new sentence "no row and no company of this sheet counts" says more than is so: the earlier runs' rows stand on the sheet too | A reader may think the earlier rows are lost as well |
| MB-3 (minor) | A run that stopped on an error that carries no message at all is not told on its sheet | The run's command fails, and its sheet does not say so |
| MB-4 (minor) | One mended comment leaves out that seven small words are skipped as well | Only a reader of the code |
| MB-5 (note) | **The stricter count of planted companies (finding D-4) was made after the plan thread had accepted the readers' check as it stood** (ruling 6). It refuses more and lets nothing in. The result of the real second reading stands: all four planted companies were refused on the place's question itself (read from that reading's own answers) | A later second reading of companies may be refused whole where the older count took it. For the plan thread to know |

A slip of mine: the copies of these two second readers lacked two papers their brief names (the mends' diff and the findings the mends answer). They judged the code as it stands, and both say so.

**The rows for the tests' reader had a fresh reader of their own**, alone on a copy of `b1b155085`. It planted the eight faults one at a time, and each turned its new row red, for the very thing the row names. It found no expectation that can never fail, nothing that leans on Linux, a time zone or line ends, and no change but to the two test files. It made one finding, a note, and a second reader confirmed it as a note:

| Finding | What it is | What a person who runs the tool later would see |
|---|---|---|
| MC-1 (note) | The long description the two new rows are made with is 1,116 letters. A cut beyond that length would still pass unseen, and a real description may be up to 2,000 | Nothing today: the code cuts nothing. The smallest mend: make the rows' description as long as the longest the tool lets through |

**In all: eleven findings about the mends, all confirmed, none a blocker and none major: six minor, five notes. None was mended.**

### 17.11 The planted faults

A planted fault is one exact change in one file of this build's own Linux worktree (Node 20, UTC). The test files of that file are run, and the file is put back. A fault is caught when a row fails; a run in which no row ran is a broken plant and is not counted.

| Pass | Code | Listed | Planted | Caught | Survived |
|---|---|---|---|---|---|
| Before the review, over the last step's code | `74d31628c` | 66 | 64 | 61 | 3 |
| After the mends | `b7a875d31` | 98 | 98 | 97 | 1 |
| After the rows for the tests' reader: the final code | `b1b155085` | 106 | 106 | 105 | 1 |

Of the three survivors of the first pass, two were real holes in the tests: a refused source name written to a spare row, and the count of places with fewer than two smaller companies. Each got a row (`8c8b4e382`), and both are caught from the second pass on. The third survives every pass and is equal in effect to the code: it changes a case that the branch above it has already taken. The two that could not be planted in the first pass had an anchor that stands more than once; with a better anchor both are planted and caught.

The second pass added 32 faults against the mends themselves: each of code's three checks of a later line taken out, the border moved by one word, each of the five key checks, the link, the site, each end of the day window, the name, each new sentence of a sheet, the final sheet's document changed by a letter, and the older count of planted companies put back. All 32 are caught. The third pass added the eight faults the tests' reader named as unseen. All eight are caught.

Beside these, the readers planted faults of their own in their own copies, on Windows: the tests' reader 153 (135 caught, 18 survived, told in 17.9), the second reader of the mends 23 (all caught), and the reader of the last rows the same eight (all caught).

### 17.12 The checks at the end

All on the final code, commit `b1b155085`, unless a line says otherwise. After the suite only this document changed.

| Check | Result |
|---|---|
| `git fetch origin` | Friday, January 1, 2027, 5:26 AM US Central. Main was `ea2b6b53c` |
| The tree GitHub tests: the branch merged into that main, in memory | No conflict. None of the branch's 31 files differs in the merge from the branch's own |
| **The full suite, once, on that merged tree**: Linux, Node 20.20.2, UTC, 8 workers | **2,215 test files passed, 16 skipped. 76,108 rows passed, 231 skipped, none failed.** Of them this build's folder: 869 rows in 10 files |
| Gate lint on that tree: the whole repository, no warning allowed | Exit 0, nothing printed |
| `vite build` on that tree, and main's build beside it | Both exit 0. 129 files each, the same by hash: the app's build is the same with and without this branch |
| The folder's tests on Windows | 869 rows in 10 files pass |
| The record's own check, the build's check and the final sheet, by the tool's commands (run on `b7a875d31`; no code of the tool changed after it) | The record keeps its rules: 50 living rows on 98 map rows, companies in 28 places. The made file matches the record. The final sheet the tool prints is the committed document, byte for byte. Rows of the suite hold all three |
| The record made again by the mended tool, from both runs and the same answer | The same bytes, and no line counted as a no by code |
| Planted faults on the final code | 106 planted, 105 caught, 1 equal in effect (17.11) |
| Trial merges in memory with every open draft GitHub lists | #1281, #1094, #1070 and #980 each merge with the branch's head without a conflict. None changes a file of this build. One shared file is named: #980 changes `package-lock.json`, which this build reads and does not change. #1278, #1279 and #1280 were merged into main before this, so they are in the merged tree the suite ran on. No branch `claude/connections-screens` exists on GitHub |
| Characters that are never welcome, in the changed files | None |

**Not done:** no merged tree but the one with main was tested; the trial merges with the drafts are in memory only. The checks on GitHub were not watched.

## 18. One link, after the merge

Added Friday, January 1, 2027, 5:39 PM US Central, for the plan thread's page of Friday, January 1, 2027, 12:59 PM ("accepted and merged; one small follow-up for one link"). **No run was made for this section and nothing was sent: $0.** No search, no model call through the script, no key read. **$1.5997 of the $6.00 cap stays unspent, and no go covers any run.** Counts only: no sentence and no text of a page.

### 18.1 What the page ruled

- Pull request 1274 was merged on January 1, 2027, 12:58 PM. **The founder's yes to the sentences and the company lines now comes on the finished tab**, before any tester gets it. That changes one sentence of the page of 2:35 AM: the merge did not wait for that yes.
- The two side effects of the mends (17.10: a row's day measured from the last run; a company held to the list's name of today) stay written limits. They are mended only before another lookup run, and none is planned.
- The stricter count of planted companies stands.
- K-1 stays a written limit: it leaves out and never lets in.
- The one link of `data-centers__grid-equipment` is this section's work. The design thread named one page, an earnings release, where the quote most likely stands. If the quote stands there, the link changes and the day becomes that page's own. If not, the row goes out.

### 18.2 The look at the page

The one page was opened with the chat's own browser, never with the script. Nothing else was opened on the web. Two looks, as the page allows.

| | What was seen |
|---|---|
| The quote | **It stands there character for character, once.** Not one character differs, so the rule about quote marks and apostrophes was not needed. Blanks and line breaks are evened on both sides before the two are compared, as the tool stores a text. The quote is 110 letters and 15 words; the page's text is 27,237 letters |
| Where it stands | In the page's first lines, as the first part of one line of its summary. That line goes on after the quote's last word |
| The page's own day | **February 26, 2026**, by the page's own dateline. No other day stands in the page's head. **It is the day the row already had** |

### 18.3 What changed

- **The answer.** One link for one pair, through the answer's own door for a changed link (`scripts/connections/record.mjs:442`), in a new answer file in run 2's folder. The older answer file is not written over. With that one link taken out again the new answer is the older one, key for key.
- **The record**, made again by the tool's own command from run 1b, run 2 and the new answer: **one row, one key, its link.** The sentence, the fact, the quote, the source's name and the day are the same. Nothing was edited by hand, and no code of the tool changed.
- **The file the screens read**, made by the build command: two lines, the row under both its places. **The final sheet**, printed by the sheet command: two lines.
- **The counts are as they were:** 50 pairs on 98 map rows; 16 of 28 places with three rows or more, Chips among them with 7; Grid equipment keeps its 3 rows; 147 companies, 70 smaller and 77 big.

### 18.4 What the answer file has no door for

- **A row's day.** The record writes the day the run read (`scripts/connections/record.mjs:850`), and the answer can change a link, not a day. Here the page's own day is the day the row had, so nothing was missing. Had the page named another day, the page's own rule would have had me stop and say so.
- **A row's title.** The record still keeps the title the run read on the copy, and no door changes it. It is not the page's heading: 2 of its 9 words stand there. Neither the file the screens read nor the final sheet shows a title, and the record's check of the source's name passes with the new link.

### 18.5 The checks

| Check | Result |
|---|---|
| `git fetch origin` | Friday, January 1, 2027, 5:23 PM: main `6d5a2286fa559a68f1c529d6d9bffc1c01be3653`. The branch `claude/connections-one-link` is cut from it, so the branch's tree is the tree merged with main |
| The record's own check | Passes: 50 living rows on 98 map rows, and it keeps its rules |
| The build's check | Passes: the file the screens read is what the build command writes |
| The final sheet's check | Passes: what the sheet command prints is the committed file, byte for byte, and the folder's test row holds it |
| What changed in the made files | In each of the three, every new line is the old line with the one address changed and nothing else (a script over git's own diff): 1 line in the record, 2 in the file the screens read, 2 in the final sheet |
| The folder's tests | 869 rows in 10 files pass, on Linux and on Windows |
| The tab's tests that read the file | Pass: 52 rows and 17 rows, in the two test files of pull request 1282 that read it |
| **The full suite, once, on Linux** | Node 20.20.2, UTC, 8 workers, on `5810bbe7fd884bcb657719daaf2bf12dca1937c1`, which holds main: **2,225 test files passed, 16 skipped; 76,389 rows passed, 231 skipped, 0 failed** (725 s) |
| The gate lint, on Linux | Exit 0, no output |
| `vite build`, on Linux | Exit 0 on the branch and on main, 131 files each. With the hashes taken off the built files' names, 129 files are the same. Two differ: the tab's own file, by the one address alone (it stands there twice), and that file's source map, by the address and by the part that maps columns (the address is 91 letters where it was 60) |
| The old link | No tracked file holds it any more but two older sheets, run 2's own and its second reading's (the experiments folder is not searched) |
| Trial merge with `claude/connections-screens` | That branch stands at `c408214a1005ea467d87b42d1bf7aecdc6aa590f`. Pull request 1282 merged it into main at 5:13 PM, before this branch was cut, so this branch holds it: merged in memory it gives this branch's own tree back, with no conflict. **Shared files: none.** Of the 50 files that pull request brought, this branch changes none. One of them is in this build's folder (`scripts/connections/build.test.js`), and six name the made file |
| Trial merges with the open drafts | Six (1284, 1283, 1281, 1094, 1070, 980), each merged in memory with this branch: no conflict. None changes a file of this build. One changes a file the tool reads: `package-lock.json` (980) |
| After this section | The full suite ran on the commit before this section was set in. The tests that walk the repository's files and the folder's own are run again after it; their result is in the pull request's text and in the stop report |

### 18.6 What was not checked

1. **Nobody but this chat looked at the page, and no reader read the row again.** The sentence, the fact and the quote are the ones the row's readers passed.
2. **The day is the page's dateline.** I opened the one page and nothing beside it, so not the filing's index: the day the page was filed is not checked. Further down, the page names other days; those I did not read in their setting.
3. **The copy on the other site was not opened again.** Whether the two are the same text beyond the quote, I cannot say. The row's title is still the copy's, and it is not this page's heading.
4. **Two older sheets in the repository still show the old link:** run 2's own sheet and its second reading's. They are the run's sheets as they were printed then, and this step may not change them.
5. **No screen was looked at in the app.** The tab reads the file since pull request 1282; its own tests pass with the new file.
6. **The full suite ran on the commit before this section was set in**, once, as the page asks. The commit that sets it in changes this one document alone; after it only the tests that walk the repository's files and the folder's own are run again.
7. **GitHub's checks are not watched.** The founder reads them.

## Appendix: every other planted fault

The page's ten are in section 8. These are the faults planted for the build's other rules and for each mend of the review. "Rows red" counts the rows that failed with the fault in the code; the row named is one of them.

| Plant | What was planted | In | Result | Rows red | One row that caught it | Edited back, same hash |
| --- | --- | --- | --- | --- | --- | --- |
| E01 | the command takes a real run without the go | `scripts/connections/run.mjs` | caught | 2 | run.test.js: a real run and the founder's go without the go the command stops before the env file is read, before a line is printed and before anything is made | yes |
| E01b | the run itself takes a real run without the go | `scripts/connections/run.mjs` | caught | 1 | run.test.js: a real run and the founder's go the run itself refuses a real run that does not carry the go, whoever calls it | yes |
| E02 | the cap refuses no call | `scripts/connections/money.mjs` | caught | 6 | money.test.js: a model call through the cap PLANTED: a call that does not fit is not sent, and nothing after it is sent either | yes |
| E03 | the spend of earlier real runs does not count | `scripts/connections/money.mjs` | caught | 4 | money.test.js: the cap counts the spend of every earlier real run from the first call | yes |
| E04 | the guard lets a request to any https host through | `scripts/connections/money.mjs` | caught | 9 | money.test.js: the guard on every request refuses another host, even with a ticket in hand, and ends the run | yes |
| E05 | a whole run goes on whatever its first ten lookups gave | `scripts/connections/run.mjs` | caught | 2 | run.test.js: a whole run ends by itself when the first ten lookups give too few rows with 4 of the ten it ends: no other pair and no place is run | yes |
| E06 | a result older than 36 months is kept | `scripts/connections/checks.mjs` | caught | 6 | checks.test.js: which results the model is shown drops a result with a day more than 36 months back | yes |
| E07 | a row is out only when both readers say no | `scripts/connections/readers.mjs` | caught | 14 | readers.test.js: the score one "no" to q1 from either reader takes the row out | yes |
| E08 | the readers pass their own check however few planted rows they refuse | `scripts/connections/readers.mjs` | caught | 3 | readers.test.js: the score each reader must refuse at least 10 of the twelve planted rows | yes |
| E09 | the readers pass their own check with a planted row that passed both | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: the score no planted row may pass both readers, though each refused ten or more | yes |
| E10 | the record takes a dry run's rows | `scripts/connections/record.mjs` | caught | 1 | record.test.js: the committed record, and the command is made from real runs alone: a dry run's rows are refused, and nothing is written | yes |
| E11 | the record takes a run whose readers did not pass their own check | `scripts/connections/record.mjs` | caught | 2 | record.test.js: the record made from a run takes no row of a run whose readers did not pass their own check | yes |
| E12 | a result from a stock-tip page, a forum, a social site or a video site is kept | `scripts/connections/checks.mjs` | caught | 17 | checks.test.js: which results the model is shown drops a result with a stock-tip page | yes |
| E13 | a digit in the sentence is let through | `scripts/connections/checks.mjs` | caught | 5 | build.test.js: the file's rules (section 7) the word rules of section 5: a digit in the sentence is refused | yes |
| E15 | a quote of any length passes | `scripts/connections/checks.mjs` | caught | 5 | checks.test.js: a connection through every check refuses a quote of fewer than six words or more than thirty | yes |
| E16 | a run writes into a folder that exists already | `scripts/connections/run.mjs` | NOT CAUGHT | 0 | :  | yes |
| E16b | a run writes into a folder that exists already: both refusals taken out (the look before, and the making that fails when the folder is there) | `scripts/connections/run.mjs` | caught | 1 | run.test.js: a dry run, whole never writes over another run: the same name again is refused, and the first run's pages are as they were | yes |
| E16c | the making of the run's folder does not fail when the folder is there (the look before still refuses) | `scripts/connections/run.mjs` | NOT CAUGHT | 0 | :  | yes |
| E17 | a redirect is followed | `scripts/connections/money.mjs` | caught | 1 | money.test.js: the guard on every request lets one request through to the host a money check handed a ticket for, over https, and never follows a redirect | yes |
| E18 | the vendor's web address stays in a printed line | `scripts/connections/runtime.mjs` | caught | 4 | run.test.js: mended after the first review: the run PLANTED (review M-1): a page whose text quotes the price vendor's address is still a page that can be read back | yes |
| E19 | a real run goes on with a key missing | `scripts/connections/run.mjs` | caught | 1 | run.test.js: a real run and the founder's go PLANTED: with the go and a key missing it prints "present" or "missing" by name, never a value, and sends nothing | yes |
| E20 | a file under src/ imports the made file | `src/data/zzPlantedImportOfConnections.js` | caught | 1 | build.test.js: the file in the repository nothing under src/ or api/ imports it yet | yes |
| N03 | a source word stands in the address when it is only a part of a longer word there | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: check 2: the fact's names and numbers stand in the quote, the title or the site's name PLANTED (review C-5): a word that is only a part of a longer word of the address stands nowhere | yes |
| N04 | the sentence a player reads may hold a period before its end | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED (review C-7): the sentence a player reads has one period, its last character: Chips come from the U.S. and data centers buy them. | yes |
| N05 | a company's line may be the vendor's own text | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: a company through its checks PLANTED (review M-2): refuses a line that is the vendor's own text, more than 4 words of it in a row | yes |
| N07 | the price vendor's own site may be a source | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: the price vendor's own site PLANTED (review M-1): is never a source, whatever page of it a search finds | yes |
| N08 | a forum, social or video site is known by its host's ending alone, never by its name | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED (review C-10): drops a result from a social site under a country's ending | yes |
| N08b | a forum is not known by its folder in the address | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED (review C-10): drops a result from a forum marked in the link's path | yes |
| N09 | a character that steers a screen stays in a kept title or extract | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the first review: the quote, the words and the sites reads a character that steers a screen as a space, in what is checked and in what the model is shown (review R-7) | yes |
| N11 | a word with "re", "un", "over" in front is no form of a word neither text may hold | `scripts/connections/checks.mjs` | caught | 7 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED (review C-9): a form made with a part in front, a maker's name or "shall" is refused: Data centers reinvest in power plants. | yes |
| N14 | a planted row a reader did not answer counts as refused by that reader | `scripts/connections/readers.mjs` | caught | 2 | readers.test.js: mended after the first review: the readers PLANTED (review F-2): a planted row a reader did not answer is not refused by that reader | yes |
| N15 | a planted row cannot be made from an earlier run's row | `scripts/connections/readers.mjs` | caught | 2 | readers.test.js: mended after the first review: the readers PLANTED (review F-5): a run with fewer than twelve rows can still be given its twelve planted rows | yes |
| N16 | a part of the answer that is no part of an answer is passed over | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the first review: the record PLANTED (review F-3): an answer that names something that is not there is refused whole, so a misspelt name leaves no row in | yes |
| N16b | a ticker no run read for the place is passed over | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the first review: the record PLANTED (review F-3): an answer that names something that is not there is refused whole, so a misspelt name leaves no row in | yes |
| N17 | an answer written under the wrong run is passed over, and leaves the row in | `scripts/connections/record.mjs` | caught | 2 | record.test.js: mended after the first review: the record PLANTED (review F-4): the answer to one run's sheet touches that run's rows alone | yes |
| N18 | the answer to the first run's sheet is applied to every run's rows | `scripts/connections/record.mjs` | caught | 17 | record.test.js: mended after the first review: the record PLANTED (review F-4): the answer to one run's sheet touches that run's rows alone | yes |
| N19 | a later run that could not read a company takes the earlier reading away | `scripts/connections/record.mjs` | caught | 3 | record.test.js: mended after the first review: the record PLANTED (review F-7): a later run that could not read a company leaves what the earlier run read of it | yes |
| N20 | a run that names only pairs runs every place too | `scripts/connections/run.mjs` | caught | 6 | run.test.js: mended after the first review: the run PLANTED (review R-2): a run that names only pairs runs no place, and one that names only places runs no pair | yes |
| N21 | a pair's call that was sent and then failed is told as "not sent" | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the first review: the run PLANTED (review R-3): a call that was sent and then failed is a failed call, never "not sent" | yes |
| N22 | the same extra company may be named twice for a place | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the first review: the run PLANTED (review R-5): the same extra company named twice for a place is refused | yes |
| N23 | a page is written with the keys taken out of its whole text at once, not value by value | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the first review: the run PLANTED (review M-1): a page whose text quotes the price vendor's address is still a page that can be read back | yes |
| N25 | a dry run does not hold the runs' folder | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the first review: the run PLANTED (review T-1): a run holds the runs' folder while it is under way and gives it back, and a run that finds it held makes nothing | yes |
| N26 | a dry run from the command reads the key file | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the first review: the run PLANTED (review T-2): a dry run from the command reads no key file | yes |
| N27 | a search's largest charge is not set aside while it is in flight | `scripts/connections/money.mjs` | caught | 2 | money.test.js: mended after the first review: the money PLANTED (review T-3): a call's largest charge is on the saved ledger at the moment it is sent, for the model and for the search | yes |
| N27b | a model call's largest charge is not set aside while it is in flight | `scripts/connections/money.mjs` | caught | 2 | money.test.js: mended after the first review: the money PLANTED (review T-3): a call's largest charge is on the saved ledger at the moment it is sent, for the model and for the search | yes |
| N28 | the model client tries again by itself | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the first review: the run PLANTED (review T-5): the price vendor's read keeps nothing of its address, in an answer or in an error, and the model client retries nothing by itself | yes |
| N29 | a ticket a search did not use is left for a later request | `scripts/connections/money.mjs` | caught | 1 | money.test.js: mended after the first review: the money PLANTED (review T-6): a ticket that a search or a read from the price vendor did not use is no later request's | yes |
| N31 | a bare address in a page's text is left for GitHub to make a link of | `scripts/connections/sheet.mjs` | caught | 3 | sheet.test.js: mended after the first review: the sheet PLANTED (review F-8): a bare address in a page's text stays text: GitHub is given nothing to make a link of | yes |
| N32 | one letter of a place's direction text is changed in the list | `scripts/connections/places.json` | caught | 3 | list.test.js: mended after the first review: the list PLANTED (review T-8): the founder's words are held to the page: the file is the text that was copied, to the letter | yes |
| N33 | a dropped result is shown to the model | `scripts/connections/run.mjs` | caught | 5 | run.test.js: mended after the first review: the run PLANTED (review T-9): the message the model is sent holds the results that are kept, and nothing of a dropped one | yes |
| N01 | a quote may begin or end inside a word or a number | `scripts/connections/checks.mjs` | caught | 18 | checks.test.js: a company through its checks PLANTED (review C-1): refuses words that begin or end inside a word of the description | yes |
| N02 | a quote may run across a place where the extract was cut and joined | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED: a quote that runs across a place where the extract was cut and joined stands nowhere | yes |
| N06 | the words that put a company in a place may begin inside a word of the description | `scripts/connections/checks.mjs` | caught | 6 | checks.test.js: a company through its checks PLANTED (review C-1): refuses words that begin or end inside a word of the description | yes |
| N10 | a number in the fact is not looked for in the source | `scripts/connections/checks.mjs` | caught | 24 | checks.test.js: check 2: the fact's names and numbers stand in the quote, the title or the site's name refuses a number the source does not hold, digit for digit | yes |
| N12 | a list company's name with an s right after it is not read as the name | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED (review C-8): a list company's name with an s right after it is the name too | yes |
| N24 | a key in quotes with a comment after it is read with the quotes and the comment | `scripts/connections/runtime.mjs` | caught | 4 | runtime.test.js: mended after the first review: the keys' file and the pages PLANTED (review M-3): reads a key as an env file writes it: in quotes, with a comment after it, or bare | yes |
| R01 | a number written as "3:1" or "7+8" is not looked for in the source | `scripts/connections/checks.mjs` | caught | 8 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-1): a number written as 3:1 stands in the source as it is written, or the fact is refused | yes |
| R02b | the quote and the title are read as one text, so the quote's last word and the title's first make one number | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-2a): a tens word and a unit word that stand apart in the source are no one number | yes |
| R02c | a number in digits stands when its tens word and its unit word stand anywhere in the source (the first mend's fault, put back) | `scripts/connections/checks.mjs` | caught | 9 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-2a): a tens word and a unit word that stand apart in the source are no one number | yes |
| R04 | a text that is too long is cut where it falls, inside a word or a number | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-3): an extract that is too long is cut at a whole word, never inside a number | yes |
| R05 | a long dash joins two words into one, as a hyphen does | `scripts/connections/checks.mjs` | caught | 15 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-4): the long dash U+8212 ends a word, so a quote may begin or end beside it | yes |
| R05b | a hyphen ends a word, as a long dash does | `scripts/connections/checks.mjs` | caught | 66 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words a hyphen or a short dash U+45 still joins: no quote begins or ends inside "non-binding" or "10-20" | yes |
| R06 | the dots at a quote's own ends are looked for in the source | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-5): a title that was cut short may be quoted with its dots, and a cut inside a quote still stands nowhere | yes |
| R07 | the plural of a plain word at a sentence's start is read as the company | `scripts/connections/checks.mjs` | caught | 4 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-7): the plural of a plain word begins a sentence and is no company: Towers carry phone signals to homes. | yes |
| R07b | the plural of a plain word is no company wherever it stands | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words still reads the name itself at a sentence's start, its possessive, another name's plural, and the plural anywhere else | yes |
| R07c | the plural of any list name at a sentence's start is no company | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the first review: the quote, the words and the sites PLANTED (review C-8): a list company's name with an s right after it is the name too | yes |
| R08 | a run that reads places alone counts as a whole run and prints a first-lookups line | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the second review: the run PLANTED (review NB-1): a run that reads places alone has no first lookups, and its counts name none | yes |
| R09 | extra companies for a place the run does not read are passed over | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the second review: the run PLANTED (review NB-2): extra companies for a place the run does not read are refused before the run starts, never passed over | yes |
| R10 | a place's call that was sent and then failed is told as "not sent" | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the second review: the run PLANTED (review NB-3): a place whose model call was sent and then failed is "model_failed", never "not sent" | yes |
| R11 | a key's line that holds a comment alone is read as a key | `scripts/connections/runtime.mjs` | caught | 1 | runtime.test.js: mended after the second review: the keys PLANTED (review NB-4): a key's line that holds a comment alone is a missing key | yes |
| R12b | a later sheet tells a company's side from that run alone | `scripts/connections/sheet.mjs` | caught | 28 | sheet.test.js: mended after the second review: the sheet PLANTED (review NC-1): a later run's sheet tells each company's side as the file will hold it, with the design thread's answer counted | yes |
| R12c | a later sheet names the spares of that run alone | `scripts/connections/sheet.mjs` | caught | 28 | sheet.test.js: mended after the second review: the sheet PLANTED (review NC-1): a later run's sheet tells each company's side as the file will hold it, with the design thread's answer counted | yes |
| R13b | a planted "plans to" row is shown with the base page's title | `scripts/connections/readers.mjs` | caught | 2 | readers.test.js: mended after the second review: the readers PLANTED (review NC-3): a planted row made from a page of several extracts shows its own page whole, and nothing of the base's | yes |
| R14 | a planted "plans to" row keeps the base page's other extracts | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the second review: the readers PLANTED (review NC-3): a planted row made from a page of several extracts shows its own page whole, and nothing of the base's | yes |
| R15 | a planted row with another row's quote keeps its own page's extracts | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the second review: the readers PLANTED (review NC-3): a planted row made from a page of several extracts shows its own page whole, and nothing of the base's | yes |
| R16 | the quote is marked at its first place in the text, inside a word or not | `scripts/connections/readers.mjs` | caught | 4 | readers.test.js: mended after the second review: the readers PLANTED (review NC-3): marks the quote where it stands as whole words, as the checks read it | yes |
| R17 | the sheet calls a missing answer to a planted row a "no" | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the second review: the sheet PLANTED (review NC-4): the sheet does not call a missing answer to a planted row a "no" | yes |
| R18 | a second --decisions on the record's command is passed over | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the second review: the record PLANTED (review NC-5): the command takes one answer file; a second --decisions is refused, never passed over | yes |
| R20 | the model is told the stricter rule for a source's name, which code does not hold | `scripts/connections/prompts.mjs` | caught | 1 | prompts.test.js: the turn for a place goes by the description alone, which is data, and holds the line to its length | yes |
| N13 | a reader is shown only the text the quote stands in, not every extract of the page | `scripts/connections/readers.mjs` | caught | 2 | readers.test.js: mended after the first review: the readers PLANTED (review F-1): a quote from the title is shown beside every extract of the page, and an extract beside the others | yes |
| R02 | a tens word and a unit word with a mark after the first are read together | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-2a): a tens word and a unit word that stand apart in the source are no one number | yes |
| R03 | "twenty-five" is read as twenty and as five | `scripts/connections/checks.mjs` | caught | 18 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-2c): "twenty-five" in the source is 25, and neither 20 nor 5 | yes |
| R03b | "twenty-five" is no 25: a hyphen makes no number of two words | `scripts/connections/checks.mjs` | caught | 4 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-2c): "twenty-five" in the source is 25, and neither 20 nor 5 | yes |
| R12d | a company the later run could not read is not told as kept from the earlier run | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the second review: the sheet names a company the later run could not read as kept from the earlier run, and one it was not asked for | yes |
| R19 | a reader's "no" to the same source in a later run leaves the earlier row in | `scripts/connections/record.mjs` | caught | 14 | record.test.js: mended after the second review: the record PLANTED (review NC-6): a reader's "no" to the same source in a later run takes the earlier row out too | yes |
| R19b | the design thread taking the same source out of a later sheet leaves the earlier row in | `scripts/connections/record.mjs` | caught | 6 | record.test.js: mended after the second review: the record PLANTED (review NC-6): the design thread taking the same source out of a later run's sheet takes the earlier row out too | yes |
| S01 | what stood between two number words is not looked at: a slash or a free dash joins them | `scripts/connections/checks.mjs` | caught | 7 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-1): a tens word and a unit word with a hyphen with spaces around it between them are two numbers, never one | yes |
| S02 | a mark right before the second number word is not looked at: "twenty (five" is read together | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-1): a tens word and a unit word with a bracket between them are two numbers, never one | yes |
| S04 | a tens word and a unit word with a space between them are one number again ("twenty five-year deals" is 25) | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-1): number words side by side with only a space between them lend no number: they are read together, as their own words | yes |
| S04b | a long dash between two number words is read as a hyphen: the pieces are cut from the evened text | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-1): a tens word and a unit word with a long dash between them are two numbers, never one | yes |
| S06 | "twenty-first" lends 21: a place in a row is compared as a count | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-2): a place in a row lends no count: "twenty-first" and "21st" are no 20 and no 21 | yes |
| S07 | the 21 of "21st" is a number of the source's | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-2): a place in a row lends no count: "twenty-first" and "21st" are no 20 and no 21 | yes |
| S08 | a fact's "21st" stands where the source has 21 and "st" apart | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-2): a place in a row lends no count: "twenty-first" and "21st" are no 20 and no 21 | yes |
| S09 | "one hundred twenty-five" lends 1 and 25: "hundred" is no number word | `scripts/connections/checks.mjs` | caught | 10 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-3): "one hundred twenty-five" lends neither 25 nor 1, and "hundred" by itself is still a word of size | yes |
| S10b | a run of number words lends its first word alone | `scripts/connections/checks.mjs` | caught | 13 | checks.test.js: mended after the second review: numbers, cuts, dashes and plain words PLANTED (review NA-2a): a tens word and a unit word that stand apart in the source are no one number | yes |
| S11 | a text kept to be looked into again has its long dashes turned into hyphens | `scripts/connections/checks.mjs` | caught | 12 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PC-1): a text kept to be looked into again keeps each long dash a long dash, place for place | yes |
| S12c | a row's title is shown with each long dash a hyphen | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the third review: the readers PLANTED (review PC-1): a quote that stands beside a long dash is marked in the extract a reader is shown, never left out of it | yes |
| S13 | a pack is made though a row's quote cannot be marked: the line is printed empty | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the third review: the readers PLANTED (review PC-1): a row whose quote cannot be marked is given to no reader: no pack is made | yes |
| S16 | a planted "plans to" row may carry the base's title with only a mark changed | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the third review: the readers PLANTED (review PC-5): a "plans to" row whose extract still holds the base's quote, or whose title is the base's but for its marks, is refused | yes |
| S17 | a "no" said in one run does not hold in another: the same source lives again | `scripts/connections/record.mjs` | caught | 16 | record.test.js: mended after the third review: the record PLANTED (review PC-2): a "no" said first holds: the same source found again by a later run does not live, whoever passes it there | yes |
| S18 | a map taken off a source in one run stays on it in another | `scripts/connections/record.mjs` | caught | 6 | record.test.js: mended after the third review: the record PLANTED (review PC-2): a map taken off a source in one run is off it in every run, and a changed sentence stays with the row it was written for | yes |
| S18b | a map a reader took off a source in one run stays on it in another | `scripts/connections/record.mjs` | caught | 5 | record.test.js: mended after the third review: the record PLANTED (review PC-2): a map taken off a source in one run is off it in every run, and a changed sentence stays with the row it was written for | yes |
| S18c | a map the design thread took off a source in one run stays on it in another | `scripts/connections/record.mjs` | caught | 4 | record.test.js: mended after the third review: the record PLANTED (review PC-2): a map taken off a source in one run is off it in every run, and a changed sentence stays with the row it was written for | yes |
| S22c | a later sheet does not name the row that another run's "no" took out | `scripts/connections/sheet.mjs` | caught | 3 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-2): a row whose source got a "no" in another run is not among the rows that live, and the sheet says why | yes |
| S23 | a company kept from an earlier run is told without its side | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-8): a company this run could not read is told as kept, with its side, only where the file keeps it; the sides that changed are told over every run | yes |
| S24 | the companies that changed sides are told from this run alone | `scripts/connections/sheet.mjs` | caught | 28 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-8): a company this run could not read is told as kept, with its side, only where the file keeps it; the sides that changed are told over every run | yes |
| S24b | a company is told as kept though the design thread left its place out | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-8): a company this run could not read is told as kept, with its side, only where the file keeps it; the sides that changed are told over every run | yes |
| S24c | a company is told as kept though the design thread took it out | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-8): a company this run could not read is told as kept, with its side, only where the file keeps it; the sides that changed are told over every run | yes |
| S25 | the settings are read without the refusal: places named for a run of pairs alone | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the third review: the run PLANTED (review PB-3): settings that say two things are refused before anything is made: places named for a run of pairs alone, pairs named for a run of places alone | yes |
| S25b | the run itself starts with settings that say two things | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the third review: the run PLANTED (review PB-3): settings that say two things are refused before anything is made: places named for a run of pairs alone, pairs named for a run of places alone | yes |
| S25c | pairs named for a run of places alone are passed over | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the third review: the run PLANTED (review PB-3): settings that say two things are refused before anything is made: places named for a run of pairs alone, pairs named for a run of places alone | yes |
| S25d | places named for a run of pairs alone are passed over, and all 100 pairs are looked up | `scripts/connections/run.mjs` | caught | 1 | run.test.js: mended after the third review: the run PLANTED (review PB-3): settings that say two things are refused before anything is made: places named for a run of pairs alone, pairs named for a run of places alone | yes |
| N30 | a later run's sheet counts its gaps over that run alone | `scripts/connections/sheet.mjs` | caught | 18 | sheet.test.js: mended after the first review: the sheet a later run's sheet PLANTED (review F-9): counts the places with too few rows over every run so far, not over the gaps' run alone | yes |
| R12 | a company the design thread took out is not told so on a later sheet | `scripts/connections/sheet.mjs` | caught | 3 | sheet.test.js: mended after the second review: the sheet PLANTED (review NC-1): a later run's sheet tells each company's side as the file will hold it, with the design thread's answer counted | yes |
| R13 | a planted "plans to" row may keep the base page's own title | `scripts/connections/readers.mjs` | caught | 3 | readers.test.js: mended after the second review: the readers PLANTED (review NC-2): a "plans to" row needs a title of its own, and a quote that stands in its extract as whole words | yes |
| R19c | a "no" to any source of a pair takes every row of the pair out | `scripts/connections/record.mjs` | caught | 12 | record.test.js: mended after the second review: the record PLANTED (review NC-6): a reader's "no" to the same source in a later run takes the earlier row out too | yes |
| R19d | two rows are one source by their link alone | `scripts/connections/record.mjs` | caught | 2 | record.test.js: mended after the second review: the record PLANTED (review NC-6): a reader's "no" to the same source in a later run takes the earlier row out too | yes |
| S05 | "twenty-first" lends 20: "first" to "ninth" after a tens word are not read with it | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-2): a place in a row lends no count: "twenty-first" and "21st" are no 20 and no 21 | yes |
| S10 | "one hundred and twenty-five" lends 25: an "and" after "hundred" ends the run | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-3): "one hundred twenty-five" lends neither 25 nor 1, and "hundred" by itself is still a word of size | yes |
| S14b | the marked quote is shown as the model wrote it, not as the page has it (a long dash inside it becomes a hyphen) | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the fourth review: the readers PLANTED (builder, round 4): the words between the marks are the page's own: a long dash that stands inside the quote is shown as one | yes |
| S15 | a planted "plans to" row may keep the base's own quote in its rewritten extract | `scripts/connections/readers.mjs` | caught | 2 | readers.test.js: mended after the third review: the readers PLANTED (review PC-5): a "plans to" row whose extract still holds the base's quote, or whose title is the base's but for its marks, is refused | yes |
| S19c | a changed sentence stands over another source of the same pair | `scripts/connections/record.mjs` | caught | 5 | record.test.js: mended after the first review: the record PLANTED (review F-4): the answer to one run's sheet touches that run's rows alone | yes |
| S20 | the same quote with dots or a period at its end is another source | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the third review: the record PLANTED (review PC-3): the same quote with a cut mark or a period at its end is the same source | yes |
| S20b | the same link and quote under two pairs are one source: a "no" for one pair takes the other out | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fourth review: the record PLANTED (review QC-4): one page quoted for two pairs is two sources: a "no" for one pair leaves the other | yes |
| S22e | a row that another run's "no" took out is told as taken out by this run's readers | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-4): a row that another run's "no" took out is not told as taken out by this run's readers | yes |
| T01 | the characters that cannot be seen are taken out after the letters are composed: evening twice changes a text again | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-4): evening a text a second time changes nothing more, whatever stands in it | yes |
| T02 | a row keeps its quote with each long dash a hyphen | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again | yes |
| T02b | a row keeps its fact with each long dash a hyphen | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again | yes |
| T02c | a row keeps its sentence with each long dash a hyphen | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again | yes |
| T02d | a row keeps its title with each long dash a hyphen | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again | yes |
| T02e | a row keeps its source's name with each long dash a hyphen | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again | yes |
| T02f | a company's line is kept with each long dash a hyphen | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again | yes |
| T03 | "one hundred and first" lends one hundred: an ordinal after "hundred" does not end the run | `scripts/connections/checks.mjs` | caught | 5 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QA-1): "the one hundred and first plant" is a place in a row, and lends no count of one hundred | yes |
| T03b | "one hundredth" lends 1 | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QA-1): "one hundredth" is no 1 and "two thousandths" no 2; a count before any other word is still a count | yes |
| T03c | "one hundred and first" lends one hundred: the "and" before the ordinal is not passed over | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QA-1): "the one hundred and first plant" is a place in a row, and lends no count of one hundred | yes |
| T03d | "five hundred twelfth" lends five hundred: "twelfth" is no ordinal the code knows | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QA-1): "the five hundred twelfth plant" is a place in a row, and lends no count of five hundred | yes |
| T03e | "two hundred and fiftieth" lends two hundred: "fiftieth" is no ordinal the code knows | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QA-1): "the two hundred and fiftieth plant" is a place in a row, and lends no count of two hundred | yes |
| T04 | "five and twenty" are read together: an "and" joins two number words anywhere | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked PLANTED (review QA-4): an "and" joins two number words only after "hundred" or "thousand": "five and twenty" are 5 and 20 | yes |
| T05 | a planted "plans to" row may hold the base's words in its extract when the base's quote ends in a period | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the fourth review: the readers PLANTED (review QB-1): a "plans to" row may not hold the base's words told as done, whatever marks and capitals the base's quote has | yes |
| T05b | a planted "plans to" row may hold the base's words in its title | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the fourth review: the readers PLANTED (review QB-1): a "plans to" row may not hold the base's words told as done, whatever marks and capitals the base's quote has | yes |
| T05c | the base's words in other capitals are not seen in a planted "plans to" row | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the fourth review: the readers PLANTED (review QB-1): a "plans to" row may not hold the base's words told as done, whatever marks and capitals the base's quote has | yes |
| T05d | a planted row's rewritten fact is kept with each long dash a hyphen | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the fourth review: the readers PLANTED (builder, round 4): a planted row's rewritten fact keeps its long dash, as a real row's fact does | yes |
| T06 | the same quote in other capitals is another source: a refused row comes back | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fourth review: the record PLANTED (review QC-1a): the same words in other capitals are the same source: a "no" to them holds | yes |
| T08 | a reader's "no" to a company holds in its own run only | `scripts/connections/record.mjs` | caught | 3 | record.test.js: mended after the fourth review: the record PLANTED (review QC-5): a reader's "no" to a company in a place holds in every run, whichever run came first | yes |
| T09 | the record refuses a kept text with a long dash as not evened out | `scripts/connections/record.mjs` | caught | 2 | record.test.js: mended after the fourth review: the record PLANTED (review QB-3): the record holds a kept text with its long dash, and reads it as the run read it | yes |
| T09b | the record refuses a company's line with a long dash | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fourth review: the record PLANTED (builder, round 4): a changed sentence and a company's line keep their long dash in the record | yes |
| T09c | the made file refuses a kept text with a long dash | `scripts/connections/build.mjs` | caught | 1 | build.test.js: the file's rules (section 7) PLANTED (review QB-3): a kept text with a long dash is taken as it was kept, and a text that is not evened out is refused | yes |
| T09d | a changed sentence is kept with each long dash a hyphen | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fourth review: the record PLANTED (builder, round 4): a changed sentence and a company's line keep their long dash in the record | yes |
| T10 | the sheet's row tables count the answer to that very sheet | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-3): the row tables are the same before and after the answer to this very sheet | yes |
| T11d | a row another run lost is taken for one this run lost | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the fourth review: the sheet PLANTED (builder, round 4): what an earlier run lost is that run's own: a third run's rows from other links all live | yes |
| T12 | a company another run's reader refused is told as taken out by this run's reader | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-5): a company a reader of another run said "no" to is told as taken out there, whatever this run's readers said | yes |
| T12b | the sheet does not name the companies another run's reader refused | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-5): a company a reader of another run said "no" to is told as taken out there, whatever this run's readers said | yes |
| T12c | a company this run's own reader refused is named as refused by another run | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-5): a company a reader of another run said "no" to is told as taken out there, whatever this run's readers said | yes |
| T12d | a company the design thread took out is named as refused by another run's reader | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-5): a company a reader of another run said "no" to is told as taken out there, whatever this run's readers said | yes |
| E14 | a name in the fact is not looked for in the source | `scripts/connections/checks.mjs` | caught | 6 | checks.test.js: check 2: the fact's names and numbers stand in the quote, the title or the site's name refuses a name the source does not hold | yes |
| S03 | a mark that stands alone between two number words does not part them | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the third review: numbers told in words, and a text kept with its long dashes PLANTED (review PA-1): a tens word and a unit word with a mark that stands alone between them are two numbers, never one | yes |
| S19 | a later run's row takes the pair's place from the first run's row | `scripts/connections/record.mjs` | caught | 20 | record.test.js: mended after the fifth review: the record PLANTED (review RC-1): the file takes a pair from one run, whole: a later run's row comes in only when the earlier one has no map left | yes |
| S21 | a "no" to a later source takes the pair's earlier living source out too | `scripts/connections/record.mjs` | caught | 2 | record.test.js: mended after the third review: the record PLANTED (review PC-4): a "no" to a later source leaves the pair's earlier living source, however many runs there are | yes |
| S22 | a later sheet shows a row among the rows that live though another run's "no" took its source out | `scripts/connections/sheet.mjs` | caught | 3 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-2): a row whose source got a "no" in another run is not among the rows that live, and the sheet says why | yes |
| U01 | a later run's row that is left is not told as a spare | `scripts/connections/record.mjs` | caught | 13 | record.test.js: mended after the fifth review: the record PLANTED (review RC-1): the file takes a pair from one run, whole: a later run's row comes in only when the earlier one has no map left | yes |
| U01b | a spare is told with its own run as the one whose row the file keeps | `scripts/connections/record.mjs` | caught | 12 | sheet.test.js: mended after the fifth review: the sheet PLANTED (review RC-3a): a source found again in a third run is a spare of the run whose row the file keeps | yes |
| U02 | a changed sentence that is not used is named nowhere | `scripts/connections/record.mjs` | caught | 6 | record.test.js: mended after the fifth review: the record PLANTED (reviews RC-3, RC-4, RC-5): a changed sentence whose row is not the one the file has is not used, is named, and refuses nothing | yes |
| U02b | an unused sentence of a row that is out is told as if the file kept the pair from another run | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fifth review: the record PLANTED (review SB-4): a sentence changed for a row that is out is told as out, also where an earlier run has the pair, and every unused sentence is told | yes |
| U02c | an unused sentence of a spare is told as if its row were out | `scripts/connections/record.mjs` | caught | 5 | record.test.js: mended after the third review: the record PLANTED (review PC-2): a map taken off a source in one run is off it in every run, and a changed sentence stays with the row it was written for | yes |
| U02d | the record's command is not told which changed sentence is not used | `scripts/connections/record.mjs` | caught | 3 | record.test.js: mended after the fifth review: the record PLANTED (reviews RC-3, RC-4): the command says which changed sentence is not used, and writes the record all the same | yes |
| U02e | the record's command does not print what it is told | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fifth review: the record PLANTED (reviews RC-3, RC-4): the command says which changed sentence is not used, and writes the record all the same | yes |
| U03 | a changed sentence for a spare refuses the whole answer | `scripts/connections/record.mjs` | caught | 7 | record.test.js: mended after the fifth review: the record PLANTED (reviews RC-3, RC-4, RC-5): a changed sentence whose row is not the one the file has is not used, is named, and refuses nothing | yes |
| U04 | a spare is hidden from its own run's table of rows | `scripts/connections/sheet.mjs` | caught | 8 | sheet.test.js: mended after the fifth review: the sheet PLANTED (reviews RC-1, RC-2): the row the file takes from a later run stood in that run's own table, and a map a reader took off a spare is named | yes |
| U05 | the sheet does not name its spares | `scripts/connections/sheet.mjs` | caught | 8 | sheet.test.js: mended after the fourth review: the sheet PLANTED (reviews QC-2, RC-1): a row found again stands among the rows that live, with its own sentence, and is named a spare | yes |
| U05c | the spares are read with the answer to this very sheet counted | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the fourth review: the sheet PLANTED (review QC-3): the row tables are the same before and after the answer to this very sheet | yes |
| U06 | a map taken off the same source in another run stays on the row in this run's table | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-2): a row whose source got a "no" in another run is not among the rows that live, and the sheet says why | yes |
| U06b | the sheet does not say that a map was taken off the same source in another run | `scripts/connections/sheet.mjs` | caught | 2 | sheet.test.js: mended after the third review: the sheet PLANTED (review PC-2): a row whose source got a "no" in another run is not among the rows that live, and the sheet says why | yes |
| U06c | a map this run's own reader took off a row is named only when the row is no spare | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fifth review: the sheet PLANTED (reviews RC-1, RC-2): the row the file takes from a later run stood in that run's own table, and a map a reader took off a spare is named | yes |
| U07 | the sheet does not say which changed sentence is not used | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fifth review: the sheet PLANTED (review RC-5): an answer the record takes is printed on every run's sheet, and a sentence it does not use is named there | yes |
| U08 | the count of companies left in their places counts a company the design thread took out | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fifth review: the sheet PLANTED (review RC-6): the count of companies left in their places is the count of the cells that say so | yes |
| U08b | the count of companies left in their places counts the spares too | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fifth review: the sheet PLANTED (review RC-6): the count of companies left in their places is the count of the cells that say so | yes |
| U10 | a long dash joins the two words beside it where words are counted | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (reviews RB-3, RA-4): words with a long dash between them are counted one by one, in a sentence and in a fact | yes |
| U11 | a period right before a long dash ends no sentence | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RB-3): a period, a long dash and a new sentence are two sentences | yes |
| U12 | "five millionth" lends the count 5 | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (review RA-1): "five millionth" is a place in a row, in words and in digits, and lends no 5 | yes |
| U13 | "its tenth plant" passes against a source with no such word | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (review RA-2): a word for a place in a row or a share must stand in the source, with or without a number before it | yes |
| U13b | "a hundredth of it" passes against a source with no such word | `scripts/connections/checks.mjs` | caught | 6 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (review RA-2): a word for a place in a row or a share must stand in the source, with or without a number before it | yes |
| U14 | a number stands whatever word of size follows it, on either side | `scripts/connections/checks.mjs` | caught | 26 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "five million" in the source lends no bare 5 and no bare "five" | yes |
| U14b | a bare number in the fact stands for the source's number with a word of size ("5 vehicles" from "five million vehicles") | `scripts/connections/checks.mjs` | caught | 24 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "five million" in the source lends no bare 5 and no bare "five" | yes |
| U14c | a number with a word of size in the fact stands for the source's bare number ("5 million" from "5 plants") | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14d | a percent sign after a number is no tail ("12" from "12%") | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14e | "percent" in letters after a number is no tail ("12" from "12 percent") | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14f | "per cent" in two words is no tail | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14g | letters of size written onto a number are no tail ("5" from "$5M") | `scripts/connections/checks.mjs` | caught | 15 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14h | a short form after a number is no tail ("5" from "$5 bln") | `scripts/connections/checks.mjs` | caught | 9 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14i | one letter after a number is a tail ("Series 5 B" is no 5) | `scripts/connections/checks.mjs` | caught | 5 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14j | a number the source tells in words has no tail ("5" from "five million") | `scripts/connections/checks.mjs` | caught | 5 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "five million" in the source lends no bare 5 and no bare "five" | yes |
| U14k | a number the fact tells in words is not held to its tail ("five" from "5 million") | `scripts/connections/checks.mjs` | caught | 8 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "five million" in the source lends no bare 5 and no bare "five" | yes |
| U14l | a number the fact writes in digits is not held to its tail | `scripts/connections/checks.mjs` | caught | 26 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "five million" in the source lends no bare 5 and no bare "five" | yes |
| U14m | a number whose own word of size stands nowhere in the source fails twice | `scripts/connections/checks.mjs` | caught | 15 | checks.test.js: check 2: the fact's names and numbers stand in the quote, the title or the site's name refuses a number the source does not hold, digit for digit | yes |
| U14n | "5pc" is no percent | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14o | "two dozen" lends the count 2 | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "two dozen" in the source lends no bare 2 and no bare "two" | yes |
| U14p | a percent sign after a space is no tail ("12" from "12 %") | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14q | a word of size after a mark is a tail ("5, million" is no 5) | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it | yes |
| U14r | the tail written onto a number is named twice in the fail, or a missing one not at all | `scripts/connections/checks.mjs` | caught | 25 | checks.test.js: mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it PLANTED (the refuter of RA-1): "five million" in the source lends no bare 5 and no bare "five" | yes |
| U14s | a unit written onto a number is a tail ("20 units" refused against "20MW") | `scripts/connections/checks.mjs` | caught | 5 | checks.test.js: check 2: the fact's names and numbers stand in the quote, the title or the site's name reads a number with letters right after it as the source writes it, or as its number and its letters apart | yes |
| U14t | the quote and the title are read as one text for the tails | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): a number's word in the title holds as it does in the quote | yes |
| U15 | the model is not told to write a number as the source writes it | `scripts/connections/prompts.mjs` | caught | 1 | prompts.test.js: mended after the fifth review: what the model is told about a number is told to write a number as the source writes it, with the word that goes with it | yes |
| V01 | the spares' line says again that the file keeps each pair as an earlier run read it | `scripts/connections/sheet.mjs` | caught | 6 | sheet.test.js: mended after the fifth review: the sheet PLANTED (reviews SC-1, SB-1): the spares' line tells how the rows of the runs stand, and is the same when the answer to this sheet takes the pair out of the file | yes |
| V02 | a spare of a place the design thread left out is named a spare | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fifth review: the sheet PLANTED (review SC-2): a spare of a place the design thread left out is not named a spare: the file takes that pair from no run | yes |
| V02b | a pair counts as kept when one of its two places is kept | `scripts/connections/sheet.mjs` | caught | 1 | sheet.test.js: mended after the fifth review: the sheet PLANTED (review SC-2): a spare of a place the design thread left out is not named a spare: the file takes that pair from no run | yes |
| V03 | the line about an unused sentence says again that the file keeps the pair | `scripts/connections/record.mjs` | caught | 2 | record.test.js: mended after the fifth review: the record PLANTED (review SB-4): a sentence changed for a row that is out is told as out, also where an earlier run has the pair, and every unused sentence is told | yes |
| V03b | only the first unused sentence is told to the command | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fifth review: the record PLANTED (review SB-4): a sentence changed for a row that is out is told as out, also where an earlier run has the pair, and every unused sentence is told | yes |
| V08 | a number's word in the title is not read | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): a number's word in the title holds as it does in the quote | yes |
| V09 | a word of size with a mark right before it is read as the number's word | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): a mark, a bracket or a slash between a number and a word of size parts them | yes |
| V09b | a word of size after a slash is read as the number's word | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): a mark, a bracket or a slash between a number and a word of size parts them | yes |
| V10 | only four of the short forms are read | `scripts/connections/checks.mjs` | caught | 8 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): the short form "mn" written onto a number makes it another number, and after a space only with two letters or more | yes |
| V11 | "5pct" and "5percent" are no percent | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): a percent in letters written onto a number | yes |
| V12 | a place in a row written in digits ("5th") lends its number bare | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): a place in a row written in digits is no bare number beside the same number with its word | yes |
| V13 | a short form written onto the fact's number is named twice in the fail | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review SA-4): the fail names a short form written onto the fact's number once | yes |
| W01 | a word of size written as a name stands in the site's name again | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (reviews SA-3, TA-1, TA-2): a word of size or of a place in a row stands in the quote or the title, never in the site's name alone, also where it is written as a name | yes |
| W02 | a period with a mark right after it ends no sentence | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-3): a period inside a word with a mark right after it ends a sentence, whatever follows the mark, after letters and after digits | yes |
| W03 | a short form before a mark ends a sentence | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-4): a short form before a mark, initials, a site's name and a number with a point end nothing | yes |
| W04 | a period after a number and before a capital ends no sentence | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-3): a period inside a word with a mark right after it ends a sentence, whatever follows the mark, after letters and after digits | yes |
| W05 | a period after a number and before a mark ends no sentence | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-3): a period inside a word with a mark right after it ends a sentence, whatever follows the mark, after letters and after digits | yes |
| W06 | two periods in a row are refused only at the end | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-3): a period inside a word with a mark right after it ends a sentence, whatever follows the mark, after letters and after digits | yes |
| W07 | "halves" and "halved" are no words of share | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (the refuter of TA): "halves" and "halved" are words of share like "half" | yes |
| W08 | the short form is asked of the whole word, not of the word up to the period | `scripts/connections/checks.mjs` | caught | 2 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-4): a short form before a mark, initials, a site's name and a number with a point end nothing | yes |
| W09 | the old line is back: a period, marks alone and a capital | `scripts/connections/checks.mjs` | caught | 3 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-3): a period inside a word with a mark right after it ends a sentence, whatever follows the mark, after letters and after digits | yes |
| X01 | "halve" is no word of share | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-5): every form of "half", "double" and "triple" is a word of share | yes |
| X02 | "halving" is no word of share | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-5): every form of "half", "double" and "triple" is a word of share | yes |
| X03 | "doubling" is no word of share | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-5): every form of "half", "double" and "triple" is a word of share | yes |
| X04 | "tripling" is no word of share | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-5): every form of "half", "double" and "triple" is a word of share | yes |
| X05 | the line for a period after one digit or after a mark is gone | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-3): a period right after one digit or after a mark, with a capital or a mark right after it, ends a sentence | yes |
| X06 | after one digit or a mark, only a mark after the period counts, no capital | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-3): a period right after one digit or after a mark, with a capital or a mark right after it, ends a sentence | yes |
| X07 | after one digit or a mark, only a capital after the period counts, no mark | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-3): a period right after one digit or after a mark, with a capital or a mark right after it, ends a sentence | yes |
| X08 | a digit right before the period does not count, only a mark | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-3): a period right after one digit or after a mark, with a capital or a mark right after it, ends a sentence | yes |
| X09 | a mark right before the period does not count, only a digit | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review UA-3): a period right after one digit or after a mark, with a capital or a mark right after it, ends a sentence | yes |
| X10 | a letter right before the period counts too, so a single initial ends a sentence | `scripts/connections/checks.mjs` | caught | 4 | checks.test.js: mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site's name, and a period before a mark PLANTED (review TA-4): a short form before a mark, initials, a site's name and a number with a point end nothing | yes |
| S12 | a row's text and extracts are kept with each long dash a hyphen (the fault itself, put back) | `scripts/connections/readers.mjs` | caught | 4 | readers.test.js: mended after the third review: the readers PLANTED (review PC-1): a quote that stands beside a long dash is marked in the extract a reader is shown, never left out of it | yes |
| S12b | a row's other extracts are kept with each long dash a hyphen | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the third review: the readers PLANTED (review PC-1): a quote that stands beside a long dash is marked in the extract a reader is shown, never left out of it | yes |
| S14 | the marked text is shown with each long dash a hyphen | `scripts/connections/readers.mjs` | caught | 5 | readers.test.js: mended after the third review: the readers PLANTED (review PC-1): a quote that stands beside a long dash is marked in the extract a reader is shown, never left out of it | yes |
| S14c | a planted "plans to" row keeps its own texts with each long dash a hyphen | `scripts/connections/readers.mjs` | caught | 1 | readers.test.js: mended after the third review: the readers PLANTED (review PC-5): a "plans to" row whose extract still holds the base's quote, or whose title is the base's but for its marks, is refused | yes |
| Y01 | a company's "words that say so" have no upper limit | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: a company through its checks refuses words the description does not hold letter for letter, or too few of them | yes |
| Y02 | the upper limit refuses the very forty it allows | `scripts/connections/checks.mjs` | caught | 1 | checks.test.js: a company through its checks refuses words the description does not hold letter for letter, or too few of them | yes |
| Y03 | a model call is given no time limit | `scripts/connections/run.mjs` | caught | 1 | run.test.js: held after the lens that plants faults: the run PLANTED (lens X-11): every model call is given a time limit of its own, ninety seconds | yes |
| Y04 | a model call's time limit is ten times the one that is named | `scripts/connections/run.mjs` | caught | 1 | run.test.js: held after the lens that plants faults: the run PLANTED (lens X-11): every model call is given a time limit of its own, ninety seconds | yes |
| Y05 | one clock for the whole run, not a limit for each call | `scripts/connections/run.mjs` | caught | 1 | run.test.js: held after the lens that plants faults: the run PLANTED (lens X-11): every model call is given a time limit of its own, ninety seconds | yes |
| Y06 | the record lets a fifth row into a group | `scripts/connections/record.mjs` | caught | 1 | record.test.js: held after the lens that plants faults: the record PLANTED (lens X-23): the record refuses a fifth row in a group, and lets a fourth be | yes |
| Y07 | the record refuses the fourth row of a group | `scripts/connections/record.mjs` | caught | 16 | record.test.js: held after the lens that plants faults: the record PLANTED (lens X-23): the record refuses a fifth row in a group, and lets a fourth be | yes |
| Y08 | the record takes the first run's day, not the last run's | `scripts/connections/record.mjs` | caught | 1 | record.test.js: mended after the fifth review: the record PLANTED (reviews RC-3, RC-4): the command says which changed sentence is not used, and writes the record all the same | yes |
| Y09 | the made file looks a row up by its place alone, whatever group the record names | `scripts/connections/build.mjs` | caught | 1 | build.test.js: the file's data, from a record with every pair in it PLANTED (lens X-27): a row stands on a map only under the group its record names there | yes |
