# Beta task 2.4, invited players and privacy: the review

Date: Friday 18 Dec 2026, US Central. Branch `claude/invited-players`. The build record is
`docs/audits/20261218_INVITED_PLAYERS_BUILD.md`.

No reviewer or refuter made a model call, a search or a network request ($0), ran the emulator (the coordinator ran it),
opened a sealed file, or printed a player's or a case's words. Every one worked on sentences and numbers written for the
rows, on its own `git archive` snapshot, read-only on git; scratch rows were deleted and every planted bug restored and
checked by hash.

## How it was reviewed (BUILD_RULES section 2)

The build changes 29 files and about 4,300 lines against main, so the review is mandatory on both counts.

- **Four lenses, each on its own snapshot of `7a6b105fa`.** Each was told to find faults, not to confirm the build, and
  was given the founder's rulings, the go and the build prompt word for word:
  - A (prefix IPA): isolation, and what reaches an invited player.
  - B (IPB): the notice, the spend order, the transactions and the rules.
  - C (IPC): the tests, the mutating lens, run last, on its own tree (its own planted bugs).
  - D (IPD): the letter, the standing rules and the consistency of the comments with the code.
- **Every finding of A, B and D went to a refuter** with a snapshot of its own: one took A and B (prefix IPR), the other
  D (prefix IPV). Each reproduced what it could with scratch rows it then deleted.
- **C's findings are planted bugs that stayed green.** C planted 131 bugs, one at a time, in its own tree. It ran nine
  named test files (216 rows) and, for each plant that stayed green there, 50 files (1,447 rows). Each file was restored
  from its bytes and checked by hash, then checked against the commit's blobs. The coordinator planted every one that
  stayed green again on a snapshot of the fixed code before calling it a finding. Plants in `firestore.rules` and the
  reserved-id plant can only fail on the emulator, so the coordinator ran those there.
- **The fixes went to a fix-check refuter** (prefix IPF) on a snapshot of `cfba5002c`, told to break them. Every fix's
  own defect turned its own row red. It found no blocking finding, two MINOR (IPF-1, IPF-3) and three NOTEs (IPF-2,
  IPF-4, IPF-5), each taken in `9813d0748`: three rows and three comments, no code line. The coordinator planted each of
  the five green bugs again against the new rows; all five went red (section "The fix check" below). No second fix check
  was run: after it only rows and comments changed, and every row was proven red under its plant.

## The verdict

| | Count |
|---|---|
| Blocking findings | none |
| Findings | 41. Lens A 6, B 2, C 12, D 11; the refuters' own 5 (IPR-9 to IPR-11, IPV-12, IPV-13); the fix check's 5 (IPF-1 to IPF-5). One MAJOR (IPC-1), fixed |
| Confirmed defects, fixed | IPA-2 (= IPD-3), IPA-3; test strength: IPA-4, IPA-6, IPD-7 and lens C's IPC-1 to IPC-10 (IPC-1 MAJOR: a row that could not fail); words: IPD-5, IPD-6, IPD-9, F1's clause; the fix check's IPF-1 to IPF-5 (rows and words) |
| Proven on the emulator | IPA-4 and IPC-11 (the reserved id), IPC-12 (the three rules plants) |
| Readings for the founder | IPA-1 (= IPD-1), IPD-4 with IPV-13, IPD-8 (= IPR-10), IPB-1, IPB-2, IPV-12, M6, the R5 tension |
| Refuted | IPD-2 as a defect (the replay was run; a reporting duty); IPA-1's severity (MAJOR to MINOR) and its suggested fix as worded |

## Every finding

**IPA-1 (= IPD-1), the off-list ticker. PARTLY: a reading for the founder, not a defect.** An invited player who types
a ticker off the list gets 400 `invalid_request` with main's line, "That request could not be read. Try again.", and
nothing else; the founder's answer also carries `reason: 'not_on_list'` and `word`. The same cut removes every
`invalid_intent` reason. R1's refuter: dropping `reason` follows R5's letter ("Everything else is absent by default");
dropping `word` is a decision R5 leaves to the founder. The lens's fix as worded (name `reason` and `word`) is unsafe:
four rows went red, because a top-level `reason` would also pass `step_failed`'s codes, which R5 removed. Naming `word`
alone is clean (the only refusal in `api/` that carries one). Left as built; the question is in the build record,
section 11.

**IPA-2 (= IPD-3), a uid on both lists. CONFIRMED, MINOR, fixed.** The build admitted the invited door to any caller the
owner's admission refused (`invited = !owner && invitedPlayerOnFor(uid)`). Q3's fourth condition, approved as written
by R1, is "the uid is not on the cockpit list". They differ only when idea records are off
(`HYPOTHESIS_RECORDS_ENABLED`, a documented rollback): the founder's path then answers 404, and a uid on both lists
would have come in through the invited door. The fix: `invitedPlayerOnFor` refuses a uid on the cockpit list
(`gate.js:153`), a line of its own so the two census rows that pin the next line stay as they are. Rows: two in
`gate.invited.test.js` and one at the route, with the idea records' mock set apart from the cockpit list's; a fourth
(the route's mode `'on'`: an owner off the cockpit list is never invited) for the gate's `!owner` term. Each turns red
with its line taken out. Where `invitedPlayerOnFor` runs (the route's mode `'allowlist'`), the owner's admission has
already read the cockpit list for this uid, so the line reads nothing new.

**IPA-3, older sessions on the open list. CONFIRMED, MINOR, fixed.** An invited uid with a cockpit past (an older
builder or ledger session) would see those rows on its open list, and each would open as a missing one. R10's letter
is met either way, and a form opened later always sorts first, so no half-done form was pushed out; the harm was rows
that open as missing. The fix: `listOpen`'s `formsOnly` (`store.js:199`), asked for an invited caller only
(`shared-research.js:269`); the founder's list and the goldens are unchanged. Row: an invited player's older sessions
are left out, their form is listed, the founder's older session is listed; red with either line undone.

**IPA-4, the reserved-id leg. CONFIRMED (test strength), fixed.** The in-memory double does not refuse `__x__`, so in
the default suite the rows titled "a reserved id" could not fail on it: with the reserved test removed from
`invitedIdOf`, all 69 route rows stayed green. Two guards now:
- in the default suite, the two-account rows check that no read touches a reserved path (six rows red under that
  mutant);
- on the emulator, `test/rules/invitedPlayersIds.rules.mjs`, run by the coordinator with the same mutant: five of nine
  rows red, the reserved id answering 500 on the real SDK, as F3 says. The run's own log line for the founder's path:
  a GET of `__x__` and a plan read of `__x__` answer 500 `server_error`; a missing id answers 404 `session_not_found`.

**IPA-5, two readings. CONFIRMED-AS-BEHAVIOUR.** A non-string id answers 400 and the empty string as a missing id (M1,
within Q5's definition, which is of strings). `step_failed` carries no line (main's shape); the screen picks one by
code. Both are in the build record.

**IPA-6, the GET's cut guarded by one row. CONFIRMED (test strength), fixed.** A second row: the GET of an invited
player's form carries none of the session's or the record's own fields, and the founder's does. The bypass mutant now
turns two rows red.

**IPB-1, the GET is not notice-gated (M5). CONFIRMED-AS-BEHAVIOUR.** R6 gates the `form` and `plan` operations; a GET
spends nothing and the open list is the probe. After a new version a player can read a form by GET but not a plan. A
question for the founder.

**IPB-2, the placeholder loop (M4). CONFIRMED-AS-BEHAVIOUR.** While the contact is the placeholder the probe says
`accepted: false` and accepting answers 403 `notice_needed`. The go's letter is met (one constant, its row, the first
go-live step); the screen must not show the notice until `noticeReady()`. In the build record's section 6.

**IPD-2, the sittings replay not in the build. REFUTED as a defect.** The build prompt asks for a run and a line in the
report, not a file. The coordinator's replay (six sittings, 304 forms, the same on main and the branch) was tied by blob
hashes to the code of `7a6b105fa`, and run again on the fix commit `cfba5002c` it gave the same: 304 of 304 forms as
main's, differ 0.

**IPD-4 with IPV-13, "close it". CONFIRMED-AS-BEHAVIOUR: a conflict inside the letter.** Six lines an invited player can
meet say the form can be closed (the go's three, `month_limit`, `research_paused`, `form_step_too_large`); R2 makes
`close` an older action, and `form` has no close. A question for the founder; no code change without a ruling.

**IPD-5, the form switch's docstring. CONFIRMED, MINOR, fixed (words).** It now says the switch is also the invited
players' door, and what `'off'` means for them. The pinned rollback sentence is unchanged.

**IPD-6, the golden's header. CONFIRMED, NOTE, fixed (words).** In the compared phase every founder POST is refused and
nothing is written. The header now says so, and names the goldens that hold the rest: `questionsOff` holds the older
actions' successes with the five questions' switch off, and `planOff` holds the founder's reads and the plan's refusals
with the form's switch off. The fix check (IPF) caught the first wording, which credited both goldens with the
successes.

**IPD-7, Q5's request id. CONFIRMED (a missing row), fixed.** Row: B opening with A's request id gets a new form of its
own, with the same answer keys as a never-used id; A's resend is A's replay. Red when `byRequestIn` ignores the uid.

**IPD-8 (= IPR-10), a malformed step id answers 400. CONFIRMED-AS-BEHAVIOUR.** A literal departure from Q5's definition
under R3, but no oracle: the same 400 on every session, before any read but the player's own notice. A question for the
founder.

**IPD-9, the player view's header. CONFIRMED, NOTE, fixed (words).** It now names the state codes the view keeps
(`next`, `route.noneKind`, a plan's `ended.reason` and story `code`) and the route's fields it never sends (`said`,
`overrode`, `failed`). It also says that what the gate and its middleware send before the route knows the caller holds
nothing of the player's or ours. The fix check (IPF-4) corrected the first wording, "fixed bodies of `error` and
`message` only": the per-IP limit also sends `success` and `retryAfter`.

**IPD-10, a pointer to this build record. CONFIRMED-AS-BEHAVIOUR:** the record now exists.

**IPD-11, the named readings. CONFIRMED-AS-BEHAVIOUR.** M2 is forced (main's `planOff` golden lists finished forms with
the switch off); M4, M5, M6 as above; F1's fix had dropped a still-true clause (the step words are not copied), now
restored; the R5 tension (`lastStep.error` kept, `failedSteps[].failed` removed, the same code) is a question.

**IPR-9, an invited player's own non-form session answers three ways (listed, GET 404, a step 400). NOTE.** Not a
privacy defect: a stranger's answers exactly as a missing one on every path. With IPA-3's fix the list no longer hands
these ids out.

**IPR-11, the go-live check. NOTE, taken.** The test account is on the cockpit list, so it keeps the founder's path; the
check uses a fresh account (build record, section 3, step 7).

**IPV-12, a finished form not yet followed is on no list. NOTE, a question for the founder.**

### Lens C: the plants that stayed green

C planted 131 bugs. 108 went red in the nine files, 6 more in the 50 (guarded by older suites: S6, S7, S18, P12, P13,
P14), and one is equivalent (N13: the placeholder already holds a `[`). Three needed the fixes above, not new rows: S9,
S10 and S17 went red on the fixed code, through the rows for IPA-3, IPA-4 and IPD-7. The other ten each stayed green on
the fixed code before their rows and went red after, through the row named (the coordinator's re-plants, LC-*):

**IPC-1, MAJOR: the R10 row could not fail under the defect it names. CONFIRMED, fixed.** The finished form was the
oldest of four, and the list keeps the three newest, so it dropped off by the cap whether it was filtered or not. With
the founder's filter dropped, every row passed. The finished form is now the newest. The row fails with the founder's
filter dropped (LC-LO2) and with the invited player's (LC-LO4), and it checks that the form is `done` before listing.

**IPC-2, R10 keys on `next`. CONFIRMED, fixed.** No form ended `incomplete` with `next: 'done'`. Row: a form read as
`none` (incomplete, done) is left out, for an invited player and the founder; red when the filter keys on `state`
(LC-LO5).

**IPC-3, the deep scan judged the view by the view's own names. CONFIRMED, fixed.** A name added to the view passed
the scan, and `^said$` missed `stateSaid` and `claimSaid`. Two changes:
- every name the view keeps is now pinned in `playerView.test.js`;
- `OUR_KEY` now matches `said$`, `forcedBy`, `recordId`, `recordKind`, `statusReason` and `word`, in both files.

Red: LC-F8 (3 rows) and LC-F10 (32 rows).

**IPC-4, a figure of ours, re-expressed. CONFIRMED, fixed.** Row: a form step's `changed.findings` is 3 (the fixture's
three findings), for an invited player and the founder. Red with it set to the step's cost (LC-F21) or the search cost
(LC-F25), each scaled to a whole number.

**IPC-5, the builder's three older lines were not checked at the route. CONFIRMED, fixed.** Row in
`shared-research.builder.route.test.js`: `budget_spent`, `budget_paused` and `step_limit`, each with its older line
word for word and no model call. Red with the builder's step marked as the form's (LC-H7).

**IPC-6 and IPC-7. Answered by the fixes for IPA-3 and IPD-7.** LC-S9 and LC-S17 went red without further rows.

**IPC-8, the list's notice. CONFIRMED, fixed.** Row: B, not accepted, naming A (accepted) as `uid`, `userId` or
`playerId` in the query, reads B's own. Red when the query's uid is read (LC-P10).

**IPC-9, the notice's `op`. CONFIRMED, fixed.** The rows "no op" and "another op" carried no version, so the version
check refused them. Three cases now carry the current version: no op, another op, and the op as a list. Red with the op
check removed (LC-N16).

**IPC-10, `word` never reached. CONFIRMED, fixed.** Row: an invited player's off-list ticker answers exactly the code
and its line; the founder's names the word and the reason. Red when the view names `word` (LC-F13).

**IPC-11, the reserved id on the emulator. CONFIRMED, proven.** The coordinator's emulator run with `RESERVED_ID`
dropped: five of the nine rows in `test/rules/invitedPlayersIds.rules.mjs` went red (IPA-4 above). It is now also
checked in the default suite (LC-S10: six rows red).

**IPC-12, the rules plants. CONFIRMED, proven on the emulator.** The coordinator ran
`test/rules/sharedResearchSessions.rules.mjs` and `test/rules/playerNoticesDenials.rules.mjs` with each plant, the file
restored and checked by hash after each run. The unplanted control: 22 of 22 pass, exit 0.

| Plant | Rows red |
|---|---|
| R1: an owner read of `sharedResearchSessions` | 2 |
| R2: an owner read of `playerNotices` | 3 |
| R3: owner read and write of `playerNotices` | 4 |

Each plant exited 1.

**Not findings.** N13 is equivalent. Older suites catch S6, S7, S18, P12, P13 and P14. On S6, lens C notes that the
emulator file sends only `rev: 1` for a stranger's stop. The default suite's double already proves that a stranger's
stop with a stale `rev` answers as a missing plan (`shared-research.plan.route.test.js`).

### The fix check (prefix IPF, on `cfba5002c`)

The refuter planted 44 bugs against the fixes and the new rows, one at a time (and proved its two suggested rows green
unplanted and red planted), and ran 20 files (471 rows) at
baseline and after every restore: all passed. Every fix's own defect turned its own row red, among them:
- the gate's cockpit line deleted, or asking another switch;
- `formsOnly` dropped or forced on;
- the R10 filter dropped for either player, or keyed on `state`;
- every reserved-id leg;
- the GET answered uncut;
- the request id without its uid;
- each name the view keeps widened;
- `changed.findings` as a cost at the lenses' scales;
- the builder's lines;
- the list's notice read from the query;
- the notice's `op`;
- `word`.

It also found that no row was deleted or weakened. Declared rows went up in every changed file. One guard moved rather
than went: the old both-lists route row no longer sees a dropped `!owner`, because the new cockpit line makes that term
redundant for a cockpit uid. The new gate row now holds it. The fixes change four lines of code. The founder's answers
are unchanged (every `*Off` golden passes). `formsOnly` never applies to the founder.

**IPF-1, MINOR: the forms-only row could not fail for a ledger session. CONFIRMED, fixed.** The row seeded builder
sessions only, so a filter that skipped builder sessions alone passed. The row now also seeds a ledger session (stored
with no `shape`) and checks that a GET of it answers 404.

**IPF-2, NOTE: a filter after the cap of three passed. CONFIRMED, fixed.** Row: three older sessions newer than the
player's half-done form never push it off their list.

**IPF-3, MINOR: `changed.findings` at the fixture's 3 let three natural scales pass.** The step's cost in cents, the
search cost in thousandths and the model's cost in cents each round to 3. CONFIRMED, fixed: the sentence journey's
find step now pins `changed.findings` at 2. Both steps carry the same costs, so no cost rounded at any one scale can
equal both counts.

**IPF-4, NOTE: the player view's header overclaimed the gate's answers. CONFIRMED, fixed (words).** See IPD-9.

**IPF-5, NOTE: the switch's docstring was silent on `SHARED_RESEARCH_MODE` `'on'`. CONFIRMED, fixed (words).** It
now says the invited door holds while `SHARED_RESEARCH_MODE` is `'allowlist'` (as it is today). At `'on'`, a uid the
idea records admit takes the owner's path, as the gate row added for IPA-2 pins.

The coordinator planted each of the five green bugs again on the new rows (IPF-A3-4, IPF-A3-5, IPF-F26, IPF-F27,
IPF-F29). All five went red, through the rows named, and each file was restored and checked by hash.

## What the lenses found sound

- Isolation by id holds on every invited path: a stranger's, a malformed and a missing id answer the same (status, body
  and headers); owner checks come before any other branch; the player's id is only the signed-in uid.
- The cut cannot be bypassed on the form and plan paths: every leaf an invited player receives was dumped across a
  sentence form, a ticker form, the plans, the open list and the GET; none carried a cost, a time, a count, a search
  text, a model name, a token count, a ledger field, a user id, a record or finding id, or a top-level reason.
- The notice check is the first thing after the action is known: before it only the gate runs, no Firestore. The
  acceptance is one transaction, read then at most one set; a replay keeps the first time.
- The ledger's order is main's: the only change on the step's path is one property set after the refusal count,
  read only by the error answer.
- The rules diff is two hunks, as R4 and R6 rule; no `src/` module reads `sharedResearchSessions`.
- The founder's answers change only where approved (R10's list, item 6's lines); the four switch-off goldens pass; the
  golden is main's own output (run on an archive of `e6f06d0cb`).
- The notice's words, the form's three lines and the older three lines match the letter byte for byte.
