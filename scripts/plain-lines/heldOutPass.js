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
// and in each only the files that end in .json. Of a record it reads its case id, its run and its stored form.
//
// WHAT IT CALLS. api/_utils/plainLines/call.js runPlainCall, the app's own: the same prompt, the same 6 seconds, ONE
// attempt, the same checks (plainLinesFrom) and the same stored record (lines.js plainLinesOf). A `price` test's line
// is written by code, at no cost; its form still gets the one call that writes its question, as in the app.
//
// THE MONEY. A cap in dollars, never more than $2. Before every call the tool asks whether the cap still holds if this
// call costs the most a call can (the app's own set-aside); if not it stops, and the forms left are printed as not
// run. A call whose cost is not known (it was cut off) is counted at that most.
//
// WHAT IT WRITES, in a folder OUTSIDE the repository, and never over a file that is there:
//   - the exam owner's file: every form, with its stored test and question and each line as written, trimmed,
//     refused, shown. The chat does not read it back;
//   - the counts page: numbers only. No sentence, no company's name and no model line is on it or on the screen.
//
// A change to the prompt or the rules after the pass spends the held-out side: ask before it.

import { createHash } from 'node:crypto';
import nodeFs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { MODELS, MODEL_PRICES } from '../../api/_utils/sharedResearch/modelTurn.js';
import { PLAIN_CALL_ATTEMPTS, PLAIN_CALL_MS, noCallOf, plainLinesFrom, plainReservationOf, runPlainCall } from '../../api/_utils/plainLines/call.js';
import { REFUSALS } from '../../api/_utils/plainLines/checks.js';
import { plainInputOf, plainLinesOf } from '../../api/_utils/plainLines/lines.js';
import { holdsANumber } from '../../api/_utils/plainLines/numbers.js';
import { PLAIN_END, PLAIN_SCHEMA_BOTH, PLAIN_SCHEMA_QUESTION, PLAIN_SYSTEM_BOTH, PLAIN_SYSTEM_QUESTION, PLAIN_WORDS_VERSION } from '../../api/_utils/plainLines/prompt.js';
import { TRADE_WORDS } from '../../api/_utils/plainLines/tradeWords.js';
import { ROW_CASES, plainViewOf } from '../../api/_utils/plainLines/view.js';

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
/** Why a form was not run: the cap would not hold one more call. The tool's own word, never stored by the app. */
export const CAP_REACHED = 'cap_reached';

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
/** What was pinned when the pass ran: the words version and a short hash of each part of the call and of the word list. */
export function pinsOf() {
  return {
    wordsVersion: PLAIN_WORDS_VERSION,
    model: MODELS.step,
    systemBoth: sha12(PLAIN_SYSTEM_BOTH),
    systemQuestion: sha12(PLAIN_SYSTEM_QUESTION),
    schemaBoth: sha12(JSON.stringify(PLAIN_SCHEMA_BOTH)),
    schemaQuestion: sha12(JSON.stringify(PLAIN_SCHEMA_QUESTION)),
    tradeWords: sha12(JSON.stringify(TRADE_WORDS)),
    callMs: PLAIN_CALL_MS,
    attempts: PLAIN_CALL_ATTEMPTS,
  };
}

const text = (v) => (typeof v === 'string' && v.trim() !== '' ? v : null);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const usd = (n) => `$${(Math.round(n * 1e6) / 1e6).toFixed(6)}`;

/** Is `child` the folder `parent` or inside it? By the real paths, so a link into the repository is inside it too. */
export function isInside(child, parent, fs = nodeFs) {
  const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
  const rel = path.relative(real(parent), real(child));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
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

/**
 * Run the call over the forms, one at a time, under the cap.
 * @param {object} a
 * @param {Array} a.forms  readRecords(...).forms, of every folder
 * @param {number} a.capUsd
 * @param {Set<string>} [a.marked]  symbols whose forms are marked and counted apart
 * @param {Function} [a.turn]  the model adapter; left out, the app's own (a real call)
 * @returns {Promise<{ rows: Array, spentUsd: number, stoppedAtCap: boolean }>}
 */
export async function passOver({ forms, capUsd, marked = new Set(), turn = undefined, now = Date.now, onForm = () => {} }) {
  const most = mostOneCallUsd();
  const rows = [];
  let spentUsd = 0;
  let stoppedAtCap = false;
  for (const item of forms) {
    const input = item.state === 'complete' ? plainInputOf(item.form, { offerId: item.offerId }) : null;
    if (input === null) {
      rows.push({ ...item, input: null, record: null, view: null, marked: false, notRun: item.state === 'complete' ? 'no_plain_input' : 'not_complete' });
      continue;
    }
    const startedAt = new Date(now()).toISOString();
    let outcome;
    if (stoppedAtCap || spentUsd + most > capUsd) {
      stoppedAtCap = true;
      outcome = noCallOf(CAP_REACHED);
    } else {
      // the app's own call: its prompt, its 6 seconds, one attempt
      outcome = await runPlainCall({ input, budgetMs: PLAIN_CALL_MS, ...(turn ? { turn } : {}), now });
      if (outcome.call.made) spentUsd += Number.isFinite(outcome.call.costUsd) ? outcome.call.costUsd : most;
    }
    const lines = plainLinesFrom({ input, outcome });
    const record = plainLinesOf({ form: item.form, input, test: lines.test, testBy: lines.testBy, question: lines.question, call: outcome.call, wordsVersion: PLAIN_WORDS_VERSION, startedAt, at: new Date(now()).toISOString() });
    const view = plainViewOf({ plainLines: record, wrongIf: item.form.fields.wrongIf, question: item.form.fields.question });
    rows.push({ ...item, input, record, view, marked: marked.has(String(item.form.choice.symbol).toUpperCase()), notRun: outcome.call.why === CAP_REACHED ? CAP_REACHED : null });
    onForm(rows.length, forms.length, outcome.call);
  }
  return { rows, spentUsd: Math.round(spentUsd * 1e6) / 1e6, stoppedAtCap };
}

// ── the counts: numbers only ─────────────────────────────────────────────────

const add = (bag, key, n = 1) => { bag[key] = (bag[key] ?? 0) + n; };
const shownBag = (bag) => Object.entries(bag).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k} ${v}`).join('; ') || 'none';
const outcomeOf = (line) => (line.shown !== null ? 'shown' : line.refused?.reason === 'missing' ? `missing (${line.refused.category ?? 'no reason'})` : `refused: ${line.refused?.reason ?? 'unknown'}`);
/** What the row and the guide's sheet would show for a form: the plain clause, or today's line and why. */
const rowShowsOf = (view) => (view?.test?.case === ROW_CASES.KEEPS_ALL ? 'the plain clause' : view?.test?.case === ROW_CASES.LEAVES_ONE_OUT ? 'today\'s line (the plain clause leaves a number or a day out)' : 'today\'s line (no plain line)');

/** Every count the pass reports, for one set of rows. Holds numbers and the tool's own fixed labels, nothing else. */
export function countsOf(rows) {
  const c = {
    records: rows.length, byState: {}, getPlainLines: 0, notRun: {}, byKind: {}, bySitting: {},
    calls: 0, callFailed: {}, timeouts: 0, noCall: {}, costKnown: 0, costKnownUsd: 0, costUnknown: 0, elapsedMs: [],
    testBy: {}, test: {}, testByKind: {}, testRefusedCategory: {}, testTrimmed: {}, question: {}, questionByKind: {}, questionRefusedCategory: {}, questionTrimmed: {},
    testHoldsNumber: {}, questionHoldsNumber: {}, rowShows: {}, rowShowsByKind: {},
  };
  for (const row of rows) {
    add(c.byState, row.state);
    if (row.record === null) { add(c.notRun, row.notRun); continue; }
    const kind = row.input.test.check;
    c.getPlainLines += 1;
    add(c.byKind, kind);
    add(c.bySitting, `${row.sitting}: ${kind}`);
    if (row.notRun) add(c.notRun, row.notRun);
    const { call, test, question } = row.record;
    if (call.made) {
      c.calls += 1;
      if (call.failed) add(c.callFailed, call.failed);
      if (call.timedOut) c.timeouts += 1;
      if (call.costUsd === null) c.costUnknown += 1; else { c.costKnown += 1; c.costKnownUsd += call.costUsd; }
      if (call.elapsedMs !== null) c.elapsedMs.push(call.elapsedMs);
    } else {
      add(c.noCall, call.why ?? 'no reason');
    }
    add(c.testBy, test.by);
    add(c.test, outcomeOf(test));
    add(c.testByKind, `${kind}: ${outcomeOf(test)}`);
    if (test.refused && test.refused.reason !== 'missing' && test.refused.category) add(c.testRefusedCategory, `${test.refused.reason}: ${test.refused.category}`);
    if (test.trimmed) add(c.testTrimmed, test.trimmed);
    add(c.question, outcomeOf(question));
    add(c.questionByKind, `${kind}: ${outcomeOf(question)}`);
    if (question.refused && question.refused.reason !== 'missing' && question.refused.category) add(c.questionRefusedCategory, `${question.refused.reason}: ${question.refused.category}`);
    if (question.trimmed) add(c.questionTrimmed, question.trimmed);
    if (test.shown !== null) add(c.testHoldsNumber, `${kind}: ${holdsANumber(test.shown) ? 'holds a number or a day' : 'holds none'}`);
    if (question.shown !== null) add(c.questionHoldsNumber, `${kind}: ${holdsANumber(question.shown) ? 'holds a number or a day' : 'holds none'}`);
    add(c.rowShows, rowShowsOf(row.view));
    add(c.rowShowsByKind, `${kind}: ${rowShowsOf(row.view)}`);
  }
  c.costKnownUsd = Math.round(c.costKnownUsd * 1e6) / 1e6;
  return c;
}

function spreadOf(xs) {
  if (xs.length === 0) return 'none';
  const s = [...xs].sort((a, b) => a - b);
  return `least ${s[0]}; middle ${s[Math.floor(s.length / 2)]}; most ${s.at(-1)}`;
}

function countLines(c, label) {
  return [
    `### ${label}`,
    '',
    `- records read: ${c.records}; by the form's state: ${shownBag(c.byState)}`,
    `- forms that get plain lines (complete, with a company, a filled test of a known kind and a filled question): ${c.getPlainLines}`,
    `- not run, and why: ${shownBag(c.notRun)}`,
    `- stored tests by kind: ${shownBag(c.byKind)}`,
    `- stored tests by kind, for each sitting: ${shownBag(c.bySitting)}`,
    `- calls made: ${c.calls}; timeouts: ${c.timeouts}; failed, by reason: ${shownBag(c.callFailed)}; no call, by reason: ${shownBag(c.noCall)}`,
    `- calls whose cost is known: ${c.costKnown}, ${usd(c.costKnownUsd)} in all; calls whose cost is not known (counted at the most one call can cost): ${c.costUnknown}`,
    `- elapsed time of the calls, in milliseconds: ${spreadOf(c.elapsedMs)}`,
    `- the plain test, written by: ${shownBag(c.testBy)}`,
    `- the plain test: ${shownBag(c.test)}`,
    `- the plain test, by kind: ${shownBag(c.testByKind)}`,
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

/** The head both files open with: what ran, what was pinned, and the money. Numbers and fixed words only. */
function headOf({ dry, at, folders, capUsd, spentUsd, stoppedAtCap, markedCount }) {
  const p = pinsOf();
  return [
    dry ? '**DRY RUN ON MADE-UP FORMS. No model was called and nothing here is a result.**' : '**The held-out pass. One pass only: a change to the prompt or the rules after it spends the held-out side.**',
    '',
    `- when: ${at}`,
    `- words version: ${p.wordsVersion}; model: ${p.model}; the call's time: ${p.callMs} milliseconds, ${p.attempts} attempt`,
    `- the call's words, by a short hash: both lines ${p.systemBoth}, the question alone ${p.systemQuestion}; its answer's shape: both lines ${p.schemaBoth}, the question alone ${p.schemaQuestion}; the closed word list: ${p.tradeWords}`,
    `- records folders read: ${folders.length}; files that end in .json: ${folders.reduce((n, f) => n + f.files, 0)}; files that could not be read as a record: ${folders.reduce((n, f) => n + f.unreadable, 0)}`,
    `- the cap: ${usd(capUsd)}; the most one call can cost: ${usd(mostOneCallUsd())}; counted against the cap: ${usd(spentUsd)}; stopped at the cap: ${stoppedAtCap ? 'YES, the forms left were not run' : 'no'}`,
    `- symbols typed to be marked and counted apart: ${markedCount}`,
    '',
  ];
}

/** The counts page: numbers only. */
export function countsPageOf({ rows, ...head }) {
  const markedRows = rows.filter((r) => r.marked);
  return [
    `# Plain lines, the held-out pass: counts${head.dry ? ' (DRY RUN)' : ''}`,
    '',
    ...headOf({ ...head, markedCount: head.markedSymbols }),
    'This page holds numbers and the tool\'s own fixed words. It holds no sentence, no company\'s name and no line a model wrote.',
    '',
    ...countLines(countsOf(rows), 'Every form'),
    ...countLines(countsOf(rows.filter((r) => !r.marked)), 'Forms of the symbols that were not marked'),
    ...countLines(countsOf(markedRows), 'Forms of the marked symbols, counted apart'),
    `Refusals in total, by reason, the test and the question together: ${shownBag(refusalsOf(rows))}`,
    '',
  ].join('\n');
}

/** Refusals in total, by reason's code, over both lines. */
export function refusalsOf(rows) {
  const bag = Object.fromEntries(REFUSALS.map((r) => [r, 0]));
  for (const row of rows) for (const line of row.record ? [row.record.test, row.record.question] : []) if (line.refused) add(bag, line.refused.reason);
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
function lineBlock(name, line) {
  return [
    `- ${name}, written by ${line.by === 'code' ? 'CODE (no model, no cost)' : 'the model'}:`,
    `  - as written: ${oneLine(line.written)}`,
    `  - a tail dropped before the checks: ${line.trimmed ?? 'no'}`,
    `  - refused: ${refusedWords(line)}`,
    `  - shown: ${line.shown === null ? '(nothing: today\'s words stay)' : oneLine(line.shown)}`,
    `  - the shown line holds a number or a day: ${line.shown === null ? '(no line)' : holdsANumber(line.shown) ? 'yes' : 'no'}`,
  ];
}

/** One form's block in the exam owner's file. */
export function formBlockOf(row, n) {
  const head = `## ${n}. ${row.sitting} · case ${row.caseId} · run ${row.run ?? '(none)'}${row.marked ? ' · MARKED' : ''}`;
  if (row.record === null) return [head, '', `- no plain lines for this form: ${row.notRun === 'not_complete' ? `its stored form is not complete (state: ${row.state})` : 'it holds no chosen company, no filled test of a known kind or no filled question'}`, ''];
  const { input, record } = row;
  const { call } = record;
  return [
    head,
    '',
    `- company: ${oneLine(input.company.whole ?? input.company.short)} (${oneLine(input.company.symbol)}); the name the call is given: ${oneLine(input.company.short)}`,
    `- the test's kind: ${input.test.check}`,
    `- the route word sent: ${record.route}`,
    `- the stored test: ${oneLine(input.test.text)}`,
    `- its figure or day: ${figureOrDayOf(input.test)}`,
    `- the stored question: ${oneLine(input.question.text)}`,
    ...lineBlock('the plain test', record.test),
    `- the Plans tab's row and the guide's sheet would show: ${rowShowsOf(row.view)}`,
    ...lineBlock('the plain question', record.question),
    row.notRun === CAP_REACHED
      ? '- the call: NOT RUN, the cap was reached'
      : `- the call: ${call.made ? 'made' : `not made (${call.why})`}; failed: ${call.failed ?? 'no'}; timeout: ${call.timedOut ? 'YES' : 'no'}; elapsed: ${call.elapsedMs ?? '(not known)'} ms of ${call.budgetMs ?? PLAIN_CALL_MS} ms; cost: ${call.costUsd === null ? '(not known)' : usd(call.costUsd)}; tokens in ${call.inputTokens ?? '(not known)'}, out ${call.outputTokens ?? '(not known)'}`,
    `- words version: ${record.wordsVersion}`,
    '',
  ];
}

/** The exam owner's file: every form, then the refusals in total. */
export function printOf({ rows, ...head }) {
  return [
    `# Plain lines, the held-out pass: every form, for the exam's owner${head.dry ? ' (DRY RUN ON MADE-UP FORMS)' : ''}`,
    '',
    ...headOf({ ...head, markedCount: head.markedSymbols }),
    ...rows.flatMap((row, i) => formBlockOf(row, i + 1)),
    '## Refusals in total, by reason',
    '',
    ...Object.entries(refusalsOf(rows)).map(([reason, n]) => `- ${reason}: ${n}`),
    '',
    ...countLines(countsOf(rows), 'Counts, every form'),
    ...countLines(countsOf(rows.filter((r) => r.marked)), 'Counts, the marked symbols alone'),
  ].join('\n');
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
  const out = { dry: false, out: null, cap: CAP_USD_MOST, records: [], marked: null, unknown: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dry-run') out.dry = true;
    else if (a === '--out') out.out = argv[++i] ?? null;
    else if (a === '--cap') out.cap = Number(argv[++i]);
    else if (a === '--records') out.records.push(argv[++i] ?? '');
    else if (a === '--marked') out.marked = argv[++i] ?? '';
    else out.unknown.push(a);
  }
  return out;
}
const symbolsOf = (typed) => new Set(String(typed ?? '').split(/[\s,;]+/).map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z][A-Z0-9.-]{0,9}$/.test(s)));

export const USAGE = [
  'The held-out pass of the plain lines. Run by the founder, once, at a terminal:',
  '  node scripts/plain-lines/held-out-pass.mjs --out <a folder outside the repository> [--cap <dollars, at most 2>]',
  'It stops to ask for the records folders, for the symbols to mark, and for the typed word of the go.',
  'The dry run on made-up forms (the build\'s test runs it; it calls no model):',
  '  --dry-run --records <a folder of made-up records under the temp folder> --out <a folder outside the repository>',
].join('\n');

/**
 * The whole run. Never throws for a refusal: it says why and answers a code (0 done; 2 refused before any call).
 * @param {object} a
 * @param {string[]} a.argv  the arguments after the script's name
 * @param {object} a.env  the environment, read for the key's presence by name only
 * @param {{ input: object, output: object, isTTY: boolean }} a.io  where the founder types and reads
 * @param {Function} [a.turn]  a test's stand-in for the model in a real-shaped run; left out, the app's own adapter
 */
export async function main({ argv, env = {}, io, fs = nodeFs, turn = undefined, now = Date.now, tmpdir = os.tmpdir(), repoRoot = REPO_ROOT }) {
  const say = (line = '') => io.output.write(`${line}\n`);
  const refuse = (why) => { say(`REFUSED: ${why}`); say(USAGE); return { code: 2, refused: why }; };
  const a = argsOf(argv);
  if (a.unknown.length > 0) return refuse(`an argument this tool does not know (${a.unknown.length})`);
  if (!text(a.out) || !path.isAbsolute(a.out)) return refuse('--out must be the full path of a folder outside the repository');
  if (isInside(a.out, repoRoot, fs)) return refuse('--out is inside the repository: the exam owner\'s file is never written there');
  if (!Number.isFinite(a.cap) || a.cap <= 0 || a.cap > CAP_USD_MOST) return refuse(`the cap must be more than 0 and at most $${CAP_USD_MOST}`);
  const names = { print: `${a.dry ? DRY_PREFIX : ''}${PRINT_NAME}`, counts: `${a.dry ? DRY_PREFIX : ''}${COUNTS_NAME}` };
  for (const name of Object.values(names)) if (fs.existsSync(path.join(a.out, name))) return refuse(`${name} is already in that folder: one pass only, and no file is written over`);

  let folders;
  let marked;
  let ask = null;
  if (a.dry) {
    if (a.records.length === 0) return refuse('a dry run needs --records, a folder of made-up records');
    for (const folder of a.records) if (!text(folder) || !path.isAbsolute(folder) || !isInside(folder, tmpdir, fs)) return refuse('a dry run reads made-up records from under the temp folder, and from nowhere else');
    folders = a.records;
    marked = symbolsOf(a.marked);
  } else {
    // a real pass: a person at a terminal, the key in the environment, and every folder typed here
    if (a.records.length > 0) return refuse('the records folders are typed when the tool stops to ask, never passed as arguments');
    if (io.isTTY !== true) return refuse('a real pass is started by the founder at a terminal: nothing can type the go for them');
    if (!text(env[KEY_NAME])) return refuse(`${KEY_NAME} is not set in the environment`);
    ask = readline.createInterface({ input: io.input, output: io.output });
    folders = [];
    say('Type the full path of a held-out records folder, then Enter. One folder a line. An empty line ends the list.');
    for (;;) {
      const typed = (await ask.question(`records folder ${folders.length + 1}: `)).trim().replace(/^"(.*)"$/, '$1');
      if (typed === '') break;
      folders.push(typed);
    }
    marked = a.marked !== null ? symbolsOf(a.marked) : symbolsOf(await ask.question('Symbols to mark and count apart, with commas between them (Enter for none): '));
  }
  const close = () => { ask?.close(); };

  if (folders.length === 0) { close(); return refuse('no records folder was given'); }
  const read = [];
  for (const folder of folders) {
    if (!path.isAbsolute(folder) || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) { close(); return refuse(`records folder ${read.length + 1} is not a folder that is there (its full path is needed)`); }
    if (!a.dry && isInside(folder, repoRoot, fs)) { close(); return refuse(`records folder ${read.length + 1} is inside the repository: the held-out records are not kept there`); }
    read.push(readRecords(folder, fs));
  }
  const forms = read.flatMap((r) => r.forms);
  const toCall = forms.filter((f) => f.state === 'complete' && plainInputOf(f.form, { offerId: f.offerId }) !== null).length;
  const most = mostOneCallUsd();
  say(`Folders ${read.length}; records ${forms.length}; forms that get plain lines ${toCall}; files not read as a record ${read.reduce((n, r) => n + r.unreadable, 0)}.`);
  say(`Words version ${PLAIN_WORDS_VERSION}. Each call: ${PLAIN_CALL_MS} milliseconds, ${PLAIN_CALL_ATTEMPTS} attempt. Up to ${toCall} calls, at most ${usd(most)} each; the cap is ${usd(a.cap)}${toCall * most > a.cap ? `, which the most a call can cost reaches after ${Math.floor(a.cap / most)} calls: the tool stops there if calls cost that much` : ''}.`);
  if (toCall === 0) { close(); return refuse('none of the records holds a form that gets plain lines'); }
  if (!a.dry) {
    const typed = (await ask.question(`This is the one pass over the held-out side. Type ${GO_WORD} to make the calls, anything else to stop: `)).trim();
    if (typed !== GO_WORD) { close(); return refuse('the go was not typed: no call was made and no file was written'); }
  }
  close();

  const { rows, spentUsd, stoppedAtCap } = await passOver({
    forms, capUsd: a.cap, marked, now,
    turn: a.dry ? dryTurnOf() : turn,
    onForm: (n, of, call) => { if (n % 10 === 0 || n === of) say(`form ${n} of ${of}${call.made ? '' : ' (no call)'}`); },
  });
  const head = { dry: a.dry, at: new Date(now()).toISOString(), folders: read, capUsd: a.cap, spentUsd, stoppedAtCap, markedSymbols: marked.size };
  fs.mkdirSync(a.out, { recursive: true });
  fs.writeFileSync(path.join(a.out, names.print), printOf({ rows, ...head }), { encoding: 'utf8', flag: 'wx' });
  const countsPage = countsPageOf({ rows, ...head });
  fs.writeFileSync(path.join(a.out, names.counts), countsPage, { encoding: 'utf8', flag: 'wx' });
  say('');
  say(countsPage);
  say(`The exam owner's file: ${path.join(a.out, names.print)}`);
  say(`The counts page: ${path.join(a.out, names.counts)}`);
  return { code: 0, rows: rows.length, spentUsd, stoppedAtCap, files: names };
}
