# Build record: the last two points of the archetype's sentence, before practice round 3

**Date:** Tue Dec 29, 2026 (US Central). **Task:** beta task 6.1. **Branch:** `claude/archetype-sentence-last-two-points`, cut from `main` `e647a25ae`, which holds pull requests 1264 and 1257. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call by the runner, no request to OpenRouter's chat endpoint, no paid command.

The go: the plan thread's page of Tue Dec 29, 2026, 10:29 AM Central, after practice round 2. The record before this one is `docs/audits/20261229_ARCHETYPE_SENTENCE_SHORTER_BUILD.md`. Where they differ (three lines of the fixed words, checks 3 and 12, the versions), this record is the later one.

`S/` stands for `api/_utils/archetypeSentence/` and `R/` for `scripts/experiments/archetype-sentence-sitting/`. Lines are those of `2568ed488`, the last commit that changes a file of code. Every row, packet and sentence here is made up. What a round wrote was not opened.

## 1. What changed

| Asked (section of the page) | Result |
|---|---|
| 3. The not-known list | **Done.** An added path is refused only where the packet holds a value there (`S/checks.js:331`, the walk at `S/checks.js:43`). The three categories stay. "No more, no less" stood in one comment, and it follows (`S/checks.js:10`). The record of session 1 says it too, as of its day, and stays |
| 4. The stock's numbers | **Done.** `not_its_own` has a third category, `numbers` (`S/checks.js:225`, its lists at `S/model.js:257`). `plans` and `sector` are as they were |
| 3 and 4. The words | **Done, taken as written:** two changed lines and one new one (`S/prompt.js:29`, `S/prompt.js:37`, `S/prompt.js:43`). No check of the folder refused one. A script compared the three texts and the three lists with the page, to the character |
| 5. The version | `archetype-sentence-checks/5` (`S/model.js:41`), with the reason beside it (`S/model.js:36`) |
| 6. What stays | No pack is pinned, `SITTING_PIN` is empty, `JUDGES` and the rounds are as they were. `S/packet.js` is untouched, and so are the read, the scan, the page's picture, switches, routes, screens, rules, indexes, calendars and fenced files |

**Two files of the runner changed beside the one line the page allows.** Section 6 says why.

## 2. The fixed words, before and after

The `readings` line, under THE PACKET

> Before: `readings`: the night's numbers. Each has a `name`, the words the page uses for it, and a `text`, the number as the page writes it.
>
> After: `readings`: the night's numbers. Each has a `name`, the words the page uses for it, and a `text`, the number as the page writes it. They are the stock's numbers: write "its close" and "its 50-day average", never "my close" and never "my average". Only "my limit" is yours among them. The stop, the target and the next check are yours too.

The `notKnown` line, under YOUR ANSWER

> Before: `notKnown`: as above. Check all three paths before you answer, `plan.nextCheck` too.
>
> After: `notKnown`: the marked paths and no other. Check all three before you answer, `plan.nextCheck` too. A `levels` that is null is not marked: leave it out.

The new line, third under THE SENTENCE, right after the line on the night's date

> "I" and "my" are for your own view, your limit, your stop and your target, never for the stock's numbers: write "its close" and "the 50-day average".

Both families get these words. Only the Trend Follower's packet holds a reading named "my limit", though: the Diversifier reads about one it does not have.

## 3. The not-known check, as built

| The packet | The answer's list | Result |
|---|---|---|
| `levels` null | `levels`, with or without `levels.target` | passes |
| `levels` held, with its target | `levels`, or `levels.target` | `added` |
| `levels` held, its target marked | nothing | `missed` |
| `levels` held, its target marked | `levels.target` and `levels` | `added` |
| `levels` marked | `levels` and `levels.target` | passes |
| `levels` marked | only `levels.target` | `missed` |
| a next check held | `plan.nextCheck` | `added` |

Every line stands as rows on the Trend Follower's packets, and six more rows stand on the Diversifier's (`S/checks.test.js:777`). Beside them, all eight lists an answer can give are set against every made-up packet, with and without a next check: 60 packets, 480 answers (`S/checks.test.js:814`).

It follows from the rule, and is not in the table: `levels.target` alone passes where `levels` is null, since nothing stands there.

**One comment is stale on purpose.** `S/packet.js:214` still says the marked paths are "what the model's `notKnown` must equal". That file may not change in this task.

## 4. The new category, as built

"My" or "our", then none or some of the words between, then one of the stock's words. In any case.

- **The stock's words** (21 forms): close, price, average, high, low, volume, move, each also in the plural and with "'s".
- **The words between** (37, and any figure): own, other, followed, existing, current, last, latest, previous, prior, recent, closing, moving, simple, rising, falling, flat, lowest, highest, short, long, shorter, longer, slow, fast, daily, nightly, usual, breakout, day, days, session, sessions, three, five, ten, twenty, fifty.
- **The archetype's own words** (12). The form passes when one comes right after the stock's word: limit, rule, floor, bar, stop, target, setup, check, minimum, need, needs, test.

Ten it refuses and ten it passes, each on a made-up packet that holds its numbers:

| Refused | Passes |
|---|---|
| My close is 2.9% above the 20-day average. | Its close is 7.9% above the 50-day average. |
| It closed 7.9% above my 50-day average. | It closed 3.1% under my limit. |
| My last close of $100.40 is above the 20-day average. | My stop is 3.6% under the close and my target 8.0% above it. |
| It holds above my rising 50-day average. | My price target is 8.0% above the close. |
| It is 7.4% under my 20-session high. | Volume was 1.0 times its usual, under my volume floor of 1.5. |
| My lowest low of the last three sessions is $97.51. | It is 9 sessions to my next check. |
| Volume was 1.0 times my usual volume. | My setup is the dip to its 20-day average, and the close held above it. |
| Our price of $100.40 holds above the 20-day average. | My rule needs volume at 1.5 times its usual, and it had 1.0. |
| My move was +3.51% over 20 sessions. | My view of the close is that it held. |
| It is 2.9% above my 20-day average, target 8.0% away. | The view is my own, close as it sits to the 20-day average. |

**One reading is the builder's.** The page says the marks between words are read as today, where a comma hides nothing. It also says the form passes when an own word comes "right after" the stock's word. As built, the marks between "my" and the stock's word are read as today. **Between the stock's word and the own word only white space, quote marks, asterisks or one joining hyphen may stand** (`S/checks.js:221`). A comma, a bracket, a slash or a long dash begins another thing. Read as today, the comma in the last refused sentence above would let it pass, and that sentence is the very fault. This reading can only refuse more, never less. The plan thread may rule otherwise.

**Written limits.** Wrong and not caught:

- "I closed above the 20-day average." It has no "my". The file's own comment says so (`S/checks.js:27`).
- "It sits above my 20-day **and** 50-day averages." and "my short-**term** average": "and" and "term" are not on the page's list of words between.
- "It sits 7.9% above my 50-day." names no stock's word. "My stock's close" has another word between, and "my 20day average" is written as one.
- "My close **needs** to hold." passes by the letter: "needs" is one of the own words.
- "My own -2.9% move is small." Right after "own" a dash ends the form, as it does today.

Right and refused: "my high-volume bar" and "my price and volume rule" (another word comes first), "my volume rules" and "my price targets" (the own word is in the plural), and "my move" in its everyday sense. Code's own line then stands alone.

## 5. Versions and hashes

| Value | Before (`e647a25ae`) | After (`2568ed488`) |
|---|---|---|
| Packet | `archetype-sentence-packet/2` | the same |
| Checks | `archetype-sentence-checks/4` | `archetype-sentence-checks/5` |
| Prompt, `tf1` | `archetype-sentence/1:359555c697f2` | `archetype-sentence/1:37212a14843c` |
| Prompt, `dv1` | `archetype-sentence/1:fdee664659ed` | `archetype-sentence/1:c8970251306f` |
| The judge's words | `archetype-sentence-judge/1:7b90a7729d94` | the same |
| The sentence folder, as the pin will hold it | `fa061fbfd57220cb9528c3ce089e0f551d83d55b10fdb35614720ad622ac1cd9` | `1f2b154c3a874883914fcf09a341d9e3148fcc846dd7aebf979ab07f607006f9` |
| Stamp: the runner's folder | `631233f63f3259ec1035bca121e96f528feffc5724c949ee9108323d3ebb4903` | `e08ec7adb7846d208050b28c67efe67de7e493df8606daf5e184452af2fcfdc0` |
| Stamp: `modelTurn.js` | `b284b776275fbdeaaff3f5b4114c485aca5cb4eb02579979d60bcefc9d39fe13` | the same |

Git's blobs and the runner's own functions give the same values.

**What did not move, each by its value before and after:** `SENTENCE_ASK_WORDS` (22), `SENTENCE_MAX_WORDS` (30), the answer's shape in both families, `approved` (true) and the two approved texts, to the character. All 30 made-up packets are the same to the byte, with the same versions of the read (`archetype-read/1`), of its lines (`archetype-read-lines/5`) and of the scan. The folders of the read, the scan and the page's picture are the same git trees.

**The trial is the same.** Its templates and places did not move. On 60 made-up packets its templates fill 1,274 sentences, and each gets the same verdict from the old checks and the new. The whole trial comes out the same in five orders of the packets.

## 6. The made-up cap, in two files of the runner

In the runner's folder the page allows a test that holds the checks' version, a hash or the list of refusals. One line is of that kind (`R/sitting.test.js:384`). Two more files had to follow the longer words:

- The dry run's proof of the cap (`R/dryProofs.mjs:195`) and the made-up stopped sitting of the tests (`R/main.test.js:73`) ran under a made-up cap of $0.04. It must let at least one call start and then stop the run part way.
- A call's ceiling counts every byte of the words. On the Trend Follower's made-up packets, which both use, it was $0.0384 to $0.0394 and is $0.0401 to $0.0411. So no call fitted under $0.04 any more, nothing ran, and five rows went red.
- The made-up cap is now $0.05 in both. To stay under $0.04 the words would have had to give back 281 of their 427 new characters.

No code that a real run uses changed. The real caps are still $5 and $2.

## 7. The review

One fresh reader (Sonnet 5.6), as the page asks, with the page word for word, on copies taken from git's own store: first `460d90fb8`, then the mend on `602bf99b2`. It tried to refute each of its own findings. The change is under the size at which `BUILD_RULES` section 2 asks for more readers, so no second agent did.

| # | Finding | Grade and verdict | What was done |
|---|---|---|---|
| R1 | A long dash with no spaces counted as the hyphen that joins two words, so "my 20-day average", a long dash, "target 8.0% away" passed | Important, CONFIRMED | **Fixed** (`S/checks.js:230`): only a hyphen joins, however it is written. The reader then tried every other dash, doubled, spaced on one side and beside other marks, and got none through |
| R2 | The comment at `S/packet.js:214` and a heading in the tests still described the old list | Minor, CONFIRMED | The heading is reworded. The comment stays: section 3 |
| R3 | Right after the stock's word fewer marks are read past than elsewhere in the form | Note, CONFIRMED | Kept, and put to the plan thread: section 4 |
| R4 | "My own -2.9% move", "my 20day average" and "my average needs" pass | Note, CONFIRMED | Written limits: section 4 |
| R5 | Two files of the runner changed beside what the page allows | Note, CONFIRMED | Section 6. The reader measured the reason and found it true |
| S1 | On the mend: a comment was not exact about the hyphens | Note, CONFIRMED | Reworded. No line of code moved |
| S2 | On the mend: the title over the written limits did not cover one of its rows | Note, CONFIRMED | Reworded |

The reader also looked for these and refuted them: a change in `plans` or `sector` (450,000 made-up phrases in two rounds), a word or a list that differs from the page, a departure from the table of section 3, something moved that may not move, and rows that guard nothing.

## 8. Planted bugs

33 planted one at a time on `602bf99b2`, in three scratch copies, each file's own text written back after it and proved by its hash: **33 of 33 caught**, each by at least one assertion. `2568ed488` differs from that commit by one comment and one test's title.

| Part | Planted | What |
|---|---|---|
| The page's eight | 8 | An added path refused where `levels` is null; an added path never refused; a missed path let through; "my 50-day average" let through; "my limit" refused; "my price target" refused; the version not moved; one character of an approved text |
| The not-known list | 3 | Only the first step of a path walked; what is not there read as a value; `both` said where one path is only missed |
| The new category | 13 | A comma that carries the pass on; the joining hyphen refused; a longer own word taken; the bare word read before its own "'s"; the plans read through the numbers' words; the numbers read through the old five alone; the category given as `sector`; a figure without its dollar or its percent sign; a longer word read as the stock's; one word missing from each of the three lists |
| The long dash | 6 | Read as a hyphen again; the plain hyphen, or the unusual ones, counted as long; the minus sign left out; looked for before the compatibility forms are folded; only the first one set apart |
| The fixed words | 3 | The `readings` line without its new end; the old `notKnown` line; the new line one place lower |

**A second reading of check 12**, written apart with no pattern of the build's, was set against it on 200,000 made-up phrases with every kind of dash among their marks: 0 differences (48,834 `numbers`, 8,930 `plans`, 6,758 `sector`). On the same phrases the old check and the new agree on `plans` and `sector` wherever no number is called "my" first.

## 9. Verification

| Check | Result |
|---|---|
| Both folders' tests | 1,327 pass: 1,026 in the sentence folder, 301 in the runner's |
| The full suite, in WSL, after the last code edit | **Exit 0**, on `2568ed488`: Node 20.20.2, `TZ=UTC`, 8 workers, under the shared lock. Test Files 2179 passed, 16 skipped (2195). Tests 67874 passed, 231 skipped (68105). 763 seconds. It was the second run: below |
| The lint gate over the whole repository | Exit 0, on `2568ed488` |
| The tests that read the repository's files, with both folders (601 files), WSL, on `460d90fb8` | Exit 0: 598 files passed, 3 skipped. 22,692 tests passed, 81 skipped. No guard list was edited |
| Both folders on two cores with two workers, as GitHub's runner is shaped, on `460d90fb8` | Exit 0. The slowest row under the 5-second limit takes 2.1 seconds, the slowest new one 0.4 |
| The free practice check, round 3, without the go, on `2568ed488` | Exit 0. Below |
| The dry run's proofs, by its own function with made-up judges | All of its eleven parts hold, inside `R/main.test.js` |
| The trial merge | `main` is still `e647a25ae`, the commit this branch is cut from. So it is clean and gives this branch's own files. None of the nine open pull requests changes a file of this one. Three (760, 427, 422) conflict with `main` itself, in the same files with this branch or without it |
| The commit after `2568ed488` | It adds this file only. The 601 files that read the repository are run once more on it, and the pull request's text gives that result |

**The full suite ran twice, where the page asks for once.** The first run, on the same commit, ended with **exit 1**: Test Files 2 failed, 2177 passed, 16 skipped (2195), and Tests 2 failed, 67872 passed, 231 skipped (68105). Both ran past their 5 seconds, and no assertion failed: the row `IS-3` of `api/cron/practiceFieldIsolation.test.js`, and a walk over the repository's files in `src/config/backingBetaFlags.test.js`. Neither file names anything of this change. Another chat's tests were loading the machine. Alone, under the same load, the first passed three times of three and the second two of three. The second full run waited until the machine was quiet, and nothing was changed between the two. The walk took 3.3 seconds in it. It was red by time in the last build too, so it comes near its limit whenever the machine is busy.

The free check's lines, on `2568ed488`:

```
tf1: rows that take a sentence 2426, rows that take none 40, rows with no packet: read_not_listed 3
tf1: by line code, rows and taken for round 3: T1 247/3, T2 10/3, T3 2/0, T4 117/3, T5 13/3, T6 35/3, T7 1213/3, T8 789/3, T9 0/0
dv1: rows that take a sentence 2430, rows that take none 39
dv1: by line code, rows and taken for round 3: D1 79/3, D2 11/3, D3 90/3, D4 353/3, D5 1158/3, D6 777/3, D7 52/3, D8 0/0
the planted-fault trial: 20 planted and 10 clean sentences, each passed the checks on its packet
calls to make         44 sentence calls, at most 148 judge calls (first: google/gemma-4-26b-a4b-it; second: openai/gpt-6.2-sol)
the most it can cost  $2.00 (by its size limits $4.63; the cap $2.00)
CLAUDE_API_KEY: present (not used: no call is made without --founder-said-go)
OPENROUTER_API_KEY: present (not used: no call is made without --founder-said-go)
Everything loaded. Nothing was spent: a paid run needs --founder-said-go practice-3
```

**"Present" says nothing about the founder's keys.** The check was given a made-up keys file from a scratch folder (`--keys`), so the real one was not opened. It made no folder and wrote nothing.

**Not run:** any paid command; any command of the runner but the free practice check; the emulator's rules suite (no rules file is touched); a production build and a browser check (nothing outside the runner calls this folder yet, so nothing a player sees changes).

**Not opened, listed or searched:** what a round wrote, the packs' folder, the keys file.

**One slip against the page's working rules.** A few searches for a word went over files under `scripts/experiments` as they lie on disk: one by a file pattern over the whole repository, the others over the runner's own folder. They showed lines of `api/`, `src/` and the runner's own files only. Every other look named its file or read git's store.
