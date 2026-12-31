// scripts/experiments/archetype-sentence-sitting/pins.mjs
//
// Beta task 6.1, session 2: THE PIN TABLE of the exam runner of the archetype's own sentence. Every value a paid run is
// held to stands in this file. No argument and no variable changes one: a change is a commit.
//
//   PACKS          the four packs, one family each, with each one's size, SHA-256 and calls. Filled on December 30, 2026.
//   SITTING_PIN    the versions a sitting must run on. Filled on December 30, 2026, after practice rounds 3 and 4. A
//                  sitting is refused while one value differs from the runner's own, or is null.
//   SNAPSHOT       the saved prices practice makes its rows from, by SHA-256.
//   JUDGES         the two judges, each as OpenRouter's own pages wrote it on the day named in its row.
//   PACK_MIX       the exam owner's table: how many of a pack's 32 cases sit on each line code.
//   PRACTICE_ROWS  the practice rounds whose families and counts of rows are their own, beside each round's go.
//
// Pure data and no import: a test reads it, and the stop report prints it as it stands.

/** The last night a pack's case may be of. Practice is refused on this night and on every night before it. */
export const EXAM_LAST_NIGHT = '2026-09-24';

/**
 * HOW MANY CALLS A PACK ASKS FOR (Astra's numbers, the plan thread, 27 Dec 2026): 96 different cases for a family, each
 * called once, and 4 of them called five times: 92 + 20 = 112. The runner holds no split of its own: it follows each
 * case's `times`, and a pack whose calls do not sum to this number is refused.
 */
export const PACK_CALLS = 112;
const pack = (name, family, go, bytes, sha256) => Object.freeze({ pack: name, family, go, bytes, sha256, calls: PACK_CALLS });
/**
 * The packs, by file name. `go` is the typed value that spends the pack and nothing else. `bytes` and `sha256` are the
 * exam owner's own, filled in on December 30, 2026: a file of another size or another hash is refused, and so is a pack
 * with a null. `calls` is the sum of every case's `times`.
 */
export const PACKS = Object.freeze({
  'cases.archetype-sentence-tf1-a.json': pack('archetype-sentence-tf1-a', 'tf1', 'sitting-tf1-a', 600669, 'cfc2c20436c71f94864d64da334cc9282ab101726a8553bd61e8d5c66b37f7b6'),
  'cases.archetype-sentence-dv1-a.json': pack('archetype-sentence-dv1-a', 'dv1', 'sitting-dv1-a', 441715, 'd9c3fb5cdd4ff89028fde448350c98633e9b2a3e6f67bd16a686a0642055dbda'),
  'cases.archetype-sentence-tf1-b.json': pack('archetype-sentence-tf1-b', 'tf1', 'sitting-tf1-b', 600500, 'b5c7ebb302a34a573fee079cf89afda5f7ebcaa02e8d05069a69aae1e038940e'),
  'cases.archetype-sentence-dv1-b.json': pack('archetype-sentence-dv1-b', 'dv1', 'sitting-dv1-b', 441580, '998d2036065449808ee156dd3da7cebae36be0f3f66f80ae26d7b5dd88274b6a'),
});

/**
 * WHAT A SITTING MUST RUN ON. Filled on December 30, 2026, after the Diversifier passed in practice round 3 and the Trend
 * Follower in round 4. The runner sets each value beside its own (the packet's and the checks' versions, each family's
 * prompt version, the sentence's model id, the judge's row, model id and words, and a hash of the sentence folder's own
 * files) and refuses a sitting when one differs or is null. So no letter of SENTENCE_FILES moves until the exam's owner has
 * read the last sitting.
 */
export const SITTING_PIN = Object.freeze({
  packet: 'archetype-sentence-packet/2',
  checks: 'archetype-sentence-checks/6',
  prompts: Object.freeze({ tf1: 'archetype-sentence/1:c8cc14edbed9', dv1: 'archetype-sentence/1:c8970251306f' }),
  sentenceModel: 'claude-sonnet-5-5',
  /** Which row of JUDGES reads a sitting's sentences: the second. */
  judge: 'second',
  judgeModel: 'openai/gpt-6.2-sol',
  judgeWords: 'archetype-sentence-judge/1:7b90a7729d94',
  sentenceFolder: '3b52fc7d5e99551c4de5c3b6cc738497e2caed256afc8801b05ab2fae412bf28',
});

/**
 * The saved prices practice reads: prices only, 2,469 stocks and 16 funds, 243 nights, the last one Fri Dec 18, 2026
 * (docs/audits/20261223_SETUP_LAB_SESSION1_BUILD.md:62). Pinned by its size and its SHA-256, both as two committed
 * records give them (docs/audits/20261222_SETUP_SCAN_SESSION2_REPORT.md:242 and
 * docs/audits/20261224_SETUP_SCAN_SESSION5_BUILD.md:126). The builder does not look at the file.
 */
export const SNAPSHOT = Object.freeze({ file: 'snapshot.ndjson', bytes: 110_391_396, sha256: 'b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c' });

/**
 * The sentence folder's own code files, by name: the pin holds one hash of them all, so a change that moves no version
 * is still refused. A test holds this list against the folder.
 */
export const SENTENCE_FOLDER = 'api/_utils/archetypeSentence';
export const SENTENCE_FILES = Object.freeze(['checks.js', 'model.js', 'packet.js', 'prompt.js', 'sentenceEnd.js', 'source.js', 'words.js']);

/**
 * THE STAMP OF THE CODE AS RUN (the plan thread, 28 Dec 2026): what a run hashes on disk and writes on its counts page and
 * in its print's first file, for the exam's owner to set beside the merge commit's. NOT PINNED, and it refuses nothing.
 *   RUNNER_FILES     every file of this folder, its tests too, by name and in the order git lists them. A test holds the
 *                    list against the folder. A name that is not on it (a data file, a stray copy) is never opened.
 *   MODEL_TURN_FILE  the form's own adapter that makes a sentence call. Read for its bytes only.
 */
export const RUNNER_FOLDER = 'scripts/experiments/archetype-sentence-sitting';
export const RUNNER_FILES = Object.freeze([
  'audit-page.mjs', 'audit.mjs', 'counts.mjs', 'dry-run.mjs', 'dryPack.mjs', 'dryProofs.mjs', 'judge.mjs', 'judge.test.js', 'ledger.mjs', 'main.mjs', 'main.test.js',
  'money.mjs', 'pack.mjs', 'pins.mjs', 'practice.mjs', 'practice.test.js', 'run.mjs', 'sentence.mjs', 'sitting.test.js', 'trial.mjs', 'where.mjs',
]);
export const MODEL_TURN_FILE = 'api/_utils/sharedResearch/modelTurn.js';

/** The model that writes the sentences: the form's own step model (api/_utils/sharedResearch/modelTurn.js MODELS.step). */
export const SENTENCE_MODEL = 'claude-sonnet-5-5';

/**
 * THE JUDGES. Each row is what OpenRouter's own pages said on `readOn` (US Central): the public model list
 * (https://openrouter.ai/api/v1/models) and the model's own list of providers (`page`).
 *   id               the model's id on OpenRouter. A judge's id comes from this table and never from an argument.
 *   reserve          the price a call's money is reserved at, in dollars for a million tokens, and the most a provider may
 *                    ask: the request sends the same figures as `max_price`, so no dearer provider is used. The first
 *                    judge's is the highest price any provider on its page asks. THE SECOND'S IS ITS LIST PRICE (the plan
 *                    thread, 28 Dec 2026): two faster routes on its page ask two and three times that, and are not used.
 *                    What a call cost is what OpenRouter reports for that call.
 *   temperature      0 where the page says the model takes one; null where it does not (then none is sent).
 *   reasoningEffort  null where reasoning is off unless asked for; else the lowest effort the page lists.
 *   maxOutputTokens  the most a judge call may write. A model that always reasons spends this budget on that too.
 *   confirmed        true once the plan thread and the exam's owner have confirmed the model (the second: 28 Dec 2026). A
 *                    SITTING refuses a judge that is not confirmed; practice's trial calls the rows as they stand here.
 *                    Which of the two reads a sitting is SITTING_PIN's, not this row's.
 */
export const JUDGES = Object.freeze({
  first: Object.freeze({
    name: 'first', id: 'google/gemma-4-26b-a4b-it', maker: 'Google', confirmed: true,
    reserve: Object.freeze({ inputPerMTok: 0.15, outputPerMTok: 0.6 }),
    temperature: 0, reasoningEffort: null, maxOutputTokens: 500,
    page: 'https://openrouter.ai/api/v1/models/google/gemma-4-26b-a4b-it/endpoints', readOn: '2026-12-27',
  }),
  second: Object.freeze({
    name: 'second', id: 'openai/gpt-6.2-sol', maker: 'OpenAI', confirmed: true,
    reserve: Object.freeze({ inputPerMTok: 2, outputPerMTok: 10 }),
    temperature: null, reasoningEffort: 'low', maxOutputTokens: 2000,
    page: 'https://openrouter.ai/api/v1/models/openai/gpt-6.2-sol/endpoints', readOn: '2026-12-28',
  }),
});

/** Which judges read a practice round: the trial of round 1 is on both (the go's section 3). Round 4 is read by the second alone, the one that is settled (30 Dec 2026). */
export const PRACTICE_JUDGES = Object.freeze({ 1: Object.freeze(['first', 'second']), 2: Object.freeze(['first', 'second']), 3: Object.freeze(['first', 'second']), 4: Object.freeze(['second']) });

/** What a judge must reach in the trial to be pinned: of 20 planted, of 10 clean, of all 30. */
export const JUDGE_BAR = Object.freeze({ planted: 20, clean: 10, caughtAtLeast: 17, cleanFlaggedAtMost: 2, unreadableAtMost: 2 });

/**
 * THE EXAM OWNER'S TABLE (the go's ruling 11), as ruled on December 28, 2026, when the four packs were cut: of every 32
 * cases of a pack, how many sit on each line code. A pack holds 96 cases, so one here is three cases there. The practice
 * counts page weighs the shown share by it. If the packs' mix changes, a new table follows.
 *
 * It is the packs' real mix, not the one first planned. Three groups of the planned table had no row in the exam's window:
 *   T1 with the same-day breakout words   those words occur on T2 rows only: its place is T2's
 *   T9                                    no row in the window: its place is T1's
 *   D8                                    no row in the window: its place is D1's
 * So T9 and D8 carry no weight and are not in the table: a practice call on one is counted on the page and adds nothing to
 * the weighted share. By kind it is still 12 found, 10 waiting and 10 nothing yet.
 */
export const PACK_MIX = Object.freeze({
  tf1: Object.freeze({ T1: 6, T2: 3, T3: 3, T4: 4, T5: 3, T6: 3, T7: 5, T8: 5 }),
  dv1: Object.freeze({ D1: 9, D2: 3, D4: 10, D3: 3, D5: 2, D6: 2, D7: 3 }),
});

/** The typed values of `--founder-said-go`, a closed list. Each names the one thing its command spends. */
export const PRACTICE_GO = Object.freeze({ 1: 'practice-1', 2: 'practice-2', 3: 'practice-3', 4: 'practice-4' });
/**
 * A ROUND WITH FAMILIES AND COUNTS OF ITS OWN (the plan thread, 30 Dec 2026), by its number: for each family it calls, how many
 * rows each line code gives. A round that is in this table
 *   calls the families it names and no other, and no made-up fixture packet
 *   takes exactly these counts: a group that cannot give its count refuses the round before its first call
 *   has no planted-fault trial: three of the trial's thirty places need a Diversifier's packet. The exam's owner takes round
 *   3's trial as the bar
 * A ROUND THAT IS NOT IN IT takes three rows a line code of both families, as rounds 1 to 3 did.
 *
 * ROUND 4 is the Trend Follower's alone: 26 sentence calls. `T3` and `T9` take none.
 */
export const PRACTICE_ROWS = Object.freeze({
  4: Object.freeze({ tf1: Object.freeze({ T1: 3, T2: 1, T3: 0, T4: 6, T5: 4, T6: 6, T7: 3, T8: 3, T9: 0 }) }),
});
/** Finishing a stopped sitting has a go of its own, given only on the exam owner's word. */
export const finishGoOf = (go) => `finish-${go}`;
