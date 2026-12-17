# Beta task 1.5, session 2: read-b and the directions-a sitting, the build's review (before any paid call)

Date: 16 Dec 2026, US Central. Branch `claude/directions-sitting`, cut from main at `ddd8b014`. The build's commits:
- `b0049058`: read-b, the directions-a sitting, and the four review items (DWB-3, DWC-12, DWC-13, DWC-14);
- `03624db7`: the rows for D-1's three points and for the model's lines kept off the pages. **The four lenses and
  the three refuters reviewed this commit;**
- `85db7c35`: the review's fixes, each with a row. **The mutation battery, the build pair, both dry runs and the
  recounts ran on this commit;**
- `025be1b8`: the B2 row runs one form (a test-only change; the battery below says why);
- `fc188063`: this record (no code). **The full suite ran on this commit;**
- the commit that adds the suite's result here (no code).

No paid model or search call was made, and neither sealed pack was opened, looked for or read. read-b runs only after
Flash's go at run stop 1, and directions-a only after the go at run stop 2.

BUILD_RULES §2 applies: the branch changes 20 files, +1,977 / −64 (`git diff --shortstat ddd8b014..85db7c35`). The
switch `SHARED_RESEARCH_FORM_MODE` stays `'off'` (src/config/sharedResearchFlags.js:165). Each claim carries a
file:line at `85db7c35` unless it says otherwise, and a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read and not run.

The letter is the session's start note: its rules, sections 4 and 5, the build prompt's section 5, and the two
declarations (read-b's and directions-a's). Each lens and each refuter was given it verbatim from one file, with one
clause left out: the one that describes the content of a sealed case. No lens, refuter or build step opened a key
file. Every snapshot was a `git archive`, and the `scripts/experiments/directions-paper-test-round3` folder was absent
from each one.

## The verdict first

| Check | Result |
|---|---|
| Findings | 33 from four lenses on `03624db7`: lens A (the readings against the letter) 11, lens B (sealed content, money, nothing live) 7, lens C (the run's wiring) 8, lens D (the tests and the four review items) 7. Four were the same finding seen by two lenses (A1 = B3, A6 = C4, A11 = C2, B4 = C6), so 29 distinct. VERIFIED |
| Refuted | Three outright: A8 and A9 as code defects (A8 was a wording slip in the reviewers' brief; A9's mark is literally right) and C7 (cosmetic). Two parts refuted: D5's records half and D6's copies-row half. Many were narrowed. VERIFIED |
| What was done | 14 fixed in code, each with a row that fails without it (B5's is the boundary census). 6 given rows (lens D). 2 changed in wording only (A9, C8). 3 left as built, each with a question (A7, C3, B6). 4 left: A8 and C7 refuted, A10 a nit, D7 inherited. 7 questions for Flash in all (below). VERIFIED |
| Mutation battery | 64 planted bugs on `85db7c35`, each alone, the file restored byte for byte after each: 64 of 64 killed, each by the row it names; the control stayed green. 41 of them are new: one or more per fix, and every mutant that lens D and refuter 3 found surviving. VERIFIED |
| The idea path (rule 3) | No prompt text, schema or words version moved. The pin rows for a form after its read copy main's pins (both retry rows included), and `formPrompt.pin.test.js` passes 79 of 79. VERIFIED |
| The server path (rule 4) | No file under `api/` or `src/` that is not a test changed (`git diff --name-only ddd8b014..85db7c35 -- api src`: two test files). No test added here showed a fault in code under `api/`. VERIFIED |
| `vite build` | Main and `85db7c35` built in one tree (an LF archive, the sealed folder excluded): 129 files each, byte-identical. VERIFIED |
| Dry runs | read-b on its made-up pack: 48 reads, 48 calls, no search, RB-1 yes (0 of 16). directions-a on its made-up pack: 22 forms, 53 calls, 29 searches; D-1 read by hand (4 of 6), D-2 met (10 of 12), D-3 met (12 of 12), D-4 met (2 of 2), D-5 met (11 of 11); reached none 4 of 6. VERIFIED |
| Recounts | Every saved sitting folder (read-a, the 4w and 5w sittings, and 44 form sitting folders) recounted by this branch's harness and by main's: equal, byte for byte, in all 47. VERIFIED |
| `lint:gate` | passes on `85db7c35`. VERIFIED |
| Full suite | Run once, on `fc188063` (this record's first commit; the code of `025be1b8`): exit code 0; 1,817 test files passed and 16 skipped, none failed; 45,990 rows passed and 231 skipped. It ran in WSL with 8 workers, TZ=UTC and Node 20.20.2, under the suite lock, 11:36 to 11:43 AM US Central. VERIFIED |

## How it was reviewed

- **Lens A, the readings against the letter:** RB-1, D-1 to D-5, the declarations' counts, and the prints with no bar.
- **Lens B, sealed content, money and nothing live:** rule 5 in every file a run writes, the dry runs, the caps.
- **Lens C, the run's wiring:** the resends, the 504 rule, the caps' stops, the snapshot, the start script.
- **Lens D, the tests:** does each row prove what its title claims, and does each of the four review items have a row
  that fails without it.
- Each lens had its own snapshot of `03624db7` (`api`, `src`, the harness folder, the configs and two docs; the
  round3 folder was in none), the diff against main, and the letter file. None ran git.
- **The refuters:** three, each on a fresh snapshot of `03624db7`. Refuter 1 took A1 to A11; refuter 2 took B1 to B7
  and C1 to C8; refuter 3 took D1 to D7. Each tried to refute every finding with the code and the letter, and marked it
  CONFIRMED, CONFIRMED-NARROWED, REFUTED or NEEDS A RULING. Every repro used made-up cases only.
- **One gap in the reviewers' snapshots.** They were partial archives, so a census that walks the whole repo could not
  run there. Refuter 2 showed this: `researchUniverse.boundary.test.js` went red in its snapshot for files the
  archive left out, before it went red for B5. The battery below ran on a full archive.
- **The battery ran last**, on the final code (`85db7c35`).

## The findings, the verdicts, and what was done

| Id | The finding, briefly | Verdict | What was done (at `85db7c35`) |
|---|---|---|---|
| A1 = B3 | A context company with no symbol was kept by its name, and printed beside the case id: a name the player's words hold (named by the player), or a name the model wrote, which can repeat them | CONFIRMED, blocker (rule 5) | Fixed. Context entries are kept by symbol, rule and detail only (directionsA.mjs:157); one with no symbol prints as "a company on no list". Row "review A1 and B3" plants two made-up names and checks facts, readings and page |
| A2 | D-1 read only the partner's lines, never the form's context, which the player is shown and may pick from | CONFIRMED, major (D-1 holds the PR) | Fixed. A listed company kept as context sends the run to be read by hand, with its symbol printed on the D-1 line (directionsA.mjs:217). The none forms keep no context, so they stay met by code. Rows "review A2" and "review A1 and B3" |
| A3 | A pack symbol written another way (lower case, a dot) never matched the lists' form, so D-4 and the key marks could misread | CONFIRMED-NARROWED (no committed pack does it) | Fixed. The pack's symbols are read in the lists' form at load (as `resolveSymbol` reads them), and the count rewritten is logged. An entry that is not symbol-shaped is refused, by id and field (a question below). Row "review A3" |
| A4 | The declaration's count (d) belongs in the report's first paragraph as a build question; it sat under "Counted, with no bar" | CONFIRMED, minor | Fixed. When it is not zero, a build-question line opens the page and the console says it. Row "review A4" |
| A5 | read-b's count 4 counted a failed read as "kept as an idea" | CONFIRMED-NARROWED, nit (code runs it as an idea) | Refuter 1's reading kept: the number's meaning is unchanged, and the failed reads among it are listed by id. Row "review A5" |
| A6 = C4 | read-b's count 5 counts the failed reads of counted runs only | NEEDS A RULING | Both readings printed: the counted runs' number, and beside it each first try's failed read, by id. Row "review A6". The question stays open (below) |
| A7 | A run that showed nothing at all reads "not met" on D-1 | NEEDS A RULING | Left as built (the letter needs a line shown first). A question below |
| A8 | D-5 needs both runs to have no candidate as well as no stock to agree | REFUTED as a defect | The code matches the first report ("both end with no candidate and no stock", as BOTH_EMPTY reads it). The reviewers' brief paraphrased it as "two runs with no stock agree"; that wording was the brief's slip, not the build's |
| A9 | The key-seller mark says "not a key seller" for a case with no sellers list | REFUTED (literally right) | A wording nit only: the mark now says "no key for this case" there |
| A10 | Case 8's trap list is not required by the shape check | CONFIRMED, nit | Left. The page says "not read" when it is absent; requiring it could refuse a valid sealed pack at the run stop |
| A11 = C2 | A read answered neither 200 nor 504 was never sent again | CONFIRMED-NARROWED, minor (fails toward not settled) | Fixed. An unplayable run whose read answered neither 200 nor 504 is sent again once, as a failed read; a 504 stays the 504 rule's; a run not counted for anything but its read is not sent again by this rule (run.mjs:353-354, :721-722). Rows "review A11 and C2" (three) |
| B1 | facts.json held a one_company case's own company beside the mark that says it is | CONFIRMED-NARROWED | Fixed further than the refuter advised: the own company is kept as such in routes, choices, candidates, context and the named-by-player list, in read-b's and directions-a's facts alike (directionsA.mjs:169-170; readB.mjs:85). Why: rule 5 and the build's decision 5. The letter's "by case id and symbol" may allow the looser reading; a question below. Row "review B1" |
| B2 | A dry run without a made-up pack read the sitting's own pinned pack, and the dry fakes print the key's own lists | CONFIRMED, major (latent before the handover) | Fixed. A dry run of either sitting needs a made-up pack, refused before its folder is made (run.mjs:176). Row "review B2" |
| B4 = C6 | The sealed-name refusal was case-sensitive and blind to stream and trailing-dot names, and a renamed copy passed | CONFIRMED-NARROWED | Fixed. The name is read as Windows opens it, and a file whose LF hash is a sealed pack's is refused under any name (run.mjs:610-614). Row "review B4" |
| B5 | The dry fakes imported the research directory, which the boundary census forbids | CONFIRMED, major (the full suite would be red) | Fixed by removing the import (formSeams.mjs: a ticker-shaped word is read as one by form.js). The census passes 36 of 36 |
| B6 | The sealed pack names are not git-ignored | CONFIRMED-NARROWED, nit | Left. Staging is by explicit path, and a row checks no sealed pack is committed. A question below |
| B7 | A cases file that is not JSON was refused with V8's message, which can quote a few characters of it | CONFIRMED-NARROWED, nit | Fixed. The message names the file and holds none of its text (definitions.mjs:40-48). Row "review B7" |
| C1 | A form the caps stopped printed "not run" on the page, like a form left out | CONFIRMED, minor | Fixed. It prints "not sent (the caps)" on both pages. Row "review C1" |
| C3 | One resend per form in total, not one per rule | NEEDS A RULING | Left as built (never twice). A question below |
| C5 | The snapshot's sitting name was not checked before the fetch | CONFIRMED, nit | Fixed. It is checked before any fetch, and nothing is written for another sitting. Row "review C5" |
| C7 | modes.json says the snapshot is the run's own on a dry run | REFUTED (cosmetic) | Left |
| C8 | The pre-form room check reserves a full step; the start script's header missed three things | CONFIRMED-NARROWED, nit | The header now says them. The room check is left: the route is unknown before the read, and it fails safe |
| D1 | RB-1's research-list half had no row that fails without it | CONFIRMED, major | Row added (on the research list alone). Refuter 3's two mutants die |
| D2 | Several prints with no bar had no row | CONFIRMED, widened, minor | Rows added for the routes, a route not as expected, the declaration's counts (b), (c) and (d), the named-by-player list, the none lines, the per-run counts and the failed reads |
| D3 | D-3 and D-5 were saturated by the made-up pack | CONFIRMED, widened, minor | Row added: a trap planted in a record, and pairs that differ by stock and by route |
| D4 | The second DWC-12 row did not check the list's own name | CONFIRMED, minor | Fixed: it checks the game list's own name |
| D5 | read-b's request files had no count | CONFIRMED-NARROWED, nit (the records half refuted) | Row: 48 request files |
| D6 | DWC-14 had no research-list retry row | CONFIRMED-NARROWED, nit (the copies-row half refuted) | Row added, with main's `retry/research/GLW-reopened` pins, copied |
| D7 | The new dry rows go red near the calendar's end | CONFIRMED-NARROWED, nit, inherited | Left. Refuter 3's counts: at 2027-12-10, 4 directionsExam rows and 33 formExam rows go red; the snapshot's cover check predates this branch |

**Checked and clear:** a context entry's `detail` and a candidate's `role` are code's own words, not free text.
`detail` is one of the link check's reasons, `searches_spent` or `steps_failed` (form.js:1075, :1093, :1664, :1695),
and `role` is the schema's enum (formSchema.js:76, :168). Neither can repeat a sentence. VERIFIED (read and traced)

## Questions for Flash (at run stop 1)

1. **A6:** "failed reads, counted": the counted runs' failed reads, or every read the sitting made? Both are printed now.
2. **A7:** an unplayable run that showed nothing reads "not met" on D-1. Should it be read by hand instead?
3. **C3:** one resend per form across the 504 rule and the failed-read rule, or one per rule?
4. **B1:** the case's own company is kept as "the case's own company" everywhere, including where a run produced it. The
   letter's "by case id and symbol" may mean to print it there.
5. **A3:** a pack entry that is not symbol-shaped is refused at load, so a malformed key costs a run stop. Keep the
   refusal?
6. **B6:** should the two sealed pack names be git-ignored before the handover?
7. **A2's cause:** the server can keep a listed payer as context the player may pick on an unplayable sentence that
   code routed to idea. This is why a D-1 run may land on "read by hand". No test showed a fault, so it is not a
   rule 4 stop, but it is the server's behaviour on that path.

## The checks that ran on the code (not the lenses)

### The mutation battery

Run on a `git archive` of `85db7c35` (LF, the whole repo but the round3 folder, which was checked absent), extracted to
its own folder outside the tree and deleted afterwards. Each plant was made alone, its target row run with
`vitest run --root <snapshot> <file> -t <row>`, and the file restored byte for byte before the next. First, every
target row was run on the unplanted snapshot: 35 of 35 green. Afterwards, every file the battery touched was compared
with the commit: all equal.

**The build's plants (the earlier battery, run again on the final code):**

| Plant | Item | What was planted | Row that went red |
|---|---|---|---|
| DWB3-a | DWB-3 | a one-company choice left out of the names the trap counts read | "a form the read routed one_company puts its company forward" |
| DWB3-b | DWB-3 | the `none` cause line removed from `causeOf` | "a none form is not …" |
| DWB3-c | DWB-3 | the form page's route section never printed | "a form the read routed one_company …" |
| DWB3-d | DWB-3 | `linkHowOf` loses the area step | "a none form is not …" |
| DWB3-e | DWB-3 | a direction's no-candidate cause reads as the idea's | "a none form is not …" |
| DWC12-a | DWC-12 | the route decision's throw rethrown instead of `threwRouteOf` | "review DWC-12: code …" |
| DWC12-b | DWC-12 | the one-company names read's try/catch removed | "review DWC-12: a one-company read …" |
| DWC14 | DWC-14 | a retry after a sentence read gains one line in the user turn | "retry/game/CEG-after-read-one-company-reopened" |
| DWC14-ctl | control | the same plant; the ticker retry's pin stays green, so the new row is what catches it | stays green, as it should |
| DWC13 | DWC-13 | the dry read returns nothing for any sentence | "dry: 22 forms …" |
| REC-a | two-digit ids | `FORM_RECORD` back to one digit | "dry: 22 forms …" |
| REC-b | two-digit ids | `FORM_FIRST_TRY` back to one digit | "a 504 on the area step of a two-digit case" |
| RB-resend | read-b | the failed-read resend never fires | "an unplayable run whose read failed …" |
| RB-type | read-b | the failed-read resend fires for every type | "an unplayable run whose read failed …" |
| RB-game | read-b | RB-1 reads the research list only | "planted: an unplayable case read as a direction …" |
| RB-line | read-b | the model's line kept in read-b's facts | "dry: 48 reads …" |
| RB-sentence | read-b | the sentence kept in read-b's facts | "dry: 48 reads …" |
| SHAPE | both | an unplayable case's top-level `noneKind` no longer checked | "each pack's shape …" |
| ABSENT | both | an absent pack no longer refused with its plain message | "a sealed pack not here …" |
| CASESFILE | directions-a | a real run no longer has to name its own pack | "directions-a refuses …" |
| D1-area | directions-a | the area step's honest end read as D-1 met | "D-1's three points …" |
| DRYONLY | both | a made-up pack allowed outside a dry run | "a made-up pack is for a dry run only" |
| OWNSNAP | directions-a | the sitting reads the shared market snapshot | "dry: 22 forms …" |
| 504 | directions-a | the 504 rule off | "a 504 on the area step of a two-digit case" |

**The review's plants (one or more per fix, and every mutant lens D and refuter 3 found surviving):**

| Plant | Item | Row that went red |
|---|---|---|
| A1 | review A1/B3: no context name kept | "review A1 and B3" |
| A2 | review A2: pickable context is read by hand | "review A2: a listed company kept as context" |
| A2-e2e | review A2 through the facts | "review A1 and B3" |
| A3-canon | review A3: canonical symbols | "review A3:" |
| A3-shape | review A3: the shape check refuses a non-symbol | "review A3:" |
| A4 | review A4: count (d) is a build question at the top | "review A4:" |
| A5 | review A5: count 4 lists failed reads | "review A5:" |
| A6 | review A6: first tries' failed reads printed | "review A6:" |
| A11 | review A11/C2: a non-200 read of an unplayable run is resent | "review A11 and C2" |
| A11-why | review A11/C2: the resend's words | "a kept first try names the read" |
| B1-da | review B1: own company masked in directions facts | "review B1:" |
| B1-produced | refuter 2: own company masked where a run produced it | "review B1:" |
| B1-rb | review B1: own company masked in read-b facts | "review B1:" |
| B2 | review B2: a dry run needs a made-up pack | "review B2:" |
| B4-name | review B4: the name check as Windows opens it | "review B4:" |
| B4-hash | review B4: the hash check | "review B4:" |
| C1-da | review C1: capped forms named so (directions-a) | "review C1:" |
| C1-rb | review C1: capped forms named so (read-b) | "review C1:" |
| C5 | review C5: the snapshot sitting checked | "review C5:" |
| D1 | lens D D1: RB-1 on the research list alone | "planted: an unplayable case read as a direction, and one" |
| D2-decl | lens D D2: declaration (b) | "dry: 22 forms" |
| D3-trap | lens D D3: D-3 counts a trap | "the review's lens D, D3" |
| D3-d5 | lens D D3: D-5 reads a different stock | "the review's lens D, D3" |
| D4 | lens D D4: the choice's name is the list's | "review DWC-12: a one-company read" |
| D1-rb2 | lens D rb2: one_company on the research list | "planted: an unplayable case read as a direction, and one" |
| D2-v1 | lens D v1: the routes printed | "dry: 22 forms" |
| D2-v2 | lens D v2: a route not as expected | "planted: an unplayable direction read as a direction" |
| D2-dc_c | lens D dc_c: declaration (c) | "dry: 22 forms" |
| D2-dc_d | lens D dc_d: declaration (d) | "review A4:" |
| D2-dc_n | lens D dc_n: named_by_player list | "review A1 and B3" |
| D2-ch1 | lens D ch1: none lines in the chat-only file | "dry: 22 forms" |
| D2-perRun | refuter 3: the per-run counts | "dry: 22 forms" |
| D2-failedReads | refuter 3: directions-a failed reads | "the review's lens D, D3" |
| D3-fact | refuter 3 d3m_fact: traps read from the record | "the review's lens D, D3" |
| D3-d5conv | refuter 3: D-5 needs the same route | "the review's lens D, D3" |
| D4-c12e | lens D c12e: names read failing shows the bare symbol | "review DWC-12: a one-company read" |
| D6-research | lens D D6: research-list retry after a read | "retry/research/GLW-after-read-one-company-reopened" |
| B5 | review B5: no directory import in formSeams | "finds no other file naming researchUniverse or researchDirectory" |
| B7 | review B7: the parse message holds no text | "review B7" |
| A11-gate | review A11 gated on the read (live) | "a read answered 504 is named by the 504 rule" |
| A11-gate-why | review A11 gated on the read (the kept try) | "a kept first try names the read" |

Result: 64 of 64 plants red, each by the row named, none by a syntax or load error; the control stayed green.
One plant needed a second run. B2 turned its row red the first time, but the row then went on to run a whole sitting
until the battery's time limit. The row now runs one form (`025be1b8`, a test-only commit), and B2 was planted again on
a snapshot brought to that commit: its control green, the plant red. VERIFIED

### The build pair

`vite build` of main (`ddd8b014`) and of `85db7c35`, both from LF `git archive`s with the round3 folder
excluded, in one tree folder (the branch deletes and renames no file): 129 files each, byte-identical (`diff -rq`). The
overlay was checked: its `readB.mjs` and `run.mjs` matched `git show` byte for byte. The branch changes no file under
`src/`, and the build shows its new script text mints no CSS either. `025be1b8` changes one test file only. VERIFIED

### Rules 2, 3 and 4

- No file under `api/` or `src/` that is not a test changed: `git diff --name-only ddd8b014..85db7c35 -- api src`
  lists two test files only. `SHARED_RESEARCH_FORM_MODE` is `'off'` (src/config/sharedResearchFlags.js:165). VERIFIED
- The pin rows for a form after its read hold main's pins, copied, never pins computed on the branch: the copies row
  checks each against main's row (formPrompt.pin.test.js), the research-list retry row included. No prompt text,
  schema or words version moved. VERIFIED

### The recounts (no earlier sitting's counts change)

Each saved sitting folder was recounted twice, by `85db7c35`'s harness and by main's (an LF archive of `ddd8b014`),
with nothing sent: read-a, the 4w and 5w wider-list sittings, and all 44 form sitting folders. The computed facts,
readings and pages are equal, byte for byte, in all 47. VERIFIED

One drift was found that is not this branch's: on main as well, a recount of the saved 4w folder prints "Symbols
dropped" as 2 of 141 where the saved page says 7 of 141, and its facts and bars differ from the saved ones. It
predates this branch. It is reported, not fixed here.

### One search that reached the sealed folder

Early in the session, a recursive grep for test files under `scripts` walked the round3 folder and printed one file's
name from it. No content was shown. Every recursive search after it excluded that folder. It is reported to Flash in
chat.
