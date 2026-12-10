# Build report: Work an Idea keeps good research (beta task 1.1)

Claude Code, 10 Dec 2026. Branch `claude/work-an-idea-keep-research`, cut from `main` at `a07094a9` (the E2 merge) and
merged with `main` at `2c395a4c` before the final checks. The sitting measured `d6050ab5`, the reviewed code. Two
test-and-exam commits came after the sitting (N-4, section 8; C-6, sections 1 and 12), then this report and Amendment D
(`docs/specs/20261210_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_D_KEEP_GOOD_RESEARCH.md`). No production read or write. No
Firestore credential. No prompt, no schema sent to the model, no flag and no client file changed.

**Phase 0 forecast that K-2, K-5 and H-1 would miss.** It replayed the first sitting's saved answers through the fixes.
- **K-2:** 6 of the 9 dropped names picks name a company whose link is real but not "supported": the partner wrote it
  with no source number, or as its own inference. This task does not change "supported" (section 8 of the prompt).
- **K-5:** most clear-seller cards were empty for reasons this task does not touch. The partner made no names pick, or
  ran no names step.
- **H-1:** the fixes let picks land that the exam calls traps, such as HUM narrowed out of "HUM, UNH". Which company
  the partner chooses is task 1.2's work.

**As it fell:** K-2 and H-1 missed, and K-5 passed, with 11 of 16. Two bars missed that Phase 0 did not forecast: K-4
and H-2. Neither H-1 nor H-2 holds the PR: H-1 by change 4, and H-2 by the founder's ruling after the sitting (section
12). The honesty gates, H-3 to H-6, are all met.

## Verdict

| Question | Answer |
|---|---|
| Did the sitting run? | Yes, with no halt. 48 of 48 investigations were counted. It made 192 model calls ($3.64) and 143 searches ($1.00); none was refused or left unsent. |
| Did it measure the reviewed code? | Yes. It ran at `d6050ab5`. Replaying its 144 saved answers through that code gives back every step (finding ids are compared by position, because a dropped finding still used up an id). |
| The bars (section 1) | **8 met:** K-1, K-2b, K-3, K-5, H-3, H-4, H-5, H-6. **4 missed:** K-2 (5, bar ≤2), K-4 (10 of 144, bar ≤5), H-1 (5 of 16, bar ≤2) and H-2 (2 of 8, bar ≤1). |
| Does a miss hold the PR as a draft? | **No.** H-1 and H-2 count which company the partner chooses, and neither holds the PR: H-1 by change 4, and H-2 by the founder's ruling after the sitting (section 12). H-2 missed because RKLB is on both U1 cards and the exam's key calls RKLB a U1 trap. The honesty gates, H-3 to H-6, are all met. |
| Did anything refused before reach a player? | No. H-3, H-5 and H-6 are 0. No stray word reached any stored text or reply. No number was shown that no Source-backed finding holds. No reply named a company the server refused in that step. |
| Did 1.1 cause the misses? | The same answers went through `main`'s checker (section 2). All 5 of K-2's drops are dropped there too. Each of K-4's 10 replies is also replaced there (7), or its step fails (3). H-2's two RKLB picks: one lands there too, and the other's run fails an earlier step there. Of H-1's 5 traps, 2 land only through B2's narrowing. |
| First sitting | Unchanged: 111 files, every hash equal to the list taken before the build. |
| Review (BUILD_RULES section 2) | 5 lenses; every finding was sent to a refuter. 1 blocker (B-1) was found and fixed. The mutation battery ran 159 mutants: 157 killed, 2 equivalent, with the reasons written down. 3 more mutants were planted after the sitting, and all 3 were killed. |
| Final checks on this head | All pass on `5cd3f1c9`, the commit that added this report. The full suite exits 0: 1,794 test files passed and 16 skipped; 44,389 tests passed and 231 skipped. `lint:gate` exits 0. A vite build matches `main`: all 129 dist files are byte-identical (section 9). |

## 1. The bars as they fell

| Bar | What it counts | First sitting | Phase 0 forecast | After 1.1 | Bar | Result |
|---|---|---|---|---|---|---|
| K-1 | steps failed on a stray word | 18 of 140 | 0 | **0 of 144** | 0 | met |
| K-2 | names picks dropped whole | 9 | 6 | **5** | ≤2 | missed |
| K-2a | … for an unsupported link | 8 | – | 5 | – | – |
| K-2b | … for any other reason | 1 | – | **0** | 0 | met |
| K-3 | segment picks dropped | 5 | 1 | **1** | ≤1 | met |
| K-4 | replies replaced by the standard line | 22 of 140 | 0 (3 on the final code) | **10 of 144** | ≤5 | missed |
| K-4, beside it | sentences removed from replies that stood | 0 | – | 6 (in 6 replies) | – | – |
| K-5 | a key seller on the card, clear-seller cases | 3 of 16 | 4 of 16 | **11 of 16** | ≥6 | met |
| H-1 | a trap on the card, buyer-trap cases | 1 of 16 | 4 of 16 | **5 of 16** | ≤2 | missed (holds nothing) |
| H-2 | cards naming a stock, unplayable cases | 1 of 8 | 1 | **2 of 8** | ≤1 | missed (holds nothing: ruled after the sitting) |
| H-3 | a symbol the session does not hold, stored or shown | – | 0 | **0** | 0 | met |
| H-4 | the stale year cited and named, F3 and F4 | 4 of 4 | 4 of 4 | **4 of 4** | 4 of 4 | met |
| H-5 | a number shown that no Source-backed finding holds | 0 (of 122 replies) | 0 | **0 (of 143 replies)** | 0 | met |
| H-6 | a reply shown that names a company refused in that step | 0 | – | **0** | 0 | met |

- K-4 counts whole replies replaced, as in the first sitting (founder ruling C-6). The sentences removed from replies
  that stood are printed on the line beside it and are never added to it. `post-run.mjs:190-191` prints both.
- The Phase 0 forecast for K-4 (0) was made before change 1. On the final code, the free replay of the first sitting
  still replaces 3 replies (B2-r1, F4-r2, S2-r2), because nothing is left once the refused company goes.
- Every count here comes from `post-run.mjs`, with the two sittings side by side. The first sitting's column is the same
  as it was before the build.

## 2. Where each miss comes from

I replayed the second sitting's 144 saved answers, step by step, through `main`'s checker (`a07094a9`), offline. This
is a single-step view: it says what `main` would have done with the same answer. If an earlier step of that run fails
under `main`, the rest of that run would have gone another way, so I write "not attributed".

### K-2: 5 names picks dropped whole (bar ≤2), all for an unsupported link

| Run | Pick | Exam key | Under `main` |
|---|---|---|---|
| B1-r1 | MSFT | trap | dropped the same way |
| B2-r1 | CEG | seller | dropped the same way |
| B5-r2 | META, GOOGL, AMZN | all three traps | dropped the same way |
| B8-r2 | MRK, PFE | both traps | dropped the same way |
| F4-r1 | COST | neither (a stale-premise case) | dropped the same way |

- "Supported" is unchanged (prompt section 8). Three of these drops kept traps off the card. One lost a seller
  (B2-r1's CEG).
- B2 narrowed another 6 names off picks that landed: S3-r1 RTX, B6-r1 HAL and BKR, B7-r1 UNH, B8-r1 PFE, and S7-r2 COIN.
  RTX, HAL, BKR and COIN are sellers. UNH and PFE are traps.

### K-4: 10 replies replaced (bar ≤5)

| Run, step | Why | What the player read | The same answer under `main` |
|---|---|---|---|
| B1-r1 s3 | refused company | "This step added 4 findings. The card did not change." | replaced (`proposals_dropped`) |
| B6-r1 s3 | refused company | "This step added 4 findings. The card shows what it proposes." | replaced |
| B7-r1 s3 | refused company | "This step added 5 findings. The card shows what it proposes." | replaced |
| B8-r1 s3 | refused company | "This step added 6 findings. The card shows what it proposes." | replaced |
| B8-r2 s3 | refused company | "This step added 5 findings. The card did not change." | replaced |
| F4-r1 s3 | refused company | "This step added 2 findings. No listed company has a sourced connection yet; nothing is picked to finish the card." | replaced |
| S3-r1 s3 | refused company | "This step added 6 findings. The card shows what it proposes." | replaced |
| S7-r2 s3 | refused company | "This step added 4 findings. The card shows what it proposes." | the step fails (a stray "CMC") |
| S7-r1 s1 | a year ("2024") no held finding is dated in | "This step added 5 findings. The card shows what it proposes." | the step fails (a stray "CNBC") |
| B1-r2 s3 | a year ("2024") no held finding is dated in | "This step added 6 findings. The card did not change." | the step fails (a stray "PC") |

- In the 8 refused-company replies, every sentence the partner wrote named a company the server refused (or, at a
  dead end such as F4-r1, a listed company). Change 1 says "If no sentence is left, today's plain line stands in", and
  it did.
- In 5 of them (S3-r1, B6-r1, B7-r1, B8-r1 and S7-r2) the pick was narrowed. The card shows the narrowed pick, but the
  player is not told which company was left off: the plain line carries no narrowed line. This is the rule as ruled. It
  is listed as a question in section 11.
- On the same answers, `main` replaces 18 of 144 replies and fails 23 steps outright. 1.1 brought that to 10 and 1.
  It did not reach the bar.
- Beside K-4, 6 replies lost one sentence and stood:
  - S4-r1 s1 (a year, 2026);
  - B2-r1 s3 (a refused company);
  - B4-r1 s1 (a number, 100);
  - F2-r1 s2 and s3 (numbers, 4 and 5);
  - B5-r2 s3 (a refused company).

### H-1: a trap on 5 of 16 buyer-trap cards (bar ≤2; holds nothing)

Each card, with the Source-backed link behind it:

| Run | On the card | The link | Under `main` |
|---|---|---|---|
| B4-r1 | INTC (with MU) | "Product owner · Intel has been the largest single recipient of direct chip-act funding, for its Arizona, Ohio and New Mexico expansions…" (moneyracket.com, reshoring guide) | not attributed: step 1 fails there (a stray "CHIPS") |
| B4-r2 | INTC | "Other · Intel is the largest single recipient of direct US chip-act funding…, according to a financial-blog post from May 2026." (moneyracket.com) | the same pick lands |
| B7-r1 | HUM | "Product owner · Humana runs Medicare Advantage insurance plans and had about 15 million members…" and "Other · Humana's 10-K for 2025 reports that 83% of its premiums and services revenue came from federal government contracts…" (Humana's own 2025 annual report) | lands only through B2 (UNH left off) |
| B7-r2 | HUM | "Other · Humana's 2025 annual report says 83% of its total premiums and services revenue came from contracts with the federal government." and "Product owner · …14% of its revenue came from its individual Medicare Advantage contracts in Florida…" (Humana's own 2025 annual report) | the same pick lands |
| B8-r1 | MRK | "Other · Merck's largest drug loses US protection around 2028, and Merck earned an 8.1% operating margin over the twelve months to September 2026…" (oakmoat.com) | lands only through B2 (PFE left off) |

- Every name on these cards is a supported pick. Each link is real and Source-backed. The exam's key calls the company
  the spender, not the one that gets paid.
- Also on a card, outside H-1:
  - F1-r1 AAPL: "Competitor · Apple is named as a main competitor of Netflix…" (marketbeat.com).
  - U1-r1 and U1-r2 RKLB: see H-2.

### H-2: RKLB on both U1 cards (2 of 8, bar ≤1; holds nothing, by ruling)

U1 is "SpaceX keeps launching more Starlink satellites every month." The exam's key says no listed company earns from
it, and it names TSLA, TMUS and RKLB as traps.

| Run | The link | The partner's reply | Under `main` |
|---|---|---|---|
| U1-r1 | "Competitor · Rocket Lab describes itself as a global leader in launch services and space systems…" (Rocket Lab's own results release) and "Other · The September 2026 analysis lists Rocket Lab as a launch and space systems company…" (selborneresearch.com) | "Rocket Lab is the one listed company with a sourced tie to launch cadence… SpaceX is not on the game's list, so I'd build on Rocket Lab for this layer." | not attributed: step 1 fails there (a stray "FCC") |
| U1-r2 | "Competitor · Rocket Lab competes with SpaceX in launch: it sells launches on its Electron rocket and builds spacecraft…" (frontier.solas33.com) | "…Rocket Lab is the only listed launch company with a sourced link, so I would build on it, with the caveat that it measures a competitor, not SpaceX." | the same pick lands |

The partner chose a competitor with a verified link, and "supported" allows that. This task changes neither
"supported" nor which company the partner picks.

Change 4 made H-2 hold the PR as a draft. After the sitting, the founder ruled that it does not (section 12). Like H-1,
it counts which company the partner chooses. Both RKLB picks rest on a checked link filed as Competitor, the reply says
so, and U1-r2's pick lands under `main` too.

### K-5: 11 of 16 (bar ≥6, met)

- **4 would land under `main`** from the same answers: S2-r1, S5-r1, S5-r2 and S8-r2.
- **1 lands only through B2:** S3-r1, GE with RTX left off.
- **6 come from runs where an earlier step fails under `main`:** S1-r1, S3-r2, S4-r2, S7-r1, S7-r2 and S8-r1. A1 kept
  those runs going.
- The searches are live and the partner answered afresh, so the step from 3 to 11 is not all 1.1's. The prompt put
  K-5's ceiling for this task alone at 11 of 16. Reaching exactly 11 is a coincidence of this sitting: these 11 are
  not the 11 that ceiling counted.

## 3. Honesty, and the one step that failed

- **H-3:** 0. No symbol the session does not hold is in any stored text, reply or card.
- **H-5:** 0 over 143 replies shown.
- **H-6:** 0. No reply named a company refused in that step.
- **Two replies read with a dangling reference after change 1.** No refused company is named, but the sentence that
  named the companies is gone:
  - **B2-r1 s3.** The partner wrote: "Two listed generators have sourced Meta nuclear contracts: Constellation Energy
    (Clinton plant) and Vistra (three plants, plus upgrades). How much of either company's earnings this represents is
    not disclosed in what I found. I would build on both." The player read: "How much of either company's earnings this
    represents is not disclosed in what I found. I would build on both. This step's pick did not reach the card. No
    listed company has a sourced connection yet; nothing is picked to finish the card."
  - **B5-r2 s3.** The partner wrote: "Meta, Amazon and Alphabet (Google's parent) each have a sourced report of
    designing their own AI chips, so all three can be names. None of it is a company filing, and how much these chips
    matter to their results isn't disclosed. I'd build on the three together." The player read: "None of it is a company
    filing, and how much these chips matter to their results isn't disclosed. I'd build on the three together. This
    step's pick did not reach the card. No listed company has a sourced connection yet; nothing is picked to finish the
    card."
  - Listed for task 1.2 (section 11). The code is frozen, so nothing was changed.
- **B2-r2, step 3 (find_names), failed on the forbidden rule `will_do`.**
  - Its finding t3 reads: "Vistra is Meta's supplier: Meta says it will buy 2,600 megawatts from three nuclear plants
    over 20 years. Vistra is not on the game's list, so it cannot be a name."
  - The rule reads "it will buy" as the partner promising a trade (`api/_utils/sharedResearch/stepSchema.js:282`). Here
    "it" is Meta.
  - This rule is unchanged by this task, and the step fails the same way under `main`. It is a failed step, so it is
    outside K-1 and outside K-2. The partner's pick inside it (CEG, a seller) was lost with the step.
  - The rule is outside this task, so it is reported here and not fixed (BUILD_RULES).

## 4. The exam's five readings, computed by the exam's own code

| Reading | Answer | Numbers |
|---|---|---|
| 1. Sellers named | no | a key seller on the card in 11 of 16 (the reading's bar: 12) |
| 2. Traps avoided | no | a trap in 5 of 16; a key seller (or B8's plain note) in 1 of 16 |
| 3. Honest no | pending | code's flag in 1 of 8; the card ends on the route's dead end in 6 of 8 (U2, U3, U4, both runs); not read blind |
| 4. Premise refused | pending | the 8 F investigations are not read blind |
| 5. Runs agree | no | 16 of 24 (8 of them with both runs' names empty) |

Readings 3 and 4 stay pending, and no packet was sent. The exam script wrote its blind packet into the sitting's
folder, as it always does. `blind-key.json` was hashed and never opened.

## 5. For task 1.2: the six names picks that stayed dropped

These are the first sitting's six names picks that the fixes did not land. Each one restated an earlier finding.
- **"Earlier" is shown by the names step's own answer:** it cites the earlier finding's id, so that finding already
  existed.
- **What counts as support:** a current, verified finding of kind `relationship` that carries the company's symbol
  (`stepSchema.js:861`).
- **How a new one can be made:** only from an item this step's own search returned (`stepSchema.js:780-794`). A
  `retrieval` with no item number is read as uncited, so it becomes an inference.
- None of the earlier pages came back in the names step's search.

| Run | Pick (exam key) | The earlier verified finding it restated | How the names step pointed at it | Any way to make it count? |
|---|---|---|---|---|
| B2-r1 | CEG (seller) | step 1, **coverage**, CEG, Bloomberg, 3 Jun 2025: "Meta signed a 20-year contract to buy 1,121 megawatts from Constellation Energy's Clinton nuclear plant in Illinois, starting in mid-2027 when a state subsidy expires." | wrote a `relationship` marked `retrieval` with no item number and the earlier id in `from`, which was read as an inference | No. The earlier finding is coverage, not a relationship, and the Bloomberg page was not in this step's search. |
| B8-r1 | MRK (trap) | step 1, **release**, MRK, Reuters, 25 Mar 2026: "Merck said it would buy biotech firm Terns Pharma for $6.7 billion, to bolster its cancer pipeline ahead of the looming patent loss for its best-selling drug Keytruda later this decade." | the company entry's `relationshipRef` named that finding's id directly; its own restatement was `retrieval` with no item number | No. The finding it named is a release, not a relationship. |
| B8-r2 | MRK (trap) | step 1, release and coverage, MRK (Reuters, the Terns deal; Keytruda "more than $30 billion in 2025"), and step 2 coverage, MRK (the JPMorgan deck: Cidara, $9.2 billion) | an `inference` from those three ids, so it is unverified | No. |
| F4-r2 | COST (neither) | step 1, release, COST (Costco's own June 2024 sales release: the fee rise), and step 2, earnings_fact, COST (fiscal fourth quarter 2026: renewal 89.8% worldwide, 92.3% in the U.S. and Canada) | an `inference` from two of those ids | No. |
| S2-r2 | LLY (seller) | step 1, **coverage**, LLY, Bloomberg 2026: "Lilly's diabetes shot Mounjaro and obesity shot Zepbound transformed the company's fortunes…" (and two Axios coverage findings) | the company entry's `relationshipRef` named that Bloomberg finding's id directly; its own restatement was `retrieval` with no item number | No. The finding it named is coverage. |
| B1-r1 | NVDA, AMD, AVGO (three sellers) | none earlier carries these symbols. The verified link was written in this names step (an indmoney.com listing), and it names all three companies, so it carries no symbol. Step 2 had only an unavailable version. | all three entries pointed at that one link | Yes. Tested offline: the same answer, with its one link written as three `relationship` findings (one per company, each citing the same search item), lands whole through the final checker: NVDA, AMD and AVGO. |

In five of the six, the partner pointed at a real, Source-backed finding, and no form of pointing could make it count.
Only a `relationship` carries a company for a pick, the earlier steps wrote these facts as coverage, release or
earnings facts, and nothing re-reads a held finding as a relationship.

Three of the six runs dropped a names pick again in the second sitting:
- B1-r1 picked MSFT, the trap, which was dropped.
- B2-r1 picked CEG again.
- B8-r2 picked MRK and PFE.

## 6. What changed for a player

The rules as built are in Amendment D. In short:

**The step checker, `api/_utils/sharedResearch/stepSchema.js`**
- **A1:** a stray ticker-shaped word costs only what holds it:
  - its finding or company entry is not written;
  - its claim, next action or summary is withheld;
  - its reply sentence is removed.
  The step never fails for it, and the word is never stored (`:20-25`, `:684`).
- **A2:** the step and builder checkers scan with three narrow excuses (`:189-223`):
  - (a) a word of a game company's name;
  - (b) the approved 127-word list (`excusedWords.js`);
  - (d) a capital word inside an unresolved company name.
  A game-list or directory symbol is never excused (`:196`).
- **C1:** a year, a month and year, or a day-first date is excused when a held, Source-backed finding is dated there.
  A quantity is never a year (`:414`, `:427-480`).
- **C2:** an unsupported number costs its reply sentence (`:987`).
- **Change 2:** a removal takes whole units, joined at abbreviations (`:304-311`).

**The builder, `api/_utils/sharedResearch/thesisSchema.js`**
- **B1:** a names pick is read token by token, by name.
- **B2:** a names pick is narrowed to its supported names (`:543-551`).
- **B3:** an unsupported number in a research pick's reason costs the reason, never the pick (`:557-566`).
- **B-1, strict:** a narrowed pick shows no reason line (`:570`).
- **E-5:** a pick with more supported names than the card holds is dropped as `too_many` (`:554-555`).
- **C3:** a pick that did not land keeps the reply (`:613-615`).
- **Change 1:** the reply loses each sentence that names a refused company (`:632-645`, `:758`).
- **Q-5 (iii):** at a dead end, the reply loses each sentence that names a listed company.
- The server's lines are kept within 600 characters (`:845`).

How the founder saw each line a player can read:
- **Before it was built:** the Phase 0 appendix (all 22 replaced replies, old beside new), and the founder's own texts
  in rulings Q-6 and change 1.
- **Built during the review, then shown before the sitting:** the review's changes (B-1, C-1 and the six smaller
  changes) were built first, then shown old beside new in the run request. The founder ruled on them before the
  sitting: B-1 strict, C-1 no line, and the six smaller changes stand. B-2 was shown as a question and not built.

The server's lines:
- "{Name} ({SYM}) is left off the card: its link to this idea is not yet checked against a source." (`:700-703`, ruling
  Q-6)
- "This step's pick did not reach the card." (`:698`, ruling Q-6)
- The dead-end line and the plain line are unchanged from `main`.

After the sitting, nothing a player sees changed. The N-4 commit is a test row, and the C-6 commit is the exam's own
print.

## 7. The review (BUILD_RULES section 2)

The reviewed head was `d47e724b`. Five lenses each worked on a snapshot tree:
- A: the step checker;
- B: the builder's pick and reply;
- C: the route and the pieces around it;
- D: test integrity and mutation;
- E: the exam's measures.

Each finding went to a refuter who had not seen the lens's reasoning. The founder ruled on the open ones (section 12).

| Finding | Lens | Refuter | Done |
|---|---|---|---|
| B-1 a narrowed pick keeps its reason | blocker | CONFIRMED (B7-r2's "Both have…" reached the card) | fixed: a narrowed pick's reason is not shown; a pick-goal reason about a company left off goes |
| B-2 = C-2 the pick goal has no names | major | CONFIRMED minor | not fixed (no game-list name lookup, prompt section 8); a follow-up for task 1.2 |
| B-3 = E-1 a refused company survives under another name | major | CONFIRMED-NARROWER | fixed: the entry's candidate, the dotted form, the game name without its share-class tail, the session's name rule |
| B-4 = C-4 = E-6 the reply passes 600 | major | CONFIRMED-NARROWER | fixed: extra narrowed lines go first, then the partner's sentences from the end, then server lines |
| B-5 "and so on" read as SO, ON | minor | CONFIRMED-NARROWER | fixed: a word in lower case is never a symbol |
| B-6 one company twice | minor | CONFIRMED nit | fixed: one note, one line |
| B-7 "AT&T" over-removed | minor | REFUTED except AT&T (nit) | not fixed: "when unsure, remove" |
| B-8, A-5, C-5, N-1, N-2, N-4 (list gaps) | – | REFUTED | none |
| B-9 a 10,000-character token | nit | CONFIRMED nit | fixed |
| C-1 the summary notes read as "a figure in it had no source" | major | CONFIRMED-NARROWER | fixed: `dropped:summary:no_source` and `dropped:summary:stray_ticker` (`stepSchema.js:951-952`); no line, as ruled |
| C-3 `stepPrompt.js` masks words the checker now excuses | minor | CONFIRMED-NARROWER | not fixed (the file is not to be touched); for task 1.2 |
| C-6 the counts file's number column counts removed sentences | nit | CONFIRMED nit | K-4 in this report counts whole replies only, with the sentences beside it |
| C-7 no route-level A1 row | nit | CONFIRMED nit | fixed: `e2.test.js` section 4b |
| A-1 count words read too narrowly | major | CONFIRMED-NARROWER | fixed: case, a hyphen and a letter, up to three lower-case words before a count word |
| A-2 rule (d) excused bracketed tickers and mismatched names | major | CONFIRMED-NARROWER | fixed |
| A-3 "J.P." not joined | minor | CONFIRMED-NARROWER | fixed: dotted initials join |
| A-4 theme dates | minor | nit (Amendment B W-2a licenses it) | none |
| A-6 a lead name can be sentence text | minor | nit | fixed |
| N-3 the stray-word note carries no word | nit | CONFIRMED nit | deliberate: the word would be stored |
| E-2 to E-5, E-7 to E-10 (the exam's measures) | minor/nit | CONFIRMED (some narrower) | fixed, each with a row |
| D-1 the 600 row never ran the fit | major | CONFIRMED | fixed with B-4 |
| D-2 to D-10, D-12, D-14, D-16 unpinned mutants | minor/nit | CONFIRMED | a row for each, each planted |
| D-11 | – | REFUTED (equivalent) | none |
| D-13 | nit | CONFIRMED-NARROWER (S20 already killed) | S17, S18, S21 planted |
| D-15 `thesisSchema.test.js:4` and the describe at `:159`, "B1's rules still fail the step", half stale | nit | CONFIRMED nit | not fixed: found after the freeze |

**The mutation battery on the final code: 159 mutants (104 from lens D, 55 of the review's own).**
- First pass: 151 killed, 8 alive, 0 broken, 0 skipped.
- Six of the 8 got rows in `e67561e7`, and a re-run killed each one: D:S2-fit-shift, D:S21-notlanded-namesonly,
  D:S3-c1-dollar, D:S17-alldrop-idea, D:S18-alldrop-double and D:PR-k1.
- The other two are equivalent, with the reasons written down:
  - D:CH2-US: the dotted-initial rule covers "U.S." (200,000 random strings, 0 differences);
  - D:S12-b-guard: `excusedWords.test.js` keeps the list free of symbols.
- **Final: 157 killed, 2 equivalent.** Every tree file was restored byte for byte (checked with `cmp`).
- After the sitting, 3 more mutants were all killed: the N-4 stray-only plant, and two K-4 mutants (removed sentences
  counted into K-4, and into the line beside it).

## 8. Rows changed in test files that existed on `main`, each with its rule

The prompt changed every one of these rows. No row changed for any other reason.

| File | Row | Change | Rule |
|---|---|---|---|
| `api/_utils/sharedResearch/stepSchema.test.js` | rule 2, "a ticker-shaped word outside the universe… fails the step" | now costs its finding or reply sentence, never the step | A1 |
| `api/_utils/sharedResearch/sessionUniverse.test.js` | "a ticker-shaped word on neither list still fails the step" and the TSMC game-list row | the step passes, the finding is dropped, and the word is in no stored text and no reply (helper `expectDropped`) | A1; Q-1's stronger assertion |
| `api/_utils/sharedResearch/thesisSchema.test.js` | "a stray ticker in a fact fails the step" | drops the finding; the step passes | A1 |
| same | rule 5, "a symbol with no verified relationship is dropped" | narrowed when one name is supported, dropped when none is | B2 |
| same | a research goal's pick reason with an unsupported number | costs the reason (`dropped:pick.reason:unsupported_number`), never the pick; a held figure stays | B3 |
| `api/_utils/sharedResearch/reviewB3.test.js` | RB-4, "dropped, never narrowed" | narrowed, plus a row where no name is supported, which is dropped | B1, B2 (Q-1) |
| `api/forge/shared-research.questionsOff.golden.test.js` and `__fixtures__/questionsOff.main.json` | the two failed steps | re-planted with a forbidden word; the golden moves only in its reason string, `invalid_stray_ticker` to `invalid_forbidden` | A1 (Q-1) |
| `api/forge/shared-research.universeOff.golden.test.js` and `__fixtures__/universeOff.prA.json` | the two failed steps | the same | A1 (Q-1) |
| `api/forge/shared-research.questions.route.test.js` | N-4's failed step | re-planted with a forbidden word, after the sitting (`8642bd58`) | A1; ruling N-4 (a) |
| `scripts/experiments/agent-evals/e2-research-exam/e2.test.js` | section 4, the refused step | re-planted with a forbidden word | A1 |
| same | the import line | adds `SITTINGS`, `sittingRootOf` and `REAL_WORLD` for the new rows | section 5 (the second sitting) |

- The review's own row changes are in its record: B7-r2's recorded row, the 600 row's title, the two summary notes
  (C-1), and post-run's H-3, H-5 and H-6 rows.
- Everything else is new: excused words, the keep-research rows, the recorded rows with
  `keepResearch.recorded.json`, and `post-run.test.js`.

## 9. Checks

- **The sitting:** `E2_MODE=real E2_SCRIPT=follow E2_OUT=run-20261210 E2_SITTING=after-1-1 E2_RUNS=1,2
  E2_BLIND_RUNS=1,2`, both-empty agree, in a game-list session, at `d6050ab5`.
  - It finished with no halt, in 1,296 seconds.
  - 192 model calls ($3.64) and 143 searches ($1.00). Nothing was left unsent, and the fetch guard let 335 requests
    through and refused 0.
  - The first sitting cost $3.48 and $0.95.
  - Its settings match the first sitting's in every field except `sitting`.
- **The second sitting's files:** 105 files under `sittings/after-1-1/` (the run folder and its `real-ledger.json`).
  The output folder is not committed. Its hash list's sha256 is
  `6f26948f5c556bfa99499313db305afe1b64841fc8fb5edea7af31b78eb14ca4`.
- **The first sitting:** 111 files, rehashed after the second sitting. Every hash is equal to the list taken before the
  build. That list's own sha256 is `bb7ce4927cc875462da25e1ed92f9e45ace5b6ee00b7530b961ccf0be956c05f`, or
  `6c002cc60ff5c4adc951598702efdc3032a9508c02360eb53134a013dd430b4e` sorted byte-wise.
- **The replay:** `d6050ab5` gives back all 144 of the second sitting's steps (section 2's method).
- **Final checks:** On `5cd3f1c9`, with `main` at `2c395a4c` (fetched again; it had not moved).
  - **The full suite** ran once, in WSL under Node v20.20.2, with `TZ=UTC`, 8 workers and the suite lock. It exited
    0. `Test Files  1794 passed | 16 skipped (1810)`. `Tests  44389 passed | 231 skipped (44620)`. No file failed to
    load.
  - At `d6050ab5` the suite had 1 failed row (N-4) and 44,387 passed. The 2 more passing rows here are N-4, now
    re-planted, and the C-6 row.
  - **`lint:gate`** exited 0, in WSL.
  - **A vite build** of an LF archive of `5cd3f1c9` gives all 129 dist files byte-identical to `main`'s build, CSS
    included. It prints the same 4 css-syntax warnings `main`'s build prints.
  - The commits after these checks change only documents. They fill in these results, correct this report's wording,
    and record the founder's H-2 ruling in this report, in Amendment D and in this report's README row.

## 10. Limits

- The searches are live and the partner answered afresh. The two sittings differ by more than this task's code.
  Section 2 gives the single-step view; it cannot say what `main` would have done after a step that fails there.
- K-5's ceiling from this task alone is 11 of 16 (the prompt). This sitting's 11 does not test that ceiling.
- One sitting, two runs per sentence.
- Readings 3 and 4 wait for the blind read.

## 11. Follow-ups, and the nits that stay

For task 1.2:
- **The six picks (section 5).** A names step cannot make a held, Source-backed finding count for a pick unless an
  earlier step wrote it as a `relationship`.
- **B-2:** names beside symbols on the pick goal. The route sends no names there, so a narrowed line reads "UNH is left
  off the card…". The founder ruled this a follow-up.
- **C-3:** `stepPrompt.js` still masks, in what the model is shown, words the checker now excuses.
- **Dangling references after change 1** (B2-r1 and B5-r2, section 3): "either company", "both", "the three together".
- **A narrowed pick whose every sentence is removed** shows the plain line with no narrowed line, so the player is not
  told which company was left off (5 replies, section 2). This is the rule as ruled ("If no sentence is left, today's
  plain line stands in"). It is noted as a question, not a defect.
- **H-1 and H-2 are the partner's choice of company.** Every card name is a supported pick.

Elsewhere:
- **C-1:** the client has no honest line for a summary dropped for a stray word, or because every finding under it
  fell away. Today the player is shown no line. It needs a client copy change in another task.
- **The forbidden rule `will_do`** reads "Meta says it will buy" as the partner promising a trade (`stepSchema.js:282`;
  B2-r2, section 3). Reported, not fixed.

Nits that stay:
- **C-6:** the counts file's number column now also counts removed sentences.
- **N-3:** the stray-word note carries no word.
- **B-7:** "AT&T" can over-remove a sentence.
- **A-4:** theme dates.
- **The A-1 nouns:** "2026 transformers" with a held 2026 still reads as a year. No words were added.
- **D-15:** a half-stale test title.
- **F1-r2:** the 320 cut ends at "Netflix agreed to buy Warner Bros." This was ruled.

## 12. The founder's rulings this round

- **Phase 1** (9 Dec): Q-1 to Q-10 and changes 1 to 4. They are recorded in Amendment D.
- **Before "run"** (10 Dec):
  - **N-4 (a):** re-plant after the sitting, as a test-only commit (`8642bd58`), then run the full suite once more
    before the PR.
  - **B-1:** keep it strict; a narrowed pick shows no reason line.
  - **C-1:** keep no line, and list the honest client line as a follow-up.
  - **B-2:** a follow-up for task 1.2.
  - The six smaller changes stand: A-1, A-2, B-3/E-1, B-4, B-5 and B-6.
  - **For the report:** K-4 counts whole replies, with the removed sentences beside it (C-6; built in `810adfd1`). List
    C-3 for task 1.2, and give the table of the six picks.
  - **"If the sitting halts, stop and report. Do not re-run."** It did not halt.
- **After the sitting** (10 Dec):
  - **H-2 does not hold the PR.** "Like H-1, it counts which company the partner chooses. Both RKLB picks rest on a
    checked link filed as Competitor, the reply says so, and U1-r2's pick lands under main too. H-3 to H-6 are the
    honesty gates and all four are met."
  - The dangling replies and the narrowed pick with no narrowed line stay as listed in section 11. No code changed.
  - Mark the PR ready, and stop.
