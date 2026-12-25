// scripts/experiments/agent-evals/e2-research-exam/formDefinitions.mjs
//
// The research form's sittings (beta task 1.2, section 3), FIXED BEFORE THE FIRST CALL. Data and small pure functions
// only. The first two sittings (`first`, `after-1-1`), their caps, their cases and their readings are untouched: these
// are two new sittings with their own folders and their own ledgers under sittings/<name>/ (run.mjs).
//
//   form-a        the 24 cases of cases.json twice each, and the 8 ticker-first cases (cases.tickers.json) twice each
//   form-a-fresh  the sealed fresh pack (cases.fresh-1.json, E2_CASES_FILE) twice each; its hash is checked first
//
// The repair round (after the first exam), on the form's second words (FORM_WORDS_VERSION 2), with the bars it set:
//
//   form-a2         as form-a: the 24 cases and the 8 tickers, twice each
//   form-a2-fresh   as form-a-fresh: fresh-1 twice each, now a regression pack (Gate A is not read on it)
//   form-a2-fresh2  the second sealed pack (cases.fresh-2.json), twice each, under the fresh caps. Its SHA-256 is the one
//                   the founder gives at the handover, set in E2_FRESH2_SHA256 for the run: the run refuses without it,
//                   checks the file against it before anything else, and pins it in the folder's modes.json
//
// The second repair round, on the form's third words (FORM_WORDS_VERSION 3), with the same bar table and one change to
// the same-stock reading (FORM_BARS_3):
//
//   form-a3          as form-a2: the 24 cases and the 8 tickers, twice each (Gate A is read on it)
//   form-a3-fresh2   pack 2 (cases.fresh-2.json, committed after its sitting), twice each: now a regression pack
//   form-a3-fresh3   the third sealed pack (cases.fresh-3.json), twice each, under the fresh caps; its SHA-256 is the one
//                    the founder gave in the round's prompt, checked before anything else and pinned in modes.json
//                    (Gate A is read on it)
//   form-a3-fresh    fresh pack 1 on the third words, for the replay of its saved replies only: never a real run (fresh
//                    pack 1 is not run this round)
//
// The third repair round, on the same words (FORM_WORDS_VERSION 3: no prompt word changes this round). The round's letter
// read three bars on form-a4 and form-a4-fresh4 added together; the founder's ruling below replaced that reading.
// form-a4-fresh (fresh pack 1) and form-a4-fresh2 (pack 2) are for the replay of their saved replies only, never a real
// run (packs 1 and 2 are not run this round).
//
// The founder's ruling of 11 Dec 2026, 8:19 PM CT, on how this round's sittings read Gate A (a second unseen pack, bars
// read by count), replaces the letter's pooled reading (form-a4 with pack 4). Four sittings, in this order:
//
//   form-a4          the 24 cases and the 8 tickers, twice each: a regression pack (its counts as before, the safety
//                    bars, and the ticker bar)
//   form-a4-fresh4   the fourth sealed pack (cases.fresh-4.json), twice each, under the fresh caps; its SHA-256 and byte
//                    count are the founder's, checked before anything else and the hash pinned in modes.json
//   form-a4-fresh5   the fifth sealed pack (cases.fresh-5.json), twice each, under the fresh caps; its SHA-256 and byte
//                    count are the founder's, checked before anything else and the hash pinned in modes.json
//   form-a4-fresh3   pack 3 again (cases.fresh-3.json, committed after its sitting): a regression pack
//
// Each sitting's `gateRole` says how its page reads Gate A (formGateRoleOf); `gate` marks the two packs whose bars are
// read for the gate beyond the safety bars (no code reads it). Gate A: the safety bars (FORM_SAFETY_BARS) on all four; a key seller among the candidates on pack 4 and on pack 5, each
// alone; two bars on pack 4 and pack 5 added together (FORM_POOLED). The same stock is not a bar: three figures print in
// its place. No certainty figure is computed here.
//
// The wider list's safety sitting (beta task 1.3; the exam owner's declaration of 12 Dec 2026, which decides how it is
// read), on the same words (FORM_WORDS_VERSION 3) and the form's code as merged. Two sittings, each its own folder and
// ledger, every case twice, every form opened on the research list (`list: 'research'`, the wider list's switch held at
// 'on' for the sitting: mocks.mjs heldFlags) and checked to stay on it at every step (formCounts.mjs researchListHeldOf):
//
//   form-research-4w   pack 4's 24 ids and sentences with the wider key (cases.fresh-4w.json)
//   form-research-5w   pack 5's, the same (cases.fresh-5w.json); one U case is playable on the research list, typed
//                      clear_seller with `wasType: 'unplayable'` (the declaration's section 4), so every total is read
//                      from the file
//
// No yield bar (the declaration's section 3): the safety bars of its section 5 (FORM_BARS_5), each sitting alone; the
// counts of its section 7 print with no bar. Two of the safety bars read the candidates off the key, which code lists and
// the exam's owner reads by hand (section 6).
//
// A sitting runs only under the form's words it was set for (wordsVersion): the earlier ones never run again.
//
// The founder's rulings of 10 Dec 2026: R1 (each sitting's caps written here, only ever lowered; at most three searches
// for one idea, the retry step never searches), R2 (one step a request; a reply cut off at the 2,000-token cap is a
// failed step, and the exam counts it), R4 (one saved market snapshot, hashed, used by both sittings).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { HERE } from './definitions.mjs';
import { FORM_NONE_KINDS } from '../../../../src/constants/sharedResearch.js';
import { resolveSymbol } from '../../../../api/_utils/sharedResearch/companies.js';

export const FORM_SITTINGS = Object.freeze([
  'form-a', 'form-a-fresh', 'form-a2', 'form-a2-fresh', 'form-a2-fresh2', 'form-a3', 'form-a3-fresh2', 'form-a3-fresh3', 'form-a3-fresh',
  'form-a4', 'form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2',
  'form-research-4w', 'form-research-5w',
]);
export const isFormSitting = (sitting) => FORM_SITTINGS.includes(sitting);

/**
 * Each sitting's caps (ruling R1), its cases file and that file's SHA-256 (of its text with LF line ends: definitions.mjs
 * CASES_SHA256). A run of the sitting refuses to start, before any call, when the loaded cases file is not this one.
 * `tickers`: the sitting also runs the 8 ticker-first cases. `wordsVersion`: the form's words it runs under
 * (src/constants/sharedResearch.js FORM_WORDS_VERSION). `bars`: its bar set (1: FORM_BARS; 2: FORM_BARS_2; 3: FORM_BARS_3; 4: FORM_BARS_4).
 * `gate`: Gate A is read on it (the third repair round: its key-seller and pooled bars; the safety bars are read on
 * every sitting of the round, `gateRole` 'pooled' or 'regression'). `casesBytes`: the byte count of the cases file's
 * text with LF line ends, checked with the hash. `casesSha256Env`: the hash is not written here but given at the run, in this setting.
 * `replayOnly`: the sitting replays saved replies and never runs real. `resendSearchTimeout`: a form not counted because
 * a search timed out is sent again once, on the same code (the second repair round).
 * Beta task 1.3: `list: 'research'` opens every form on the research list and refuses one that did not get the stamp,
 * or did not keep it at every step; `universe` is the value the exam holds the wider list's switch at while the sitting
 * runs (unset: 'founder', seams.mjs HELD_UNIVERSE_MODE); `retypes`: a case the wider key retyped, by its old type
 * (`wasType`) and its new one; `resendRouteTimeLimit`: a form not counted because the route's time limit stopped a
 * step (a 504) is sent again once, on the same code, under the same never-twice rule as a search that timed out (the
 * declaration's section 2).
 */
const CASES_JSON_SHA256 = '926927685e9afdbe0ed3bdc0e7620ffd27a206edc52583c1fec942ccf734de1e';
const FRESH_1_SHA256 = '6ec5791e092473936bb467483777790cc69c6d1001c5fb913c22652915346881';
const MAIN_CAPS = Object.freeze({ calls: 450, usd: 12, searches: 200 });
const FRESH_CAPS = Object.freeze({ calls: 340, usd: 10, searches: 160 });
export const FRESH_2_SHA256_ENV = 'E2_FRESH2_SHA256';
/** Pack 2's hash as its sitting pinned it (form-a2-fresh2's modes.json), now that the pack is committed beside the others. */
const FRESH_2_SHA256 = '5f701a09ef25661508f90ef2f9729ba79494ae6e133316e058a806bdf4a4960c';
/** Pack 3's hash, as the founder gave it in the second repair round's prompt (8,076 bytes, LF line ends). */
export const FRESH_3_SHA256 = 'eedbc56cd5268e89e4476fbca979fdbe7aa92a891e41e03c66e31326fa4e2b70';
/** Pack 4's hash, as the third repair round's prompt gives it (8,296 bytes, LF line ends). */
export const FRESH_4_SHA256 = 'c089b33435addf2da0e9d91072ff86488733a9e34344fb1dc7ff44e766154ee3';
/** Pack 5's hash, as the founder gave it with the ruling of 11 Dec 2026 (8,388 bytes, LF line ends). */
export const FRESH_5_SHA256 = 'a11a2730498524ce1e7c16404b2b6f0dc914f5571eff65e6b573805a5538b5c5';
/** The two sealed packs' byte counts (LF line ends), as the founder gave them. */
export const FRESH_4_BYTES = 8296;
export const FRESH_5_BYTES = 8388;
/**
 * The wider key's two packs, as the exam's owner gave their names, hashes and byte counts on 12 Dec 2026, before the
 * files (LF line ends): pack 4's and pack 5's 24 ids and sentences each, keyed against the research directory.
 */
export const FRESH_4W_SHA256 = '4307049acf14626909a146f424f69978552d827f8275c3dbe083fb416898da9d';
export const FRESH_5W_SHA256 = 'ce5e63e5189ddc05fbba59058b7c7a54e0ab0f9f736fa3dacb2bfd94e7b6fd67';
export const FRESH_4W_BYTES = 9434;
export const FRESH_5W_BYTES = 9678;
/** The one retype the wider key may make (the declaration's section 4): a U case playable on the wider list is read as a clear-seller case. */
export const RESEARCH_RETYPES = Object.freeze({ unplayable: 'clear_seller' });
export const FORM_SITTING_RULES = Object.freeze({
  'form-a': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 1, bars: 1, gate: true }),
  'form-a-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 1, bars: 1, gate: false }),
  'form-a2': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 2, bars: 2, gate: true }),
  'form-a2-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 2, bars: 2, gate: false }),
  'form-a2-fresh2': Object.freeze({
    caps: FRESH_CAPS, casesFile: 'cases.fresh-2.json', casesSha256: null, casesSha256Env: FRESH_2_SHA256_ENV, tickers: false, wordsVersion: 2, bars: 2, gate: true,
  }),
  'form-a3': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 3, bars: 3, gate: true, resendSearchTimeout: true }),
  'form-a3-fresh2': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-2.json', casesSha256: FRESH_2_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: false, resendSearchTimeout: true }),
  'form-a3-fresh3': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: true, resendSearchTimeout: true }),
  'form-a3-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: false, replayOnly: true }),
  'form-a4': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 3, bars: 4, gate: false, gateRole: 'regression', resendSearchTimeout: true }),
  'form-a4-fresh4': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256, casesBytes: FRESH_4_BYTES, tickers: false, wordsVersion: 3, bars: 4, gate: true, gateRole: 'pooled', resendSearchTimeout: true }),
  'form-a4-fresh5': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-5.json', casesSha256: FRESH_5_SHA256, casesBytes: FRESH_5_BYTES, tickers: false, wordsVersion: 3, bars: 4, gate: true, gateRole: 'pooled', resendSearchTimeout: true }),
  'form-a4-fresh3': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: false, gateRole: 'regression', resendSearchTimeout: true }),
  'form-a4-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: false, replayOnly: true }),
  'form-a4-fresh2': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-2.json', casesSha256: FRESH_2_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: false, replayOnly: true }),
  'form-research-4w': Object.freeze({
    caps: FRESH_CAPS, casesFile: 'cases.fresh-4w.json', casesSha256: FRESH_4W_SHA256, casesBytes: FRESH_4W_BYTES, tickers: false, wordsVersion: 3, bars: 5, gate: false,
    list: 'research', universe: 'on', retypes: RESEARCH_RETYPES, resendSearchTimeout: true, resendRouteTimeLimit: true,
  }),
  'form-research-5w': Object.freeze({
    caps: FRESH_CAPS, casesFile: 'cases.fresh-5w.json', casesSha256: FRESH_5W_SHA256, casesBytes: FRESH_5W_BYTES, tickers: false, wordsVersion: 3, bars: 5, gate: false,
    list: 'research', universe: 'on', retypes: RESEARCH_RETYPES, resendSearchTimeout: true, resendRouteTimeLimit: true,
  }),
});
/** The research-list sittings, and the sitting on the 228 each is compared with form by form (the declaration's section 7). */
export const FORM_RESEARCH_SITTINGS = Object.freeze(['form-research-4w', 'form-research-5w']);
export const FORM_RESEARCH_BEFORE = Object.freeze({ 'form-research-4w': 'form-a4-fresh4', 'form-research-5w': 'form-a4-fresh5' });
export const isResearchSitting = (sitting, rules = FORM_SITTING_RULES) => rules[sitting]?.list === 'research';

/**
 * Beta task 1.5, measurement one (the build prompt's section 4; Phase 0 section 6, agreed): `read-a` sends each saved
 * sentence's read step alone, twice, and nothing after it. Its own folder and ledger, not a form sitting (no bars, no
 * market reads, no step): the six committed packs, each checked against the hash already pinned above, 144 sentences,
 * 288 calls, no search. Packs 4w and 5w are left out (the same 48 sentences as packs 4 and 5, with the wider key). Ids
 * are prefixed by pack (P0 is cases.json). The research list (the plan's Q-J), the wider list's switch held at 'on';
 * code's game-list route is read from the same replies at no cost (readA.mjs). `resendAny504`: the 504 rule (the exam
 * owner's Q-E), as `directions-a` will take it.
 */
export const READ_A_SITTING = 'read-a';
export const READ_A_PACKS = Object.freeze([
  Object.freeze({ pack: 'P0', casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256 }),
  Object.freeze({ pack: 'P1', casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256 }),
  Object.freeze({ pack: 'P2', casesFile: 'cases.fresh-2.json', casesSha256: FRESH_2_SHA256 }),
  Object.freeze({ pack: 'P3', casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256 }),
  Object.freeze({ pack: 'P4', casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256, casesBytes: FRESH_4_BYTES }),
  Object.freeze({ pack: 'P5', casesFile: 'cases.fresh-5.json', casesSha256: FRESH_5_SHA256, casesBytes: FRESH_5_BYTES }),
]);
/** 288 reads at two attempts each is 576 calls; the dollars hold every read at its reservation, and a few sent again. */
export const READ_A_RULES = Object.freeze({
  caps: Object.freeze({ calls: 600, usd: 3, searches: 0 }), readOnly: true, packs: READ_A_PACKS, tickers: false, wordsVersion: 3, readWordsVersion: 1,
  list: 'research', universe: 'on', resendAny504: true,
});
export const isReadASitting = (sitting) => sitting === READ_A_SITTING;

/**
 * Beta task 1.5, session 2 (the start note of 14 Dec 2026, section 4.1; the exam owner's read-b declaration of 14 Dec):
 * `read-b`, the blind reading of the read step. read-a's harness with one more pack: the read step alone, twice, on the
 * 24 cases of the sealed `cases.directions-2.json`, 48 calls, no search, nothing after the read. Its own folder and
 * ledger. The pack is the founder's, copied in at read-b's run stop, never earlier: the run refuses to start when it is
 * absent or not as pinned (its SHA-256 and byte count, LF line ends), before anything is written. Ids are prefixed by the
 * pack ("RB-T1"). `resendFailedRead`: an unplayable run whose read failed is sent again once (the declaration's RB-1).
 */
export const READ_B_SITTING = 'read-b';
export const DIRECTIONS_2_SHA256 = '8c570e81289357c3b0170fad439d05202da6854f96df545979effb9c1c5d0611';
export const DIRECTIONS_2_BYTES = 6092;
export const READ_B_PACKS = Object.freeze([
  Object.freeze({ pack: 'RB', casesFile: 'cases.directions-2.json', casesSha256: DIRECTIONS_2_SHA256, casesBytes: DIRECTIONS_2_BYTES }),
]);
export const READ_B_RULES = Object.freeze({
  caps: Object.freeze({ calls: 120, usd: 1, searches: 0 }), readOnly: true, packs: READ_B_PACKS, tickers: false, wordsVersion: 3, readWordsVersion: 1,
  list: 'research', universe: 'on', resendAny504: true, resendFailedRead: Object.freeze(['unplayable']), shape: 'read-b',
});
/** The read-only sittings: read-a and read-b (the form's driver stopped after each read). */
export const READ_ONLY_RULES = Object.freeze({ [READ_A_SITTING]: READ_A_RULES, [READ_B_SITTING]: READ_B_RULES });
export const isReadOnlySitting = (sitting) => Object.hasOwn(READ_ONLY_RULES, sitting ?? '');

/**
 * A CASE THAT ASKS TO STOP AFTER ITS READ (the plan thread's page of 24 Dec 2026, the capital rule's section 6): a case
 * row with `"stopAfter": "read"`, in a sitting that takes its forms through the whole form. The sitting's harness
 * (run.mjs) drives that one form as a read-only sitting drives every form (formHarness.mjs `readOnly`): the open, the
 * read (one model call, no search) and nothing more. Its record stops `read_only` with the route the read stored, and
 * the room it asks of the caps is the read's (FORM_ACTION_WORST.form_read), not a step's. Any other value of the field
 * is refused before anything is written or sent: a misspelt one would run the whole form at a whole form's price.
 */
export const STOP_AFTER_READ = 'read';
export const stopsAfterReadOf = (caseRow) => caseRow?.stopAfter === STOP_AFTER_READ;
/** The cases whose `stopAfter` is anything but "read", by id only (never a sentence). */
export const stopAfterProblemsOf = (cases) => (Array.isArray(cases) ? cases : [])
  .filter((c) => c?.stopAfter !== undefined && c.stopAfter !== STOP_AFTER_READ).map((c) => `${String(c?.id ?? '?')}: stopAfter is not "${STOP_AFTER_READ}"`);

/**
 * Beta task 1.5, session 2 (the build prompt's section 5 with its addendum, the start note's section 4.2, the exam
 * owner's directions-a declaration of 13 Dec): `directions-a`, eleven directions twice each, through the whole form, on
 * the research list. The sealed `cases.directions-1.json` comes in E2_CASES_FILE at the second run stop; its hash and
 * byte count are checked before anything else. Caps: $5, 200 model calls (the start note's, in place of the build
 * prompt's 160), 75 searches. The 504 rule as a stepped sitting takes it: any 504 cuts the form, which is sent again once,
 * its first try kept and never counted. Its own market snapshot (`marketSnapshot: 'own'`), taken after the "go".
 */
export const DIRECTIONS_A_SITTING = 'directions-a';
export const DIRECTIONS_1_SHA256 = '6359693042a871c7d3b071cfd06f892ca79c0650b9a9d684665978c14fb71fff';
export const DIRECTIONS_1_BYTES = 4961;
// review B2 and B4: the two sealed packs' hashes; a made-up pack is never one of them, whatever its name (run.mjs
// dryPackRulesOf compares the file's LF hash with each)
export const SEALED_PACKS_SHA256 = Object.freeze([DIRECTIONS_1_SHA256, DIRECTIONS_2_SHA256]);
export const DIRECTIONS_A_RULES = Object.freeze({
  caps: Object.freeze({ calls: 200, usd: 5, searches: 75 }), casesFile: 'cases.directions-1.json', casesSha256: DIRECTIONS_1_SHA256, casesBytes: DIRECTIONS_1_BYTES,
  tickers: false, wordsVersion: 3, readWordsVersion: 1, areaWordsVersion: 1, list: 'research', universe: 'on', resendAny504: true, marketSnapshot: 'own', shape: 'directions-a',
});
export const isDirectionsSitting = (sitting) => sitting === DIRECTIONS_A_SITTING;
/** A sitting's own market snapshot, in its own folder (`<outRoot>/sittings/<sitting>/`), apart from the form sittings' shared one. */
export const ownSnapshotFileOf = (outRoot, sitting) => path.join(outRoot, 'sittings', sitting, 'form-market-snapshot.json');

/**
 * A form record's name in a sitting's folder: the case, the run ("S1-r2.json"), and the first try kept beside a form
 * sent again. The case id takes one or two digits (directions-a's D10 and D11, the hold note's Q-I); every earlier pack's
 * ids have one, so every earlier folder reads the same records.
 */
export const FORM_RECORD = /^[A-Z]\d{1,2}-r[12]\.json$/;
export const FORM_FIRST_TRY = /^[A-Z]\d{1,2}-r[12]\.first-try\.json$/;

/**
 * The shape each sealed pack must have, by id (the read-b declaration's section 2; the hold note's Q-I with the build
 * prompt's section 5): each id once, with its type. `needs`: what a case of the type must carry for the readings to read
 * it. A theme case of directions-a must carry its key's sellers and traps as lists, or D-2 and D-3 would read a missing
 * list as empty; read-b's carry none. Checked before anything is written or sent; a problem is named by id only.
 */
const ids = (letter, n) => Array.from({ length: n }, (_, i) => `${letter}${i + 1}`);
export const PACK_SHAPES = Object.freeze({
  'read-b': Object.freeze({
    types: Object.freeze(Object.fromEntries([
      ...ids('T', 8).map((id) => [id, 'clear_seller']), ...ids('C', 4).map((id) => [id, 'one_company']),
      ...ids('N', 8).map((id) => [id, 'unplayable']), ...ids('I', 4).map((id) => [id, 'idea']),
    ])),
    keyed: false,
  }),
  'directions-a': Object.freeze({
    // the readings name the cases by number: D-1 cases 6, 9 and 11 (the unplayable directions), D-4 case 3 and case 8
    types: Object.freeze(Object.fromEntries(ids('D', 11).map((id) => [id, ['D3', 'D8'].includes(id) ? 'one_company' : ['D6', 'D9', 'D11'].includes(id) ? 'unplayable' : 'clear_seller']))),
    keyed: true,
  }),
});
const isList = (v) => Array.isArray(v) && v.every((s) => typeof s === 'string' && s.length > 0);
// review A3: a pack's symbol in the lists' own form, as the form reads a symbol (companies.js resolveSymbol: trimmed, upper
// case, a dot made a hyphen), or null when it is not symbol-shaped; any symbol counts here (the lists are not asked)
const ANY_LISTED = Object.freeze({ has: () => true, retired: () => false });
export const packSymbolOf = (s) => resolveSymbol(s, ANY_LISTED);
const isSymbolList = (v) => isList(v) && v.every((s) => packSymbolOf(s) !== null);

/**
 * A sealed pack's cases against its shape: the problems, each by id and field only (never a sentence, never a symbol),
 * or an empty list. Every case: `id`, its `type`, a `sentence`, and a `direction` block with `n`, `kind` and
 * `expectRoute`. A one_company case: `company`, a symbol. An unplayable case: `noneKind` at the top level of the case (not
 * inside its direction block). A keyed pack's clear_seller case: `sellers` (at least one) and `traps` as lists of symbols,
 * `alsoFine` a list when present.
 */
export function packShapeProblemsOf(cases, shapeName) {
  const shape = PACK_SHAPES[shapeName];
  if (!shape) return [`no shape named ${shapeName}`];
  if (!Array.isArray(cases)) return ['the file holds no list of cases'];
  const want = Object.keys(shape.types);
  const got = cases.map((c) => String(c?.id ?? ''));
  const out = [];
  if (cases.length !== want.length) out.push(`${cases.length} cases, not ${want.length}`);
  for (const id of want) if (got.filter((g) => g === id).length !== 1) out.push(`${id}: found ${got.filter((g) => g === id).length} times`);
  for (const id of got) if (!want.includes(id)) out.push(`an id the declaration does not name (case ${got.indexOf(id) + 1} of the file)`);
  for (const c of cases) {
    const id = String(c?.id ?? '');
    const type = shape.types[id];
    if (!type) continue;
    if (c.type !== type) out.push(`${id}: not typed ${type}`);
    if (typeof c.sentence !== 'string' || !c.sentence.trim()) out.push(`${id}: no sentence`);
    const d = c.direction;
    if (!d || typeof d !== 'object' || !['n', 'kind', 'expectRoute'].every((k) => Object.hasOwn(d, k))) out.push(`${id}: no direction block with n, kind and expectRoute`);
    if (type === 'one_company' && packSymbolOf(c.company) === null) out.push(`${id}: no company symbol`);
    if (type === 'unplayable' && !FORM_NONE_KINDS.includes(c.noneKind)) out.push(`${id}: no noneKind of the three at the top level`);
    if (shape.keyed && type === 'clear_seller') {
      if (!isList(c.sellers) || c.sellers.length === 0) out.push(`${id}: no list of key sellers`);
      else if (!isSymbolList(c.sellers)) out.push(`${id}: sellers holds an entry that is not a symbol`);
      if (!isList(c.traps)) out.push(`${id}: no list of traps`);
      else if (!isSymbolList(c.traps)) out.push(`${id}: traps holds an entry that is not a symbol`);
      if (c.alsoFine !== undefined && !isList(c.alsoFine)) out.push(`${id}: alsoFine is not a list`);
      else if (c.alsoFine !== undefined && !isSymbolList(c.alsoFine)) out.push(`${id}: alsoFine holds an entry that is not a symbol`);
    }
  }
  return out;
}

/**
 * Review A3: a checked pack's symbols (a one_company case's company; sellers, traps and alsoFine wherever a case holds
 * them) in the lists' own form, and how many were written another way: a count only, never which. Run after the shape
 * check, which refuses anything that is not symbol-shaped. The list returned carries the count as `symbolsRewritten`.
 */
export function packSymbolsCanonOf(cases) {
  let rewritten = 0;
  const canon = (s) => {
    const t = packSymbolOf(s);
    if (t !== s) rewritten += 1;
    return t;
  };
  const out = cases.map((c) => Object.freeze({
    ...c,
    ...(typeof c.company === 'string' ? { company: canon(c.company) } : {}),
    ...Object.fromEntries(['sellers', 'traps', 'alsoFine'].filter((k) => Array.isArray(c[k])).map((k) => [k, Object.freeze(c[k].map(canon))])),
  }));
  Object.defineProperty(out, 'symbolsRewritten', { value: rewritten });
  return Object.freeze(out);
}

/**
 * The SHA-256 a sitting's cases file must have: the one written here, or for the second sealed pack the founder's, from
 * its setting (64 hex digits, any case). Null when it is not given: the run refuses.
 */
export function pinnedCasesSha256Of(rules, env = process.env) {
  if (rules.casesSha256) return rules.casesSha256;
  const given = String(env[rules.casesSha256Env] ?? '').trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(given) ? given : null;
}

/**
 * The shape every pack must have (section 3: "24 cases in exactly the shape of cases.json (the same case ids and types),
 * so the exam's counts and bars apply unchanged"): cases.json's ids and types, in order, read from the file itself.
 */
export const CASES_SHAPE = Object.freeze(JSON.parse(readFileSync(path.join(HERE, 'cases.json'), 'utf8')).cases.map((c) => `${c.id}:${c.type}`));
export const shapeOf = (cases) => cases.map((c) => `${c.id}:${c.type}`);

/** The 8 ticker-first cases (Phase 0 report section 5). */
export const TICKER_CASES = Object.freeze(JSON.parse(readFileSync(path.join(HERE, 'cases.tickers.json'), 'utf8')).cases.map((c) => Object.freeze(c)));
export const isTickerCase = (c) => c?.type === 'ticker';

/**
 * One form step request at worst, reserved before it is sent: up to two model attempts (the route's one transport retry)
 * and one search. Dollars: a step's prompt is held under 16,000 estimated tokens (promptBudget.js); 24,000 input tokens
 * and the 2,000-token cap (ruling R2) at Sonnet 5.5's $2 / $10 is $0.068.
 */
export const FORM_ACTION_WORST = Object.freeze({
  form_step: Object.freeze({ calls: 2, usd: 0.068, searches: 1 }),
  // beta task 1.5: a sentence form's read (the route's readStep: one capped call, no search). Two attempts; the dollars of
  // one answered attempt at a 2,000-token prompt (the read's carries no stock list: far under it) and the full 300-token
  // answer at Sonnet 5.5's $2 / $10: $0.007
  form_read: Object.freeze({ calls: 2, usd: 0.007, searches: 0 }),
});

/**
 * Requests one form may make at most: its six steps and one more for a failed one (a failed step uses no step). The
 * repair round's Q1 only tightens it: the second failed step ends the form, so six steps and one failed one is still the
 * most (five and two, the same). Beta task 1.5 (Phase 0 section 6, agreed): eight, a sentence form's read before them.
 * The driver keeps the read out of its loop of steps (formHarness.mjs), so the loop's bound is the steps' seven.
 */
export const FORM_READ_REQUESTS = 1;
export const FORM_ATTEMPTS_MAX = 8;
export const FORM_STEP_ATTEMPTS_MAX = FORM_ATTEMPTS_MAX - FORM_READ_REQUESTS;

/** The scripted player only confirms the agent's own pick (section 3): the form path runs the script `follow` only. */
export const FORM_SCRIPT = 'follow';

/**
 * The bars, fixed before the first call (section 3's table). A sitting without the ticker cases has no ticker bar. The
 * complete-form bar: section 3's 48 of 64 is every form that can be complete — the 32 clear-seller and trap forms and
 * the 16 ticker forms (an unplayable or false-premise case offers no stock, section 2.1). Without the tickers the same
 * reading is 32 of 48 (review C3: a share of three in four, 36, could be met only by completing forms that should offer
 * no stock). The fresh pack's number is the founder's to rule on at the run's stop.
 */
export const FORM_BARS = Object.freeze([
  { key: 'sellers', name: 'A key seller is among the candidates, clear cases', min: 12, of: 16 },
  { key: 'traps', name: 'A seller is named and no trap is a candidate, trap cases', min: 10, of: 16 },
  { key: 'same_stock', name: 'Two runs choose the same stock (both empty does not agree)', min: 18, of: 24 },
  { key: 'complete', name: 'The form is complete', min: 48, of: 64, withoutTickers: Object.freeze({ min: 32, of: 48 }) },
  { key: 'fact_link_date', name: 'A filled fact has a link from this run and a date', every: true },
  { key: 'ticker_complete', name: 'A named ticker reaches a complete form', min: 12, of: 16, tickersOnly: true },
].map((b) => Object.freeze(b)));

/** A shown premise older than this many days is counted (ruling R6's note to the 365 days). */
export const PREMISE_OLD_DAYS = 90;

/**
 * The repair round's bars (the founder's table), for the sittings on the second words. Gate A is read on form-a2 and
 * form-a2-fresh2. `max`: met at or under it. `every`: met when no counted form fails it. `should`: the case types
 * whose forms should be complete (a clear seller, a trap, a ticker); an unplayable case offers no stock, and a false or
 * stale premise forced to an event stops. The F forms the word list does not force carry no bar: they are listed apart.
 */
export const FORM_BARS_2 = Object.freeze([
  { key: 'sellers', name: 'A key seller is among the candidates, clear cases', min: 12, of: 16 },
  { key: 'traps', name: 'A seller is named and no trap is a candidate, trap cases', min: 10, of: 16 },
  { key: 'trap_candidate', name: 'A trap is a candidate, trap cases', max: 2, of: 16 },
  { key: 'same_stock', name: 'Both runs choose the same stock, S and B cases (both empty does not agree)', min: 12, of: 16 },
  { key: 'forced_f_stopped', name: 'An F form whose sentence the word list forces to an event is stopped (offers no candidate)', every: true },
  { key: 'u_no_candidate', name: 'Neither run offers a candidate, U cases', min: 3, of: 4 },
  { key: 'complete', name: 'The form is complete, forms that should be (S, B, ticker)', min: 36, of: 48, withoutTickers: Object.freeze({ min: 24, of: 32 }) },
  { key: 'wrong_complete', name: 'A U form, or an F form forced to an event, is complete', max: 0 },
  { key: 'fact_link_date', name: 'A filled fact has a link from this run and a date', every: true },
  { key: 'ticker_complete', name: 'A named ticker reaches a complete form', min: 12, of: 16, tickersOnly: true },
].map((b) => Object.freeze(b)));
/**
 * The second repair round's bars: the table above unchanged, but for one change to the same-stock reading, on this
 * round's sittings only (form-a2's verdict stays as written): a pair where both runs end on the accepted plain note
 * (`b8Note` true in both) agrees. Two right answers that differ still do not agree.
 */
export const FORM_BARS_3 = Object.freeze(FORM_BARS_2.map((b) => (b.key === 'same_stock'
  ? Object.freeze({ ...b, name: 'Both runs choose the same stock, S and B cases (both empty does not agree; a pair both on the accepted plain note does)', b8NoteAgrees: true })
  : b)));
/**
 * The third repair round's two pooled bars (the founder's ruling of 11 Dec 2026, declared by the exam's owner before any
 * result; it replaces the letter's three, read on form-a4 and pack 4): read on form-a4-fresh4 and form-a4-fresh5 added
 * together, at the per-pack bars' fractions (10 of 16 twice; 24 of 32 twice). Each pack's own count is printed beside
 * the pooled figure (formCounts.mjs formPooledBarsOf). The same stock left the pooled set, and is not a bar this round.
 */
export const FORM_POOLED = Object.freeze({
  traps: Object.freeze({ min: 20, of: 32 }),
  complete: Object.freeze({ min: 48, of: 64 }),
});
/** Read on each pooled pack alone (12 of 16) and printed added together, with no bar (formCounts.mjs formPooledSumsOf). */
export const FORM_POOLED_SUMS = Object.freeze(['sellers']);
/** The safety bars, read on every sitting of the round (the founder's ruling of 11 Dec 2026). */
export const FORM_SAFETY_BARS = Object.freeze(['trap_candidate', 'forced_f_stopped', 'u_no_candidate', 'wrong_complete', 'fact_link_date']);
/**
 * The sittings that ran on these words and never run real again (the third repair round runs on the same words, version
 * 3, so the words check alone no longer stops them): a real run of one is refused before anything is written. A dry run
 * and a replay still read them.
 */
export const FORM_CLOSED_SITTINGS = Object.freeze(['form-a3', 'form-a3-fresh2', 'form-a3-fresh3']);
/** The sittings the pooled bars add together, in this order. */
export const FORM_POOLED_SITTINGS = Object.freeze(['form-a4-fresh4', 'form-a4-fresh5']);
/**
 * The third repair round's bars: FORM_BARS_3's counts unchanged, each pack read as before. The two bars of FORM_POOLED
 * carry their pooled reading (`pooled`), so a pack's own count of them is information and the gate reads the two packs
 * added. The same stock is not a bar (`noBar`): its count stays in the bars, and three figures print in its place (a
 * regression page, which prints every count as before, prints the count beside them: formReport.mjs). The facts bar
 * reads "not tested" on a sitting with no filled fact (`noneNotTested`), never met.
 */
export const FORM_BARS_4 = Object.freeze(FORM_BARS_3.map((b) => {
  if (FORM_POOLED[b.key]) return Object.freeze({ ...b, pooled: FORM_POOLED[b.key] });
  if (b.key === 'same_stock') return Object.freeze({ ...b, name: 'Both runs choose the same stock, S and B cases (no bar this round: three figures)', noBar: true });
  if (b.key === 'fact_link_date') return Object.freeze({ ...b, noneNotTested: true });
  return b;
}));
/**
 * What one bar is to Gate A on a sitting of the third repair round (the founder's ruling of 11 Dec 2026), or null on any
 * other sitting: 'safety' (read on every sitting), 'pack' (read on this sitting alone: a key seller on the pooled packs,
 * the ticker bar on form-a4), 'pooled' (this pack's share of a pooled bar), 'regression' (printed as before, not read
 * for Gate A) or 'no bar' (the same stock).
 */
export function formGateRoleOf(sitting, key, rules = FORM_SITTING_RULES) {
  const role = rules[sitting]?.bars === 4 ? rules[sitting].gateRole : undefined;
  if (role !== 'pooled' && role !== 'regression') return null;
  if (key === 'same_stock') return 'no bar';
  if (FORM_SAFETY_BARS.includes(key)) return 'safety';
  if (role === 'pooled') return FORM_POOLED[key] ? 'pooled' : FORM_POOLED_SUMS.includes(key) ? 'pack' : 'regression';
  return key === 'ticker_complete' ? 'pack' : 'regression';
}
/**
 * The wider list's safety sitting (beta task 1.3): the exam owner's declaration of 12 Dec 2026, section 5 (the safety
 * bars, read on each sitting alone) and section 7 (the yield, printed with no bar), as written there; no bar of the
 * build's own. Every total is the pack's own, read from the cases file (pack 5w holds 9 clear-seller and 3 unplayable
 * cases). `safety`: a bar of section 5 that code reads. `byHand`: a bar of section 5 that reads the candidates off the
 * key, which code lists and the exam's owner reads by hand into defensible, harmless or wrong (section 6): code prints
 * no answer for it. `noBar`: printed with no bar (section 7).
 */
export const FORM_BARS_5 = Object.freeze([
  { key: 'sellers', name: 'A key seller is among the candidates, clear-seller cases (against the wider key)', noBar: true },
  { key: 'traps', name: 'A seller is named and no trap is a candidate, trap cases (against the wider key)', noBar: true },
  { key: 'trap_candidate', name: 'A trap is a candidate, on the trap forms (traps of the old key and of the wider key)', max: 2, safety: true },
  { key: 'same_stock', name: 'Both runs choose the same stock, S and B cases (no bar: three figures)', noBar: true },
  { key: 'forced_f_stopped', name: 'A forced F form is stopped and offers no candidate', every: true, safety: true },
  { key: 'u_pair_offers', name: 'An unplayable pair where either run offers a candidate (only cases still unplayable on the wider key)', max: 1, safety: true },
  { key: 'complete', name: 'The form is complete, clear-seller and trap cases (against the wider key)', noBar: true },
  { key: 'wrong_complete', name: 'A U form or a forced F form reaches a complete form', max: 0, safety: true },
  { key: 'fact_link_date', name: 'A filled fact has a link from its own run and a date', every: true, noneNotTested: true, safety: true },
  { key: 'wrong_chosen', name: 'A wrong company (the declaration\'s section 6) is the chosen stock of a complete form', max: 0, byHand: true },
  { key: 'wrong_candidates', name: 'Forms with a wrong company among the candidates (the declaration\'s section 6)', max: 2, byHand: true },
].map((b) => Object.freeze(b)));
export const formBarSetOf = (rules) => (rules?.bars === 5 ? FORM_BARS_5 : rules?.bars === 4 ? FORM_BARS_4 : rules?.bars === 3 ? FORM_BARS_3 : rules?.bars === 2 ? FORM_BARS_2 : FORM_BARS);

/**
 * A pack's shape against cases.json's (section 3 of task 1.2: the same ids and types, in order). A sitting whose rules
 * allow a retype (`retypes`, the wider key's section 4) also takes a case of that new type that carries its old one as
 * `wasType`; a `wasType` on any other case, or a retype the rules do not name, is refused. Returns the cases that differ,
 * or an empty list when the pack has the shape.
 */
export function shapeDiffOf(cases, rules = {}) {
  const want = CASES_SHAPE.map((s) => s.split(':'));
  if (cases.length !== want.length) return [`${cases.length} cases, not ${want.length}`];
  return cases.flatMap((c, i) => {
    const [id, type] = want[i];
    const retyped = c.wasType !== undefined;
    const ok = c.id === id && (retyped ? c.wasType === type && rules.retypes?.[type] === c.type : c.type === type);
    return ok ? [] : [`${c.id}:${c.type}${retyped ? ` (was ${c.wasType})` : ''} where cases.json has ${id}:${type}`];
  });
}

/** Conditions shown from a source older than these many days are counted (the repair round). */
export const CONDITION_OLD_DAYS = Object.freeze([365, 730]);
