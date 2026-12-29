// scripts/plain-lines/heldOutPass.js
//
// Plain plan ideas, Part B: THE HELD-OUT PASS'S TOOL (the build prompt's B9; the plan thread's go of 27 Dec 2026,
// section 4). It runs the app's own second call, alone, over the stored tests and questions of the held-out sittings,
// and prints what the app would have stored and shown for each form, for the exam's owner to read.
//
// WHO RUNS IT. The founder, once, at a terminal, after the words version is pinned. Never the build's chat: a real run
// needs a terminal a person types at, the typed word of the go, and the model's key in the environment. The chat's
// only run of this file is the dry run on made-up forms inside its test (heldOutPass.test.js), where the model is a
// stand-in and nothing leaves the machine.
//
// WHAT IT READS. Only the records folders the founder types when it stops to ask (never a parent, never a sibling),
// and in each only the files that end in .json. Of a record it reads its case id, its run and its stored form. A form
// of an older sitting is read as the app would read it today: one stored before a sentence was read as an idea, an area
// or a company holds no such reading, and goes out with the route word `area` (directionPlans/row.js cameFromOf).
//
// THE SETTING IS TYPED (the build page of 29 Dec 2026, section 6): `both`, or `question` for the plain question alone,
// as an argument or when the tool stops to ask. It has no default, the app's own switch is never read here, and the
// screen and both files say which one ran.
//
// WHAT IT CALLS. api/_utils/plainLines/call.js runPlainCall, the app's own: the same prompt, the same 6 seconds, ONE
// attempt, the same checks (plainLinesFrom) and the same stored record (lines.js plainLinesOf). A `price` test's line
// is written by code, at no cost; its form still gets the one call that writes its question, as in the app. With
// `question` it is the call the app makes under that setting: the question alone, for every kind of test.
//
// THE MONEY. A cap in dollars, never more than $2. Before every call the tool asks whether the cap still holds if this
// call costs the most a call can (the app's own set-aside); if not it stops, and the forms left are printed as not
// run. A call whose cost is not known (it was cut off) is counted at that most.
//
// WHAT IT WRITES, in a folder OUTSIDE the repository and outside every checkout of one, and never over a file that is
// there:
//   - the exam owner's file: every form, with its stored test and question and each line as written, trimmed,
//     refused, shown. It is OPENED BEFORE THE FIRST CALL, so a folder that cannot be written costs nothing, and each
//     form is added to it as that form finishes, so a pass that is stopped keeps what it paid for. Its last line says
//     the pass ended; without that line the file was not finished (the pass stopped early, or only the closing part
//     is missing: the file's own head says how to tell). The chat does not read it back;
//   - the counts page: numbers only. No sentence, no company's name and no model line is on it or on the screen.
// If the tool fails while counting, neither file is lost: in the place of the counts stand the money and a line that
// says the counts could not be made, the screen says the money, and the run ends with 3.
// What was pinned (the words version, the hashes of the call, of the word list and of the rule files) is read ONCE,
// before the go: the screen says it then, and both files say the same pins after the pass.
//
// A change to the prompt or the rules after the pass spends the held-out side: ask before it.

import { createHash } from 'node:crypto';
import nodeFs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { MODELS, MODEL_PRICES } from '../../api/_utils/sharedResearch/modelTurn.js';
import { PLAIN_CALL_ATTEMPTS, PLAIN_CALL_MS, noCallOf, plainLinesFrom, plainReservationOf, runPlainCall } from '../../api/_utils/plainLines/call.js';
import { REFUSALS } from '../../api/_utils/plainLines/checks.js';
import { plainInputOf, plainLinesOf } from '../../api/_utils/plainLines/lines.js';
import { holdsANumber, withoutNames } from '../../api/_utils/plainLines/numbers.js';
import { PLAIN_END, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, PLAIN_WORDS_VERSION } from '../../api/_utils/plainLines/prompt.js';
import { TRADE_WORDS } from '../../api/_utils/plainLines/tradeWords.js';
import { ROW_CASES, plainViewOf } from '../../api/_utils/plainLines/view.js';
import { withoutAnswersEnd } from '../../api/_utils/plainLines/tail.js';

/** The cap is never more than this many dollars (the go's section 4). */
export const CAP_USD_MOST = 2;
/** The word the founder types to start the calls. */
export const GO_WORD = 'GO';
export const PRINT_NAME = 'plain-lines-held-out.for-exam-owner.md';
export const COUNTS_NAME = 'plain-lines-held-out.counts.md';
export const DRY_PREFIX = 'DRY-RUN.';
/** The model's key, by its name only: the tool checks that it is set and never reads it. */
export const KEY_NAME = 'CLAUDE_API_KEY';
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const KINDS = Object.freeze(['price', 'date', 'figure', 'news']);
/** THE TWO SETTINGS OF A PASS, by the app's own words for them (gate.js), each with what it writes. */
export const SETTINGS = Object.freeze({
  both: 'both lines, the plain test and the plain question',
  question: 'the plain question alone: no plain test is asked for, and code writes none',
});
/** The setting that was typed, with quote marks around it dropped, or null: a word this tool does not know, or none, is no setting. */
export const settingOf = (typed) => { const word = String(typed ?? '').trim().replace(/^['"`]+|['"`]+$/g, '').toLowerCase(); return Object.hasOwn(SETTINGS, word) ? word : null; };
/** A shown plain test is long over this many characters: the counts page says how many of the model's are. */
export const LONG_TEST = 90;
/** Why a form was not run: the cap would not hold one more call. The tool's own word, never stored by the app. */
export const CAP_REACHED = 'cap_reached';
/** Why a form has no lines in the print: the tool itself failed on it. The pass goes on with the next form. */
export const TOOL_ERROR = 'tool_error';
/** The last line of the exam owner's file. A file that does not end with it is of a pass that stopped early. */
export const END_LINE = 'END OF THE PASS';
/** The files that hold the call's rules: its words, its checks, its money codes, its numbers, its readings, its tail, its word list, its lines, its views. */
export const RULE_FILES = Object.freeze(['call.js', 'checks.js', 'lines.js', 'moneyCodes.js', 'numbers.js', 'prompt.js', 'readings.js', 'tail.js', 'tradeWords.js', 'view.js']);
/**
 * The files those ten load from OUTSIDE their own folder, by their path in the repository: the question's length and
 * the test's kinds, the company's short name, the reading of a company's name and the honesty words, the two company
 * lists, the route word, the model's name and the set-aside. A change to one of them can change a check, so they are
 * pinned too, by a hash of their own. heldOutPass.test.js reads this list from the rule files' own import lines.
 * What these files load IN TURN (the stock lists' data among it) is pinned by no hash: the commit the pass ran on is
 * its pin, and the run stop's page records it.
 */
export const RULE_LOADS = Object.freeze([
  'api/_utils/directionPlans/row.js',
  'api/_utils/sharedResearch/companies.js',
  'api/_utils/sharedResearch/form.js',
  'api/_utils/sharedResearch/formSpend.js',
  'api/_utils/sharedResearch/modelTurn.js',
  'api/_utils/sharedResearch/sessionUniverse.js',
  'src/constants/companyShortName.js',
  'src/constants/sharedResearch.js',
]);
/** Lines typed before a question was shown may still be on their way in: the tool waits this long for them, then throws them away. */
export const TYPED_AHEAD_SETTLE_MS = 400;

/**
 * The most one call can cost, in dollars: the app's own set-aside for it (call.js plainReservationOf), priced as the
 * player's spend record prices a set-aside, with every input token at the dearest input rate (1.25 times the base).
 */
export function mostOneCallUsd() {
  const { model } = plainReservationOf();
  const price = MODEL_PRICES[model.id];
  return Math.round(model.maxInputTokens * price.inputPerMTok * 1.25 + model.maxOutputTokens * price.outputPerMTok) / 1e6;
}

const sha12 = (text) => createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 12);
/**
 * One short hash over the text of the rule files, by name and in RULE_FILES' order, with line ends made the same on
 * every machine. A change to a check, a number rule, the tail rule or a view after the pass shows as another hash.
 */
export function rulesHashOf(fs = nodeFs, dir = path.join(REPO_ROOT, 'api', '_utils', 'plainLines')) {
  const hash = createHash('sha256');
  for (const name of RULE_FILES) hash.update(`${name}\n${String(fs.readFileSync(path.join(dir, name), 'utf8')).replace(/\r\n/g, '\n')}\n`, 'utf8');
  return hash.digest('hex').slice(0, 12);
}
/** One short hash over the text of the files the rule files load from outside their folder (RULE_LOADS), the same way. */
export function loadsHashOf(fs = nodeFs, root = REPO_ROOT) {
  const hash = createHash('sha256');
  for (const name of RULE_LOADS) hash.update(`${name}\n${String(fs.readFileSync(path.join(root, ...name.split('/')), 'utf8')).replace(/\r\n/g, '\n')}\n`, 'utf8');
  return hash.digest('hex').slice(0, 12);
}
/**
 * What was pinned when the pass ran: the words version, a short hash of each part of the call and of the word list,
 * one over the rule files and one over the files those load from outside their folder.
 */
export function pinsOf() {
  return {
    wordsVersion: PLAIN_WORDS_VERSION,
    model: MODELS.step,
    systemBoth: sha12(PLAIN_SYSTEM_BOTH),
    systemQuestion: sha12(PLAIN_SYSTEM_QUESTION),
    schemaBoth: sha12(JSON.stringify(PLAIN_SCHEMA_BOTH)),
    schemaQuestion: sha12(JSON.stringify(PLAIN_SCHEMA_QUESTION)),
    tradeWords: sha12(JSON.stringify(TRADE_WORDS)),
    rules: rulesHashOf(),
    loads: loadsHashOf(),
    callMs: PLAIN_CALL_MS,
    attempts: PLAIN_CALL_ATTEMPTS,
  };
}

const text = (v) => (typeof v === 'string' && v.trim() !== '' ? v : null);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const usd = (n) => `$${(Math.round(n * 1e6) / 1e6).toFixed(6)}`;
/** A failure by its name and code: never its message, which could hold a path or a word of a form. */
const nameOf = (err) => `${typeof err?.name === 'string' && err.name ? err.name : 'Error'}${typeof err?.code === 'string' && err.code ? ` ${err.code}` : ''}`;

/**
 * The real path of `p`: of the deepest part of it that is there, with what is not there yet after it. So a link
 * above a folder that is still to be made is followed, as making the folder would follow it.
 */
export function realOf(p, fs = nodeFs) {
  let at = path.resolve(p);
  const rest = [];
  for (;;) {
    try { return path.join(fs.realpathSync(at), ...rest); } catch { /* not there: the folder above is tried */ }
    const above = path.dirname(at);
    if (above === at) return path.join(at, ...rest);
    rest.unshift(path.basename(at));
    at = above;
  }
}

/** Is `child` the folder `parent` or inside it? By the real paths, so a link into the repository is inside it too. */
export function isInside(child, parent, fs = nodeFs) {
  const rel = path.relative(realOf(parent, fs), realOf(child, fs));
  // outside: the folder above (".."), a path that climbs ("../x"), or another drive. A NAME that begins with two dots is inside
  return rel === '' || !(rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel));
}

/**
 * Does `p`, or a folder above it, hold `.git`? Then it lies in a checkout of some repository: this one's main folder
 * and every other worktree of it are found this way, whichever checkout the tool is started from.
 */
export function inACheckout(p, fs = nodeFs) {
  let at = realOf(p, fs);
  for (;;) {
    if (fs.existsSync(path.join(at, '.git'))) return true;
    const above = path.dirname(at);
    if (above === at) return false;
    at = above;
  }
}

/** Can `p` be made as a folder? Its deepest part that is there must be a folder: a path through a file, or on a drive that is not there, cannot. */
export function canBeAFolder(p, fs = nodeFs) {
  let at = path.resolve(p);
  for (;;) {
    if (fs.existsSync(at)) { try { return fs.statSync(at).isDirectory(); } catch { return false; } }
    const above = path.dirname(at);
    if (above === at) return false;
    at = above;
  }
}

/** The sitting a records folder belongs to, as its two folders above say it ("form-x/run-20261212"); else the folder's own name. */
export function sittingOf(folder) {
  const parts = path.resolve(folder).split(/[\\/]/).filter(Boolean);
  return parts.at(-1) === 'records' && parts.length >= 3 ? `${parts.at(-3)}/${parts.at(-2)}` : parts.at(-1) ?? 'unnamed';
}

/**
 * The stored forms of one records folder: every .json file directly in it, by name. A file that cannot be read as a
 * record is counted and passed over. Nothing but this one folder is opened.
 * @returns {{ sitting: string, files: number, unreadable: number, forms: Array<{ sitting, caseId, run, state, form, offerId }> }}
 */
export function readRecords(folder, fs = nodeFs) {
  const sitting = sittingOf(folder);
  const names = fs.readdirSync(folder).filter((n) => n.toLowerCase().endsWith('.json')).sort();
  const forms = [];
  let unreadable = 0;
  for (const name of names) {
    let rec;
    try { rec = JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')); } catch { unreadable += 1; continue; }
    const session = isObject(rec) && isObject(rec.stored) && isObject(rec.stored.session) ? rec.stored.session : null;
    if (session === null) { unreadable += 1; continue; }
    const form = isObject(session.form) ? session.form : null;
    forms.push({ sitting, caseId: text(rec.caseId) ?? '(no case id)', run: Number.isFinite(rec.run) ? rec.run : null, state: text(form?.state) ?? 'none', form, offerId: text(session.offerId) });
  }
  forms.sort((a, b) => (a.caseId < b.caseId ? -1 : a.caseId > b.caseId ? 1 : (a.run ?? 0) - (b.run ?? 0)));
  return { sitting, files: names.length, unreadable, forms };
}

const symbolOf = (form) => String(form?.choice?.symbol ?? '').trim().toUpperCase();
/** Does a form get plain lines? The same question the app asks (lines.js plainInputOf). */
const getsLines = (f) => f.state === 'complete' && plainInputOf(f.form, { offerId: f.offerId }) !== null;

/**
 * What a form the tool failed on had already cost, so the print and the counts keep it:
 *   null                no call was started for it;
 *   { how: 'unknown' }  a call may have been made and never came back to the tool: it is counted at the most a call
 *                       can cost;
 *   { how, call, written }  its call came back before the tool failed, and `how` says WHAT came back: 'answered' (a
 *                       whole answer: what the model wrote is kept, as it came and unchecked), 'not_whole' (an answer
 *                       that no line was taken from) or 'ended' (the call was cut off or failed: no answer came). The
 *                       call is kept as it was, its cost counted as it was known, else at the most.
 */
function paidOf({ calling, outcome }) {
  if (!calling) return null;
  if (outcome === null) return { how: 'unknown', call: null, written: null };
  if (outcome.call.made !== true) return null;
  const out = outcome.output;
  const how = out !== null ? 'answered' : outcome.call.failed === 'bad_answer' ? 'not_whole' : 'ended';
  return { how, call: outcome.call, written: out === null ? null : { test: out.plainTest ?? null, question: out.plainQuestion ?? null } };
}
/** What came back from the call of a form the tool then failed on, in the counts' own words. */
const TOOL_FAILED_AFTER = Object.freeze({
  unknown: 'the call did not answer here',
  answered: 'the call had answered',
  not_whole: 'the call had answered with an answer that was not whole',
  ended: 'the call had ended with no answer (cut off or failed)',
});

/**
 * Run the call over the forms, one at a time, under the cap. `onRow(row, n, of)` is called as each form finishes; if it
 * throws, the pass stops there: no further call is made, and what was counted against the cap so far is still answered.
 * @param {object} a
 * @param {Array} a.forms  readRecords(...).forms, of every folder
 * @param {number} a.capUsd
 * @param {'both'|'question'} a.setting  which lines the pass writes. It has no default: a pass with none does not start
 * @param {Set<string>} [a.marked]  symbols whose forms are marked and counted apart
 * @param {Function} [a.turn]  the model adapter; left out, the app's own (a real call)
 * @returns {Promise<{ rows: Array, spentUsd: number, stoppedAtCap: boolean, stoppedEarly: null | { after: number, error: string } }>}
 *   `stoppedEarly.after`: how many forms `onRow` took before it failed (the last of `rows` is the one it failed on)
 */
export async function passOver({ forms, capUsd, setting, marked = new Set(), turn = undefined, now = Date.now, onRow = () => {} }) {
  if (!Object.hasOwn(SETTINGS, setting)) throw new Error('plain lines: a pass needs its setting, both or question');
  // the app's own argument for it (gate.js plainTestsOn): is a plain test wanted?
  const tests = setting === 'both';
  const most = mostOneCallUsd();
  const rows = [];
  let spentUsd = 0;
  let stoppedAtCap = false;
  for (const item of forms) {
    // a marked symbol's form is marked whether or not it gets plain lines
    const symbol = symbolOf(item.form);
    const isMarked = symbol !== '' && marked.has(symbol);
    let row;
    let input = null;
    let outcome = null;
    let calling = false;
    try {
      input = item.state === 'complete' ? plainInputOf(item.form, { offerId: item.offerId }) : null;
      if (input === null) {
        row = { ...item, setting, input: null, record: null, view: null, marked: isMarked, notRun: item.state === 'complete' ? 'no_plain_input' : 'not_complete' };
      } else {
        const startedAt = new Date(now()).toISOString();
        if (stoppedAtCap || spentUsd + most > capUsd) {
          stoppedAtCap = true;
          outcome = noCallOf(CAP_REACHED);
        } else {
          // the app's own call: its prompt, its 6 seconds, one attempt
          calling = true;
          outcome = await runPlainCall({ input, tests, budgetMs: PLAIN_CALL_MS, ...(turn ? { turn } : {}), now });
          if (outcome.call.made) spentUsd += Number.isFinite(outcome.call.costUsd) ? outcome.call.costUsd : most;
        }
        const lines = plainLinesFrom({ input, tests, outcome });
        const record = plainLinesOf({ form: item.form, input, test: lines.test, testBy: lines.testBy, question: lines.question, call: outcome.call, wordsVersion: PLAIN_WORDS_VERSION, startedAt, at: new Date(now()).toISOString() });
        const view = plainViewOf({ plainLines: record, wrongIf: item.form.fields.wrongIf, question: item.form.fields.question, tests });
        row = { ...item, setting, input, record, view, marked: isMarked, notRun: outcome.call.why === CAP_REACHED ? CAP_REACHED : null };
      }
    } catch (err) {
      // the tool failed on this one form: it is printed as that and the pass goes on. A call that may have been made
      // and whose cost was never counted is counted at the most a call can cost; a call that had answered was counted
      // above, and what it cost and what the model wrote are kept with the row (paidOf).
      if (calling && outcome === null) spentUsd += most;
      row = { ...item, setting, input, record: null, view: null, marked: isMarked, notRun: TOOL_ERROR, error: nameOf(err), paid: paidOf({ calling, outcome }) };
    }
    rows.push(row);
    // when the print cannot be added to, the pass stops and no further call is made; the money so far is answered
    try {
      onRow(row, rows.length, forms.length);
    } catch (err) {
      return { rows, spentUsd: Math.round(spentUsd * 1e6) / 1e6, stoppedAtCap, stoppedEarly: { after: rows.length - 1, error: nameOf(err) } };
    }
  }
  return { rows, spentUsd: Math.round(spentUsd * 1e6) / 1e6, stoppedAtCap, stoppedEarly: null };
}

// ── the counts: numbers only ─────────────────────────────────────────────────

const add = (bag, key, n = 1) => { bag[key] = (bag[key] ?? 0) + n; };
const shownBag = (bag) => Object.entries(bag).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k} ${v}`).join('; ') || 'none';
const outcomeOf = (line) => (line.shown !== null ? 'shown' : line.refused?.reason === 'missing' ? `missing (${line.refused.category ?? 'no reason'})` : `refused: ${line.refused?.reason ?? 'unknown'}`);
/**
 * What the row and the guide's sheet would show for a form: the plain clause after "Wrong if"; the plain clause under
 * the card's title, when it leaves a number or a day out (the founder's yes of 29 Dec 2026); or today's line and why.
 */
const rowShowsOf = (view) => (view?.test?.case === ROW_CASES.KEEPS_ALL ? 'the plain clause, after "Wrong if"'
  : view?.test?.case === ROW_CASES.LEAVES_ONE_OUT ? 'the plain clause, under "What could go wrong" (it leaves a number or a day out)'
    : 'today\'s line (no plain line)');
/** A plain test that nobody was asked for: this pass is over the question alone. It is no line of anybody's, and no refusal. */
const notAskedFor = (line) => line.refused?.category === 'question_alone';
/**
 * How long a line of the model's is, in characters, AS THE APP'S CHECK MEASURES IT: the end of the answer that is
 * dropped before the checks, and the plain spaces at either end, are no part of it. (A line over 1,000 characters is
 * stored cut at 1,000, and measures that.)
 */
const lengthOf = (written) => [...withoutAnswersEnd(written).text.replace(/^ +| +$/g, '')].length;

/** Every count the pass reports, for one set of rows. Holds numbers and the tool's own fixed labels, nothing else. */
export function countsOf(rows) {
  const c = {
    records: rows.length, byState: {}, getPlainLines: 0, notRun: {}, toolFailedAfterCall: {}, blockNotBuilt: 0, blockNoted: 0, capStoppedByKind: {}, byKind: {}, bySitting: {},
    calls: 0, callFailed: {}, timeouts: 0, noCall: {}, costKnown: 0, costKnownUsd: 0, costUnknown: 0, elapsedMs: [],
    testBy: {}, test: {}, testByKind: {}, testRefusedCategory: {}, testTrimmed: {}, question: {}, questionByKind: {}, questionRefusedCategory: {}, questionTrimmed: {},
    codeTest: {}, modelTest: {}, modelShown: 0, modelShownLong: 0, modelLengths: [], modelSaidNone: 0, noEvent: 0, noEventCategory: {}, staleTest: 0, staleQuestion: 0,
    testHoldsNumber: {}, questionHoldsNumber: {}, rowShows: {}, rowShowsByKind: {},
  };
  for (const row of rows) {
    add(c.byState, row.state);
    if (row.blockError) { c.blockNotBuilt += 1; if (row.blockNoted) c.blockNoted += 1; }
    if (row.record === null) {
      add(c.notRun, row.notRun);
      // a form the tool failed on, whose stored form does get plain lines, is one of the forms that get them: the count
      // is of the stored forms, as its label says, and matches what the screen said before the go
      if (row.notRun === TOOL_ERROR && row.input) {
        c.getPlainLines += 1;
        add(c.byKind, row.input.test.check);
        add(c.bySitting, `${row.sitting}: ${row.input.test.check}`);
      }
      // a form the tool failed on after a call was started for it: the call and its money are counted here, as the cap
      // counted them; its lines were never checked and are in no count of lines, numbers or rows
      const paid = row.paid ?? null;
      if (paid !== null) {
        c.calls += 1;
        add(c.toolFailedAfterCall, TOOL_FAILED_AFTER[paid.how]);
        if (paid.call?.failed) add(c.callFailed, paid.call.failed);
        if (paid.call?.timedOut) c.timeouts += 1;
        if (paid.call && paid.call.costUsd !== null) { c.costKnown += 1; c.costKnownUsd += paid.call.costUsd; } else c.costUnknown += 1;
        if (paid.call && paid.call.elapsedMs !== null) c.elapsedMs.push(paid.call.elapsedMs);
      }
      continue;
    }
    const kind = row.input.test.check;
    c.getPlainLines += 1;
    add(c.byKind, kind);
    add(c.bySitting, `${row.sitting}: ${kind}`);
    // a form the cap never ran was neither refused nor shown: it is counted here and in no line below
    if (row.notRun === CAP_REACHED) { add(c.notRun, CAP_REACHED); add(c.capStoppedByKind, kind); continue; }
    const { call, test, question } = row.record;
    // the company's own name holds no number of the line (the checks read a line the same way)
    const own = row.input.company.written;
    if (call.made) {
      c.calls += 1;
      if (call.failed) add(c.callFailed, call.failed);
      if (call.timedOut) c.timeouts += 1;
      if (call.costUsd === null) c.costUnknown += 1; else { c.costKnown += 1; c.costKnownUsd += call.costUsd; }
      if (call.elapsedMs !== null) c.elapsedMs.push(call.elapsedMs);
    } else {
      add(c.noCall, call.why ?? 'no reason');
    }
    add(c.testBy, notAskedFor(test) ? 'nobody (the question alone)' : test.by);
    add(c.test, outcomeOf(test));
    add(c.testByKind, `${kind}: ${outcomeOf(test)}`);
    if (test.refused && test.refused.reason !== 'missing' && test.refused.category) add(c.testRefusedCategory, `${test.refused.reason}: ${test.refused.category}`);
    if (test.trimmed) add(c.testTrimmed, test.trimmed);
    // CODE'S LINES AND THE MODEL'S, APART: a price test's line is code's, always of one form, and only the model's say
    // how well the words work. A length is of a line the model wrote as a warning: its one word "none" is not one
    if (!notAskedFor(test)) add(test.by === 'code' ? c.codeTest : c.modelTest, outcomeOf(test));
    if (test.by === 'model') {
      if (test.shown !== null) { c.modelShown += 1; if ([...test.shown].length > LONG_TEST) c.modelShownLong += 1; }
      if (test.refused?.category === 'said_none') c.modelSaidNone += 1;
      else if (typeof test.written === 'string') c.modelLengths.push(lengthOf(test.written));
    }
    if (test.refused?.reason === 'no_event') { c.noEvent += 1; add(c.noEventCategory, test.refused.category ?? 'no category'); }
    if (test.refused?.reason === 'stale_time') c.staleTest += 1;
    if (question.refused?.reason === 'stale_time') c.staleQuestion += 1;
    add(c.question, outcomeOf(question));
    add(c.questionByKind, `${kind}: ${outcomeOf(question)}`);
    if (question.refused && question.refused.reason !== 'missing' && question.refused.category) add(c.questionRefusedCategory, `${question.refused.reason}: ${question.refused.category}`);
    if (question.trimmed) add(c.questionTrimmed, question.trimmed);
    if (test.shown !== null) add(c.testHoldsNumber, `${kind}: ${holdsANumber(withoutNames(test.shown, own)) ? 'holds a number or a day' : 'holds none'}`);
    if (question.shown !== null) add(c.questionHoldsNumber, `${kind}: ${holdsANumber(withoutNames(question.shown, own)) ? 'holds a number or a day' : 'holds none'}`);
    add(c.rowShows, rowShowsOf(row.view));
    add(c.rowShowsByKind, `${kind}: ${rowShowsOf(row.view)}`);
  }
  c.costKnownUsd = Math.round(c.costKnownUsd * 1e6) / 1e6;
  return c;
}

function spreadOf(xs, [least, middle, most] = ['least', 'middle', 'most']) {
  if (xs.length === 0) return 'none';
  const s = [...xs].sort((a, b) => a - b);
  return `${least} ${s[0]}; ${middle} ${s[Math.floor(s.length / 2)]}; ${most} ${s.at(-1)}`;
}

function countLines(c, label) {
  return [
    `### ${label}`,
    '',
    `- records read: ${c.records}; by the form's state: ${shownBag(c.byState)}`,
    `- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): ${c.getPlainLines}`,
    `- forms not carried through the call and its checks, and why (a form the tool failed on may still have had its call made and paid for: the next line counts those): ${shownBag(c.notRun)}`,
    `- forms the tool failed on after a call was started for them, by what came back from the call (the call and its money are in the counts of calls below; their lines are in none of the counts of lines, numbers and rows): ${shownBag(c.toolFailedAfterCall)}`,
    `- forms whose block the tool could not build for the exam owner's file: ${c.blockNotBuilt}; of them, with a note in that file in their place: ${c.blockNoted} (each is counted on this page as any other form is)`,
    `- forms the cap never ran, by kind (they are in none of the counts of calls, lines, numbers and rows below): ${shownBag(c.capStoppedByKind)}`,
    `- stored tests by kind: ${shownBag(c.byKind)}`,
    `- stored tests by kind, for each sitting: ${shownBag(c.bySitting)}`,
    `- calls made (one that may have been made and did not answer the tool counts as one; the call of a form the tool then failed on is among them): ${c.calls}; timeouts: ${c.timeouts}; failed, by reason: ${shownBag(c.callFailed)}; no call, by reason: ${shownBag(c.noCall)}`,
    `- calls whose cost is known: ${c.costKnown}, ${usd(c.costKnownUsd)} in all; calls whose cost is not known (counted at the most one call can cost): ${c.costUnknown}`,
    `- elapsed time of the calls, in milliseconds: ${spreadOf(c.elapsedMs)}`,
    `- the plain test, whose line it is to write (a line that was not kept or not built is counted here too: the next line says how each one ended): ${shownBag(c.testBy)}`,
    `- the plain test: ${shownBag(c.test)}`,
    `- the plain test, by kind: ${shownBag(c.testByKind)}`,
    `- the plain test, code's lines alone (tests of kind price): ${shownBag(c.codeTest)}`,
    `- the plain test, the model's lines alone (every other kind): ${shownBag(c.modelTest)}`,
    `- shown plain tests the model wrote that are over ${LONG_TEST} characters: ${c.modelShownLong}, out of the ${c.modelShown} of the model's that are shown`,
    `- the length, in characters, of the plain tests the model wrote, shown and refused, as the check measures it (its answer "none" is no such line and is not measured: ${c.modelSaidNone}): ${spreadOf(c.modelLengths, ['shortest', 'middle', 'longest'])}; measured: ${c.modelLengths.length}`,
    `- plain tests refused as no event (no_event): ${c.noEvent}; by category: ${shownBag(c.noEventCategory)}`,
    `- lines refused for words of time that go stale (stale_time): plain tests ${c.staleTest}; plain questions ${c.staleQuestion}`,
    `- the plain test's refusals, by reason and category: ${shownBag(c.testRefusedCategory)}`,
    `- the plain test, a tail dropped before the checks, by category: ${shownBag(c.testTrimmed)}`,
    `- the plain question: ${shownBag(c.question)}`,
    `- the plain question, by the test's kind: ${shownBag(c.questionByKind)}`,
    `- the plain question's refusals, by reason and category: ${shownBag(c.questionRefusedCategory)}`,
    `- the plain question, a tail dropped before the checks, by category: ${shownBag(c.questionTrimmed)}`,
    `- shown plain tests that hold a number or a day, by kind: ${shownBag(c.testHoldsNumber)}`,
    `- shown plain questions that hold a number or a day, by the test's kind: ${shownBag(c.questionHoldsNumber)}`,
    `- what the Plans tab's row and the guide's sheet would show: ${shownBag(c.rowShows)}`,
    `- the same, by kind: ${shownBag(c.rowShowsByKind)}`,
    '',
  ];
}

/** Which setting ran, for the screen and for both files. */
const settingLineOf = (setting) => `the setting of this pass, as it was typed: ${setting} (${SETTINGS[setting] ?? 'a setting this tool does not know'}); the app's own switch is not read`;
/** The head both files open with: what ran, what was pinned, and the money. Numbers and fixed words only. */
const moneyOf = ({ spentUsd, stoppedAtCap }) => `counted against the cap: ${usd(spentUsd)}; stopped at the cap: ${stoppedAtCap ? 'YES, the forms left were not run' : 'no'}`;
/**
 * `spentUsd` left out: the head of a file opened before the first call, which says what the cap is and not yet what
 * was spent. `pins`: what was pinned. THE RUN TAKES THE PINS ONCE, BEFORE THE GO, and hands the same ones to every
 * page (the sixth review): no page reads a rule file again after the calls, so a file that can no longer be read by
 * then costs no page, and each page says the pins the screen said before the go.
 */
function headOf({ dry, at, folders, capUsd, setting, spentUsd = undefined, stoppedAtCap = false, markedCount, pins = pinsOf() }) {
  const p = pins;
  return [
    dry ? '**DRY RUN ON MADE-UP FORMS. No model was called and nothing here is a result.**' : '**The held-out pass. One pass only: a change to the prompt or the rules after it spends the held-out side.**',
    '',
    `- when: ${at}`,
    `- ${settingLineOf(setting)}`,
    `- words version: ${p.wordsVersion}; model: ${p.model}; the call's time: ${p.callMs} milliseconds, ${p.attempts} attempt`,
    `- the call's words, by a short hash: both lines ${p.systemBoth}, the question alone ${p.systemQuestion}; its answer's shape: both lines ${p.schemaBoth}, the question alone ${p.schemaQuestion}; the closed word list: ${p.tradeWords}`,
    `- the ${RULE_FILES.length} rule files (${RULE_FILES.join(', ')}), by one short hash over their text: ${p.rules}`,
    `- the ${RULE_LOADS.length} files those load from outside their folder (${RULE_LOADS.join(', ')}), by one short hash over their text: ${p.loads}. What these load in turn (the stock lists' data among it) is pinned by no hash: the commit the pass ran on is its pin`,
    `- records folders read: ${folders.length}; files that end in .json: ${folders.reduce((n, f) => n + f.files, 0)}; files that could not be read as a record: ${folders.reduce((n, f) => n + f.unreadable, 0)}`,
    `- the cap: ${usd(capUsd)}; the most one call can cost: ${usd(mostOneCallUsd())}${spentUsd === undefined ? '' : `; ${moneyOf({ spentUsd, stoppedAtCap })}`}`,
    `- symbols typed to be marked and counted apart: ${markedCount}`,
    '',
  ];
}

/**
 * The counts page: numbers only. `stoppedEarly`: the pass stopped before its last form, and after which one;
 * `printClosed: false`: the pass ran to its end and the exam owner's file could not be given its closing part.
 */
export function countsPageOf({ rows, stoppedEarly = null, printClosed = true, ...head }) {
  const markedRows = rows.filter((r) => r.marked);
  return [
    `# Plain lines, the held-out pass: counts${head.dry ? ' (DRY RUN)' : ''}`,
    '',
    ...headOf({ ...head, markedCount: head.markedSymbols }),
    ...(stoppedEarly ? [`**THE PASS STOPPED EARLY: the exam owner's file could not be added to after form ${stoppedEarly.after} (${stoppedEarly.error}). No further call was made. The counts below hold the ${rows.length} forms that were worked on, the last of which is not in that file, or only in part.**`, ''] : []),
    ...(printClosed ? [] : [`**The pass ran to its end, but the exam owner's file could not be given its closing part: it holds every form and does not end with "${END_LINE}".**`, '']),
    'This page holds numbers and the tool\'s own fixed words. It holds no sentence, no company\'s name and no line a model wrote.',
    '',
    ...countLines(countsOf(rows), 'Every form'),
    ...countLines(countsOf(rows.filter((r) => !r.marked)), 'Forms of the symbols that were not marked'),
    ...countLines(countsOf(markedRows), 'Forms of the marked symbols, counted apart'),
    `Refusals in total, by reason, ${head.setting === 'question' ? 'the plain question alone (no plain test was asked for)' : 'the test and the question together'}: ${shownBag(refusalsOf(rows))}`,
    '',
  ].join('\n');
}

/** Said where the counts page's own counts could not be made and the exam owner's file was already given its closing counts. */
const CLOSING_COUNTED_LINE = 'The exam owner\'s file holds its closing counts: they were made and added before this failure.';
/** What stands where the counts would, when the tool failed while counting. `error`: the failure's name, never its words. */
const uncountedLineOf = (error, forms) => `**THE COUNTS COULD NOT BE MADE: the tool failed while counting (${error}). The money does not depend on them: it was counted as each call was made. Forms worked on: ${forms}.**`;

/**
 * The page that stands for the counts page when the counts themselves could not be made: its head, with the money,
 * and what happened. Numbers and the tool's own fixed words only. `closingCounted`: the exam owner's file was given
 * its closing part WITH its counts before this failure, and the page says so.
 */
export function uncountedPageOf({ rows, error, stoppedEarly = null, printClosed = true, closingCounted = false, ...head }) {
  return [
    `# Plain lines, the held-out pass: counts${head.dry ? ' (DRY RUN)' : ''}`,
    '',
    ...headOf({ ...head, markedCount: head.markedSymbols }),
    uncountedLineOf(error, rows.length),
    '',
    ...(closingCounted ? [CLOSING_COUNTED_LINE, ''] : []),
    ...(stoppedEarly ? [`**THE PASS STOPPED EARLY: the exam owner's file could not be added to after form ${stoppedEarly.after} (${stoppedEarly.error}). No further call was made. The last of the forms worked on is not in that file, or only in part.**`, ''] : []),
    ...(printClosed ? [] : [`**The pass ran to its end, but the exam owner's file could not be given its closing part: it holds every form and does not end with "${END_LINE}".**`, '']),
    'This page holds numbers and the tool\'s own fixed words. It holds no sentence, no company\'s name and no line a model wrote.',
    '',
  ].join('\n');
}

/**
 * Refusals in total, by reason's code, over both lines. A form the cap never ran was not refused, and neither was a
 * plain test that nobody was asked for (a pass over the question alone): they are not in them.
 */
export function refusalsOf(rows) {
  const bag = Object.fromEntries(REFUSALS.map((r) => [r, 0]));
  for (const row of rows) for (const line of row.record && row.notRun !== CAP_REACHED ? [row.record.test, row.record.question] : []) if (line.refused && !notAskedFor(line)) add(bag, line.refused.reason);
  return bag;
}

// ── the exam owner's file ────────────────────────────────────────────────────

const oneLine = (v) => (v === null || v === undefined ? '(none)' : String(v).replace(/\s*[\r\n]+\s*/g, ' / '));
const refusedWords = (line) => (line.refused ? `YES, ${line.refused.reason}${line.refused.category ? ` (${line.refused.category})` : ''}` : 'no');
function figureOrDayOf(test) {
  const v = test.value ?? {};
  if (test.check === 'figure') return `figure: ${oneLine(test.figure)}`;
  if (test.check === 'date') return `day: ${oneLine(test.day)}`;
  if (test.check === 'price') return `price: ${oneLine(v.direction)} ${oneLine(v.percent)}% from the close of ${oneLine(v.closeDate)}`;
  return 'none (a news test holds neither)';
}
/** A line exactly as it came, between double quote marks: a line break shows as \n, a tab as \t, a double quote mark as \". */
const verbatim = (v) => (v === null || v === undefined ? '(none)' : JSON.stringify(String(v)));
/** The characters of a line that do not show on a page (a tab, a line break, a no-break space, a mark of no width), by code point. */
export function unseenOf(v) {
  const found = [...String(v ?? '')].filter((ch) => /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|[^\S ]/u.test(ch)).map((ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
  return found.length > 0 ? [...new Set(found)].join(', ') : null;
}
/**
 * Who wrote a line: code (a test of kind `price`), the model, or nobody. `called` false: no call was made for the
 * form (the cap was reached before it), so the model was never asked and no line of its was written. A call that was
 * made and from which no such line was kept (it failed or was cut off, or its answer was not whole, or left the line
 * out) gave no line either, and the line says that: "written by the model" stands only over a line of the model's
 * that is there to read, under it (the sixth review). Which of these it was is in the refusal's own words below it.
 * THE SAME FOR CODE (the seventh review): "written by CODE" stands only over a line of code's that is there to read. A
 * test of kind `price` whose line code could not build (no close day, a name that ends in "'s") is still code's to
 * write, and its header says that no line was built. The counts put it with code's too, under "whose line it is to
 * write" (a form the cap never ran is in none of those counts, whoever its line belongs to).
 * TWO MORE THAT NOBODY WROTE (words version 2): a price test whose stored words are not about the stock alone, for which
 * code writes no line on purpose; and any test in a pass over the question alone, where nobody is asked for one.
 */
const writerOf = (line, called) => {
  if (notAskedFor(line)) return 'NOT ASKED FOR (this pass is over the plain question alone: the model is not asked for a plain test, and code writes none)';
  if (line.by === 'code') {
    if (typeof line.shown === 'string') return 'written by CODE (no model, no cost)';
    return line.refused?.reason === 'no_event'
      ? 'NO LINE WRITTEN (a test of kind price is CODE\'s to write, and code writes none where the stored test is not about the stock alone: no model, no cost)'
      : 'NO LINE BUILT (a test of kind price is CODE\'s to write, and code could not build this one: no model, no cost)';
  }
  if (!called) return 'NOT WRITTEN (no call was made for this form: the model was not asked)';
  return typeof line.written === 'string' ? 'written by the model' : 'NO LINE KEPT (the model was asked: its call failed or was cut off, or its answer was not whole or left this line out)';
};
function lineBlock(name, line, own, called) {
  const unseen = unseenOf(line.written);
  return [
    `- ${name}, ${writerOf(line, called)}:`,
    `  - as written: ${verbatim(line.written)}`,
    ...(unseen ? [`  - as written, it holds characters that do not show on a page: ${unseen}`] : []),
    `  - a tail dropped before the checks: ${line.trimmed ?? 'no'}`,
    `  - refused: ${refusedWords(line)}`,
    `  - shown: ${line.shown === null ? '(nothing: today\'s words stay)' : oneLine(line.shown)}`,
    `  - the shown line holds a number or a day (the company's own name aside): ${line.shown === null ? '(no line)' : holdsANumber(withoutNames(line.shown, own)) ? 'yes' : 'no'}`,
  ];
}

/**
 * The route word's line says it was SENT only when a call was made for the form: with no call, or with one that may
 * have been made and never came back to the tool, the line says that.
 */
const ROUTE_WORDS = Object.freeze({
  yes: 'the route word sent',
  maybe: 'the route word, which may have been sent (a call may have been made for this form)',
  no: 'the route word, not sent (no call was made for this form)',
});
function routeSentOf(row) {
  if (row.record) return row.record.call.made === true ? 'yes' : 'no';
  const paid = row.paid ?? null;
  return paid === null ? 'no' : paid.how === 'unknown' ? 'maybe' : 'yes';
}

/**
 * The stored items of a form, as far as the tool holds them (the go, section 4: company, kind, route word, the stored
 * test with its figure or day, the stored question): from what the call is given, or, when the form was never read
 * into that, straight from the stored form.
 */
function storedLinesOf(row) {
  if (row.input) {
    const { company, test, question } = row.input;
    return [
      `- company: ${oneLine(company.whole ?? company.short)} (${oneLine(company.symbol)}); the name the call is given: ${oneLine(company.short)}`,
      `- the test's kind: ${test.check}`,
      `- ${ROUTE_WORDS[routeSentOf(row)]}: ${oneLine(row.record ? row.record.route : row.input.route)}`,
      `- the stored test: ${oneLine(test.text)}`,
      `- its figure or day: ${figureOrDayOf(test)}`,
      `- the stored question: ${oneLine(question.text)}`,
    ];
  }
  const form = isObject(row.form) ? row.form : {};
  const fields = isObject(form.fields) ? form.fields : {};
  const wrongIf = isObject(fields.wrongIf) ? fields.wrongIf : {};
  const choice = isObject(form.choice) ? form.choice : {};
  return [
    '- this form was not read into what the call is given: the items below are as the form stores them, and no route word was worked out',
    `- company: ${oneLine(choice.name)} (${oneLine(choice.symbol)})`,
    `- the test's kind: ${oneLine(wrongIf.check)}`,
    `- the stored test: ${oneLine(wrongIf.text)}`,
    `- its figure or day, as the form keeps it: ${wrongIf.value === undefined || wrongIf.value === null ? '(none)' : JSON.stringify(wrongIf.value)}`,
    `- the stored question: ${oneLine(isObject(fields.question) ? fields.question.text : null)}`,
  ];
}

/** The call's line of a form the tool failed on after its call had come back. */
const paidCallLineOf = (call) => `- the call: made; failed: ${call.failed ?? 'no'}; timeout: ${call.timedOut ? 'YES' : 'no'}; elapsed: ${call.elapsedMs ?? '(not known)'} ms of ${call.budgetMs ?? PLAIN_CALL_MS} ms; cost: ${call.costUsd === null ? '(not known: counted at the most a call can cost)' : usd(call.costUsd)}; tokens in ${call.inputTokens ?? '(not known)'}, out ${call.outputTokens ?? '(not known)'}`;
/** The call's line of a form that was carried through, or that the cap never ran. */
function callLineOf(row) {
  if (row.notRun === CAP_REACHED) return '- the call: NOT RUN, the cap was reached';
  const { call } = row.record;
  return `- the call: ${call.made ? 'made' : `not made (${call.why})`}; failed: ${call.failed ?? 'no'}; timeout: ${call.timedOut ? 'YES' : 'no'}; elapsed: ${call.elapsedMs ?? '(not known)'} ms of ${call.budgetMs ?? PLAIN_CALL_MS} ms; cost: ${call.costUsd === null ? '(not known)' : usd(call.costUsd)}; tokens in ${call.inputTokens ?? '(not known)'}, out ${call.outputTokens ?? '(not known)'}`;
}

/**
 * The parts of the block of a form the tool itself failed on: what is true of its call (none made; one that may have
 * been made and never came back; one that came back with a whole answer, with an answer that was not whole, or with
 * none), the stored items the go asks for, and, when a whole answer had come, what the model wrote, as it came and
 * UNCHECKED. For a test of kind `price` the model is not asked for the test, and the block says so IN EVERY ONE OF
 * THESE ENDINGS (the go, section 4: "by code or by model"), whether or not a call was made or came back. THE SENTENCE
 * SAYS WHOSE THE LINE IS, NOT THAT ONE WAS WRITTEN (the eighth review): it is printed by the test's kind alone, and for
 * a price test with no close day code could have built no line.
 */
const PRICE_TEST_NOT_ASKED = '- the plain test: not asked of the model (a test of kind price is CODE\'s to write, at no cost); the tool failed on this form, and no line was kept for it';
/** The same line in a pass over the question alone, for every kind of test. */
const TEST_NOT_ASKED_FOR = '- the plain test: not asked for (this pass is over the plain question alone)';
/** The kind of a form's stored test: from what the call is given, or, when the form was never read into that, from the stored form. */
const testKindOf = (row) => row.input?.test?.check ?? row.form?.fields?.wrongIf?.check ?? null;
function toolErrorPartsOf(row) {
  const paid = row.paid ?? null;
  const failed = `the tool failed on it (${row.error})`;
  const what = 'what happened to this form';
  const stored = ['the stored items', () => storedLinesOf(row)];
  const notAsked = row.setting === 'question' ? TEST_NOT_ASKED_FOR : testKindOf(row) === 'price' ? PRICE_TEST_NOT_ASKED : null;
  const test = notAsked === null ? [] : [['the plain test', () => [notAsked]]];
  if (paid === null) return [[what, () => [`- no plain lines for this form: ${failed}; no call was made for it`]], stored, ...test];
  if (paid.how === 'unknown') return [[what, () => [`- no plain lines for this form: ${failed}; a call may have been made for it and did not answer the tool, so it is counted at the most a call can cost`]], stored, ...test];
  const call = ['the call', () => [paidCallLineOf(paid.call)]];
  if (paid.how === 'ended') return [[what, () => [`- no plain lines for this form: ${failed} AFTER its call had ended with no answer (${paid.call.failed}). The call is counted; nothing the model wrote reached the tool`]], stored, ...test, call];
  if (paid.how === 'not_whole') return [[what, () => [`- no plain lines for this form: ${failed} AFTER its call had answered with an answer that was not whole. The call is counted; no line was taken from that answer`]], stored, ...test, call];
  return [
    [what, () => [`- no checked plain lines for this form: ${failed} AFTER its call had answered. The call is counted; what the model wrote is below as it came, UNCHECKED, and is in none of the counts of lines`]],
    stored,
    ...(test.length > 0 ? test : [['the plain test', () => [`- the plain test, as the model wrote it, unchecked: ${verbatim(paid.written.test)}`]]]),
    ['the plain question', () => [`- the plain question, as the model wrote it, unchecked: ${verbatim(paid.written.question)}`]],
    call,
  ];
}

/**
 * The parts of one form's block, in order: [the part's name, how it is built, a second way where it has one].
 * formBlockOf joins them. When that cannot be done, unbuiltBlockOf builds each on its own, so a part that cannot be
 * built costs no other part.
 */
function blockPartsOf(row) {
  if (row.record === null) {
    if (row.notRun === TOOL_ERROR) return toolErrorPartsOf(row);
    return [['why this form has no plain lines', () => {
      const why = row.notRun === 'not_complete' ? `its stored form is not complete (state: ${row.state})` : 'it holds no chosen company, no filled test of a known kind or no filled question';
      return [`- no plain lines for this form: ${why}`];
    }]];
  }
  const called = () => row.record.call.made === true;
  /**
   * A line's second way: who wrote it, the line as written, the tail dropped, whether it was refused and why, and
   * what is shown (the fifth review: the pass is made once, so the second way drops none of these). Each item is read
   * on its own: one that cannot be read says so and costs no other. The line as written must be readable, or the part
   * says it could not be written.
   */
  const bare = (name, key) => () => {
    const line = row.record[key];
    const item = (read) => { try { return read(); } catch (err) { return `(could not be read: ${nameOf(err)})`; } };
    const written = verbatim(line.written);
    return [`- ${name}, ${item(() => writerOf(line, called()))}, as written: ${written}; a tail dropped before the checks: ${item(() => String(line.trimmed ?? 'no'))}; refused: ${item(() => refusedWords(line))}; shown: ${item(() => verbatim(line.shown))} (the rest of this part could not be written)`];
  };
  return [
    ['the stored items', () => storedLinesOf(row)],
    ['the plain test', () => lineBlock('the plain test', row.record.test, row.input.company.written, called()), bare('the plain test', 'test')],
    ['what the row and the sheet would show', () => [`- the Plans tab's row and the guide's sheet would show: ${rowShowsOf(row.view)}`]],
    ['the plain question', () => lineBlock('the plain question', row.record.question, row.input.company.written, called()), bare('the plain question', 'question')],
    ['the call', () => [callLineOf(row)]],
    ['the words version', () => [`- words version: ${row.record.wordsVersion}`]],
  ];
}
const headingOf = (row, n) => `## ${n}. ${oneLine(row?.sitting)} · case ${oneLine(row?.caseId)} · run ${oneLine(row?.run)}${row?.marked ? ' · MARKED' : ''}`;

/** One form's block in the exam owner's file. */
export function formBlockOf(row, n) {
  return [headingOf(row, n), '', ...blockPartsOf(row).flatMap(([, build]) => build()), ''];
}

/**
 * The note that stands in the exam owner's file for a form whose block the tool could not build. The pass is made
 * once, so the note holds as much of the block as can be written: each part is built on its own, by its second,
 * shorter way where it has one (such a part says so at its end), and a part that cannot be built says so by its name.
 * Its sentence says exactly that, and no more than that.
 */
export function unbuiltBlockOf(row, n, error) {
  let heading;
  try { heading = headingOf(row, n); } catch { heading = `## ${n}. (this form's heading could not be written)`; }
  let parts;
  try { parts = blockPartsOf(row); } catch (err) { parts = [['the parts of this block', () => { throw err; }]]; }
  const built = parts.flatMap(([name, ...ways]) => {
    let failed = null;
    for (const build of ways) {
      try { return build(); } catch (err) { failed = nameOf(err); }
    }
    return [`- ${name}: THE TOOL COULD NOT WRITE THIS PART (${failed})`];
  });
  return [
    heading,
    '',
    `- THE TOOL COULD NOT BUILD THIS FORM'S BLOCK (${error}). What could be written of this form's block is below, part by part: a part written a second, shorter way says so at its end, and a part that could not be written at all says so by its name. If a call was made for this form, what it cost is in the money.`,
    ...built,
    '',
  ];
}
/** What the screen's progress line adds for a form: nothing when its call was made. */
const progressNoteOf = (row) => (row.notRun === TOOL_ERROR ? ' (the tool failed on it)' : row.record && row.record.call.made ? '' : ' (no call)');

/**
 * The exam owner's file is written in three parts: what it OPENS with, before the first call; each form as it
 * finishes (formBlockOf); and what it CLOSES with, whose last line is END_LINE.
 */
export function printOpeningOf(head) {
  // every record that could be read is one form of the pass
  const forms = head.folders.reduce((n, f) => n + f.files - f.unreadable, 0);
  return [
    `# Plain lines, the held-out pass: every form, for the exam's owner${head.dry ? ' (DRY RUN ON MADE-UP FORMS)' : ''}`,
    '',
    ...headOf({ ...head, markedCount: head.markedSymbols }),
    `This file is written while the pass runs, one form at a time. Its last line is "${END_LINE}". If it is not, the file was not finished, in one of two ways. Either the pass stopped before its last form: then the form after the last whole one here may have been worked on, and its call made and paid for, and no form after that one was run. Or every form is here and only the closing part is missing. The counts page, if there is one, and the run's screen say which. If the run was stopped from outside, neither says anything: then the number of the last form here says which, of the ${forms} forms the pass has.`,
    'Each line "as written" stands between double quote marks exactly as it came: a line break shows as \\n, a tab as \\t, a double quote mark as \\".',
    '',
    '',
  ].join('\n');
}
export function printClosingOf({ rows, spentUsd, stoppedAtCap }) {
  return [
    '## The money',
    '',
    `- ${moneyOf({ spentUsd, stoppedAtCap })}`,
    '',
    '## Refusals in total, by reason',
    '',
    ...Object.entries(refusalsOf(rows)).map(([reason, n]) => `- ${reason}: ${n}`),
    '',
    ...countLines(countsOf(rows), 'Counts, every form'),
    ...countLines(countsOf(rows.filter((r) => r.marked)), 'Counts, the marked symbols alone'),
    END_LINE,
    '',
  ].join('\n');
}

/**
 * The closing part of the exam owner's file when its counts could not be made: the money, what happened, and
 * END_LINE. Every form is in the file and the money is said, so the file is finished; only the counts are not there.
 */
export function uncountedClosingOf({ rows, spentUsd, stoppedAtCap, error }) {
  return ['## The money', '', `- ${moneyOf({ spentUsd, stoppedAtCap })}`, '', uncountedLineOf(error, rows.length), '', END_LINE, ''].join('\n');
}

// ── the dry run's stand-in for the model ─────────────────────────────────────

/**
 * A stand-in for the model, for the dry run alone: it answers at once, from a short round of made-up answers, and
 * calls nobody. Its lines are plainly not plain lines of any plan; the round holds one that passes, one of each of a
 * few refusals, a cut-off call and an answer with a wrong ending, so every part of the print is exercised.
 */
export function dryTurnOf() {
  let n = 0;
  const usage = { input: 900, output: 40 };
  const answered = (output) => ({ ok: true, output, usage, model: MODELS.step, elapsedMs: 5, costUsd: 0.0022 });
  const round = [
    (letter) => answered({ plainTest: `dry run line ${letter} for the test`, plainQuestion: `Is this dry run line ${letter} for the question?`, end: PLAIN_END }),
    (letter) => answered({ plainTest: `dry run line ${letter} holds 12 of something`, plainQuestion: `Is this dry run line ${letter} for the question?`, end: PLAIN_END }),
    (letter) => answered({ plainTest: `dry run line ${letter} for the test`, plainQuestion: `This dry run line ${letter} asks nothing`, end: PLAIN_END }),
    () => ({ ok: false, reason: 'aborted', usage: null, model: MODELS.step, elapsedMs: PLAIN_CALL_MS, costUsd: null }),
    (letter) => answered({ plainTest: `dry run line ${letter} for the test`, plainQuestion: `Is this dry run line ${letter} for the question?`, end: 'not the closed value' }),
    (letter) => answered({ plainTest: `dry run line ${letter} with the word guidance`, plainQuestion: `Is this dry run line ${letter} for the question?")`, end: PLAIN_END }),
  ];
  return async ({ schema }) => {
    const answer = round[n % round.length](String.fromCharCode(97 + (n % 26)));
    n += 1;
    // a price test's call is asked for the question alone
    if (answer.ok && !Object.hasOwn(schema?.properties ?? {}, 'plainTest')) { const { plainTest: _plainTest, ...rest } = answer.output; return { ...answer, output: rest }; }
    return answer;
  };
}

// ── the run ──────────────────────────────────────────────────────────────────

function argsOf(argv) {
  const out = { dry: false, out: null, cap: CAP_USD_MOST, records: [], marked: null, setting: null, unknown: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dry-run') out.dry = true;
    else if (a === '--out') out.out = argv[++i] ?? null;
    else if (a === '--cap') out.cap = Number(argv[++i]);
    else if (a === '--records') out.records.push(argv[++i] ?? '');
    else if (a === '--marked') out.marked = argv[++i] ?? '';
    else if (a === '--setting') out.setting = argv[++i] ?? '';
    else out.unknown.push(a);
  }
  return out;
}
/**
 * The symbols typed: quote marks around one are dropped ("QQZA" typed in quote marks is QQZA). `notRead` counts what was
 * typed and is no symbol, so the screen can say so before the go.
 */
export function symbolsOf(typed) {
  const tokens = String(typed ?? '').split(/[\s,;]+/).map((s) => s.replace(/^['"`]+|['"`]+$/g, '').toUpperCase()).filter(Boolean);
  const taken = tokens.filter((s) => /^[A-Z][A-Z0-9.-]{0,9}$/.test(s));
  return { marked: new Set(taken), notRead: tokens.length - taken.length };
}

/**
 * The lines the founder types, one at a time. A line typed BEFORE it was asked for (several lines pasted at once) is
 * kept, not lost: `ask` takes it. `drop` throws such lines away, so a question whose answer starts the calls is only
 * ever answered after it was shown. A line can be typed and still be on its way in (the tool was busy reading the
 * records and had not yet taken it from the terminal): the caller waits a moment before `drop` (main's `settle`), so
 * such a line has arrived and is thrown away with the rest. `drop` also throws away a line that was BEGUN and not
 * ended (typed or pasted with no Enter), so one Enter after the question cannot send it as the answer. `ask` answers
 * null when the terminal was closed.
 */
function lineReaderOf(io) {
  const typed = [];
  const waiting = [];
  let closed = false;
  let rl = null;
  const listen = () => {
    const one = readline.createInterface({ input: io.input, output: io.output });
    one.on('line', (line) => { const next = waiting.shift(); if (next) next(line); else typed.push(line); });
    // only the interface in use says the terminal was closed: one this reader closed itself, to open another, does not
    one.on('close', () => { if (one !== rl) return; closed = true; for (const next of waiting.splice(0)) next(null); });
    rl = one;
  };
  listen();
  /**
   * Throw away a line that was begun and not ended. At a terminal readline holds it in `line`, and the keys Ctrl+U
   * and Ctrl+K clear it (Node's own way). Where there is no terminal (a test's stand-in), or if the line did not
   * clear, it sits where nothing can reach it: the interface that holds it is closed and a new one opened.
   * @returns {boolean|null} was one thrown away? null where that cannot be known (no terminal)
   */
  const dropBegun = () => {
    if (closed) return false;
    const begun = rl.terminal ? typeof rl.line === 'string' && rl.line.length > 0 : null;
    if (begun === true) {
      // the question before this one is not drawn again as the line is cleared
      rl.setPrompt('');
      rl.write(null, { ctrl: true, name: 'u' });
      rl.write(null, { ctrl: true, name: 'k' });
    }
    if (begun === null || (begun === true && rl.line !== '')) {
      const old = rl;
      rl = null;
      old.close();
      listen();
    }
    return begun;
  };
  return {
    drop: () => ({ lines: typed.splice(0).length, begun: dropBegun() }),
    ask: (prompt) => {
      if (closed) return Promise.resolve(null);
      rl.setPrompt(prompt);
      rl.prompt();
      if (typed.length > 0) return Promise.resolve(typed.shift());
      return new Promise((resolve) => { waiting.push(resolve); });
    },
    close: () => { if (!closed) rl.close(); },
  };
}
const CLOSED = 'the terminal was closed before the go: no call was made and no file was written';

const NOT_A_SETTING = 'the setting must be typed as both (the plain test and the plain question) or question (the plain question alone)';

export const USAGE = [
  'The held-out pass of the plain lines. Run by the founder, once, at a terminal:',
  '  node scripts/plain-lines/held-out-pass.mjs --out <a folder outside the repository> [--setting <both or question>] [--cap <dollars, at most 2>]',
  'It stops to ask for the setting when none was given (both: the plain test and the plain question; question: the plain question alone), for the records folders, for the symbols to mark, and for the typed word of the go.',
  'The dry run on made-up forms (the build\'s test runs it; it calls no model):',
  '  --dry-run --setting <both or question> --records <a folder of made-up records under the temp folder> --out <a folder outside the repository>',
].join('\n');

/**
 * The whole run. Never throws for a refusal: it says why and answers a code (0 done; 2 refused before any call; 3 the
 * pass stopped early, a file could not be written at its end, a form's block could not be built, or the counts could
 * not be made). A FORM THE TOOL ITSELF FAILED ON while running it does not change the code: the pass goes on, that
 * form's block says so, and the counts page counts it apart (`tool_error`), so a 0 can stand over such a pass.
 * @param {object} a
 * @param {string[]} a.argv  the arguments after the script's name
 * @param {object} a.env  the environment, read for the key's presence by name only
 * @param {{ input: object, output: object, isTTY: boolean }} a.io  where the founder types and reads
 * @param {Function} [a.turn]  a test's stand-in for the model in a real-shaped run; left out, the app's own adapter
 * @param {Function} [a.settle]  the wait before lines typed ahead are thrown away; left out, TYPED_AHEAD_SETTLE_MS
 * @param {Function} [a.blockOf]  a test's stand-in for the builder of one form's block; left out, formBlockOf
 * @param {Function} [a.takePins]  a test's stand-in for the reading of the pins; left out, pinsOf. It is called ONCE,
 *   before the go
 */
export async function main({ argv, env = {}, io, fs = nodeFs, turn = undefined, now = Date.now, tmpdir = os.tmpdir(), repoRoot = REPO_ROOT, settle = () => new Promise((resolve) => { setTimeout(resolve, TYPED_AHEAD_SETTLE_MS); }), blockOf = formBlockOf, takePins = pinsOf }) {
  const say = (line = '') => io.output.write(`${line}\n`);
  const refuse = (why) => { say(`REFUSED: ${why}`); say(USAGE); return { code: 2, refused: why }; };
  const a = argsOf(argv);
  if (a.unknown.length > 0) return refuse(`an argument this tool does not know (${a.unknown.length})`);
  if (!text(a.out) || !path.isAbsolute(a.out)) return refuse('--out must be the full path of a folder outside the repository');
  if (isInside(a.out, repoRoot, fs)) return refuse('--out is inside the repository: the exam owner\'s file is never written there');
  if (inACheckout(a.out, fs)) return refuse('--out is inside a checkout of a repository (a folder above it holds .git): the exam owner\'s file is never written there');
  if (!canBeAFolder(a.out, fs)) return refuse('--out cannot be made as a folder: a part of its path is a file, or its drive is not there');
  if (!Number.isFinite(a.cap) || a.cap <= 0 || a.cap > CAP_USD_MOST) return refuse(`the cap must be more than 0 and at most $${CAP_USD_MOST}`);
  // a cap under the most one call can cost would let no call be made at all
  if (a.cap < mostOneCallUsd()) return refuse(`the cap is less than the most one call can cost (${usd(mostOneCallUsd())}): no call could be made under it`);
  // the setting has no default, and the app's own switch is never read in its place
  let setting = settingOf(a.setting);
  if (a.setting !== null && setting === null) return refuse(NOT_A_SETTING);
  const names = { print: `${a.dry ? DRY_PREFIX : ''}${PRINT_NAME}`, counts: `${a.dry ? DRY_PREFIX : ''}${COUNTS_NAME}` };
  for (const name of Object.values(names)) if (fs.existsSync(path.join(a.out, name))) return refuse(`${name} is already in that folder: one pass only, and no file is written over`);

  let folders;
  let symbols;
  let reader = null;
  const close = () => { reader?.close(); };
  /**
   * Lines typed before a question was shown are thrown away, and the screen says how many; a line begun and not ended
   * is thrown away with them. The tool first waits a moment, so a line that was typed while it was busy (reading the
   * records) and is still on its way in has arrived.
   */
  const dropTypedAhead = async () => {
    await settle();
    const { lines, begun } = reader.drop();
    if (lines > 0) say(`Lines typed before this question was shown, and not read: ${lines}.`);
    if (begun === true) say('A line begun before this question was shown, and not ended, was thrown away.');
  };
  if (a.dry) {
    if (setting === null) return refuse(`a dry run needs --setting: ${NOT_A_SETTING}`);
    if (a.records.length === 0) return refuse('a dry run needs --records, a folder of made-up records');
    for (const folder of a.records) if (!text(folder) || !path.isAbsolute(folder) || !isInside(folder, tmpdir, fs)) return refuse('a dry run reads made-up records from under the temp folder, and from nowhere else');
    folders = a.records;
    symbols = symbolsOf(a.marked);
  } else {
    // a real pass: a person at a terminal, the key in the environment, and every folder typed here
    if (a.records.length > 0) return refuse('the records folders are typed when the tool stops to ask, never passed as arguments');
    if (io.isTTY !== true) return refuse('a real pass is started by the founder at a terminal: nothing can type the go for them');
    if (!text(env[KEY_NAME])) return refuse(`${KEY_NAME} is not set in the environment`);
    reader = lineReaderOf(io);
    if (setting === null) {
      await dropTypedAhead();
      const typed = await reader.ask('Which lines does this pass write? Type both (the plain test and the plain question) or question (the plain question alone): ');
      if (typed === null) { close(); return refuse(CLOSED); }
      setting = settingOf(typed);
      if (setting === null) { close(); return refuse(NOT_A_SETTING); }
    }
    folders = [];
    say('Type the full path of a held-out records folder, then Enter. One folder a line; several lines pasted at once are read as several folders. An empty line ends the list.');
    for (;;) {
      const typed = await reader.ask(`records folder ${folders.length + 1}: `);
      if (typed === null) { close(); return refuse(CLOSED); }
      const folder = typed.trim().replace(/^"(.*)"$/, '$1');
      if (folder === '') break;
      folders.push(folder);
    }
    if (a.marked !== null) {
      symbols = symbolsOf(a.marked);
    } else {
      await dropTypedAhead();
      const typed = await reader.ask('Symbols to mark and count apart, with commas between them (Enter for none): ');
      if (typed === null) { close(); return refuse(CLOSED); }
      symbols = symbolsOf(typed);
    }
  }

  if (folders.length === 0) { close(); return refuse('no records folder was given'); }
  const read = [];
  for (const folder of folders) {
    const n = read.length + 1;
    if (!path.isAbsolute(folder) || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) { close(); return refuse(`records folder ${n} is not a folder that is there (its full path is needed)`); }
    if (!a.dry && isInside(folder, repoRoot, fs)) { close(); return refuse(`records folder ${n} is inside the repository: the held-out records are not kept there`); }
    const twin = folders.slice(0, n - 1).findIndex((earlier) => path.relative(realOf(earlier, fs), realOf(folder, fs)) === '');
    if (twin !== -1) { close(); return refuse(`records folder ${n} is the same folder as records folder ${twin + 1}: a form is read and called once`); }
    const one = readRecords(folder, fs);
    if (one.forms.length === 0) { close(); return refuse(`records folder ${n} holds no file that can be read as a record (files that end in .json directly in it: ${one.files})`); }
    read.push(one);
  }
  const forms = read.flatMap((r) => r.forms);
  const toCall = forms.filter(getsLines).length;
  const most = mostOneCallUsd();
  // THE PINS ARE TAKEN ONCE, HERE, BEFORE THE GO: the screen says them now and every page says the same ones later.
  // Rule files that cannot be read for their pins are a refusal, before any call
  let pins;
  try {
    pins = takePins();
  } catch (err) {
    close();
    return refuse(`the rule files could not be read for their pins (${nameOf(err)}): no call was made and no file was written`);
  }
  // before the go, the screen says which setting runs and what the go buys, in numbers: each folder by its place in the
  // list, never by a name
  say(`${settingLineOf(setting).replace(/^t/, 'T')}.`);
  read.forEach((r, i) => say(`records folder ${i + 1}: files that end in .json ${r.files}; read as a record ${r.forms.length}; not read as a record ${r.unreadable}; forms that get plain lines ${r.forms.filter(getsLines).length}.`));
  say(`Folders ${read.length}; records ${forms.length}; forms that get plain lines ${toCall}; files not read as a record ${read.reduce((n, r) => n + r.unreadable, 0)}.`);
  say(`Words version ${PLAIN_WORDS_VERSION}. Each call: ${PLAIN_CALL_MS} milliseconds, ${PLAIN_CALL_ATTEMPTS} attempt. Up to ${toCall} calls, at most ${usd(most)} each; the cap is ${usd(a.cap)}${toCall * most > a.cap ? `, which the most a call can cost reaches after ${Math.floor(a.cap / most)} calls: the tool stops there if calls cost that much` : ''}.`);
  say(`Pinned, by short hashes: the call's words ${pins.systemBoth} and ${pins.systemQuestion}; its answer's shape ${pins.schemaBoth} and ${pins.schemaQuestion}; the closed word list ${pins.tradeWords}; the rule files ${pins.rules}; the files they load from outside their folder ${pins.loads}.`);
  say(`Symbols to mark: ${symbols.marked.size}; typed but not read as a symbol: ${symbols.notRead}; forms of a marked symbol: ${forms.filter((f) => symbols.marked.has(symbolOf(f.form))).length}.`);
  if (toCall === 0) { close(); return refuse('none of the records holds a form that gets plain lines'); }
  if (!a.dry) {
    // the go is typed after the screen has said what it buys: a line typed ahead of the question is not the go, also
    // one typed while the records were being read and not yet taken in
    await dropTypedAhead();
    const typed = await reader.ask(`This is the one pass over the held-out side. Type ${GO_WORD} to make the calls, anything else to stop: `);
    if (typed === null || typed.trim() !== GO_WORD) { close(); return refuse('the go was not typed: no call was made and no file was written'); }
  }
  close();

  // THE EXAM OWNER'S FILE IS OPENED BEFORE THE FIRST CALL: a folder that cannot be made or written in costs nothing
  const head = { dry: a.dry, at: new Date(now()).toISOString(), folders: read, capUsd: a.cap, setting, markedSymbols: symbols.marked.size, pins };
  const printPath = path.join(a.out, names.print);
  try {
    fs.mkdirSync(a.out, { recursive: true });
    fs.writeFileSync(printPath, printOpeningOf(head), { encoding: 'utf8', flag: 'wx' });
  } catch (err) {
    return refuse(`the exam owner's file could not be opened in --out (${nameOf(err)}): no call was made`);
  }

  // each form is added to the file as it finishes, so a pass that is stopped keeps what it paid for
  const pass = await passOver({
    forms, capUsd: a.cap, setting, marked: symbols.marked, now,
    turn: a.dry ? dryTurnOf() : turn,
    onRow: (row, n, of) => {
      // a block that cannot be BUILT is a fault of the tool on one form: a note stands in its place and the pass goes
      // on. Only a file that cannot be ADDED TO stops the pass (the throw below)
      let block;
      try {
        block = blockOf(row, n);
      } catch (err) {
        row.blockError = nameOf(err);
        block = unbuiltBlockOf(row, n, row.blockError);
      }
      fs.appendFileSync(printPath, `${block.join('\n')}\n`, 'utf8');
      // the note was added: it stands in the form's place. One that could not be added stops the pass (the throw above)
      if (row.blockError) row.blockNoted = true;
      // the screen's progress line never stops the pass: the files say what happened
      try { if (n % 10 === 0 || n === of) say(`form ${n} of ${of}${progressNoteOf(row)}`); } catch { /* the screen is gone */ }
    },
  });
  const { rows, spentUsd, stoppedAtCap, stoppedEarly } = pass;
  const countsPath = path.join(a.out, names.counts);
  /**
   * The counts page is written on its own: a failure of the exam owner's file never costs the counts, nor the other
   * way. Answers null when it was written, else the failure's name: the screen says where the counts are only after
   * this is known.
   */
  const writeCounts = (page) => {
    try { fs.writeFileSync(countsPath, page, { encoding: 'utf8', flag: 'wx' }); return null; } catch (err) { return nameOf(err); }
  };
  /**
   * THE COUNTS ARE MADE UNDER A GUARD (the fifth review): counting reads every form the pass kept, and a fault of the
   * tool there costs neither the money on the screen, nor the counts page, nor the end of the exam owner's file. In
   * the place of the counts stand the money and a line that says they could not be made, and the run ends with 3.
   * What stands in their place reads no file and counts nothing: its head is made from the pins taken before the go
   * and from what the file's own opening was made from before the first call.
   * THE COUNTS ARE MADE TWICE, once for the closing part of the exam owner's file and once for the counts page, AND
   * EACH MAKING HAS ITS OWN WORD HERE (the sixth review): the screen says of each only what is true of it.
   */
  let closingUncounted = null; // the failure's name, when the closing part's counts could not be made
  let pageUncounted = null; // the failure's name, when the counts page's counts could not be made
  const counted = (build, instead, failed) => { try { return build(); } catch (err) { const error = nameOf(err); failed(error); return instead(error); } };
  const about = { rows, ...head, spentUsd, stoppedAtCap };
  const sayPageUncounted = () => say(`THE COUNTS COULD NOT BE MADE (${pageUncounted}): the tool failed while counting. Counted against the cap: ${usd(spentUsd)}; stopped at the cap: ${stoppedAtCap ? 'YES' : 'no'}. The page below holds the money and no counts.`);
  const sayCountsNotWritten = (error) => say(`THE COUNTS PAGE COULD NOT BE WRITTEN (${error}). ${pageUncounted === null ? 'The counts are' : 'What it would hold is'} on this screen, below.`);
  const unbuilt = rows.filter((r) => r.blockError).length;
  const noted = rows.filter((r) => r.blockNoted).length;
  if (unbuilt > 0) say(`FORMS WHOSE BLOCK THE TOOL COULD NOT BUILD: ${unbuilt}. In the exam owner's file a note stands in the place of ${noted} of them, with what could be written of the form's block${noted === unbuilt ? '; none of them stopped the pass' : '; the note of the last could not be added to that file, and the pass stopped there'}. They are counted as any other form is.`);

  if (stoppedEarly) {
    // the exam owner's file could not be added to: no further call was made. The money so far is said, and the counts
    // of what was worked on are kept (numbers only)
    say(`THE PASS STOPPED EARLY after form ${stoppedEarly.after} (${stoppedEarly.error}): no further call was made. The exam owner's file holds the forms before that and does not end with "${END_LINE}".`);
    say(`Counted against the cap so far: ${usd(spentUsd)}. Form ${stoppedEarly.after + 1} was worked on and is not in that file, or only in part: what it cost is in that sum.`);
    const countsPage = counted(() => countsPageOf({ ...about, stoppedEarly }), (error) => uncountedPageOf({ ...about, stoppedEarly, error }), (error) => { pageUncounted = error; });
    if (pageUncounted !== null) sayPageUncounted();
    const countsError = writeCounts(countsPage);
    if (countsError !== null) sayCountsNotWritten(countsError);
    say('');
    say(countsPage);
    say(`The exam owner's file: ${printPath}`);
    if (countsError === null) say(`The counts page: ${countsPath}`);
    return { code: 3, stoppedEarly: true, rows: stoppedEarly.after, spentUsd, stoppedAtCap, files: names };
  }

  // the exam owner's file gets its closing part, and the counts page is written: each on its own
  let closeError = null;
  const closing = counted(() => printClosingOf({ rows, spentUsd, stoppedAtCap }), (error) => uncountedClosingOf({ rows, spentUsd, stoppedAtCap, error }), (error) => { closingUncounted = error; });
  try {
    fs.appendFileSync(printPath, closing, 'utf8');
  } catch (err) {
    closeError = nameOf(err);
  }
  const printClosed = closeError === null;
  // the exam owner's file holds its closing counts only when they were made AND added
  const closingCounted = printClosed && closingUncounted === null;
  const countsPage = counted(() => countsPageOf({ ...about, printClosed }), (error) => uncountedPageOf({ ...about, printClosed, closingCounted, error }), (error) => { pageUncounted = error; });
  // the counts page is written BEFORE the screen says where the closing counts are: it says only where they are
  const countsError = writeCounts(countsPage);
  // closing counts that were made, could not be added to the file, and that the counts page cannot stand in for:
  // they go on the screen themselves, after the page (numbers and fixed words only, as the page is)
  const closingOnScreen = !printClosed && closingUncounted === null && pageUncounted !== null;
  if (pageUncounted !== null) sayPageUncounted();
  if (pageUncounted !== null && closingCounted) say(CLOSING_COUNTED_LINE);
  if (closingUncounted !== null && pageUncounted === null) say(`THE CLOSING COUNTS OF THE EXAM OWNER'S FILE COULD NOT BE MADE (${closingUncounted}): the tool failed while counting.${printClosed ? ' In their place that file holds the money and a line that says so.' : ''} The counts are ${countsError === null ? 'on the counts page and ' : ''}on this screen, below.`);
  const closingCountsAre = closingUncounted !== null ? 'could not be made' : closingOnScreen ? 'are on this screen, below the page' : `are ${countsError === null ? 'on the counts page and ' : ''}on this screen, below`;
  if (!printClosed) say(`THE EXAM OWNER'S FILE COULD NOT BE GIVEN ITS CLOSING PART (${closeError}). THE PASS DID NOT STOP EARLY: every form is in that file, which does not end with "${END_LINE}"; its closing counts ${closingCountsAre}.`);
  if (countsError !== null) sayCountsNotWritten(countsError);
  say('');
  say(countsPage);
  // without its last line: that line is the file's own end, and the file does not have it
  if (closingOnScreen) say(closing.split('\n').filter((l) => l !== END_LINE).join('\n'));
  say(`The exam owner's file: ${printPath}`);
  if (countsError === null) say(`The counts page: ${countsPath}`);
  return { code: printClosed && countsError === null && unbuilt === 0 && closingUncounted === null && pageUncounted === null ? 0 : 3, rows: rows.length, spentUsd, stoppedAtCap, files: names };
}
