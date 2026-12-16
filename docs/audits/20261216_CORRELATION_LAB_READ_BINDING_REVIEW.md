# Correlation Lab: "Explain this read" explains only the read on screen, and each stock counts once (prompt B). Review record

16 Dec 2026 (US Central). Branch `claude/correlation-lab-read-binding`. Base: `main` `ddd8b0148fab0b4c82f5b122893877b57f621b22`.

Heads under review:
- `4c0e26e45a728513a3182708e55e58b3d1e2bd7f` for lenses A, B, C and E.
- `42251a35678e51da74a64f5c82dab8a2632b9288` for lens D.
- Code final at `562376d9c707a8dbdc6aba7a6fba44c0ca323cd3`. This record is the only later change.

Line numbers refer to the final code at `562376d9c`. Later commits change only this record.

This is the BUILD_RULES §2 review. It covers 14 files: 6 production files (5 under `api/research/`, plus `CorrelationLab.jsx`), 7 existing test files and 1 new test file.

## Verdict

| Check | Result |
|---|---|
| Blockers | None, from any lens |
| Findings handed to refuters | 24 findings: 19 CONFIRMED (8 of them narrowed, confirmed in part, or lowered in severity: A-2, A-4, B-5, E-1, E-2, E-3, TI-4, TI-5), 5 REFUTED |
| Fixed on the branch | C-2 (flag-off row); C-3 / E-1 (colour tokens); E-2 (the one false comment); TI-1 to TI-6 (rows and fixture fixes) |
| Fixed in the pull request text | A-1 / C-1 (an older in-memory copy); B-5 (the full list of visible changes); B-7 ("at most once"); A-3 / E-3 (flag rollback) |
| Left as notes | A-2, A-4, B-6, B-9, C-8, E-4. TI-7 and TI-8 were refuted, but their hardening rows went in anyway. |
| Mutation checks on the final head | 61 of 64 bite. The 3 survivors are T3 and T4, which change nothing for any real client, and T26, which no live payload can reach. Every mutant was restored byte-identically. |
| Full suite and build | In the pull request body. Both ran on the pushed head. |

## How the review ran
- **Five lenses.** Each lens was a separate reviewer working on its own full `git -c core.autocrlf=false archive` snapshot tree. Reviewers were read-only on git and on the shared tree.
  - **A:** correctness
  - **B:** the byte-identical guarantee
  - **C:** the old-tab path and the Lab wiring
  - **E:** scope and the build rules
  - **D:** test integrity. D changes code, so it ran last, on its own trees of the review-fix head and of `main`.
- **Refuters.** Each lens's findings went to a separate refuter on a fresh tree. The refuter's job was to refute each finding with a repro or a code citation.
- **Verdicts.** CONFIRMED means the claim held after an honest attempt to refute it. REFUTED means it did not hold, or it is not a defect under the letter and the founder's rulings of 16 Dec (A to F).

## Findings and verdicts

| ID | Lens | Claim, shortened | Refuter | Severity after refuting | Disposition |
|---|---|---|---|---|---|
| A-1 | A | An instance whose in-memory copy is older than the stored read keeps answering plain Run with it, and the narrator keeps refusing. The draft text said Run recovers. | CONFIRMED, and stronger: any player's forced refresh leaves other warm instances holding an older copy | should-fix, PR text | PR text rewritten: the small "refresh" link clears it; it lasts at most the read's cache life. Raised to the founder as a possible follow-up. |
| A-2 | A | The Lab's own symbol handling keeps dots (`CorrelationLab.jsx:1739`, `:1767`; `correlationGroup.js:37`, `:59`) | CONFIRMED, narrowed: no clash on one screen; an 11-entry box is refused by the server too (`correlation.js:284`) | note | Out of task; listed in the PR's visible changes |
| A-3 | A | After a synthesis rollback with narration left on, stored summaries are still stamped: the button shows and the narrator answers 404 | CONFIRMED | note | PR note. Not reachable today: all Correlation flags are on. |
| A-4 | A | If the store write commits but its promise rejects, there is no stamp and the in-memory copy is not refreshed, so the next Run on that instance meets A-1 (`correlation.js:699-722`) | CONFIRMED, narrowed: needs a warm forced refresh plus a commit-then-reject | note | Recorded here |
| B-5 | B | The PR's list of player-visible changes (ruling B) is incomplete | CONFIRMED in part: two listed items (`membershipHash`, the deep dive's `meta.group`) are not on screen | should-fix, PR text | List rewritten around what the player sees |
| B-6 | B | The custom-ticker error line reads BRK.B while results read BRK-B | REFUTED: the error card renders only when there is no read (`CorrelationLab.jsx:2213`) | note | None |
| B-7 | B | Dotted scans lose their history once, except when the hyphen spelling was already scanned | CONFIRMED. The same exception holds for the deep-dive and explanation caches. | note | PR text: "at most once", with the exceptions |
| B-9 | B | No golden covers the whole stored document | REFUTED as a defect: rule 6 names three things and all three are pinned to `main`'s values; the contract hash pins the whole contract | note | None (an optional extra) |
| C-1 | C | Same as A-1, plus two instances computing the same read at once | CONFIRMED; merged with A-1 | should-fix, PR text | PR text names both causes |
| C-2 | C | No row pins the narration flag off, so the partial-line gate's flag check is uncovered | CONFIRMED | should-fix, test | Fixed: flag-off jsdom row (`42251a35`); mutants L12 and L13 bite |
| C-3 | C | BUILD_RULES §10: the new colours do not come from the `--ft-*` tokens | CONFIRMED; nit (the token values are the same colours) | nit | Fixed: `cssVar('text-muted')` and `cssVar('amber')` (`CorrelationLab.jsx:2275`, `:2298`) |
| C-8 | C | The hint "(e.g. AAPL, BRK.B)" keeps the dot while results show BRK-B | CONFIRMED | note | Left: changing it would be a new player line. The PR says so. |
| E-1 | E | Same as C-3, plus the partial card's `${GOLD}22` border | CONFIRMED by the letter; nit | nit | Fixed with C-3: the partial card uses the plain card style |
| E-2 | E | Stale comments in changed files | CONFIRMED in part: the custom-vs-group comment in `correlation.js` became false. The rest are dated labels; the scan comments were approved scope in Phase 0. | nit | Fixed the false comment and "canonical app-form" (`42251a35`); rest left |
| E-3 | E | The partial-read line promises an explanation that a re-run cannot give when synthesis is off | CONFIRMED only after a rollback. The S&P sub-claim was REFUTED (that failure is transient). | note | PR note. The letter asks for the line on partial reads. |
| E-4 | E | The client keeps dots | REFUTED as a defect: disclosed in Phase 0 and approved; every server site the letter names uses `canonicalSymbol` | note | None |
| TI-1 | D | The only partial-read jsdom row used a partial read that carries a hash, which the server never sends. Mutant T25 (line shown only with a hash) survived. | CONFIRMED | should-fix | Fixed: a second row with the server's shape (no hash). The hash-bearing row stays, because it guards the `!partial` half of the button gate. T25 bites. |
| TI-2 | D | The boundary file's flag mock did not pin narration, so a narration rollback reds the end-to-end binding row for an unrelated reason | CONFIRMED | should-fix | Fixed: one getter. With the live flag flipped off, the file stays green. |
| TI-3 | D | Every self-row fixture was SPX, so mutant T19 (filter by the SPX name) survived | CONFIRMED | should-fix, low end (nothing outside tests reads `topDrivers`) | Fixed: a row whose self row is XLE. T19 bites. |
| TI-4 | D | No binding row went through the no-docId fallback (`correlation-narrate.js:178-184`), so mutant T1 survived | CONFIRMED | nit, lowered (no live client reaches it) | Fixed: a row with no docId, refused first and then served with the right hash. T1 bites. |
| TI-5 | D | Two hash rows depended on an earlier row and failed when run alone | CONFIRMED as fact | nit, lowered (the failure is always loud; file order is fixed) | Fixed: each row seeds its own stored read. Both pass alone. |
| TI-6 | D | Two self rows, the second past table place 10: mutant T18 survived | CONFIRMED | nit | Fixed: a two-self-row row. T18 bites. |
| TI-7 | D | The wrong-hash fixture is all f's, so a prefix-only compare (T2) survived | REFUTED: it needs a 48-bit prefix collision, and there is nothing to gain from one | none | A near-miss row went in anyway as hardening. T2 bites. |
| TI-8 | D | Three red-on-main failures were TypeErrors | REFUTED: each comes from the missing feature itself | none | Leading checks added anyway, so those reds now read as plain assertions |

## What changed after the review
- **`42251a35`:**
  - Token colours in the two new Lab lines.
  - The partial card uses the plain card style.
  - Two comments in `correlation.js` corrected.
  - The narration-flag-off jsdom row.
- **`562376d9c`:**
  - Rows for TI-1, TI-3, TI-4, TI-6 and TI-7.
  - The boundary file pins narration on (TI-2).
  - The two hash rows seed their own stored read (TI-5).
  - Clearer reds on `main` (TI-8).
  - A non-string member is refused, not thrown on.
- **No production behaviour changed after the review.** The only production edits were colours with identical values, and comments.

## Mutation checks (final head `562376d9c`)
Each mutant was applied to one production file and run against that file's tests. The harness then restored the file and checked the restore by sha1. The diff hash and `git status` were the same before and after the run.

| Group | Mutants | Bite | Survive |
|---|---|---|---|
| Narrator binding | N1 to N6 | 6 | none |
| Summary contract | S1 to S4 | 4 | none |
| Ticker rule and cache key | K1 to K6 | 6 | none |
| Deep dive (stamping, survivors, stored flag) | D1 to D12 | 12 | none |
| Scan | C1 | 1 | none |
| Lab | L1 to L13 | 13 | none |
| Lens D's own mutants | T1 to T4, T6 to T11, T14 to T20, T22 to T26 (22) | 19 | T3, T4, T26 |

The survivors:
- **T3** (loose equality) and **T4** (trimmed, case-folded compare): no client sends a value that tells them apart from the code. The Lab sends the served hash or nothing.
- **T26** (send the hash only along with a docId): every payload has carried `meta.docId` since 12 Jul 2026, and stored reads expire at the next close plus 30 minutes.

The rows for TI-1, TI-3, TI-4, TI-6 and TI-7, and the non-string member row, were each checked against the mutant they target: T25, T19, T1, T18, T2 and T15 all bite.

## Red on main, green at head
- **On `main`:** the head's 8 test files run against `main`'s code give 34 failed and 272 passed (306 rows). Every failure is an assertion that names the missing behaviour.
- **At head:** 306 of 306 pass.
- **Rows that pass on both:** the "nothing changed" rows, each guarded by a mutant that kills it:
  - dot-free cache ids
  - the byte-identical golden
  - narration cache id pins
  - hash-move pins
  - the "every other failure keeps today's line" rows
  - the flag-off row
  - the non-string member row

## Out of task (reported, not fixed)
- `api/research/fetchDriverSeries.js:93-94`: the comment says member rows are keyed by the dotted app form. Its only caller now passes hyphen symbols, so the comment is false. `:87` is dated.
- `api/_utils/symbolNormalize.js:2`, `:14` say "the app uses dots". This disagreed with the house form before this branch.
- `api/research/correlationChanges.js:2` (and its test, line 2) and `src/config/featureFlags.js:1089` keep "Since your last scan" in comments. Disclosed in Phase 0.
- The Lab's own dot handling: `CorrelationLab.jsx:1739`, `:1767`, `:1769`; `correlationGroup.js:37`, `:59`.
- The "refresh" link (`CorrelationLab.jsx:2593`) reruns what is in the input boxes, not the read on screen.
- `api/research/correlation-scan.boundary.test.js:687` clears `failSet` outside a `finally`. Under a shuffled order, later scan rows inherit it. `main`'s file alone fails 17 to 18 rows under some seeds.
- `vitest.config.js` comment counts: unverified, and not in this diff.
