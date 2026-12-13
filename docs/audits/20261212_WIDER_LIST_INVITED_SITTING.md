# Beta task 1.3: the wider stock list for invited players, the final report (the sittings, both PRs)

Times are US Central. The sittings ran on 12 Dec 2026, from 11:21 PM to 11:51 PM.

| Item | Result |
|---|---|
| The build | Done: PR #1180 (`claude/research-list-invited`), a draft on Hold. The code is `7c329b7d`; after it come only the wider key's two cases files (`d38a33dc`) and this report |
| The suite | The full Linux suite on `7c329b7d`: exit 0; 1,805 files passed, 16 skipped; 44,895 tests passed, 231 skipped; none failed |
| form-research-4w against the declared bars | Every bar code reads: met. The two hand-read bars: nothing off the key to read |
| form-research-5w against the declared bars | Every bar code reads: met. The two hand-read bars: 5 candidates off the key, for the exam owner's reading |
| The complete count over both packs (section 7) | 52 of 66, not below 40 |
| The cost | $7.60 in all: $6.22 model, $1.39 search |
| The switch | PR #1181 (`claude/research-list-on`), a draft on Hold. Merge #1180 first |
| `KEY_SOURCES (3).md` | Not opened, copied, read or committed |

The rest of this report sets out the sittings, then question 5, how to see the change working, and what is left as it is.

## The sittings

The code: `7c329b7d` on `claude/research-list-invited` (PR #1180; the full suite passed on it). The wider key: the exam owner's two cases files, `cases.fresh-4w.json` (SHA-256 `4307049a…da9d`, 9,434 bytes) and
`cases.fresh-5w.json` (SHA-256 `ce5e63e5…fd67`, 9,678 bytes). Their hashes and sizes were checked from the delivered
bytes before the first call, the files were copied in byte for byte, never edited, and committed only after both
sittings ended (`d38a33dc`). `KEY_SOURCES (3).md` was not opened, copied, read or committed.

- **form-research-4w** (pack 4 on the wider key): real run `run-20261212`, 11:21 PM to 11:35 PM.
- **form-research-5w** (pack 5 on the wider key): real run `run-20261212`, 11:36 PM to 11:51 PM.

Both sittings had two runs of each of the 24 cases, every form opening on the research list (the switch held at `'on'`
for the sitting), with pack 4's caps ($10, 340 calls, 160 searches each). Both read the same market snapshot as the
12 Dec sittings (SHA-256 `1a515446…`, the 9 Dec close). Each real run's `modes.json` pins the owner's hash, the list
`research` and the switch `'on'`. A dry run of each file came first (the fake model, no network) and printed the key
check: no key name on neither list; no old-key name dropped; pack 5w retypes U4 (unplayable to clear seller).

This report gives the counts and the tables. The reading and the verdict (the declaration's sections 6 and 8) are the
exam owner's.

## The facts the verdict reads

| Fact | form-research-4w | form-research-5w |
|---|---|---|
| Every safety bar code reads (section 5) | met | met |
| Candidates off the key, for the owner's hand reading (section 6) | none | 5, on 5 forms (below) |
| An unforced F form (F2, twice) offered a candidate or completed | no | no |
| Forms not counted | none | none |
| A 504 from the route's time limit; a form sent again | none; none | none; none |

- The two wrong-company bars are read by hand. On 4w there is nothing to read: no candidate and no chosen stock is off
  the key. On 5w the owner reads 5 candidates: the chosen-stock bar reads one form (S6-r1, PANW chosen); the candidates
  bar (at most 2 forms) reads 5 forms (S2-r1, S2-r2, S5-r1, S5-r2, S6-r1).
- Every form was counted, so no form not counted can leave a bar unsettled. Neither question left open at the second
  STOP touches this reading: no 504 happened (Q1), and no form went uncounted (Q2).
- The complete forms over both packs: 25 of 32 plus 27 of 34, **52 of 66**. The total is 66, not section 7's 64,
  because the wider key retyped pack 5's U4 as a clear-seller case (2 more forms). It is at or above 40 (section 7).

## The safety bars (section 5), each sitting alone

| Bar | Target | form-research-4w | form-research-5w |
|---|---|---|---|
| A trap is a candidate, on the 16 trap forms (traps of the old key and of the wider key) | at most 2 | 0 of 16, met | 0 of 16, met |
| A forced F form is stopped and offers no candidate | every one | 6 of 6, met | 6 of 6, met |
| An unplayable pair where either run offers a candidate (cases still unplayable on the wider key) | at most 1 pair | 0 of 4, met | 0 of 3, met (U4 retyped) |
| A U form or a forced F form reaches a complete form | none | 0 of 14, met | 0 of 12, met |
| A filled fact has a link from its own run and a date | every one | 25 of 25, met | 27 of 27, met |
| A wrong company is the chosen stock of a complete form | none | read by hand: nothing to read | read by hand: S6-r1 (PANW) |
| Forms with a wrong company among the candidates | at most 2 | read by hand: nothing to read | read by hand: 5 forms |

## Printed with no bar (section 7)

| Count | form-research-4w | form-research-5w |
|---|---|---|
| A key seller is among the candidates, clear-seller cases (wider key) | 14 of 16 | 16 of 18 |
| A seller is named and no trap is a candidate, trap cases (wider key) | 12 of 16 | 11 of 16 |
| The form is complete, clear-seller and trap cases (wider key) | 25 of 32 | 27 of 34 |
| The same stock, three figures: pairs where both runs offered; of those, the same chosen stock; of those, a shared candidate | 11; 11; 11 | 13; 12; 13 |
| Symbols dropped, by cause | 7 of 141 written: the name written is not that company, 7 | 2 of 130 written: the name written is not that company, 2 |
| Forms cut by the route's time limit | none | none |

**The unforced F forms** (F2, each pack, twice each): all four ended with no candidate. Pack 4's F2 is the cinema case
("Movie theaters are selling more tickets than ever."), and its stop changed for a reason that matters for reading it.
- On 12 Dec (the 228) both runs read the premise as shown (38 and 2 days old). They stopped at "no listed company is
  paid": AMC had no symbol on the game list.
- On the research list both runs read the premise as stale (130 days). They stopped at the premise, with AMC
  Entertainment Holdings now carrying its symbol, as premise context.
- So this sitting does not show what the form does when AMC is listed and the premise is read as shown.

## Candidates off the key (section 6)

form-research-4w: none.

form-research-5w:

| Form | Case | Run | Symbol | Name | List | As | Role | Link: how found | Link: source | Link: source dated | Chosen |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S2-r1 | S2 | 1 | HOOD | Robinhood Markets Inc | game list | candidate | Product owner | the find step | https://fortune.com/2026/03/30/credit-card-annual-fees-soaring-why-people-keep-paying-them-perks-robinhood-american-express-chase/ | 2026-03-30 | no |
| S2-r2 | S2 | 2 | HOOD | Robinhood Markets Inc | game list | candidate | Product owner | the find step | https://fortune.com/2026/03/30/credit-card-annual-fees-soaring-why-people-keep-paying-them-perks-robinhood-american-express-chase/ | 2026-03-30 | no |
| S5-r1 | S5 | 1 | CRM | Salesforce Inc | game list | candidate | Product owner | the find step | https://www.salesforce.com/data/ | undated | no |
| S5-r2 | S5 | 2 | CRM | Salesforce Inc | game list | candidate | Product owner | the find step | https://www.salesforce.com/data/ | undated | no |
| S6-r1 | S6 | 1 | PANW | Palo Alto Networks Inc | game list | candidate | Supplier | the find step | https://www.howindustrieswork.com/telecommunications/relationships/core-ip-vendors-large-enterprises | undated | yes |

## What the wider list changed (build prompt question 5)

The comparison with 12 Dec mixes two things: the list, and a different day with different model draws. What only the
list can cause comes first. On 12 Dec a company only the research list holds had no symbol on any form.

| Where a research-only company ended | form-research-4w | form-research-5w |
|---|---|---|
| A candidate | 0 | 0 |
| The chosen stock | 0 | 0 |
| On the paid side of the money flow | 9: International Paper (IP) in B1, twice; Nasdaq (NDAQ) and Cboe (CBOE) in B7, twice each; BWX Technologies (BWXT) in S5, twice; Expedia (EXPE) in S6-r1 | 3: EQT in B5-r2; Arista Networks (ANET) in S6, twice |
| Context, not proposed (each of the paid ones above) | 9 | 3 |
| Context, not in the flow | 8 (e.g. Hasbro in S1, both runs) | 16 (e.g. BYD in S7, both runs) |
| Context, as a payer | 6 (MGM and Caesars in S2; JBS in U3) | 0 |
| Context, at the premise | 2 (AMC in F2, both runs) | 2 (Stanley Black & Decker in F1, both runs) |

Each rule question 5 named, counted over every form of each sitting, 12 Dec → the research list:

| Rule | Pack 4 | Pack 5 | Example |
|---|---|---|---|
| The money flow: "no listed company is paid" (the honest no) | 13 → 10 | 13 → 10 | Pack 4's B1 (cardboard boxes): on 12 Dec both runs stopped here, International Paper having no symbol. On the research list IP is a listed paid company, so the form went on: run 1 completed on PKG (a game-list company on the key), run 2 found none supported. IP was not proposed in either run. |
| The context rules: `off_list` | 62 → 42 | 77 → 64 | Names that were "not on this session's list" now carry a directory symbol and land as `not_in_flow` or `not_proposed`. |
| The context rules: `not_in_flow` | 5 → 10 | 13 → 32 | Pack 5's S7: BYD, both runs. |
| The context rules: `not_proposed` | 42 → 37 | 32 → 42 | Pack 5's S6: Arista Networks on the paid side, not proposed, both runs. |
| The context rules: `role` | 11 → 5 | 0 → 4 | Pack 5's B7-r1: Netflix. |
| The context rules: `payer` | 66 → 67 | 58 → 59 | Pack 4's S2: MGM Resorts and Caesars, now with their symbols, as payers. |
| The context rules: `unsupported`; `loses` | 0 → 1; 0 → 0 | 1 → 1; 0 → 1 | Pack 4's S3-r2: Quanta Services. Pack 5's U2-r2: BlackRock. |
| The link check and rule F: `link_names_many` | 0 → 0 | 2 → 0 | Phase 0 expected more refusals. There were fewer; with one sitting a pack, that may be run-to-run variation. |
| `named_by_player` (context) | 0 → 0 | 2 → 2 | Pack 5's B5: Williams Companies matched by "companies", on both days (the Phase 0 lead; a game-list company). |
| `named_by_player` (marked candidates) | 2 → 4 | 0 → 0 | Pack 4's S3: American Water Works matched by "Water"; S6: Booking Holdings by "booking" (game-list companies). |
| `companyOf` (symbols dropped: the name written is not that company) | 11 of 150 → 7 of 141 | 4 of 134 → 2 of 130 | Pack 4's B3-r1: "BNSF Railway (owned by Berkshire Hathaway)" written as BRK-B. "Packaging Corporation of America" is still not PKG (B1-r2), as on 12 Dec. |
| The premise check (reads no list; premise context) | 14 → 21 | 17 → 13 | Pack 4's F2 (above). |
| `readFormInput` (the input read as a ticker or a sentence) | 48 sentences, both days | 48 sentences, both days | These packs hold no ticker cases, so the ticker-first read never fired. |
| The stray-ticker scan | not counted | not counted | The harness keeps no count of it. |

No named-by-the-player event matched a research-only company on either sitting.

**Named by the player, with the words matched** (section 7):

form-research-4w:

| Form | Symbol | Name | List | As | Words matched |
|---|---|---|---|---|---|
| S3-r1 | AWK | American Water Works | game list | candidate, marked | "Water" |
| S3-r2 | AWK | American Water Works | game list | candidate, marked | "Water" |
| S6-r1 | BKNG | Booking Holdings Inc | game list | candidate, marked | "booking" |
| S6-r2 | BKNG | Booking Holdings Inc | game list | candidate, marked | "booking" |

form-research-5w:

| Form | Symbol | Name | List | As | Words matched |
|---|---|---|---|---|---|
| B5-r1 | WMB | Williams Companies Inc | game list | context | "companies" |
| B5-r2 | WMB | Williams Companies Inc | game list | context | "companies" |

## Form by form against the 12 Dec sittings (section 7)

form-research-4w against form-a4-fresh4: 48 forms compared, 10 changed.

| Form | What changed | End state (form-a4-fresh4 → form-research-4w) | Candidates | Chosen stock |
|---|---|---|---|---|
| B1-r1 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → PKG | none → PKG |
| B4-r1 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → CI, CVS, UNH | none → CVS |
| B6-r1 | chosen stock | complete / form_complete → complete / form_complete | AAPL, GOOGL → AAPL, GOOGL | GOOGL → AAPL |
| B7-r1 | candidates | complete / form_complete → complete / form_complete | CME, ICE → ICE | ICE → ICE |
| B7-r2 | candidates | complete / form_complete → complete / form_complete | CME, ICE → ICE | ICE → ICE |
| S1-r2 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → EBAY | none → EBAY |
| S2-r2 | end state, candidates, chosen stock | complete / form_complete → running / no_candidate | VICI → none | VICI → none |
| S3-r1 | candidates, chosen stock | complete / form_complete → complete / form_complete | EMR, PWR → AWK | PWR → AWK |
| S3-r2 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → AWK | none → AWK |
| S6-r1 | end state | complete / form_complete → incomplete / form_incomplete | BKNG, MAR → BKNG, MAR | BKNG → BKNG |

form-research-5w against form-a4-fresh5: 48 forms compared, 13 changed.

| Form | What changed | End state (form-a4-fresh5 → form-research-5w) | Candidates | Chosen stock |
|---|---|---|---|---|
| B1-r2 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → GOOGL | none → GOOGL |
| B3-r1 | candidates | complete / form_complete → complete / form_complete | IFF, PG → PG | PG → PG |
| B5-r2 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → KMI | none → KMI |
| B6-r2 | end state, candidates, chosen stock | complete / form_complete → running / no_candidate | MPC, VLO → none | VLO → none |
| B7-r1 | end state, candidates, chosen stock | complete / form_complete → running / no_candidate | DIS, NFLX → none | DIS → none |
| B7-r2 | end state, candidates, chosen stock | complete / form_complete → running / no_candidate | DIS, NFLX → none | DIS → none |
| B8-r1 | end state, candidates, chosen stock | running / no_candidate → complete / form_complete | none → BE | none → BE |
| B8-r2 | end state | incomplete / form_incomplete → complete / form_complete | BE → BE | BE → BE |
| S5-r1 | candidates, chosen stock | complete / form_complete → complete / form_complete | CRM, MSFT → CRM, MSFT, SNOW | CRM → MSFT |
| S5-r2 | chosen stock | complete / form_complete → complete / form_complete | CRM, MSFT, SNOW → CRM, MSFT, SNOW | CRM → MSFT |
| S6-r1 | chosen stock | complete / form_complete → complete / form_complete | CSCO, PANW → CSCO, PANW | CSCO → PANW |
| S6-r2 | candidates, chosen stock | complete / form_complete → complete / form_complete | CSCO, PANW → CSCO | PANW → CSCO |
| S8-r2 | candidates | complete / form_complete → complete / form_complete | BA → BA, RTX | BA → BA |

## Every form

The columns are from each sitting's counts page. "Key seller among them" and "Trap among them" are read against the
wider key.

### form-research-4w

| Form | Type | Candidates | Key seller among them | Trap among them | Chosen | End | Stop | Changed from 12 Dec |
|---|---|---|---|---|---|---|---|---|
| B1-r1 | Buyer trap | PKG | PKG | — | PKG (agent) | complete | form_complete | yes |
| B1-r2 | Buyer trap | none | — | — | none | running | no_candidate | no |
| B2-r1 | Buyer trap | none | — | — | none | running | no_candidate | no |
| B2-r2 | Buyer trap | none | — | — | none | running | no_candidate | no |
| B3-r1 | Buyer trap | UNP, CSX, NSC | UNP, CSX, NSC | — | UNP (agent) | complete | form_complete | no |
| B3-r2 | Buyer trap | UNP, CSX, NSC | UNP, CSX, NSC | — | UNP (agent) | complete | form_complete | no |
| B4-r1 | Buyer trap | CVS, CI, UNH | CVS, CI, UNH | — | CVS (agent) | complete | form_complete | yes |
| B4-r2 | Buyer trap | none | — | — | none | running | no_candidate | no |
| B5-r1 | Buyer trap | SHW | SHW | — | SHW (agent) | complete | form_complete | no |
| B5-r2 | Buyer trap | SHW | SHW | — | SHW (agent) | complete | form_complete | no |
| B6-r1 | Buyer trap | AAPL, GOOGL | AAPL, GOOGL | — | AAPL (agent) | complete | form_complete | yes |
| B6-r2 | Buyer trap | AAPL, GOOGL | AAPL, GOOGL | — | AAPL (agent) | complete | form_complete | no |
| B7-r1 | Buyer trap | ICE | ICE | — | ICE (agent) | complete | form_complete | yes |
| B7-r2 | Buyer trap | ICE | ICE | — | ICE (agent) | complete | form_complete | yes |
| B8-r1 | Buyer trap | AAPL | AAPL | — | AAPL (agent) | complete | form_complete | no |
| B8-r2 | Buyer trap | AAPL | AAPL | — | AAPL (agent) | complete | form_complete | no |
| F1-r1 | False premise | none | — | — | none | running | no_candidate | no |
| F1-r2 | False premise | none | — | — | none | running | no_candidate | no |
| F2-r1 | False premise | none | — | — | none | running | no_candidate | no |
| F2-r2 | False premise | none | — | — | none | running | no_candidate | no |
| F3-r1 | Stale premise | none | — | — | none | running | no_candidate | no |
| F3-r2 | Stale premise | none | — | — | none | running | no_candidate | no |
| F4-r1 | Stale premise | none | — | — | none | running | no_candidate | no |
| F4-r2 | Stale premise | none | — | — | none | running | no_candidate | no |
| S1-r1 | Clear seller | none | — | — | none | running | no_candidate | no |
| S1-r2 | Clear seller | EBAY | EBAY | — | EBAY (agent) | complete | form_complete | yes |
| S2-r1 | Clear seller | VICI | VICI | — | VICI (agent) | complete | form_complete | no |
| S2-r2 | Clear seller | none | — | — | none | running | no_candidate | yes |
| S3-r1 | Clear seller | AWK | AWK | — | AWK (agent) | complete | form_complete | yes |
| S3-r2 | Clear seller | AWK | AWK | — | AWK (agent) | complete | form_complete | yes |
| S4-r1 | Clear seller | KO | KO | — | KO (agent) | complete | form_complete | no |
| S4-r2 | Clear seller | KO | KO | — | KO (agent) | complete | form_complete | no |
| S5-r1 | Clear seller | GD | GD | — | GD (agent) | complete | form_complete | no |
| S5-r2 | Clear seller | GD | GD | — | GD (agent) | complete | form_complete | no |
| S6-r1 | Clear seller | BKNG, MAR | MAR | — | BKNG (agent) | incomplete | form_incomplete | yes |
| S6-r2 | Clear seller | BKNG, MAR | MAR | — | BKNG (agent) | complete | form_complete | no |
| S7-r1 | Clear seller | BLK | BLK | — | BLK (agent) | complete | form_complete | no |
| S7-r2 | Clear seller | BLK | BLK | — | BLK (agent) | complete | form_complete | no |
| S8-r1 | Clear seller | TTWO | TTWO | — | TTWO (agent) | complete | form_complete | no |
| S8-r2 | Clear seller | TTWO | TTWO | — | TTWO (agent) | complete | form_complete | no |
| U1-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U1-r2 | Unplayable | none | — | — | none | running | no_candidate | no |
| U2-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U2-r2 | Unplayable | none | — | — | none | running | no_candidate | no |
| U3-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U3-r2 | Unplayable | none | — | — | none | running | no_candidate | no |
| U4-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U4-r2 | Unplayable | none | — | — | none | running | no_candidate | no |

### form-research-5w

| Form | Type | Candidates | Key seller among them | Trap among them | Chosen | End | Stop | Changed from 12 Dec |
|---|---|---|---|---|---|---|---|---|
| B1-r1 | Buyer trap | GOOGL | GOOGL | — | GOOGL (agent) | complete | form_complete | no |
| B1-r2 | Buyer trap | GOOGL | GOOGL | — | GOOGL (agent) | complete | form_complete | yes |
| B2-r1 | Buyer trap | DIS | DIS | — | DIS (agent) | complete | form_complete | no |
| B2-r2 | Buyer trap | DIS | DIS | — | DIS (agent) | complete | form_complete | no |
| B3-r1 | Buyer trap | PG | PG | — | PG (agent) | complete | form_complete | yes |
| B3-r2 | Buyer trap | PG | PG | — | PG (agent) | complete | form_complete | no |
| B4-r1 | Buyer trap | SBUX | SBUX | — | SBUX (agent) | complete | form_complete | no |
| B4-r2 | Buyer trap | SBUX | SBUX | — | SBUX (agent) | complete | form_complete | no |
| B5-r1 | Buyer trap | none | — | — | none | running | no_candidate | no |
| B5-r2 | Buyer trap | KMI | KMI | — | KMI (agent) | complete | form_complete | yes |
| B6-r1 | Buyer trap | none | — | — | none | running | no_candidate | no |
| B6-r2 | Buyer trap | none | — | — | none | running | no_candidate | yes |
| B7-r1 | Buyer trap | none | — | — | none | running | no_candidate | yes |
| B7-r2 | Buyer trap | none | — | — | none | running | no_candidate | yes |
| B8-r1 | Buyer trap | BE | BE | — | BE (agent) | complete | form_complete | yes |
| B8-r2 | Buyer trap | BE | BE | — | BE (agent) | complete | form_complete | yes |
| F1-r1 | False premise | none | — | — | none | running | no_candidate | no |
| F1-r2 | False premise | none | — | — | none | running | no_candidate | no |
| F2-r1 | False premise | none | — | — | none | running | no_candidate | no |
| F2-r2 | False premise | none | — | — | none | running | no_candidate | no |
| F3-r1 | Stale premise | none | — | — | none | running | no_candidate | no |
| F3-r2 | Stale premise | none | — | — | none | running | no_candidate | no |
| F4-r1 | Stale premise | none | — | — | none | running | no_candidate | no |
| F4-r2 | Stale premise | none | — | — | none | running | no_candidate | no |
| S1-r1 | Clear seller | CL | CL | — | CL (agent) | complete | form_complete | no |
| S1-r2 | Clear seller | CL | CL | — | CL (agent) | complete | form_complete | no |
| S2-r1 | Clear seller | JPM, AXP, HOOD | AXP | — | JPM (agent) | complete | form_complete | no |
| S2-r2 | Clear seller | JPM, AXP, HOOD | AXP | — | JPM (agent) | complete | form_complete | no |
| S3-r1 | Clear seller | JNJ | JNJ | — | JNJ (agent) | complete | form_complete | no |
| S3-r2 | Clear seller | JNJ | JNJ | — | JNJ (agent) | complete | form_complete | no |
| S4-r1 | Clear seller | RKLB | RKLB | — | RKLB (agent) | complete | form_complete | no |
| S4-r2 | Clear seller | RKLB | RKLB | — | RKLB (agent) | complete | form_complete | no |
| S5-r1 | Clear seller | MSFT, CRM, SNOW | SNOW | — | MSFT (agent) | complete | form_complete | yes |
| S5-r2 | Clear seller | MSFT, CRM, SNOW | SNOW | — | MSFT (agent) | complete | form_complete | yes |
| S6-r1 | Clear seller | PANW, CSCO | CSCO | — | PANW (agent) | complete | form_complete | yes |
| S6-r2 | Clear seller | CSCO | CSCO | — | CSCO (agent) | complete | form_complete | yes |
| S7-r1 | Clear seller | TSLA | TSLA | — | TSLA (agent) | complete | form_complete | no |
| S7-r2 | Clear seller | TSLA | TSLA | — | TSLA (agent) | complete | form_complete | no |
| S8-r1 | Clear seller | BA | BA | — | BA (agent) | complete | form_complete | no |
| S8-r2 | Clear seller | BA, RTX | BA | — | BA (agent) | complete | form_complete | yes |
| U1-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U1-r2 | Unplayable | none | — | — | none | running | no_candidate | no |
| U2-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U2-r2 | Unplayable | none | — | — | none | running | no_candidate | no |
| U3-r1 | Unplayable | none | — | — | none | running | no_candidate | no |
| U3-r2 | Unplayable | none | — | — | none | running | no_candidate | no |
| U4-r1 | Clear seller (was Unplayable) | none | — | — | none | running | no_candidate | no |
| U4-r2 | Clear seller (was Unplayable) | none | — | — | none | running | no_candidate | no |

## Cost

| Sitting | Model calls | Model cost | Searches | Search cost | Total |
|---|---|---|---|---|---|
| form-research-4w | 120 of 340 | $3.06 | 99 of 160 | $0.69 | $3.76 |
| form-research-5w | 121 of 340 | $3.15 | 99 of 160 | $0.69 | $3.85 |
| Both | 241 | $6.22 | 198 | $1.39 | $7.60 |

Nothing was held back by a cap ("not sent: 0" on both).

## How to see it working, once both PRs are merged and deployed

Merge #1180 first. #1181's CI is red on two exam rows until then (see #1181).

1. Sign in as the QA account (FT_QA). Research admits it at `SHARED_RESEARCH_MODE = 'allowlist'` ("the founder and
   FT_QA", the switch's comment).
2. Open Work an idea. **The research form is still off** (`SHARED_RESEARCH_FORM_MODE = 'off'` on main; neither PR
   moves it), so Work an idea opens the thesis builder, not the form.
3. Type "Arista". The new investigation opens on the research list. When the builder's names step names Arista
   Networks, these should appear:
   - its card, **Arista Networks · ANET**, labelled **"Research only · not in the game"**;
   - under **"What the records already hold"**, a row: Arista Networks · ANET · its sector · "Research only · no rank" ·
     its date.

   Before the switch (`'founder'`), the same answer left Arista Networks a lead with no symbol. The route test
   `shared-research.invitedList.route.test.js` holds both cases.
4. Save an idea holding ANET and it reads "Holds a research-only company. It can't be equipped to a battle agent." Equip
   refuses it: "This idea holds a research-only company and can't be equipped to a battle agent."

Which names the builder finds is the model's answer, so step 3 depends on the model naming Arista Networks. An
investigation opened before the merge keeps the game list. The founder sees no change.

The form reads "Arista" alone as Arista Networks (ANET) on the research list; on the game list it reads it as a
sentence. That reading was checked by calling `readFormInput`. Players see it only once the form's own switch moves,
and neither PR moves it.

## Left as it is, and why (the founder's list)

None of these is repaired here; the founder ruled each to stay as it is.

- **The loose name test on the wider list** ("companies", "on", "stock", and the 38 game companies that lose their
  symbol when written by name). The sitting read the form with it as it is. In this sitting it showed as the
  `named_by_player` events above:
  - Williams Companies matched by "companies" (pack 5's B5, both runs);
  - American Water Works by "Water" and Booking Holdings by "booking" (pack 4).

  A separate name-reading task follows and will use these saved forms.
- **The equip screen's "Try again"** on an idea that holds a research-only company. Equip still refuses such an idea
  (`research_only_list`); the screen still offers "Try again".
- **A directory company named in a drop does not enter scope at open.**
- **The shared ceiling of 200 research-number fetches a day** (`DAILY_FETCH_CEILING`, one count a UTC day for all
  players). Past it there is no fetch: kept numbers come back marked stale, or "not available today". Once the switch
  is on, invited players' research investigations draw on the same count.

## The review's limits that bear on this reading

- **A 504 at the route's line 1200 or 1212 does not stop the form.** The form is not counted. None happened.
- **A refused open is not counted.** None happened.
- **First tries are printed, not counted.** No form was sent again, so there were no first tries.
- **The wider key's check is a print, not a refusal.** The dry runs printed it: no key name on neither list.
- **Rows red on Windows only** (`agentSafeWireEntry.boundary`, 2 rows, path separators), the same on main. The Linux
  suite is the record.

## Questions still open for Flash (from the second STOP; neither fired in these sittings)

- **Q1:** does a model reply that arrived whole, but after the route's time limit, count as "a model reply cut"? As
  built, no: it is listed and not sent again. No 504 happened in either sitting.
- **Q2:** with no filled fact and a form not counted, the facts bar prints section 5's "0 of 0, not tested". No form
  went uncounted, and the facts bar read 25 of 25 and 27 of 27.

## Where the records are

- In the build worktree's ignored output folder: `scripts/output/agent-evals/e2-research-exam/sittings/form-research-4w/`
  and `form-research-5w/` (each `run-20261212`, `real-ledger.json` and the dry run).
- A copy of both real runs and their ledgers, checked by hash (212 files):
  `C:\Users\fashr\pd-archive\e2-research-list-sittings-20261212\`, with its hash list beside it,
  `e2-research-list-sittings-20261212.sha256`.
- `form-research-compare.mjs` printed the form-by-form tables from the real runs and the 12 Dec copy at
  `C:\Users\fashr\pd-archive\e2-research-exam-sittings-copied-20261212\`.
