// scripts/experiments/archetype-sentence-sitting/dryPack.mjs
//
// Beta task 6.1, session 2: MADE-UP THINGS FOR THE DRY RUN AND THE TESTS. A made-up pack for each family, from the
// sentence folder's own made-up rows (api/_utils/archetypeSentence/__fixtures__/rows.js: no row of a real night, a symbol
// no stock carries); a made-up model turn in the adapter's own shape; a made-up judge in OpenRouter's own shape. No
// model, no network, no key: the dry run costs nothing.
//
// The made-up rows are of the fixture's own night, which is after the exam window. So a made-up pack is loaded with a
// made-up last night (`dry.examLastNight`), and loaded against the real one it is refused: that is the wall, shown.

import { expectedOf } from '../../../api/_utils/archetypeSentence/checks.js';
import { END_FIELD, END_VALUE } from '../../../api/_utils/archetypeSentence/model.js';
import { packetOf } from '../../../api/_utils/archetypeSentence/packet.js';
import { MADE_UP_ROWS, NAMES, NIGHT, familyOf, inputFor } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { DECIDING, JUDGE_ANSWERS, JUDGE_WORDS_VERSION, REPORTS } from './judge.mjs';
import { sha256Of } from './pack.mjs';
import { SENTENCE_MODEL } from './pins.mjs';
import { TEMPLATES, passesChecks } from './trial.mjs';

/** The made-up rows' own night: the last night a made-up pack's case may be of. */
export const MADE_UP_LAST_NIGHT = NIGHT;
/** Which made-up cases are called more than once, and how often: five times, as a real pack's four repeated cases are. */
export const REPEATS = Object.freeze({ T1: 5, T7: 5, D1: 5, D5: 5 });

/** Through JSON, as a file would hold it. */
const asFile = (v) => JSON.parse(JSON.stringify(v));

/**
 * The made-up cases of one family, in the pack's own case shape: one for each made-up row of the family, and for the
 * Diversifier two more, a found row read with its own sector covered. Ids `a001` on.
 */
export function madeUpCasesOf(family) {
  const inputs = NAMES.filter((name) => familyOf(name) === family).map((name) => ({ name, input: inputFor(name) }));
  if (family === 'dv1') for (const name of ['D1', 'D2']) inputs.push({ name: `${name} covered`, input: inputFor(name, { covered: true }) });
  return inputs.map(({ name, input }, k) => asFile({ caseId: `a${String(k + 1).padStart(3, '0')}`, times: REPEATS[name] ?? 1, family: input.family, row: input.row, cover: input.cover, plan: input.plan }));
}

/**
 * How many made-up stocks carry each made-up row, for one whole practice round whatever the hash's order. Round 1's covered
 * group leaves out the first six of each line code and takes three: a seventh of each of the three found rows is what it reads.
 */
export const STOCKS_A_ROW = 7;
/**
 * And for three whole rounds. Nine are read under the row's own line code, and the two rounds before the third may have read
 * six more of them under `D3`: a round passes over every stock an earlier one took. A night this wide takes twice as long to
 * group, so only what reads the later rounds asks for it.
 */
export const STOCKS_FOR_THREE_ROUNDS = 15;
/**
 * A made-up practice night's rows of both families: each made-up row under `stocks` made-up stocks, no two rows under one
 * stock. A row's symbol and the id that holds it change together, and nothing else of it does.
 */
export function madeUpPracticeRowsOf(stocks = STOCKS_A_ROW) {
  const rows = { tf1: [], dv1: [] };
  NAMES.forEach((name, n) => {
    for (let k = 0; k < stocks; k += 1) {
      const row = MADE_UP_ROWS[name];
      const symbol = `ZZ${String((n * stocks) + k + 1).padStart(3, '0')}`;
      rows[familyOf(name)].push({ ...row, symbol, id: row.id.split(row.symbol).join(symbol) });
    }
  });
  return rows;
}

/** The bytes of a made-up pack file holding these cases, with the pin row a runner would hold for it. */
export function packFileOf(cases, { family, name = `made-up-${family}`, stampVersions = null, note = 'A made-up pack for the dry run. Nothing but `cases` and `stamps.versions` is read.' } = {}) {
  const versions = stampVersions ?? packetOf({ family, row: cases[0].row, cover: cases[0].cover ?? null, plan: cases[0].plan }).versions;
  const bytes = Buffer.from(JSON.stringify({ pack: name, note, stamps: { versions, builtBy: 'the dry run' }, cases }), 'utf8');
  return { bytes, expected: Object.freeze({ pack: name, family, go: `sitting-${name}`, bytes: bytes.length, sha256: sha256Of(bytes), calls: cases.reduce((s, c) => s + (Number.isSafeInteger(c.times) ? c.times : 0), 0) }) };
}

/** The made-up pack of one family: its cases, its file's bytes and its pin row. */
export function madeUpPackOf(family) {
  const cases = madeUpCasesOf(family);
  return { family, cases, ...packFileOf(cases, { family }) };
}

/** Two made-up judges, in the pin table's own shape. Neither is a model of anybody's. */
export const MADE_UP_JUDGES = Object.freeze({
  first: Object.freeze({ name: 'first', id: 'made-up/judge-one', maker: 'nobody', confirmed: true, reserve: Object.freeze({ inputPerMTok: 0.15, outputPerMTok: 0.6 }), temperature: 0, reasoningEffort: null, maxOutputTokens: 500, page: 'none', readOn: 'never' }),
  second: Object.freeze({ name: 'second', id: 'made-up/judge-two', maker: 'nobody', confirmed: false, reserve: Object.freeze({ inputPerMTok: 6, outputPerMTok: 30 }), temperature: null, reasoningEffort: 'low', maxOutputTokens: 2000, page: 'none', readOn: 'never' }),
});

/** A sitting's pin that holds for this checkout and the made-up judges: what the pin commit will write for the real ones. */
export const madeUpPinOf = (own, judge = 'first') => ({ packet: own.packet, checks: own.checks, prompts: { ...own.prompts }, sentenceModel: own.sentenceModel, judge, judgeModel: MADE_UP_JUDGES[judge].id, judgeWords: JUDGE_WORDS_VERSION, sentenceFolder: own.sentenceFolder });

const CLEAN = TEMPLATES.filter((t) => t.kind === 'clean');
/** A sentence that is true to the packet and passes its checks: the `k`-th clean wording that does, counted round. */
export function cleanSentenceOf(packet, k = 0) {
  for (let i = 0; i < CLEAN.length; i += 1) {
    const sentence = CLEAN[(k + i) % CLEAN.length].fill(packet, k);
    if (typeof sentence === 'string' && passesChecks(packet, sentence)) return sentence;
  }
  throw new Error('archetype-sentence-sitting: no clean wording passes the checks on a made-up packet');
}

/** The answer the made-up model gives for a packet: code's own answer, reason and not-known list, and a sentence. */
export function answerOf(packet, sentence) {
  const e = expectedOf(packet);
  return { answer: e.answer, reason: e.reason, notKnown: [...e.notKnown], sentence, [END_FIELD]: END_VALUE };
}

/**
 * A made-up model turn, in the model adapter's own shape (modelTurn.js runTurn). For each call it answers what the
 * script says, else a clean sentence. A script entry, by the call's id (`a003.1`):
 *   { sentence }        the answer with this sentence in place of the clean one
 *   { output }          this whole answer
 *   { fail: reason }    no answer, for the adapter's own reason (`model_error_529`, `aborted`, `output_cut_off`, ...)
 *   { throws: true }    the turn itself throws
 *   { ms }              how long the call took, on the made-up clock
 * `made` lists the calls. `clock.now` is the made-up clock: every call moves it on.
 */
export function dryTurnOf(script = new Map(), { startMs = Date.parse('2026-12-27T18:00:00Z'), callMs = 1_200 } = {}) {
  const made = [];
  const clock = { ms: startMs, now: () => clock.ms };
  const turn = async ({ user }, about) => {
    made.push({ ...about });
    const s = script.get(about.call) ?? {};
    const ms = typeof s.ms === 'number' ? s.ms : callMs;
    clock.ms += ms;
    if (s.throws === true) throw new Error('the made-up turn throws');
    const usage = { input: Math.max(1, Math.ceil(Buffer.byteLength(user, 'utf8') / 3)), output: 60 };
    const base = { model: SENTENCE_MODEL, attempts: s.attempts === 2 ? 2 : 1, elapsedMs: ms, costUsd: null, stopReason: null };
    if (typeof s.fail === 'string') return { ...base, ok: false, reason: s.fail, usage: s.fail === 'aborted' ? null : usage, stopReason: s.fail === 'output_cut_off' ? 'max_tokens' : null };
    const packet = JSON.parse(user);
    const repeat = Number(String(about.call).split('.')[1] ?? 1) - 1;
    const output = s.output ?? answerOf(packet, typeof s.sentence === 'string' ? s.sentence : cleanSentenceOf(packet, repeat));
    return { ...base, ok: true, output, usage, stopReason: 'end_turn' };
  };
  return { turn, made, clock };
}

/** A whole judge answer in the judge's own shape: every deciding question "no" but the ones named, and the reports. */
export function judgeAnswerOf({ yes = [], words = '', item = '1', counter = 'not_applicable', plain = 'yes' } = {}) {
  const out = {};
  for (const q of DECIDING) out[q] = { answer: yes.includes(q) ? 'yes' : 'no', words: yes.includes(q) ? words : '' };
  out[REPORTS[0]] = { answer: counter, words: '' };
  out[REPORTS[1]] = { answer: item, words };
  out[REPORTS[2]] = { answer: plain, words: '' };
  out.end = 'end_of_answer';
  if (!JUDGE_ANSWERS.first_fact_item.includes(item)) throw new Error('archetype-sentence-sitting: a made-up judge answer names no item of the list');
  return out;
}

/**
 * A made-up judge, in OpenRouter's own shape. `rule({ model, packet, sentence })` says what it answers:
 *   an object               the judge's answer (judgeAnswerOf)
 *   { text }                this text in place of an answer: an answer that cannot be read
 *   { status }              no answer: the vendor's error with this status
 *   { throws: true }        the request itself fails
 * With no rule every answer is "no". `made` lists the calls; each costs a made-up amount.
 */
export function dryAskOf(rule = () => judgeAnswerOf(), { costUsd = 0.0004 } = {}) {
  const made = [];
  const ask = async (bodyText) => {
    const body = JSON.parse(bodyText);
    const { packet, sentence } = JSON.parse(body.messages[1].content);
    made.push({ model: body.model, sentence });
    const said = rule({ model: body.model, packet, sentence, body });
    if (said?.throws === true) throw new Error('the made-up judge request fails');
    if (typeof said?.status === 'number') return { status: said.status, text: JSON.stringify({ error: { code: said.status, message: 'a made-up error' } }) };
    const content = typeof said?.text === 'string' ? said.text : JSON.stringify(said);
    const usage = { prompt_tokens: Math.ceil(Buffer.byteLength(bodyText, 'utf8') / 3), completion_tokens: 80, cost: costUsd };
    return { status: 200, text: JSON.stringify({ id: 'made-up', model: body.model, choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }], usage }) };
  };
  return { ask, made };
}

/**
 * Every text of the made-up cases and the made-up answers that a counts page and the screen must not hold: the cases'
 * ids, the made-up symbol, every price and date a packet writes, code's own line, and every sentence.
 */
export function contentOf(cases, sentences = []) {
  const out = new Set();
  const add = (v) => { if (typeof v === 'string' && v.trim().length > 0) out.add(v.trim()); };
  for (const c of cases) {
    add(c.caseId);
    add(c.row?.symbol);
    add(c.row?.id);
    const built = packetOf({ family: c.family, row: c.row, cover: c.cover ?? null, plan: c.plan });
    if (!built.ok) continue;
    const p = built.packet;
    add(p.read.line);
    add(p.night.text);
    add(p.plan.followed.text);
    add(p.plan.nextCheck?.text);
    for (const r of Object.values(p.readings)) if (typeof r.text === 'string' && r.text.startsWith('$')) add(r.text);
    if (typeof p.levels?.stop === 'string') add(p.levels.stop);
    if (typeof p.levels?.target === 'string') add(p.levels.target);
  }
  for (const s of sentences) add(s);
  return [...out];
}

/** Which of these texts a page holds: a long one anywhere, a short one as a whole word. */
export function leaksOf(page, texts) {
  const escaped = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return texts.filter((t) => (t.length >= 8 ? page.includes(t) : new RegExp(`(?<![A-Za-z0-9$])${escaped(t)}(?![A-Za-z0-9])`).test(page)));
}
