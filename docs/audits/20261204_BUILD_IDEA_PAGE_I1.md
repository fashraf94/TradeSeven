# The idea's page, slice I1: the contract and the model (build report)

**Date:** 4 Dec 2026 · **For:** the Film Room chat and the founder · **From:** the I1 build session (Opus)
**Branch:** `claude/idea-page-i1-contract-model-37cc1c`, pushed as `claude/idea-page-i1-contract-model` (IA-10) · **Base:** `01825bcc`, which is `origin/main`
**Code head:** `0c098b89` · **The review record:** `docs/audits/20261204_BUILD_IDEA_PAGE_I1_REVIEW.md`
**Governs:** the build prompt (`docs/design/20261204_BUILD_PROMPT_IDEA_PAGE_I1_CONTRACT_AND_MODEL.md`), spec V1.1 (`docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md`) and Amendment A (`…_SPEC_V1_1_AMENDMENT_A.md`). Amendment A wins over both; the spec wins over the prompt.

Every claim below was read or run in this session at `0c098b89` unless it says otherwise. **VERIFIED** means read or run. **ASSUMED** means not checked.

## 1. In plain terms

**What now exists.** Three things, and none of them is on screen. Nothing in the app imports them, and the app is unchanged (§2).

1. **A checker and a reader for the idea's view** (`src/components/IdeaPage/ideaPageModel.js`).
   - **The checker** takes the object the Practice Field will send for one idea. It says, field by field, which rule each bad field breaks. It never throws.
   - **The reader** turns a view into what the page will draw:
     - it drops any part with a problem and keeps the rest;
     - it ignores fields it does not know;
     - while shakes are not measured, it reads nothing about them.
   - **The geometry** places every chart point and pin in a fixed box, ready for slice I2 to draw.
2. **Twelve sample views,** one JSON file for each case in the spec's §7. Every company, symbol, desk and word in them is invented. They are written by a builder (`scripts/idea-page/build-sample-views.mjs`), which calls the book's own formatters wherever the book exports them.
3. **The tests.** 425 rows over two files, all passing, plus a mutation battery of three parts.

**What the Practice Field can do with it.**

- Its view's tests can import the checker to check their own output.
- They must reproduce the twelve files byte for byte (spec, settled item 2).
- §5 lists every line the builder had to copy rather than call. Those are the lines to check first.
- **Some answers are needed before byte identity is possible.** Five questions decide what a correct view sends, and two more decide whether it can send everything the page needs:
  - IQ-11, the shake rule;
  - IQ-12, the rounding;
  - IQ-13, sample 12;
  - IQ-14, the sale facts;
  - IQ-15, the key's label;
  - IQ-16, two lines with no field;
  - IQ-17, the bought-today names.

**What slice I2 can do with it.** It can draw each sample from `readIdeaView(view).page` and the geometry, without making any string of its own. A few drawing questions are for I2 itself: IQ-20, IQ-35, and the design's x scale in §9.

**What the review changed.** The review found five bugs, and all five are fixed:

- pins were drawn off the idea's line;
- two samples showed things a real book could not produce;
- a malformed pin could make the whole view unreadable;
- some rows could not catch a reader that made up its own words.

## 2. Verdict

| Deliverable | Done | Proof |
|---|---|---|
| The model, pure and Node-clean | Yes | `ideaPageModel.js`. Its one import is `src/data/practiceFieldSlots.js` (`ideaPageModel.js:33`). Row 10 scans the folder for every other import and for browser APIs |
| The checker, C-1 to C-15 (and C-16 to C-18) | Yes | `ideaPageModel.js:94-383`. Every rule has a row that makes it fail at its path (row 2) |
| The reader (RP-9, RP-10) | Yes | `ideaPageModel.js:392-491`; rows 3 and 4 |
| The geometry and `CHART_BOX` | Yes | `ideaPageModel.js:58`, `:505-613`; row 5 |
| `openingPin`, `nightOf`, `lastNight`, `repeatsLastNight` | Yes | `ideaPageModel.js:621-646`; row 6 |
| Twelve sample views, canonical form | Yes | `src/components/IdeaPage/__fixtures__/ideaView.01…12.*.json`; row 8 compares each with the builder's output byte for byte |
| The builder: `--check`, `--write`, usage | Yes | `build-sample-views.mjs:673-698`; `--check` exits 0 on this tree |
| The narrow `.gitattributes` rule | Yes | `.gitattributes:18-20`, for `src/components/IdeaPage/__fixtures__/ideaView.*.json` only |
| Tests, rows 1 to 10 | Yes, 425 rows passing | `ideaPageModel.test.js` (365 rows) and `build-sample-views.test.js` (60 rows) |
| The mutation battery | Yes: 250 mutant runs at `0c098b89`, all KILLED but one BROKEN first cut (re-cut, KILLED); all 425 rows reached | §8 |
| The multi-lens review, with refuters | Yes | the review record: 55 findings, 43 CONFIRMED, 12 REFUTED |
| Explicit `vite build` | Yes: the head's build is byte-identical to `main`'s, 129 of 129 files. A planted class shows the compare would see a change | the review record, "The vite build" |
| The full suite on Linux | Yes: 42,783 rows passed, 229 skipped, none failed | §8 |
| `lint:gate` | Yes: exit 0, no message | §8 |
| No screen, no JSX, no route, no nav, no flag, no `package.json` change | Yes | §10 lists every file on the branch |
| No production access, no credential, no network, no model or EODHD call | Yes | The builder calls only formatters and constants. Its import closure is 46 files besides itself, none fenced. Two of them load `firebase-admin` (`api/_utils/marketDataCache.js:16-17`, `api/_utils/mandateUniverseSnapshot.js:29`), but start it only inside a function the builder never calls (`marketDataCache.js:61-74`). Its test loads it afresh with credential-like env names watched and the network stubbed |
| No fenced file edited or called | Yes | No file under BUILD_RULES §1 is in the diff or in the builder's import closure |

## 3. The preamble's anchors and findings

All were VERIFIED at `01825bcc` in the preamble (`20261204_BUILD_IDEA_PAGE_I1_PREAMBLE_STOP.md`, kept outside the tree) and re-read here at `0c098b89`, where the `api/` files are unchanged.

| # | Result | Where |
|---|---|---|
| A1 | Holds. `dayLabel`, `moneyText`, `signedAmount`, `pctText` are exported; the minus sign is U+2212 | `api/_utils/practiceField/bookView.js:288`, `:304`, `:309`, `:320`. `amountText` is at `:315` |
| A2 | Holds. The book's fixed lines are exported | `api/_utils/practiceField/bookViewCopy.js:21` (`FAILED_CHECK`) to `:164` (`EXIT_NOT_CARRIED`), with `STRIP` at `:171` and `QUALITY_REASONS` at `:263` |
| A3 | Holds | `deskNamesOf` at `bookView.js:167`; `deskOwnWords` at `:243` |
| A4 | Did not hold, as the preamble reported. **Ruled by Amendment A** (IA-1, IA-2, IA-3, IA-11, IA-12) | `nameView` at `bookView.js:503-559`, not exported; `settledTodayGroupOf` at `:693-710` |
| A5 | Held at the start. The folder is new on this branch | §10 |
| A6 | Holds. The new rule is narrow, like the others | `.gitattributes:18-20` |

**F1. Guards that scan the new folders.**

- The preamble's list of eleven guards stands. None needed a row for this slice: the full suite passed at `0c098b89` with no guard file touched, so no forced guard row was added.
- **One correction to the preamble.** It said Tailwind reads only `./src/**`. That was wrong. Tailwind here is v4.1.16. It scans the whole project except `docs/`, and `tailwind.config.js`'s `content` list is not loaded (`src/index.css:5-9`). So the JSON samples and `scripts/idea-page/` are scanned too, and RP-16 reaches them.
  - I reworded my own words that make CSS.
  - The book's own "its fixed basket" stays in sample 2 (IQ-34).
  - Every word involved already makes CSS elsewhere in the project, so the CSS is unchanged. The `vite build` compare proves it (review record).

**F2. The app's own symbol lists.** There are two:

- the house universe, `ALL_TICKERS` (`api/_utils/rankingConfig.js:381`);
- the older list, `STOCKS` (`src/data/assets.js:8`).

The builder exports the first as `houseSymbols()` (`build-sample-views.mjs:45-47`) and throws if a sample uses one. Row 9 checks every sample symbol against both lists and the fund list (`build-sample-views.test.js:103-117`). It also checks against the company names of `STOCKS` (`:136-144`).

**F3. The names.** Eight states, recorded in the preamble's F3 table and adopted by IA-12:

- `entering`, `bought_today`, `held`, `line_hit`, `waiting`, `delisted`, `sold_line`, `sold`.

The model holds them as `NAME_STATES` (`ideaPageModel.js:40`). Each sample name carries every field the book sends for its state (IA-11); §5 lists them.

## 4. Read from the code, not from the spec

Appendix A says "as the book's view sends them today" or is silent on these. Each one was answered from the book's code.

| What | The code's answer | Where |
|---|---|---|
| A name's fields, by state | As F3's table: a held name has no `text`; its words are `distance.text` | `bookView.js:503-559`; `groupOf` `:648` for an entering name |
| A held name's P/L Day | `null` when the close before is not a full-quality close | `bookView.js:535-536` (`prevOk`). Sample 9 |
| A held name's distance | "{n}% away" with one decimal, or "{n}% below its line"; `near` under 1%; `gauge` = 1 − min(1, distance ÷ 20%) | `bookView.js:119`, `:121`, `:537-554`; `bookViewCopy.js:125` |
| The call object | `{ kind, text, deskName, date }`, plus `notCarriedOut` on an Exit that did not settle | `callOf`, `bookView.js:620-630`; `EXIT_NOT_CARRIED`, `bookViewCopy.js:164` |
| A failed night's line | "{desk} could not complete today's check; nothing changed." | `FAILED_CHECK`, `bookViewCopy.js:21-24` |
| The thesis | `text` through `deskOwnWords`; `byline` the desk's name, or "The founder"; `date` the admission's date | `thesisOf`, `bookView.js:597-604`; `bookViewCopy.js:44` |
| `slotLabel`, `namesText` | "Medium-term · 30 sessions"; the symbols joined by " · " | `groupOf`, `bookView.js:638`, `:683` |
| `desk`, `deskName` | The slot's desk key, and that desk's name ("Pellow’s desk") | `deskOfSlot`, `api/_utils/practiceField/agentConfig.js:102`; `deskNamesOf`, `bookView.js:167` |
| `source` | The book's source chip | `SOURCE_CHIPS`, `bookViewCopy.js:97` |
| The comparison's plain name | A sector fund by its symbol; else the book's name for it | `COMPARISON_NAMES`, `bookViewCopy.js:110-112` |
| A figure's `dir` | 0 when the percent rounds to zero (no sign, so no colour) | `dirOfText`, `bookView.js:382` |
| The chart's length and dates | `slotSessions(slot)`; session i's date is i sessions after entry; i 0 is the entry session's own close | `api/_utils/practiceField/windows.js:48`, `:58` |
| The foot | `day` = sessions − sessions left; `progress` = day ÷ sessions; `text` the sessions-left line (IA-7) | `bookView.js:672-679` |
| The waiting reason | "{symbol} has no closing price for {date} yet." | `QUALITY_REASONS`, `bookViewCopy.js:263` |
| A delisting with no cash | Its mark is carried, so no later close is final and the first mark waits | `bookView.js` `gapOf`; sample 9 (review finding F5-2) |
| `selling` | The idea's state once it is settled | `bookView.js:676` |
| C-3's slot keys | `short`, `medium`, `long` | `src/data/practiceFieldSlots.js:19` |

## 5. Form copied, not called

The builder calls the book's exported code wherever it can:

| Module | Exports called |
|---|---|
| `bookView.js` | `dayLabel`, `pctText`, `signedAmount`, `moneyText`, `deskNamesOf`, `deskOwnWords`, `NEAR_LINE_PCT` |
| `bookViewCopy.js` | `BUYS_NEXT_WINDOW`, `FAILED_CHECK`, `SLOT_NAMES`, `SOURCE_CHIPS`, `COMPARISON_NAMES`, `NAME_SENTENCES`, `GROUP_LINES`, `STRIP`, `QUALITY_REASONS`, `THESIS_BY_FOUNDER`, `EXIT_NOT_CARRIED` |
| `windows.js` | `sessionAfter`, `slotSessions` |
| `agentConfig.js` | `deskOfSlot` |
| `rankingConfig.js` | `ALL_TICKERS` |

The pieces below are made by code the book does not export. **The Practice Field should check these first.**

**The copied forms** (`build-sample-views.mjs:52-68`, each marked "Form copied" there):

| Form | Copied from | Used for |
|---|---|---|
| A price with two decimals | `bookView.js` `PRICE`, `priceText` (`:274`, `:326`) | every `mark`, `entry`, `line` |
| Shares, up to six decimals | `SHARES` (`:283`) | every `shares` |
| The gauge's full scale, 20% | `GAUGE_FULL_PCT` (`:121`) | every `distance.gauge` |
| A figure's `dir` | `dirOfText` (`:382`) | every `dir` |
| The slot's label | `groupOf` (`:638`) | `slotLabel` |
| The names joined | `groupOf` (`:683`) | `namesText` |
| The comparison's name | `comparisonName` (`:563`) | "Against XLI", and the key's context label |
| The distance's words | `nameView` (`:550-552`) | every `distance.text` |
| The call object | `callOf` (`:620-630`) | every night's `call` (`build-sample-views.mjs:200-209`) |
| The thesis object | `thesisOf` (`:597-604`) | every `thesis` (`build-sample-views.mjs:271-276`) |
| The foot | `groupOf` (`:672-679`) | every `foot` (`build-sample-views.mjs:349`) |

**Every sample name object** (Amendment A, "For the report"). Each one is built by `nameOf` (`build-sample-views.mjs:150-197`) in the form `nameView` gives. Two kinds of value inside them are made by calling the book's code:

- the sentences, waiting reasons and amounts;
- the prices and shares, in copied form.

| Sample | Symbol | State | Its sentence (`text`, or `distance.text` for a held name) |
|---|---|---|---|
| 01 | QZRV | held | "9.6% away" |
| 02 | ZXLM, JQVA, VQKD | held | "8.9% away", "8.2% away", "8.4% away" |
| 03 | QJWB | held | "13.0% away" |
| 03 | WQXE | held | "0.7% away" (`near: true`) |
| 03 | YQZL | held | none: no line, so `distance: null` (IA-1's bare tile) |
| 03 | KQZT | sold_line | "Sold at its line by code · 12 Nov" |
| 04 | XQDN | held | "17.4% away" |
| 04 | QWPL | sold_line | "Sold at its line by code · 6 Nov" |
| 05 | QRVN | waiting | "Waiting on data"; reason "QRVN has no closing price for 17 Nov yet." |
| 06 | QXRB | entering | "Buys at the next session’s first window" |
| 07 | ZJRK, XZPH | bought_today | "Bought today · first mark at tonight’s close" |
| 08 | ZQMT | waiting | "Waiting on data"; reason "ZQMT has no closing price for 13 Nov yet." |
| 08 | JXWQ | held | "5.3% away" |
| 09 | QBLV | held | "11.9% away"; P/L Day `null` |
| 09 | ZVQN | delisted | "Delisted · code sells it when a price comes" |
| 10 | KZVQ | held | "11.9% away" |
| 10 | QPXW | line_hit | "Below its line · code sells at the next session’s first window"; gauge 1 |
| 10 | WZQJ | sold_line | "Sold at its line by code · 5 Nov" |
| 11 | VZQR, QKWZ | held | "7.1% away", "7.2% away" |
| 11 | XQJL | sold | "Closed by its delisting · 10 Nov" |
| 12 | WQZM | held | "9.0% away" |

That is 25 name objects in all. A held or line-hit name also carries:

- `isNew`, `mark`, `shares`, `entry` and `line`;
- `plOpen` and `plDay`, each `{ text, short, dir }` from `signedAmount`;
- `positionValue`, from `moneyText`.

**Lines that are neither the book's nor §5's** (each is a question):

- the key's label "This idea" (IQ-15);
- the sale and delisting pin facts (IQ-14);
- the shake facts' figures (IQ-11).

## 6. Questions for the Film Room chat

IQ-1 to IQ-10 were the preamble's, and Amendment A answered them. These questions continue from IQ-11. Each has my recommendation, and the slice is built as recommended unless it says otherwise. They are ordered by what blocks the Practice Field first.

**Needed before the Practice Field can match the files byte for byte**

- **IQ-11. The shake rule.**
  - *The problem:* settled item 3 gives the rule to the Practice Field, but nothing states its measure, its threshold or its tag rule. Ten samples send `shakesLive: true`, and samples 1, 3, 5, 10 and 11 carry shake pins.
  - *As built:* each sample names its shakes by hand. A fact's "fell" and the comparison's move are differences of the chart's two closes, in percentage points, with one decimal. Measured as a percent of the prior close instead, sample 1's "fell 5.1%" would read 5.0%.
  - *Recommend:* the Practice Field states its rule. Until then its tests take each sample's shakes (from, to, tag) as input and work out only the facts' figures. Once the rule lands, the builder is re-run in a small follow-up and both sides agree again.
- **IQ-12. Rounding and base.**
  - *The problem:* Appendix A says "percent from the starting amount" and names no rounding.
  - *As built:* points and `line.at` have two decimals, from what the names cost at entry. `distance.gauge` and `foot.progress` are sent unrounded, as the book sends them (`bookView.js:554`, `:679`).
  - *Recommend:* write that rule into Appendix A.
- **IQ-13. Sample 12 cannot come from a correct view.**
  - *The problem:* no correct view sends `dir: 2` or `reviewDoor`.
  - *Recommend:* the Practice Field builds sample 12 from its inputs like the others, applies the same two plants (`build-sample-views.mjs:634-638`), then compares the bytes.
- **IQ-14. The sale and delisting pin facts.**
  - *The problem:* §5 has no row for them.
  - *As built,* from the book's words:
    - "KQZT sold at its line by code · 12 Nov" (`STRIP.soldAtLine`);
    - "ZVQN · Delisted · code sells it when a price comes";
    - "XQJL · Closed by its delisting · 10 Nov".
  - *Recommend:* add §5 rows that put the date first, as a shake's fact and the design do: "12 Nov · KQZT sold at its line by code". That is a rebuild of samples 3, 4, 9, 10 and 11.
- **IQ-15. The chart key's label for the idea's own line.**
  - *The problem:* §5 has no row.
  - *As built:* "This idea".
  - *Recommend:* add a §5 row with "This idea", unless the design names it otherwise.
- **IQ-16. Two lines with no field.**
  - *The problem:* "The thesis, as written" is a §5 line, and the Selling row of §4 needs the view's line. Appendix A carries neither, and RP-2 forbids the page making them.
  - *Recommend:* add `thesis.label` and, for `selling` only, `selling: { word, rest }`, as the book sends it (`bookView.js:685-688`). Do it before the Practice Field builds. Every sample then gains the heading, and sample 8 gains the selling line.
- **IQ-17. "Entries" for bought-today.**
  - *The problem:* §7 row 7 says sample 7 proves "Entries, and no chart". IA-11 has the page read only a name's symbol, state and sentence, so it cannot draw an entry price.
  - *Recommend:* reword §7 row 7 to "the bought-today names, and no chart". If the entry price should be drawn, IA-11 gains `entry` for `bought_today`.

**Where the prompt and the spec disagree (the spec is followed)**

- **IQ-18. `place`.**
  - Prompt C-3 (`prompt:77`) says "1 or more". Appendix A (`spec:219`) and RP-18 (`spec:69`) say "always 1 in version 1".
  - *As built:* `place` must be 1 (`ideaPageModel.js:105-106`).
  - *Recommend:* keep it; relax it in version 2.
- **IQ-19. Where a pin sits.**
  - `prompt:107` puts a pin's y at the idea's value at the last final point at or before `to`. Spec §4 item 4 (`spec:88`) and the prompt's own `:67` put pins "on the idea's line". For a two-session shake, the first rule leaves the pin off the line it marks; sample 3's sat 62 units away.
  - *As built:* the pin sits where the drawn line passes its middle x. The prompt's rule is the fallback where no line passes (`ideaPageModel.js:572-613`).
  - *Recommend:* keep it.
- **IQ-20. A pin that ends on a point that is not final.**
  - *Where:* sample 9's delisting at session 10.
  - *As built:* the pin sits at the last final value before it, while the hollow point sits on the zero level.
  - *Recommend:* keep it. The pin marks where the idea last stood.
- **IQ-21. The first mark when the last close is not final.**
  - Prompt C-6 (`prompt:80`) allows the figures in any running state. RP-6 (`spec:57`) and §4 item 2 (`spec:79`) put the reason in their place.
  - *As built:* figures beside a last close that is not final break C-6 (`ideaPageModel.js:136`).
  - *Recommend:* keep it.

**Readings the checker made stricter**

- **IQ-22. Absent against `null`.**
  - Appendix A calls `tag`, `morePins`, the later thesis parts and `chart.line` "absent" when unused. The checker treats a `null` there as a problem, which drops the part.
  - A call night carrying a `text` also breaks C-12.
  - Before the first close, IA-8 says the foot is absent "like `soFar` and `chart`", but Appendix A sends `chart: null`. As built: `soFar` and `foot` absent; `chart` and `held` null.
  - *Recommend:* keep it. The view leaves fields out rather than sending `null`, except where Appendix A says `null`.
- **IQ-23. Rules added beyond C-1 to C-15.**
  - New rules:
    - C-16: `source` is non-empty;
    - C-17: `morePins` comes only with five pins while shakes are live;
    - C-18: the two night labels.
  - Stricter readings inside the existing rules:
    - C-4 checks `desk`;
    - C-8 rejects a level on several names and needs `final` to be true or false;
    - C-9 needs a shake's two ends to be final;
    - C-12 allows `notCarriedOut` on an Exit only;
    - C-14 checks a line-hit name's distance like a held one's;
    - C-15 keeps `day` within 0 to `of`.
  - *Recommend:* adopt them into the rule list.
- **IQ-24. The legend's order.**
  - *As built:* exactly one entry per kind present (IA-9), in §5's order (Shook it · Sold at its line · Removed by a delisting). The right entries in another order drop the chart with its pins.
  - *Recommend:* keep it.
- **IQ-25. What the head part holds.**
  - *As built:* `slot`, `place`, `slotLabel`, `desk`, `deskName`, `kind`, `subject`, `namesText`, `source`. A bad field the page does not draw (`desk`, `source`) still drops the head.
  - *Recommend:* keep one part, as the prompt lists it.
- **IQ-26. A one-name idea with no level.**
  - *As built:* allowed. It is a name with no line, IA-1's bare tile.
  - *Recommend:* keep it.

**Cross-checks the checker does not make (each passes today)**

- **IQ-27. The second mark against the pins.** "Held through 1 shake" passes beside "Nothing has shaken it yet."
  - *Recommend:* rule that form `none` means no shake pin and no `morePins`, then check it.
- **IQ-28. The foot against the chart.** `foot.of` is not checked against `chart.sessions`, nor `foot.day` against the last point's `i`, nor `progress` against day ÷ of. The book gives all three from one source (`bookView.js:672-679`).
  - *Recommend:* add the three checks to C-15.
- **IQ-29. A sold or delisted name with no pin.** Pins carry no symbol, so the checker cannot match them.
  - *Recommend:* leave it to the Practice Field's tests (RP-8).
- **IQ-30. The nights against the chart and the pins.** A pin's night is not checked to be the night of its `to`. In every sample it is.
  - *Recommend:* rule that it is, then check it under C-13.
- **IQ-31. `desk` and `source` values.** They are checked only as non-empty text, because their lists live in `api/` and the model may not import from there.
  - *Recommend:* keep it, or move the two lists to `src/data/` in a later slice.
- **IQ-32. The idea's state against its names' states.** Not checked; IA-11 limits C-14.
  - *Recommend:* leave it.
- **IQ-33. Two pins with the same `from`.** Allowed: "rising order of `from`" is read as never falling.
  - *Recommend:* keep it.

**Smaller points**

- **IQ-34. "its fixed basket".** Sample 2's comparison is the book's own name for it (`bookViewCopy.js:112`), which RP-4 asks for. RP-16 asks for no utility-looking word in a string, and "fixed" is one.
  - *Recommend:* keep the book's words. The CSS is unchanged (review record, the vite build).
- **IQ-35. A lone final point between two that are not final** is a run of one point, and a line of one point draws nothing.
  - *Recommend:* I2 draws a one-point run as a dot.
- **IQ-36. The usage line's exit code.** The prompt names none.
  - *As built:* 2, beside 1 for a difference.
  - *Recommend:* keep it.

## 7. The twelve samples

All are in `src/components/IdeaPage/__fixtures__/`. The invented agent is Pellow ("Pellow’s desk").

| # | File | What it proves |
|---|---|---|
| 1 | `ideaView.01.full-page.json` | The full page: one name, 12 closes of 30, shaken once ("9 to 10 Nov · fell 5.1% · XLI rose 0.4%"), a call every night, the level "Its line" |
| 2 | `ideaView.02.no-shakes-yet.json` | Three names, shakes measured and none: "Not shaken yet" and "Nothing has shaken it yet." |
| 3 | `ideaView.03.name-tiles.json` | The name tiles: one near its line (`near: true`), one with no distance (IA-1), one sold at its line. Two kinds of pin |
| 4 | `ideaView.04.shakes-not-live.json` | RP-9: `shakesLive` false, no second mark, no shake pin, and the sale's pin still drawn |
| 5 | `ideaView.05.last-close-not-final.json` | RP-6: the waiting reason in place of the figures, and a last point that is hollow, with no values |
| 6 | `ideaView.06.entering.json` | Entering: no marks, no chart, no foot, no `noPins` (IA-4, IA-8) |
| 7 | `ideaView.07.bought-today.json` | Bought today: two names with their sentence, no chart (see IQ-17) |
| 8 | `ideaView.08.selling-and-waiting.json` | Selling and waiting at once (Correction 1): two closes that are not final, an Exit not carried out, then one that settled |
| 9 | `ideaView.09.thesis-in-full.json` | All six later thesis parts. Also a delisting with no cash, so the first mark waits (review finding F5-2) |
| 10 | `ideaView.10.five-of-eight-pins.json` | Seven shakes and one sale: the sale and the four newest shakes, with "3 more shakes". *Note:* the invented call on night 18 says QPXW "closed below its line", but its figures cross the line at close 19 (review finding F5-8; not changed) |
| 11 | `ideaView.11.three-night-kinds.json` | The pin panel's three kinds: a call, a failed check (night 6), a night with no call (night 9) |
| 12 | `ideaView.12.unknown-field-and-bad-part.json` | RP-10: an unknown field (`reviewDoor`) is ignored, and the first mark's `dir: 2` drops that part alone |

## 8. The tests and the mutation battery

**The rows** (all passing at `0c098b89`: 365 + 60 = 425).

| Row | What it holds | Where |
|---|---|---|
| 1 | Samples 1 to 11 pass; sample 12 fails in exactly its one part | `ideaPageModel.test.js:53` |
| 2 | Every rule C-1 to C-18 fails at its path when planted; what Appendix A allows passes | `:250`, `:289` |
| 3 | The reader: sample 12 loses one part; unknown fields in every part change nothing; each part drops on its own; field-by-field reads | `:346` |
| 4 | `shakesLive` false removes the second mark, shake pins, `noPins` and `morePins`, even when wrongly sent; the sale's pin stays | `:486` |
| 5 | The geometry: runs, hollow points, the range, the paddings, finite numbers, pins on the drawn line, a 100,000-point chart | `:565` |
| 6 | `openingPin` on samples 1, 3, 10 and an empty list; the nights | `:742` |
| 7 | Every string and number the reader returns is found in that sample (marked samples too) | `:785` |
| 8 | Each file equals the builder's output byte for byte, has no carriage return, and ends with one line feed | `build-sample-views.test.js:67` |
| 9 | No sample symbol is a real one; no line or key looks like a uid; no company of the app's list; numbers as digits | `:107` |
| 10 | The model imports nothing from `api/`, React, the hub or the Film Room, and uses no browser API | `ideaPageModel.test.js:817` |
| — | The builder's command, and its isolation (no credential, no network) | `build-sample-views.test.js:159`, `:211` |

**The battery.** It ran in three parts, on an archive of the code head. The review record ("The mutation battery") has each part in full.

- **Part 1:** 156 mutants, one or more for each behaviour, and 2 more run with `--write`. At `0c098b89`: 156 KILLED, and both `--write` runs KILLED.
- **Part 2:** 50 mutants for row 2's rows that part 1 left unreached, and row 5's finite rows. 50 KILLED.
- **Part 3:** 41 mutants for the 55 rows still unreached. 40 KILLED. 1 BROKEN first cut, a rename of file 12 that left the test file unable to load, was re-cut as a copy and KILLED.
- **Row reach:** all 425 rows fail under at least one mutant, read from vitest's JSON reports.
- **What it found:**
  - **Four rows the tests lacked,** now added: one in `9179069f`, two in `c2cc598f`, one in `0c098b89`.
  - **Six rows that fail only when two guards go,** because a second guard stands behind the first. They are listed in the review record, not counted as weak.
  - **One row that holds vacuously** for sample 12, which sends no pin.

**The other checks.**

- `lint:gate` (`eslint . --config eslint.gate.config.js --max-warnings 0`): exit 0 and no message, at `0c098b89` (WSL, Node 20.20.2).
- The full suite on Linux (WSL, `TZ=UTC`, 8 workers): exit 0 at `0c098b89`, in 437 seconds. 1,768 test files passed and 16 were skipped; 42,783 rows passed, 229 were skipped, and none failed. The slice's two files ran in it, with 365 and 60 rows, all passing.
- `vite build` of the head against `main`: byte-identical. `main` (`01825bcc`) and the head (`0c098b89`), each built from an LF archive in a folder of the same name, give the same 129 files byte for byte, the CSS included. A planted class proves the compare would see a change (the review record, "The vite build").

## 9. Found outside the task

These are reported, not fixed.

1. **The failed-check line mixes two apostrophes.** Sample 11 reads "Pellow’s desk could not complete today's check; nothing changed."
   - The desk's name uses ’ (`bookViewCopy.js:64-71`).
   - The rest comes from `CODE_FALLBACK_NOTE`, with a straight ' (`api/_utils/practiceField/agentConfig.js:80`).
   - The sample copies the book as it is.
2. **`desk` sends an engine key.** Appendix A sends `desk` ("shadow" in every sample). The book's copy module says the desk ids "stay the engine's keys and are never shown" (`bookViewCopy.js:62`). Slice I2 must never draw it.
3. **The design counts sessions differently from the book.** Refuter 3 decoded the design of record:
   - It scales x to `of − 1` sessions, and starts its lines at zero on the entry date.
   - The book runs `i` from 0 to `sessions`, which is `sessions + 1` closes (`windows.js`). In the samples, `i` 0 is the entry session's own close.
   - Slice I2 should follow the book.

## 10. Files on the branch

Ten commits on `01825bcc`. The first eight:

1. `63f80a13`: the build prompt, spec V1.1 and Amendment A, verbatim.
2. `e3fd7531`: the model, the twelve samples, the builder and the tests.
3. `14ec6893`: each sample's first mark and last closes agree with its own names.
4. `939448eb`: the review's confirmed fixes to the checker, the pins and two samples.
5. `1fc27e99`: the rows the test review found missing.
6. `9179069f`: a pin across a close that is not final sits on its end (found by the battery).
7. `c2cc598f`: the two rows the battery found missing.
8. `0c098b89`: a sale starting between two points (found by the battery).

The ninth adds this report and the review record, and the tenth corrects three of this report's line citations. Neither changes code.

| File | Lines | What |
|---|---|---|
| `docs/design/20261204_BUILD_PROMPT_IDEA_PAGE_I1_CONTRACT_AND_MODEL.md` | 428 | The prompt, verbatim |
| `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md` | 249 | The spec, verbatim |
| `docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_A.md` | 59 | Amendment A, verbatim |
| `src/components/IdeaPage/ideaPageModel.js` | 646 | The model |
| `src/components/IdeaPage/ideaPageModel.test.js` | 855 | Its tests |
| `src/components/IdeaPage/__fixtures__/ideaView.01` to `.12` `*.json` | 2,635 | The twelve samples |
| `scripts/idea-page/build-sample-views.mjs` | 698 | The builder |
| `scripts/idea-page/build-sample-views.test.js` | 256 | Its tests |
| `.gitattributes` | +3 | The narrow rule |
| `docs/audits/20261204_BUILD_IDEA_PAGE_I1.md` | — | This report |
| `docs/audits/20261204_BUILD_IDEA_PAGE_I1_REVIEW.md` | — | The review record |

**Copy outside the tree:** `C:/Users/fashr/Documents/claude-reports/20261204_BUILD_IDEA_PAGE_I1.md`, byte-identical to this file as committed. The review record sits beside it.
