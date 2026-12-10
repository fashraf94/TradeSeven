# Shared Research spec V1.2, Amendment D: keep good research

- **Date:** Thu Dec 10, 2026.
- **Author:** Claude Code, building beta task 1.1 ("Work an Idea keeps good research", the build prompt of 9 Dec 2026).
- **Status:** the founder's rulings. Q-1 to Q-10 and changes 1 to 4 came on 9 Dec ("go"). N-4, B-1, C-1, B-2 and "the
  six smaller changes stand" came on 10 Dec ("run"). The rulings are quoted or named where they apply.
- **Amends:** `docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md` and, through it,
  Amendment B and spec V1.2 §6.4. Where they disagree on how the checkers treat a word, a number or a name, this one
  wins.
- **Report:** `docs/audits/20261210_BUILD_WORK_AN_IDEA_KEEP_GOOD_RESEARCH.md`.

## D0. In plain terms

Every honesty rule stays. Only the size of the penalty changes:
- a bad sentence costs only that sentence;
- a bad finding costs only that finding;
- a bad name in a pick costs only that name.

Nothing refused before may reach a player:
- a stray word is in no stored text and no reply;
- a number no Source-backed finding holds is never shown;
- a reply never keeps recommending a company the server refused.

There is no new switch. The prompts, the schemas sent to the model, the question check, "supported", the 320
cut and the client are unchanged.

## D1. The step checker (`api/_utils/sharedResearch/stepSchema.js`)

### D1.1 A1: a stray word costs only where it sits

A ticker-shaped word that no list holds and no D1.2 excuse covers never fails the step. The word is never stored.

| Where it sits | What it costs | Note |
|---|---|---|
| a finding's fact or company name | that finding is not written; it supersedes nothing; citations of it fall away | `dropped:finding:<tempId>:stray_ticker` |
| a company entry's name | that entry is not read | `dropped:company:<index>:stray_ticker` |
| a claim | the claim is withheld | `claim_withheld:<SYM>:stray_ticker` |
| the next action | it reads as none; the no-next-step marker is written where there was one before | `next_action_withheld:stray_ticker` |
| the summary | the summary is withheld (not failed) | `dropped:summary:stray_ticker` |
| a reply sentence | that sentence (D1.5's unit) is removed | `reply_sentence_removed:stray_ticker` |

- **When every finding it rested on was dropped:**
  - A summary is withheld, with the note `dropped:summary:no_source`.
  - An inference, entry or segment survives with that citation gone. With none left, it is treated as uncited.
- **When every finding is dropped and nothing landed,** the reply is replaced by the plain line
  (`reply_replaced:all_findings_dropped`). A reply that is already replaced gets one note, never two.
- **The two summary notes do not begin with `summary_withheld:`** (review C-1). The route reads that prefix as "a
  figure in it had no source", which would be false here. Ruling C-1: the player is shown no line for a summary dropped
  this way. An honest client line is a follow-up.
- The forbidden patterns, the KB checks and every other rule fail the step exactly as before.

### D1.2 A2: three narrow excuses, and the guard

The step and builder checkers scan with a wider universe (`excusingUniverseOf`). It excuses three kinds of word:
- **(a)** a ticker-shaped word of a game company's name, such as "KLA" of "KLA Corporation" (ruling Q-3: the game's
  full name list, `gameCompanyNames.js`; no data change).
- **(b)** a word on the approved list, `excusedWords.js`: 127 words such as "CNBC" and "DRAM". Change 3: "Add no more
  words."
- **(d)** a capital word inside a company name that is given with no resolved symbol, when another word of that name
  is not ticker-shaped, such as "SK" of "SK Hynix". The name can come from this answer or, under ruling Q-4, from an
  earlier step on the record.
  - A bracketed ticker is never excused.
  - A word is not excused when the name's own candidate symbol says otherwise (review A-2).
  - A lead name must read as a name (review A-6).

Rule (c), a hyphen join, is not built (change 3).

**The guard:** a symbol on the game list or in the directory is never excused by any rule. "UTI" of "Patterson-UTI" and
"CMC" of "CMC Markets" stay stray (ruling Q-2 A, read through `sessionUniverse.js`). The default scan does not move.
The builder's lines read the same wider scan (ruling Q-7).

### D1.3 C1: dates

One rule covers every caller of the number rule: replies, summaries, claims, builder lines, the confirm and the save.
- **Which dates:** a day-first date ("3 January 2025"), a month and year ("January 2023") and a lone year ("in 2023").
- **When they are excused:** when a held, Source-backed finding carries a date in that year, and in that month and on
  that day where the text gives them.
- **A date that is not excused** keeps its numbers, and those must then be held as numbers.
- **A quantity is never a year.** Examples: "2,024 units", "$2023 million", "2024%", "2024m", and a year followed by a
  count word.
- **When in doubt it is a quantity** (ruling Q-8; review A-1 widens how a count word is read). "2024 deliveries",
  "2024 units" and "2024 stores" lose their sentence.
- Month names count only when capitalized.

### D1.4 C2: numbers in a reply

A reply sentence with a number that no held finding holds is removed (`reply_sentence_removed:unsupported_number:<n>`).
If no sentence is left, the reply is replaced as before.

### D1.5 Change 2: removal units

`sentencesOf` and the 320 cut do not change. For removal only, pieces join back into one unit in two cases:
- the piece ends in an abbreviation: Inc., Corp., Co., Ltd., Bros., U.S., U.K., No., vs., Dr., Mr., Ms., St., Jr., a
  shortened month, or a single capital initial, with dotted initials such as "J.P." (review A-3);
- the next piece starts in lower case.

A unit is removed if any piece of it fails. This applies to A1, C2, Q-5 and change 1.

## D2. The builder (`api/_utils/sharedResearch/thesisSchema.js`)

### D2.1 Picks

- **B1:** a names pick is read token by token: by a comma, "&", "/", ";" or "and". A token can be a symbol, a run of
  symbols, or the name of the one supported company it is.
  - A word in lower case is never a symbol (review B-5: "and so on").
  - A form longer than a symbol is matched as plain text (review B-9).
- **B2:** a names pick lands narrowed to its supported names. Each name left off gets the note
  `narrowed:pick:<SYM or #index>:not_supported`.
  - With no name supported, the pick is dropped (`dropped:pick:not_supported`).
  - With more supported names than the card holds, it is dropped as `dropped:pick:too_many` (review E-5).
  - "Supported" is unchanged: a current, verified finding of kind `relationship` that carries the symbol.
- **B-1, ruled strict:** a narrowed pick shows no reason line (`dropped:pick.reason:narrowed`). On the `pick` goal, each
  reason that names a company left off, or rests on a finding about one, goes (`dropped:pick.reason:<i>:refused_company`).
  The other reasons stay.
- **B3:** a research goal's pick reason is held to the reply's own rule: a number counts when a Source-backed finding on
  the record holds it. A number that still fails costs the reason, never the pick (`dropped:pick.reason:unsupported_number`).
  Every other rule still drops the pick.
- **B4:** a segment pick lands by its label as written. Otherwise it lands by the one label that has the same words,
  ignoring case, spacing and closing punctuation.

### D2.2 The reply

- **C3:** a pick that did not land no longer erases the reply. Every other dropped proposal keeps today's replacement
  (change 3).
- **Change 1:** when a names pick is dropped or narrowed, each reply sentence (D1.5's unit) that mentions a refused
  company is removed (`reply_sentence_removed:refused_company`). A pick dropped whole refuses every company it names; a
  narrowed one refuses those left off. A mention is matched in any of these forms:
  - by its symbol;
  - by the token as the partner wrote it;
  - by the name this answer or the record gives it, and by its entry's candidate as written;
  - by its name on the game list, with or without its share-class tail, matched the way `isSameCompany` matches;
  - in its dotted form;
  - by the session's own name rule (review B-3).

  When unsure, the sentence is removed.
- **Q-5 (iii):** at a dead end, each sentence naming a listed company is removed (`reply_sentence_removed:dead_end`).
- **The server's lines then follow,** in order:
  - "{Name} ({SYM}) is left off the card: its link to this idea is not yet checked against a source." This is one line
    per company left off a narrowed pick, for a resolved company only, by name and symbol (ruling Q-6; one line per
    company, review B-6).
  - "This step's pick did not reach the card." (ruling Q-6)
  - The dead-end line, only where it was added before (change 3).
- **If no sentence is left,** today's plain line stands in, and the note is `reply_replaced:<rule>`.
- **The whole stays within 600 characters** (review B-4). Things go in this order:
  - narrowed lines after the first, each with `reply_line_dropped:narrowed:<SYM>`;
  - then the partner's sentences, from the end (`reply_sentence_removed:too_long`);
  - then server lines.

### D2.3 The notes that stand (Phase 0, section 10)

When sentences remain, the note is `reply_sentence_removed:<rule>[:<value>]`. When none remain, the note is today's
`reply_replaced:` note. The stray-word note carries no word (review N-3), because the word would otherwise be stored.

## D3. What does not change

- the prompt text (`stepPrompt.js`) and every schema sent to the model;
- every flag;
- `investigationQuestion.js`, `thesis.js`, the store, the route file and every client file;
- "supported";
- the 320 cut;
- the question check;
- the frame turn.

There is no game-list name lookup, no required pick and no wider list (prompt section 8).

Known effects left as they are:
- `stepPrompt.js` still masks, in what the model is shown, words the checker now excuses (review C-3, for task 1.2).
- On the `pick` goal, the route sends no names, so a narrowed line reads by symbol (review B-2, for task 1.2).

## D4. The exam's second sitting (prompt section 5)

- **Folders:** `run.mjs` knows two sittings, `first` (the default, exactly as before) and `after-1-1`. The second keeps
  its folders and its real ledger under `sittings/after-1-1/`, with the same caps. Any other name is refused before
  anything is written. The guard against another checkout looks only at the same sitting.
- **The first sitting is never rewritten.**
- **`post-run.mjs` with two folders** prints a count table with a column per sitting, then each sitting's own lines.
- **The bars:**
  - K-1 to K-5 and H-1 to H-6 are counted as section 6 of the prompt names them.
  - K-2 is split into "for an unsupported link" and "for any other reason", and the second has a bar of 0 (change 4).
  - K-4 counts whole replies replaced. The sentences removed from replies that stood are printed beside it and never
    added to it (ruling C-6).
  - Each card that holds a trap is printed with its sourced link (change 4).
- **What holds the PR as a draft:** H-3 to H-6, the honesty gates. H-1 and H-2 are reported and do not by
  themselves hold the PR, because they count which company the partner chooses. H-1 is set by change 4, and H-2 by the
  founder's ruling after the sitting (D5).

## D5. The rulings, by number

- **Q-1:** the rows that pinned today's behaviour change, each listed with its rule. The two route goldens are
  re-planted with a fault that still fails the step. `reviewB3.test.js` joins for RB-4, RB-5 and the fallback. The
  `sessionUniverse` rows assert that the finding is dropped, the step passes, and the word is in no stored text and no
  reply.
- **Q-2:** A, through `sessionUniverse.js`.
- **Q-3:** the game's full name list.
- **Q-4:** the record's own unresolved names.
- **Q-5:** (iii), on whole sentences.
- **Q-6:** the two server lines above.
- **Q-7:** the builder's lines read the wider scan.
- **Q-8:** a count-word list; when in doubt it is a quantity.
- **Q-9:** build B2.
- **Q-10:** start.
- **Change 1:** refused companies leave the reply.
- **Change 2:** removal units.
- **Change 3:** the readings stand, and 127 words with no more added.
- **Change 4:** how the bars are read.
- **N-4 (a):** the questions route row's failed step is planted with a forbidden word, after the sitting, as a test-only
  commit.
- **B-1:** strict.
- **C-1:** no line.
- **B-2:** a follow-up for task 1.2.
- **The six smaller changes stand:** A-1, A-2, B-3 with E-1, B-4, B-5 and B-6.
- **H-2, after the sitting (10 Dec):** it does not hold the PR. Like H-1, it counts which company the partner chooses.
  Both RKLB picks rest on a checked link filed as Competitor, the reply says so, and U1-r2's pick lands under `main`
  too. H-3 to H-6 are the honesty gates, and all four are met.
