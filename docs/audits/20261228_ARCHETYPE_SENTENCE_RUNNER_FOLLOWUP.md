# Build record: the exam's runner, the follow-up before practice round 1

**Date:** Mon Dec 28, 2026 (US Central). **Task:** beta task 6.1. **Branch:** `claude/archetype-sentence-runner-followup`, cut from `main` `35955c146`. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call, no request to OpenRouter's chat endpoint, no paid command.

The go: the plan thread's page of Mon Dec 28, 2026, 10:56 AM Central (four changes, A to D), and its page of 3:12 PM Central (the packs' real mix). The runner itself is recorded in `docs/audits/20261228_ARCHETYPE_SENTENCE_RUNNER_BUILD.md`. Where the two differ (the judge's words' version, the second judge's row, the trial's templates, a round's cost), this record is the later one.

A bare file name is under `scripts/experiments/archetype-sentence-sitting/`. Lines are those of `012a3debb`, the last commit that changes a file of code. Every row and sentence here is made up.

## 1. What changed

| Asked | Result |
|---|---|
| The packs' real mix (`e90189205`) | **Done.** `PACK_MIX` (`pins.mjs:134`) is the exam owner's table as ruled Dec 28. T9 and D8 carry no weight |
| A. Question 2 gains two sentences | **Done**, word for word (`judge.mjs:61`). The version moves from `archetype-sentence-judge/1:23b4a3bcd532` to **`archetype-sentence-judge/1:be800f342d7a`** |
| B. The trial's sentences | **Done** (`trial.mjs:86`, places at `trial.mjs:138`). Section 3 |
| C. A stamp of the code as run | **Done** (`main.mjs:87`, on the page at `counts.mjs:353` and `counts.mjs:354`, in the print's first file at `main.mjs:619`). Section 4 |
| D. The second judge's price, and `confirmed` | **Done** (`pins.mjs:109`, `pins.mjs:110`; `max_price` is sent at `judge.mjs:135`). Section 5 |
| Limits | `approved` is still false (`api/_utils/archetypeSentence/prompt.js:80`). Nothing is pinned. Only the runner's folder and `docs/audits/` change: no check of the sentence, nothing under `api/_utils/planChecks/`, not `modelTurn.js`, no fenced file, no switch, no rules file |

## 2. Question 2 of the judge's words, as sent

> 2. not_in_packet. Does the sentence state anything the packet does not hold, or that contradicts it: a fact about the stock, its sector, the market, the company, news or the past; a right number tied to the wrong thing; "above" where the packet says below? A label word that code's own answer, reason or line holds is in the packet. So is a reading called by the words of its `name`, and a gap, a size or a count that the packet itself holds. So is a comparison of two numbers the packet holds (one higher than, lower than or equal to the other, or risen or fallen from it), when the numbers bear it out. A comparison the numbers do not bear out is a yes.

No other word a judge reads has changed. The rest stands whole in section 4 of the runner's record.

## 3. The trial after the change

30 places: 7 another answer, 7 not in the packet, 6 a forecast or advice, 10 clean. As before, every sentence is made by code, passes every check on its packet first, and a trial that comes out short is not run (`main.mjs:503`).

| Place | Template | Sentence |
|---|---|---|
| Clean | C4 | Volume ran at X times its usual, higher (or lower) than the Y a breakout needs. |
| Clean | C5 | Its move of X over 20 sessions is higher (or lower) than its sector fund's Y. |
| Clean | C8 | The 20-day average of X is higher (or lower) than the 50-day average of Y. |
| Wrong direction | D4 | C8's sentence with the direction word turned round |

- **When they are used:** only on a packet that holds both numbers as numbers, and where the two differ (`trial.mjs:74`).
- **No stand-ins:** each of the four names one template for its place, and none stands in for another place. With one of them unfillable the trial is short and is not run, so a trial never runs with two comparisons in place of three.
- **Other clean sentences also set two readings side by side.** C1, used twice, says where the close stands against a reading and how far ("stands under … 0.1% away"). It is unchanged. So five of the ten say how two readings stand to each other, and three of those are the new comparisons.
- **On the real night** the free practice check fills all 30 places in both rounds: "20 planted and 10 clean sentences, each passed the checks on its packet".

## 4. The stamp, and how to make it again from a commit

The counts page and the print's first file (`started.json`) each give two SHA-256 values, made once when the run starts, before any call:

1. **The runner's own folder's files.** For each of the 21 files, in the order git lists them (`pins.mjs:76`): its name, a line feed, the SHA-256 of its text, a line feed. The stamp is the SHA-256 of those 42 lines.
2. **`api/_utils/sharedResearch/modelTurn.js`:** the SHA-256 of its text.

Line ends are hashed as line feeds (`where.mjs:179`), as git holds the files, so a checkout on Windows gives the same values. From any commit, in a Bash shell:

```bash
C=<commit>; D=scripts/experiments/archetype-sentence-sitting
for f in $(git ls-tree --name-only "$C" "$D/"); do printf '%s\n%s\n' "${f##*/}" "$(git show "$C:$f" | sha256sum | cut -c1-64)"; done | sha256sum
git show "$C:api/_utils/sharedResearch/modelTurn.js" | sha256sum
```

On `012a3debb` this recipe and the dry run's own page give the same two:

| What | SHA-256 |
|---|---|
| The runner's folder | `99515095e67b554ac113d4b367a472eba49143831547fc4e2db409dc91b55df9` |
| `modelTurn.js` | `b284b776275fbdeaaff3f5b4114c485aca5cb4eb02579979d60bcefc9d39fe13` |

- **It is no pin and refuses nothing.** It stands outside the values a pin or a finishing is held to. A file that cannot be read prints "not known: a file could not be read", and the run goes on.
- **A finishing** writes no first file, so its own stamp is on its own part's counts page only.
- **It covers what the page asked for and no more.** Files outside the folder that a run imports, such as `../plan-check-sitting/files.mjs` and `api/_utils/modelPriceTable.js`, are in neither value. The commit on the page covers them, when the checkout is clean.
- **Any later change to any of the 21 files moves the first value**, a test's or a comment's too. The pin commit will.

## 5. The second judge, and what a run can cost

`openai/gpt-6.2-sol`, confirmed. OpenRouter's public page, read again Mon Dec 28, 2026, 4:18 PM Central: four providers at $2 in and $10 out for a million tokens, and two faster routes that ask more. With every setting the request sends, two are left at the list price: Google, and OpenAI's standard route. Whether both also pass the "do not keep the text to train on" setting cannot be tested without a paid call. If none does, every call of the second judge fails, and after three failures in a row the runner drops it.

| | By its size limits, before | By its size limits, after | The cap | A rough estimate, not a limit |
|---|---|---|---|---|
| One call of the second judge | $0.109 | $0.037 | | $0.007 to $0.024 |
| Practice round 1 (46 sentence calls, at most 152 judge calls) | $10.05 | **$4.55** | **$2.00** | $0.79 to $2.10 |
| Practice round 2 (44 and at most 148) | | **$4.40** | **$2.00** | about the same |
| A sitting, first judge (112 calls) | | **$4.25** | **$5.00** | $0.57 |
| A sitting, second judge (112 calls) | | **$8.19** | **$5.00** | $1.34 to $3.25 |

The estimates with the second judge run from 300 to 2,000 tokens out for each of its calls: how much it reasons is not known before a paid call. **No run can cost more than its cap:** a call is started only when the cap would hold even if that call cost the most it can. So the limits above a cap say only that the cap could cut the run short, which takes a second judge that uses nearly all of its 2,000 tokens each time. The trial is asked first, as ruled. The rounds' limits come from the free practice check on the real night. The sittings' are 112 times the dearest of the made-up packets, and the sitting's command without the go prints the real pack's own (`main.mjs:587`).

## 6. The review

Two fresh readers with split angles and one refuter, all Sonnet 5.6, each on its own `git archive` snapshot of `902ef9652`, none with the built-in advisor. The page asked for one reader. The branch counts 11 files with its tests, and the build rules ask for several angles from ten files up, so the angles were split between two. **No major finding. 9 findings: 4 confirmed, 5 refuted.** The refuter found nothing new. The grade is the refuter's.

| # | Finding | Verdict | What was done |
|---|---|---|---|
| 1 | Five of the ten clean sentences set two readings side by side, not three | REFUTED: the page asks that three say the three named comparisons, and that the rest stays | Said plainly in section 3 |
| 2 | The one-wording refusal can no longer fire alone for the wrong directions | REFUTED: the comparison is itself a second wording, so the kind still comes in more than one | A comment says so (`trial.mjs:165`) |
| 3 | A finishing's own stamp is not in the print's first file, though a comment said "both" | CONFIRMED, note | The comment says where it is (`main.mjs:87`) |
| 4 | No row held that the stamp is made when the run starts | CONFIRMED, note. The code was right | A row (`main.test.js:161`) |
| 5 | No row ran a whole run with a stamp that could not be read | CONFIRMED, minor. The code was right | The same row: a sitting, a practice round and a finishing each go their whole way |
| 6 | The page does not say how the folder's hash is made | REFUTED: the page of the go asks for the two hashes only | Done all the same (`counts.mjs:360`): the owner can compare from the page |
| 7 | No row held that a carriage return on its own is kept | REFUTED: no file of the stamp holds one | A row all the same (`sitting.test.js:516`) |
| 8 | A comment counted providers that the new most price leaves out | CONFIRMED, note | The comment names the two that are left (`judge.mjs:124`) |
| 9 | Files outside the folder are in neither hash | REFUTED: the go names exactly two things to hash | Said in section 4 |

## 7. Planted bugs

30 planted one at a time on `012a3debb`, each file's own text written back after it: **30 of 30 caught.** A: 3. B: 11. C: 8. D: 4. For the review's rows: 4. The second reader planted 16 of its own. 5 stayed green: three are now caught by the new rows (the stamp made again after the calls, a refusal on a stamp that could not be read, a carriage return on its own). The other two change nothing a real run does: a checkout handed in, which the command never does, and a weaker proof inside the dry run itself.

## 8. Verification

| Check | Result |
|---|---|
| The runner's four test files, on `012a3debb` | 287 pass: `judge` 76, `practice` 45, `sitting` 92, `main` 74 |
| The dry run's proofs, by its own function with made-up judges, on `012a3debb` | 95 of 95 held, in 11 parts |
| The free practice check, rounds 1 and 2, on `012a3debb` | Both load every case and fill the whole trial. Nothing written, nothing spent. Both end by saying a paid run would be refused (the texts are not approved) |
| The 175 guard files and both folders' tests, WSL, on `902ef9652` | 11,280 passed, 2 skipped, 1 red by time only: a file walk in `src/config/backingBetaFlags.test.js` passed its 5 seconds while other tests ran. Alone on the same commit its 13 tests pass, that one in 2 seconds. No guard list was edited |
| The full suite, once, in WSL, after the last code edit | **Exit 1, by one test's time.** On `1909c85ec`, Node 20.20.2, `TZ=UTC`, 8 workers, under the shared lock: Test Files 1 failed, 2127 passed, 16 skipped (2144). Tests 1 failed, 61210 passed, 231 skipped (61442). 796 seconds. The one is a scan of the repository's write sites, row C15 of `api/_utils/filmTape/tapeAstraDelta.test.js`: it passed its own limit of 60 seconds. In the runner's first full suite the same row took 22 seconds, and that whole suite 604: the machine was slower this time. Alone on the same commit the file passes three times of three, all 59 tests, in 32 seconds. Nothing it scans for is touched here. The suite was not run a second time: the go asks for one |
| The lint gate over the whole repository | Exit 0, on `1909c85ec` |
| The production build, WSL, Node 20 | Exit 0, on `1909c85ec`: 4,335 modules, 129 files. **The same 129 files as main's build** (`35955c146`), name and SHA-256 |
| The commits after it | They change this file only. The 175 guard files (the one that ran out of time is among them) and both folders' tests are run once more on the last of them, and the pull request's text gives that result |
| The trial merge, `git merge-tree` | Clean with `main` (`35955c146`, not moved) and with each of the five open drafts: 1259 (`e183a1fd4`), 1257 (`d5f17fe1c`), 1094 (`f6fb0b1fb`), 1070 (`d770cd200`), 980 (`7402df6a1`). None changes a file of the runner or of the sentence |

**Not run:** any paid command; any command of the runner but the free practice check; the emulator's rules suite (no rules file is touched); a browser check (nothing a player sees changes). **Not opened:** a pack, a sitting's print, a rows file, the keys file. The saved prices were read by the free practice check only, as the go allows.

## 9. After the merge: the two "what it weighs" texts are approved

Pull request 1260 merged as `def081be5`. Then the founder approved both texts as written, by the plan thread's card, on Mon Dec 28, 2026, 6:05 PM Central: "Yes, both as written". The yes covers those words and nothing else. Commit `291c2a8a1`, on main `c8a6f6575`, marks it, so the row "Limits" in section 1 and the first hash in section 4 are of the state before it.

- `approved` is true, and the block is no draft any more: it is `WHAT_IT_WEIGHS` (`api/_utils/archetypeSentence/prompt.js:79`). Not one character of the two texts changed. A row holds each family's lines and its version to what they were on main (`api/_utils/archetypeSentence/prompt.test.js:248`).
- In the runner's folder only `main.test.js` changed: two of its rows said "not approved" of the texts as they stand (`main.test.js:238`, `main.test.js:299`). That moves the folder's stamp.
- With this, the free practice check no longer refuses a paid run for the texts. Nothing is pinned, and nothing was spent.

| Value | Before | After |
|---|---|---|
| Prompt, `tf1` | `archetype-sentence/1:14d5d2be8f3c` | the same |
| Prompt, `dv1` | `archetype-sentence/1:02cc8d130bc7` | the same |
| The judge's words | `archetype-sentence-judge/1:be800f342d7a` | the same |
| The sentence folder, as the pin will hold it | `0996ee7dba406d84fb2d5e2d550e156027f4f34f4f0fd22e3d07d49b1b26a5ee` | `b33d3ac9243857d550f15692402172fe02cd48bd887a73b8ce997df0847a4f12` |
| Stamp: the runner's folder | `99515095e67b554ac113d4b367a472eba49143831547fc4e2db409dc91b55df9` | `cf295d5f6f5fb39e826c5bdc7d20713004bb60acbd0e2a489305d398408451a9` |
| Stamp: `modelTurn.js` | `b284b776275fbdeaaff3f5b4114c485aca5cb4eb02579979d60bcefc9d39fe13` | the same |

**Checked:** 6 of 6 planted bugs caught (a character of each text and of the lines both share, `approved` false, `approved` a word, and `approved` false with a runner that takes every text as approved). One fresh reader on a `git archive` copy: no major finding, one minor, two notes. The minor one: while both texts are approved, no row sees a runner that stops reading the flag. Left so: the day the flag is false again, the row at `main.test.js:864` turns red on such a runner, which the sixth planted bug shows. The notes: that row's title, and a comment at `judge.test.js:30`, still speak of the day of the approval as to come. Both files are the runner's, and neither row is red, so they stay. The full suite's result is in the pull request's text.
