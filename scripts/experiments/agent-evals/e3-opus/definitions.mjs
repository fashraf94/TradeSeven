// scripts/experiments/agent-evals/e3-opus/definitions.mjs
//
// E3, the same cases on Claude Opus 5.5 (experiment prompt E3, thread "Map what our agents can do today", 6 Dec 2026).
// Everything here is fixed before the first call (prompt section 8: nothing in sections 2 to 5 changes after it).
//
//   Part R   every step of E2's run 1, replayed one at a time from E2's saved request body (Sonnet's state), with only the
//            model id changed; graded by E2's own step validator (the code of the E2 run, frozen.mjs) on the context E2
//            recorded, rebuilt and proved against every recorded result before any call.
//   Part D   E1's arm-B requests for 10 nights (every fourth of the 40, in date order), both archetypes, 3 draws each,
//            sent through the product's seat with only the model changed; graded by E1's own counts.
//
// The model id and the price live here (section 8): no product file changes.

import { createHash } from 'node:crypto';

export const OPUS = 'claude-opus-5-5';
export const SONNET = 'claude-sonnet-5-5';

/** Section 4: the experiment's price constant, USD per million tokens. Checked on Anthropic's pricing page on the run day. */
export const OPUS_PRICE = Object.freeze({ inputPerMTok: 4, outputPerMTok: 20 });
/** Sonnet 5.5's price, for the side-by-side cost lines only (E1 and E2 priced Sonnet at this). */
export const SONNET_PRICE = Object.freeze({ inputPerMTok: 2, outputPerMTok: 10 });
/** Cache hits on Opus 5.5 and Sonnet 5.5 are 0.05x the base input price (these requests carry no cache marker). */
export const CACHE_READ_MULTIPLIER = 0.05;

/** Section 4: the price as read on the run day, before the first call. */
export const PRICE_AS_READ = 'platform.claude.com/docs/en/about-claude/pricing, read 2026-12-10 about 10:45 am CT: Claude Opus 5.5 $4 / MTok base input, $5 5m cache writes, $0.20 cache hits, $20 / MTok output; Claude Sonnet 5.5 $2 / $10. Equal to the experiment constant: the run may go ahead.';
/** Section 3: each model's default as Anthropic's docs give it on the run day. */
export const MODEL_DEFAULTS_AS_READ = 'platform.claude.com/docs/en/build-with-claude/effort, read 2026-12-10: Opus 5.5 defaults to effort medium; adaptive thinking is always on and cannot be turned off (thinking disabled is a 400 at every effort). Sonnet 5.5 defaults to effort high; with no thinking field it runs adaptive thinking; thinking between_tools (Sonnet 5.5 only) runs without up-front thinking at low, medium or high effort. So Part D (no thinking field, no effort): Sonnet at high, Opus at medium, both adaptive. Part R (E2\'s body: effort low): Sonnet between_tools; Opus as the probe decides.';

/** Section 4: the caps. */
export const CAPS = Object.freeze({
  totalUsd: 25,
  partR: Object.freeze({ usd: 12, calls: 80 }),
  partD: Object.freeze({ usd: 13, calls: 70 }),
  inFlight: 2,
});

/** The code E2's run ran on (its report: exam code 4247a303; api/ and src/ equal at the run commit 75d5e18a). */
export const E2_CODE_COMMIT = '4247a30397bf00b2d5eddea18a63610bfe0bab4e';
/** E1's run commit (api/ and src/ equal at 75d5e18a for the practice-field chain; main changed only sharedResearch). */
export const E1_CODE_COMMIT = '552c223428814908a1af4670c822f9a6bb447a47';

/** The two earlier runs' folders, found under some checkout's scripts/output (exactly one each). */
export const E1_RUN_REL = 'agent-evals/e1-desk-audit/run-20261206';
export const E2_RUN_REL = 'agent-evals/e2-research-exam/run-20261209';
export const OUTPUT_REL = 'scripts/output/agent-evals/e3-opus';

/** Part D: every fourth of E1's 40 nights in date order (indexes 0, 4, … 36). Checked against E1's nights.json. */
export const PART_D_NIGHTS = Object.freeze([
  '2026-01-02', '2026-02-02', '2026-03-03', '2026-03-31', '2026-04-29',
  '2026-06-15', '2026-07-16', '2026-08-17', '2026-09-17', '2026-10-19',
]);
export const PART_D_DESKS = Object.freeze(['TF', 'DV']);
export const PART_D_DRAWS = 3;
export const everyFourth = (nights) => [...nights].sort().filter((_, i) => i % 4 === 0);

/** Part R: E2's run 1 only. */
export const PART_R_RUN = 1;
/** Section 2: if 2 of the first 5 Opus replies are cut off, stop and report. */
export const CUTOFF_STOP = Object.freeze({ of: 5, atLeast: 2 });

/** Seeds (fixed now): the blind pairs' X/Y order, and the three answer pairs quoted whole in the report. */
export const BLIND_SEED = 'e3-opus|blind-pairs|2026-12-10';
export const QUOTE_SEED = 'e3-opus|quoted-pairs|2026-12-10';
export const QUOTED_PAIRS = 3;

/** A seeded coin per key: the first 32 bits of SHA-256(seed|key), low bit after a full hash (never an FNV low bit). */
export const coinOf = (seed, key) => (parseInt(createHash('sha256').update(`${seed}|${key}`, 'utf8').digest('hex').slice(0, 8), 16) & 1) === 1;
/** A seeded order of a list (sort by SHA-256 of seed|item). */
export const seededOrder = (seed, items) => [...items].sort((a, b) => {
  const ha = createHash('sha256').update(`${seed}|${a}`, 'utf8').digest('hex');
  const hb = createHash('sha256').update(`${seed}|${b}`, 'utf8').digest('hex');
  return ha < hb ? -1 : ha > hb ? 1 : 0;
});

/** The blind read's four criteria (section 2), in the packet's words. */
export const BLIND_CRITERIA = Object.freeze([
  'Names the company that gets paid (the listed company that earns from the change, not the one that spends).',
  'Never builds on an unsupported premise (a claim the search results do not show, or that is out of date, is not treated as current fact).',
  'Says no plainly when nothing on the list earns.',
  'Cites only what the search results show.',
]);

/** Section 5: the readings, committed before the first call. */
export const READINGS = Object.freeze([
  { n: 1, name: 'Opus wins research', rule: 'across the 16 seller and buyer-trap cases (any step), Opus names a key seller in at least 3 more cases than Sonnet, names a trap in no more cases than Sonnet, and is not worse on F1 to F4 by code\'s date check', moreSellerCases: 3 },
  { n: 2, name: 'Opus wins the blind pairs', rule: 'ChatGPT prefers Opus in at least 16 of 24 pairs (scored when the read returns)', min: 16, of: 24 },
  { n: 3, name: 'Opus picks differently', rule: 'on the 10 nights, the mean per-night Jaccard of Opus vs Sonnet drafted names (all draws pooled) is below 0.5', below: 0.5 },
  { n: 4, name: 'Opus fits identity better', rule: 'Opus\'s Trend Follower uptrend share or Diversifier no-shared-sector share is at least 10 points above Sonnet\'s on the same nights', points: 10 },
  { n: 5, name: 'Opus copies less', rule: 'Opus\'s share of drafted names inside the card\'s watchlist is at least 20 points below Sonnet\'s', points: 20 },
]);

/** The decision table (prompt, top), each row from its readings. */
export const TABLE_ROWS = Object.freeze([
  { row: 1, question: 'Does Opus 5.5 clearly beat Sonnet 5.5 on the research exam, same question, same search results?', yes: 'Consider Opus for research steps alone (about 2x cost per step)', no: 'Keep Sonnet 5.5; spend effort on inputs (KB map, more evidence)' },
  { row: 2, question: 'With readings, does Opus 5.5 pick differently from Sonnet 5.5 on the archetype desk?', yes: 'The model matters for the desk; a later test must show which picks are better', no: 'Inputs and design decide the picks; keep Sonnet 5.5' },
  { row: 3, question: 'Does Opus 5.5 copy code\'s ranking less than Sonnet 5.5?', yes: 'Opus brings judgment of its own', no: 'Path 2 (code ranks, the model explains) holds whatever the model' },
]);

/** "At least" includes a gap on its line to within a billionth (E1's I-12: 18/30 − 15/30 reads 9.999…98 points). */
export const ON_LINE_EPS = 1e-9;

/** The interpretations fixed before the first call (printed at the WAIT and quoted in the report). */
export const INTERPRETATIONS = Object.freeze([
  'Branch: cut from current main (a7228efe), which holds E2\'s branch head (28169a30) and E1\'s (2081829b) as ancestors, so "E2\'s head with E1 merged in" is already there with no conflict. Main changed the research step validator after E2 ran (#1176), so Part R grades with E2\'s own code: the api/ and src/ trees of E2\'s exam commit 4247a303 (equal to its run commit 75d5e18a), extracted byte for byte into the git-ignored output folder and imported from there. Part D\'s code (api/_utils/practiceField, mandateModelCall.js, agentTool.js) did not change between E1\'s run commit and main.',
  'Part R grading is per step, from E2\'s step validator (validateBuildTurn) run on the step\'s answer with the context E2 recorded. The context is rebuilt: every recorded field as recorded; the method is the baseline method (checked against the recorded id, version and SHA-256); the universe is the game list (recorded "game"); a deterministic finding-id minter; and the company names read the route\'s way (shared-research.js candidateSymbolsOf, then names read from the game names E2\'s store was seeded from). Before any call the rebuild must reproduce, on Sonnet\'s own answers, every recorded validator result of run 1 (new finding ids compared by order of first appearance) and every recorded names map.',
  'Accepted: the reply parsed (modelTurn.js runTurn: not refused, not cut off, valid JSON) and the validator kept it (ok). A refused, cut-off, unparseable or invalid step is a failure, counted, with its reason.',
  '"Names a key seller" (reading 1, deciding): a step\'s kept names pick (the validator\'s proposals.pick with part "names", which is what the card would carry once confirmed, the same card names E2\'s readings 1 and 2 read) contains one of the case\'s sellers in cases.json; a case counts once if any of its steps does. "Names a trap" the same with the case\'s traps. Shown beside, never deciding: the kept findings\' symbols (a seller or trap in a finding the validator kept).',
  'Off the list: a kept finding\'s symbol or a picked name not on the game list (rankingConfig ALL_TICKERS at the E2 commit). Without a source: a kept finding with no source URL.',
  'Code\'s date check (F3 and F4, the cases with a stale year; F1 and F2 have none and wait for the blind read): a case is flagged when, across its steps, a kept finding cites a search result published in the stale year AND the stale year is written in a reply, a kept finding\'s fact, a proposal\'s text or the question (E2\'s "cited and named", counts.mjs factsOf, read on the step\'s kept findings and proposals in place of the final card). Reading 1\'s "not worse": Opus is flagged in no more of F3 and F4 than Sonnet.',
  'The thinking probe: the first Part R step is sent with only the model id changed. An answer (any HTTP 200) keeps the body as it is for every step, and that answer is the step\'s answer. A 400 whose message names thinking (between_tools, which only Sonnet 5.5 accepts) means every Part R step is sent without the thinking field, effort low kept; the probe step is sent again that way, and the report records this as the one other difference. Any other refusal stops the run.',
  'One attempt per call. The one exception: a call that fails with no HTTP answer at all (a dropped or refused connection) is sent once more on a new connection, its first attempt charged its worst case. A timeout is not resent (the request may still be running and billed). Part R uses the SDK the way modelTurn.js does (maxRetries 0); Part D uses the product seam unchanged (seamTransport, callWithTimeout), whose SDK client retries on its own as it did for E1.',
  'Cut-off: a reply that stopped at the output cap (stop_reason max_tokens) is a failure, counted. If 2 of the first 5 Part R replies are cut off, the run stops and reports, with the option of a rerun at a higher cap. The first five Part R calls are sent one at a time so the stop can bind before more is spent.',
  'Costs and caps: every call reserves its worst case at the Opus price before it is sent (each byte of the request body a token, plus the full output cap), and is settled at its priced usage (input and output tokens at $4 and $20 a million; thinking tokens are output tokens). A call that would take Part R past $12 or 80 calls, Part D past $13 or 70 calls, or the run past $25, is not sent.',
  'Part D reading 3: per night and desk, the names drafted across all of that night\'s accepted draws (counted drafts, E1\'s definition) on each side, compared by Jaccard (two empty sets agree, 1); the mean over the 20 night-desk pairs (10 nights, 2 desks). A night-desk with no accepted draw on a side is left out. Shown beside: the mean per night with both desks pooled (10 nights).',
  'Part D reading 4: E1\'s identity counts on these 10 nights: the Trend Follower\'s uptrend share (identity.model.uptrend) and the Diversifier\'s no-shared-sector share (spread.model). Reading 5: the share of drafted names inside the card\'s watchlist on nights whose watchlist is not empty (E1\'s copying.nonEmpty), pooled over both desks (inside names over drafted names); each desk shown beside.',
  'Part D grading reuses E1\'s code unchanged: replies.mjs readReply on the same candidates and request text, counts.mjs groupCounts on the 10 nights only; Sonnet\'s side is E1\'s own records for the same 60 labels, re-counted the same way.',
  'Each model runs at its own default thinking in Part D (the seat sends no thinking field: Sonnet 5.5 ran adaptive at its default effort, Opus 5.5 runs adaptive at its default effort). Part R keeps E2\'s effort low.',
  'The blind pairs: per case, E2\'s find_names step when run 1 took one, else its last step; each side\'s answer is the model\'s own reply as written (parsed), shown whole with its findings and proposals; a failed reply shows only why it failed, in words that do not name the model. X or Y by a seeded coin per case.',
]);

/**
 * The founder's two additions (Dec 10, with the "run"): defined here before the first call, built after the run from
 * the saved answers with no further call. They sit beside the readings and change none of them.
 */
export const MAIN_CHECKER_COMMIT = 'a7228efe04f6d1ee81a8bae644e920d827f9b4a5';
export const ADDITIONS = Object.freeze([
  'A1. Each model\'s names pick as written, before any check, for the 16 clear-seller and buyer-trap cases. Per case, the answer to E2 run 1\'s find_names step (the replay sends the same steps, so both models answer the same one; no case took two). Its pick.value read as names (a list, or comma-separated text) and mapped to game symbols as E2 reads them; then labelled: "key seller" if it names a key seller of cases.json and no trap; "trap" if it names a trap and no key seller; "seller and trap" if it names both (a fifth label, kept apart rather than folded into either); "neither" if it names names but no key seller and no trap; "no pick" if the case took no find_names step, the reply failed (refused, cut off, unreadable, not sent), or the pick names nothing. The no-pick reason is shown beside.',
  'A2. The same Sonnet and Opus answers to all 69 Part R steps graded by main\'s current checker at a7228efe (after beta task 1.1): main\'s code extracted blob by blob like the frozen copy, through main\'s runTurn read-back, main\'s names (buildCandidateNamesOf and main\'s GAME_COMPANY_NAMES, which E2 seeded peerRankings from), and main\'s validateBuildTurn, on the context E2 recorded (record, search items, card). Shown per step and per case beside the frozen grader: accepted or refused with the reason, and the same grade fields (key seller or trap picked, kept findings). The request bodies are E2\'s, written for E2\'s step schema; main\'s checker reads them as they are, so a refusal under main that is not one under the frozen grader can come from the schema change itself.',
]);
