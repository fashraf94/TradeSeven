# The by-hand removal of one invited player's data — review record (BUILD_RULES §2)

**What was reviewed.** Branch `claude/player-removal`: the script `scripts/remove-player-data.mjs`, its helpers under
`api/_utils/playerRemoval/`, their tests, the emulator proof `test/rules/playerRemoval.rules.mjs`, PF-2's census row,
the runbook `docs/REMOVE_PLAYER_DATA_RUNBOOK.md` and the build record
`docs/audits/20261221_PLAYER_REMOVAL_BUILD.md`. The first four lenses read `a723fdd64a6ed9708ff51ae12341913df0921114`.
The fixes are `7634f584a`, `9c361d3da` and `2b9459881`. Lens T (test integrity) read the fixed code at
`0359a9f9b0593ab1f658a097f7a63abb93e98882`; its fixes are `166e2c88b` and `f35fc7c94`, and a narrow refuter read the
code at `f35fc7c94a5f944ed6c9ab36a1153fd7a8f7ea41`. Its findings are fixed by `e952681aa` (the checkpoint); refuter K
read that at `e952681aa57ae2c7dd98a8c870bc2e9683c70d3a`, its findings are fixed by `15ed6697b` (the close), and a last
refuter (L) read that at `15ed6697b5563a4d0691f5e96429f0db33cabc70`. L's one change, to the runbook, and two rows from
the seventh battery are `ebdd94619`, the final code. Session of 21 Dec 2026, on Flash's PC. A copy of this record is
kept outside the repo, at
`C:\Users\fashr\AppData\Local\Temp\claude\s\649237484403\scratchpad\review-record.md`.

## Executive verdict

| Item | Verdict |
|---|---|
| Blockers | **None.** No path deletes another player's or an app-wide document or file (lens S) |
| Majors | **Nine found, all fixed.** The first round: a false `left: 0` after an unreadable shadow file (S-1 = R-1); the shadow log opt-in, against the prompt's words, with a `left: 0` that never searched it (S-2); an SDK's error text printed as it came (P-1); a wrong id or project giving `left: 0` (R-3). Review T: a false `left: 0` on days given by hand after the read cap (T-1); every fixture player active on one day (T-2). Refuter N: a throw after the sessions' last batch left every rerun undated, so the same command could never finish (N-C, against the prompt's line 44); with runbook step 1 breached, a late notice made a rerun read "no step ran" and say `left: 0` with a line held (N-D). Refuter K: a checkpoint of an earlier, finished removal dated a later one of the same player let back in, whose stores went on another machine: a bare `left: 0` with a line held, reached by following the script's own words (K-1) |
| Minors and nits | Fixed, or put to Flash as questions in the build record §7 (table below) |
| A hole the first fixes opened | Days given by hand counted as covering once the stores were gone. This session missed it; review T found it (T-1). Its first fix broke "a second run finishes the job"; the second kept the sessions and events until the rest counted clean, but a throw after their last batch still left a rerun undated (refuter N); the third, a checkpoint the run keeps before its first delete, closed that and opened another (refuter K: a checkpoint outlived its removal); the fourth, a close written by a run that ends `left: 0`, closes it (§3) |
| Lens T (test integrity, mutating, on the fixed code) | 2 majors, 3 minors, 9 nits; all fixed or recorded (§2) |
| Refuter N (on T's fixes, `f35fc7c94`) | 2 majors (N-C, N-D), 3 minors (N-B1, N-B2, N-F1), 2 nits (N-A1, N-A2); 4 controls held. Fixed by the checkpoint (`e952681aa`); each sequence N ran is now a row that ends with the same command reaching `left: 0` (§2) |
| Refuter K (the checkpoint, `e952681aa`) | 1 major (K-1), 4 minors (K-2, K-3a, K-3b, the Windows path in the failure line), 3 nits (K-3c, K-4c, a read error taken as "not JSON"). All fixed by the close (`15ed6697b`) except K-3c, which is disclosed, and the Windows path, fixed but for one gap refuter L found (R9, disclosed) (§2) |
| Refuter L (the close, `15ed6697b`; its report says "K2") | **No bare `left: 0` without a runbook breach or a state only a double can make**, so under the stopping rule no code change. One MAJOR-conditional, low likelihood (L's grade): a clock days ahead during one removal hides the next one's checkpoint, and the runbook's "the request came before that time" sent the reply with a line held (K2-1); no `left: 0` is printed. The runbook no longer goes by the time (`ebdd94619`). Three minors (R3, R3d, R9) and four nits, disclosed (§2) |
| Planted bugs | Battery 7, on the final code: 209 planted, 209 ran, 205 caught; two equivalent (each argued, the state reached); two missing checks, now rows their plant turns red. The rows no plant turned red: 11 of 213, eight of them main's thesis census; the other three each turned red by a plant cut for it (build record §5.4) |
| `vite build` | **Byte for byte the same as main**: all 129 built files, content hashes included (main `b7c6cc115` and the final code `ebdd94619`, built in one LF archive tree). Two controls: a bracketed string planted in an `api/` file changed the CSS; one planted in a `docs/` markdown file changed nothing, so these records cannot move the build |
| `lint:gate` | **Exit 0** on the final code (`ebdd94619`) |
| Full suite (WSL) | Run once on this record's own commit; its line is in the pull request's description (§4) |
| `npm run test:rules` | The same (§4) |
| Standing rules | Kept, with the disclosures in §5: a reviewer's import walker and a refuter's three greps read `formPrompt.js` as bytes, and nothing of it was shown; refuters N and K listed it, and N read its time stamp, never its content; three reviewers wrote throwaways or file lists outside their snapshots and deleted them; two refuters' test runners wrote their cache into the shared `node_modules`; nobody executed the script |

## 1. How it ran

Five lenses, each on its own snapshot: an LF `git archive` of the reviewed commit, extracted under the session's scratch
folder with a junction to the parent `node_modules`, read-only on git. The four reading lenses ran in parallel on
`a723fdd64`; the mutating lens (T) ran last, alone, on its own snapshot of the fixed code. Each lens got the build
prompt's text verbatim (not a paraphrase), the standing rules, and its own brief; each finding was then given to a
refuter, a separate agent told to break it, with its own snapshot. After T's fixes, one more refuter (N) got the final
code on its own snapshot and two questions only: can any run end in a bare `left: 0` while something is held, and can
a crash or a late write keep the same command from finishing. N's findings changed the code (the checkpoint), and
refuter K got that diff on its own snapshot with the same two questions and a third: does every missing, foreign,
malformed or failed checkpoint fail safe. K's findings changed the code again (the close), and a last refuter (L) got
that diff, with a stricter rule: only a false `left: 0` that needs no runbook breach and no state only a double can make
asks for a code change; everything else is disclosed. Reviewers did not execute the script (vitest rows
and `runCli` only), opened no `.env*`, made no network request, and wrote only throwaway files they deleted.

| Lens | Asked | Result |
|---|---|---|
| S — deletion scope and safety | can anything delete what is not this player's, or miss what is | 2 major, 1 minor, 2 nits, 1 question |
| P — privacy, credentials, the door | can anything print words, a credential or a secret; can the door open wrongly | 1 major, 1 minor, 1 nit, 1 question |
| I — inventory completeness | is Q10's list complete; are the citations right | 3 minor, 5 nits, 1 question |
| R — repo fit, censuses, runbook accuracy | do the censuses, the record and the runbook match the code | 2 major, 5 minor, 7 nits, 2 questions |
| T — test integrity (mutating) | do the rows test what their names say | 2 major, 3 minor, 9 nits (one survivor each) |
| N — a narrow refuter on T's fixes | can any run end in a bare `left: 0` while something is held; can a crash or late write keep the same command from finishing | 2 major, 3 minor, 2 nits; 4 controls held |
| K — a narrow refuter on the checkpoint | the same two questions, and does every missing, foreign, malformed or failed checkpoint fail safe | 1 major, 4 minor, 3 nits; its controls held |
| L — a narrow refuter on the close | the same questions, for the close, under the stricter rule | 1 major-conditional (the clock), 3 minor, 4 nits; 3 needing a runbook breach (class a); 5 safe-direction; K-2 re-checked closed |

## 2. Findings, verdicts and what was done

Severity is the refuter's where it differed from the lens's. VERIFIED: the refuter reproduced it or read it at the
cited line.

| Id | Finding | Refuter | Done |
|---|---|---|---|
| S-1 = R-1 | An unreadable shadow file was kept "to read next time", but the same `--go` deleted the sessions and events that date the log: the rerun searched no days and printed `left: 0` (repro: run 2 exit 0, the file still there) | CONFIRMED major | A file that cannot be read refuses the run, nothing deleted (`scripts/remove-player-data.mjs` `refusalLines`); `left: 0` only after a search that covers the player's days; the receipt keeps the days |
| S-2 | The shadow log was opt-in (`--shadow`), against the prompt ("the plan names the files, `--go` deletes them"), unrecorded; `--go` without it printed `left: 0` | CONFIRMED major | Searched by default; `--no-shadow` opts out and never says `left: 0`; recorded as a reading (build record §7) |
| P-1 | The failure line printed the SDK's message: a storage 403 names the calling service account; a PEM block was printed in a repro | CONFIRMED major by the letter, low harm | `errorLineOf` (`api/_utils/playerRemoval/model.js`): a class from a fixed list, addresses, key blocks, paths and id-like tokens taken out, 200 characters; rows with an address and a PEM block |
| R-3 | A well-shaped wrong id, or `.env.local` naming another project, plans 0 and ends in `left: 0` | PARTLY: premise true for a first plan only (the notice is deleted first, so a rerun has none) | `NOTHING FOUND` and `NO NOTICE` lines, worded for a first run and a rerun; the runbook stops a first plan without the notice; a wrong id of another invited player cannot be told (build record §7, reading 5) |
| S-3 | The recount checked only files the plan listed; a line logged after the plan was never seen | CONFIRMED minor | `recountShadow` lists the days again; a file of theirs since the plan is "late" and held |
| S-4 | An activity over 366 days failed even a plain plan, and "run again" failed the same way | CONFIRMED nit | Refused with a way on (a session, or `--no-shadow`) |
| S-5 | A uid beginning `--` is refused by the argument reader | CONFIRMED nit | Not changed: an account id is 28 letters and digits; a custom id of that form is refused safely (nothing read) |
| S-6 = I-4 | Bucket soft delete or versions, and database point-in-time recovery, keep deleted data restorable | CONFIRMED mechanism; settings unknowable here | Named in the runbook and the record; a question for Flash (record §7, question 4) |
| P-2 | An emulator setting redirects the database without a word; an empty emulator gives `left: 0` | CONFIRMED minor | The live run refuses when `FIRESTORE_EMULATOR_HOST` or `STORAGE_EMULATOR_HOST` is set (name only); a `database` line in the plan and the receipt |
| P-3 | Can the shadow logger's account delete? The runbook's "run again" had no end | CONFIRMED minor; permission a question | "If it fails the same way twice, stop"; record §7, question 5 |
| P-4 | The credential's parse failure is right but unpinned; exit 4 unlisted | CONFIRMED nit | `shadowCredentialsOf` with its row; exit 4 in the script, the runbook and the record |
| I-1 | The oracle's "nowhere else" overstated (uid-only, Firestore-only, this journey only) | CONFIRMED minor | Worded with its limits (record §1, the rules file's header); the unrun writers write the listed stores |
| I-2 | The uid reaches Vercel's logs on every spend refusal, not only on the count's failures | CONFIRMED nit | Listed (record §1, runbook step 5) |
| I-3 = R-5 | Game lines carrying the uid and typed words are kept: a narrower reading of the prompt's sentence, filed as a reading; the count is a lower bound | CONFIRMED minor | A question for Flash (record §7, question 2); the reply names the game data kept |
| I-5 a–e | Citation nits (`_global` writes, the measures, the rate limiter, "server-only", `authService.js`) | CONFIRMED nits | Corrected in record §1 |
| R-2 | PF-2's one-hop row read imports with a hand regex: a dynamic import, or a hop through `firestore.js`, was unseen | PARTLY: the dynamic-import and two-hop variants confirmed; "by the constant" refuted | PF-2 reads imports with the shared lexer (`7634f584a`); two hops are the importer census's (R-6) |
| R-6 | "Called only by the script" was pinned by nothing | CONFIRMED minor (a planted importer passed three censuses) | `api/_utils/playerRemoval/importers.census.test.js` |
| R-7 | Over the cap: the files per day not printed; REFUSED and "split the days" at once; the days' source not named | CONFIRMED minor | Per-day counts printed and in the manifest; one way on; the receipt's `shadow days` line named as the source (§3) |
| R-4 | The reply named no kept game data and no backups | PARTLY minor | The reply names both |
| R-8 | Exit 4; "two local files" (three); "PF-2's first three" (rows 1, 2, 4); the review record missing; plan-mode FAILED said "may already be deleted"; old allowlist notes; the dark-test comment | CONFIRMED nits | Fixed; the allowlist note on this delete says why the older notes' "a second writer fails the scan" does not see it; the dark-test comment left at its file's granularity |
| R-8 (refuter) | A `--go` run first printed "PLAN (nothing is deleted)" | CONFIRMED nit | Headed "PLAN for --go (the deletes follow it)" |
| R questions | The full suite and the vite build; an empty Vercel value | Status; code verified | The runbook says to delete the variable if theirs was the only id |
| T-1 | Over the read cap, `--no-shadow` removed the stores; then days given by hand counted as covering, so a run on one of the player's two days printed `left: 0` with the other day's research line still in the bucket (repro through `runCli`, exit 0). A mistyped day did the same | CONFIRMED major | `cleanOf` (`scripts/remove-player-data.mjs`) is the one gate of `left: 0`: every store 0 and either a search on days covering every day of the activity this run read, with nothing left and nothing late, or no step ran. Days given by hand never pass it (`166e2c88b`); the plan and the receipt say so and the runbook sends their receipts to a session. The over-cap refusal by hand offers a session only (the refuter's nit) |
| T-1, the first fix | Holding every undated run back broke the prompt's "a second run after a crash or a late write finishes the job": a late ledger write or a late line after the sessions went left the rerun undated, so it could never say `left: 0` | Found by this session's own rows | The sessions and the events, which date the shadow log, are deleted last, and only when every other store and the shadow log count clean in between; otherwise they are kept and the same command finishes (`f35fc7c94`). The window left is the moment after the sessions' last batch, named in the receipt and the runbook |
| T-2 | Every fixture player was active on one day, so a plant that counted any day as covering, or recounted only the plan's first day, survived (T1, T4; T2, T3, T8 minor) | CONFIRMED (major for T1 and T4) | Rows with two days: `--days` on one of two keeps the stores; an activity over a year with `--days` keeps them; the recount sees a late line on the last of two days; an event outside the sessions' days dates the log |
| T-3 | "The notice is still here, so no earlier run deleted anything" is false once a removed player is let back in; a later run then misses an unfinished removal's lines | CONFIRMED minor | Runbook step 1: never put a removed player's id back before their removal ended `left: 0` or a session closed it; build record §7, reading 7 |
| T-4 | No row failed a shadow delete part way; a file deleted before the failure was reported as "Nothing was deleted" (survivor T5) | CONFIRMED test gap | The storage double fails a delete on request (`failDelete`); a row deletes one file, fails the next, and reads "may already be deleted" |
| T-5 | A session or event with no date counted as "no step ran", so it could end `left: 0` without a search | CONFIRMED, not reachable today (the app writes ISO dates) | `planFirestore` counts the undated; the command refuses before anything is deleted, both with and without `--days` |
| T-6 | Survivors in text or in the safe direction: the none-ran receipt line (T6), the kept-stores note (T9), `(--no-shadow)` and `(no days)` swapped (T14), the late hint's days (T15), two swaps that only refuse more (T10, T11), two failure-line id shapes (T12, T13), a re-export the census's planted row lacked (T7) | CONFIRMED nits | A row for each (T10 and T11 by the two-day rows); T15's hint now names the days run or says to run the same command again |
| N-C (N-C1, N-C2, N-C3) | Any throw after the sessions' last batch (the final count of the stores, the final listing of the shadow log, the receipt's file) left a rerun nothing to date the shadow log: every later run said "not searched" and could never say `left: 0`, while the FAILED line promised "it plans afresh and finishes the job". No late write and no runbook breach needed | CONFIRMED major (repro through `runCli`) | The checkpoint (`e952681aa`): before its first delete, `--go` keeps the window its plan read, on the machine; every run reads it and merges it with the database's. A row each: FAILED, then the same command reaches `left: 0`. The FAILED line says to run it on this machine |
| N-D (N-D1, N-D2) | With the player still admitted (runbook step 1 breached), a late notice after the stores' count made the rerun read "no step ran": the `--days` refusal said the shadow log held nothing of theirs and steered to a plain run, which said `left: 0` with a line still held (after `--no-shadow` too) | CONFIRMED major, conditional on the breach | A checkpoint with a window means a step ran, whatever the notice says; the refusal no longer says what the log holds. Rows: the rerun searches the checkpoint's days, deletes the line, `left: 0` |
| N-B1, N-B2, N-F1 | A late line after the count's listing; a late write to another store after the count; another player's fresh line on a plan day unreadable in the final count. Each left the same command stuck | CONFIRMED minor | Each a row that finishes with the same command; the script's header and the runbook no longer claim "a late write keeps them" past that point |
| N-A1, N-A2 | A crash between the events' batch and the sessions' (or inside the sessions, over 200 of them) shrank the rerun's days, so a late line on a day only the deleted documents dated was not searched | CONFIRMED nits (needs a crash between batches and a late line) | The checkpoint keeps the first plan's whole window. N-A1 is a row; N-A2 is the same mechanism with no row of its own |
| N, the record | The build record and the runbook said the one window left was "a late line or a crash in the moment after the sessions' last batch"; it was any throw after it | CONFIRMED | Rewritten around the checkpoint |
| K-1 | A checkpoint was not tied to one removal. A player removed on machine M (`left: 0`), let back in (the runbook allows it after `left: 0`), and removed again with the stores on M2 (`--no-shadow`, or M2's folder lost) came back to M, where the first removal's checkpoint dated the run (or said "no step ran") and it printed a bare `left: 0` with the second removal's line held. The no-days line sent the founder to "the machine that ran their first removal", which is M. No doubles, no edited file | CONFIRMED major (repro through `runCli`; a regression on the pre-checkpoint code, which said "not searched" there) | The close (`15ed6697b`): a run that ends `left: 0` writes `<time>-closed-<uid>.json` before it prints it, and no checkpoint kept before the last close dates a run. A clean second run names the close instead of `left: 0` (line 44 asks only "found 0"). The no-days line and the runbook say "this removal's first `--go`" and count only this removal's receipts. Rows: K-1's sequences end not `left: 0` with the line held; a removal on M after a close, crashed, still finishes (control) |
| K-2 | `--no-shadow` skipped the refusal of a session with no date, and "no step ran" counted no DATED session, so its checkpoint said no step ran and the rerun said `left: 0` with a line held | CONFIRMED minor (needs a session with no date, which the app does not write) | The undated refusal comes before the skip; "no step ran" means no session and no event found at all. The undated row now runs `--no-shadow` too |
| K-3a, K-3b | A record was written in place: a write that failed after the open, or a crash before the cache was flushed, left an empty checkpoint, and every rerun was refused "is not JSON" (safe direction, but only a session could finish) | CONFIRMED minor | Written to a `.tmp` file no reader matches, flushed, then renamed; a static row pins the order |
| K-3c | Between a crash and the rerun, the day crossed the read cap, so the rerun was refused for its size | CONFIRMED nit, safe direction | Disclosed: the rerun's refusal sends it to a session |
| K-4c | A `null` writer passed the pair guard (only `undefined` took the default); the run read the plan, then failed, nothing deleted | CONFIRMED nit (a double only) | Both must be functions |
| K, read errors | A file named as a checkpoint that could not be read (a folder, a lock) was refused as "is not JSON", a refusal the runbook says not to touch | CONFIRMED nit | A read error fails the run, nothing deleted; only a body that does not parse is refused |
| K, the failure line | `errorLineOf` took out only `/` paths: a Windows path in a local file's error printed the machine's account name | CONFIRMED minor | A token holding `\` is a path too; rows with a drive path, a share and a space in a folder's name |
| K2-1 (L's R3b) | Machine M's clock 9 days ahead during removal 1, set right before removal 2. The player, let back in after `left: 0`, asks again; removal 2 on M, `--no-shadow` (the runbook's way on a size refusal), ends LEFT. The same command on M: removal 2's checkpoint sorts by its file's stamp before removal 1's close, so it is not read; the run cannot date the shadow log and names the close ("closed at" nine days ahead). The runbook said a request from before that time was answered by that removal, so the founder would send the reply with removal 2's line held. With the clock right, the same sequence ends `left: 0` and the line deleted (L's control) | CONFIRMED by L, MAJOR-conditional, low likelihood. No `left: 0` printed; needs a machine clock wrong by days. Not a code finding under the stopping rule: the command trusts its machine's clock as it trusts its own folder (class (c)) | Runbook only (`ebdd94619`): the item no longer goes by the time. It asks whether a `--go` the founder ran for this request ended `left: 0` (the reply goes on that receipt; if not, a session), and says a close time later than the run's own `time` line means the clock was wrong (a session). The printed line still holds the time shortcut; the runbook governs. Build record §7, reading 8 |
| L's R3 | The same clock, and removal 2 on M crashes after its sessions' batch: every rerun on M names the close and exits 3, so the same command never finishes (nothing held in L's row: the log was searched first) | CONFIRMED minor, safe direction, against line 44's letter; the clock only | Disclosed; the runbook sends it to a session (the close time is later than the run's) |
| L's R3d, R3c | A clock that steps back inside removal 1, so its close sorts before its own checkpoint. With a runbook breach (removal 2 split across two machines), a bare `left: 0` with a line held; alone, a clean second run says `left: 0` again with nothing held (the behaviour before the close) | CONFIRMED minor (R3d: a breach plus a clock step), nit (R3c) | Disclosed |
| L's R8 | A frozen clock: every record in one millisecond; removal 2's checkpoint takes removal 1's file name and sorts before the old close | CONFIRMED nit; not possible across days | Disclosed |
| L's R1, R2, R1b | With the player still admitted after `left: 0` (runbook step 1 breached): a late notice and line read as "no step ran", a bare `left: 0` with the line held (R1, against the code before the close, which the checkpoint dated); a line logged between the final recount and the close is no longer caught by removal 2 by accident (R2); a late ledger document is deleted and the run exits 3 (R1b) | CONFIRMED class (a). L verified the app cannot make R1's shape without the breach: every research line follows a step that commits the session's date first, and nothing deletes a session | Disclosed. L's hardening (a quota or ledger document beside the notice means a step ran) not taken: it does not change R1, where only the notice is left |
| L's R9 | The failure line cleans a word only if it holds `/` or `\`: a quoted path whose last folder's name has a space leaves that name's last word (`mkdir 'C:\Users\Jo Ann'` prints `[path] Ann'`) | CONFIRMED minor (L's grade); in substance a nit: the founder's own account name, on their own screen | Disclosed, not fixed (the stopping rule). It corrects K's row above and the commit message of `15ed6697b`, which say Windows paths are taken out: most are, this kind is not. Build record §2 and §7, reading 6 |
| L's R13 | A file named as a checkpoint with a close's body is read as a close: the kind is not tied to the name | CONFIRMED nit, class (c); the writer never makes it | Disclosed |
| L's R4–R7, R12 | A folder named as a close (FAILED, nothing read); another player's close (never read; one named as theirs with another's body is refused); removal 2 after a close with its close failing, and a `.tmp` left by a cut close (each: FAILED, then the rerun ends `left: 0`); the close written, then the last line's print failing (the rerun names the close; the receipt file holds `left: 0`) | CONFIRMED safe direction | None. L also confirmed a run that is not clean cannot write a close: one `clean` feeds the receipt, the close, the last line and the exit code |
| L's note on the emulator file | L said the 7 of 7 predates this commit's change to `test/rules/playerRemoval.rules.mjs` | WRONG | That file was run after its edit (7 of 7) and committed unchanged in `15ed6697b`; `npm run test:rules` on the final head runs it again (§4) |

## 3. A hole the fixes opened, and how it closed

With the stores kept until one run's search covers every day of the player's activity, the over-cap advice "search the
days in parts with `--days`" could not finish: no part covers the whole. The first round's fix (`9c361d3da`) made the
way on a session or `--no-shadow`, never "in parts", and counted days given by hand once the stores were gone as
covering, named so in the plan and the receipt. That last part was the hole: after `--no-shadow`, a run by hand on part
of the player's days printed `left: 0`. This session did not see it; review T did (T-1).

The fix came in four steps. `166e2c88b` made one gate (`cleanOf`) the only way to `left: 0`, and days given by hand
never pass it. That broke the prompt's line 44: after a late write or a late line, the sessions were already gone, the
rerun had nothing to date the shadow log, and it could never finish. `f35fc7c94` kept the sessions and the events, which
date the log, until everything else counted clean. Refuter N showed that this still left any throw after their last
batch (the final count, a listing, the receipt's own file) with a rerun that could never finish, and that a late notice
with the player still admitted could read as "no step ran" (N-C, N-D). `e952681aa` adds the checkpoint: before its
first delete, `--go` writes the window of activity its plan read from the database (or that no step had run) to a
local file, and every run reads it back and merges it with what the database still holds. Refuter K showed the
checkpoint outlived its removal: a later removal of the same player, let back in, with its stores removed on another
machine, was dated back here by the first one's checkpoint and said `left: 0` (K-1). `15ed6697b` adds the close: a run
that ends `left: 0` closes the removal on its machine, and no checkpoint kept before the close dates a later run. A
clean second run therefore names the close instead of saying `left: 0`, which the prompt's line 44 allows ("says found
0"): no run can tell that removal, done, from a new one whose stores went elsewhere.

**Why a checkpoint, when typed days checked against earlier receipts were turned down?** T's refuter, and N's first
fix direction, both had the command read its own earlier files. The difference is what is trusted. Days typed by hand
are still never trusted: they can be mistyped, or copied from the wrong receipt, and no run can check them once the
sessions and events are gone. The checkpoint holds only the database's own window, written by the command itself
before anything is deleted. It is read by an anchored file name and checked whole: kind, uid, a window of two times in
order, or "no step ran". A file named for the uid that fails those checks refuses the run before the database is read,
naming the file and never its content. Its limit is the machine. On another machine, or with the folder deleted, a
rerun has no checkpoint, finds 0 and says the shadow log could not be dated: the safe side, and a session with the
receipts. The runbook says to keep the folder and run every rerun on the same machine. An edited checkpoint is outside
what the command can tell; it is a local file in the founder's own checkout.

**What the close costs, and what it does not cover.** A close is the same kind of file, read the same way (an anchored
name, a whole-body check, a file that cannot be read fails the run). Its cost is on line 44's clean second run: it finds
0 and names the close, its time and its file, and ends with exit code 3 instead of `left: 0`, because after a close no
run can tell that finished removal from a new one whose stores went to another machine. The line says which: a request
from before the close was answered by it. Two cases stay outside it, both in the runbook. A removal closed by a session
(not by `left: 0`) leaves its checkpoint open on its machine, so a later removal of the same player there would still
read it: the runbook says to tell the session first. And a run that crashes after the close is written, before
`left: 0` is printed, leaves a receipt and a close on disk with no last line on screen: the rerun names the close, and
the receipt file is the one to keep.

## 4. Checks

**Planted bugs.** The build record §5 has the tables. On the fixed code (`2b9459881`, then `0359a9f9b`): the first two
batteries' 70 plants again, three re-cut where the fixes rewrote their text, and one plant for each fix (34): 104
planted, 103 caught. The survivor (S12, the receipt's own "days given by hand" line removed) got a row, and a fourth
battery planted it again with one plant for each row still green: 7 of 7. Those batteries did not see T-1: every
fixture player was active on one day (T-2), and the rows pinned `left: 0` on days given by hand.

A fifth battery, on `f35fc7c94`, was stopped at 84 of its 152 plants when refuter N's findings changed the code, and a
sixth, on `e952681aa`, at 92 of its 187 when refuter K's did. Every plant run in either had been caught; both are
superseded and counted nowhere. Stopping each left one plant in the tree (`importers.census.test.js`, then
`scripts/remove-player-data.mjs`), written back from `HEAD` (`git status` clean after; no runner process left).

**Battery 7**, on `15ed6697b` (the final head adds two rows and one check, and changes the runbook): 209 planted, 209
ran, 205 caught; on the emulator, 15 of its 17 turned the file red. The four that passed and the rows no plant turned
red are in the build record's §5.4: two plants equivalent, two caught by rows added after, and each of the three rows
left green turned red by a plant cut for it.

The runner and every plant are kept outside the repo, in the session's scratch folder (`battery.mjs`, `mutants*.json`,
`battery*-out.json`).

**`vite build`.** Main (`b7c6cc115`) was built from an LF `git archive` tree with `node_modules` linked; then the final code
(`ebdd94619`) was laid over the same tree (the branch deletes no file) and built again. The two `dist/` folders are byte
for byte the same: 129 files, content hashes included (`diff -rq`). Two controls on main's tree, each built and then
written back: a bracketed property string appended to `api/_utils/rateLimit.js` made the CSS file different (36,972
to 36,996 bytes), so Tailwind reads `api/` and a stray bracketed word in this branch's code would have shown; the same
kind of string in `docs/README.md` changed nothing, so markdown is not read, and these records cannot change the build.

**`lint:gate`.** `eslint . --config eslint.gate.config.js --max-warnings 0` on the final code (`ebdd94619`): exit 0.

**The unit and emulator files.** 213 unit rows pass on `ebdd94619` (the removal's files and PF-2's census); the
emulator file, 7 of 7 on `15ed6697b`, after its edit for the close (it has not changed since).

**The full suite and `npm run test:rules`** run once, on this record's own commit, in WSL (Node 20, `TZ=UTC`, 8
workers). Their lines are in the pull request's description: a record cannot hold the result of a run on itself.

## 5. Disclosures (the standing rules)

- **`formPrompt.js` read as bytes, twice, never shown.** Lens P's two import-graph walkers (`node -e`) read every module
  they reached with `readFileSync` to find its import lines; that included
  `api/_utils/sharedResearch/formPrompt.js`. Nothing of it was printed but its path. Lens R's refuter ran three
  `grep -r` over `api/` before excluding it: two printed matches in other files only, the third file names with it
  filtered out. Neither opened, displayed or quoted it. The rule says no sealed exam file is opened; a byte read by a
  walker is reported here as a breach of its letter. Every later brief told walkers to skip it, and Lens T's did. The
  file and its pin are byte for byte as on main (`git diff b7c6cc115 -- api/_utils/sharedResearch/formPrompt.js` is
  empty).
- **Library files resolved.** Lens S and its refuter each ran `node -e` to resolve a library file's path
  (`@google-cloud/paginator`, `@google-cloud/storage/package.json`): no script, no credential, no network.
- **Files written outside a reviewer's snapshot.** Lens T wrote one throwaway (`git show` of an older census) into the
  session's scratch folder instead of its snapshot and deleted it unread; T's refuter wrote two run logs there and
  deleted them. Nothing of a player, a credential or `formPrompt.js` was in them; the rule they slipped is the briefs'
  "write nothing outside your snapshot", not a standing rule.
- **Refuter N's hygiene.** Its test runner wrote vitest's results cache (row names and times) through the snapshot's
  `node_modules` junction into the parent checkout's `node_modules/.vite`. It listed `formPrompt.js` with `ls` and
  read its time stamp in one `find -newer`; it never opened, read or searched it. Later briefs forbid both.
- **Refuter K's hygiene.** The same results cache, through the junction again. It listed the folder holding
  `formPrompt.js` once with `ls`; it never opened, read, searched or stat'ed it. Its throwaway rows handed every run
  its own writer and reader (a guard in its helper threw otherwise), so the real `scripts/output/` was never touched.
- **Refuter L's hygiene** (its report says "K2"; snapshot rv-K2). It wrote two lists of file names into the scratchpad,
  outside its snapshot, and deleted them in the same command (paths only). `--cache=false` worked: no results cache was
  written through the junction. It never opened, read, searched, stat'ed or listed `formPrompt.js` (it did not list
  `sharedResearch/`). Its throwaway rows used temp folders under the system temp folder, all removed, and its own
  writer; the real `scripts/output/` never existed in its snapshot. All snapshots were removed, each junction first;
  the shared `node_modules` kept its 756 entries.
- **The script was never executed**, by anyone: every run went through `runCli` in vitest, with doubles or the
  emulator.
