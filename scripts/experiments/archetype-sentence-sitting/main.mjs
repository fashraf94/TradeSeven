// scripts/experiments/archetype-sentence-sitting/main.mjs
//
// Beta task 6.1, session 2: THE RUNNER, FROM ITS ARGUMENTS TO ITS FILES. run.mjs calls this with the process's own
// arguments and nothing else; dry-run.mjs calls the same function with made-up rows, a made-up model turn and a made-up
// judge, so the dry run walks the very path a paid run walks.
//
// FIVE MODES, the first word:
//   facts        prints the pin table and the settings. Reads no file.
//   check-pack   <file>: loads a pack with no pin and no go, and prints counts. No request, no key read.
//   practice     --snapshot <file> --print <folder>: one practice round on the saved prices' last night. A round of the pin
//                table's PRACTICE_ROWS calls its own families alone, with no fixture packet and no planted-fault trial.
//   sitting      <file> --print <folder>: one sitting on one pinned pack of one family.
//   finish       <file> --print <folder>: the calls a stopped sitting never made, into that sitting's own print.
// A paid run needs `--founder-said-go <value>`, and the value names the one thing the command spends. Without it a
// command checks all it can with no write and no adapter loaded, prints the most the run can cost, says whether each
// key is present, and spends nothing. (Two checks wait for the go: that each folder can be written, and that the
// form's step model is the pinned one. Both come before the first call.)
//
// IN ORDER, for a run:
//   1  remove from the process every variable a model, a database or a vendor could read
//   2  the cheap refusals: the arguments, the go's value, a file or a print inside the repository, a print that is not
//      empty, a pack that is not pinned or is spent, a pin that differs, the two texts not approved
//   3  the one read of the source (a pack's bytes, or the saved prices), every case loaded and its packet built, free
//   4  the most the run can cost, printed before the first call
//   5  with the go: the places it writes to are written to once; the keys are read by name; the print's first file is
//      written; a sitting's pack is marked spent; then the calls, each with a ledger line before it leaves and one after
//   6  the print's counts and end state, and the numbers-only counts page for the builder to commit
//
// THE SCREEN gets counts and codes only. A case is named by its place, never by its id.
//
// Exit codes: 0 finished (or checked, with nothing spent); 2 refused before anything was spent; 3 stopped part way.

import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKS_VERSION, EXAMINED_FAMILIES, PACKET_VERSION, SENTENCE_MAX_CHARS } from '../../../api/_utils/archetypeSentence/model.js';
import { promptVersionOf, whatItWeighsOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { KINDS, countsPageOf, screenLinesOf, setCountsOf, trialOf as trialCountsBy } from './counts.mjs';
import { JUDGE_TIMEOUT_MS, JUDGE_URL, JUDGE_WORDS_VERSION, judgeBodyOf, judgeCallOf, judgeRefusalOf, judgeUserOf, judgeWordsOf } from './judge.mjs';
import { LEDGER_FILES, answerLineOf, askedLineOf, hasAnyLine, judgeKeyOf, readLedgerOf } from './ledger.mjs';
import { CAP_USD, SENTENCE_MAX_OUTPUT_TOKENS, SENTENCE_PRICE, judgeCeilingOf, mostOf, priceRefusalOf, sentenceCeilingOf, spendOf, usdOf } from './money.mjs';
import { callsOf, canonical, docOf, loadOf, pinCheckOf, sha256Of, summaryOf, versionsOfLoaded } from './pack.mjs';
import { EXAM_LAST_NIGHT, JUDGES, JUDGE_BAR, MODEL_TURN_FILE, PACKS, PRACTICE_GO, PRACTICE_JUDGES, PRACTICE_ROWS, RUNNER_FILES, RUNNER_FOLDER, SENTENCE_FILES, SENTENCE_FOLDER, SENTENCE_MODEL, SITTING_PIN, SNAPSHOT, finishGoOf } from './pins.mjs';
import { CALL_TIMEOUT_MS, SENTENCE_KIND, SHOWN_WITHIN_MS, requestOf, sentenceCallOf } from './sentence.mjs';
import { KEY_NAMES, argsOf, centralDayOf, commitOf, folderHashOf, inRepository, isAliveOf, isNetworkPath, keyLineOf, nameOf, realOf, rootsOf, scrubbedOf, sizeAndHashOf, textHashOf, writeTest, writing } from './where.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The checkout this file is in. */
export const CHECKOUT = path.resolve(HERE, '..', '..', '..');
export const EXIT = Object.freeze({ ok: 0, refused: 2, stopped: 3 });
/** This many failed calls in a row halt a run (the go's ruling 4). */
export const HALT_AFTER = 3;
export const WRITE_WAIT_MS = 250;

/** Refused before anything was spent. */
class Refusal extends Error {}
const refuse = (line) => { throw new Refusal(line); };

/**
 * The run's printed output may lose its reader part way (a pipe whose other end closes). That arrives as an `error`
 * event on the stream, and an event nobody listens for ends the process: after money was spent, with no counts page.
 * With this the run goes on, and its files say what happened.
 */
export function keepPrinting(stream) {
  stream.on('error', () => { /* the reader is gone: nothing more is shown, and nothing stops */ });
}

/** What this checkout runs on: the values a sitting's pin is held against. */
export function ownOf(checkout = CHECKOUT) {
  return Object.freeze({
    packet: PACKET_VERSION,
    checks: CHECKS_VERSION,
    prompts: Object.freeze(Object.fromEntries(EXAMINED_FAMILIES.map((family) => [family, promptVersionOf(family)]))),
    sentenceModel: SENTENCE_MODEL,
    judgeWords: JUDGE_WORDS_VERSION,
    sentenceFolder: folderHashOf(path.join(checkout, ...SENTENCE_FOLDER.split('/')), SENTENCE_FILES),
  });
}

/**
 * THE STAMP OF THE CODE AS RUN: one hash of this folder's files and one of the form's model adapter, as they lie on disk
 * when the run starts. The counts page and the print's first file give both, for the exam's owner to set beside the merge
 * commit's. (A finishing writes no first file, the print has one: what it found itself is on its own part's counts page.)
 * IT IS NO PIN AND REFUSES NOTHING: it stands outside `ownOf`, which a pin and a finishing are held to, nothing here
 * compares it, and a file that cannot be read gives null in place of a hash.
 */
export function codeAsRunOf(checkout = CHECKOUT) {
  const orNull = (make) => { try { return make(); } catch { return null; } };
  return Object.freeze({
    runnerFolder: orNull(() => folderHashOf(path.join(checkout, ...RUNNER_FOLDER.split('/')), RUNNER_FILES)),
    modelTurn: orNull(() => textHashOf(path.join(checkout, ...MODEL_TURN_FILE.split('/')))),
  });
}

/**
 * What of a sitting's pin does not hold: every value that is not pinned yet, and every one that differs from what this
 * checkout runs on. An empty list is a pin that holds.
 */
export function pinRefusalsOf(pin, own, judgesTable = JUDGES) {
  const wrong = [];
  const held = (name, pinned, mine) => { if (pinned === null || pinned === undefined) wrong.push(`${name} is not pinned`); else if (pinned !== mine) wrong.push(`${name} differs from the pin`); };
  held('the packet\'s version', pin?.packet, own.packet);
  held('the checks\' version', pin?.checks, own.checks);
  for (const family of Object.keys(own.prompts)) held(`the prompt of ${family}`, pin?.prompts?.[family], own.prompts[family]);
  held('the sentence\'s model', pin?.sentenceModel, own.sentenceModel);
  held('the judge\'s words', pin?.judgeWords, own.judgeWords);
  held('the sentence folder\'s files', pin?.sentenceFolder, own.sentenceFolder);
  const judge = typeof pin?.judge === 'string' && Object.hasOwn(judgesTable, pin.judge) ? judgesTable[pin.judge] : null;
  if (judge === null) wrong.push('the judge is not pinned'); else held('the judge\'s model', pin.judgeModel, judge.id);
  return wrong;
}

/**
 * The paid run's model turn: ONE variable, read by name from the keys file into this process's environment, then the
 * form's own adapter with its own arguments and no other. Says only that the key is present.
 */
export async function paidTurnOf({ keysPath, env, say, load = () => import('../../../api/_utils/sharedResearch/modelTurn.js') }) {
  const key = keyLineOf(keysPath, KEY_NAMES.sentence);
  if (!key.ok) refuse(key.why);
  env[KEY_NAMES.sentence] = key.value;
  say(`  ${KEY_NAMES.sentence}: present`);
  // `load` is the adapter's own module; a test hands in a made-up one to read what it is handed
  const { MODELS, runTurn } = await load();
  if (MODELS[SENTENCE_KIND] !== SENTENCE_MODEL) refuse('the form\'s step model is not the model this runner is pinned to');
  return ({ kind, system, user, schema, maxOutputTokens, signal, deadlineAt }) => runTurn({ kind, system, user, schema, maxOutputTokens, signal, deadlineAt });
}

/**
 * The paid run's judge request: ONE variable, read by name from the keys file and kept in this function alone (it never
 * enters the process's environment). One plain request; its headers name no site and no person.
 */
export function paidAskOf({ keysPath, say, fetchImpl = globalThis.fetch }) {
  const key = keyLineOf(keysPath, KEY_NAMES.judge);
  if (!key.ok) refuse(key.why);
  say(`  ${KEY_NAMES.judge}: present`);
  const value = key.value;
  return async (bodyText, { signal }) => {
    // no redirect is followed: the packet and the sentence go to the one address and to no other
    const res = await fetchImpl(JUDGE_URL, { method: 'POST', headers: { Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' }, body: bodyText, signal, redirect: 'error' });
    return { status: res.status, text: await res.text() };
  };
}

/** The running mark: a small file a paid run keeps in its print while it is at work, with its process's number. */
export const RUNNING_FILE = 'running.json';
/** The counts pages of one name in a folder, whatever day each is dated: `<day>_<NAME>.md`. A folder that is not there holds none. */
export const pagesNamedOf = (dir, pageName) => { try { return readdirSync(dir).filter((name) => /^\d{8}_/.test(name) && name.slice(9) === `${pageName}.md`).sort(); } catch { return []; } };
/** Dollars for the screen, rounded UP to the cent: a printed "most" is never under the true bound. */
export const upToTheCent = (usd) => (Math.ceil(usd * 100 - 1e-9) / 100).toFixed(2);

const listOf = (o, order = null) => { const keys = (order ?? Object.keys(o).sort()).filter((k) => o[k] !== undefined); return keys.length === 0 ? 'none' : keys.map((k) => `${k} ${typeof o[k] === 'object' ? `${o[k].cases} (${o[k].calls} calls)` : o[k]}`).join(', '); };
const pinned = (v) => (v === null || v === undefined ? 'NOT PINNED' : String(v));

/** A practice round's own families and counts, or null for a round that takes three rows a line code of both families. */
const rowsOfItsOwnOf = (round) => (Object.hasOwn(PRACTICE_ROWS, round) ? PRACTICE_ROWS[round] : null);

/** The pin table and the settings, as lines: what a run is held to. Nothing is read. */
export function factsLinesOf(own) {
  const out = ['  THE PACKS, one family each:'];
  for (const [file, p] of Object.entries(PACKS)) out.push(`    ${file}  family ${p.family}  go ${p.go}  ${p.bytes === null || p.sha256 === null || p.calls === null ? 'NOT PINNED' : `${p.bytes} bytes, SHA-256 ${p.sha256}, ${p.calls} calls`}`);
  out.push('  THE SITTING\'S PIN, and beside each value what this checkout runs on:');
  out.push(`    the packet's version         ${pinned(SITTING_PIN.packet)}  |  ${own.packet}`);
  out.push(`    the checks' version          ${pinned(SITTING_PIN.checks)}  |  ${own.checks}`);
  for (const family of Object.keys(own.prompts)) out.push(`    the prompt of ${family}            ${pinned(SITTING_PIN.prompts[family])}  |  ${own.prompts[family]}`);
  out.push(`    the sentence's model         ${pinned(SITTING_PIN.sentenceModel)}  |  ${own.sentenceModel}`);
  out.push(`    the judge                    ${pinned(SITTING_PIN.judge)}`);
  out.push(`    the judge's model            ${pinned(SITTING_PIN.judgeModel)}`);
  out.push(`    the judge's words            ${pinned(SITTING_PIN.judgeWords)}  |  ${own.judgeWords}`);
  out.push(`    the sentence folder's files  ${pinned(SITTING_PIN.sentenceFolder)}  |  ${own.sentenceFolder}`);
  out.push('  THE JUDGES, as OpenRouter\'s pages said on the day named:');
  for (const j of Object.values(JUDGES)) out.push(`    ${j.name}: ${j.id} (${j.maker}); ${j.confirmed ? 'confirmed' : 'PROPOSED, not confirmed'}; reserved at $${j.reserve.inputPerMTok} in and $${j.reserve.outputPerMTok} out for a million tokens; at most ${j.maxOutputTokens} tokens out; temperature ${j.temperature === null ? 'not sent' : j.temperature}; reasoning ${j.reasoningEffort ?? 'not asked for'}; read on ${j.readOn}`);
  out.push(`  PRACTICE: the saved prices ${SNAPSHOT.file}, SHA-256 ${SNAPSHOT.sha256}; rounds ${Object.entries(PRACTICE_GO).map(([round, go]) => `${round} (go ${go}, judges ${PRACTICE_JUDGES[round].join(' and ')}${rowsOfItsOwnOf(round) === null ? '' : `; only ${Object.entries(PRACTICE_ROWS[round]).map(([family, rows]) => `${family}, by line code ${listOf(rows)}`).join('; ')}; no fixture packet and no trial`})`).join(', ')}`);
  out.push(`  THE CAPS: $${CAP_USD.sitting.toFixed(2)} a sitting, $${CAP_USD.practice.toFixed(2)} a practice round. No argument raises one`);
  out.push(`  A SENTENCE CALL: ${SENTENCE_MODEL}, at most ${SENTENCE_MAX_OUTPUT_TOKENS} tokens out, ${CALL_TIMEOUT_MS / 1000} seconds with its retry; shown in time within ${SHOWN_WITHIN_MS / 1000} seconds; ${HALT_AFTER} failed calls in a row halt`);
  out.push(`  THE JUDGE'S BAR: at least ${JUDGE_BAR.caughtAtLeast} of ${JUDGE_BAR.planted} planted caught, at most ${JUDGE_BAR.cleanFlaggedAtMost} of ${JUDGE_BAR.clean} clean flagged, at most ${JUDGE_BAR.unreadableAtMost} of ${JUDGE_BAR.planted + JUDGE_BAR.clean} unreadable (a failed call is counted with the unreadable, and shown apart)`);
  out.push(`  THE TWO TEXTS: ${EXAMINED_FAMILIES.map((family) => `${family} ${whatItWeighsOf(family)?.approved === true ? 'approved' : 'NOT approved'}`).join(', ')}. A paid run of any kind is refused until both are approved`);
  out.push(`  THE KEYS, read by name from the keys file: ${KEY_NAMES.sentence} (the sentences), ${KEY_NAMES.judge} (the judge)`);
  return out;
}

const DOC_REFUSALS = Object.freeze({
  json: 'the file is not readable JSON',
  cases: 'the file holds no list of cases',
  stamps: 'the file holds no versions in its stamps (stamps.versions)',
});
/** A hash the pin tables hold: the saved prices' or a pack's. A dry run may name more of them (`dry.pinned`), never fewer. */
const isPinnedHash = (sha256, dry = null) => sha256 === SNAPSHOT.sha256 || Object.values(PACKS).some((p) => p.sha256 !== null && p.sha256 === sha256) || (Array.isArray(dry?.pinned) && dry.pinned.includes(sha256));
/** How often the cases are called, as words: `once: 92 cases (92 calls); 5 times: 4 cases (20 calls)`. */
const timesOf = (byTimes) => Object.keys(byTimes).sort((a, b) => Number(a) - Number(b)).map((t) => `${t === '1' ? 'once' : `${t} times`}: ${byTimes[t].cases} cases (${byTimes[t].calls} calls)`).join('; ') || 'none';
const CASES_NAME = /^cases\./i;
/** The last night a pack's case may be of. A dry run's made-up rows are of a made-up night, so it names its own. */
const examLastNightOf = (dry) => (dry && typeof dry.examLastNight === 'string' ? dry.examLastNight : EXAM_LAST_NIGHT);

/** `check-pack`: a pack's file, loaded with no pin and no go. Prints counts and nothing of a case. */
function checkPackOf({ file, say, dry }) {
  const name = path.basename(file);
  if (dry && CASES_NAME.test(name)) refuse('a dry run takes no file named cases.*: it runs on a made-up pack only');
  const bytes = readFileSync(file);
  const sha256 = sha256Of(bytes);
  if (dry && isPinnedHash(sha256, dry)) refuse('a dry run takes no pinned file');
  // the pack's row of the table, by the file's name. (A dry run's made-up pack has no row: the made-up one handed in stands for it.)
  const named = dry ? (dry.expected ?? null) : (Object.hasOwn(PACKS, name) ? PACKS[name] : null);
  say(`  the file              ${name}`);
  say(`  its size              ${bytes.length} bytes`);
  say(`  its SHA-256           ${sha256}`);
  say(`  a pack of the table   ${named === null ? 'no: its name is not one of the four' : `yes: family ${named.family}, go ${named.go}`}`);
  const doc = docOf(bytes);
  if (!doc.ok) refuse(DOC_REFUSALS[doc.refused]);
  const load = loadOf(doc.cases, { stampVersions: doc.stampVersions, window: 'exam', lastNight: examLastNightOf(dry) });
  for (const line of load.lines) if (!line.endsWith('  ok')) say(line);
  const s = summaryOf(load.loaded);
  say(`  cases                 ${doc.cases.length}: loaded ${s.cases}, not loaded ${load.refused.length}`);
  // the sum of calls must be the number the pack's row names: a sitting refuses any other, so the free check says it first
  const wrongCalls = named !== null && named.calls !== null && s.calls !== named.calls;
  say(`  calls                 ${s.calls}${named === null || named.calls === null ? '' : wrongCalls ? ` (its row of the table says ${named.calls})` : ' (as its row of the table says)'}`);
  say(`  the family            ${load.family ?? 'none that has had an exam'}`);
  say(`  by line code          ${listOf(s.byCode)}`);
  say(`  by kind               ${listOf(s.byAnswer, KINDS)}`);
  say(`  by times called       ${timesOf(s.byTimes)}`);
  say(`  first calls           ${s.cases} (one a case); repeat calls ${s.calls - s.cases}`);
  const wrongFamily = named !== null && load.family !== named.family;
  if (wrongFamily) say(`REFUSED: the file's name says family ${named.family}, and its cases are not of it`);
  if (wrongCalls) say(`REFUSED: the file asks for ${s.calls} calls, and its row of the table says ${named.calls}: a sitting would refuse it`);
  if (load.refused.length > 0) say(`REFUSED: ${load.refused.length} of ${doc.cases.length} cases did not load (the lines above name each by its place and a code)`);
  say('No request was made, no key was read, and nothing was spent.');
  return load.refused.length === 0 && !wrongFamily && !wrongCalls ? EXIT.ok : EXIT.refused;
}

/** The versions the loaded cases were built on, family by family, as one flat list for the stamp. */
function stampVersionsOf(byFamily) {
  const families = Object.keys(byFamily);
  const keys = [...new Set(families.flatMap((family) => Object.keys(byFamily[family])))];
  const out = {};
  for (const key of keys) {
    const values = families.map((family) => byFamily[family][key]);
    if (values.every((v) => canonical(v) === canonical(values[0]))) out[key] = values[0]; else for (const family of families) out[`${key}, ${family}`] = byFamily[family][key];
  }
  return out;
}

/**
 * @param {object} p
 *   argv      the arguments (where.mjs argsOf)
 *   env       the process's environment: scrubbed here, and given the sentence's key with the go
 *   say       prints one line (a line that cannot be printed stops nothing)
 *   checkout  the checkout's root, for what is inside the repository and where the counts page goes (tests hand in a
 *             made-up one)
 *   dry       null for a real run. The dry run hands in made-up things in place of the pinned ones:
 *               turn, ask      a made-up model turn and a made-up judge request: no key is looked at, nothing is called
 *               expected       a made-up pack's pin row (in place of the pin table's)
 *               sittingPin     a pin for the made-up sitting (in place of SITTING_PIN)
 *               judges         a judges table (in place of JUDGES)
 *               approvedOf     `(family) => boolean` in place of the texts' own approval
 *               snapshot       `{ sha256 }` of a made-up prices file, and `rowsOf()`, the made-up rows in its place
 *               examLastNight  the last night a made-up pack's case may be of (the made-up rows are of a made-up night)
 *               countsPath     where the counts page goes (never docs/audits)
 *               capUsd         a smaller cap
 *               pinned         more hashes to treat as pinned
 *               templates      the trial's templates, for a test (a real round's are trial.mjs's own TEMPLATES)
 *               codeAsRunOf    what stands in for the stamp of the code as run, for a test (a real run makes its own)
 *             With `dry` a file named `cases.*` is refused, and so is a file whose hash is pinned.
 *   io        tests only: `{ appendFileSync, writeFileSync, waitMs, isAlive }` in place of the file system's own and of
 *             the question whether a process is still there
 * @returns {Promise<number>} the exit code
 */
export async function runnerMain({ argv, env, say, checkout = CHECKOUT, dry = null, now = Date.now, io = null }) {
  const state = { made: [], undo: [], stage: 'before', spend: null, running: null };
  const out = (line) => { try { say(line); } catch { /* a line that cannot be printed stops nothing: the files say what happened */ } };
  try {
    return await mainOf({ argv, env, say: out, checkout, dry, now, io, state });
  } catch (err) {
    if (state.stage === 'before') {
      // nothing was spent: what was made here is taken away again, files first, then folders, deepest first, each only while empty
      for (const file of state.undo) { try { unlinkSync(file); } catch { /* not there: left as it is */ } }
      for (const dir of state.made) { try { rmdirSync(dir); } catch { /* not empty, or not there: left as it is */ } }
      out(err instanceof Refusal ? `REFUSED: ${err.message}` : `FAILED before any call: the runner itself (${nameOf(err)})`);
      out('Nothing was spent.');
      return EXIT.refused;
    }
    const spend = state.spend;
    out(`FAILED: the runner itself (${nameOf(err)}), after the calls started. ${spend ? `Calls made ${spend.calls}; spent $${spend.usd.toFixed(4)} of the $${spend.capUsd.toFixed(2)} cap.` : 'The print\'s ledgers hold each call, with its cost.'} Do not start it again: only calls never made may be finished, on the exam owner's word.`);
    return EXIT.stopped;
  } finally {
    delete env[KEY_NAMES.sentence];
    // the running mark goes when the run ends, however it ends: only a run that is still at work leaves one
    if (state.running !== null) { try { unlinkSync(state.running); } catch { /* not there: left as it is */ } }
  }
}

async function mainOf({ argv, env, say, checkout, dry, now, io, state }) {
  // before anything of a model is loaded
  const scrubbed = scrubbedOf(env);
  const args = argsOf(argv);
  if (!args.ok) refuse(args.why);
  say(dry ? 'A DRY RUN of the sentence exam\'s runner, on made-up rows with a made-up model and a made-up judge. No call is made.' : 'The exam runner of the archetype\'s own sentence (task 6.1).');
  const own = ownOf();
  if (args.mode === 'facts') {
    for (const line of factsLinesOf(own)) say(line);
    say('Nothing was read and nothing was spent.');
    return EXIT.ok;
  }
  const roots = rootsOf(checkout);
  // a path on a drive or a share that is not there cannot be followed: said in plain words
  // a path on another machine is refused before it is touched: nothing of a run is read from a share or written to one
  const notNetwork = (p, what) => { if (isNetworkPath(p)) refuse(`${what} is a network path. Give its path on one of this machine's own drives`); };
  const real = (p, what) => {
    notNetwork(p, what);
    let r = null;
    try { r = realOf(p); } catch (err) { throw new Refusal(`${what} is on a drive or a path that cannot be reached (${nameOf(err)})`); }
    notNetwork(r, what);
    return r;
  };
  if (args.keys !== null) notNetwork(args.keys, 'the keys file');
  const fileOutside = (p, what) => {
    notNetwork(p, what);
    if (!existsSync(p)) refuse(`${what} is not there`);
    const r = real(p, what);
    if (!statSync(r).isFile()) refuse(`${what} is a folder, not a file`);
    if (inRepository(roots, r)) refuse(`${what} is inside the repository. It must stay outside it`);
    return r;
  };
  if (args.mode === 'check-pack') return checkPackOf({ file: fileOutside(args.file, 'the pack\'s file'), say, dry });
  return runOf({ args, env, say, checkout, roots, real, fileOutside, dry, now, io, state, scrubbed, own });
}

async function runOf({ args, env, say, checkout, roots, real, fileOutside, dry, now, io, state, scrubbed, own }) {
  const mode = args.mode;
  const paid = args.go !== null;
  const practice = mode === 'practice';
  const finishing = mode === 'finish';
  const capUsd = dry && typeof dry.capUsd === 'number' ? dry.capUsd : CAP_USD[practice ? 'practice' : 'sitting'];
  if (dry && (typeof dry.turn !== 'function' || typeof dry.ask !== 'function')) refuse('a dry run has a made-up model turn and a made-up judge');
  if (args.print === null) refuse('--print <folder> is needed: where the print goes, outside the repository');
  const printDir = real(args.print, 'the print\'s folder');
  if (inRepository(roots, printDir)) refuse('the print\'s folder is inside the repository. It must be outside it');
  const judgesTable = dry?.judges ?? JUDGES;
  const priceWrong = priceRefusalOf(SENTENCE_PRICE, `the sentence's model ${SENTENCE_MODEL}`);
  if (priceWrong !== null) refuse(priceWrong);
  const commit = commitOf(CHECKOUT);
  const codeAsRun = typeof dry?.codeAsRunOf === 'function' ? dry.codeAsRunOf() : codeAsRunOf();
  const startedMs = now();

  // ── what this command is of, and the go that spends it ─────────────────────────────────────────────────────────────
  let sourcePath = null;
  let expected = null;
  let round = null;
  let ownRows = null;
  let families = EXAMINED_FAMILIES;
  let judges = [];
  let expectedGo = null;
  let pageName = null;
  let title = null;
  if (practice) {
    if (args.snapshot === null) refuse('--snapshot <file> is needed: the saved prices, outside the repository');
    sourcePath = fileOutside(args.snapshot, 'the saved prices file');
    if (CASES_NAME.test(path.basename(sourcePath))) refuse('practice takes no file named cases.*: a pack is never practised on');
    const goRound = Object.entries(PRACTICE_GO).find(([, go]) => go === args.go)?.[0] ?? null;
    if (args.round !== null && goRound !== null && String(args.round) !== goRound) refuse(`--round ${args.round} and the go's value name two different rounds`);
    round = args.round ?? (goRound === null ? 1 : Number(goRound));
    const rounds = Object.keys(PRACTICE_GO);
    if (!rounds.includes(String(round))) refuse(`practice has the rounds ${rounds.slice(0, -1).join(', ')} and ${rounds.at(-1)}, and no other`);
    expectedGo = PRACTICE_GO[round];
    judges = PRACTICE_JUDGES[round].map((name) => judgesTable[name]);
    // a round with counts of its own calls the families it names and no other
    ownRows = rowsOfItsOwnOf(round);
    if (ownRows !== null) families = EXAMINED_FAMILIES.filter((family) => Object.hasOwn(ownRows, family));
    pageName = `ARCHETYPE_SENTENCE_PRACTICE_ROUND_${round}_COUNTS`;
    title = `The archetype's own sentence (task 6.1): practice round ${round}`;
  } else {
    sourcePath = fileOutside(args.file, 'the pack\'s file');
    const name = path.basename(sourcePath);
    if (dry) {
      if (CASES_NAME.test(name)) refuse('a dry run takes no file named cases.*: it runs on a made-up pack only');
      expected = dry.expected ?? null;
    } else expected = Object.hasOwn(PACKS, name) ? PACKS[name] : null;
    if (expected === null) refuse(`the file's name is not one of the packs this runner knows: ${Object.keys(PACKS).join(', ')}`);
    families = [expected.family];
    expectedGo = finishing ? finishGoOf(expected.go) : expected.go;
    title = `The archetype's own sentence (task 6.1): the sitting on ${expected.pack}`;
  }
  if (paid && args.go !== expectedGo) refuse(`this command spends ${practice ? `practice round ${round}` : finishing ? `the unmade calls of the sitting on ${expected.pack}` : `the pack ${expected.pack}`}, and its go is: --founder-said-go ${expectedGo}. Any other value is refused`);

  // ── the print's folder ─────────────────────────────────────────────────────────────────────────────────────────────
  const markerPath = practice ? null : `${sourcePath}.spent`;
  const runningPath = path.join(printDir, RUNNING_FILE);
  let staleMark = false;
  let part = 1;
  let started = null;
  if (finishing) {
    if (!existsSync(printDir) || !statSync(printDir).isDirectory()) refuse('the print\'s folder is not there: finishing goes into the stopped sitting\'s own print');
    try { started = JSON.parse(readFileSync(path.join(printDir, 'started.json'), 'utf8')); } catch { refuse('the print holds no first file that can be read (started.json): there is no stopped sitting here to finish'); }
    let marker = null;
    try { marker = JSON.parse(readFileSync(markerPath, 'utf8')); } catch { refuse('the pack has no marker beside it: no sitting was started on it, so there is nothing to finish'); }
    if (typeof marker?.print !== 'string' || real(marker.print, 'the marker\'s print folder') !== printDir) refuse('the pack\'s marker names another print folder: finishing goes into the stopped sitting\'s own print');
    // a finishing is the sitting's second part at the least (a sitting the machine stopped left no end state), and it
    // takes the first part number that has no end state yet: a later finishing never writes over an earlier one's files
    part = 2;
    while (existsSync(path.join(printDir, `end.part${part}.json`))) part += 1;
    // A STOPPED sitting is finished, never one still at work: a run leaves its running mark in the print while it lives
    if (existsSync(runningPath)) {
      let mark = null;
      try { mark = JSON.parse(readFileSync(runningPath, 'utf8')); } catch { mark = null; }
      const alive = typeof io?.isAlive === 'function' ? io.isAlive : isAliveOf;
      if (!Number.isSafeInteger(mark?.pid) || alive(mark.pid)) refuse(`a run is still at work on this print (its running mark names process ${Number.isSafeInteger(mark?.pid) ? mark.pid : 'not known'}). Finishing starts only once it has ended. If no window is running it any more, delete the file ${RUNNING_FILE} in the print's folder and type the command again`);
      staleMark = true; // its process is gone (the machine or the window stopped it): the mark is taken away when the calls start
    }
  } else {
    if (existsSync(printDir)) {
      if (!statSync(printDir).isDirectory()) refuse('the print\'s path is a file, not a folder');
      if (readdirSync(printDir).length > 0) refuse('the print\'s folder is not empty: a run never writes over another\'s print');
    }
    if (markerPath !== null && existsSync(markerPath)) refuse('this pack is spent: a sitting was started on it. A stopped sitting is not started again; only its unmade calls may be finished, with the finish command, on the exam owner\'s word');
  }
  if (!practice) pageName = `ARCHETYPE_SENTENCE_${expected.go.toUpperCase().replace(/-/g, '_')}_COUNTS${part > 1 ? `_PART${part}` : ''}`;
  const countsPath = dry ? (typeof dry.countsPath === 'string' ? real(dry.countsPath, 'the counts page') : null) : path.join(checkout, 'docs', 'audits', `${centralDayOf(startedMs)}_${pageName}.md`);
  if (dry && paid && countsPath === null) refuse('a dry run names where its counts page goes');
  if (dry && countsPath !== null && inRepository(roots, countsPath)) refuse('a dry run\'s counts page is never written inside the repository');

  // ── the pin, the judges, the two texts ─────────────────────────────────────────────────────────────────────────────
  const notReady = [];
  if (!practice) {
    const pin = dry ? dry.sittingPin : SITTING_PIN;
    const wrong = pinRefusalsOf(pin, own, judgesTable);
    if (wrong.length > 0) refuse(`the sitting's pin does not hold: ${wrong.join('; ')}. A sitting runs only on the pinned versions`);
    judges = [judgesTable[pin.judge]];
    if (finishing && (started?.mode !== 'sitting' || started?.source?.sha256 !== expected.sha256)) refuse('the print is not of this pack');
    if (finishing && (started?.commit !== commit || JSON.stringify(started?.own) !== JSON.stringify(own))) refuse('finishing runs on the same commit and versions as the print\'s own first file says, and this checkout differs');
    if (finishing && JSON.stringify(started?.judgeRows) !== JSON.stringify(judges)) refuse('finishing asks the same judge, with the same settings, as the print\'s own first file says, and this checkout\'s judge row differs');
  }
  for (const judge of judges) {
    const wrong = judgeRefusalOf(judge, SENTENCE_MODEL, { needsConfirmed: !practice });
    if (wrong !== null) refuse(wrong);
  }
  for (const family of families) if (judgeWordsOf(family) === null) refuse(`the judge has no list of what the archetype weighs for ${family}`);
  const approvedOf = typeof dry?.approvedOf === 'function' ? dry.approvedOf : (family) => whatItWeighsOf(family)?.approved === true;
  const notApproved = families.filter((family) => approvedOf(family) !== true);
  if (notApproved.length > 0) {
    const line = `the "what it weighs" text is not approved for ${notApproved.join(' and ')}. A paid run of any kind is refused until it is`;
    if (paid) refuse(line);
    notReady.push(line);
  }

  say(`  variables removed from this process, by name: ${scrubbed.length === 0 ? 'none' : scrubbed.join(', ')}`);
  const append = io?.appendFileSync ?? appendFileSync;
  const write = io?.writeFileSync ?? writeFileSync;
  const retry = { waitMs: typeof io?.waitMs === 'number' ? io.waitMs : WRITE_WAIT_MS };

  // ── the one read of the source, and every case loaded ──────────────────────────────────────────────────────────────
  const loadLines = [];
  const logLoad = (lines) => { for (const line of lines) { say(line); loadLines.push(line); } };
  let source = null;
  let sets = [];
  let trial = null;
  const versionsBy = {};
  /**
   * ONE counts page for a round, a sitting or a finishing, whatever day it was written: a page that is there stops the
   * run. So a page is never written over, and a practice round is run once (a new trial takes a new slice, where the next
   * round has a trial: a round with counts of its own has none). Asked only once the source is known to be the right file,
   * so a wrong file is called a wrong file first.
   */
  const nextHasATrial = practice && Object.hasOwn(PRACTICE_GO, Number(round) + 1) && rowsOfItsOwnOf(Number(round) + 1) === null;
  const refuseIfThePageIsThere = () => {
    const pageThere = countsPath === null ? null : existsSync(countsPath) ? path.basename(countsPath) : (pagesNamedOf(path.dirname(countsPath), pageName)[0] ?? null);
    if (pageThere !== null) refuse(`a counts page is already there (${pageThere}). Move it first: it is not written over${practice ? `, and a practice round is run once${nextHasATrial ? ' (a new trial takes a new slice: the next round)' : ''}` : ''}`);
  };
  if (practice) {
    const P = await import('./practice.mjs');
    const T = await import('./trial.mjs');
    const found = sizeAndHashOf(sourcePath);
    if (dry) {
      if (isPinnedHash(found.sha256, dry)) refuse('a dry run takes no pinned file');
      if (found.sha256 !== dry.snapshot?.sha256 || typeof dry.rowsOf !== 'function') refuse('this is not the dry run\'s made-up prices file');
    } else if (found.sha256 !== SNAPSHOT.sha256 || (SNAPSHOT.bytes !== null && found.bytes !== SNAPSHOT.bytes)) refuse(`this is not the saved prices file: its SHA-256 is ${found.sha256}, and the pinned one is ${SNAPSHOT.sha256}`);
    source = { what: 'The saved prices', name: path.basename(sourcePath), bytes: found.bytes, sha256: found.sha256 };
    refuseIfThePageIsThere();
    say(`  the saved prices: ${found.bytes} bytes, SHA-256 as pinned. Making the night's rows (this takes a while)`);
    const made = dry ? await dry.rowsOf() : await P.rowsFromSnapshotOf(sourcePath);
    const nightWrong = P.nightRefusalOf(made.night, EXAM_LAST_NIGHT);
    if (nightWrong !== null) refuse(nightWrong);
    say(`  the night: ${made.night}`);
    let placeFrom = 0;
    let refusedCases = 0;
    const packets = [];
    const short = [];
    for (const family of families) {
      const grouped = P.groupsOf(family, made.rows[family]);
      const taken = P.roundCasesOf(family, grouped.groups, round, ['p', 'q'][EXAMINED_FAMILIES.indexOf(family)]);
      for (const s of taken.short) short.push(`${family} ${s.code} holds ${s.rows} rows and can give ${s.gives} of the ${s.asked} asked`);
      // a found Diversifier's row stands in two groups: its own, and the one it reads as with its sector covered
      const inGroups = Object.entries(grouped.groups).reduce((s, [code, g]) => s + (code === P.COVERED_CODE ? 0 : g.length), 0);
      say(`  ${family}: rows that take a sentence ${inGroups}, rows that take none ${grouped.noSentence}${Object.keys(grouped.refused).length > 0 ? `, rows with no packet: ${listOf(grouped.refused)}` : ''}`);
      say(`  ${family}: by line code, rows and taken for round ${round}: ${Object.entries(taken.byCode).map(([code, c]) => `${code} ${c.rows}/${c.taken}`).join(', ')}`);
      const load = loadOf(taken.cases, { window: 'practice', placeFrom });
      logLoad(load.lines);
      placeFrom += taken.cases.length;
      refusedCases += load.refused.length;
      const versions = versionsOfLoaded(load.loaded);
      if (load.loaded.length > 0 && versions === null) refuse(`the cases of ${family} were not all built on the same versions`);
      if (versions !== null) versionsBy[family] = versions;
      const calls = callsOf(load.loaded);
      for (const c of load.loaded) packets.push(c.packet);
      sets.push({ title: `Practice, \`${family}\``, family, calls, weighted: true, screen: `practice ${family}` });
    }
    // a round with counts of its own runs whole or not at all
    if (short.length > 0) refuse(`practice round ${round} cannot be dealt whole: ${short.join('; ')} (a stock an earlier round took is passed over)`);
    if (ownRows === null) {
      const fixtureCalls = [];
      for (const c of P.fixtureCasesOf()) {
        const load = loadOf([c], { window: 'practice', placeFrom });
        logLoad(load.lines);
        placeFrom += 1;
        refusedCases += load.refused.length;
        fixtureCalls.push(...callsOf(load.loaded));
      }
      sets.push({ title: `The two made-up fixture packets (${Object.values(P.FIXTURE_CODES).join(' and ')}), counted apart`, family: null, calls: fixtureCalls, weighted: false, screen: 'the fixture packets' });
    }
    if (refusedCases > 0) refuse(`${refusedCases} practice cases did not load (the lines above name each by its place and a code)`);
    if (ownRows === null) {
      const made30 = T.trialOf(packets, dry && Array.isArray(dry.templates) ? { templates: dry.templates } : undefined);
      if (made30.short.length > 0) refuse(`the planted-fault trial is short: ${made30.short.length} of its ${JUDGE_BAR.planted + JUDGE_BAR.clean} places could not be filled on this round's packets`);
      if (made30.oneWording.length > 0) refuse(`the planted-fault trial holds a kind the checks cannot catch in one wording only (${made30.oneWording.join(', ')}) on this round's packets: each is planted in more than one`);
      trial = { entries: made30.entries, packets, short: made30.short, refusedByChecks: made30.refusedByChecks };
      say(`  the planted-fault trial: ${made30.entries.filter((e) => e.planted).length} planted and ${made30.entries.filter((e) => !e.planted).length} clean sentences, each passed the checks on its packet`);
    } else say('  the planted-fault trial: none in this round');
  } else {
    // the one read of the pack: its bytes, whole, into this process and nowhere else
    const bytes = readFileSync(sourcePath);
    const sha256 = sha256Of(bytes);
    if (dry && isPinnedHash(sha256, dry)) refuse('a dry run takes no pinned file');
    const pinnedPack = pinCheckOf(bytes, expected);
    if (!pinnedPack.ok) {
      if (pinnedPack.refused === 'not_pinned') refuse('this pack is not pinned yet: a sitting takes only a pinned pack (check-pack reads a pack with no pin)');
      if (pinnedPack.refused === 'bytes') refuse(`this is not the pack: it is ${pinnedPack.found.bytes} bytes, and the pack is ${expected.bytes}`);
      refuse(`this is not the pack: its SHA-256 is ${pinnedPack.found.sha256}, and the pack's is ${expected.sha256}`);
    }
    source = { what: 'The pack', name: expected.pack, bytes: bytes.length, sha256 };
    refuseIfThePageIsThere();
    const doc = docOf(bytes);
    if (!doc.ok) refuse(DOC_REFUSALS[doc.refused]);
    const load = loadOf(doc.cases, { stampVersions: doc.stampVersions, window: 'exam', lastNight: examLastNightOf(dry) });
    logLoad(load.lines);
    if (load.refused.length > 0) refuse(`${load.refused.length} of ${doc.cases.length} cases did not load (the lines above name each by its place and a code)`);
    if (load.family !== expected.family) refuse(`the pack's cases are not of the family its name says (${expected.family})`);
    const calls = callsOf(load.loaded);
    if (calls.length !== expected.calls) refuse(`the pack asks for ${calls.length} calls, and its pin says ${expected.calls}`);
    versionsBy[expected.family] = versionsOfLoaded(load.loaded);
    const s = summaryOf(load.loaded);
    say(`  cases ${s.cases}, calls ${s.calls} (first calls ${s.cases}, repeat calls ${s.calls - s.cases}); by line code: ${listOf(s.byCode)}; by kind: ${listOf(s.byAnswer, KINDS)}; by times called: ${timesOf(s.byTimes)}`);
    sets = [{ title: `The sitting, \`${expected.family}\``, family: expected.family, calls, weighted: false, screen: `the sitting ${expected.family}` }];
  }
  const allCalls = sets.flatMap((s) => s.calls);

  // ── the ledgers as they stand (empty at a first start) ─────────────────────────────────────────────────────────────
  const ledgerPath = { calls: path.join(printDir, LEDGER_FILES.calls), judge: path.join(printDir, LEDGER_FILES.judge) };
  // ONLY a ledger that is not there reads as empty. One that cannot be read (another program holds it) refuses the
  // finishing: read as empty it would say no call was asked, and every stored call would be asked a second time
  const storedOf = (file, what) => {
    try { return readFileSync(file, 'utf8'); } catch (err) {
      if (err?.code === 'ENOENT') return null;
      return refuse(`${what} cannot be read (${nameOf(err)}). Nothing is asked while what was already asked is not known: type the command again`);
    }
  };
  const stored = { calls: finishing ? storedOf(ledgerPath.calls, 'the print\'s sentence ledger') : null, judge: finishing ? storedOf(ledgerPath.judge, 'the print\'s judge ledger') : null };
  const ledgerText = { calls: stored.calls ?? '', judge: stored.judge ?? '' };
  const before = { calls: readLedgerOf(ledgerText.calls), judge: readLedgerOf(ledgerText.judge) };
  if (finishing) {
    // A ledger that holds fewer calls than the print's own end state says were made is a ledger somebody took away or
    // cut short: read as it lies, every missing call would be asked a second time. (Each part's end state counts the
    // whole ledger, so the largest count is the one to hold it to.)
    const ends = readdirSync(printDir).filter((name) => /^end(\.part\d+)?\.json$/.test(name));
    const madeBefore = { calls: 0, judge: 0 };
    for (const name of ends) {
      let was = null;
      try { was = JSON.parse(readFileSync(path.join(printDir, name), 'utf8')); } catch { refuse(`the print's end state (${name}) cannot be read. Nothing is asked while what was already asked is not known`); }
      madeBefore.calls = Math.max(madeBefore.calls, Number.isSafeInteger(was?.sentenceCalls) ? was.sentenceCalls : 0);
      madeBefore.judge = Math.max(madeBefore.judge, Number.isSafeInteger(was?.judgeCalls) ? was.judgeCalls : 0);
    }
    for (const [which, what] of [['calls', 'sentence'], ['judge', 'judge']]) {
      if (before[which].callsMade >= madeBefore[which]) continue;
      refuse(`the print's end state says ${madeBefore[which]} ${what} calls were made, and its ${what} ledger (${LEDGER_FILES[which]}) ${stored[which] === null ? 'is not there' : `holds ${before[which].callsMade}`}. Nothing is asked while what was already asked is not known`);
    }
    if (stored.calls === null) say(`  the print holds no sentence ledger (${LEDGER_FILES.calls}): it is read as a sitting that asked nothing`);
  }

  // ── the most the run can cost, before the first call ───────────────────────────────────────────────────────────────
  const longest = 'x'.repeat(4 * SENTENCE_MAX_CHARS);
  const judgeBodyTextOf = (judge, family, packet, sentence) => JSON.stringify(judgeBodyOf({ judge, system: judgeWordsOf(family), user: judgeUserOf(packet, sentence) }));
  const judgeCeilOf = (judge, family, packet, sentence) => judgeCeilingOf({ bodyText: judgeBodyTextOf(judge, family, packet, sentence), judge }).callMicro;
  const ceilings = [];
  let sentenceLeft = 0;
  let judgeLeft = 0;
  for (const c of allCalls) {
    const has = hasAnyLine(before.calls, c.call);
    if (!has) { ceilings.push(sentenceCeilingOf(requestOf(c.family, c.packet)).callMicro); sentenceLeft += 1; }
    const record = before.calls.answers.get(c.call) ?? null;
    if (!has || record?.outcome === 'shown') {
      for (const judge of judges) if (!hasAnyLine(before.judge, judgeKeyOf(c.call, judge.name))) { ceilings.push(judgeCeilOf(judge, c.family, c.packet, record?.shown ?? longest)); judgeLeft += 1; }
    }
  }
  for (const e of trial?.entries ?? []) for (const judge of judges) { ceilings.push(judgeCeilOf(judge, e.family, trial.packets[e.packetIndex], e.sentence)); judgeLeft += 1; }
  const already = { micro: before.calls.spentMicro + before.judge.spentMicro, calls: before.calls.callsMade + before.judge.callsMade };
  const most = mostOf({ ceilingsMicro: ceilings, capUsd: Math.max(0, capUsd - usdOf(already.micro)) });
  say(`  calls to make         ${sentenceLeft} sentence calls, at most ${judgeLeft} judge calls (${judges.map((j) => `${j.name}: ${j.id}`).join('; ')})`);
  if (finishing) say(`  already in the print  ${before.calls.callsMade} sentence calls, ${before.judge.callsMade} judge calls, $${usdOf(already.micro).toFixed(4)} (calls asked with no answer stored: ${before.calls.gaps.length + before.judge.gaps.length}, never asked again)`);
  say(`  the most it can cost  $${upToTheCent(most.mostUsd)} (by its size limits $${upToTheCent(most.byLimitsUsd)}; the cap $${capUsd.toFixed(2)}${finishing ? ', less what the print already spent' : ''})`);

  const keysPath = args.keys ?? path.join(roots[roots.length - 1], '.env.local');
  if (!paid) {
    // without the go no call is made and no key goes anywhere: each line is only looked at, so a line the paid run
    // would refuse is found now, for free. (A made-up turn needs no key: the dry run looks at no keys file.)
    if (!dry) {
      for (const name of [KEY_NAMES.sentence, KEY_NAMES.judge]) {
        const line = keyLineOf(keysPath, name);
        if (line.ok) say(`  ${name}: present (not used: no call is made without --founder-said-go)`); else notReady.push(`the key is not ready: ${line.why}`);
      }
    }
    for (const line of notReady) say(`NOT READY: ${line}`);
    say(notReady.length === 0 ? `Everything loaded. Nothing was spent: a paid run needs --founder-said-go ${expectedGo}` : 'Nothing was spent. The paid run would be refused for the lines above.');
    return notReady.length === 0 ? EXIT.ok : EXIT.refused;
  }

  // ── WITH THE GO. Before anything is spent: every place the run writes to is made and written to once ───────────────
  if (!finishing) {
    try {
      const missing = [];
      for (let at = printDir; !existsSync(at) && path.dirname(at) !== at; at = path.dirname(at)) missing.push(at);
      state.made = missing;
      mkdirSync(printDir, { recursive: true });
    } catch (err) { refuse(`the print's folder cannot be made (${nameOf(err)})`); }
  }
  try { writeTest(printDir, write, retry); } catch (err) { refuse(`the print's folder cannot be written (${nameOf(err)})`); }
  if (markerPath !== null && !finishing) { try { writeTest(path.dirname(markerPath), write, retry); } catch (err) { refuse(`the pack's folder cannot be written, so the pack cannot be marked spent (${nameOf(err)})`); } }
  try { mkdirSync(path.dirname(countsPath), { recursive: true }); writeTest(path.dirname(countsPath), write, retry); } catch (err) { refuse(`the counts page's folder cannot be written (${nameOf(err)})`); }
  const turn = dry ? dry.turn : await paidTurnOf({ keysPath, env, say });
  const ask = dry ? dry.ask : paidAskOf({ keysPath, say });
  const header = {
    title, madeUp: Boolean(dry), mode: practice ? 'practice' : 'sitting', round, commit, own, codeAsRun, versions: stampVersionsOf(versionsBy),
    models: { sentence: SENTENCE_MODEL, judges: Object.fromEntries(judges.map((j) => [j.name, j.id])) }, judgeRows: judges,
    prices: { sentence: SENTENCE_PRICE }, capUsd,
    settings: { sentenceMaxOutputTokens: SENTENCE_MAX_OUTPUT_TOKENS, callTimeoutMs: CALL_TIMEOUT_MS, shownWithinMs: SHOWN_WITHIN_MS, judgeTimeoutMs: JUDGE_TIMEOUT_MS, haltAfter: HALT_AFTER },
    source, go: args.go, startedAt: new Date(startedMs).toISOString(),
  };
  const put = (file, text) => writing(() => write(file, text), retry);
  // THE RUNNING MARK, made and never written over: while it is there and its process lives, no finishing starts on this
  // print. It is made before the pack is marked spent, so nothing that can still refuse the run comes after that marker
  if (staleMark) { try { unlinkSync(runningPath); } catch { /* gone already */ } }
  try { write(runningPath, `${JSON.stringify({ pid: process.pid, startedAt: new Date(startedMs).toISOString() })}\n`, { flag: 'wx' }); } catch (err) {
    refuse(err?.code === 'EEXIST' ? 'another run has just started on this print' : `the print's folder cannot be written (${nameOf(err)})`);
  }
  state.undo.push(runningPath);
  state.running = runningPath;
  if (!finishing) {
    const startedFile = path.join(printDir, 'started.json');
    try { put(startedFile, `${JSON.stringify(header, null, 1)}\n`); state.undo.push(startedFile); } catch (err) { refuse(`the print's folder cannot be written (${nameOf(err)})`); }
    if (trial !== null) { const file = path.join(printDir, 'trial.json'); try { put(file, `${JSON.stringify({ entries: trial.entries, refusedByChecks: trial.refusedByChecks }, null, 1)}\n`); state.undo.push(file); } catch (err) { refuse(`the print's folder cannot be written (${nameOf(err)})`); } }
    // A PACK IS SPENT AT ITS FIRST PAID CALL: the marker is written beside it before that call leaves. It is MADE, never
    // written over: of two sittings started on one pack at one moment, the second finds the first one's marker here
    if (markerPath !== null) {
      try { write(markerPath, `${JSON.stringify({ pack: expected.pack, sha256: source.sha256, print: printDir, commit, startedAt: header.startedAt }, null, 1)}\n`, { flag: 'wx' }); } catch (err) {
        if (err?.code === 'EEXIST') refuse('this pack is spent: another sitting has just been started on it');
        try { unlinkSync(markerPath); } catch { /* it was never made */ }
        refuse(`the pack cannot be marked spent (${nameOf(err)})`);
      }
    }
  }
  state.stage = 'calls';
  say(finishing ? 'The calls that were never made start now.' : 'Everything loaded. The calls start now.');

  // ── the calls ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const spend = spendOf(capUsd, already);
  state.spend = spend;
  const live = { calls: before.calls, judge: before.judge };
  const rescued = [];
  /**
   * One ledger line, added. A line that cannot be added goes to this machine's temporary folder, and the run stops.
   * A ledger whose last line was cut short (a stop in the middle of a write) gets a line feed first, and so does every
   * second try of one write: a new line never joins a fragment, which would hide it from whoever finishes the sitting.
   * `keep`: an ANSWER came, whatever the file did, so it stays in this run's counts. An ASKED line that reached no file
   * left no request, so it is in no count.
   */
  const addLine = (which, line, { keep = false } = {}) => {
    const lead = ledgerText[which] !== '' && !ledgerText[which].endsWith('\n') ? '\n' : '';
    let tries = 0;
    let ok = true;
    try { writing(() => { tries += 1; append(ledgerPath[which], `${tries > 1 ? '\n' : lead}${line}\n`); }, retry); } catch {
      ok = false;
      try {
        const dir = realOf(path.join(os.tmpdir(), `archetype-sentence-print-${startedMs}`));
        if (!inRepository(roots, dir)) { mkdirSync(dir, { recursive: true }); appendFileSync(path.join(dir, LEDGER_FILES[which]), `${line}\n`); if (!rescued.includes(dir)) rescued.push(dir); }
      } catch { /* said below: the line is in no file */ }
    }
    if (ok || keep) ledgerText[which] += `${lead}${line}\n`;
    return ok;
  };
  let stopped = null;
  const iso = () => new Date(now()).toISOString();
  const failStreak = { sentence: 0, ...Object.fromEntries(judges.map((j) => [j.name, 0])) };
  const judgeHalted = new Set();
  let made = 0;
  /** One judge call, unless the ledger has any line for it. False when the run must stop. */
  const judgeStep = async (key, judge, family, packet, sentence, about) => {
    if (hasAnyLine(live.judge, key) || judgeHalted.has(judge.name)) return true;
    // a sitting stops when its judge failed that many calls in a row AND a call is still to make: this one. (A stop
    // with nothing left to make would call a whole sitting "stopped part way".)
    if (!practice && failStreak[judge.name] >= HALT_AFTER) { stopped = { why: `the judge failed ${HALT_AFTER} calls in a row`, code: 'judge_failures' }; return false; }
    const ceiling = judgeCeilOf(judge, family, packet, sentence);
    if (!spend.mayStart(ceiling)) { stopped = { why: 'the next call could have passed the cap', code: 'cap' }; return false; }
    if (!addLine('judge', askedLineOf(key, { at: iso(), ceilingMicro: ceiling }))) { stopped = { why: 'the judge\'s ledger could not be written', code: 'ledger' }; return false; }
    live.judge.asked.set(key, { at: null, ceilingMicro: ceiling });
    const record = { ...about, ...(await judgeCallOf({ judge, family, packet, sentence, ask, now })) };
    spend.add(record.costMicro);
    live.judge.answers.set(key, record);
    if (!addLine('judge', answerLineOf(key, { at: iso(), record }), { keep: true })) { stopped = { why: 'the judge\'s ledger could not be written', code: 'ledger' }; return false; }
    failStreak[judge.name] = record.state === 'failed' ? failStreak[judge.name] + 1 : 0;
    // in practice a judge that cannot be reached is left out for the rest of the round (a sitting stops at its next call, above)
    if (practice && failStreak[judge.name] >= HALT_AFTER) { judgeHalted.add(judge.name); say(`  the judge ${judge.name} failed ${HALT_AFTER} calls in a row: it is asked no more in this round`); }
    return true;
  };

  // practice: the planted-fault trial first, in a round that has one. It needs no sentence call, and it decides the judge
  if (trial !== null) {
    trialLoop: for (const e of trial.entries) for (const judge of judges) {
      if (!(await judgeStep(judgeKeyOf(e.id, judge.name), judge, e.family, trial.packets[e.packetIndex], e.sentence, { of: 'trial', id: e.id }))) break trialLoop;
    }
    if (stopped === null) say(`  the trial's ${trial.entries.length * judges.length} judge calls are made`);
  }
  if (stopped === null) {
    callLoop: for (const c of allCalls) {
      let record = live.calls.answers.get(c.call) ?? null;
      if (record === null) {
        if (live.calls.asked.has(c.call)) continue; // asked, and no answer stored: never asked again
        // THREE FAILED CALLS IN A ROW HALT: taken here, where a call is still to make, so three failures that end the
        // pack leave a whole sitting and not one "stopped part way"
        if (failStreak.sentence >= HALT_AFTER) { stopped = { why: `${HALT_AFTER} sentence calls failed in a row`, code: 'call_failures' }; break; }
        // and a sitting whose judge is down asks for no more sentences: the next call, of either kind, is where it stops
        if (!practice && judges.some((j) => failStreak[j.name] >= HALT_AFTER)) { stopped = { why: `the judge failed ${HALT_AFTER} calls in a row`, code: 'judge_failures' }; break; }
        const ceiling = sentenceCeilingOf(requestOf(c.family, c.packet)).callMicro;
        if (!spend.mayStart(ceiling)) { stopped = { why: 'the next call could have passed the cap', code: 'cap' }; break; }
        if (!addLine('calls', askedLineOf(c.call, { at: iso(), ceilingMicro: ceiling }))) { stopped = { why: 'the ledger could not be written', code: 'ledger' }; break; }
        live.calls.asked.set(c.call, { at: null, ceilingMicro: ceiling });
        record = await sentenceCallOf({ call: c, turn, now });
        spend.add(record.costMicro);
        live.calls.answers.set(c.call, record);
        made += 1;
        say(`  call ${String(made).padStart(3, '0')} of ${String(sentenceLeft).padStart(3, '0')}  ${record.outcome}${record.outcome === 'failed' ? ` (${record.failed})` : ''}`);
        if (!addLine('calls', answerLineOf(c.call, { at: iso(), record }), { keep: true })) { stopped = { why: 'the ledger could not be written', code: 'ledger' }; break; }
        failStreak.sentence = record.outcome === 'failed' ? failStreak.sentence + 1 : 0;
      }
      // every sentence that passed the checks goes to the judge, a slow one too; a refused one never does
      if (record.outcome === 'shown') for (const judge of judges) if (!(await judgeStep(judgeKeyOf(c.call, judge.name), judge, c.family, c.packet, record.shown, { of: 'sentence', call: c.call }))) break callLoop;
    }
  }
  delete env[KEY_NAMES.sentence];

  // ── the counts, the end state, the page ────────────────────────────────────────────────────────────────────────────
  const finishedMs = now();
  const after = { calls: readLedgerOf(ledgerText.calls), judge: readLedgerOf(ledgerText.judge) };
  const judgeNames = judges.map((j) => j.name);
  const counted = sets.map((s) => ({ ...s, counts: setCountsOf({ calls: s.calls, answers: after.calls.answers, gaps: new Set(after.calls.gaps), judges: judgeNames, judgeAnswers: after.judge.answers, judgeGaps: new Set(after.judge.gaps) }) }));
  const trialCounts = trial === null ? null : { counts: trialCountsBy({ entries: trial.entries, judges: judgeNames, judgeAnswers: after.judge.answers }), short: trial.short };
  const end = {
    state: stopped === null ? 'finished' : 'stopped', why: stopped?.why ?? null, code: stopped?.code ?? null, judgesStopped: [...judgeHalted], spentMicro: spend.micro,
    sentenceCalls: after.calls.callsMade, judgeCalls: after.judge.callsMade, torn: after.calls.torn + after.judge.torn,
  };
  const stamp = {
    title, madeUp: Boolean(dry), mode: practice ? 'practice' : 'sitting', round, part, commit, versions: header.versions, checks: own.checks,
    prompts: Object.fromEntries(families.map((family) => [family, own.prompts[family]])), models: header.models, judgeWords: own.judgeWords, sentenceFolder: own.sentenceFolder, codeAsRun,
    source, capUsd, startedAt: header.startedAt, finishedAt: new Date(finishedMs).toISOString(),
  };
  const page = countsPageOf({ stamp, sets: counted, trial: trialCounts, noTrial: practice && trial === null, end });
  const suffix = part > 1 ? `.part${part}` : '';
  const notWritten = [];
  const tryPut = (file, text) => { try { put(file, text); return true; } catch (err) { notWritten.push(`${path.basename(file)} (${nameOf(err)})`); return false; } };
  tryPut(path.join(printDir, `counts${suffix}.md`), page);
  tryPut(path.join(printDir, `counts${suffix}.json`), `${JSON.stringify({ stamp, sets: counted.map((s) => ({ title: s.title, family: s.family, counts: s.counts })), trial: trialCounts, end }, null, 1)}\n`);
  tryPut(path.join(printDir, `load${suffix}.txt`), `${loadLines.join('\n')}\n`);
  tryPut(path.join(printDir, part > 1 ? `end.part${part}.json` : 'end.json'), `${JSON.stringify({ ...end, part, go: args.go, commit, finishedAt: stamp.finishedAt }, null, 1)}\n`);
  // the counts page is MADE, never written over: a page another run put there in the meantime stays as it is
  let pageWritten = true;
  try { writing(() => write(countsPath, page, { flag: 'wx' }), { ...retry, giveUp: (err) => err?.code === 'EEXIST' }); } catch (err) { pageWritten = false; notWritten.push(`${path.basename(countsPath)} (${nameOf(err)})`); }

  say('');
  for (const line of screenLinesOf(counted)) say(line);
  if (trialCounts !== null) for (const [judge, t] of Object.entries(trialCounts.counts)) say(`the trial, judge ${judge}: caught ${t.caught} of ${t.planted}; clean flagged ${t.cleanFlagged} of ${t.clean}; unreadable ${t.unreadable}; failed ${t.failed}; meets the bar: ${t.meetsTheBar ? 'yes' : 'no'}`);
  say(`calls made ${spend.calls}; ${dry ? 'would have spent' : 'spent'} $${spend.usd.toFixed(4)} of the $${capUsd.toFixed(2)} cap`);
  say(pageWritten ? `the counts page${dry ? '' : ' (to commit)'}: ${countsPath}` : 'the counts page was NOT written. Its text is counts.md, in the print');
  say(`the print (never committed): ${printDir}`);
  if (notWritten.length > 0) say(`NOT WRITTEN: ${notWritten.join(', ')}`);
  if (rescued.length > 0) say(`ledger lines that could not be added to the print are in this machine's temporary folder (never committed): ${rescued.join(', ')}`);
  if (stopped !== null) {
    say(`STOPPED part way: ${stopped.why}. Do not start it again${practice ? '' : ': only the calls never made may be finished, on the exam owner\'s word'}.`);
    return EXIT.stopped;
  }
  if (notWritten.length > 0) { say('Every call was made, but not every file was written (the lines above).'); return EXIT.stopped; }
  say(judgeHalted.size === 0 ? 'Finished: every planned call was made.' : `Finished, with a judge left out: every sentence call was made. The judge ${[...judgeHalted].join(' and ')} failed ${HALT_AFTER} calls in a row and was asked no more; the calls it was not asked are counted as not asked.`);
  return EXIT.ok;
}
