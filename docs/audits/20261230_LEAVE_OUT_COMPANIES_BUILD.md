# Build record: a direction that leaves companies out

**Date:** Wednesday, December 30, 2026, 6:14 PM CT. **Branch:** `claude/leave-out-companies`, a draft pull request on Hold, cut from `origin/main` at `05615a88e`, with main taken in once at `d3a6c804a` (the plan check's word round, pull request 1271; none of its 13 files is one this branch changes). **The code of this change is frozen at** `d1bd3883403c5eb7c62e0b26abb0eaf4d8d44684`. After it come one commit of comment lines only (`2c045af3c`), one of test rows only (`ee02e2706`), the merge of main (`cdb64112d`) and three commits of this record. **Cost:** $0. No model was called, no database was read or written, no request went to the live app, nothing was deployed.

There is no switch for this. It is live the moment it is merged, for every account that has directions. The form's own switch decides who that is, and this build does not touch it.

Lines are those of `cdb64112d`, and each was read in this session (VERIFIED). What was not seen says so (ASSUMED).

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
| **Questions for the plan thread** | **Seven, the first one first** (section 7): a sentence such as "chip stocks other than Nvidia and its suppliers" was an idea before and is now a direction that searches with "chip stocks and its suppliers". The page's own letter asks for it. |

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

The reader of the phrase is one new pure file, `api/_utils/sharedResearch/asideFrom.js` (`asideFromOf` at line 477). `formRouteOf` asks it only when the model said "direction" (`api/_utils/sharedResearch/formRoute.js:306`), and runs its test "names a listed company" on the sentence with the phrase masked (`formRoute.js:310`), so any other company named in the sentence still makes it an idea.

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

For the founder's sentence. The same cut is made in the model's words, for the companies the player left out and no other (`formRoute.js:316`, `asideFrom.js:535`). In these words alone "not" and "without" before such a company are cut too.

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
- **No existing row moved.** Section 10 has the full suite.

## 7. What I chose where the page left it open, and seven questions for the plan thread

**Question 1, the one that matters most. The page's letter makes some plain sentences worse than before.** The page says the phrase counts when "and" or "or" follows the last name. So a list that goes on with words that are no listed company counts, and those words stay in what is searched with. I built the letter. The fifth reader found it, and the second helper raised it to "should" with these sentences, which I ran myself on main and on this branch:

| The sentence | Before | Now |
|---|---|---|
| chip stocks other than Nvidia and its suppliers | idea | direction, Nvidia left out, searched with "chip stocks and its suppliers" |
| chip stocks except Nvidia and the like | idea | direction, searched with "chip stocks and the like" |
| tech stocks except Apple and the other big names | idea | direction, searched with "tech stocks and the other big names" |
| chip stocks other than Nvidia, AMD and Broadcomm (mistyped) | idea | direction, NVDA and AMD left out, searched with "chip stocks and Broadcomm" |
| chips other than Nvidia and Coke | idea | direction, searched with "chips and Coke" |
| airlines except Delta and United (research list) | idea | direction, Delta left out, searched with "airlines and United" |
| banks other than JPMorgan and insurers | idea | direction, searched with "banks and insurers", which may be just what was meant |

The model still reads the whole sentence. The search text asks for what the player wanted left out. The page's own limit says a sentence with a name the reader does not read "is a direction today already". That holds when such a name stands alone. It does not hold when a name the reader reads stands beside it: that sentence was an idea, and is a direction now. **My recommendation:** let "and" and "or" count after the last name only when another leave-out phrase or one of the other following words comes next, and leave every other such sentence as it is today. That keeps the last row above an idea too. It is not built.

**Question 2. A rule of my own, not in the page: a word that says no before the phrase leaves the sentence as it is today.** By the page's letter "I don't want anything other than Nvidia", "no chip stocks except Nvidia" and "chip stocks, not excluding Nvidia" would each become a direction that leaves out the one company the player wants. So where a word that says no stands before the phrase, in the phrase's own clause, the phrase does not count (`asideFrom.js:395`). The words are no, not, never, none, nothing, nobody, nowhere, noone, no-one, neither, nor, without, cannot, every word ending in "n't", and 22 verbs typed without the apostrophe ("dont", "cant") (`asideFrom.js:358`). "but not", "not including" and "not counting" are phrases of the page and still count. Its cost: a word that says no to something else keeps the sentence an idea, as today, where the page's words point to a direction: "stocks with no debt besides Apple". Is the rule wanted, and is the list right?

**Question 3. A sector word the list's reader reads as a company is left out.** The page says a name is read by the list's own reader. That reader reads "Real Estate" as Alexandria Real Estate Equities and "waste management" as Waste Management. So "stocks other than Real Estate" is a direction that leaves that one company out and searches with "stocks". The first review raised it, and it was left as the page's letter.

**Question 4. A dash after the name.** A hyphen or an en dash that touches the last name ties a word on, so "chips except Nvidia- and AMD-linked names" and "Nvidia-which ones" stay as they are today. An em dash, two hyphens and a dash after a space are marks, and the phrase counts.

**Question 5. A sentence that is nothing but the phrase** ("Aside from Nvidia") is read as it was, an idea: nothing would be left to search with (`formRoute.js:307`).

**Question 6. The line beside a company left out.** The page files it as `named_by_player`. On a direction that reason shows the line main already has: "Your words name this company, so it is here for you to pick and was not proposed." The player may still pick it by hand, as any context name, and the pick is the player's own. No word was changed. Is that line right for a company the player asked to leave out?

**Question 7. In the model's area words** a word that says no stops a phrase only when it stands right before it ("chip stocks, not excluding Nvidia" stays whole). Further back it does not, so "drugs without a prescription, not Pfizer" loses "not Pfizer" as the page says. The player's own sentence has passed the stricter rule by then.

**Smaller choices, all with rows.**

- What counts as "a mark follows": a comma, a period, a question or exclamation mark, a semicolon, a colon, a bracket, a quotation mark, an em dash, two hyphens, a dash after a space.
- What is cut with the phrase: the comma, the brackets or the pair of quotation marks that held the phrase alone, a "but" right before it, and an "and" or "or" that stood only between two phrases. What is searched with has no space twice and no mark first.
- Several phrases in one sentence are each read, and the companies are kept in the order they were left out.
- "$NVDA", "Nvidia (NVDA)" and "excluding: NVDA, AMD" are read. After "Inc.", "Corp.", "Co." or "Ltd." the period is the form's own.
- The stored block's field names: `companies`, `classes`, `rest`. The masked sentence is not stored.

## 8. Tests and planted faults

The build's five test files hold 1,865 rows: the reader on both lists (`api/_utils/sharedResearch/asideFrom.test.js`), the route (`formRoute.asideFrom.test.js`), the first look, the search text and the forms of the second and third plan (`form.asideFrom.test.js`), one row for the invited player's view and one at the route end to end.

**Planted faults.** Each is one small change to the code, planted alone. The five test files are run, the file is edited back and its bytes are compared. A fault counts as caught only when at least one row fails.

| When | Code | Planted | Caught | Not caught |
|---|---|---|---|---|
| The first build | `765376568` | 28 | 28 | 0 |
| After the first review | `f50c8c29f` | 68 | 67 | 1: "&" typed for a listed "and". Rows added |
| After the second | `97dc512a1` | 54 new | 54 | 0 |
| After the third | `1c928248c` | 180 new or rewritten | 179 | 1: a word ending in "n't" outside the verb list. Row added |
| **The last code, in Linux** | `d1bd38834` | **all 312** | **311** | 1: an en dash inside a word. Rows added (`ee02e2706`), planted again: caught, 12 rows fail |

So every one of the 312 is caught on the last code. The page's three are among them: the whole sentence used for the names test (254 rows fail), a seller left out filed as before (45 rows), GOOG offered after "other than Google" (10 rows). No fault was counted on a crash or a timeout. The Linux worktree was clean after the run.

**Sweeps over every company,** on the code of `d1bd38834`:

| What was written after "stocks other than" | The game's list | The research list |
|---|---|---|
| Each company each way it can be written (symbol, full name, short name, everyday name) | 680 forms, 36 the list's reader does not read, **644 of 644 read ones left out** | 7,219 forms, 204 not read, **7,003 of 7,015 left out**; 12 stay as today |
| Each company's full listed name, whole | 228 of 228 clean | 2,455 of 2,469 clean; 9 stay as today, 4 leave the right company out and keep words of its name, 1 leaves out its other share class |
| Each form with a company word after it ("holdings", "group", "inc", "corp", ...), 20 shapes | 12,880 runs, 0 faults | 140,300 runs; in 120 words of the run stay behind, all on six companies whose listed name holds a comma, a dash, a bracket or a period of its own |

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

In all: 39 findings by the readers, of which 32 confirmed, 4 in part and 3 refuted, and 2 more added by the second helpers. None is left without a decision.

What they were, in plain words:

- **Round 1.** Both blockers came from the period in "Inc.", "Corp." and "Co.": it was read as a sentence's mark, so any word could follow, and the area's words were stored as "()" or "(Inc.)". Also: a company word that is not the name's own ("holdings", "group") was read as part of the name; pieces of a name stayed in what is searched with; three rows could not fail. The helper added that area words written as "Nvidia (NVDA)" kept the tickers. All mended.
- **Round 2.** The blocker was in the first mend: a company that is not on the list was filed as the company left out that it described itself by ("Foxconn (Apple supplier)" as Apple). Mended by the rule in section 4. A phrase that was said no to was read as leaving the company out: this is where the rule of question 2 comes from. Stray brackets and commas, mended.
- **Round 3.** The two "should" were in my own rule of question 2: a verb without its apostrophe ("dont"), and a period inside "e.g." or "5.5" that ended the clause. The notes: a joining word left behind, a stray comma, an em dash after a name. Mended. Three are limits in section 11: a word that says no after the phrase, "Apple, Foxconn" on the research list, a closing bracket never opened. Reading my own mend again then found three faults the mend had made (a stray ")", a single quotation mark taken with the name, a comma left inside quotation marks), mended in the same commit.
- **Round 4.** The "should": a hyphen touching a word that says no hid it, so "I want nothing--except Nvidia" left Nvidia out. Mended, with the hyphen after a name (question 4), the "but", the marks at the seam and the area words' rule (question 7). My own second look found one more (a number such as "5.5." read as an abbreviation), mended before the commit.
- **Round 5.** No blocker and nothing the reader graded "should". I ran its sentences on the commit before the last mend too: five of its six findings came out the same there, so the last mend made one of them, a stray "?" after a web address. I mended none in code, because each further mend to these rules had made a new fault in every round before. Five are limits in section 11. The sixth is question 1.

**What the helpers did against their rules,** by their own statements: the first reader ran two searches over the one folder `api/_utils/sharedResearch` of its copy, where its rule was one file at a time. The first second helper did the same once. The third reader changed into its own folder once and ran two scripts by a short name. The other seven report no slip. None called the built-in advisor, git or the network. No copy held anything under `scripts/experiments`.

## 10. Checks at the end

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

**Names** (the page's own limit, and what follows from reading names by the list's reader):

- A name the list's reader does not read ("United", "American", "BRK.B", "Coke") is not left out by code. The model still sees the whole sentence. Question 1 has the case where such a name stands beside one that is read.
- A quotation mark between the phrase and a name, two names with no joining word, a name of more than eight words, and a company form the list does not give the company ("Nvidia Inc." for NVIDIA Corporation) leave the sentence as it is today.
- Of the 2,469 research-list names, 14 written whole with their full legal tail are not read whole (section 8). None of the 228 game-list names has this.
- Where a written name is the name of two listed companies, both are left out. On the game's list the only such name is "Alphabet", for its two share classes. On the research list it is 71 of the 7,219 written forms, most of them two share classes of one company, a few two companies ("AGI", "BBVA").

**Meaning** (all from the rule of question 2):

- A reversal said with other words is read as leaving the company out: "instead of excluding Nvidia", "hardly anything besides Nvidia", a mistyped word ("don t"), a word that says no after the phrase ("Except for Nvidia, I don't want any chip stocks"), or one before a mark with a word between that mark and the phrase ("no chip stocks, and except Nvidia").
- A period ends a clause only before a capital and after three small letters. So after all-small-letter typing, after capitals ("GPUs."), or with a bracket, a dash or a quotation mark after the period, a word that says no in the sentence before still stops the phrase, and the sentence stays as it is today.

**Marks left in what is searched with.** The companies left out are right in each of these.

- An "and" or "or" right before a lone phrase ("software and besides Nvidia"), at the sentence's end ("chip stocks other than Nvidia and" keeps "chip stocks and"), or inside the second phrase's own bracket ("chips besides Nvidia (and except AMD)" keeps "chips (and)").
- A closing bracket the sentence never opened, a sign of emphasis around the phrase, a "?" after a web address ("I read it on example.com. Besides Walmart?" keeps "example.com.?"), a space before an ellipsis typed as one sign.
- A closing single quotation mark after the last name leaves the sentence as it is today where a double one counts ("'chips other than Nvidia' he said"). With a stock word after it the opening mark stays ("show 'other than Nvidia' stocks please" keeps "show 'please").

**The area words.** "chip stocks that are not Nvidia" is stored as "chip stocks that are", and "(excluding Nvidia, etc.)" as "(etc.)". Words in which the names come before the word that leaves them out ("Nvidia and AMD aside, chip stocks") are stored as the model wrote them.

**The first look.** On the research list a written name with no symbol whose words before a comma are a listed company's whole name is filed as that company ("Apple, Foxconn" as Apple). Only the reason differs.

**Not checked.**

- No model was called. What the model says for such a sentence and what it writes as the area's words was not seen.
- Nothing was walked on a preview or in a browser. No screen reads the new field.
- The exam owner's replay of its own sentences was not run or read, as the page says.
- The comparison against main used 602 of the research list's 2,469 companies. The sweeps used all of them.
- The planted faults ran on `d1bd38834`. The two commits after it change comment lines and test rows only: with the comment-only lines taken out, `asideFrom.js` is the same file, byte for byte (by script). Only the one fault that had slipped was planted again after them.
- The full suite ran in Linux only, once.
