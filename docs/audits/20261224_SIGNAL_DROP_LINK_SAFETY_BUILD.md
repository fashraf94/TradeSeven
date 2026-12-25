# Signal Drop link safety: build record

Thu Dec 24, 2026. Branch `claude/signal-drop-link-safety`, cut from main `3498fab63`. Built by Claude (Fable 5.2) from the plan thread's build prompt of the same day. Astra review: no. The founder merges.

## Verdict

| Question | Answer |
|---|---|
| Is the fault closed? | Yes. A dropped link is now read only over https, on the default port, from a name whose every address is on the public internet, and the request goes to the address that was checked. |
| Rulings 1 to 6 | All built. File and line for each are in section 2. |
| Ruling 7, nothing else changes | Held. The text and image paths, the prompt, what is stored and the flags are untouched. The route's other faults are listed in section 9, not fixed. |
| Can the platform pin the address? | Yes. No gap is left by the platform. Shown on CI's Node 20 over real TLS on this PC; not run on Vercel itself (no deploy was allowed). Section 3. |
| Tests | 373 rows in three files, all pass. No row makes a real request. Section 4. |
| Planted bugs | 124 planted on the final code, 122 caught. One cannot be caught by any test, by its nature. One gave no answer and was planted again in a form that was caught. Section 5. |
| Review | One fresh reviewer on Sonnet, two passes. It found no way to make the reader reach a non-public address. Its findings and what was done with each are in section 6. |
| Full suite, Linux, Node 20 | Run once. 52,991 rows pass, among them all 373 of this branch. 18 rows in 16 files are red, and every one is a test that needs `scripts/experiments`, the folder the suite's tree had to leave out. The same 16 files are red in the same way on main in the same tree, so this branch adds no red row. Section 12. |
| Lint gate | Pass, on the whole tree, Node 20, no warnings allowed. Section 12. |
| Client bundle | Byte-for-byte the same as main's: 129 files. Section 12. |
| Does any line a player reads change? | No. One line now says something untrue ("Use an http or https URL."). The proposed words are in section 10 and wait for the founder. |
| Fenced files | None edited, none called. |
| What could not be closed | Section 11. In short: results cached before this fix can be served for up to six hours after it goes live; the check was not run on Vercel itself; the tests that need `scripts/experiments` (46 files inside it, 16 outside it) could not be run to a pass here. |

## 1. Files changed

Five files against main, plus this record. 2,557 changed lines, 2,086 of them in tests.

| File | What |
|---|---|
| `api/_utils/publicLinkReader.js` | New. The reader and every check. 421 lines. |
| `api/forge/parse-signal.js` | `fetchUrlBody` (lines 79 to 114) now calls the reader instead of `fetch`. 29 lines added, 21 removed. Nothing else in the route changed. |
| `api/_utils/publicLinkReader.test.js` | New. 304 rows on the reader. |
| `api/forge/parse-signal.linkSafety.test.js` | New. 32 rows on the route wired to the real reader. |
| `api/forge/parse-signal.test.js` | The route's existing rows now stand in for the reader instead of `fetch`; three rows added. 37 rows. |

## 2. The checks, file and line

All in `api/_utils/publicLinkReader.js` at commit `5531449db` unless a file is named. The numbers on the left are the build prompt's rulings. (The code's own comments count the pinned request as a check of its own, so there the redirects are "check 5" and the answer "check 6".)

| Ruling | Where | What it does |
|---|---|---|
| 1. Scheme | line 96 | Anything but `https:` is refused. |
| 1. Port | line 97 | Any written port other than the default is refused. |
| 1. User name or password | line 98 | Refused if either is present. |
| 2. Host | `hostRefusal`, lines 73 to 85 | An IP address in any written form (lines 76, 77, 79), `localhost` (80), a name with no dot (81), a name ending in `.local`, `.internal` or `.localhost` (82, list at line 40). Decimal, hex, octal and short IPv4 forms are rewritten as four dotted numbers by the URL parser before this runs, so they are caught as IP addresses. |
| 3. Where the name points | `pickCheckedAddress`, lines 219 to 233 | The name is resolved first, for every address it has (`resolveName`, lines 213 to 215). If any one address is refused, the link is refused (lines 227 to 230). |
| 3. Which addresses are refused | `ipv4Refusal`, lines 154 to 173; `ipv6Refusal`, lines 175 to 194; `addressRefusal`, lines 198 to 210 | Loopback, private, link-local, carrier-grade shared, multicast, unspecified, and the IPv6 forms of those. An IPv4 address mapped into IPv6 is judged as the IPv4 address (line 178). |
| 3. The request goes to the checked address | `openPinned`, lines 245 to 280 | Node is handed the checked IP address as the host (line 253), so it resolves nothing. The name is used only for the certificate check (line 255) and the Host header (line 262). A lookup that always fails is passed in as a second lock (line 260). |
| 4. Redirects | lines 369 to 393 | Never followed automatically. Each hop goes back through rulings 1 to 3 (lines 370 to 373). At most three are followed (line 383, the number at line 37). |
| 5. Time limit | lines 357 to 363 | One limit for the whole read: resolving, every hop and the body. The route passes 3,000 ms (`api/forge/parse-signal.js` lines 42 and 82). |
| 5. Size cap, while reading | `readCapped`, lines 323 to 343 | Reading stops when 200,000 characters have arrived (line 334). The route passes the cap (`api/forge/parse-signal.js` lines 43 and 83). |
| 5. Content type | lines 396 to 398, list at line 39 | Only `text/html` and `text/plain`. Checked before any of the body is read. |
| 6. A refusal is a failed fetch | `api/forge/parse-signal.js` lines 85 to 88 and 110 to 113 | The route gets the same `ok: false` it always got for a failed fetch. |
| 6. The log names the code only | `api/forge/parse-signal.js` lines 86 and 111 | One line: `[parse-signal] link not read:` and the reason code. The reader never returns an address, a host name or an error's message (line 414; the resolver's error is dropped at lines 223 to 225). |

The reason codes, a closed list: `url_invalid`, `scheme`, `port`, `credentials`, `host_ip`, `host_localhost`, `host_no_dot`, `host_suffix`, `host_invalid`, `resolve_failed`, `address_loopback`, `address_private`, `address_link_local`, `address_shared`, `address_multicast`, `address_unspecified`, `address_reserved`, `address_invalid`, `redirect_limit`, `redirect_location`, `http_status`, `content_type`, `content_encoding`, `timeout`, `network`, and `reader_error` from the route if the reader itself ever threw.

## 3. What the platform allowed for point 3

The route runs as a Node function, not an edge function, so Node's own `https` module is there. It lets the request name an IP address as the host while the certificate is still checked against the name. So the address can be pinned, and the platform leaves no gap: a name that changes between the check and the request gains nothing, because the name is never resolved a second time.

How this was shown, beyond the stubbed tests: a one-off check outside the suite, on CI's Node version (20.20.2, in WSL), against a throwaway TLS server on this PC with a certificate made in memory for a name that exists nowhere. Nothing left the machine. It was run on the reader exactly as committed at `5531449db`. 20 of 20 checks passed:

- the request reached the checked address under a name that does not resolve at all, and the server saw that name for both the certificate and the Host header;
- Node itself resolved nothing (every default lookup was counted: zero);
- a certificate for another name was rejected, and so was an untrusted certificate, so the certificate check is on and is against the name;
- a real redirect was followed by hand;
- a 1,000,000-character page was cut at 200,000 and the connection closed after 20 of the server's 100 pieces;
- a server that never answers ended in `timeout` at the limit;
- a page sent compressed was read as its text; a 291,609-byte body that unpacks to 300,000,000 bytes was cut at 200,000 characters after 212,992 bytes had been unpacked, within a few milliseconds;
- a name resolving to loopback was refused with no request made.

Two honest limits on that check. It ran on this PC, not on Vercel: no deploy and no call to the live site was allowed. And an ordinary user cannot listen on port 443, so the check's server took a free port and one shim sent connections aimed at port 443 there; the options the reader hands Node were untouched. On Windows the same check cannot run at all, because the antivirus on this PC sits in the middle of every TLS connection, even to the PC itself.

## 4. Tests

Three files, 373 rows, all passing. The resolver (`node:dns/promises`) and the network (`node:https`) are stubbed for every row and throw unless a row sets them, so no row can make a real request.

`api/_utils/publicLinkReader.test.js`, 304 rows:

| What the prompt asked for | Rows at |
|---|---|
| Scheme, port, user name and password; IP hosts written as dotted, decimal, hex, octal and short forms; an IPv6 loopback; a mapped IPv4; `localhost`; no dot; the three endings | lines 143 to 242 |
| Each kind of resolved address, with the edges of each range | lines 246 to 376 |
| A name resolving to one public and one private address, and other mixes | lines 405 to 416 |
| An allowed public address | line 379 |
| The request goes to the checked address though the name now points elsewhere | line 475 |
| What Node is asked to do: the IP as host, the name for the certificate and Host header, a lookup that always fails | lines 539 to 575 |
| A redirect to a private address, and thirteen other bad hops | lines 740 to 758 |
| Three redirects followed, a fourth refused | lines 760 and 771 |
| A wrong content type | lines 842 to 851 |
| The size cap cut mid-stream, counted by how many pieces of the body were pulled | lines 1106 to 1145 |
| One time limit for the whole read | lines 1199, 1251 to 1313 |
| A refusal names a code, never the address | line 1368 |

Added after the review: a page that arrives compressed (lines 872 to 1104), a redirect address in raw UTF-8 (lines 685 to 709), byte-order marks (lines 1162 to 1197), no timer left running (line 1216), a late error on the request (line 596).

`api/forge/parse-signal.linkSafety.test.js`, 32 rows, the route wired to the real reader:

- an allowed public link is read through the checked reader and never by `fetch` (line 269);
- a refused link gives the player the same response, the model the same prompt and the log the same record as a failed fetch (line 354), and stores the same two documents with the same fields (line 393);
- 23 refused forms through the route, each logging exactly one line with its code (lines 435 to 495);
- no log line holds any part of the address (lines 499 and 518);
- a text drop and an image drop resolve nothing and request nothing (line 533).

`api/forge/parse-signal.test.js`, 37 rows: the route's own rows, with three new ones (lines 498, 515, 531): the route hands the reader the address, 3,000 ms and the 200,000 cap and nothing else; the reader is never called for a text or image drop; a reader that throws is a failed fetch and logs a code.

One more check outside the suite: the text the new reader hands on was compared with the text the old read gave, for 100,000 random bodies (plain, gzip, deflate, br; broken UTF-8; byte-order marks; random splits), in memory with no request. 0 differences on Node 20.20.2 (the committed reader) and 0 on Node 22.20.0. The same comparison against the first commit of this branch does show differences, so the comparison can see them.

## 5. Planted bugs

A planted bug is one small wrong edit to the reader or the route, made in place. The three test files are run and the file is put back. A plant counts as caught only if at least one row fails and every test file still loads. The run was made once, on the final code (`5531449db`), on this PC, and it waited three minutes for another chat's full suite to finish before it began planting.

124 planted: 122 caught, 1 not caught, 1 gave no answer.

| Check | Planted | Caught |
|---|---|---|
| 1. Scheme, port, user name and password | 6 | 6 |
| 2. Host | 14 | 14 |
| 3. Where the name points | 32 | 32 |
| 3. The request goes to the checked address | 9 | 9 |
| 4. Redirects | 13 | 12, and one gave no answer |
| 5. The answer: time limit, cap, content type, compression | 36 | 35, and one not caught |
| 6. A refusal names a code only (the reader) | 2 | 2 |
| The route: uses the reader, the log line, same outcome as a failed fetch, what is stored, the limits it passes | 12 | 12 |

- **Not caught, one.** Removing the reader's own error listener on the unpacker (line 313). Node keeps a listener of its own on the same stream, so with or without this line nothing differs that a test can see. The line is a second line of defence, and the reviewer found the same. It is not a gap in any check.
- **No answer, one.** Removing the redirect limit altogether. The "fourth redirect" row then loops forever, the test run hangs, and it was stopped after four minutes. A hang is not counted as caught. The same check was planted again as "a limit of fifty", and that was caught cleanly (two rows fail). "A limit of four", "a limit of two" and "off by one" were also caught.

Some of what was planted: http allowed; the port check removed; only the first resolved address checked; only the address that gets requested checked; each address range removed in turn, and the edges of ranges moved by one; a mapped IPv4 allowed; the request made by name; Node's host set to the name; the certificate check switched off; the lookup allowed; hops left unchecked after the first; the cap applied only after the whole body; the cap one piece late; the time limit skipping the body, or skipping the resolver; the content type matched loosely; a compressed body unpacked whole before the cap, or unpacked before the status check; the route calling `fetch` again; the address added to the log line; the reason stored on the drop or in the cache.

The full list with each result is the run's own summary file, kept outside the repository.

## 6. The review

`docs/BUILD_RULES.md` section 2 asks for a multi-lens adversarial review with a separate refuting pass once a branch passes 1,500 changed lines. This branch is past that, mostly in tests. The build prompt set one fresh reviewer on a different model, so one was used: Sonnet, with a file list, read-only, in two passes (the first commit, then the fixes). **A separate refuting pass by other reviewers was not run.** In its place I checked each finding myself with a concrete run before acting on it. The explicit build, the planted bugs and this written record were done. If the founder wants the full multi-reviewer pass, it can be ordered on this branch.

What the reviewer ran: its own diff of the named files, reads of the named files, scratch scripts in its own scratch folder, planted bugs on scratch copies of the reader and its test only, and the three test files. It reported one read outside the file list: a memory note of mine, to find the Node 20 program. It ran no folder-wide search or copy, and made no real request.

First pass (commit `ad83cc159`): no way found to make the reader request a non-public address. It tried 300,000 random written forms of addresses against Node's own block list (0 mismatches), odd host spellings, resolver answers of the wrong shape, and header injection.

| # | Finding | How I checked it | Outcome |
|---|---|---|---|
| 1 | No row compared what is stored for a refused link | Read; true | Fixed: new row, `parse-signal.linkSafety.test.js` line 393. Three planted bugs are caught by it. |
| 2 | A page sent compressed, though a plain one was asked for, was refused; the old code read it | True by the code | Fixed: such a page is unpacked as it is read and the cap counts the unpacked text (lines 399 to 409, the list at 54 to 59). An unknown compression is still refused. |
| 3 | A redirect address sent as raw UTF-8 bytes was requested wrongly encoded | Reproduced | Fixed: line 302. Every hop is still checked. |
| 4 | No row for an error on the request after it has settled | Reproduced with a planted bug | Fixed: row at line 596. |
| 5 | No rows for timer clean-up, the final abort, the default limit | Reproduced with planted bugs | Fixed: rows at lines 1199, 1216, 1236. |
| 6 | Only one address is tried; the old fetch may have tried others | True | Not changed. All addresses are checked; only the first IPv4 is requested. Section 8. |
| 7 | Results cached before the fix can be served after it | True | Not changed: the cache is part of "what is stored". Section 11. |
| 8 | Two leading byte-order marks: the old read dropped both, the new one kept the second | Reproduced on Node 20 and 22 | Fixed: line 330. The 100,000-body comparison shows 0 differences. |
| 8 | A lookup that hangs cannot be cancelled | True | Not changed. The route still answers on time and no request follows. Section 11. |

Second pass (commit `7c38eadfa`): no fault found in the new reader code. It ran the reader against Node's real HTTP parser over an in-memory socket on Node 20 and 22: bodies that unpack to 300 MB cost 1 to 8 MB of memory, and every way a read can end left nothing open and nothing unhandled.

| # | Finding | Outcome |
|---|---|---|
| 1 | No row proved nothing is unpacked before the status and type checks | Fixed: row at line 889. A planted bug is caught by it. |
| 2 | The reader's own error listener on the unpacker cannot be told apart from Node's by any test | True. The line stays as a second line of defence and its comment now says so (lines 310 to 313). It is the one planted bug no row catches. |
| 3 | The cap limits unpacked text, not bytes off the network: a compressed body that never yields text is read until the time limit | True, and bounded by the three-second limit. Not changed. Section 11. |
| 4 | A `deflate` body with no header fails where the old fetch read it; two compressions at once are refused | True. Not changed. Section 8. |

## 7. Decisions beyond the letter, for the plan thread

1. **More addresses are refused than point 3 lists.** Also refused: addresses set aside for documentation, benchmarks, protocols and future use, and the broadcast address (IPv4, lines 166 to 171); and every IPv6 address outside the one public block, which covers NAT64, 6to4, Teredo and the other ways of carrying an IPv4 address inside an IPv6 one (lines 188 to 192). None of these is on the public internet. Reason code `address_reserved`.
2. **A public IPv4 address mapped into IPv6 is allowed**, as the letter has it: the mapped form is judged as the IPv4 address it carries.
3. **`https://@example.com/` passes "no user name or password".** The address has an `@` with nothing before it: there is no user name and no password, and nothing is sent. It is read as the letter. Refusing it would need a check on the raw text; say if you want it.
4. **A page that arrives compressed is unpacked** (gzip, deflate, br), though the request asks for a plain one. This was the review's finding 2: refusing it would have changed ordinary reads, which ruling 7 forbids. The cap counts unpacked text, and unpacking stops at the cap. A compressed body that ends a little short is read as far as it goes, as the old fetch and browsers do.
5. **The cap is still the first 200,000 characters**, as before, not bytes.
6. **A name with an empty part** (two dots in a row) is refused as `host_invalid`. A closing dot is dropped from the name before it is resolved and sent.
7. **An answer of 300, 304 or 305 is not followed**: it is a failed read (`http_status`).

## 8. What an ordinary public link sees differently now

- An `http://` link is never read. The entry screen still accepts one (section 10).
- A link with a port, or a user name and password, is never read.
- At most three redirects; the old fetch followed up to twenty. A redirect to `http://` ends the read.
- Only `text/html` and `text/plain` are read. A page with no content type, or XHTML, is not. Before, anything was read, PDFs included.
- The request carries fewer headers than the old fetch sent. It keeps the same User-Agent, asks for `text/html, text/plain`, and asks for a plain body. A site that filters on headers may answer differently.
- A name with any address that is not public is refused, even if its other addresses are public.
- Only one address is requested: the first IPv4 address, else the first. If that server is down the read fails, even if another address would have answered.
- A page compressed in a way the reader does not know (zstd), or twice, or as headerless `deflate`, is not read.
- A page longer than the cap is now read up to the cap and the rest is left on the server. Before, the whole page was downloaded first, and a slow long page timed out.
- In every one of these cases the player sees what they always saw when a fetch failed: the drop is parsed from the link alone.

## 9. The route's other faults, seen and not fixed

Listed as ruling 7 asks. None is touched by this branch.

1. **Dropped words are kept outside the removal list.**
   - `users/{uid}/signalDrops/{dropId}`, written at `api/forge/parse-signal.js` lines 232 and 364, holds the player's own text, link and note (`dropInputForRecord`, line 407) and the parse of them.
   - `signalDropCache/{contentHash}`, written at line 339, holds the parse, including the text pulled from what the player dropped. It has no owner field. Its six-hour expiry is checked only when it is read (lines 213 to 216); nothing deletes the document.
   - The shadow stream `signal_drops` (`api/_utils/shadowLogger.js` line 123, path at line 52), written from `api/forge/parse-signal.js` lines 233, 312 and 367, holds the player's id and the same input.
   - The removal list (`STORES`, `api/_utils/playerRemoval/model.js` lines 89 to 104) names none of the three, and the removal's sweep of the shadow log covers the `conversations` stream only (`api/_utils/playerRemoval/shadow.js` line 26).
2. **A paid call the monthly ledger does not see.** The model call at `api/forge/parse-signal.js` line 276. The file imports nothing from `api/_utils/playerSpend`, and the ledger's list of permitted callers names `api/forge/shared-research.js` as its only route (`api/_utils/playerSpend/dark.test.js` line 31). The only bound is ten requests a minute (line 140). A refused or failed link still costs one model call, as a failed fetch always has.
3. **An error's message goes back to the player.** On a server error the route answers with `err.message` (`api/forge/parse-signal.js` lines 396 to 399). The reviewer saw this in passing.
4. **The cache is asked before the link is checked** (lines 209 to 247). That is why results from before this fix can outlive it for six hours (section 11).

Not a fault, checked by reading only: the page is parsed by JSDOM with its default settings (`api/forge/parse-signal.js` line 96), which load nothing the page points to and run none of its scripts. So the page cannot make the server request anything further. This is unchanged and has no row of its own.

I did not audit the server's other outgoing requests. The old pattern (a request told to follow redirects) no longer occurs anywhere under `api/`.

## 10. Proposed words (nothing a player reads was changed)

`src/components/SignalDrop/SignalDropEntry.jsx` line 262 tells the player: "Use an http or https URL." and line 261 accepts both. After this branch an `http://` link is accepted on screen and then quietly not read. Proposed, for the founder's approval and a later change:

- the message: **"Use an https link."**
- and line 261 to accept `https:` only.

The placeholder at line 721 (`https://...`) is already right.

## 11. What could not be closed, and the limits of the proof

1. **Results cached before the fix.** A parse made from a non-public address before this goes live stays in `signalDropCache` and can be served to anyone dropping the same link for up to six hours after. Closing it means clearing that collection at deploy, which is a write to the live database: the founder's call.
2. **Not run on Vercel.** The pin was shown on Node 20 on this PC (section 3), not on the live platform. One read of a public link on the preview or live site, by the founder, would close this.
3. **The tests that need `scripts/experiments` could not be run to a pass.** The suite ran in a copy of the tree that leaves that folder out, because no tool of mine may copy it. The 46 test files inside it did not run, and 16 test files outside it that need it were red (section 12). Main is red in exactly the same way in that tree. This branch changes nothing in or near the folder. The pull request's own CI run has the folder; I do not watch it.
4. **A lookup that hangs is not cancelled.** The route still answers at three seconds and makes no request; the lookup itself ends on the operating system's own limit.
5. **A compressed body that never yields text** is read until the three-second limit.
6. **The planted-bug run used the code as committed at `5531449db`**; the commits after it change this record only.

## 12. The last checks

All three ran in WSL on CI's Node (20.20.2), in a private copy of the tree at commit `2ca323ac5` (the commit that first holds this record) without `scripts/experiments`. The copy was proved equal to that commit, less the folder, by tree hash (`ea840eee58ae` on both sides). The commit after it changes this file only: the three verdict rows above, item 3 of section 11 and this section.

**The full suite, once.** `TZ=UTC`, 8 workers, under the suite lock, 676 seconds.

| | Total | Passed | Skipped | Red |
|---|---|---|---|---|
| Test files | 2,007 | 1,975 | 16 | 16 |
| Rows | 53,238 | 52,991 | 229 | 18 |

This branch's three files passed in full: 304, 32 and 37 rows.

The 16 red files are all tests that need the folder that was left out:

- Four could not load, because they import a module from the folder: `scripts/ci/tf-setup-golden-guard.test.js`, `api/_utils/setupEvaluator/golden.test.js`, `api/_utils/sharedResearch/form.test.js`, `scripts/bench/nightly-save/nightlySave.test.js`.
- Twelve are boundary tests: lists of "which files import this module" that come up short when the folder's files are not there, or tests that open a file there (18 red rows between them): `api/_utils/researchUniverse.boundary.test.js`, `api/_utils/archetypeRead/archetypeReadImportGuard.test.js`, `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, `api/_utils/factSheet/factSheetImportGuard.test.js`, `api/_utils/offeredDirections/offeredDirectionsImportGuard.test.js`, `api/_utils/planChecks/planChecks.guards.test.js`, `api/_utils/planPicture/planPictureImportGuard.test.js`, `api/_utils/planWakes/planWakes.census.test.js`, `api/_utils/practiceField/plannedLoss.test.js`, `api/_utils/practiceField/registryPresence.test.js`, `api/_utils/setupEvidence/setupEvidenceImportGuard.test.js`, `api/_utils/setupScan/setupScanImportGuard.test.js`.

The control: the same 16 files were run on main (`3498fab63`) in the same tree without the folder. Result: the same 16 files red, the same 18 rows, and the first line of every failure the same, row for row. So this branch adds no red row and removes none. Main's own tree is green on GitHub, where the folder is (every test check of pull request 1237, whose merge is the commit this branch was cut from, passed), so on main the folder's absence is the whole cause.

What that cannot show: that those 16 files pass on this branch with the folder present. Nothing in this branch touches the modules those lists are about, and the pull request's own CI run has the folder.

**The lint gate.** `eslint . --config eslint.gate.config.js --max-warnings 0` on the whole tree: exit 0.

**The build.** `vite build` on main's tree and on this tree, in the same place with the same tools: 129 files each, the same names and the same bytes in every file. The same held at commit `7c38eadfa`. So nothing in the new files reaches the client bundle or its style sheet.
