# Beta task 6.5, the archetype's read on a followed plan (review record)

Date: Wednesday 23 Dec 2026, US Central. The build record is `docs/audits/20261223_ARCHETYPE_READ_BUILD.md`.

| Check | Result |
|---|---|
| Reviewers | Five fresh sessions on Sonnet 5.6, read-only, each on its own full copy of the first commit (`d5ad1f98b`) |
| Planted defects | 10, two in each copy: all 10 found |
| Real findings | 20. Each was handed to one of three further sessions told to refute it with a concrete reproduction: 9 confirmed, 11 confirmed as notes, none refuted |
| Fixed | 16 in code or tests. The other 4 are notes for the founder, listed in the build record (§5, §8, §10) |
| Planted bugs on the final code | 110 planted one at a time: 103 caught, 7 got through, none crashed. Rows were added for the 7, with no product file changed, and all 7 are caught on the final commit |
| The reviewed commit and the final one | Reviewed `d5ad1f98b`; fixes at `fbd0e37d0` and `d4f13c71c`; the battery's test rows at `33dc0c6d3` |

## How it was run

Each reviewer got its own extraction of `git archive d5ad1f98b` in a separate folder, with the installed packages linked
in, and worked read-only on git and on the shared working tree. Each got the build prompt word for word, the founder's
lines file, and one lens. The four reading reviewers had the folder's tests withheld, so they judged the code against the
letter and not against the builder's own tests. Two defects were planted in each copy beforehand, each a real break of the
build prompt's or the lines file's letter. The refuters worked on clean copies of the same commit.

| Reviewer | Lens | Planted in its copy |
|---|---|---|
| A | the mapping against the lines file | D7 answered "Waiting"; T4 playing to step 4 instead of 3 |
| B | numbers (rule 4) | T1's target read from the 20-session high instead of the row's level; the 1.5 no longer held to the row's stored floor |
| C | the boundary: who may read what (rules 2, 7) | the caller can choose the archetype; no owner check on the plan |
| E | the join, the plan's health, versions, sameness (rules 9 to 11) | ended plans cover a sector; a row of another scan version is read |
| T | the tests | the "no paper money, size or stop band" row narrowed to the T lines; the stop and target no longer compared with the row |

**All ten were found**, each with a reproduction. The first commit's own tests also catch all eight code plants (3, 1, 2 and
9 rows turn red in copies A, B, C and E).

Two things to weigh:

- The builder's first choice for one of T's plants (dropping `src` from the guard's census) was caught at once by the
  guard's own row "reads the folder and the repository", so it was replaced by one the suite does not notice.
- Reviewer T reported that, late in its session, a check listing files newer than the prompt showed three test files it
  had not edited. That may have hinted where its two plants were. It had already demonstrated both by then.

## The findings, with each verdict and what was done

The refuter's verdict is in the third column: CONFIRMED (a departure from the letter that needed a fix), NOTE (it
reproduces; real rows cannot reach it, or the letter is silent), or REFUTED.

### Reviewer A, the mapping

| Finding | What | Verdict | What was done |
|---|---|---|---|
| A-3 | D1 and D8 say "which your plans do not cover" when the join could not read another followed plan's sector; the player's view drops the note that says so | CONFIRMED | Such a setup row is now not judged (N3, reason `cover_not_known`, "the sector of another plan you follow"). A sector a readable plan covers still reads D3. The refuter's own suggestion was a new line without the clause, and it warned that N3 hides found setups from such a player: both choices are the founder's question 1 |
| A-4 | the comparison with the founder's file let some texts match anywhere in the file, not in their own place | NOTE (the hash pins caught the four mutants shown) | The comparison now holds each text outside a table to its own place: 32 places, with 12 planted copies of the constants as controls. Every placeholder format is pinned by value |
| A-5 | a row made by other rules is answered "not computed yet", though a row exists | NOTE | Kept. Listed for the founder (build record §5, item 5; question 4) |
| A-6 | a split or listed date in the sector fund's window reads N3, not N2 | NOTE (the letter is ambiguous) | Kept: N2's sentence says "A stock split". Question 5 |

### Reviewer B, numbers

| Finding | What | Verdict | What was done |
|---|---|---|---|
| B-3 | a row whose volume contradicts its own volume check gets a multiple held to the line | NOTE (real rows part by one tenth at most) | A row that says more than one tenth against its own check now says nothing |
| B-4 | a price at or under zero is printed | NOTE (the scan stores none) | A price or level must be above zero, or nothing is said. A positive stop under half a cent would still print "$0.00": a known limit |

### Reviewer C, the boundary

| Finding | What | Verdict | What was done |
|---|---|---|---|
| C-3 | a symbol with a slash throws at the read door instead of being refused; a handed-in plan's schema is not checked | NOTE (needs a damaged document) | A symbol no row can be read for is never read: the plan's own stock refuses the read, a candidate or peer is left out, another followed plan is named as not known. A plan of another schema is refused |
| C's observation (G4) | the player's view passed the values of named fields on by reference | NOTE | Each named field is sent only as the plain text or number it is |

### Reviewer E, the join and versions

| Finding | What | Verdict | What was done |
|---|---|---|---|
| E-3 | the answer did not carry every fact it used: the checks that decided the line were not on it | CONFIRMED | The answer now carries `checks` (the row's own stored checks, copied) and `sectorFund` |
| E-4, in three parts (G5, G6, G7) | the practice run can report "holds" while something is wrong: any multiple marked "held" passed, the reading compared was named by the answer itself, a join failure was reported as "sameness" | CONFIRMED, all three (the practice script only) | The run now reads each number off the sentence and looks it up on the row through its own table; "held" must be one tenth in the allowed direction; the join has its own result; five planted wrong numbers run as controls |
| E-5 | two stocks of one plan can rest on two nights; the join's result names no night | NOTE | Kept: each answer names its night. A known limit |
| E's related note (F7) | the levels rule is not compared | NOTE | Kept: rule 4 is met and the answer carries the levels rule. A known limit for the later task |

### Reviewer T, the tests

| Finding | What | Verdict | What was done |
|---|---|---|---|
| T-1 | a model call by `fetch` in a file the folder reaches leaves every row green | CONFIRMED | The guard reads the text of every reached file for a call out of the process, with planted controls in two reached files |
| T-4 | a pure file can come to reach the read door through a file it re-exports from | CONFIRMED | The guard holds that nothing a pure file reaches takes a database, and pins the exact list of what the pure files reach |
| T-5 | "Look only" was not held for an answer with no sentence | CONFIRMED | Held for not understood, not computed and made-by-other-rules answers, both families |
| T-6 | Part 2's placeholder formats were not pinned | CONFIRMED | Every placeholder's format and every format's description are pinned by value |
| T-7 | the "dark" census missed `index.html` | NOTE | The census walks every top folder that holds code; the files at the repository's root and the served folder are read for the folder's name |
| T-8 | a self-check on shared steps proved less than it said | NOTE | "As step N above" is resolved from the founder's file, and the row asserts both patterns |

Verdict counts over the 20 items handed to the refuters: CONFIRMED 9 (A-3, E-3, G5, G6, G7, T-1, T-4, T-5, T-6); NOTE 11
(A-4, A-5, A-6, B-3, B-4, C-3, G4, E-5, F7, T-7, T-8); REFUTED 0.

## The fixes changed pinned behaviour

Seven test rows that pinned the first commit's behaviour were rewritten with the fixes (the join's "not known" case, the
answer's field list, the count of N3 reasons). No row was removed. The folder and the comparison test together went from 275 rows to 307.

## The planted bugs on the final code

110 wrong changes were planted one at a time in a fresh copy of the reviewed and fixed code (`d4f13c71c`), and the folder's
tests (303 rows then) were run on each. Three results: caught (a test row failed), got through (every row passed), crashed
or timed out (run again, never counted). None crashed or timed out. The copy passed all its rows before and after.

| Where | Planted | Caught | Got through |
|---|---|---|---|
| The mapping (`families.js`) | 27 | 24 | 3 |
| The read, its numbers and the join (`read.js`) | 38 | 36 | 2 |
| The reader (`reader.js`) | 9 | 7 | 2 |
| The player's view (`view.js`) | 6 | 6 | 0 |
| The number formats (`format.js`) | 6 | 6 | 0 |
| The lines (`lines.js`) | 5 | 5 | 0 |
| The comparison with the founder's file | 1 | 1 | 0 |
| The refuters' own breaks and the folder's boundary: a model call in a reached file, a pure file reaching a new module, the page importing the folder, a job, a schedule, a write, Part 2 used | 18 | 18 | 0 |
| **Total** | **110** | **103** | **7** |

The seven that got through were gaps in the tests. The code was right in each case.

| Planted | Why no row failed | The row added |
|---|---|---|
| "Covered" judged by the sector's id and not its fund | on today's list a sector's id and its fund are spelled alike | a row whose fund differs from its sector's id: the fund decides |
| D1's target read from the 20-session high | on the scan's rows the two numbers are equal | the stop and target held to `levels` by name, and a row whose levels differ from every reading |
| A stock above its average for weeks and behind its fund misread | no fixture row failed both checks | a new fixture row (`D6l`), made by the scan's own builder, and its sentence |
| Another stock's row read | the row's id check caught every case the tests tried | a row whose id is right and whose own symbol is another's |
| Another night's row read | the same | a row whose id is right and whose own session is another's |
| Another player's plan document counted by the join | the test database's query never hands one back | a database whose query hands back every plan: the reader's own owner check holds |
| A player's only plan, ended: the join's count missing | no row read an ended only plan as a Diversifier | that row |

The seven were planted again in a fresh copy of the final commit (`33dc0c6d3`, 307 rows): **all seven caught**. No product
file differs between the two commits and no test row was removed, so the other 103 stand.

## What was not reviewed by a second model

The fixes themselves were checked by the tests, the practice run and the planted bugs above, and by the third refuter's
reproductions being re-run against the final code as planted bugs (all caught). No fresh reviewer read the fix commits.
