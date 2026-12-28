# Beta task 3.2, the check on a followed plan: the answer's own ending is dropped from the sentence (build and review record)

Date: 27 Dec 2026, US Central. Branch `claude/plan-check-tail-trim`, cut from `main` at `a18336d37` (pull request 1246 merged).
The brief: "Plan check: drop the answer's own ending from the sentence (small round)", 27 Dec 2026, 3:26 PM Central, with
additions at 3:28 PM and 3:42 PM (points 11 and 12). The record before this one is `20261225_PLAN_CHECK_SENTENCE_FIXES.md`.

**No paid call was made** and the build cost $0. Nothing is switched on, nothing was deployed, no request went to the live site
or a preview, the live database was neither read nor written, and no secret was read. The builder opened no exam file and no
print. Every sentence in this record and in the tests is made up.

## 1. The verdict first

| Point of the brief | Result |
|---|---|
| 1. What is dropped | Done. An ending made only of `)` `]` `}` `"` `'`, backticks, spaces, tabs and line breaks |
| 2. What is never dropped | Done. Anything else in the tail: refused as `stray_tail:other` |
| 3. Every other rule judges the trimmed sentence | Done |
| 4. It is counted | Done. `tail_dropped`, with `closers`, `backticks` or `line_break_then_closers` |
| 5. The trimmed sentence is what is stored and shown | Done |
| 6. A line break with more after it | Refused, as `line_break_then_word` or `line_break_then_other` |
| 7. Prompts, schemas, the answer's shape | Unchanged. A test pins the four hashes (section 6) |
| 8. The words version | 5 |
| 9. The chat-only file | Done. The raw sentence is written there and nowhere else. What `planChecks` stores did not have to change for it |
| 10. The pack table | Done, with both packs. No pack is the default |
| 11. Capital words | Done inside `api/_utils/planChecks/`. `api/_utils/sharedResearch/` is not edited |
| 12. More short forms | Done, class by class (section 4) |
| Full suite, once, on Linux (WSL, Node 20, `TZ=UTC`, 8 workers), after the last code edit | Exit 0. Test Files: 2,085 passed and 16 skipped, of 2,101. Tests: 58,736 passed and 231 skipped |
| The dry run | 36 of 36 checks held, exit 0 |
| Lint gate, whole tree | Exit 0 |
| Planted bugs | 69 planted, 69 caught, at least one for each point |
| Review | One fresh reader: no blocker, two to fix, four notes. The builder's own second look found two more holes, both fixed (section 5) |

## 2. Made-up tails, and what happens to each

The sentence in front is "Deere dealers said farms cancelled orders", unless the row shows another. A backtick is written as
"backtick", and an unseen character by its code.

| What the model wrote | Before this round | Now |
|---|---|---|
| `….` | kept | kept, nothing dropped |
| `….}` | refused, `stray_tail:closers` | kept, `closers` dropped |
| `…."}` | refused, `stray_tail:closers` | kept, `closers` dropped |
| `….]` | refused, `stray_tail:closers` | kept, `closers` dropped |
| `….]}` and three backticks | refused, `stray_tail:backticks` | kept, `backticks` dropped |
| `….` a tab, `}` | refused, `invisible_character:tab` | kept, `closers` dropped |
| `….\n}` | refused, `invisible_character:line_break` | kept, `line_break_then_closers` dropped |
| `….\r\n"}` | refused, `invisible_character:line_break` | kept, `line_break_then_closers` dropped |
| `…"}` with no full stop | refused, `stray_tail:closers` | kept, `closers` dropped |
| `Dealers said "farms cancelled orders."}` | refused, `stray_tail:closers` | kept, `}` dropped, the quote whole |
| `… (many of them)"}` | refused, `stray_tail:closers` | kept, `"}` dropped, the bracket whole |
| `…."}x` | refused, `stray_tail:other` | the same |
| `….}1` | refused, `stray_tail:other` | the same |
| `….` three backticks, `json` | refused, `stray_tail:backticks` | refused, `stray_tail:other` |
| `…", "item": 1}` | refused, `stray_tail:other` | the same |
| `….{}` | refused, `stray_tail:closers` | refused, `stray_tail:other` |
| `….”}` with a curly quote mark | refused, `stray_tail:closers` | refused, `stray_tail:other` |
| `….}` and a no-break space (U+00A0) | refused, `stray_tail:closers` | refused, `stray_tail:other` |
| `….` a zero-width space (U+200B), `}` | refused, `invisible_character:other` | the same |
| `….\nMore of it.` | refused, `invisible_character:line_break` | refused, `invisible_character:line_break_then_word` |
| `….\n"} more` | refused, `invisible_character:line_break` | refused, `invisible_character:line_break_then_other` |
| `Dealers cut orders by 65"}` | refused, `stray_tail:closers` | refused, `stray_tail:other` (choice 1) |
| `"}` alone | refused, `stray_tail:closers` | refused, `stray_tail:other` |
| `You should sell your Deere shares now."}` | refused, `stray_tail:closers` | trimmed, then refused, `forbidden` |
| `Deere shares will fall."}` | refused, `stray_tail:closers` | trimmed, then refused, `forecast` |
| `Farms cancelled 47 orders."}`, with no 47 in the item | refused, `stray_tail:closers` | trimmed, then refused, `unsupported_number` |
| `…. Deere did not comment."}` | refused, `stray_tail:closers` | trimmed, then refused, `more_than_one_sentence` |

## 3. Choices the builder made

1. **Inches and an owner's mark.** When no full stop stands before the ending, a `"` right after a figure of any kind may be
   inches (`65"`, `6½"`) and a `'` right after a word may be an owner's mark (`the farmers'`). Such an ending is not dropped. **This is
   narrower than the letter of point 1**, and it costs some good sentences: `…in 2026"}` with no full stop is refused. With a
   full stop (`…in 2026."}`) it is trimmed.
2. **An ending asks for a word before it.** `"}` alone is refused, not trimmed to nothing.
3. **A line break or a tab alone** behind the sentence is an ending too, and is counted. Plain spaces alone are taken off
   as before and not counted. A no-break space alone behind the sentence is taken off as before.
4. **Every refused tail is now `stray_tail:other`.** A tail of only closing marks is no longer refused, so the other two
   categories went from the refusals.
5. **Two closing marks that were both opened inside** (`"farms (some of them.)"`) stay refused, as before.
6. **A trimmed sentence that is then refused** is recorded by the length and the hash of the trimmed sentence.
7. **The plan's own name also counts without its legal form** ("HP" for "HP Inc"), as headlines write it.
8. **A name is a word of its own.** "$3M" and "13M" are not the company 3M, and "HP-B" is not HP.
9. **The word rules and the date rule still read the name.** A sentence that was refused and holds the plan's name is read
   once more with the name set aside. Then the word rules read it with the name in it, as written and without the full stops
   that end nothing, and so does the date rule. So a name hides no advice, forecast or date that these rules
   would see without it. (A name that itself holds a date word passes. None on the directory does.)
10. **A share class counts as its stock's symbol,** however it is written. Of "MOG/B" the shared rule reads only "MOG", which
   is on no list by itself; it is refused because "MOG-A" and "MOG-B" are on the directory.
11. **Raw sentences in `for-chat.md`** show an unseen character by its code, so a no-break space can be told from a space.

Written limits:

- A code of another stock that is **not** on the research directory passes when the item prints it (point 11a, as ruled).
- BNY is a symbol on the directory, so it passes only when the plan's own name writes it. "HP" and "KLA" pass on a plan
  whose name holds them.
- On a plan about 3M, the figure "3M" passes as the name.
- "Yum!" alone is not the name a plan writes ("Yum! Brands"), so it still ends a sentence.
- A second sentence right after a company name that ends in a full stop, or right after a listed short form, is not caught as
  a second sentence. Its words are still read by every word rule.
- An owner's mark right behind an abbreviation's full stop ("the U.S.'") is dropped, and so is a `"` that was meant to close a
  French opening quote mark ("«weak."). The words stay whole.
- "NewMarket shares will fall." and "Sprouts Farmers Market shares will fall." are kept. `main` keeps them too: the shared
  forecast rule takes "Market shares" for a market share. It lives in `api/_utils/sharedResearch/`, which this round does not
  touch.
- The runner names its counts page by the day, so it refuses a second sitting on the same Central day. A sitting on
  30 Dec is not affected.

## 4. The short forms whose full stop ends nothing

| Class | The list |
|---|---|
| The first 18 (brief of 25 Dec) | U.S., U.K., E.U., Inc., Corp., Co., Ltd., vs., No., St., Mr., Ms., Mrs., Dr., Jr., Sr., e.g., i.e. |
| Months | Jan., Feb., Mar., Apr., Jun., Jul., Aug., Sep., Sept., Oct., Nov., Dec. |
| States | Ala., Ariz., Ark., Calif., Colo., Conn., Del., Fla., Ga., Ill., Ind., Kan., Ky., La., Md., Mass., Mich., Minn., Miss., Mo., Mont., Neb., Nev., Okla., Ore., Pa., Tenn., Tex., Vt., Va., Wash., Wis., Wyo. |
| Companies and offices | Bros., Cos., Hldgs., Grp., Intl., Mfg., Assn., Assoc., Dept., Div., Govt., Natl., Univ. |
| Titles before a name | Gov., Sen., Rep., Prof., Sens., Reps., Gen., Lt., Rev., Hon., Messrs. |
| Amounts | approx., Approx. |

May has no short form. States written as a chain of capitals ("N.Y.", "D.C.") need no entry: a single capital letter already
ends nothing.

## 5. The review

One fresh reader, Sonnet 5.6, read-only, on a `git archive` copy of commit `16b43daa1`, with a file list, the rule word for
word and the brief's three lenses. Its brief barred the built-in advisor, named the exam files not to open, and barred any
folder-wide compare, search or copy over `scripts/experiments`. It graded nothing as a blocker, and found no way for a raw
sentence to reach anything but `for-chat.md`. Of its 38,880 made-up inputs, 19,227 were kept, and none had lost a letter, a
digit or any character that is not an ending's.

| Finding | Its grade | Checked | What was done |
|---|---|---|---|
| R1: the inches of a fraction or of a full-width figure were dropped (`6½"`) | Should fix | CONFIRMED | Fixed: a figure of any kind |
| R2: with the name set aside, a second sentence right after "First BanCorp." is not seen | Should fix | CONFIRMED | Left. The brief says the name passes "whatever marks it holds", a full stop among them. The words after it are still read: 16 phrases, advice and forecasts among them, get the same answer after such a name as they get alone. "First BanCorp." is the one plain name on the directory that ends in a full stop no short form explains; 16 more end in a legal form ("N.V.", "S.A.", "L.P."). A written limit |
| R3: with the name set aside, a date made with the name ("Next week", on a plan about "Next plc") was not seen | Note | CONFIRMED | Fixed: the date rule reads the name too. No name on the directory holds a date word |
| R4: "the U.S.'" loses its owner's mark | Note | CONFIRMED | Left: point 1 says drop it. A written limit |
| R5: a French opening quote mark loses a plain closing one | Note | CONFIRMED | Left, the same |
| R6: the page counted reasons, not sentences, for "trimmed, then refused" | Note | CONFIRMED | Fixed: the page and `counts.json` now also say how many sentences |

Then the builder asked the built-in advisor, which only the builder may use. It named two checks that were missing, and
both found a hole in point 11. Both are fixed, with a test and planted bugs of their own:

- **A forecast the name and an abbreviation make together.** On a plan whose name ends in "American Depositary Shares", "… Shares
  in the U.S. will fall." was refused on `main` and kept here. Now, of 47,472 such sentences with every name on the directory,
  none that a word rule refused on `main` is kept.
- **Another stock's share class with a slash.** "BF/A" and "MOG/B" passed when the item printed them. Now 20,265 sentences with
  every other stock's symbol, each printed in the item, get the same answer as on `main`.

**No fresh reader read the fixes** (commits `9ea8ede55` and `75729628e`). The builder ran the reader's own six scripts and last
round's again on the final code, and nothing new came up.

Seen on the way and left alone: the shared word rules do not catch every piece of advice or forecast ("Investors in the U.S.
should buy Alcoa now." is kept, on `main` too). They live in the shared folder, which the plan thread has already listed.

## 6. The hashes, before and after

| | Before | After |
|---|---|---|
| Prompt one | `plan-check-one/1:a8f037a22f5f` | the same |
| Prompt two | `plan-check-two/1:a706c5bb9708` | the same |
| Schema one, first twelve | `8e52cdf7e6a7` | the same |
| Schema two, first twelve | `f53d0f040866` | the same |
| The words version | 4 | 5 |

`api/_utils/planChecks/replay.js` is unchanged.

## 7. The proofs

The final code is commit `aa378f978`. The one commit after it adds only this record.

- **The tests of the two folders:** `api/_utils/planChecks`, 20 files, 1,369 tests, all green. `sitting.test.js`, 251, all green.
- **Planted bugs.** 69, each planted once, alone, in a copy, and taken out again by writing the file back. Point 1, 6; point 2, 8;
  point 3, 2; point 4, 10; point 5, 3; point 6, 2; point 7, 3; point 8, 1; point 9, 7; point 10, 4; point 11, 19; point 12, 4.
  68 were caught at once. One survived: nothing tested that advice right after "First BanCorp." is refused. The code was
  right. A test was added, and the bug is now caught. (An earlier one, for point 7, was no bug at all: it built the same
  schema. Two real ones took its place.)
- **Against `main`, on made-up sentences:** of 36,652, every one `main` keeps is kept with the same text, and every one newly kept
  is the sentence as written with nothing but an ending missing.
- **Every company name on the two lists** (2,469): before point 11, 449 failed at least one of five plain sentences on a plan of
  their own. Now none does. In ten bad sentences each (44,310 tries), only the two of section 3 are kept, on `main` too.
- **Last round's 579 ordinary sentences:** the same as last round.
- **The tests that walk the repository, and this change's own, on Linux:** 157 files, 10,221 tests passed, before the full suite.
- **No pinned test outside the two folders turned red** because of the words version.
- **Trial merges with eight open branches:** no conflict with seven. `claude/mandate-flip2-rollover-live` conflicts in
  `src/config/flagPinGuard.test.js`, a file this round does not touch.
- **The full suite's own lines:**

```
exit 0
node v20.20.2  TZ=UTC  head aa378f9784a2c2183407253d997183553671f923  started 23:19:47Z
 Test Files  2085 passed | 16 skipped (2101)
      Tests  58736 passed | 231 skipped (58967)
finished 23:31:48Z
```

## 8. What was not run

- **No model was asked**, so nobody yet knows how many of Sonnet's sentences are kept now. The next paid run is the exam
  owner's fresh sealed pack, on the founder's typed go.
- The fresh pack was not seen. Its figures in the table are the ones the brief gives. The dry run proves that a file with the
  right name and other bytes is refused.
- The database-rules suite was not run: no rule and no store changed.
