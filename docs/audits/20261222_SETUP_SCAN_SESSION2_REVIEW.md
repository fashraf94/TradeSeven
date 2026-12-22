# Beta task 5.2, setups across the whole list: session 2's review record (BUILD_RULES §2)

Date: Tuesday 22 Dec 2026, US Central. Branch `claude/setup-scan-measure`. The build record is
`docs/audits/20261222_SETUP_SCAN_SESSION2_BUILD.md`. **All of this review was done before the live read.**

## How the review ran

The build was written by Opus 5.6. Every reviewer was a fresh session on a different model (Sonnet), on its own full copy of the
commit, briefed with this session's go, the build prompt, session 1's go, Astra's answers and the accepted Phase 0 report word for
word. The second pass also had the first four reports word for word, and the old copy to compare with.

| Pass | Commit | What it read for | Found |
|---|---|---|---|
| A, the live read | `ad856c93b` | The reader, the pin, the local file, a read that breaks off | 9 |
| B, the stages | `ad856c93b` | Stage A against the live plan night by night, the fence, parallel runs | 4 |
| C, the numbers | `ad856c93b` | 104 figures recounted its own way on made-up markets, none different; the ranges; the tables | 14 |
| D, the letter | `ad856c93b` | The go line by line; the parity count | 8 |
| E, second pass on A and D | `5904a0d6d` | Each finding and each fix; the one live read driven end to end on made-up data | 4 new |
| F, second pass on B and C | `5904a0d6d` | Each finding and each fix; the new code, recounted its own way with no difference | 11 new |
| F again, the last fixes | `d6fea0bed` | Its own eleven findings and E's four, and everything changed since | 4 new |
| H, after the run | `b6caf35f7` | Every number and sentence of the report, recounted from the files with its own code | 13 |
| I, after the run | `b6caf35f7` | The code changed since `d6fea0bed`, and what the run had made untrue in the two records | 10 |

**In all: 73 separate findings, 2 serious, 17 moderate, 32 minor and 22 notes** (77 as reported; four were found twice). 68 are fixed, one is
fixed in part (A9), and four are kept as they are, each with why (A6, A7, I6 and I9). 50 came before the live read and 23 after the run.

**The serious one was in the parity count.** The database gives back a record's fields in its own order. The count compared them in the
order they came, so every one of the 5,472 records would have read as different. It would have been wrong on paper and not in the
read: it is worked out afterwards, on this machine.

**Nothing any pass found would have made the one live read fail or save too little.** Two weaknesses in it were closed all the same: a
write that takes only part of its text, and a file taken as finished without being read back.

## The findings, and what was done

"Fixed" means a test row now holds it, unless said. "Kept" means the code stands, with why.

### A, the live read

| Id | Grade | Finding | Done |
|---|---|---|---|
| A1 | SERIOUS | The parity count compared facts in the order they came back | Fixed: compared by name. The made-up database now returns fields in its own order, as the real one does |
| A2 | MODERATE | One write may take only part of a text, and its answer was not looked at | Fixed: every write is finished, and the file is read back whole before it gets its name |
| A3 | MODERATE | The "no write" row looked at the reader and not at the command that holds the database | Fixed: the command's four lines that name the database are pinned exactly |
| A4 | MINOR | "No document is ever read twice" was not true of the batch on its way when a read breaks | Fixed: said in the code, in the plan and at the run stop; at most 100 |
| A5 | MINOR | Finishing a broken read did not check that the plan was the same | Fixed: the fields and a hash of the ids are compared |
| A6 | NOTE | One guard edit changes lines and does not only add | Kept, and told to the founder: an empty list has no line to add to (build record §5) |
| A7 | NOTE | The pin does not look at two dated lists inside the night documents | Kept: nothing reads a date from them |
| A8 | NOTE | "A field that was not read throws" holds for fields asked for by name | Fixed in words |
| A9 | NOTE | "Read once" holds for one folder; the run did not check which plan its file was of | Fixed for the run, which refuses another plan's file. The folder: kept, the command prints it |

### B, the stages

| Id | Grade | Finding | Done |
|---|---|---|---|
| B1 | MINOR | The parallel row never split the stocks unevenly, as 2,469 over 8 will | Fixed |
| B2 | MINOR | No row made a process of its own fail | Fixed |
| B3 | MINOR | "The same bytes whatever `--processes`" was not true of the manifest | Fixed: the number of processes is not in it |
| B4 | NOTE | A parity read that broke off was passed over in silence | Fixed: said by name, and `--again` counts it from the same rows |

B also drove session 1's plan night by night, as the live job will, against the measurement: 1,908 rows byte for byte the same,
160 cases with the same independence marks, 49 endings equal. It cut the market at three dates and no earlier row moved.

### C, the numbers

| Id | Grade | Finding | Done |
|---|---|---|---|
| C1 | MODERATE | Whole blocks alone hardly ever draw the first and last nights | Fixed: a block may begin before the first session or run past the last. Every session is equally likely, and a row holds it |
| C2 | MODERATE | The tables did not say what a range is | Fixed: said in one paragraph, with the 8.8 blocks' worth of nights |
| C3 | MODERATE | "Every finished case" left out time limits with no sale price | Fixed: each line says which cases it is of |
| C4 | MODERATE | A case that closed below its stop and then broke was invisible | Fixed: counted on its own line |
| C5 | MINOR | The close-check sentence did not add up | Fixed: the breakouts, which have no levels, are said apart |
| C6 | MINOR | A wrong label on missing sale prices | Fixed |
| C7 | MINOR | Group rows had no heading | Fixed |
| C8 | MINOR | A number of sessions sat under "Share" | Fixed: its own table |
| C9 | MINOR | Some equalities were not counted as ties | Fixed: the 20-session high, the target and the halfway mark are counted |
| C10 | MINOR | The reasons at the entry price were counted and not printed | Fixed |
| C11 | MINOR | The bridge to the card count did not start from 45,356 | Fixed |
| C12 | MINOR | A signed zero and a "NaN%" could be printed | Fixed |
| C13 | NOTE | D4 and D5 overlap, unsaid | Fixed: said |
| C14 | NOTE | Smaller words | Fixed |

### D, the letter

| Id | Grade | Finding | Done |
|---|---|---|---|
| D1 | SERIOUS | The same as A1 | Fixed with A1 |
| D2 | MODERATE | Cause D3 was called "a dividend"; CTVA's is a spin-off | Fixed: the label, and a count of every such step over the whole list. Whether CTVA goes on the "not trusted" list is the founder's (build record §7) |
| D3 | MODERATE | A cause that could not make a difference could hide one | Fixed: a difference is explained only by a cause that can make it; the rest are named |
| D4 | MINOR | "On purpose" was counted in two ways, and three stocks cannot show in the window | Fixed: one way. The three stocks are said in the build record §7 and go in the report |
| D5 | MINOR | The same as A6 | Kept with A6 |
| D6 | MINOR | Four comments were not true | Fixed |
| D7 | MINOR | Finishing a broken read under the same go was not said | Fixed: the plan says it |
| D8 | NOTE | A record with no entry stopped the count; a stop there lost the summary | Fixed: counted apart; the summary is written first |

### E, the second pass on A and D

It found every finding of A and D real, and every fix holding but for the points here.

| Id | Grade | Finding | Done |
|---|---|---|---|
| E1 | MINOR | No row held that the read itself uses the whole write | Fixed: no other file may name the plain write |
| E2 | MINOR | "The same command asks only for the rest" is not true of a stop the command cannot get past | Fixed: such a stop says to leave the files and look |
| E3 | MINOR | "Ties no stock to a price" was not true: the price steps name a stock and a ratio | Fixed in words: what is named, and why |
| E4 | NOTE | A flagged split would be listed under "the scan reads the fall as a fall", which it does not | Fixed: each step says how many judged nights hold it, none for a flagged one |

It drove the read with the made-up database at full size: five breaks, a torn last line, and a finished file without its name.
Every finish gave the same file as an unbroken read, and none asked again for more than 42 documents.

### F, the second pass on B and C

It found every finding of B and C real. It walked 425 planted closes and 16 planted price steps itself, and its counts were the code's.

| Id | Grade | Finding | Done |
|---|---|---|---|
| F1 | MODERATE | The words about price steps were not true: they are stock-days and not days, some are rises, the cause is a guess, and the number was not what its heading said | Fixed: "times", the cause as usual and not known, and the number as what the vendor multiplied the earlier closes by |
| F2 | MODERATE | "Every time limit, at the due close" left out those whose fund had no price, and the line beside it said none was missing | Fixed: under each table, how many finished cases have no result in it, at each moment, by why |
| F3 | MINOR | "No price on the sale session" was said of a price that is there and cannot be compared | Fixed: "no result at the sale" |
| F4 | MODERATE | Stock-nights stood under headings that say nights | Fixed, with the whole each share is of |
| F5 | MODERATE | The same as E3, and it named steps inside the reserved months | Fixed: a step after 8 Sep is a day with no size |
| F6 | MINOR | `--again` took whatever was in the folder, and left an earlier parity count standing | Fixed: the files must still have the run's own hashes; the earlier count is removed |
| F7 | MINOR | Nine fixes of the first round had no row that would notice their loss, and no row ran the offline command to its end | Fixed: a row for each, and one for the whole command on a small market |
| F8 | MINOR | Seven lines a non-technical reader would trip on | Fixed: the code's names are printed in words |
| F9 | NOTE | The ranges text did not say that blocks at the ends are cut short, or that empty draws are left out | Fixed: both said. That the edge rule is a reading of Astra's wording is in the build record §4 |
| F10 | NOTE | A price step was decided in floating point, the evaluator's in exact decimals | Fixed: exact |
| F11 | NOTE | The run held every stock's bars in memory while it computed | Fixed: they are read when they are needed |

### F again, the last fixes

It found the fixes holding, but for two rows still missing (F7), and that no fix touched what the live read asks for or saves. It
compared the count of price steps with the evaluator's own split check on 1,500 made-up pairs of days, 778 of them exactly at the
line: no difference.

| Id | Grade | Finding | Done |
|---|---|---|---|
| G1 | MINOR | Two tie rows were headed as all setups through 20 Aug, and are those that had an entry price to check | Fixed |
| G2 | MINOR | Two different reasons read as the same one | Fixed: "a session missing from the prices" and "no price at the moment to deal" |
| G3 | NOTE | Loose words in three places | Fixed. The readings table keeps the code's names: later tasks read them |
| G4 | NOTE | "The same command asks only for the rest" could still mislead after an odd failure | Fixed in words: if it fails the same way again, leave the files and ask |

**After this pass** the wording above was changed, a repeated condition was taken out of the parity count (cause D4) and out of the run's
check of its file, and test rows were added. No reviewer had read that commit before the read; I read it after the run.

## Planted bugs

One bug at a time, planted in a throwaway copy, and the measurement's tests run on it.

| Round | On | Planted | Caught | Not caught |
|---|---|---|---|---|
| First | before the review | 110 | 100 | 8, and 2 that did not fit the code. Rows were added; all but one were then caught, and that one changed nothing |
| Second | `d6fea0bed` | 181 | 171 | 10: missing rows, or a condition that repeated another. Rows were added and the repeats removed |
| **Last** | **`cf0a7d8d7`, the final code** | **181** | **181** | **none** |

Four of the last 181 were caught by the run refusing to go on, before any test row: outcomes handed past the fence, nights planned with
their outcomes on, a night left out of the facts, and facts said to be stored. Every planted bug was undone by putting the file back,
and the copies were compared with the branch afterwards.

Among them are the ones the go names: the pin on 18 Dec (11), the fence (8), the reader's "no write", and the parallel proof.

## After the run

The live read and the run were made on 22 Dec with the code of `cf0a7d8d7`. Two fresh sessions on another model then worked at the same
time.

### H, the report

It wrote its own count of everything and found the tables right: the judged and not judged, the setups a night, the bands, the endings, the
results, the card-count bridge, the file hashes. Its own draw of the ranges landed close to the printed ones. What was wrong was in the
report's sentences.

| Id | Grade | Finding | Done |
|---|---|---|---|
| H1 | SERIOUS | "5,470 of 5,472 verdicts are the same" is 5,471: one of the two has the same verdict and another reason. One is a price and one a volume, not two prices | Fixed, in the report and in the parity table's label |
| H2 | MODERATE | "None of those decides anything" was untrue of a close on the 20-session high and of an entry on the target | Fixed: both fail the check, and it says so |
| H3 | MODERATE | "Almost always volume": about half of those stock-nights differ in a price too | Fixed, with the counts |
| H4 | MODERATE | The endings on page one did not say that they are of followed cases only | Fixed |
| H5 | MODERATE | The setups by sector were only in the tables file | Fixed: in the report |
| H6 | MINOR | Page one did not say "daily-open proxy", nor that costs and dividends are left out | Fixed |
| H7 | MINOR | 8 of the 9 cases that met a price step are broken, which was not said | Fixed |
| H8 | MINOR | 316 stock-nights hold such a step, not 276: 40 more were refused for too little history | Fixed |
| H9 | MINOR | 56.0% is of the setups that have a stop | Fixed |
| H10 | MINOR | The results of all cases were only in the tables file, and what the review found was only a pointer | Fixed |
| H11 | NOTE | "54 nights whose window holds that day": a 55th window begins on it and is judged | Fixed: "holds the step" |
| H12 | NOTE | "231, 43 of them" read as one night's count | Fixed |
| H13 | NOTE | A split's ratio of 1 Oct stood in the records, though step sizes after 8 Sep are withheld | Fixed: taken out |

### I, the last code

It proved the shortened cause D4 equal to the old one, on the 5,472 real records, on the 198 real rows it can speak about and on 1,500
made-up ones.

| Id | Grade | Finding | Done |
|---|---|---|---|
| I1 | MODERATE | The build record called the code final, and a label had changed since | Fixed |
| I2 | MINOR | Build record §9 still listed CTVA among the steps with no stored split | Fixed |
| I3 | MINOR | No row would notice "—" turning into 0.00 in an empty result | Fixed: a row |
| I4 | MINOR | No row would notice the run checking only a part of the plan's documents | Fixed: a row for each collection |
| I5 | MINOR | The run took a file with a document too many, or of the other kind | Fixed: refused again. The real file passes the check |
| I6 | NOTE | "D4" is counted by the row's own reason in the whole-list table (198) and by the split check in the parity count (it would be 201) | Kept: the tables say which rows they count. None of the three is a stock of the 228 |
| I7 | NOTE | Two comments were out of date | Fixed |
| I8 | NOTE | "No price at the moment to deal" would also name a valuation | Fixed: "at that moment" |
| I9 | NOTE | Three rows are weaker than they look, and one printed line of the reader has none | Kept: other rows, counted by hand, hold what the three name |
| I10 | NOTE | The row file is 3.6 GB, not 3.7 | Fixed |

**Planted bugs for the lines changed after the run:** six, on the plan check and on an empty result. Five were caught at once. The sixth showed
that the new row for I3 asked for one line where there are four; the row was corrected, and it is caught too.
