# Beta task 5.2, setups across the whole list: session 3's review record (BUILD_RULES §2)

Date: Tuesday 22 Dec 2026, US Central. Branch `claude/setup-scan-job`. The build record is
`docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md`.

## How the review ran

The build was written by Opus 5.6. Every reviewer was a fresh session on Sonnet 5.6, told nothing of the builder's view. Each worked on
its own full copy of the commit, outside the repository, and was given the build prompt word for word as the standard. Each was
told to make no request, touch no live database and run no production script.

| Pass | Commit | What it read for | Serious | Other |
|---|---|---|---|---|
| A, the store and the run | `520409619` | Overwrites, an early finish, a kill at any point, two runs at once, order, waiting; 150 random trials of 60 steps against its own expected answer | 0 | 3 minor |
| B, the letter | `520409619` | Every sentence of the prompt against the code and its test; each guard against main's | 0 | 2 moderate, 4 minor |
| C, what later tasks and the founder read | `520409619` | The read door, the summary recounted by hand over 14 nights, the count line, ruling 7, the dark path | 0 | 2 moderate, 3 minor |
| D, a cold second read, then the refuter | `bdc510792` | The whole fixed code as if nobody had read it; then each finding of A to C and each fix; a kill at 83 points over eleven nights | 0 | 2 minor |
| E, the mutating lens | `bdc510792` | Which lines no test holds: 169 bugs of its own | 0 | No fault in the code; 26 lines no test held |
| F, the last change, and the run and the store cold | `063b74caf` | What the second round's fixes changed, which nobody had read; 19 bugs of its own against the new test rows | 0 | 3 minor |

**No pass found a serious fault.** In all: 14 separate findings (19 as reported: four were found more than once), 3
moderate and 11 minor. 13 are fixed; one is kept as a known limit. Pass E's 26 unheld lines are counted apart, and all are held now.

**After pass F** one comment and one test row changed, as it asked. No other line has changed since a reviewer read it.

## The first round's findings, and what was done

"Fixed" means a test row now holds it, and a bug planted there is caught.

| Id | Grade | Finding | Done |
|---|---|---|---|
| A-3, B-1, C-1 | MODERATE | **The read door showed a fill check or an ending that a night not finished yet had added,** under the name of the night before. All three found it | Fixed: a case is shown as it stood on the night the answer names |
| B-2 | MODERATE | The import guard, as I had changed it, would have let the store and the read door gain a `.set(` or a `.delete(` | Fixed: every write call in the two files is pinned by name; the read door has none |
| C-2, B-4 | MODERATE | **The count line said "LOOK AT nothing"** when a night had once waited, its prices had come, and the runs after it had died | Fixed: it says when the night was last found waiting, and that nights are due |
| C-4 | MINOR | "No run has begun it" was said of a first night begun and cut off | Fixed: the words say both possibilities and where to look |
| C-3 | MINOR | An entry exactly half a percent above its stop was not counted at about half of all prices, by the way a computer divides | Fixed |
| B-3, C-5 | MINOR | A night finished by a second run counted the stocks that left the list one short | Fixed: counted from the cases, the same for one run or two |
| B-6 | MINOR | The night's late mark looked at its rows only | Fixed: it is the morning the night was finished on |
| B-5 | MINOR | The time taken left out the reading of the bars, and called other reading "writes" | Fixed: reading, planning and writing apart |
| A-1 | MINOR | A night refused twice, or out of time with nothing finished before it, left no error line | Fixed: `night left unfinished` |
| A-2 | MINOR | A case refused for over four months and then taken again would be judged from bars no longer read | Kept, and named in the build record's limits. Reading further back whenever a case is refused would make every night of every stock dearer, and in time too large for the job; no rule change is planned |

Pass B also noted that a case's fill check or ending of an earlier night, added by a run that was then cut off, is not in the counts
of the night that is finished later. It needs a case that was refused first. The summary's own comment says so now.

## The second round's findings

| Id | Grade | Finding | Done |
|---|---|---|---|
| D-1 | MINOR | The STUCK line could still name the old cause after the prices were repaired, if the next run then died | Fixed: it says when the night was last found waiting, and that a repaired night goes on by itself |
| D-2 | MINOR | With two families, one the run had no time to begin left no error line. Only `tf1` exists today | Fixed, before session 4 needs it |

Pass D confirmed all nine groups of the first round's findings by reasoning on the old code, and found each fix right for the one family there is. It
agreed with keeping A-2 as a limit, and asked that the record say to settle it before any change of the levels rule. It does.

**Pass E's gaps.** Five were places where a real mistake would have stored something wrong or lost a case, with every test green:

- the bars of a list longer than 200 stocks, two of the 26 (only the facts had a row for that, and the real list is 2,469);
- the reason a failed entry is kept with;
- the sector fund's prices handed to each row;
- a setup whose row was kept, whose case was not, and whose stock then left the list;
- the look at the clock between two parts of a night. My own row for it passed for the wrong reason; my battery showed the same.

The other 20 were smaller: how the run divides its time, what the series keeps while a night waits, the words of the count line, and
the switch. Each has a row now, most of them in `run.inputs.test.js`, and each of the reviewer's own bugs is part of the battery below.

## The third round's findings

| Id | Grade | Finding | Done |
|---|---|---|---|
| F-1 | MINOR | The job's own comment said a night left unfinished is logged only when the run finished none of its series. One refused twice is always logged | Fixed: the comment says both |
| F-2 | MINOR | No row held that a second family with no time to begin is logged when the first finished two nights or more. The code was right | Fixed: the row now has two nights, and the reviewer's bug is caught |
| F-3 | MINOR | The same as A-2, found again from reading | Kept as a limit, as A-2 |

## The builder's planted bugs

Each bug is one small change to one place in the code, planted alone in a full copy of the commit; the tests named for it are then run.
"Caught" means a test failed on what it asserts. A crash or a timeout never counts as caught. The same tests pass with nothing planted (250 of 250).

| Round | On | Planted | Caught | Not caught, and what was done |
|---|---|---|---|---|
| 1 | `520409619` | 87 | 83 | Three got rows. The fourth changes nothing (below) |
| 2, after the first round's fixes | `bdc510792` | 108 | 105 | Two got rows; the same one changes nothing |
| 3, after the second round's fixes, with pass E's own that no test had caught | `c93fb1363` | 136 | 134, then 136 | Two rows were made stronger (`063b74caf`, test files only) and both bugs were planted again: caught |
| 4, after pass F | `063b74caf` with its row | 1 | 1 | |

**Six planted bugs were left out of round 3 because they change nothing that can be seen:** one of mine (after a refusal the list of what is held is read again, or never used), and
five of pass E's, by its own reading.
