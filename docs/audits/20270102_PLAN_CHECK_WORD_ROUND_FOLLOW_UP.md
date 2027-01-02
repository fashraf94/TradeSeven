# Beta task 3.2, the plan check's word round: the small follow-up (build record)

Date: 1 and 2 Jan 2027, US Central. Branch `claude/plan-check-word-round-2`, cut from `main` at `08d1abf84`. The brief: "The plan check's word round,
a small follow-up: six plain shapes kept, two forms refused", 30 Dec 2026, handed over on 1 Jan 2027. The record before this one is
`20261230_PLAN_CHECK_WORD_ROUND.md`.

**No paid call was made** and the build cost $0. Nothing is switched on, nothing was deployed, no request went to the live site or a
preview, the live database was neither read nor written. No exam file and no print was opened. Every sentence here is made up.

## 1. The verdict first

| Point of the brief | Result |
|---|---|
| Shapes one to five (section 3) | Built, each as one whole sentence that one whole sentence of the item has to tell too |
| Shape six, what another company says it will do itself | Built. Right at the first try by the page's rows (4 of 4 kept, 7 of 7 refused). The reader then got 7 false sentences past it, and the one round of mends made it narrower |
| The two forms (section 4) | Both refused |
| The reader's one look | It got a false sentence past every one of the six shapes: 39 of the 89 it wrote after reading the change. After the one round of mends, none of them (section 7) |
| Every sentence whose answer changed | 10,186 sentences of the folder's tests were asked on `main` and here. 47 changed their answer. Each is a row of the page, or that row with another company's name (section 5) |
| Every sentence that words version 5 refused is still refused | Yes. Section 7 of the test and its fixture are not touched, and green |
| The words version, both prompts and their versions, the rule version, the reasons, what is stored | Not moved. The words version is 6 |
| A row under WRITTEN LIMITS that changed its answer | None. 20 rows were added |
| The tests | The folder 4,481, the sitting's own 251, the lint gate clean. The full suite ran once: one red test of 76,820, for a name of mine that a guard keeps for the plain lines. Renamed, and what failed passes (section 8) |

Changed: `api/_utils/planChecks/sentenceClasses.js`, `sentenceClasses.test.js`, this record, and one line in the first record.

## 2. What each shape asks of the item

**One whole sentence of the item has to tell the same news, from its first word to its last.** What else stands in that sentence is another
thing told ("according to UBS", "a rival's", "but only if tariffs stay", "; a rival denied it"), and then the shape stays refused.

| # | Shape | The item's sentence |
|---|---|---|
| 1 | "Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast." | "Washer orders rose 9%, above the 4% to 6% the company had forecast." |
| 2 | "The full-year sales forecast was raised to $17 billion." | "Whirlpool raised its full-year sales forecast to $17 billion." It may add "from $16 billion", "said it" and the day. The same forecast word for word, and the same amount |
| 3 | "Whirlpool raised its full-year sales forecast, and washer orders rose." | That move and that result, in one sentence or in two |
| 4 | "Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder." | "Whirlpool signed a three-year supply contract with a home builder, valued at more than $400 million." The same party and amount. Only "supply" may be left out |
| 5 | "Preliminary second-quarter sales rose 7%, with final results due later this month." Also "still to come" | "Preliminary second-quarter sales rose 7%, and final results are due later this month." |
| 6 | "Lowe's said it will cut its orders from Whirlpool." | "Lowe's said it will cut its orders from Whirlpool by a third next year." It starts on that company's name and uses the same verb. The sentence may leave out how much and when, and nothing else |

Three more things are asked of shapes one to five:

- **Whose news it is.** "The company", "it" and a result with no name are the plan's company's only when the sentence right before starts on that
  company as the one who acts ("Whirlpool raised", not "Whirlpool's dryer unit had") and names nobody else. Where the sentence opens the item, that
  is asked of the first one behind it that names anybody. In doubt the news is another's.
- **The verb.** The item has the same one. Only the plain verb may stand for another: "rose" for "jumped", never "jumped" for "rose".
- **The company's short name counts** ("Ford", "Disney"), as in the rules around it.

Shape two is for a forecast that was raised, cut or kept. "Narrowed", "widened" and "withdrawn" stay refused. Shape four stays refused where the
sentence leaves out the party that the item names. In shape six "will" may stand for the item's "plans to", as in the rules around it.

## 3. The two forms

- "The market has not priced this in.": "priced this in", where the sentence or a part of it ends there. In other words ("priced it in"), or
  with a word behind it ("priced this in yet"), it is shown as on `main`: no row asks for more, and "Whirlpool had priced them in" can be a true fact.
- "The raised forecast bodes well for Whirlpool.": a forecast that is a fact ("raised its forecast") used to excuse the word right behind it
  too. It now excuses only itself.

## 4. Choices the builder made

1. **"Carry" for goods in stores stands beside the sixth shape, not on the shared list of acts.** On that list it would also pass behind "said it
   will" without asking the item. The page says to add it to the list, so this departs from its letter. The goods carry a name
   ("LG washers"), so "will carry the cost of tariffs in its stores" stays refused.
2. **Shape six is narrower than the ruling's words.** It takes any act of the list before "its orders from Whirlpool", "spend more" or "spend less
   on", and "carry … in … stores". "Lowe's said it will order fewer washers from Whirlpool" stays refused, as on `main`: the ruling's three
   conditions would pass it, and no row asks for it. "Lowe's said it will order washers from Whirlpool" passes already.
3. **Shape four is "signed" and nothing else.** No row asks for "won" or "landed".
4. **The comma counts** in shapes one, three and five. "Rose 9% above its own 4% to 6% forecast" is another sum.

## 5. Every sentence whose answer changed

The folder's tests were run once with every question they put to `lineCheckOf` written down: 20,563 questions, 10,186 different sentences, each with
its item. Each was then asked again, of `main`'s rules and of these. (These answered every time as they had inside the tests, so the second asking is true
to the first.) **47 sentences differ: 13 are rows of the page, 34 are a row of the page with another company's name in it, and nothing else differs.** No
older row under WRITTEN LIMITS moved.
"Samsung will cut its orders from Whirlpool." and "Halden will cut its orders from Corvane." are shown only where the item says it of that company.

| Sentence | Main | Now | What it is |
|---|---|---|---|
| Lowe's said it will carry LG washers in 300 more stores. | refused, `business_forecast` | shown | row of the page |
| Lowe's said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page |
| Lowe's will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page |
| Preliminary second-quarter sales rose 7%, with final results due later this month. | refused, `business_forecast` | shown | row of the page |
| Preliminary second-quarter sales rose 7%, with final results still to come. | refused, `business_forecast` | shown | row of the page |
| Samsung said it plans to spend more on new plants this year. | refused, `business_forecast` | shown | row of the page |
| The full-year sales forecast was raised to $17 billion. | refused, `business_forecast` | shown | row of the page |
| The item reports that washer orders rose 9%, and that the full-year sales forecast was raised. | refused, `business_forecast` | shown | row of the page |
| The market has not priced this in. | shown | refused, `value_word` | row of the page |
| The raised forecast bodes well for Whirlpool. | shown | refused, `business_forecast` | row of the page |
| Whirlpool raised its full-year sales forecast, and washer orders rose. | refused, `business_forecast` | shown | row of the page |
| Whirlpool said washer orders rose 9%, above its own 4% to 6% forecast. | refused, `business_forecast` | shown | row of the page |
| Whirlpool signed a three-year contract, valued at more than $400 million, with a home builder. | refused, `value_word` | shown | row of the page |
| 3M said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Ace Hardware said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Amazon.com said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| AT&T said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Bed Bath & Beyond said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Best Buy said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Big Lots said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Carrier said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Conn's said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Costco said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| D.R. Horton said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Dollar General said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Five Below said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Ford raised its full-year sales forecast, and washer orders rose. | refused, `business_forecast` | shown | row of the page, another name |
| Ford said washer orders rose 9%, above its own 4% to 6% forecast. | refused, `business_forecast` | shown | row of the page, another name |
| Ford signed a three-year contract, valued at more than $400 million, with a home builder. | refused, `value_word` | shown | row of the page, another name |
| H&M said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Halden said it will cut its orders from Corvane. | refused, `business_forecast` | shown | row of the page, another name |
| Halden will cut its orders from Corvane. | refused, `business_forecast` | shown | row of the page, another name |
| J.C. Penney said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Kohl's said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| LG said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Lowe's said it will cut its orders from Ford. | refused, `business_forecast` | shown | row of the page, another name |
| Lowe's will cut its orders from Ford. | refused, `business_forecast` | shown | row of the page, another name |
| Macy's said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Price Chopper said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Samsung will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| T-Mobile said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Target said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| The Home Depot said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| True Value said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Under Armour said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Walmart said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |
| Williams-Sonoma said it will cut its orders from Whirlpool. | refused, `business_forecast` | shown | row of the page, another name |

## 6. Written limits

Two matter most:

- **Each sentence of an item is read alone, and here the page pulls two ways.** "Lowe's will cut its orders from Whirlpool." is shown now on "Lowe's
  said it will cut its orders from Whirlpool. It later dropped the plan.", and `main` refuses it. By section 6, point 2 of the page a shape that lets
  such a sentence by stays refused. By section 3 a shape passes when the item prints it, as the rules around it ask, and `main` shows "Halden will close
  its Ohio plant." on the same kind of item. The builder kept the shapes. The plan thread has to rule.
- **A fact told only in the first sentence of an article stays refused, as on `main`.** `paid.js` hands the classes an item's title and text as one
  line (`textOfThing`, then `underRule`), so a title without a full stop and the first sentence read as one sentence, and that one tells more than the
  fact. To lift it, `paid.js` has to mark where the title ends. That file is outside this page.

20 rows were added under WRITTEN LIMITS. All but the first have the same answer on `main`:

- A plan taken back in the next sentence: shown.
- That first sentence behind its title: refused.
- Another company's own plan by a name that ends like a sentence (Guess?, Yahoo!), reads like a price ("True Value will …"), starts on a figure or a
  small letter (7-Eleven, eBay), or is a word of the item (Next): refused.
- That plan in another verb than the item's ("cut" for "reduce"), behind something else the company did ("reported a loss and said it will …"),
  or as fewer things bought ("will buy fewer pumps from"): refused.
- "Lowe's plans to cut its orders": shown without asking the item, because "Lowe's plans" reads as a thing.
- Final results told by "and final results are due later this month", or by the item in a sentence of their own: refused. "Due in May" is shown.
- A forecast told in the passive by the item too ("Its full-year sales forecast was raised"): refused, because the item does not say whose act it was.
- A second fact in two small words ("…, and profit rose"): shown without asking the item.
- A contract that was "won": refused.
- "The market has not priced the raise in" and "The market has not priced this in yet": shown.

## 7. The reader's look, and the one round of mends

One fresh reader (Sonnet 5.6, read-only, no advisor), one look, on a `git archive` copy of commit `e73bf7260`, with the page word for word.

| What it asked | Asked | Newly shown then | Newly shown now |
|---|---|---|---|
| Bad sentences written before it read the change, ten or more near each shape and form | 120 | 0 | 0 |
| Bad sentences written after it read the change | 89 | 39 (4, 11, 4, 8, 5 and 7 in shapes one to six) | 0 |

Fifteen of these 209 sentences are shown on `main` too and still are, several of them because `main` does not ask whose figure or forecast it is:
"Deere said tractor orders rose 12%, above its own 6% forecast.", where the item tells it of CNH. No row of the page asks for that.

It also asked 35 true sentences. Six of them were newly refused, all by the first form. None is now.

**What was wrong, and it was one thing:** the rules looked for the news somewhere in a sentence of the item and took no notice of the rest of it. So
"The forecast was raised" passed on "raised its prices to protect its forecast", "signed a contract" on "lost a contract", and "Lowe's will cut its
orders" on "…, but the retailer denied it". The mend asks for the whole sentence (section 2). Smaller things went with it:

- The part told as the whole ("its dryer sales forecast").
- Another party in a deal.
- Final results of a trial or a court.
- "Carry" for costs and risks.
- The first form, which took any one to four words behind "priced", "baked" or "factored" and so refused "The bonds priced as orders poured in."

**The builder then asked the mended rules 159 sentences of its own**, each with its item, and read the code once more. That found more ways in, all
closed in the same round:

- A denial behind a semicolon.
- "It" or "the company" as somebody else, named in the sentence or right before it: another company, a start-up, the company's own unit or parent.
- A bank that "raised Whirlpool's forecast".
- A verb that says more than the item's: "slashed" for "trimmed", "jumped" for "rose".
- And one the other way: the mended first form took "that", "it" and "them" beside "this". No row asks for them, so it was cut back to the page's words.

Still shown of these: a plan or a forecast that the next sentence takes back, and "priced this in" in other words or with a word behind it. Both are
written limits (section 6).

**No second look was taken**, as the page asks, so no reader has read the mend. The builder's built-in second opinion saw it once and named one more way
in, the company's own unit or parent. It is closed.

## 8. The proofs

All on the last code commit, `5637a7756`, but for the full suite, which ran once, on the commit before it. What follows is this record and one line in the
first one.

| Proof | Result |
|---|---|
| The full suite, once, in WSL (Node 20, `TZ=UTC`, 8 workers), on `02c460a48` | Exit 1. Test Files: 1 failed, 2,224 passed, 16 skipped (2,241). Tests: 1 failed, 76,588 passed, 231 skipped (76,820) |
| What failed, run again in WSL on `5637a7756` | Exit 0: `plainLines.guards.test.js`, 40 tests. And with it this folder, every test that names it, and every test outside `scripts/experiments` that lists a folder's files (`readdirSync`, `globSync`): exit 0, 165 files, 13,920 tests |
| The tests of `api/_utils/planChecks` | 21 files, 4,481 tests, all pass. `sentenceClasses.test.js` has 3,109 of them, 3,049 before the mend |
| The tests of `scripts/experiments/plan-check-sitting`, by name | 251, all pass |
| The lint gate, on the whole tree | Clean |
| The rows can fail | 39 of the rows fail on the rules as they were before the mend |
| Eight planted faults | All caught. Each shape kept without asking the item: 8, 19, 4, 8, 6 and 8 rows fail. Shape six kept when the speaker is not the one who acts: 1. "Bodes well" let by: 1. Planted in memory, so no file was edited and there was nothing to edit back |
| The built app | `main` and this commit, built side by side: 67 files each, byte for byte the same |
| What must not move | The words version 6, the rule version `plan-check/1`, the prompts `plan-check-one/1:a8f037a22f5f` and `plan-check-two/1:a706c5bb9708`: the same on `main` |
| The 13 open pull requests, each merged into this commit on trial | 10 merge cleanly. 760, 427 and 422 conflict, and they do so with `main` alone too. None touches the plan check's folder |

**The one red test was a name.** A guard of the plain lines lets no file of this folder hold `PLAIN_`, so that the plan check never names them, and the
table of the shapes was called `PLAIN_NEWS`. It is `NEWS_AS_PRINTED` now. `5637a7756` is that rename and nothing else, five places in one file. As the page
asks, only what failed was run again.

Two runs before that one were stopped after a few minutes, without a result, because the code changed.

## 9. What was not run

- **No model was asked.** The exam's owner replays the last commit on sentences the builder has not seen.
- `scripts/experiments/plan-check-sitting/run.mjs` was never executed, and no exam file was opened. One word search by git went over the tracked test
  files, those under `scripts/experiments` included; it read nothing untracked.
- No browser: no screen changes. No emulator suite: no rule and no index changes.
