# Beta task 5.2, setups across the whole list: session 1's review record (BUILD_RULES §2)

Date: Monday 21 Dec 2026, US Central, brought up to date on Tuesday 22 Dec with the founder's two rulings. Branch
`claude/setup-scan`. The build record is `docs/audits/20261221_SETUP_SCAN_SESSION1_BUILD.md`.

## How the review ran

The build was written by Opus 5.6. Every reviewer was a fresh session on a different model (Sonnet), on its own full copy of the
commit, briefed with the go, the build prompt, Astra's answers and the accepted Phase 0 report word for word. None was
given the builder's view of the code. The last look is the exception: it was given by a further model that read this session's
whole history.

| Pass | Commit | What it read for | Found |
|---|---|---|---|
| A, gate and rows | `e34154416` | The gate, the row, the parity proof | 7 |
| B, fence | `e34154416` | An outcome read too early; anything read from after the night | 5 |
| C, walk | `e34154416` | Levels, case, ending, the night's plan; 475 random setups against its own implementation, no difference | 7 |
| D, the letter | `e34154416` | Every ruling and answer against the code; what the go forbids | 10 |
| Refuter | `169d11abc` | Each finding of A to C, and each fix | 4 new |
| E, cold second read | `169d11abc` | The whole fixed code, told nothing of the first round | 5, and 5 test gaps |
| F, mutating | `b7131cfc6` | Which lines no test row holds: 170 bugs of its own | No defect; 21 lines unheld, 1 note |
| Second refuter | `dcf1efe9f` | Each finding of D, E, F and the first refuter, and each fix; a made-up series of nights | 3 new |
| A last look at the whole session | `1e7bd7512` | The commit made after the second refuter, which no reviewer had read; the records' claims | 1 new, 2 corrections to these records |

**In all: 36 separate findings, 4 serious, 8 moderate, 22 minor and 2 notes** (42 as reported; six were found twice). 31 are
fixed, one of them in part (D-3). Pass F's test gaps and its one note, all closed, are counted apart. Five are kept as they are,
and each says why: A-1, A-3, D-4, D-9 and D-10. The founder ruled on D-4 and on the second half of C-4 on 22 Dec. The fix for
Z-1 is held by a test row and planted bugs, not by a further reader.

**The four serious ones were in the nightly plan, not in the levels or the endings.** Nothing is ever rewritten, so a price
that is only late would have been frozen as "broken"; a skipped night would have given a later setup a wrong independence
mark for good; a stock leaving the list with an open setup could never be followed to its end; and a stock moved to another
sector with an open setup would have stopped every night. The plan now waits for complete nights, takes them in order,
follows a stock that left, and refuses only the one case it cannot follow.

## The findings, and what was done

"Fixed" means a test row now holds it. "Kept" means the code stands, with why.

### A, gate and rows

| Id | Grade | Finding | Done |
|---|---|---|---|
| A-1 | MODERATE | A special dividend above 10% makes the 228's path refuse a stock the scan judges, and the test's heading said every parting had its reason on the row | Kept: Phase 0's D3, counted by R-13 in session 2. The heading is corrected and rows show it |
| A-2 | MODERATE | Task 5.1's numbers restated across a split carried no mark in `readings` | Fixed: `restated` |
| A-3 | MINOR | With no split answer on the window's oldest session only, `entry` says the adjusted close is absent there, and the 228's does not | Kept and named, with a row: same verdict, same answer |
| A-4 | MINOR | Two parity cases use bars the store would never keep | Fixed: said so, and the real outcome has its own rows |
| A-5 | MINOR | An exact split dated on a day with no session was not seen, in the gate, the walk, the fill check or the fund's check | Fixed in all four |
| A-6 | MINOR | A row that could not be judged said `not_a_setup` for its levels | Fixed: `not_judged` |
| A-7 | MINOR | `reportInHold` was null with no reason | Fixed: `reportInHoldWhy` |

### B, fence

| Id | Grade | Finding | Done |
|---|---|---|---|
| B-1 | MODERATE | A night whose prices are not in yet drops or breaks a case for good | Fixed: the plan waits for complete nights |
| B-2 | MODERATE | A skipped or half-written night gives a wrong independence mark and then cannot be finished | Fixed: the nights go in order |
| B-3 | MINOR | A row accepted a later night's facts | Fixed: refused |
| B-4 | MINOR | The outcome stage passed on cases already open or ended | Fixed: refused |
| B-5 | MINOR | The walk's lock trusts the signal date alone; a case with only that field changed got its fill check | Fixed: a case whose dates are not its signal's schedule is refused |

It could not make an outcome leak. It planted a peek at later bars, splits and nights into a copied walk; the rewrite proof
went red each time.

### C, walk

| Id | Grade | Finding | Done |
|---|---|---|---|
| C-1 | SERIOUS | The same as B-1, shown on three inputs | Fixed with B-1 |
| C-2 | SERIOUS | The same as B-2 | Fixed with B-2 |
| C-3 | MODERATE | One stock's refusal threw away the whole night's plan | Fixed: that case is refused and named, the rest go on |
| C-4 | MODERATE | At an exact tie floating point can go against the card: a close exactly at the stop stopped the case; a plan exactly at 1 to 1 is turned away | The stop: fixed, exact as December's. The 1-to-1 check: put to the founder, and fixed on 22 Dec by the ruling (build record §4, §8) |
| C-5 | MINOR | The fund's entry price was read again at the ending | Fixed: kept with the fill check |
| C-6 | MINOR | A stock handed in twice gave two rows with one id | Fixed: refused |
| C-7 | MINOR | An open case whose stock was not handed in stayed open in silence | Fixed: named in `notHanded` |

### D, the letter

| Id | Grade | Finding | Done |
|---|---|---|---|
| D-1 | MODERATE | A stop worked out in the scan as `low - atr / 4` passed every test, though the prompt names "the levels restated instead of imported" as a planted bug | Fixed: `levelsImported.test.js` replaces the rule with numbers no rule gives and requires exactly those |
| D-2 | MODERATE | The stop half of C-4 | Fixed with C-4 |
| D-3 | MINOR | The folder's import guard let some store, network and clock forms through | Fixed in part. `ref.set(row)` still passes, because a `Map` is written the same way; the exact list of imports is what keeps a store out of the folder |
| D-4 | MINOR | A break on the settlement-sale session leaves a time limit, not `broken` | Kept: December's result is the due close. It departs from Phase 0's letter, so it was put to the founder, who accepted it on 22 Dec (build record §4, §5 point 10) |
| D-5 | MINOR | The same as B-4 | Fixed with B-4 |
| D-6 | MINOR | Three comments were wrong or incomplete, one calling the spin-off ratios certain | Fixed |
| D-7 | MINOR | A missing dependency-guard comment (BUILD_RULES §4) | Fixed |
| D-8 | MINOR | The same as C-3 | Fixed with C-3 |
| D-9 | NOTE | The 130-day lookback is written here as well as in the 228's file, which this folder may not import | Kept: the parity test holds the two together |
| D-10 | NOTE | The third guard edit goes beyond the go's letter | Kept and said plainly (build record §6) |

### The refuter

It read the 17 distinct findings of A to C. It found 12 real on input the code can be given, 3 possible only through a
caller's error (B-3, B-4, C-6), 1 only if another price source is handed in later (C-5), and 1 only on a case changed by
hand (B-5). It also found four new gaps, two of them (R-2 and R-4) made by the fixes:

| Id | Grade | Finding | Done |
|---|---|---|---|
| R-1 | MODERATE | A complete night whose task 5.1 facts are not stored yet froze them as missing | Fixed: stored facts are waited for |
| R-2 | MODERATE | One case whose dates no longer match the calendar would stop every later night | Fixed: that case is refused and named |
| R-3 | MINOR | A number of task 5.1's across a split it did not restate was given as good | Fixed: withheld |
| R-4 | MINOR | A fund not handed in on the fill-check night was frozen as "no price" | Fixed: that case is refused and named, and tried again |

### E, the cold second read

| Id | Grade | Finding | Done |
|---|---|---|---|
| E-1 | SERIOUS | A stock that leaves the list with an open case could never be followed; handing it in stopped the whole night | Fixed: no row for it, its cases go on |
| E-2 | MODERATE | The same as R-1, found on its own | Fixed with R-1 |
| E-3 | MODERATE | Handing in the whole stored facts document, not its facts, was read as "no facts held" with no error | Fixed: refused |
| E-4 | MINOR | From 15 Dec 2027 the calendar cannot follow a setup, and its case stood unfollowed and unmarked for good | Fixed: such a night is refused until the calendar is extended |
| E-5 | MINOR | A missing fund price on the entry session was null with no reason | Fixed: `no_price` |

Its 41 planted bugs left five alive. Three had no row and now do: the order of the held cases, a fund split on the second
session, and a field of the cut copy. One line could not matter and was removed. One is harmless: the walk already stops at
the last session it may read.

### F, the mutating lens

It planted 170 bugs of its own that a real slip could make, on the frozen code. The tests caught 108; 61 lived; 1 crashed and
is not counted as caught. It found no defect in the product code.

- **34 of the 61 cannot change any output**, by its own reading of each.
- **The rest sit on 21 lines that no row held**, all of them right today. Each now has a row, and each is planted in the
  builder's own list. The ones that mattered most: a listed date withholding the evaluator's numbers; a missing fact
  keeping its own reason; the evidence naming tonight's bar as its source; `reconstruction` and the times carried through;
  the reason a case is not followed; a fund that did not move being a number and not a missing one.
- **One note, fixed:** a night run again after the case of a stock that left the list had ended would have been refused.

### The second refuter

It read 14 findings: every one was real, two of them only through a caller's error or as part of another. It ran a made-up
series of 33 nights five times over, with nights missed and late, facts late, runs that died after the rows, the cases or the
fill checks, a missing fund, a stock joining and one leaving, and then every night again. **Every store ended equal to the one
from a clean run, the repeats added nothing, and no night failed.** It found three gaps, none of which wrote a wrong value:

| Id | Grade | Finding | Done |
|---|---|---|---|
| S-1 | MINOR | A setup's row whose case was lost, for a stock that has since left the list, was silent | Fixed: named in `notHanded` |
| S-2 | MINOR | The exact stop is worked out by today's rule, so a later rule would move the stop of a case already held | Fixed: a case of another rule is refused and named |
| S-3 | MINOR | The fund's half of R-3 | Fixed: withheld |

It also asked for a ruling on D-4, since Phase 0's words can be read either way. The founder gave it on 22 Dec.

### The last look

| Id | Grade | Finding | Done |
|---|---|---|---|
| Z-1 | SERIOUS | S-3's fix made the row insist on the stock's sector fund of today, while the walk insists on the fund kept with the case. A stock moved to another sector while its case is open would have stopped the whole night, and every night after it, whichever fund was handed in. Reproduced | Fixed: that case is refused by name, the rest go on |

It also corrected two lines of these records: D-3 was called fixed when it was fixed in part, and D-4 did not say that it
departs from Phase 0. A breakout alone (no levels) was checked on a followed night: it is never followed, and nothing stops.

### After the rulings

The change for the ties ruling (`eeab00dbc`, in `levels.js` alone) was read once by the model that gave the last look. It found
no defect in the code. It asked for a tie to be shown through the evaluator's own range and not only on hand-made levels: an
entry at 102.57295, exactly halfway between the stop and the target, passes and is marked as a tie. The evaluator keeps the
range to four decimals, so a price above the stop is always measurably above it, and the value per dollar at risk never
divides by zero. It also asked these records to say that the stop band was moved with the rest (build record §5, point 8).

`431674bc0` raises the time limit of the three heaviest test files from 5 to 15 seconds and changes no assertion. One of
their rows, about 2.5 seconds alone, had timed out while other work was running on the same machine.

## The builder's planted bugs

**241 planted, 241 caught, none crashed or timed out.** The 34 in `levels.js` ran on `eeab00dbc`: 14 as they were, 7 cut again
because their lines moved, and 13 new. The other 207 ran before it, 56 on `6f1a876a6` and 151 on
`7f888d76f`. The files those are planted in have not changed since, but some call `levels.js`, which has.

Each is planted in a throwaway copy, the named test files run, and the file is put back byte for byte. "Caught" means a test
row went red; a file that fails to load or times out is not counted as caught. They cover every line of the gate and of the
fence, and the prompt's own list: a price from after the night, a reserved night's outcome read, "no setup" for a stock the
adapter refused, a past row written again, an ending written twice, and the levels restated instead of imported.
