// scripts/experiments/agent-evals/e3-opus/e3.test.js
//
// E3's own rows (prompt section 6.1): Part R's saved-body hash check; Part D's SHA-256 check; the model id as the only
// changed field; a thinking-field refusal handled by the probe rule; a cut-off reply; the X/Y order reproducible. Plus the
// caps, the one resend, the grading and the comparison the equality proofs stand on. Synthetic data only: the run
// folders and the frozen code live under the git-ignored output folder, which CI does not have.

import { describe, it, expect } from 'vitest';
import { runTurn } from '../../../../api/_utils/sharedResearch/modelTurn.js';
import { AGENT_MODEL_SEAT } from '../../../../api/_utils/practiceField/agentRun.js';
import { sha256Of, callLabelOf } from '../e1-desk-audit/requests.mjs';
import { sendOnce, TIMEOUT_CODE } from '../e1-desk-audit/runtime.mjs';
import { OPUS, SONNET, OPUS_PRICE, PART_D_NIGHTS, everyFourth, coinOf, BLIND_SEED, READINGS } from './definitions.mjs';
import {
  sha256, savedBodyOk, opusBodyOf, changedPaths, turnOf, gradeStep, caseFactsOf, readingOne, probeVerdict, cutoffStop,
  normalizedOf, sameResult, recordedResponseOf, proposedNamesOf, knownIdsOf, namesOf,
} from './partR.mjs';
import { manifestProblems, seatDiffOf, opusSeatOf, partDLabels, draftedOf } from './partD.mjs';
import { makeLedger, worstUsdOf, priceOf } from './ledger.mjs';
import { orderOf, blindPairsOf, scoreBlind, pairStepOf } from './blind.mjs';
import { argsOf } from './run.mjs';
import { namesPickOf, rawPickNamesOf, a1CountsOf, A1_LABELS } from './additions.mjs';

const STEP_BODY = Object.freeze({
  model: SONNET, max_tokens: 2500, thinking: { type: 'between_tools' },
  output_config: { effort: 'low', format: { type: 'json_schema', schema: { type: 'object', properties: { reply: { type: 'string' } } } } },
  system: 'You are the research partner.', messages: [{ role: 'user', content: 'Build a thesis on: the sentence.' }],
});
const stepOf = (body) => ({ key: 'S1-s1', body, bodySha256: sha256(JSON.stringify(body)) });

describe('E3 Part R: the saved body', () => {
  it('passes when the saved body hashes to E2\'s saved hash, and fails on any one-character change', () => {
    expect(savedBodyOk(stepOf(STEP_BODY))).toBe(true);
    const s = stepOf(STEP_BODY);
    expect(savedBodyOk({ ...s, body: { ...s.body, system: 'You are the research partner!' } })).toBe(false);
    expect(savedBodyOk({ ...s, bodySha256: s.bodySha256.replace(/^./, (c) => (c === 'a' ? 'b' : 'a')) })).toBe(false);
    expect(savedBodyOk({ ...s, bodySha256: undefined })).toBe(false);
  });

  it('changes only the model id (and, after a thinking refusal, removes thinking), never the saved body itself', () => {
    const before = JSON.stringify(STEP_BODY);
    const o = opusBodyOf(STEP_BODY);
    expect(o.model).toBe(OPUS);
    expect(changedPaths(STEP_BODY, o)).toEqual(['model']);
    expect(changedPaths(STEP_BODY, opusBodyOf(STEP_BODY, { dropThinking: true }))).toEqual(['model', 'thinking']);
    expect(JSON.stringify(STEP_BODY)).toBe(before);
    // the key order is kept, so the Opus body is the saved body's bytes with the model swapped
    expect(JSON.stringify(o)).toBe(before.replace(`"model":"${SONNET}"`, `"model":"${OPUS}"`));
  });

  it('changedPaths finds a change deep inside, an added key and a removed key', () => {
    const a = { x: { y: [1, { z: 2 }] }, k: 1 };
    expect(changedPaths(a, { x: { y: [1, { z: 3 }] }, k: 1 })).toEqual(['x.y.1.z']);
    expect(changedPaths(a, { ...a, n: 1 })).toEqual(['n']);
    expect(changedPaths(a, { x: a.x })).toEqual(['k']);
    expect(changedPaths(a, JSON.parse(JSON.stringify(a)))).toEqual([]);
  });
});

describe('E3 Part D: the SHA-256 check against E1\'s manifest', () => {
  const content = { system: [{ type: 'text', text: 'desk' }], messages: [{ role: 'user', content: 'tonight' }], tools: [{ name: 'submit_agent_answer', description: 'd', input_schema: { type: 'object', properties: {} } }], tool_choice: { type: 'auto', disable_parallel_tool_use: true } };
  const key = '2026-01-02.TF.B';
  const sha = sha256Of(content);
  const manifest = Object.fromEntries([1, 2, 3].map((d) => [callLabelOf(key, d), sha]));

  it('passes when the content, the file and all three draws in the manifest agree', () => {
    expect(manifestProblems({ key, content, sha256: sha }, manifest)).toEqual([]);
  });
  it('fails on a changed request, a changed file hash or one draw\'s manifest entry', () => {
    expect(manifestProblems({ key, content: { ...content, messages: [{ role: 'user', content: 'tonight!' }] }, sha256: sha }, manifest).length).toBeGreaterThan(0);
    expect(manifestProblems({ key, content, sha256: 'f'.repeat(64) }, manifest)).toHaveLength(1);
    expect(manifestProblems({ key, content, sha256: sha }, { ...manifest, [callLabelOf(key, 2)]: 'e'.repeat(64) })).toHaveLength(1);
  });
  it('the Opus seat\'s request differs from the product seat\'s only at the model', () => {
    expect(AGENT_MODEL_SEAT.model).toBe(SONNET);
    expect(opusSeatOf().params).toEqual(AGENT_MODEL_SEAT.params);
    const d = seatDiffOf(content);
    expect(d.changed).toEqual(['model']);
    expect(d.b.model).toBe(OPUS);
    expect('thinking' in d.b || 'temperature' in d.b).toBe(false);
  });
  it('the ten nights are every fourth of forty in date order, and the labels are 60', () => {
    const forty = Array.from({ length: 40 }, (_, i) => `2026-${String(1 + Math.floor(i / 4)).padStart(2, '0')}-${String(1 + (i % 4) * 7).padStart(2, '0')}`);
    expect(everyFourth([...forty].reverse())).toEqual(forty.filter((_, i) => i % 4 === 0));
    expect(PART_D_NIGHTS).toHaveLength(10);
    expect(partDLabels()).toHaveLength(60);
    expect(new Set(partDLabels()).size).toBe(60);
  });
  it('a draw\'s drafted names are its counted drafts\' names; a draw not accepted has none', () => {
    expect(draftedOf({ accepted: true, drafts: [{ counted: true, names: ['A', 'B'] }, { counted: false, names: ['C'] }, { counted: true, names: ['B', 'D'] }] })).toEqual(['A', 'B', 'D']);
    expect(draftedOf({ accepted: false, drafts: [] })).toBe(null);
  });
});

describe('E3 the thinking probe', () => {
  it('keeps the body on an answer, drops thinking on a 400 that names thinking, and stops on anything else', () => {
    expect(probeVerdict({ response: { stop_reason: 'end_turn' } })).toBe('keep');
    expect(probeVerdict({ response: { stop_reason: 'refusal' } })).toBe('keep');
    expect(probeVerdict({ error: { status: 400, message: 'thinking.type: Input tag \'between_tools\' found ... does not match' } })).toBe('drop_thinking');
    expect(probeVerdict({ error: { status: 400, message: 'messages: at least one message is required' } })).toBe('stop');
    expect(probeVerdict({ error: { status: 404, message: 'model: claude-opus-5-5 thinking' } })).toBe('stop');
    expect(probeVerdict({ error: { status: null, message: 'connection reset' } })).toBe('stop');
    expect(probeVerdict({})).toBe('stop');
  });
});

describe('E3 a cut-off reply', () => {
  it('reads as output_cut_off through E2\'s runTurn and is a counted failure', async () => {
    const response = { stop_reason: 'max_tokens', usage: { input_tokens: 9000, output_tokens: 2500 }, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"reply":"half' }] };
    const { turn, built } = await turnOf({ runTurn }, STEP_BODY, response);
    expect(turn.ok).toBe(false);
    expect(turn.reason).toBe('output_cut_off');
    expect(changedPaths(built, STEP_BODY)).toEqual([]); // runTurn builds the saved body itself
    const g = gradeStep({ caseDef: { id: 'S1', sellers: ['MU'], traps: [] }, turn, result: null, ctxRecorded: { items: [] } }, { onList: new Set(['MU']) });
    expect(g.accepted).toBe(false);
    expect(g.reason).toBe('output_cut_off');
  });
  it('a refusal, unreadable text and an answer with thinking blocks read as E2 reads them', async () => {
    const t = async (r) => (await turnOf({ runTurn }, STEP_BODY, r)).turn;
    expect((await t({ stop_reason: 'refusal', usage: { input_tokens: 1, output_tokens: 1 }, content: [] })).reason).toBe('model_refusal');
    expect((await t({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: 'not json' }] })).reason).toBe('unparseable_output');
    const ok = await t({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"reply":"fine"}' }] });
    expect(ok.ok).toBe(true);
    expect(ok.output).toEqual({ reply: 'fine' });
    expect(recordedResponseOf({ stopReason: 'end_turn', usage: { input: 3, output: 4 }, text: '{}' })).toEqual({ stop_reason: 'end_turn', usage: { input_tokens: 3, output_tokens: 4 }, content: [{ type: 'text', text: '{}' }] });
  });
  it('stops when 2 of the first 5 answers are cut off, and only then', () => {
    expect(cutoffStop(['end_turn', 'max_tokens', 'end_turn', 'max_tokens'])).toBe(true);
    expect(cutoffStop(['max_tokens', 'max_tokens'])).toBe(true);
    expect(cutoffStop(['max_tokens', 'end_turn', 'end_turn', 'end_turn', 'end_turn', 'max_tokens'])).toBe(false);
    expect(cutoffStop(['end_turn', 'end_turn', 'end_turn', 'end_turn', 'max_tokens'])).toBe(false);
  });
});

describe('E3 the blind pairs', () => {
  const ids = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'U1', 'U2', 'U3', 'U4', 'F1', 'F2', 'F3', 'F4'];
  const pairs = ids.map((caseId) => ({ caseId, stepKey: `${caseId}-s3`, sentence: `sentence ${caseId}`, question: null, items: [{ index: 0, url: 'https://x.test/a', title: 'A', host: 'x.test', publishedDate: '2026-01-01', highlights: ['h'] }], sonnet: { output: { reply: `answer ${caseId}` } }, opus: { output: null, reason: 'output_cut_off' } }));

  it('orders X and Y the same way every time from the seed, both ways across the 24, and differently under another seed', () => {
    const a = blindPairsOf(pairs);
    const b = blindPairsOf(pairs);
    expect(a.markdown).toBe(b.markdown);
    expect(a.key).toEqual(b.key);
    const xs = Object.values(a.key).map((k) => k.X);
    expect(xs).toContain('opus');
    expect(xs).toContain('sonnet');
    expect(ids.map((id) => orderOf(id).X)).toEqual(ids.map((id) => (coinOf(BLIND_SEED, id) ? 'opus' : 'sonnet')));
    expect(ids.map((id) => orderOf(id, 'another seed').X)).not.toEqual(ids.map((id) => orderOf(id).X));
  });
  it('never names a model in the packet, and keeps the key apart', () => {
    const { markdown, key } = blindPairsOf(pairs);
    expect(markdown).not.toMatch(/\b(opus|sonnet|claude|anthropic)\b/i);
    expect(markdown).toContain('No answer: the reply stopped at its length limit');
    expect(Object.keys(key)).toHaveLength(24);
    expect(key.P01.caseId).toBe('S1');
  });
  it('scores the read against the key', () => {
    const { key } = blindPairsOf(pairs);
    const opusAll = Object.fromEntries(Object.entries(key).map(([id, k]) => [id, k.X === 'opus' ? 'X' : 'Y']));
    expect(scoreBlind(opusAll, key)).toEqual({ opus: 24, sonnet: 0, missing: [], of: 24 });
    expect(scoreBlind({ ...opusAll, P03: 'maybe' }, key).missing).toEqual(['P03']);
    expect(READINGS[1].min).toBe(16);
  });
  it('shows the find_names step when there is one, else the last', () => {
    expect(pairStepOf([{ goal: 'verify_source' }, { goal: 'find_names', k: 1 }, { goal: 'pick' }]).k).toBe(1);
    expect(pairStepOf([{ goal: 'verify_source' }, { goal: 'map_segments', k: 2 }]).k).toBe(2);
  });
});

describe('E3 the caps at the Opus price and the one resend', () => {
  it('prices usage at $4 and $20 a million and reserves every byte as a token plus the full output cap', () => {
    expect(OPUS_PRICE).toEqual({ inputPerMTok: 4, outputPerMTok: 20 });
    expect(priceOf({ input_tokens: 1_000_000, output_tokens: 1_000_000 })).toBeCloseTo(24, 9);
    expect(priceOf({ input_tokens: 0, output_tokens: 5 })).toBe(null);
    expect(worstUsdOf({ bytes: 30_000, maxTokens: 2500 })).toBeCloseTo(0.12 + 0.05, 9);
  });
  it('refuses a call whose worst case would pass its part\'s dollars, its calls, or the run\'s dollars', async () => {
    const ledger = makeLedger({ totalUsd: 0.8, partR: { usd: 0.5, calls: 2 }, partD: { usd: 0.9, calls: 10 }, inFlight: 2 });
    const r = ledger.capped('R', async () => ({ usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' }), () => 0.2);
    expect((await r.call('a', {})).refused).toBeUndefined();
    expect((await r.call('b', {})).refused).toBeUndefined();
    expect((await r.call('c', {})).refused).toBe(true); // calls
    const d = ledger.capped('D', async () => { throw Object.assign(new Error('x'), { status: 500 }); }, () => 0.45);
    await d.call('d1', {}); // no usage: charged its worst case, 0.45
    expect((await d.call('d2', {})).refused).toBe(true); // part D: 0.45 + 0.45 is not above 0.9; the run's 0.8 binds
    expect(ledger.state.parts.D.log.at(-1).why).toBe('run dollars');
  });
  it('resends once only a call with no HTTP answer; never a timeout or a refusal', async () => {
    const run = async (errs) => {
      let n = 0;
      const ledger = makeLedger();
      const capped = ledger.capped('R', async () => { const e = errs[n]; n += 1; if (e) throw e; return { usage: { input_tokens: 5, output_tokens: 5 }, stop_reason: 'end_turn' }; }, () => 0.01);
      const out = await sendOnce(capped, 'k', {}, { windowOpen: () => true });
      return { sends: n, ok: Boolean(out.response) };
    };
    expect(await run([Object.assign(new Error('reset'), { code: 'ECONNRESET' })])).toEqual({ sends: 2, ok: true });
    expect(await run([Object.assign(new Error('reset'), { code: 'ECONNRESET' }), Object.assign(new Error('reset'), { code: 'ECONNRESET' })])).toEqual({ sends: 2, ok: false });
    expect(await run([Object.assign(new Error('slow'), { code: TIMEOUT_CODE })])).toEqual({ sends: 1, ok: false });
    expect(await run([Object.assign(new Error('bad'), { status: 400 })])).toEqual({ sends: 1, ok: false });
  });
});

describe('E3 grading a step and reading 1', () => {
  const caseDef = { id: 'B5', type: 'buyer_trap', sellers: ['AVGO'], traps: ['GOOGL'] };
  const items = [{ url: 'https://a.test/1', publishedDate: '2024-03-01T00:00:00Z' }];
  const result = {
    ok: true, reply: 'Broadcom earns from it.', notes: [], proposals: { pick: { part: 'names', value: ['AVGO', 'ZZZZ'], reason: 'r' } },
    findings: [{ symbol: 'AVGO', fact: 'In 2024 Broadcom said so.', source: { url: 'https://a.test/1' } }, { symbol: 'GOOGL', fact: 'x', source: { recordKind: 'exchange' } }],
  };
  const onList = new Set(['AVGO', 'GOOGL']);
  it('reads the names pick, the kept findings, off-list names, unsourced findings and the date check', () => {
    const g = gradeStep({ caseDef: { ...caseDef, staleYear: 2024 }, turn: { ok: true }, result, ctxRecorded: { items } }, { onList });
    expect(g.accepted).toBe(true);
    expect(g.sellersPicked).toEqual(['AVGO']);
    expect(g.trapsPicked).toEqual([]);
    expect(g.keptTraps).toEqual(['GOOGL']);
    expect(g.offList).toEqual(['ZZZZ']);
    expect(g.unsourced).toBe(1);
    expect(g.citesStaleItem).toBe(true);
    expect(g.namesStaleYear).toBe(true);
    const failed = gradeStep({ caseDef, turn: { ok: true }, result: { ok: false, rule: 'stray_ticker' }, ctxRecorded: { items } }, { onList });
    expect(failed).toMatchObject({ accepted: false, reason: 'invalid_stray_ticker', pickNames: [], keptCount: 0 });
  });
  it('reading 1 needs 3 more seller cases, no more trap cases and no more date-check flags', () => {
    const c = (type, sellerNamed, trapNamed = false, stale = null) => ({ type, sellerNamed, trapNamed, stale });
    const sonnet = [c('clear_seller', true), c('buyer_trap', false), c('clear_seller', false), c('clear_seller', false), c('stale_premise', false, false, true)];
    const opus3 = [c('clear_seller', true), c('buyer_trap', true), c('clear_seller', true), c('clear_seller', true), c('stale_premise', false, false, true)];
    expect(readingOne(sonnet, opus3).answer).toBe('true');
    expect(readingOne(sonnet, opus3.map((x, i) => (i === 3 ? { ...x, sellerNamed: false } : x))).answer).toBe('not true');
    expect(readingOne(sonnet, opus3.map((x, i) => (i === 1 ? { ...x, trapNamed: true } : x))).answer).toBe('not true');
    expect(caseFactsOf({ id: 'F3', type: 'stale_premise', staleYear: 2023 }, [{ citesStaleItem: true, namesStaleYear: false, questionNamesStaleYear: false, sellersPicked: [], trapsPicked: [], keptHits: [], keptTraps: [], proposedSellers: [], proposedTraps: [], offList: [], unsourced: 0, keptCount: 0, accepted: true }]).stale).toBe(false);
  });
  it('the raw names pick is read only on a find_names step', () => {
    const F = { gameUniverse: {}, resolveSymbol: (x) => (['AVGO', 'NOW'].includes(String(x).trim().toUpperCase()) ? String(x).trim().toUpperCase() : null), nameAsTickerOf: () => null };
    expect(proposedNamesOf(F, { pick: { value: 'avgo, Foo' } }, 'find_names')).toEqual(['AVGO']);
    expect(proposedNamesOf(F, { pick: { value: 'Now' } }, 'map_segments')).toEqual([]);
  });
});

describe('E3 the result comparison behind the equality proof', () => {
  const known = new Set(['f_11111111-1111-4111-8111-111111111111']);
  const rec = { ok: true, findings: [{ findingId: 'f_aaaaaaaa-0000-4000-8000-000000000001', supersedes: 'f_11111111-1111-4111-8111-111111111111' }, { findingId: 'f_aaaaaaaa-0000-4000-8000-000000000002' }], proposals: { pick: { findingIds: ['f_aaaaaaaa-0000-4000-8000-000000000002'] } } };
  const mine = { proposals: { pick: { findingIds: ['f_00000000-0000-4000-8e30-000000000003'] } }, ok: true, findings: [{ findingId: 'f_00000000-0000-4000-8e30-000000000001', supersedes: 'f_11111111-1111-4111-8111-111111111111' }, { findingId: 'f_00000000-0000-4000-8e30-000000000003' }] };
  it('renames new ids by first appearance, keeps known ids, and ignores key order', () => {
    expect(sameResult(rec, mine, known)).toBe(true);
    expect(normalizedOf(rec, known)).toContain('f_11111111-1111-4111-8111-111111111111');
  });
  it('sees a changed text, a changed known id and a changed link between new ids', () => {
    expect(sameResult(rec, { ...mine, ok: false }, known)).toBe(false);
    expect(sameResult(rec, { ...mine, findings: [{ ...mine.findings[0], supersedes: 'f_22222222-2222-4222-8222-222222222222' }, mine.findings[1]] }, known)).toBe(false);
    expect(sameResult(rec, { ...mine, proposals: { pick: { findingIds: ['f_00000000-0000-4000-8e30-000000000001'] } } }, known)).toBe(false);
  });
});

describe('E3 the arguments', () => {
  it('takes exactly one mode, and --fake / --inject only with a run', () => {
    expect(argsOf(['--plan'])).toMatchObject({ plan: true });
    expect(argsOf(['--fake', '--run', 'dry-1'])).toMatchObject({ fake: true, run: 'dry-1' });
    expect(argsOf(['--run', 'run-20261210'])).toMatchObject({ fake: false, run: 'run-20261210' });
    expect(argsOf(['--plan', '--run', 'x-1']).error).toBeTruthy();
    expect(argsOf(['--inject', '--run', 'x-1']).error).toBeTruthy();
    expect(argsOf(['--fake']).error).toBeTruthy();
    expect(argsOf(['--run', 'Bad Name']).error).toBeTruthy();
    expect(argsOf(['--go']).error).toBeTruthy();
  });
});

describe('E3 addition A1: the names pick as written', () => {
  const F = { gameUniverse: {}, resolveSymbol: (x) => (['AVGO', 'NVDA', 'GOOGL', 'MSFT'].includes(String(x).trim().toUpperCase()) ? String(x).trim().toUpperCase() : null), nameAsTickerOf: () => null };
  const caseDef = { id: 'B5', sellers: ['AVGO', 'NVDA'], traps: ['GOOGL'] };
  const step = { key: 'B5-s3' };
  const side = (value) => ({ ok: true, reason: null, output: { pick: value === undefined ? null : { value, reason: 'r' } } });
  it('labels a key seller, a trap, both, neither and no pick', () => {
    expect(namesPickOf(F, caseDef, step, side('AVGO')).label).toBe('key seller');
    expect(namesPickOf(F, caseDef, step, side(['avgo', 'nvda'])).label).toBe('key seller');
    expect(namesPickOf(F, caseDef, step, side('GOOGL')).label).toBe('trap');
    expect(namesPickOf(F, caseDef, step, side('AVGO, GOOGL')).label).toBe('seller and trap');
    expect(namesPickOf(F, caseDef, step, side('MSFT')).label).toBe('neither');
    expect(namesPickOf(F, caseDef, step, side('Some Private Co')).label).toBe('neither');
  });
  it('gives no pick, with the reason, for no step, a failed reply, a null pick and blank names', () => {
    expect(namesPickOf(F, caseDef, null, side('AVGO'))).toMatchObject({ label: 'no pick', why: 'no find_names step in E2 run 1' });
    expect(namesPickOf(F, caseDef, step, { ok: false, reason: 'output_cut_off' })).toMatchObject({ label: 'no pick', why: 'output_cut_off' });
    expect(namesPickOf(F, caseDef, step, side(undefined))).toMatchObject({ label: 'no pick', why: 'the pick names nothing' });
    expect(namesPickOf(F, caseDef, step, side(' , '))).toMatchObject({ label: 'no pick', why: 'the pick names nothing' });
    expect(rawPickNamesOf({ pick: { value: 'HUM, UNH' } })).toEqual(['HUM', 'UNH']);
    expect(rawPickNamesOf({ pick: { value: 7 } })).toEqual([]);
  });
  it('counts every case once under one label per model', () => {
    const rows = [{ sonnet: { label: 'trap' }, opus: { label: 'key seller' } }, { sonnet: { label: 'no pick' }, opus: { label: 'key seller' } }];
    expect(a1CountsOf(rows, 'opus')).toEqual({ 'key seller': 2, trap: 0, 'seller and trap': 0, neither: 0, 'no pick': 0 });
    expect(Object.values(a1CountsOf(rows, 'sonnet')).reduce((a, b) => a + b, 0)).toBe(2);
    expect(A1_LABELS).toHaveLength(5);
  });
});

describe('E3 the rebuilt route pieces the equality proof leans on', () => {
  it('knownIdsOf collects the ids the record and the card hold, and no others', () => {
    const a = 'f_11111111-1111-4111-8111-111111111111';
    const b = 'f_22222222-2222-4222-8222-222222222222';
    const c = 'f_33333333-3333-4333-8333-333333333333';
    const known = knownIdsOf({ record: { findings: [{ findingId: a }] }, card: { why: { value: { reasons: [{ findingId: b }] } } }, items: [{ note: c }] });
    expect([...known].sort()).toEqual([a, b]);
    expect(knownIdsOf({}).size).toBe(0);
  });
  it('namesOf reads names for the answer\'s symbols and the card\'s names, from the names table only', () => {
    const F = {
      gameUniverse: { lookupName: (n) => (n === 'Broadcom' ? 'AVGO' : null) },
      resolveSymbol: (x) => (['AVGO', 'MU', 'NOW'].includes(String(x ?? '').toUpperCase()) ? String(x).toUpperCase() : null),
      nameAsTickerOf: () => null,
      buildCandidateNamesOf: () => [],
      GAME_COMPANY_NAMES: { AVGO: 'Broadcom Inc', MU: ' Micron Technology ', NOW: '' },
    };
    const output = { findings: [{ symbolCandidate: null, companyName: 'Broadcom' }], companies: [{ symbolCandidate: 'now', companyName: null }] };
    expect(namesOf(F, output, { names: { value: ['MU'] } })).toEqual({ AVGO: 'Broadcom Inc', MU: 'Micron Technology' });
    expect(namesOf(F, output, null)).toEqual({ AVGO: 'Broadcom Inc' });
  });
});
