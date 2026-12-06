# The idea's page, slice I2: the review record

**Branch:** `claude/idea-page-i2-page`
**Reviewed:** the lenses read `d724f893`, the first refuter wave `96274dc7`, and the second and third waves `1df35cc9`.
**Final code:** `ba711ca0`. **Merged head:** `589c1550`, which is `ba711ca0` with origin/main `f0dd1f70` merged in for the final checks.
**Amendment C (§6 and §7):** the lenses read `de482298`, the refuters `e5ad3a6f` and `3b76bf1e`. **Final code:** `d4544359`, which is `79c90a26` with origin/main `0950e738` merged in (`f0c3e5a4`) and one row narrowed after the battery's coverage check (§7).
**Build report:** `docs/audits/20261204_BUILD_IDEA_PAGE_I2.md`

## 1. How the review ran

**Five lenses** each read the build at `d724f893` for one kind of defect:
- AX, access and input;
- DR, the drawing against the design of record (F9Run) and the rulings;
- GD, the binding rules and the guards;
- TI, test integrity against section 3 of the prompt;
- WD, the words: every word from the view.

They filed 40 findings: AX-1 to AX-8, DR-1 to DR-8, GD-1 to GD-7, TI-1 to TI-10 and WD-1 to WD-7.

**Each finding got a disposition.** It was either fixed, with its commit and the row that holds it, or left as a note or question (an IQ in the build report's §8), or left for the mount. The first fixes are `dc77c652`, `3469f688`, `ccbd80fc`, `2d1e67c0`, `0626bb88` and `96274dc7`.

**Each group of findings got one refuter.** There were 32 groups, R01 to R32; a few findings shared a group. Each refuter worked in its own snapshot tree (`git archive` of a full sha, LF, with a `node_modules` junction), never in the worktree. Each one:
- re-planted the finding on the lens's head, to see whether the finding holds;
- planted it on the review head, against the disposition, to see whether the answer holds;
- ran a vite build;
- reported any new defect it met.

Verdicts on a finding are CONFIRMED, PARTLY CONFIRMED or NOT CONFIRMED. Verdicts on an answer are HOLDS, PARTLY HOLDS or FAILS. Every plant was restored and checked against its git blob. Refuters' trees, plants and logs sit outside the repository.

**The three waves:**
- **Wave 1:** R01 to R11, on `96274dc7`. Its findings changed code in `85188a05` and `1df35cc9`.
- **Waves 2 and 3:** R12 to R32, on `1df35cc9`. Their findings changed code once, in `ba711ca0`.

**No fourth wave.** Each wave found fresh partial gaps in the last wave's fixes. So the rows `ba711ca0` added are proved by planted mutants instead (§4): B97 to B140, each judged by the row it was written for, not by its row group.

## 2. Wave 1 (head `96274dc7`)

| Group | Lenses | Finding | Answer | What followed |
|---|---|---|---|---|
| R01 | AX-1, DR-1 | CONFIRMED (the lens's tap shares reproduced exactly) | PARTLY HOLDS: every mark's box chooses its pin, but a centring transform gives each button a layer of its own, and that passed every row | `85188a05`: row 6 bars every layering property on a pin's button, in the module and the stylesheet. `1df35cc9`: the shoot fails on a tap that chose another pin than the mark drawn there, found from the marks' boxes. IQ-40 |
| R02 | AX-2, WD-1 | CONFIRMED | HOLDS | New: sample 2's second value stood 13 px lower when its label wrapped. `85188a05`: the figures share the cell's two rows. `1df35cc9`: the shoot fails on values standing apart |
| R03 | AX-3, TI-2 | CONFIRMED | PARTLY HOLDS: an `onKeyPressCapture` that held back Enter in Edge passed every row | `85188a05`: row 5 bars every handler prop but `onClick`, and spread props; row 6 sends Enter and Space with their codes. `1df35cc9`: the shoot fails on a key that did not choose its pin |
| R04 | AX-4 | CONFIRMED, with a nuance | PARTLY HOLDS: the flat marks lacked the border | `85188a05`: every delisting mark keeps its border (chart, legend, name, panel). IQ-51 |
| R05 | AX-5 | PARTLY CONFIRMED | HOLDS | IQ-54 (Safari's lists still owe a check) |
| R06 | AX-6 | CONFIRMED | HOLDS | `85188a05`: a headings row (the subject `h2`, the thesis's label `h3`, nothing else). IQ-52 |
| R07 | AX-7 | CONFIRMED | PARTLY HOLDS: an `aria-labelledby` renamed every pin with every row green | `85188a05`: nothing but its fact names a pin's button; the false "read once" comment corrected. IQ-53 |
| R08 | AX-8 | CONFIRMED | FAILS: the next night's view moved the pressed pin | `85188a05`: the chosen pin is kept by its kind, its sessions and a count, with re-render rows. IQ-58 |
| R09 | DR-2, WD-7 | CONFIRMED | HOLDS | `85188a05`: a row pins the figures' rules and the stacking point; the style comment corrected. IQ-48 |
| R10 | DR-3 | CONFIRMED | HOLDS (the numbers move: at 320 the chart ends at 601.0) | `85188a05`: a row keeps the plot to the model's box. IQ-39, IQ-41 |
| R11 | DR-4 | CONFIRMED | HOLDS | IQ-55 (no answer may measure the chart) |

## 3. Waves 2 and 3 (head `1df35cc9`)

| Group | Lenses | Finding | Answer | What followed (`ba711ca0` unless named) |
|---|---|---|---|---|
| R12 | DR-5 | CONFIRMED, as a note | PARTLY HOLDS: the prompt covers only what the view does not send, and the view sends the pins | §5 cites spec §4 items 4 and 9. The foot's comment says the pins are left out. IQ-57 |
| R13 | DR-6, WD-2 | CONFIRMED | HOLDS for the behaviour (11 planted places × 3 widths); two plants of the late place passed every row | Row 8 pins both places' expressions (B105, B106). The shoot fails on a today date that meets another. IQ-61 |
| R14 | DR-7 | CONFIRMED ("identical" overstated) | PARTLY HOLDS: the hollow is the build's own, and the design's `!endPin` was dropped | `!endPin` restored, with a row (B135, B136). IQ-45 rewritten with three looks |
| R15 | DR-8 | CONFIRMED | PARTLY HOLDS: the drawn sizes matched but most were unguarded; the thesis's later parts were 13 | Later parts at 13.5. Row 8 holds the sizes, and every measure set is read and every one read is set (B107 to B111, B113). IQ-56 |
| R16 | GD-1 | CONFIRMED (the lens's build predated `d724f893`) | HOLDS: `1df35cc9` against main, 129 files, none differ | Re-made on the merged head with a new control (§5) |
| R17 | GD-2, TI-10 | CONFIRMED | PARTLY HOLDS: globs with `?`, `[...]` or `@(...)`, and a `.ts` importer, passed | Row 9: a glob keeps its `?`; syntax the scan cannot read fails closed; every module kind is parsed; root files and the root `index.html`'s scripts are read (B101 to B104) |
| R18 | GD-3 | CONFIRMED | PARTLY HOLDS: an `.mts` shadow of a page module passed | Row 5 lists every module kind the bundler loads, `.mts` and `.cts` included (B97) |
| R19 | GD-4, TI-9 | CONFIRMED | PARTLY HOLDS: template-literal keys and three of the hub's names passed | Row 5 reads keys through `literalOf`. It adds `subscribe…`, `onSnapshot`, `getDoc…`, `query`, `onAuthStateChanged`, `searchParams`, `hardwareConcurrency` and `deviceMemory`, plus resource attributes and `url(` (B114 to B118). `Object.assign(el, { onkeydown })` and `Function('return this')()` are ruled deliberate evasion: review's to catch, not a scan's |
| R20 | GD-5, TI-8 | CONFIRMED | HOLDS for every filed plant; two new evasions passed | The drawn stylesheet is `IP_CSS` and the only one (B100). `content` is read in any case and behind a comment (B98, B99) |
| R21 | GD-6 | CONFIRMED | PARTLY HOLDS: the code holds, but beyond the prompt's letter | IQ-37 states the exact rule and lines, that the change goes beyond the letter, and that the prompt's remedy was STOP and report. §11 lists row 10's two gaps (I1's) |
| R22 | GD-7 | CONFIRMED | PARTLY HOLDS: a copy of the harness's source folder, or files beside an earlier build, were emptied | The harness config empties only an earlier build, alone (index.html with the marker and an `assets/` script, and `assets/`). Checked by hand: §5 |
| R23 | TI-1 | CONFIRMED | PARTLY HOLDS: words dropped inside the chart (key, level, dates) and the panel's label passed; the second mark's and the foot's shapes were unchecked | Row 8 reads the chart's and the panel's words in order, the second mark's form and the foot's bar (B129 to B134) |
| R24 | TI-3 | CONFIRMED for five of six fields (`place`, a number, was already caught) | HOLDS | The IC-11 row reads all six fields, the place included (B123) |
| R25 | TI-4 | CONFIRMED | HOLDS; new: the panel's call label unguarded | The panel's full words are checked (B119). The disposition's plant is named `pins[kept]` since `85188a05` |
| R26 | TI-5 | CONFIRMED | HOLDS; new: the no-night branches never reached | A planted pin with no night (B112). IQ-60 (`aria-atomic`) |
| R27 | TI-6 | CONFIRMED | PARTLY HOLDS: an upright to a hollow point, a slanted line, a polyline and a comma-written path passed | Row 3 names every straight line, allows only lines, paths and circles, and reads path data in any form (B124 to B127). IQ-62 |
| R28 | TI-7 | CONFIRMED | PARTLY HOLDS: a mark set off its button, and stylesheet rules on the pins, passed jsdom | The holder's style is pinned. No rule of the stylesheet touches the pins but the focus ring. The shoot fails on a mark off its button's centre (B137 to B140) |
| R29 | WD-3 | CONFIRMED | PARTLY HOLDS: the panel's call word was unchecked, since every sample pin's call is a hold | A planted pin whose night is an exit (B120, B122). §9 notes the prompt's "every chosen word given a unique ending" against the helper |
| R30 | WD-4 | CONFIRMED | PARTLY HOLDS: the panel's call word, byline and exit line were unguarded, and a direct read of `view` was unscanned | The panel's full words (B121). The page reads `view` through the reader alone (B128) |
| R31 | WD-5 | CONFIRMED | HOLDS (the question), with three refinements | IQ-43 rewritten. §11: nothing ties the chart's today label to the newest night |
| R32 | WD-6 | PARTLY CONFIRMED (no conflict with RP-4) | PARTLY HOLDS: the question was worded wrongly three ways | IQ-59: `thesis.byline` against the desk's name; the conflict is with the book screen's own words; the hub's precedent; the four call sites |

## 4. What `ba711ca0` changed, and how each change is proved

**The page:**
- `IdeaPageChart.jsx`: the idea's end dot gives way to a pin on the last final close, as the design's `R9Chart` draws it. No sample puts a pin there.
- `IdeaPageParts.jsx`: the thesis's later parts are quoted at 13.5. Two comments changed.
- `ideaPageStyle.js`: the note names the quotes' fixed sizes.

**The harness:** the build's emptying guard, and two new shoot faults.

**The rows:** rows 2, 3, 5, 6, 8 and 9, as listed above.

**The battery.** Each new row has at least one planted mutant (B97 to B140). Each mutant counts as killed only when a row it names goes red: the row's own title, not its row group. On the merged head all 44 were killed by the row they were written for.

## 5. The gate controls on the final head

- **Build compare.** The merged head `589c1550` and main `f0dd1f70` were each built from a fresh LF archive tree.
  - `diff -r` exits 0 over 129 files, and the sorted md5 lists are equal.
  - The warning logs are equal once the tree's folder name is replaced.
  - **Control:** one comment line of utility words appended to `IdeaPage.jsdom.test.jsx`. Its build differs from main's (239 entries), and its CSS gains the planted rules. So the compare sees a test file's text, and the strings the new rows hold (`url(`, `@import`, `image-set`, `<img src=…>`) mint nothing.
- **Harness guard (R22), by hand.** On a fresh tree of the merged head, each case built or refused as it should. The checks ran from a scratch script outside the repository. Every refusal printed "IDEA_PAGE_HARNESS_OUT holds files that are not an earlier harness build, and the build would empty it", or the inside-the-tree error.
  - **Built:** a new folder (exit 0, 3 files), and the same folder again while it held only that earlier build (exit 0).
  - **Refused, folder left unchanged** (exit 1 each; A1 and A2 checked by md5, A3 and A5 by their files kept):
    - A1, a copy of the harness's source folder (the case R22 found);
    - A2, an earlier build with a `measures.json` beside it (R22's second case);
    - A3, a foreign folder holding one file;
    - A5, an earlier build whose page had lost the marker.
  - **Refused, nothing written:** A4, a folder inside the tree.
  - No test row covers the guard: the scripts are not collected by any test run.
- **The shoot.** On the merged head, in Edge 158: 36 pages, "faults: 0", exit 0, no request refused. Both faults new in `ba711ca0` were measured clean: every mark is 0 px off its button's centre, and no today date meets another date. Build report §7.
- **The full suite on Linux.** On the merged head, `TZ=UTC`, 8 workers. Files: 1775 passed, 1 failed, 16 skipped. Tests: 43579 passed, 1 failed, 229 skipped. The one red row is I1's builder row (`build-sample-views.test.js:278`), which also fails at `main` on this machine's Linux Node (build report §11). The folder's 790 rows all pass.
- **The lint gate.** `eslint . --config eslint.gate.config.js --max-warnings 0`: exit 0.
- **The battery.** 140 mutants on the merged head, each restored before the next. 139 were killed by their own row, and B61 by another: row 8's selling-line row, as in the earlier round. None survived, broke or was skipped. The tree matched its blobs afterwards. Build report §9.

## 6. Amendment C (one wave)

Amendment C's checks ask for two lenses on the diff, each finding with a refuter on its own snapshot tree. Both lenses read `de482298`:
- **AD, the drawing and access:** ID-4, ID-7, ID-9, ID-11, ID-15 to ID-17, ID-19, ID-23 and ID-24. It filed AD-1 to AD-8.
- **TC, test integrity,** I1's rows and C-20 included. It filed TC-1 to TC-10.

**The answers.** AD's were made in `e5ad3a6f`, TC's in `3b76bf1e`. Then one refuter wave, R33 to R41, and no second: the founder asked for one wave. R33 to R37 worked on `e5ad3a6f`, R38 to R41 on `3b76bf1e`, each in its own snapshot tree, as in §1, with the same verdict words. What they found was fixed in rows, each with a planted mutant (§7), or left as a question in the build report's §13.

### The findings

| Finding | What the lens found | Answer |
|---|---|---|
| AD-1 | ID-4: a pin's step back onto a close that is not final stopped it. A pin on such a close, or just after one, never moved, so on a view the checker passes two marks could meet, or stand at one place | Fixed in `e5ad3a6f`: a step where no run passes places nothing, and the pin steps on over the gap to the line before it. The gap row rewritten, and two rows for the lens's plants on sample 9's chart |
| AD-2 | At 320 the chosen pin's ring, with its teal band, reaches over a neighbour's mark in samples 10 and 11 | A question (build report, IQ-63) |
| AD-3 | ID-11's wide page: both rows take the lower row's shares, where the design splits its top row evenly; and the side column falls under the thesis | A question: options A and B (IQ-67) |
| AD-4 | In forced colours, parts outside the chart still lose their marks; ID-15's rule covers the chart | A question (IQ-68) |
| AD-5 | The point that isn't final kept 2 in its own `r`. Where a browser reads no `r` from a rule, a run of them would touch at 320 | Fixed in `e5ad3a6f`: its own `r` is 1.5, the narrow page's size |
| AD-6 | ID-16's "Last night" heading sat inside a span | Fixed in `e5ad3a6f`: its row is a block, and the headings row checks every heading's parent |
| AD-7 | The chosen pin's guide runs behind a lower pin's mark | A note: the design's `R9Chart` draws it so |
| AD-8 | The focus ring crosses neighbouring marks at 320 | A note: it was so before Amendment C |
| TC-1 | No page row for a view that fails C-20, so a page that drew its night anyway passed | Fixed in `3b76bf1e`: the ID-29 rows, on sample 1 a session early and sample 10 a session late |
| TC-2 | Row 3 read the drawings but not the plot's other layer, and pointed at a row that does not hold what it said | Fixed in `3b76bf1e`: row 3 reads the plot's children, and the pointer is gone |
| TC-3 | A spread that stops at 30 units or less (`<=`) passed every row | Fixed in `3b76bf1e`: a row at exactly 30 units |
| TC-4 | The spread's purity row read its imports by pattern: a bare import and a re-export passed | Fixed in `3b76bf1e`: its imports are read from the syntax tree |
| TC-5 | Row 10 missed `import.meta['glob']` and `createRequire` | Fixed in `3b76bf1e`: both are listed as chosen at run time, and Node's `module` is barred |
| TC-6 | The builder row's first-line check lets any later line through | `3b76bf1e` allowed only Node's warning shapes after it. R41 found that went beyond ID-27's letter, so `3314b086` restored the letter: a question (IQ-69) |
| TC-7 | C-20 reports an empty nights list even where the chart's points are C-8's problem | A question (IQ-71) |
| TC-8 | The spread's rows that hold for every pin ran on samples whose pins mostly do not move | Fixed in `3b76bf1e`: those rows run over six views whose pins move |
| TC-9 | Two C-20 mutants were killed only by I1's older rows | Fixed in `3b76bf1e`: rows for whole last indexes C-8 refuses, and for points that skip a session |
| TC-10 | Row 2's check cannot see a caption's words: a caption is allowed to join the view's words with the captions' own | A note, by design: rows that read the exact words pin each caption. R39 added two |

### The refuters

| Group | Findings | Finding | Answer | What followed |
|---|---|---|---|---|
| R33 | AD-1 | CONFIRMED | PARTLY HOLDS. Every plant was fixed: two marks 4.54 px apart now stand 25.9 px apart, and two at one place 25.06 px. The samples draw as before. Over 13,391 and 13,323 generated views, no pin broke the spread's rules. But a step over a gap that does not count among the 80 passed every row | `3cfc4277`: a row where a gap of 20 sessions spends all 80 steps. New, for a ruling (IQ-66): with a gap right after the entry, three pins can land at session 0 together; a pin can be drawn up to 20 sessions back; and where a gap spends all 80 steps, a pin stays where the model put it |
| R34 | AD-5, AD-6 | CONFIRMED, both | AD-5 HOLDS: a plant of `r` 2 turns five rows red. AD-6 PARTLY HOLDS: a span put back round the heading in the night that is not a call passed every row | `f6ca82c3`: both ID-7 rows check the heading's row, and the headings row reads a wider list of elements that hold text alone |
| R35 | AD-2, AD-7, AD-8 | CONFIRMED. AD-7 is wider: sample 3, whose pins do not move, does it too. AD-8 happens at 390 as well | PARTLY HOLDS. The samples need 35 units, not "about 34", to keep the chosen ring clear. "The marks never meet" holds for the twelve samples only: two delisting squares 30.23 units apart on a slant overlap by 0.45 px. The shoot reports a square beside a circle as meeting where they clear by 0.3 to 0.7 px | `3314b086`: the shoot's comment says a meeting it reports may be a near miss, and none is missed. New, latent: a diamond's or a square's tap area is its whole box (IQ-65) |
| R36 | AD-3 | PARTLY CONFIRMED | PARTLY HOLDS. The 1.75 to 1 shares are not forced: 1fr 1fr also starts the chart under the marks, with the shoot clean at five widths. The side column under the thesis is forced. The build report had two stale lines | `3cfc4277`: the comments give the columns' widths at 900. The build report's §2 row 17 and §3 F3 are corrected. Options A and B, measured (IQ-67) |
| R37 | AD-4 | CONFIRMED, and wider: the gauges and the foot's bar vanish in both palettes, and the held mark in the light one | HOLDS: under ID-15 the chart's strokes, dots, ring and guide hold in both palettes | IQ-51 undercounted. A question (IQ-68) |
| R38 | TC-1, TC-7, TC-9 | TC-1 and TC-9 CONFIRMED. TC-7 PARTLY CONFIRMED: the addendum's letter backs the code | TC-1 and TC-9 HOLD. TC-7 HOLDS as a question. New: the panel's night was unchecked; a page that kept the last good night across views passed; and C-20's empty-list clause read only with points passed | `3314b086`: the panel draws no night; a page redrawn from the whole sample keeps none; a row holds the letter's reading of an empty nights list. New, for a ruling: a view with no nights fails C-13 on every pin, so its chart drops too (IQ-72) |
| R39 | TC-2, TC-10 | CONFIRMED, both | PARTLY HOLDS, both. Row 3 passed a style key added to the guide or the level's label, a stem in a mark's holder, a part added beside the chart, a tick by the today date, a line ending short, a line's width, and a circle with no name. The captions passed a thesis signed only when it has a date, and a call signed with the night's date | `79c90a26`: row 3 reads each part of the plot and beside it, and each line's run to the hundredth; the captions' two cases; row 5 reads the caption calls with the module's notes taken out. A rule in the stylesheet that paints something jsdom cannot see is left to the pictures |
| R40 | TC-3, TC-4, TC-8 | CONFIRMED, each | HOLDS, each. Residuals: the threshold was tied from above only (`< PIN_SPACE - 0.4` passed), and the purity row missed `getBuiltinModule` reached through `process` | `fb6c244b`: a row at 29.87 units; the purity row reads the syntax tree. `ce9ac148`: the spread's header says where a pin may stay off the line. Dropping `back > 0` is an equivalent mutant: the line gives no place below session 0 |
| R41 | TC-5, TC-6 | TC-5 PARTLY CONFIRMED. TC-6 CONFIRMED | PARTLY HOLDS, both. Row 10 passed cheap forms: `getBuiltinModule('module')`, `require` passed on by another name, `require?.()`, `eval`, and import lines its pattern misread. The later-line check was too tight for Node's real warnings and went past ID-27's letter | `3314b086`: row 10 reads those forms, and its import lines from the syntax tree; names built from strings, `Function` and the module runner's own names are left to review. The builder row is ID-27's letter again (IQ-69) |

## 7. Amendment C: the battery and the gate controls

- **The battery's first run, on `f0c3e5a4`.** 117 mutants, B141 to B258 less B241, each written for one new or changed row. 116 were killed by their own row. B152 broke: its planted `import()` named a hub file that does not exist, so Vite refused to load the page's test file at all. Planted again with a hub file that exists, row 5 kills it. B241 was dropped: it planted R41's builder that writes a second line after its usage line, which ID-27's letter cannot see (IQ-69).
- **The coverage check.** It set each row new or changed since `b9c60f73` against the rows the mutants failed. Six changed rows had failed under none:
  - B152's row, above;
  - "marked sample N, each pin chosen in turn", for the five samples that draw no pin. The row looped over the pins, so for those samples it checked nothing and could not fail.

  `d4544359` runs that row only on the seven samples that draw pins, and first checks that every pin is drawn. B259, a word of the page's own planted in the thesis's caption, fails it.
- **The battery's final run, on `d4544359`.** 118 mutants. All were killed by the row each was written for: none survived, broke, was killed only by another row, or was skipped. Every row new or changed since `b9c60f73`, 212 in all, fails under at least one. Each mutant was planted alone in a fresh LF tree of the commit, judged by vitest's exit code and by which rows failed, and restored before the next. The trees matched the commit's blobs afterwards. Build report §13.6.
- **Build compare.** `d4544359` and main `0950e738`, each built from a fresh LF archive tree.
  - `diff -r` exits 0 over 129 files, and the sorted md5 lists are equal.
  - The warning logs are equal once the tree's folder name is replaced.
  - **Control:** the same comment line of utility words appended to `IdeaPage.jsdom.test.jsx`. Its build differs from main's (240 lines of the md5 lists' diff), and its CSS gains `skew-y-6` and `mix-blend-difference`. So the compare still sees a test file's text.
- **The shoot.** On `d4544359`, in Edge 158.0.4370.61: 36 pages, "faults: 0", exit 0, no request refused. The amendment's two new faults, two pins' marks that meet and a pin whose own share of its button is under 576 px², were measured clean on every page, with each pin chosen in turn. Sample 10's least are 6.9 px and 1140 px² at 390, 1.16 px and 852 px² at 320, and 40.47 px and 1936 px² at 1280. Build report §13.7.
- **The full suite on Linux.** On `d4544359`, Node 22.22.2, `TZ=UTC`, 8 workers. Files: 1786 passed, 16 skipped. Tests: 43953 passed, none failed, 229 skipped. I1's builder row now passes under Node 22 (ID-27). Under Node 20.20.2 the builder file's 66 rows pass too.
- **The lint gate.** `eslint . --config eslint.gate.config.js --max-warnings 0`: exit 0, over 4492 files.
- **`--check`.** The builder row spawns it and expects exit 0 with "All 12 sample views match." (`build-sample-views.test.js:274-276`). It passed in both runs. The builder was not run by hand.
