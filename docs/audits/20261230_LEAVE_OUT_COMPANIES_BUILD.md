# Build record: a direction that leaves companies out

**Date:** Wednesday, December 30, 2026, 11:36 PM CT (first written Wednesday, December 30, 2026, 6:14 PM CT; brought up to date after the plan thread's answer of 7:06 PM CT, which is section 12). **Branch:** `claude/leave-out-companies`, a draft pull request on Hold, cut from `origin/main` at `05615a88e`, with main taken in at `d3a6c804a` (the plan check's word round, pull request 1271; none of its 13 files is one this branch changes) and again at `cb2ccb85b` (the Trend Follower's ending, pull request 1273; none of its 15 files is one this branch changes). **The code of this change is frozen at** `f8ac9986ea4b3251b21ecbe9fb9cea68ba03ca20`. The first build's code stood at `d1bd38834`; after it came comment lines (`2c045af3c`), test rows (`ee02e2706`), the merge of main (`cdb64112d`) and three commits of this record, the last of them `5ec21a3bc`. Then came the plan thread's rule on a list that goes on (`703d3f398`), comment lines and test rows after the one reader's look (`8c02fd467`), and one statement that the comparison against the last commit asked for (`f8ac9986e`, 12.4). After that come one commit of test rows only (`b4ae54e3a`), the merge of main as it stood at 10:31 PM CT (`076608b69`) and commits of this record. **Cost:** $0. No model was called, no database was read or written, no request went to the live app, nothing was deployed.

There is no switch for this. It is live the moment it is merged, for every account that has directions. The form's own switch decides who that is, and this build does not touch it.

Lines are those of `076608b69`, and each was read in this session (VERIFIED). What was not seen says so (ASSUMED).

| Asked (the plan thread's page of December 29) | Result |
|---|---|
| The founder's sentence becomes a direction, and the three companies are never its plans (page 1) | **Done**, on both lists (section 1) |
| The 13 sentences that become a direction and the 9 that stay an idea (page 5) | **All 22 come out as the page says**, on both lists (section 2) |
| The area words the model wrote (page 3, point 3) | **Done**, the page's examples as the page says (section 3) |
| A company left out is never a candidate, and is filed as named by the player (point 5) | **Done**, with the control beside each row (section 4) |
| What is stored, what is searched with, what the model reads (points 4 and 6) | **Done** (section 5) |
| What must not move (page 4) | **None of it moved**: 0 differences over 314,712 route comparisons and 1,098,960 search texts (section 6) |
| Planted faults, the page's three among them | **312 planted, each caught by a test and edited back** (section 8) |
| The production build, the full suite once in Linux | **Both pass**: the build runs, and of 74,311 rows in 2,209 test files none fails (section 10) |
| Known limits, said and left (page 5) | Section 11 |
| Questions for the plan thread | Seven, **all answered on December 30** (section 7). Question 1 is built: section 12 |

| Asked (the plan thread's page of December 30) | Result |
|---|---|
| The one change: "and" or "or" after the last name counts only before another phrase or another following word; and the comma half, from the exam's owner | **Built**, both halves, on both lists (12.1) |
| The page's rows | **All come out as the page says**: 12 stay as on main, 6 still count, the Tesla sentence stays an idea. None of the first page's 22 sentences moved (12.2) |
| Rows of my own tests that moved with the rule | **31, each listed** with its answer before and now (12.3) |
| Against the last commit (`5ec21a3bc`) | **Every sentence whose answer differs goes back to what main makes of it,** and each has "and" or "or", or a comma or a slash and a word with a capital, right after the last name of a phrase: 10,202 of 10,202 on the game's list and 36,389 of 36,389 on the research list. Search texts that differ: 0. Other differences: 0. **The first run did not pass**, and one statement was added for it (the row below) (12.4) |
| Against main | **0 route comparisons and 0 search texts differ** in a sentence with no phrase that counts: 210,774 and 455,658 route comparisons, 843,096 and 1,822,632 search texts on the two lists (12.5) |
| One fresh Sonnet reader, one round of mends, then stop | **Done.** 5 findings, no blocker: 2 mended (a missing row, a comment line), 3 written as limits and pinned by rows (12.6) |
| **One code edit after the reader's look** | **One statement** (`asideFrom.js:579`), which no reader read. The first run of the comparison against the last commit asked for it: 6 sentences on the game's list and 7 on the research list did not go back to main, and a sentence can be built that became a direction it had never been. With the statement every sentence that differs goes back to main (12.4). The head without it is `8c02fd467` |
| Planted faults, the page's five among them | **377 planted, 376 caught.** The page's five are caught (60 to 140 rows fail each). The one not caught, the two halves asked in the other order, changes no answer: 0 of 46,512 sentences on each list (12.7) |
| The lint gate, the production build, the full suite once in Linux after the last code edit | **All pass** on `076608b69`, the head with main taken in: 2,209 test files, 74,795 rows, 74,564 pass, 0 fail, 231 skipped (12.8) |
| The other six questions | Nothing changed, as ruled (section 7) |
| Limits that fall away, limits that stay, limits that are new | 12.9 |
| **For the plan thread** | **Three questions** (12.10). The comma half also stops a short run with a capital that is no name ("Aside from Nvidia, AI chip stocks" stays as on main). A mark other than a comma or a slash still lets a phrase count ("chip stocks (other than Nvidia) and its suppliers"). And the statement added after the reader's look: keep it or take it out |

## 1. What the founder's sentence does now

The sentence is "give me other semi stocks aside from NVDA, AVGO, and AMD". Before this build the code turned it into an idea, because it names listed companies, and no plan came out.

| | Before | Now |
|---|---|---|
| What code makes of it, when the model says "direction" | An idea (`names_company`) | **A direction** |
| What is kept on the form | Nothing about leaving out | The three companies left out (NVDA, AVGO, AMD), each with how it was read, and the sentence without the phrase: "give me other semi stocks" |
| What the research is searched with | The whole sentence, the three names in it | "give me other semi stocks" |
| What the model reads | The whole sentence | The whole sentence, unchanged, so the model sees who was left out |
| The three companies in the first look | Could be proposed | **Never a candidate.** Each is filed as named by the player, whichever way the answer brings it |
| The second and third plan | | Their forms carry the same block, so their own steps search the same way |

It is the same on the game's list (228 companies) and on the wider research list (2,469).

That the model says "direction" for this sentence, and what it writes as the area's words, was not seen: no model was called (ASSUMED, from the page). The rows use the page's own examples of area words.

The reader of the phrase is one new pure file, `api/_utils/sharedResearch/asideFrom.js` (`asideFromOf` at line 563). `formRouteOf` asks it only when the model said "direction" (`api/_utils/sharedResearch/formRoute.js:306`), and runs its test "names a listed company" on the sentence with the phrase masked (`formRoute.js:310`), so any other company named in the sentence still makes it an idea.

## 2. The page's sentences

Made by script from the code of `d1bd38834`, on both lists. Rows where the two lists differ: 0.

**These become a direction.**

| The sentence | What code makes of it | Left out | What is searched with |
|---|---|---|---|
| give me other semi stocks aside from NVDA, AVGO, and AMD | direction | NVDA, AVGO, AMD | "give me other semi stocks" |
| chip makers other than nvidia and amd | direction | NVDA, AMD | "chip makers" |
| Chip makers besides Nvidia, Broadcom or AMD that sell to phone makers | direction | NVDA, AVGO, AMD | "Chip makers that sell to phone makers" |
| drug companies except Johnson and Johnson | direction | JNJ | "drug companies" |
| drug companies except for J&J, Pfizer and Eli Lilly | direction | JNJ, PFE, LLY | "drug companies" |
| banks excluding JPMorgan Chase, Bank of America and Wells Fargo please | direction | JPM, BAC, WFC | "banks please" |
| home repair stores apart from Home Depot & Lowe's | direction | HD, LOW | "home repair stores" |
| phone carriers other than AT&T and Verizon | direction | T, VZ | "phone carriers" |
| AI chips other than Nvidia's | direction | NVDA | "AI chips" |
| ad companies other than Google | direction | GOOGL, and GOOG as its other share class | "ad companies" |
| chip stocks aside from NVDA/AMD | direction | NVDA, AMD | "chip stocks" |
| semi stocks other than Nvidia stock | direction | NVDA | "semi stocks" |
| Aside from Nvidia, which chip stocks are there? | direction | NVDA | "which chip stocks are there?" |

**These stay an idea,** as before.

| The sentence | What code makes of it |
|---|---|
| companies that sell to Nvidia but not AMD | idea (`names_company`) |
| chip makers besides Apple's suppliers | idea (`names_company`) |
| chip makers other than Nvidia customers | idea (`names_company`) |
| chip stocks aside from Nvidia, Intel is cheap | idea (`names_company`) |
| chip stocks aside from Nvidia, but Intel is the one I like | idea (`names_company`) |
| chip stocks other than the big ones like Nvidia | idea (`names_company`) |
| Sales fell 20% at chip makers other than Nvidia | idea (`figure`) |
| chip stocks without Nvidia | idea (`names_company`) |
| everyone but Nvidia is losing money | idea (`names_company`) |

## 3. The area words the model wrote

For the founder's sentence. The same cut is made in the model's words, for the companies the player left out and no other (`formRoute.js:316`, `asideFrom.js:623`). In these words alone "not" and "without" before such a company are cut too.

| The model's area words | What code makes of it | The area words stored |
|---|---|---|
| semiconductor stocks (excluding NVDA, AVGO, AMD) | direction | "semiconductor stocks" |
| chip stocks, not Nvidia | direction | "chip stocks" |
| chip stocks without NVDA or AMD | direction | "chip stocks" |
| chip stocks beyond Nvidia | direction | "chip stocks beyond Nvidia" |
| ex-NVDA chip stocks | direction | "ex-NVDA chip stocks" |
| non-Nvidia chip makers | direction | "non-Nvidia chip makers" |
| Intel and other chip stocks | idea (`area_words`) | |
| chip stocks beyond Nvidia and Intel | idea (`area_words`) | |
| other than Nvidia (nothing is left) | idea (`area_words`) | |
| semiconductor stocks excluding Nvidia, Broadcom, AMD and Intel | idea (`area_words`) | |

A company the player's own sentence left out no longer counts as named in these words, however the model wrote it (`formRoute.js:334`). Any other company named there still makes it an idea. No stray bracket or comma is left behind.

## 4. The first look: a company left out is never a candidate

One made-up area answer for the founder's sentence (`api/_utils/sharedResearch/form.asideFrom.test.js:86`). It brings AMD as a candidate marked as losing, Nvidia as one of the area's companies, and Broadcom as a context name by its name alone, with no symbol. Intel and Qualcomm are right candidates, Texas Instruments is one of the area's companies that was not proposed, and Microsoft is a context name.

| The company | With this build | The control: the same answer on a form without the new block |
|---|---|---|
| AMD (a candidate, marked as losing) | `named_by_player`, not a candidate | `loses` |
| Nvidia (one of the area's companies) | `named_by_player`, not a candidate | `area_not_proposed`, which offers it for a tap when the run ends with no plan |
| Broadcom (a context name, by name alone) | `named_by_player`, not a candidate | `area_not_seller` |
| Intel, Qualcomm | Candidates, in the answer's order | The same |
| Texas Instruments, Microsoft | `area_not_proposed`, `area_not_seller` | The same |

The test comes before every other test of a candidate, the mark that it loses included (`api/_utils/sharedResearch/form.js:1064`), and it covers the area's companies (`form.js:1170`) and the context names (`form.js:1178`). A run that ended with no plan never offers a company left out for a tap, where the control offers Nvidia. That is the list another chat built (pull request 1270, on main since before this branch was cut): both are kept.

"Other than Google" is read as GOOGL alone. GOOG, its other share class, is left out too by `SHARE_CLASS_NAMES`, and is not offered (`form.asideFrom.test.js:298`). The control offers GOOG as a candidate.

Where the answer writes a name with no symbol, it is the company left out only where the name is that company: "Nvidia Corporation (NVDA)", "AMD Inc", "Broadcom (AVGO, chips)". A name that only describes itself by such a company is filed as before: "Foxconn (Apple supplier)", "Nvidia rivals", "Meta Materials (META)" (`form.js:964`).

## 5. What is stored, what is searched with, what the model reads

- **Stored.** The route block of such a direction has one new field, `asideFrom`: `companies` (symbol, name and how each was read), `classes` (the other share classes) and `rest` (the sentence without the phrase) (`formRoute.js:337`). `named` is stored as before. Every other form is stored with no new field: the route block of a sentence with no such phrase has the same 14 keys as on main.
- **Searched with.** The three search texts a direction uses (area, link, fill) carry the sentence without the phrase (`api/_utils/sharedResearch/formPrompt.js:175`; rows at `form.asideFrom.test.js:324`).
- **Read by the model.** The message the model reads is the same with the field as without it, byte for byte: it holds the player's whole sentence (`form.asideFrom.test.js:351`).
- **Sent to an invited player.** `api/_utils/invitedPlayers/playerView.js` names the fields of the route one by one and the new one is not among them. It was left so, and one row holds it (`api/_utils/invitedPlayers/playerView.test.js:81`).
- **End to end at the route**, with doubles for the model and the search: the read stores the block, the area step searches with "give me other semi stocks", and none of the three is a candidate (`api/forge/shared-research.formRead.route.test.js:473`).

## 6. What did not move

- **A sentence with no such phrase.** Main's `formRouteOf` and `formFocusOf` were run against this branch's over made-up sentences built from every company of the game's list and from 602 companies of the research list. Sentences in which the new reader finds no phrase that counts: **0 of them differ**, over 314,712 route comparisons, and the search text differs in 0 of 1,098,960. Every route that moved has a phrase that counts: 5,356 game-list sentences and 14,574 research-list ones went from an idea to a direction, and 28 that were a direction already now carry the new block.
- **No word a player reads, no prompt, no schema, no words version, no switch, no rules file, no dependency.** The branch changes nine files and adds this record. They are the new file, `formRoute.js`, `form.js`, `formPrompt.js`, three new test files and one added row in each of two existing test files. The two existing test files have added lines only (11 and 42), none changed or removed.
- **None of the eleven fenced files is edited, and none of their functions is called** by the new code. `api/_utils/archetypeRead`, `api/_utils/archetypeSentence`, `api/_utils/setupScan` and everything under `scripts/experiments` are untouched.
- **No existing row moved.** Section 10 has the full suite. The 31 rows that moved with the rule of section 12 are rows of this branch's own new test files (12.3). The same comparison against main was run again on the last code (12.5).

## 7. What I chose where the page left it open, and seven questions for the plan thread

**The plan thread answered all seven on December 30 (7:06 PM CT).** Each answer stands under its question. Question 1 is built (section 12). The other six change nothing.

**Question 1, the one that matters most. The page's letter makes some plain sentences worse than before.** The page says the phrase counts when "and" or "or" follows the last name. So a list that goes on with words that are no listed company counts, and those words stay in what is searched with. I built the letter. The fifth reader found it, and the second helper raised it to "should" with these sentences, which I ran myself on main and on this branch:

| The sentence | On main | At the first build (`5ec21a3bc`) |
|---|---|---|
| chip stocks other than Nvidia and its suppliers | idea | direction, Nvidia left out, searched with "chip stocks and its suppliers" |
| chip stocks except Nvidia and the like | idea | direction, searched with "chip stocks and the like" |
| tech stocks except Apple and the other big names | idea | direction, searched with "tech stocks and the other big names" |
| chip stocks other than Nvidia, AMD and Broadcomm (mistyped) | idea | direction, NVDA and AMD left out, searched with "chip stocks and Broadcomm" |
| chips other than Nvidia and Coke | idea | direction, searched with "chips and Coke" |
| airlines except Delta and United (research list) | idea | direction, Delta left out, searched with "airlines and United" |
| banks other than JPMorgan and insurers | idea | direction, searched with "banks and insurers", which may be just what was meant |

The model still reads the whole sentence. The search text asks for what the player wanted left out. The page's own limit says a sentence with a name the reader does not read "is a direction today already". That holds when such a name stands alone. It does not hold when a name the reader reads stands beside it: that sentence was an idea, and is a direction now. **My recommendation:** let "and" and "or" count after the last name only when another leave-out phrase or one of the other following words comes next, and leave every other such sentence as it is today. That keeps the last row above an idea too. It was not built then.

**Answer:** build it, and with it a second half for the comma, from the exam's owner. **Built** (section 12). Each of the seven sentences above is an idea again, as on main.

**Question 2. A rule of my own, not in the page: a word that says no before the phrase leaves the sentence as it is today.** By the page's letter "I don't want anything other than Nvidia", "no chip stocks except Nvidia" and "chip stocks, not excluding Nvidia" would each become a direction that leaves out the one company the player wants. So where a word that says no stands before the phrase, in the phrase's own clause, the phrase does not count (`asideFrom.js:480`). The words are no, not, never, none, nothing, nobody, nowhere, noone, no-one, neither, nor, without, cannot, every word ending in "n't", and 22 verbs typed without the apostrophe ("dont", "cant") (`asideFrom.js:443`). "but not", "not including" and "not counting" are phrases of the page and still count. Its cost: a word that says no to something else keeps the sentence an idea, as today, where the page's words point to a direction: "stocks with no debt besides Apple". Is the rule wanted, and is the list right? **Answer:** keep it, with the list.

**Question 3. A sector word the list's reader reads as a company is left out.** The page says a name is read by the list's own reader. That reader reads "Real Estate" as Alexandria Real Estate Equities and "waste management" as Waste Management. So "stocks other than Real Estate" is a direction that leaves that one company out and searches with "stocks". The first review raised it, and it was left as the page's letter. **Answer:** leave it, as a written limit.

**Question 4. A dash after the name.** A hyphen or an en dash that touches the last name ties a word on, so "chips except Nvidia- and AMD-linked names" and "Nvidia-which ones" stay as they are today. An em dash, two hyphens and a dash after a space are marks, and the phrase counts. **Answer:** stays as built.

**Question 5. A sentence that is nothing but the phrase** ("Aside from Nvidia") is read as it was, an idea: nothing would be left to search with (`formRoute.js:307`). **Answer:** stays as built.

**Question 6. The line beside a company left out.** The page files it as `named_by_player`. On a direction that reason shows the line main already has: "Your words name this company, so it is here for you to pick and was not proposed." The player may still pick it by hand, as any context name, and the pick is the player's own. No word was changed. Is that line right for a company the player asked to leave out? **Answer:** the line stays main's line. A better line is a question of words for later. No word was changed.

**Question 7. In the model's area words** a word that says no stops a phrase only when it stands right before it ("chip stocks, not excluding Nvidia" stays whole). Further back it does not, so "drugs without a prescription, not Pfizer" loses "not Pfizer" as the page says. The player's own sentence has passed the stricter rule by then. **Answer:** stays as built.

**Smaller choices, all with rows.**

- What counts as "a mark follows": a comma, a period, a question or exclamation mark, a semicolon, a colon, a bracket, a quotation mark, an em dash, two hyphens, a dash after a space. Since the rule of section 12 a comma or a slash is not enough where one to three words that begin with a capital come after it.
- What is cut with the phrase: the comma, the brackets or the pair of quotation marks that held the phrase alone, a "but" right before it, and an "and" or "or" that stood only between two phrases. What is searched with has no space twice and no mark first.
- Several phrases in one sentence are each read, and the companies are kept in the order they were left out.
- "$NVDA", "Nvidia (NVDA)" and "excluding: NVDA, AMD" are read. After "Inc.", "Corp.", "Co." or "Ltd." the period is the form's own.
- The stored block's field names: `companies`, `classes`, `rest`. The masked sentence is not stored.

## 8. Tests and planted faults

The build's five test files held 1,865 rows at the first build, and hold 2,281 since the rule of section 12: the reader on both lists (`api/_utils/sharedResearch/asideFrom.test.js`), the route (`formRoute.asideFrom.test.js`), the first look, the search text and the forms of the second and third plan (`form.asideFrom.test.js`), one row for the invited player's view and one at the route end to end.

**Planted faults.** Each is one small change to the code, planted alone. The five test files are run, the file is edited back and its bytes are compared. A fault counts as caught only when at least one row fails.

| When | Code | Planted | Caught | Not caught |
|---|---|---|---|---|
| The first build | `765376568` | 28 | 28 | 0 |
| After the first review | `f50c8c29f` | 68 | 67 | 1: "&" typed for a listed "and". Rows added |
| After the second | `97dc512a1` | 54 new | 54 | 0 |
| After the third | `1c928248c` | 180 new or rewritten | 179 | 1: a word ending in "n't" outside the verb list. Row added |
| **The last code, in Linux** | `d1bd38834` | **all 312** | **311** | 1: an en dash inside a word. Rows added (`ee02e2706`), planted again: caught, 12 rows fail |

So every one of the 312 was caught on the first build's last code. 12.7 has all 377 on the last code of all. The page's three are among them: the whole sentence used for the names test (254 rows fail), a seller left out filed as before (45 rows), GOOG offered after "other than Google" (10 rows). No fault was counted on a crash or a timeout. The Linux worktree was clean after the run.

**Sweeps over every company,** on the code of `d1bd38834`:

| What was written after "stocks other than" | The game's list | The research list |
|---|---|---|
| Each company each way it can be written (symbol, full name, short name, everyday name) | 680 forms, 36 the list's reader does not read, **644 of 644 read ones left out** | 7,219 forms, 204 not read, **7,003 of 7,015 left out**; 12 stay as today |
| Each company's full listed name, whole | 228 of 228 clean | 2,455 of 2,469 clean; 9 stay as today, 4 leave the right company out and keep words of its name, 1 leaves out its other share class |
| Each form with a company word after it ("holdings", "group", "inc", "corp", ...), 20 shapes | 12,880 runs, 0 faults | 140,300 runs; in 120 words of the run stay behind, all on six companies whose listed name holds a comma, a dash, a bracket or a period of its own |

The three sweeps were run again after the rule of section 12, on the last commit before it (`5ec21a3bc`) and on the last code (`f8ac9986e`). Each sweep's table is the same on both, byte for byte (the third but for the seconds it took), and the numbers are those of the table above.

A random run of 30,000 made-up sentences on both lists, phrases, names, words that say no and marks mixed: nothing threw, the masked sentence always had the sentence's length and differed from it only inside words, and what is searched with held only words of the sentence, in their order.

## 9. The review

The branch is ten files and over 1,500 lines, so the build rules ask for the full review. The page asks for one fresh Sonnet reader. I ran it as five rounds. In each a fresh Sonnet reader read a copy of one commit, whose files were checked by hash, and a second fresh Sonnet helper was told to refute each finding with scripts of its own. The first reader read along five lenses. Each later one read the mends hardest. The grades below are counted by script from the second helpers' own headings (the first round's by hand, from its table).

| Round | Commit read | The reader found | The second helper | What was done |
|---|---|---|---|---|
| 1 | `765376568` | 11: 2 blockers, 5 "should", 4 notes | 7 confirmed, 2 in part, 2 refuted as faults (the page's letter asks for them); it added 1 | Mended in `f50c8c29f` |
| 2 | `f50c8c29f` | 7: 1 blocker, 2 "should", 4 notes | 7 confirmed, the blocker as "should" | Mended in `43d970081`, rows in `97dc512a1` |
| 3 | `97dc512a1` | 8: 2 "should", 6 notes | 6 confirmed, 1 in part, 1 refuted; it added 1 | Mended in `1c928248c` |
| 4 | `1c928248c` | 7: 1 "should", 6 notes | 7 confirmed | Mended in `d1bd38834`; half of one left as a limit |
| 5 | `d1bd38834` | 6 notes | 5 confirmed, 1 in part; one raised to "should" | **None mended in code.** Five written as limits (`2c045af3c`), one is question 1 |

In all: 39 findings by the readers, of which 32 confirmed, 4 in part and 3 refuted, and 2 more added by the second helpers. None is left without a decision. A sixth look, by one reader alone as the plan thread's page of December 30 asks, read the rule of section 12: it is in 12.6.

What they were, in plain words:

- **Round 1.** Both blockers came from the period in "Inc.", "Corp." and "Co.": it was read as a sentence's mark, so any word could follow, and the area's words were stored as "()" or "(Inc.)". Also: a company word that is not the name's own ("holdings", "group") was read as part of the name; pieces of a name stayed in what is searched with; three rows could not fail. The helper added that area words written as "Nvidia (NVDA)" kept the tickers. All mended.
- **Round 2.** The blocker was in the first mend: a company that is not on the list was filed as the company left out that it described itself by ("Foxconn (Apple supplier)" as Apple). Mended by the rule in section 4. A phrase that was said no to was read as leaving the company out: this is where the rule of question 2 comes from. Stray brackets and commas, mended.
- **Round 3.** The two "should" were in my own rule of question 2: a verb without its apostrophe ("dont"), and a period inside "e.g." or "5.5" that ended the clause. The notes: a joining word left behind, a stray comma, an em dash after a name. Mended. Three are limits in section 11: a word that says no after the phrase, "Apple, Foxconn" on the research list, a closing bracket never opened. Reading my own mend again then found three faults the mend had made (a stray ")", a single quotation mark taken with the name, a comma left inside quotation marks), mended in the same commit.
- **Round 4.** The "should": a hyphen touching a word that says no hid it, so "I want nothing--except Nvidia" left Nvidia out. Mended, with the hyphen after a name (question 4), the "but", the marks at the seam and the area words' rule (question 7). My own second look found one more (a number such as "5.5." read as an abbreviation), mended before the commit.
- **Round 5.** No blocker and nothing the reader graded "should". I ran its sentences on the commit before the last mend too: five of its six findings came out the same there, so the last mend made one of them, a stray "?" after a web address. I mended none in code, because each further mend to these rules had made a new fault in every round before. Five are limits in section 11. The sixth is question 1.

**What the helpers did against their rules,** by their own statements: the first reader ran two searches over the one folder `api/_utils/sharedResearch` of its copy, where its rule was one file at a time. The first second helper did the same once. The third reader changed into its own folder once and ran two scripts by a short name. The other seven report no slip. None called the built-in advisor, git or the network. No copy held anything under `scripts/experiments`.

## 10. Checks at the end of the first build

The checks on the last code of all, after the rule of section 12, are in 12.8.

All on `95dc4cf79`, the commit that first added this record, with main taken in. All in Linux (WSL, Node 20.20.2, `TZ=UTC`), in a worktree of its own that the commit was brought into as a git bundle. The two commits after it change this section and the date line of this record, and nothing else.

| Check | Result |
|---|---|
| The lint gate (`eslint . --config eslint.gate.config.js --max-warnings 0`) | **Passes**: no error, no warning |
| The production build (`vite build`) | **Runs**: built in 26 seconds, 127 files |
| The full suite, once, eight workers, under the shared lock | **2,209 test files, 74,311 rows: 74,080 pass, 0 fail, 231 skipped.** It took 12 minutes 53 seconds |
| This build's five test files in that run | 1,865 rows, all pass. The 231 skipped rows are in 21 other files |
| An existing row that moved | **None.** No row failed, so nothing was run again. The two existing test files this branch touches have added lines only |
| Main and every open draft pull request, merged into the branch in memory | At 5:30 PM, at 6:14 PM and, after the pull request was opened, at 6:19 PM CT, the list taken from GitHub each time: main (`d3a6c804a`, already in the branch) and the three other open drafts (1094, 1070, 980). Each merges with no conflict, and none changes a file this branch changes |

The suite took about as long as its last measured run on this machine (764 seconds on December 27, for 2,117 files then). Nothing else of this session ran beside it, and no row timed out.

After the last commit, eight test files that walk folders were run once more on Windows. One row of `api/_utils/callRecords/release.test.js`, a walk of `src/`, timed out at 5 seconds while the eight ran together. It passed alone right after, and in the Linux suite above. This branch changes nothing under `src/`.

## 11. Known limits, and what was not checked

These are the first build's. 12.9 says which fell away with the rule of section 12, which stay and which are new.

**Names** (the page's own limit, and what follows from reading names by the list's reader):

- A name the list's reader does not read ("United", "American", "BRK.B", "Coke") is not left out by code. The model still sees the whole sentence. Where such a name stands beside one that is read, joined to it by "and", "or", a comma or a slash, the phrase no longer counts and the sentence stays as on main (section 12). 12.9 has where one still gets through.
- A quotation mark between the phrase and a name, two names with no joining word, a name of more than eight words, and a company form the list does not give the company ("Nvidia Inc." for NVIDIA Corporation) leave the sentence as it is today.
- Of the 2,469 research-list names, 14 written whole with their full legal tail are not read whole (section 8). None of the 228 game-list names has this.
- Where a written name is the name of two listed companies, both are left out. On the game's list the only such name is "Alphabet", for its two share classes. On the research list it is 71 of the 7,219 written forms, most of them two share classes of one company, a few two companies ("AGI", "BBVA").

**Meaning** (all from the rule of question 2):

- A reversal said with other words is read as leaving the company out: "instead of excluding Nvidia", "hardly anything besides Nvidia", a mistyped word ("don t"), a word that says no after the phrase ("Except for Nvidia, I don't want any chip stocks"), or one before a mark with a word between that mark and the phrase ("no chip stocks, and except Nvidia").
- A period ends a clause only before a capital and after three small letters. So after all-small-letter typing, after capitals ("GPUs."), or with a bracket, a dash or a quotation mark after the period, a word that says no in the sentence before still stops the phrase, and the sentence stays as it is today.

**Marks left in what is searched with.** The companies left out are right in each of these.

- An "and" or "or" right before a lone phrase ("software and besides Nvidia"), or inside the second phrase's own bracket ("chips besides Nvidia (and except AMD)" keeps "chips (and)"). One at the sentence's end ("chip stocks other than Nvidia and") fell away with the rule of section 12: that phrase no longer counts.
- A closing bracket the sentence never opened, a sign of emphasis around the phrase, a "?" after a web address ("I read it on example.com. Besides Walmart?" keeps "example.com.?"), a space before an ellipsis typed as one sign.
- A closing single quotation mark after the last name leaves the sentence as it is today where a double one counts ("'chips other than Nvidia' he said"). With a stock word after it the opening mark stays ("show 'other than Nvidia' stocks please" keeps "show 'please").

**The area words.** "chip stocks that are not Nvidia" is stored as "chip stocks that are", and "(excluding Nvidia, etc.)" as "(etc.)". Words in which the names come before the word that leaves them out ("Nvidia and AMD aside, chip stocks") are stored as the model wrote them.

**The first look.** On the research list a written name with no symbol whose words before a comma are a listed company's whole name is filed as that company ("Apple, Foxconn" as Apple). Only the reason differs.

**Not checked** (at the first build; 12.8 has the checks on the last code).

- No model was called. What the model says for such a sentence and what it writes as the area's words was not seen.
- Nothing was walked on a preview or in a browser. No screen reads the new field.
- The exam owner's replay of its own sentences was not run or read, as the page says.
- The comparison against main used 602 of the research list's 2,469 companies. The sweeps used all of them.
- The planted faults ran on `d1bd38834`. The two commits after it change comment lines and test rows only: with the comment-only lines taken out, `asideFrom.js` is the same file, byte for byte (by script). Only the one fault that had slipped was planted again after them.
- The full suite ran in Linux only, once.

## 12. The plan thread's answer of December 30: a list that goes on with words nobody read

The plan thread accepted the build on December 30 (its page of 7:06 PM CT) and answered the seven questions of section 7. Question 1 became one rule in two halves, the second half from the exam's owner. This section is that rule: what was built, its rows, the two comparisons the page asks for, the one reader's look, the checks at the end and what is left. Sections 1 to 11 are the first build's record. They stand except where they point here.

### 12.1 The rule as built

Both halves stand in one function, `followsWell` (`asideFrom.js:423`). It decides whether a phrase counts by what follows the last name of its list. The rule is asked for the player's sentence alone (`asideFrom.js:577`).

| Half | What stands right after the last name | What code does |
|---|---|---|
| "And" (`asideFrom.js:430`) | "and" or "or", after white space, or after a comma or a slash as inside a list ("Nvidia, AMD, and ...") | The phrase counts only when another of the eleven leave-out phrases, or one of the 13 other following words, comes right after it. In every other case it does not count, at the end of the sentence too |
| The comma (`asideFrom.js:432`) | A comma or a slash, then one to three words up to the next mark, "and", "or", "&" or the end, the first of them with a capital letter | A name nobody read stands there, and the phrase does not count. Words in small letters count as they did |

**A phrase the rule stops takes the sentence with it** (`asideFrom.js:579`). No other phrase of that sentence counts either, and the reader answers nothing. The sentence then goes the way a sentence with no phrase goes, which is main's route, stored form and search text byte for byte (12.5). "Aside from Nvidia, which chip stocks other than AMD and its peers are cheap?" is an idea, as on main. This statement was added after the first run of the comparison (12.4). It fires only where the rule alone stops the phrase. A phrase that something else stops as well (a word that says no before it, a word that may not follow, a hyphen that ties a word on) is as it was at the first build: it does not count, and the next phrase is read.

**What I chose where the page is silent.** Each has rows (`asideFrom.test.js:1050`, `formRoute.asideFrom.test.js:393`).

1. "and/or" typed with the slash is one joining word. "and or" and "and / or" are two, and the phrase before them does not count.
2. Between the "and" and the next phrase may stand what could stand there before the rule: white space, a comma, a dash, an opening bracket or an opening quotation mark ("chips besides Nvidia and (except AMD)").
3. A following word after the "and" is a whole word after white space alone. "Nvidia and, that is all" does not count.
4. "&" was never a word that may follow the last name. It is exactly as it was, with or without a comma before it: the phrase does not count, and the next phrase is read.
5. "Has a capital letter" is read as: the first word holds a capital anywhere in it ("eTrade", "$XYZQ", "U.S."). A word is what the code splits a text into, so a hyphen or a dash joins two words into one ("suppliers-United" is one word with a capital).
6. A second phrase after the "and" need not count itself. "chip stocks other than Nvidia and besides the big ones" leaves Nvidia out, as before the rule.
7. **The rule is not asked of the model's area words.** The area step is searched with the area words (`formPrompt.js:180`). Area words whose phrase stopped counting would be stored whole, with the names of the companies left out in them. So they are cut as before the rule: "semiconductor stocks excluding NVDA, AVGO, AMD and similar names" is stored as "semiconductor stocks and similar names".
8. A capital word that is a listed symbol ("NOW" on both lists, "ON" and "FOR" on the research list) after "and" is that company to the list's own reader, inside the list, as before the rule.
9. A mark other than a comma or a slash after the last name (a closing bracket or quotation mark, a semicolon, a period, a dash) lets the phrase count, as the first page says ("when a mark follows") and as before the rule. Neither half is asked there. The one reader graded this "should" (12.6). It is question A (12.10).

### 12.2 The page's rows

Made by script from the last code (`f8ac9986e`), on both lists, with the model's reading "direction". Rows not as the page asks: 0.

**Stay as on main.**

| The sentence | List | Before the rule (`5ec21a3bc`) | Now | Main |
|---|---|---|---|---|
| chip stocks other than Nvidia and its suppliers | both, the same | direction, NVDA left out, searched with "chip stocks and its suppliers" | idea (`names_company`) | idea (`names_company`) |
| chip stocks except Nvidia and the like | both, the same | direction, NVDA left out, searched with "chip stocks and the like" | idea (`names_company`) | idea (`names_company`) |
| tech stocks except Apple and the other big names | both, the same | direction, AAPL left out, searched with "tech stocks and the other big names" | idea (`names_company`) | idea (`names_company`) |
| chip stocks other than Nvidia, AMD and Broadcomm | both, the same | direction, NVDA, AMD left out, searched with "chip stocks and Broadcomm" | idea (`names_company`) | idea (`names_company`) |
| chips other than Nvidia and Coke | both, the same | direction, NVDA left out, searched with "chips and Coke" | idea (`names_company`) | idea (`names_company`) |
| airlines except Delta and United | research | direction, DAL left out, searched with "airlines and United" | idea (`names_company`) | idea (`names_company`) |
| banks other than JPMorgan and insurers | both, the same | direction, JPM left out, searched with "banks and insurers" | idea (`names_company`) | idea (`names_company`) |
| chip stocks other than Nvidia and | both, the same | direction, NVDA left out, searched with "chip stocks and" | idea (`names_company`) | idea (`names_company`) |
| chip stocks other than Nvidia, Broadcomm | both, the same | direction, NVDA left out, searched with "chip stocks, Broadcomm" | idea (`names_company`) | idea (`names_company`) |
| airlines except Delta, United | research | direction, DAL left out, searched with "airlines, United" | idea (`names_company`) | idea (`names_company`) |
| airlines except Delta, United and Southwest | research | direction, DAL left out, searched with "airlines, United and Southwest" | idea (`names_company`) | idea (`names_company`) |
| airlines except Delta/United | research | direction, DAL left out, searched with "airlines /United" | idea (`names_company`) | idea (`names_company`) |

On the game's list nobody reads "Delta", so the four airline sentences are there what they are on main and were before the rule: a direction with nothing left out.

**Still count, as before the rule.**

| The sentence | List | Before the rule (`5ec21a3bc`) | Now | Main |
|---|---|---|---|---|
| chip stocks aside from Nvidia, please | both, the same | direction, NVDA left out, searched with "chip stocks, please" | direction, NVDA left out, searched with "chip stocks, please" | idea (`names_company`) |
| semis aside from NVDA, AVGO, AMD, etc. | both, the same | direction, NVDA, AVGO, AMD left out, searched with "semis, etc." | direction, NVDA, AVGO, AMD left out, searched with "semis, etc." | idea (`names_company`) |
| Aside from Nvidia, which chip stocks are there? | both, the same | direction, NVDA left out, searched with "which chip stocks are there?" | direction, NVDA left out, searched with "which chip stocks are there?" | idea (`names_company`) |
| banks besides JPMorgan and besides Citigroup | both, the same | direction, JPM, C left out, searched with "banks" | direction, JPM, C left out, searched with "banks" | idea (`names_company`) |
| chip stocks other than Nvidia and AMD and that pay a dividend | both, the same | direction, NVDA, AMD left out, searched with "chip stocks and that pay a dividend" | direction, NVDA, AMD left out, searched with "chip stocks and that pay a dividend" | idea (`names_company`) |
| chips besides Nvidia and except AMD | both, the same | direction, NVDA, AMD left out, searched with "chips" | direction, NVDA, AMD left out, searched with "chips" | idea (`names_company`) |

**The written limit the page adds.**

| The sentence | List | Before the rule (`5ec21a3bc`) | Now | Main |
|---|---|---|---|---|
| Which stocks other than Tesla make electric cars? | both, the same | idea (`names_company`) | idea (`names_company`) | idea (`names_company`) |

**The first page's 22 sentences** were run again by the same script. The 13 are a direction with the same companies left out and the same words searched with as in section 2, and the 9 are an idea, on both lists. None moved.

"And" or "or" between two names of one list is inside the list, and untouched: "chip stocks other than Nvidia, AMD and Intel" leaves all three out and is searched with "chip stocks" (rows at `asideFrom.test.js:1121`).

### 12.3 Rows of my own tests that moved with the rule

**31 rows moved,** as the page says they must: 26 in the reader's test file and 5 in the route's. Each sentence stood in a row that tested something else: two phrases in one sentence, the end of a list, a quotation mark, a name's own words on both sides of the phrase. Another sentence stands in its old place now, so each row keeps its cover. The old sentence stands in a table of its own with both answers (`asideFrom.test.js:1285`, `formRoute.asideFrom.test.js:453`). Every row below was run by script on the last commit and on the last code, on both lists, before it was written here.

| # | The sentence | Where | Before the rule (`5ec21a3bc`) | Now |
|---|---|---|---|---|
| 1 | chip stocks other than Nvidia and banks except JPMorgan, excluding Nvidia | the reader | left out NVDA, JPM; what stays: "chip stocks and banks" | nothing: the sentence stays as on main |
| 2 | chip stocks other than Nvidia, AMD and whoever else makes graphics chips | the reader | left out NVDA, AMD; what stays: "chip stocks and whoever else makes graphics chips" | nothing: the sentence stays as on main |
| 3 | chip stocks other than Nvidia and more to say | the reader | left out NVDA; what stays: "chip stocks and more to say" | nothing: the sentence stays as on main |
| 4 | chip stocks other than Nvidia or more to say | the reader | left out NVDA; what stays: "chip stocks or more to say" | nothing: the sentence stays as on main |
| 5 | chip stocks other than Nvidia AND more to say | the reader | left out NVDA; what stays: "chip stocks AND more to say" | nothing: the sentence stays as on main |
| 6 | chip stocks other than Nvidia OR more to say | the reader | left out NVDA; what stays: "chip stocks OR more to say" | nothing: the sentence stays as on main |
| 7 | chip stocks other than Nvidia and friends | the reader | left out NVDA; what stays: "chip stocks and friends" | nothing: the sentence stays as on main |
| 8 | chip stocks other than Nvidia and banks other than JPMorgan | the reader | left out NVDA, JPM; what stays: "chip stocks and banks" | nothing: the sentence stays as on main |
| 9 | chip stocks other than Nvidia and then other than AMD | the reader | left out NVDA, AMD; what stays: "chip stocks and then" | nothing: the sentence stays as on main |
| 10 | chip stocks other than Nvidia, and nothing besides AMD | the reader | left out NVDA; what stays: "chip stocks, and nothing besides AMD" | nothing: the sentence stays as on main |
| 11 | General aside from Nvidia, Motors stocks | the reader | left out NVDA; what stays: "General, Motors stocks" | nothing: the sentence stays as on main |
| 12 | Texas aside from Nvidia, Instruments stocks | the reader | left out NVDA; what stays: "Texas, Instruments stocks" | nothing: the sentence stays as on main |
| 13 | Union aside from Nvidia, Pacific stocks | the reader | left out NVDA; what stays: "Union, Pacific stocks" | nothing: the sentence stays as on main |
| 14 | Morgan aside from Nvidia, Stanley stocks | the reader | left out NVDA; what stays: "Morgan, Stanley stocks" | nothing: the sentence stays as on main |
| 15 | chips 'other than Nvidia' and banks | the reader | left out NVDA; what stays: "chips and banks" | nothing: the sentence stays as on main |
| 16 | chips ‘other than Nvidia’ and banks | the reader | left out NVDA; what stays: "chips and banks" | nothing: the sentence stays as on main |
| 17 | chips ' other than Nvidia' and banks | the reader | left out NVDA; what stays: "chips and banks" | nothing: the sentence stays as on main |
| 18 | chips 'other than Nvidia's' and banks | the reader | left out NVDA; what stays: "chips and banks" | nothing: the sentence stays as on main |
| 19 | 'other than Nvidia' and banks | the reader | left out NVDA; what stays: "and banks" | nothing: the sentence stays as on main |
| 20 | chips other than Nvidia' and banks | the reader | left out NVDA; what stays: "chips and banks" | nothing: the sentence stays as on main |
| 21 | the leaders' other than Nvidia' and banks | the reader | left out NVDA; what stays: "the leaders' and banks" | nothing: the sentence stays as on main |
| 22 | chips (other than Nvidia, and more) | the reader | left out NVDA; what stays: "chips (and more)" | nothing: the sentence stays as on main |
| 23 | chips "other than Nvidia, and more" | the reader | left out NVDA; what stays: "chips "and more"" | nothing: the sentence stays as on main |
| 24 | I said 'chips other than Nvidia' and left | the reader | left out NVDA; what stays: "I said 'chips' and left" | nothing: the sentence stays as on main |
| 25 | 'chips other than Starbucks' and banks | the reader | left out SBUX; what stays: "'chips' and banks" | nothing: the sentence stays as on main |
| 26 | chips other than Starbucks' and banks | the reader | left out SBUX; what stays: "chips and banks" | nothing: the sentence stays as on main |
| 27 | General aside from Nvidia, Motors stocks | the route | a direction, searched with "General, Motors stocks" | an idea, as on main |
| 28 | Texas aside from Nvidia, Instruments stocks | the route | a direction, searched with "Texas, Instruments stocks" | an idea, as on main |
| 29 | Union aside from Nvidia, Pacific stocks | the route | a direction, searched with "Union, Pacific stocks" | an idea, as on main |
| 30 | Morgan aside from Nvidia, Stanley stocks | the route | a direction, searched with "Morgan, Stanley stocks" | an idea, as on main |
| 31 | chips 'other than Nvidia' and more | the route | a direction, searched with "chips and more" | an idea, as on main |

Rows 1, 8 and 9 hold a second phrase that would count by itself. The first phrase stops, and it takes the sentence with it (12.1). Rows 11 to 14 and 27 to 30 are the comma half: "Motors stocks" is two words, the first with a capital. In rows 15 to 21, 24 to 26 and 31 a closing single quotation mark is read as part of the name (a limit of section 11), so the "and" comes right after the name. The others are "and" or "or" before words nobody read.

### 12.4 Against the last commit (`5ec21a3bc`)

The page asks: run the sweeps on both; every sentence whose answer differs has "and" or "or", or a comma or a slash with a word in a capital letter, right after the last name of a phrase, and goes from a direction back to what main makes of it; any other difference is a fault.

**How it was asked.** One script loads main, the last commit and the new code side by side and asks all three about the same made-up sentences: the comparison's own, the rule's, the sweep's sentence for every company each way it is written, and 40,000 random ones a list (phrases, names, joining words, marks and capitals mixed). Each sentence's route is asked seven times: with the model's reading "direction" and three kinds of area words, with its three other readings, and with a call that failed. Where the route block differs, the script looks at every place where the last commit ended a list, asks the page's sentence there, written out a second time in the script, and compares the new route block and its four search texts with main's, byte for byte. The research list's comparison sentences use 602 of its 2,469 companies, the sweep's all of them.

**The first run, on `8c02fd467`, did not pass.**

| What it found | The game's list | The research list |
|---|---|---|
| Sentences whose route differs from the last commit's | 10,202 | 36,389 |
| ... back at main's route | 10,196 | 36,382 |
| ... **not main's route**: a later phrase of the sentence still counted, with fewer companies left out | **6** (2 of them through the comma half) | **7** (2 through the comma half) |
| ... of those, neither the last commit's answer nor main's under area words that hold the name | 0 | **1** |
| **A phrase that newly counted**, which did not count at the last commit | **3** sentences | **3** sentences |

"stocks other than waste management and its peers, besides Nvidia" shows the first kind. The first phrase stopped counting, as the rule says. The second still counted, so the sentence was a direction that left Nvidia out and was searched with "stocks other than waste management and its peers". At the last commit it left out both, and on main it is an idea. The second kind comes from the look for a word that says no, which reads the text from the last cut to the phrase and skips a whole pair of quotation marks or brackets (`asideFrom.js:480`). With the first phrase no longer cut, that stretch grew and could swallow a pair whole, so a "no" inside it was no longer seen. A sentence can be built that way which became a direction it had never been, neither at the last commit nor on main: `stocks "other than waste management and no peers" besides Nvidia`.

**What was done.** The rule's own letter is that such a sentence "is routed, stored and searched as on main", and the page calls any other difference a fault. So one statement was added (`asideFrom.js:579`, commit `f8ac9986e`): where the rule alone stops a phrase of the player's sentence, no phrase of that sentence counts. It is written with rows for each of the sentences above (`asideFrom.test.js:1134`, `asideFrom.test.js:1150`, `formRoute.asideFrom.test.js:438`). It came after the one reader's look (12.6), and it is question C (12.10).

**The second run, on `f8ac9986e`, passes.**

| | The game's list | The research list |
|---|---|---|
| Sentences asked | 72,660 | 142,461 |
| Route comparisons, seven a sentence | 508,620 | 997,227 |
| Sentences whose route differs from the last commit's | 10,202 | 36,389 |
| ... with "and" or "or" right after the last name of a phrase | 6,672 | 22,247 |
| ... with a comma or a slash and then a word with a capital | 3,530 | 14,142 |
| ... with neither | **0** | **0** |
| ... whose new route block and four search texts are main's, byte for byte | **10,202** | **36,389** |
| ... not main's | **0** | **0** |
| Sentences in which only the reader's answer differs (an idea at the last commit, and the same idea now) | 1,139: 770 after "and" or "or", 369 after a comma or a slash | 1,162: 785 and 377 |
| Search texts compared, four a route comparison | 2,034,480 | 3,988,908 |
| ... that differ | **0** | **0** |
| A phrase that newly counts | **0** | **0** |
| Route blocks that differ under the model's three other readings or a failed call | 0 | 0 |
| The model's area words, cut by the last commit and by the new code | 24,500, of which 0 differ | 31,880, of which 0 differ |

What each of those sentences was at the last commit, with the model's reading "direction" and area words that name no company:

| At the last commit | Now, and on main | The game's list | The research list |
|---|---|---|---|
| A direction with companies left out | An idea, because the sentence names a listed company | 10,166 | 36,320 |
| A direction with companies left out | A direction with nothing left out (the name is one main's names test does not count) | 36 | 69 |

With area words that hold the name or go on, 889 of them on each list were an idea at the last commit already, for the area words' sake. They are main's idea now, with main's reason. On the research list 9 went from a direction to an idea for the area words' sake, which is what main makes of them.

**The sweeps on both.** The three sweeps of section 8 give the same tables on `5ec21a3bc` and on `f8ac9986e`, byte for byte: 680 and 7,219 forms, 228 and 2,469 full names, 12,880 and 140,300 runs with a company word. The third table differs in the seconds the run took, and in nothing else.

**How the script itself was checked.** Its first form classed a sentence by the stretch that stopped being cut. A name that holds the letter the mask is written with ("QCOM", "Squibb") split that stretch and gave 146 false faults. The run was stopped and the script set right before any count was written down. After the statement was added the stretches of several phrases ran into each other, and the script could not class 23 random sentences on each list. The 22 of them that hold no line break were printed and read one by one: each has "and" or "or", or a comma or a slash and a capital, after the last name of a phrase, and each is main's answer now. Two limits showed in them, and they are written in 12.9 ("a word is what the code splits a text into"). The script was then made to look at each place where the last commit ended a list, and to split words as the code does. The table above is from that last run: 0 sentences it cannot class.

### 12.5 Against main

The page asks: a sentence with no phrase that counts still differs in 0 route comparisons and 0 search texts.

Run on `f8ac9986e` against main (`d3a6c804a`), over the first build's comparison sentences, the rule's, the sweep's sentence for every company each way it is written, and 40,000 random ones a list. Each sentence's route is asked six times: with the model's four readings, with a second kind of area words for "direction", and with a call that failed.

| | The game's list | The research list |
|---|---|---|
| Sentences | 70,858 | 137,707 |
| Route comparisons | 425,148 | 826,242 |
| **In sentences with no phrase that counts** | **210,774** | **455,658** |
| ... that differ from main | **0** | **0** |
| Their search texts, four a comparison | 843,096 | 1,822,632 |
| ... that differ from main | **0** | **0** |
| In sentences with a phrase that counts: the same route block as main's (for one, where the model said idea, one company or nothing) | 164,842 | 271,886 |
| ... their search texts that differ | 0 of 659,368 | 0 of 1,087,544 |
| In sentences with a phrase that counts: the route moved | 49,532 | 98,698 |
| ... in another field than the kind, the reason, the area and the new field | 0 | 0 |

The routes that moved are the build's own change: an idea that named a company, or a direction, became a direction with companies left out (24,781 and 49,364 with the model's reading "direction"), and with area words that hold the name it became that or an idea for the area words' sake.

Since the statement of 12.4 a sentence whose phrase the rule stops is a sentence with no phrase that counts, so it stands in the third row: the same as main, byte for byte.

**Main moved after these runs** (pull request 1273, `cb2ccb85b`, 10:31 PM CT on December 30). The code both comparisons ask loads 55 files, and none of the 15 files main changed is among them (by script). So main answers the same at both commits, and the counts of 12.4 and 12.5 hold against main as it is now.

### 12.6 The one reader's look, and the one round of mends

One fresh Sonnet reader read a copy of `703d3f398` made with `git archive` and checked against the commit file for file (7,446 files, none under `scripts/experiments`). It was told to read only, to call no built-in advisor and no helper of its own, and it had the plan thread's page word for word. It ran the page's 40 rows, about 130 sentences of its own and 9,000 made-up ones. Its verdict: no blocker, and nothing newly broken. Two findings it graded "should", three are notes. I ran each of its sentences myself on main, on the last commit and on the new one, and each came out as it says.

| Id | Its grade | What it found | What was done |
|---|---|---|---|
| ASD6-1 | should | Behind a closing bracket or quotation mark, a semicolon or a dash, an "and" still lets the phrase count: "chip stocks (other than Nvidia) and its suppliers" is searched with "chip stocks and its suppliers" | **Not mended. Written as a limit and pinned by rows.** The first page says the phrase counts "when a mark follows", and the second page changes that for a comma and a slash alone. Question A (12.10) |
| ASD6-2 | should | A sign between the comma and the name lets the phrase count: "airlines except Delta, "United"" on the research list, and the same with a bracket, an asterisk, a dash or a second comma | **Not mended. Written as a limit and pinned by rows.** The page says "up to the next mark", and the sign is the next mark. These sentences answer as they did before the rule. Question A (12.10) |
| ASD6-3 | note | A comment named a sentence that no longer counts | **Mended** (one comment line) |
| ASD6-4 | note | No row held that "and or" is two joining words | **Mended**: rows added. The planted fault for it slipped through before and is caught now (12.7) |
| ASD6-5 | note | A second phrase typed with a capital after the comma is read as a name nobody read: "chip stocks other than Nvidia, Besides AMD" is an idea again | **Not mended. Written as a limit and pinned by rows.** It is the comma half's own letter. Question B (12.10) |

The commit of that round (`8c02fd467`) changes comment lines in the code file and adds rows, and nothing else. With its comment lines taken out, `asideFrom.js` is the same file as at `703d3f398`, byte for byte (by script).

**One code edit came after the reader's look, and no reader read it:** the statement of 12.4 (`f8ac9986e`). The page asks for one look and one round of mends, so no second reader was called. The reader's own check, 9,000 made-up sentences, had found nothing that newly counts. The comparison of 12.4 found it with 40,000, in three of them.

By its own statement the reader kept its rules. It stopped two runs of its own that were too slow, and it made a copy of the `api` folder inside its work folder to try one changed line (ASD6-4). After its look its copy of the commit was checked again: still the commit, file for file.

### 12.7 Planted faults

All on `f8ac9986e`, in Linux (WSL, Node 20.20.2, `TZ=UTC`). Each fault is one small change to the code, planted alone. The build's five test files are run, the file is edited back and its bytes are compared. A fault counts as caught only when at least one row fails, and none was counted on a crash or a timeout.

| Planted | Caught | Not caught |
|---|---|---|
| **377**: the first build's 312, all of them again, 57 for the rule and 8 for the statement of 12.4 | **376** | 1: the two halves asked in the other order |

Before the first plant and after the last was edited back the five files held 2,279 rows, all passing, and the worktree was clean. 350 of the 377 are planted in `asideFrom.js`, the file both halves stand in.

**The page's five.**

| The page's fault | Rows that fail |
|---|---|
| The "and" half taken out again | 140 |
| The comma half taken out again | 90 |
| "And" counting before any word | 116 |
| A word in small letters after the comma no longer counting | 60 |
| Two phrases joined by "and" no longer read | 98 |

**The one that had slipped before the reader's look** ("and or" with a space read as one joining word, ASD6-4) is caught now: 2 rows fail.

**The eight for the statement of 12.4.** The statement taken out (18 rows fail); any phrase that does not count taking the sentence with it (6); a phrase that a word that says no stops taking it too (6); the same in the area words (2); only a "no" right before the phrase keeping the sentence (4); a phrase with no list asked too (57); the sentence stopped only where nothing was cut before (4); what was cut so far left standing (4).

**The one not caught changes no answer.** It asks the comma half before the "and" half. The run after a comma ends at "and" or "or", so the two halves never hold for the same phrase, and the order cannot matter. That was measured as well: the code with the other order, beside the code as it is, over 46,512 made-up sentences on each list. Answers that differ: 0 and 0. The "and" half held 8,088 and 8,055 times, the comma half 3,155 and 3,000 times, both at once 0 times.

The commit after it (`b4ae54e3a`) adds two rows and no code, and the one after that takes main in, so the faults were not planted again. `asideFrom.js` is the same file at all three commits, byte for byte (by script).

### 12.8 Checks at the end

All on `076608b69`, which is the last commit of tests (`b4ae54e3a`) with main taken in, in Linux (WSL, Node 20.20.2, `TZ=UTC`), in a worktree of its own that the commit was brought into as a git bundle. The commits after it change this record and nothing else.

| Check | Result |
|---|---|
| The lint gate (`eslint . --config eslint.gate.config.js --max-warnings 0`) | **Passes**: no error, no warning |
| The production build (`vite build`) | **Runs**: built in 22 seconds, 127 files |
| The full suite, after the last code edit, eight workers, under the shared lock | **2,209 test files, 74,795 rows: 74,564 pass, 0 fail, 231 skipped.** It took 11 minutes 40 seconds |
| This build's five test files in that run | 2,281 rows, all pass. The 231 skipped rows are in 21 other files |
| An existing row that moved | **None.** No row failed, so nothing was run again. The two existing test files this branch touches have added lines only |
| The five test files on Windows | 2,281 rows, all pass, on `076608b69` |
| Test files that walk folders, on Windows | 8 files, 618 rows, all pass, on `076608b69`, the eight run together |
| Main and every open draft pull request, merged into the branch in memory | At 11:34 PM CT, the list taken from GitHub: main (`cb2ccb85b`, in the branch) and the four other open drafts (1274, 1094, 1070, 980). Each merges with no conflict, and none changes a file this branch changes |

**The suite ran twice, where the page asks for once.** The first run was on `b4ae54e3a` and was started a few minutes before I saw that main had moved (pull request 1273, 10:31 PM CT): 2,209 test files, 74,727 rows, 74,496 pass, 0 fail, 231 skipped, in 11 minutes 17 seconds, with the lint gate and the build passing. I let it finish, took main in (no conflict; its 15 changed files share none with this branch's ten) and made the run of the table on the merged head. That run holds 68 more rows, all in the six test files main changed. This build's five test files hold the same 2,281 rows in both. No build, browser run or plant run of this session ran beside either run, and no row failed in either.

The lint gate and the build had passed on `f8ac9986e` as well, before the two rows were added.

### 12.9 Limits: what fell away, what stays, what is new

**Fell away with the rule.**

- Question 1's seven sentences and their kind. A list that goes on with "and" or "or" and words nobody read is an idea again, as on main.
- "chip stocks other than Nvidia and", at the end of a sentence, kept "chip stocks and" in what is searched with (section 11). That phrase does not count now.
- A name nobody read after a comma or a slash, of one to three words with a capital: "airlines except Delta, United" on the research list.

**Stay.** Every other limit of section 11, and what questions 3, 4, 5 and 7 describe, as ruled.

**New, written and left.** Rows pin each (`asideFrom.test.js:1209`, `asideFrom.test.js:1221`, `asideFrom.test.js:1233`).

- **The comma half reads a capital and counts words. It knows no name.** So a short run with a capital that is no name stops the phrase, and the sentence stays as on main: "Aside from Nvidia, AI chip stocks", "Other than Tesla, EV makers", "Aside from Nvidia, Which ones?", a sentence typed all in capitals, and a second phrase or a following word typed with a capital ("chip stocks other than Nvidia, Besides AMD", "chip stocks aside from Nvidia, Please"). With four words or more the phrase counts again ("Aside from Nvidia, AI chip stocks I should see"). Question B (12.10).
- **A name nobody read still gets through** in small letters ("except Delta, united"), with four words or more, with a sign between the comma and the name ("except Delta, "United""), after any other mark ("except Delta; United") and after an "and" behind such a mark ("(except Delta) and United"). Question A (12.10).
- A closing single quotation mark after the last name is read as the name's own (section 11). With "and" after it the phrase no longer counts ("chips 'other than Nvidia' and banks"), where a double one still does.
- "and / or" with spaces round the slash is two joining words, and the phrase before it does not count. A second phrase after "and" need not count itself.
- **A word is what the code splits a text into.** The comparison of 12.4 showed two places where that stops a phrase the page's sentence would let count. A hyphen or a dash joins two words into one, so "chip stocks other than Nvidia, suppliers-United" holds a capital in the first word after the comma. And a single quotation mark or a hyphen on the word after "and" is that word's own, so "chip stocks other than Nvidia and which' pay a dividend" has no following word there. Both stay as on main.
- A phrase the rule stops takes a phrase that counts by itself with it. "Aside from Nvidia, which chip stocks other than AMD and its peers are cheap?" left Nvidia and AMD out at the first build, and is an idea now, as on main. That is the page's letter ("the sentence is routed, stored and searched as on main"), and it is the safe side.
- A phrase with a word that says no before it is not asked the rule. It does not count, as at the first build, and the next phrase is read: "no stocks except waste management and its peers, so what besides Nvidia" is a direction that leaves Nvidia out, as it was at the first build. Main makes an idea of it. This is question 2's rule, kept as ruled.
- "Which stocks other than Tesla make electric cars?" stays an idea, as on main: "make" is no word that may follow a name. This is the limit the plan thread's page adds.

**Not checked.** 

- No model was called, no database read, no request made to the live app. What the model says for such a sentence was not seen.
- Nothing was walked on a preview or in a browser. No screen reads the new field, and no word a player reads changed.
- The exam owner's replay of its own sentences was not run or read, as the page says.
- **The statement of 12.4 was read by no reader** (12.6).
- The planted faults ran on `f8ac9986e`, not on the two rows added after it.
- The two comparisons ran on `f8ac9986e`. The commits after it add two rows to a test file and take main in. Neither changes a file the compared code loads.
- The comparison sentences use 602 of the research list's 2,469 companies. The sweeps use all of them.
- The full suite ran in Linux only, once.

### 12.10 Three questions for the plan thread

**A. Marks other than a comma or a slash** (the reader's ASD6-1 and ASD6-2). As both pages say, a phrase counts when a mark follows its last name, and the rule changes that only for a comma or a slash before a short run with a capital. So these still count, and keep words nobody read in what is searched with: "chip stocks (other than Nvidia) and its suppliers", "chip stocks other than Nvidia; and its suppliers", and on the research list "airlines except Delta, "United"" and "airlines (except Delta) and United". Each answers as it did before the rule. Should a name behind a sign after the comma, and an "and" behind any mark, stop the phrase too? **My recommendation:** leave brackets and quotation marks round the phrase as they are, because there the list is closed and "and United" asks for United. A sign between the comma and the name ("Delta, "United"") is the one I would close, as a change of its own with a reader of its own. Not built.

**B. The comma half's cost** (the reader's ASD6-5, and rows of my own). Built to the letter, the half stops a phrase before any short run with a capital, name or not. "Aside from Nvidia, AI chip stocks" and "Other than Tesla, EV makers" are the kind of sentence this build was made for, and they stay as on main now. Point 3 of the page's section 3 says to take the half out if it brings a fault that the one round of mends does not close. **I kept the half.** By the page's own section 4 a sentence with a comma and a word with a capital after the last name that goes back to main is the change asked for, not a fault, and every one of these falls back to main, never to a wrong direction. If the plan thread reads it the other way, taking the half out is one line of code (`asideFrom.js:432`) and its rows, and "airlines except Delta, United" is a written limit again. A narrower half is thinkable, one asked only where words stand before the phrase, so that a phrase at the start of a sentence is left alone. It would be a new rule with edges of its own ("Aside from Delta, United"), and it is not built.

**C. The statement added after the reader's look** (`asideFrom.js:579`, 12.4). The page says one look, one round of mends, then stop, and what is still open is a written limit. I made one more code edit after that round, because the page's own proof failed without it: sentences that did not go back to main, some of them brought by the comma half, which point 3 of the page's section 3 would then have had me take out. The edit is one statement, it makes the reader answer nothing in more sentences and never more than before, and all the checks of 12.4 to 12.8 ran on it. **My recommendation:** keep it. Without it the head is `8c02fd467`, with the faults of 12.4 as written limits.
