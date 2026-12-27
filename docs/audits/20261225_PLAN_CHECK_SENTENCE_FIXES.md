# Beta task 3.2, the check on a followed plan: the round after the Gate B sitting (build and review record)

Date: 25 Dec 2026, brought up to date on 27 Dec 2026, US Central. Branch `claude/plan-check-sentence-fixes`, cut from `main`
at `8fa0b7b33`; `main` at `9cd305694` was merged in on 27 Dec. The brief: "The
check on a followed plan (task 3.2): the round after the Gate B sitting", 25 Dec 2026, 3:17 PM Central. The records before
this one are the task's eight pages under `docs/audits/` (`20261223_PLAN_CHECK_*`, `20261224_PLAN_CHECK_*`).

**The build made no paid call** and cost $0. The rerun of 27 Dec 2026 cost $0.2509 (section 9). Nothing is switched on, nothing
was deployed, the build sent no request to the live site or a preview, it neither read nor wrote the live database, and it
read no secret. The builder opened neither the exam's cases file nor a print.

## 1. The verdict first

| Section of the brief | Result |
|---|---|
| 1. The stray tail | Traced: our reading adds nothing, so the model writes it inside the field (section 2). A sentence with anything after its end is refused as `stray_tail` |
| 2. Abbreviations | Done, with the brief's 18 and a single capital letter |
| 3. A report's line is code's | Done: `report_line_is_codes`, counted apart |
| 4. A category for each refusal | Done, from closed lists. Not sent to a player |
| 5. A fund's own split | Done, to the records' version, which differs from the brief's paragraph in two ways (section 3) |
| 6. What the check read | Done. The one test outside the two folders that it turned red was put right on 27 Dec, on the plan thread's yes (section 6) |
| 7. The cases file | **Not in this worktree**, so not committed. It was not looked for elsewhere. The plan thread ruled on 27 Dec that it stays uncommitted |
| 8. Prompts and schemas | Unchanged: the four hashes are the same before and after (section 7). `PLAN_CHECK_WORDS_VERSION` is 4. `replay.js` is unchanged |
| The dry run | 30 of 30 checks held, exit 0, on the final code |
| Lint gate, whole tree | Exit 0, no warning |
| Planted bugs on the final code | 75 planted, 75 caught, 0 survived, 0 crashed |
| Full suite, once, on Linux (WSL, Node 20, `TZ=UTC`, 8 workers) | **Exit 1, on the one row of section 6, since put right.** Test Files: 1 failed, 2,073 passed and 16 skipped, of 2,090. Tests: 1 failed, 57,820 passed and 231 skipped |
| Rules suite on the emulator | Exit 0. Test Files: 66 passed, of 66 |
| Review | Five fresh readers. They found that an abbreviation could hide a forecast, and that a tail made of words was kept: both fixed. No player's route sends a category or a removed sentence (section 5) |
| The rerun | Finished on 27 Dec 2026: 3 of 3 passes, 122 calls, $0.2509 of the $5.00 cap (section 9) |

## 2. Where the tail came from

Followed with made-up vendor replies, from the reply to the check on the sentence (`sentence.test.js`, first group):

- The vendor's text is joined and parsed whole. A reply in one block or in two arrives letter for letter.
- Characters **after** the answer make the whole answer unreadable (`unparseable_output`). They can never become part of a
  sentence.
- Characters **inside** the sentence's own field are read exactly as sent.

So our code neither adds the tail nor keeps one that stood outside the field. **By elimination, the model writes it inside
the field.** The made-up replies prove our side only; they cannot show what the model does. Before this round the check
kept all four kinds the exam's owner saw. Now all four are refused, and code's line is shown.

**The call that was cut off.** The record already said it: `paid[].failed` is `output_cut_off`, and the gap says why. No
field was added; a test now holds it from the vendor's reply to the record.

## 3. A fund's own split: what the records say, and the difference

Answer 1, in the records' words: "A fund's own split: yes, withhold. Across a fund's own split the check never restates the
fund's side and never shows a move for it. It says the move is not known for that stretch. This replaces the earlier
'restate on an exact ratio' for a fund."

| | The brief's paragraph | The records' version, which was built |
|---|---|---|
| When | Only when the closes are not restated by an exact ratio | On any split of the fund's own, an exact ratio included |
| What | The move is withheld | That fund's side is withheld. The stock's own move stands, and is still handed to the model |

- The codes on the record are `fund_own_split`, and `fund_split_unknown` for a day whose split answer was never recorded
  (the builder's choice: it is what the check already does for the stock).
- The stretch is the days after its first day, up to and including the night. The splits come from what was already read.
- No line a player reads says "not known": no such line was ever approved. It is on the record and on the update's own data.

The plan thread accepted this version as built on 27 Dec 2026.

## 4. Choices the builder made

The plan thread accepted all six on 27 Dec 2026, with the written limits below as they stand.

1. **A report's line** is the founder's approved line for a report, not the two-date sentence handed to the model.
2. **The report calendar** counts as read only when it was read for the plan's own stock.
3. **"Fresno, Calif., plant" goes on.** A capital word that is not on the list does not end the sentence when a comma, a
   hyphen or the like and a word follow its full stop, as before this round. "Moline, Ill. plant" is still refused, as
   `more_than_one_sentence:after_short_capital_word`.
4. **An abbreviation asks for an end.** A sentence that has passed an abbreviation must reach an end mark of its own. With
   none, the abbreviation's full stop was the end, and the words after it are a tail.
5. **A field's name with its colon and its value, and a web address, are always tails,** wherever they stand.
6. **The word rules read the sentence twice** (section 5, finding S4B-1).

Good sentences that are now refused (code's line is shown instead): one with an abbreviation in it and no full stop at the
end; one with two closing marks after the full stop, though both were opened; "ASP.NET" and the like; inches right before a
full stop. On the last reader's 579 ordinary company-news sentences, `main` against the final code: 85 that `main` refused
are kept, and 12 that `main` kept are refused. All 12 are malformed ("Calif.,;").

Written limits, each held by a test: a real second sentence right after a listed abbreviation or a single capital letter;
words added to a sentence that has no end mark at all; words that end in an end mark of their own, after an abbreviation or
after a capital word's full stop and a comma ("at Ford., null."); a site's ending stuck to the full stop ("tractors.com").

## 5. The review

Read-only readers on Sonnet 5.6 (the builder ran on Opus 5.6), each on a `git archive` copy with a file list and one
question. Each brief barred the built-in advisor, named the exam files not to open, and barred any folder-wide compare,
search or copy over `scripts/experiments`.

| Reader | Its question | Its answer | Findings |
|---|---|---|---|
| S4A | Can a sentence with anything after its end reach a player? | **Yes** on commit `ebed05c23`. The four kinds seen were held; tails made of words were not | 4 high, 1 medium, 1 low |
| S4B | Can the abbreviation list let through words the other rules would have refused? | **Yes** on the same commit | 1 high, 1 medium |
| S4C | Does any player's route send a category, a removed sentence or a new count? | **No.** The only new thing sent is the four counts of section 6 of the brief | 2 low |
| S4D | Is a fund's move across its own split shown, or a good one withheld? | **No** to both | 2 medium, 1 low |
| S4E | Do the fixes hold, or open a new hole? | No new leak on commit `9f18444a4`, but the fixes **refused ordinary good sentences** | 1 high ("not new and contrived"), 2 medium, 5 low |

| Finding | Grade | Checked | What was done |
|---|---|---|---|
| S4B-1: "Deere shares in the U.S. could fall." was kept. Three of the form's word rules stop at a full stop, so an abbreviation hid a forecast. The old rule refused every such sentence for another reason | High | CONFIRMED | Fixed. The word rules read the sentence once more without the full stops that end nothing. Each pair in the reader's own table now gets the same answer with the abbreviation as with a plain word |
| S4B-2: "10-K.", "P/E." and a degree sign with a letter counted as a single capital letter | Medium | CONFIRMED | Fixed. In the reader's table of 2,856, the new rule keeps 102 that the old one refused; all 102 are the written limit |
| S4A-1: words after an abbreviation at the very end were kept ("in the U.S. null") | High | CONFIRMED | Fixed (choice 4). With an end mark of their own they are a written limit |
| S4A-2: words after a full stop and a comma or a colon were kept ("at Deere., verdict: strained") | High | CONFIRMED | Fixed by choice 4: what follows has to reach an end mark of its own |
| S4A-3: with no full stop, a second field was kept | High | CONFIRMED | Fixed for a field's name and a web address (choice 5). Plain words are a written limit |
| S4A-4: a site's ending stuck to the full stop, and the full stop of another script | High, "contrived" | CONFIRMED | The other script's full stop is fixed. The site's ending is a written limit |
| S4A-5: good sentences refused (inches, "Ph.D.", ".NET") | Medium | CONFIRMED | Left: code's line stands in, and each exception would be a way round the rule |
| S4A-6: a comment said more than the code did | Low | CONFIRMED | True now, with the limits written beside it |
| S4C-1: a comment in `planUpdates/panel.js` says no check writes the block yet | Low | CONFIRMED | Corrected on 27 Dec, on the plan thread's word |
| S4C-2: a comment said a cut list means there were more | Low | CONFIRMED | Fixed: there may have been more |
| S4D-1: a fund's side withheld on a one-day move outside the three moves' stretch left no split code on the record | Medium | CONFIRMED | Fixed |
| S4D-2: the same when the last check held no close of the fund | Medium | CONFIRMED | Fixed |
| S4D-3: a one-day side that is withheld reaches the model as "not stored", not "not known" | Low | CONFIRMED | Left: what the model is handed does not change in this round |
| S4E-1: "The deal is worth $1.5 billion." was refused: the second reading took the point out of the figure | Medium | CONFIRMED | Fixed: a figure keeps its point |
| S4E-2: "in Fresno, Calif., to build tractors" was refused | Medium | CONFIRMED | Fixed (choice 3) |
| S4E-3: a sentence with an abbreviation and no full stop at the end is refused | Low | CONFIRMED | Left: it is choice 4 |
| S4E-4: a quoted word before a colon was a tail | Low | CONFIRMED | Fixed: only with a value after the colon |
| S4E-5: an initial right after a long dash was a second sentence | Low | CONFIRMED | Fixed |
| S4E-6: "shares rose 3.2% after it agreed to double its buyback" was refused as a forecast | Low | CONFIRMED | Fixed with S4E-1 |
| S4E-7: "at Ford., verdict: strained." is kept, as before this round | High, "not new and contrived" | CONFIRMED | A written limit |
| S4E-8: two splits of one fund, one before the stretch and one inside it: only the second is named | Low | REASONED | Left: "practically impossible", in the reader's words |

The last two commits of code (`3cf19aa84`, the fixes of S4E, and `e366bd824`, one reading in place of two) were not read by a
fresh reader. The builder ran the scripts of the readers of the sentence rule again on them: of the 2,856 lines with an
abbreviation, the same 102 are newly kept, and all are the written limit. The plan thread accepted them on that on 27 Dec.

**One blind spot is left, and it is older than this round.** The form's own rules do not see a forecast across a figure's point
("Shares, up 2.5% on 10 markets, will fall."). The rules live in `api/_utils/sharedResearch/`, which also serves the research
form, where an abbreviation hides a forecast too. That folder is outside this round. The plan thread ruled on 27 Dec: not now,
since the research exam rests on those rules, and a change needs the exam owner's replay first.

S4A also saw that the model's **quote** is stored as the model typed it once it matches the item, so an invisible character
inside it stays. That was so before this round and is not in the brief. Nothing was changed.

## 6. The one test outside the two folders: closed

`api/_utils/planUpdates/reader.test.js`, "the whole answer after a first quiet check, with every switch off", pins the
panel's whole answer. The panel already sends the block when an update holds one, and now every new update does. The row
needed one line more:

```
read: { headlines: 0, headlinesCut: false, priceNights: 7, reportCalendar: true },
```

The brief says to stay inside the two folders, so the row was left red on 25 Dec and the question was asked. The plan thread
said yes on 27 Dec. The line, and the comment of finding S4C-1, went in as `0ccb47737`, and nothing else outside the two folders
was changed. Then `main` was merged in without a conflict (`9a745685f`). On that head, on Linux:

- 210 test files (the touched ones, those `main` had changed, and every test that walks the repository): 209 passed. One,
  `src/config/backingBetaFlags.test.js`, ran into its limit of 5 seconds on a busy machine and passed alone, 13 of 13.
- The five database-rules files that concern the check or that `main` added: 5 of 5 passed.
- The dry run, 30 of 30. The lint gate on `api/_utils` and the sitting's folder, exit 0.

The full suite was not run again, on the plan thread's word.

## 7. The hashes, before and after

| | Before | After |
|---|---|---|
| Prompt one | `plan-check-one/1:a8f037a22f5f` | the same |
| Prompt two | `plan-check-two/1:a706c5bb9708` | the same |
| Schema one, first twelve | `8e52cdf7e6a7` | the same |
| Schema two, first twelve | `f53d0f040866` | the same |

## 8. The proofs

- **Red before the change.** The final tests on the old code (commit `8fa0b7b33`): 230 of 1,421 rows red, with rows red for
  each of sections 1 to 6. The row for the cut-off call was green there: the old code was right already.
- **Planted bugs.** Each planted once, alone, on the final code (`e366bd824`), in a copy, and taken out again: section 1, 15;
  section 2, 16; section 3, 4; section 4, 11; section 5, 21; section 6, 8. On earlier commits five survived: four got
  a row of their own, and the fifth showed a piece of code that made no difference, which was taken out.
- **The built site.** Built at `8fa0b7b33` and at `e366bd824`: 129 files each, the same names and the same bytes.
- **The full suite's own lines:**

```
exit 1
node v20.20.2  TZ=UTC  head e366bd824706db111a1ae6af0be723182e7652cb  started 23:46:55Z
 Test Files  1 failed | 2073 passed | 16 skipped (2090)
      Tests  1 failed | 57820 passed | 231 skipped (58052)
 FAIL  api/_utils/planUpdates/reader.test.js > one plan's panel, from what the real job stored > the whole answer after a first quiet check, with every switch off
finished 23:56:28Z
```

It ran on the check's final code. No file under `api/_utils/planChecks/` or in the sitting's folder changed after it.

## 9. The rerun: done

It is a diagnosis, not a blind exam. It ran on head `9a745685f` on 27 Dec 2026, from 3:08 to 3:11 PM Central, and finished: 3 of 3
passes, every case on each, 122 calls, $0.2509 of the $5.00 cap. No call failed or was cut off. The runner's own page:
`20261227_PLAN_CHECK_GATE_B_SITTING_COUNTS.md`.

| The model's own sentence | Judged | Kept | Replaced by code | Replaced, by reason | Passed, not shown | On a report: code's |
|---|---|---|---|---|---|---|
| `claude-sonnet-5-5`, two passes | 25 | 3 | 18 | `stray_tail:closers` 12, `stray_tail:backticks` 2, `stray_tail:other` 1, `invisible_character:line_break` 3 | 4 | 4 |
| `claude-haiku-5-5`, one pass | 13 | 6 | 2 | `stray_tail:closers` 1, `unsupported_number` 1 | 5 | 2 |

- No sentence was refused as `more_than_one_sentence` or as `names_a_date`, the two reasons sections 2 and 3 of the brief are about.
- On Sonnet, every one of the 18 refusals is a tail or a line break. No refusal there is for the sentence's words.
- `stray_tail:other` is mixed: it also holds a good sentence with an abbreviation in it and no full stop at its end. The counts do
  not say which kind the one is.

These are counts. Nothing was graded, and the print was not opened. What follows from them is the plan thread's and the exam
owner's: whether a tail may be cut off and the rest kept, and whether a cut-off call gets a second try. A blind read of these
changes comes later, on a fresh sealed pack.
