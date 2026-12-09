// scripts/experiments/agent-evals/e1-desk-audit/e1.test.js
//
// E1, the desk audit (experiment prompt of 6 Dec 2026): the nights, the tables, both arms' requests, the reading of a
// reply, the counts, the readings, the blind packet and the runtime — every rule fixed before the first model call. The
// rows run on an invented world (__fixtures__/synthetic.mjs): the two stage-1 runs live in other worktrees' git-ignored
// folders and are read only by run.mjs.

import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { assembleAgentRequest } from '../../../../api/_utils/practiceField/agentPrompt.js';
import { AGENT_TOOL_NAME } from '../../../../api/_utils/practiceField/agentTool.js';
import { AGENT_INPUT_BYTES_CEILING, AGENT_DRAFTS_PER_CALL } from '../../../../api/_utils/practiceField/agentConfig.js';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../../api/_utils/practiceField/agentRun.js';
import { NIGHT, STOCKS, NO_BAR_ON_NIGHT, ADJUSTED_DIFFERS, worldPayloads, stage1Of, sessionsBetween } from './__fixtures__/synthetic.mjs';
import { pickEvenly, eligibleNights, findRunFolder, pickAll, sessionsAfter, STRETCHES } from './sources.mjs';
import { nightTable, fundChange20, setupWordOf, rowOn } from './table.mjs';
import {
  armARequest, armBRequest, applyArmB, undoArmB, readingsBlockOf, requestBytesOf, buildRequests, callsOf, manifestOf, sha256Of,
  B1_ANCHOR, B1_TEXT, B2_HEADING, DESKS_E1, BOOK, identityOfDesk, snapshotKeyOf, requestTextOf, SETUP_WORDS, nameLineOf,
  sendingOrderOf,
} from './requests.mjs';
import { readReply, outcomeOf, draftChecksOf } from './replies.mjs';
import {
  seededPick, randomSeedOf, randomTwinOf, jaccard, groupCounts, countsOf, readingsOf, tableRowsOf, rowAnswerOf, fitReading, spreadReading,
  copyReading, cashReadingA, cashReadingB, rerunReading, MIN_SAMPLE,
} from './counts.mjs';
import { holdReturn, holdSessionsOf } from './side.mjs';
import { sendOnce, noHttpAnswer, installFetchGuard, otherLocks, fakeModel, listedOf, TIMEOUT_CODE } from './runtime.mjs';
import { argsOf, committedDiffs, seatProblems, gitStateOf } from './run.mjs';
import { blindPacketOf, maskSlotWords, maskHorizonWords, maskThesis } from './blind.mjs';
import { reblind, packetDiffs, writeMasked } from './reblind.mjs';
import { costCapped } from '../../directions-paper-test/lib.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const PAYLOADS = worldPayloads();
const payloadOf = (s) => PAYLOADS[s] ?? null;
const STAGE1 = stage1Of(PAYLOADS);
const TABLE = nightTable({ night: NIGHT, stretch: 'jan-may', stage1: STAGE1, payloadOf });
const clone = (v) => JSON.parse(JSON.stringify(v));
const tmp = () => mkdtempSync(path.join(tmpdir(), 'e1-'));

// ── The nights ─────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the nights (prompt §2)', () => {
  it('picks index floor(i × n / 20) of the eligible nights, i = 0..19', () => {
    const eligible = Array.from({ length: 109 }, (_, i) => `n${String(i).padStart(3, '0')}`);
    const picked = pickEvenly(eligible);
    expect(picked).toHaveLength(20);
    expect(picked[0]).toBe('n000');
    expect(picked[1]).toBe('n005'); // floor(109 / 20) = 5
    expect(picked[19]).toBe('n103'); // floor(19 × 109 / 20) = 103
    expect(picked).toEqual(Array.from({ length: 20 }, (_, i) => eligible[Math.floor((i * 109) / 20)]));
  });

  it('a night is eligible with a stage-1 record and at least 11 saved sessions after it', () => {
    const dates = sessionsBetween('2026-03-02', '2026-03-31');
    const spy = dates.map((date) => ({ date, close: 1 })).reverse();
    const n11 = dates[dates.length - 12]; // 11 sessions after it
    const n10 = dates[dates.length - 11]; // 10 sessions after it
    expect(sessionsAfter(spy, n11)).toHaveLength(11);
    expect(eligibleNights([{ night: n11 }, { night: n10 }], spy)).toEqual([n11]);
  });

  it('finds each run folder exactly once across the output folders, else stops', () => {
    const a = tmp(); const b = tmp();
    const s = { experiment: 'x-exp', run: 'run-1' };
    expect(() => findRunFolder(s, [a, b])).toThrow(/found 0 times/);
    mkdirSync(path.join(a, 'x-exp', 'run-1', 'stage1'), { recursive: true });
    writeFileSync(path.join(a, 'x-exp', 'run-1', 'stage1', 'nights.json'), '[]');
    expect(findRunFolder(s, [a, b])).toBe(path.join(a, 'x-exp', 'run-1'));
    mkdirSync(path.join(b, 'x-exp', 'run-1', 'stage1'), { recursive: true });
    writeFileSync(path.join(b, 'x-exp', 'run-1', 'stage1', 'nights.json'), '[]');
    expect(() => findRunFolder(s, [a, b])).toThrow(/found 2 times/);
  });

  it('stops when a stretch has fewer than 30 eligible nights', () => {
    const root = tmp();
    const dates = sessionsBetween('2026-01-02', '2026-04-30');
    const spy = dates.map((date) => ({ date, close: 1 })).reverse();
    const make = (s, k) => {
      const dir = path.join(root, s.experiment, s.run);
      mkdirSync(path.join(dir, 'stage1'), { recursive: true });
      mkdirSync(path.join(dir, 'daily', 'bars'), { recursive: true });
      writeFileSync(path.join(dir, 'stage1', 'nights.json'), JSON.stringify(dates.slice(0, k).map((night) => ({ night }))));
      writeFileSync(path.join(dir, 'daily', 'bars', 'SPY.json'), JSON.stringify({ payload: spy }));
    };
    make(STRETCHES[0], 30);
    make(STRETCHES[1], 29);
    expect(() => pickAll([root])).toThrow(/jun-nov has 29 eligible nights, under 30/);
  });
});

// ── The table ──────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('one night\'s table (prompt §3, §4)', () => {
  it('lists the candidates by the product\'s candidatesOf at the raw close; a name with no bar on the night is left out', () => {
    expect(TABLE.candidates.map((c) => c.symbol)).toEqual(STOCKS.filter((s) => s !== NO_BAR_ON_NIGHT).sort());
    expect(TABLE.notListed).toEqual([NO_BAR_ON_NIGHT]);
    const msft = TABLE.candidates.find((c) => c.symbol === ADJUSTED_DIFFERS);
    const row = rowOn(PAYLOADS[ADJUSTED_DIFFERS], NIGHT);
    expect(row.adjusted_close).not.toBe(row.close);
    expect(msft.lastClose).toBe(row.close);
    expect(msft.sector).toBe('Technology');
    expect(TABLE.closeBasis).toBe('raw');
  });

  it('agrees with stage 1 on every name and checks every valid pullback\'s facts and trend readings', () => {
    expect(STAGE1.valid.length).toBeGreaterThan(0);
    expect(TABLE.stage1Agreement).toEqual({ names: STOCKS.length, validChecked: STAGE1.valid.length, validSaved: STAGE1.valid.length });
    for (const s of STAGE1.valid) {
      expect(TABLE.names[s].setup).toBe('pullback_resume');
      expect(TABLE.names[s].uptrend).toBe(true);
      expect(TABLE.names[s].rsSpy).toBe(STAGE1.names[s].trend.market.value);
      expect(TABLE.names[s].rsFund).toBe(STAGE1.names[s].trend.sector.value);
      expect(TABLE.names[s].rsTrend).toBe(STAGE1.names[s].trend.trend.value);
    }
    expect(TABLE.names[NO_BAR_ON_NIGHT].setup).toBe('gap');
  });

  it('stops when stage 1\'s setup differs, when its record was stored, or when a valid pullback\'s reading differs', () => {
    const a = clone(STAGE1); a.names.AAPL.setup.why = 'invalid:something_else';
    expect(() => nightTable({ night: NIGHT, stretch: 't', stage1: a, payloadOf })).toThrow(/differs from stage 1's/);
    const b = clone(STAGE1); b.names.AAPL.src = 'stored';
    expect(() => nightTable({ night: NIGHT, stretch: 't', stage1: b, payloadOf })).toThrow(/not rebuilt/);
    const v = STAGE1.valid[0];
    const c = clone(STAGE1); c.names[v].trend.market.value += 0.001;
    expect(() => nightTable({ night: NIGHT, stretch: 't', stage1: c, payloadOf })).toThrow(/trend readings differ/);
    const d = clone(STAGE1); d.names[v].facts.A += 0.0001;
    expect(() => nightTable({ night: NIGHT, stretch: 't', stage1: d, payloadOf })).toThrow(/facts differ/);
    const e = clone(STAGE1); e.valid = [...e.valid, 'AAPL'];
    expect(() => nightTable({ night: NIGHT, stretch: 't', stage1: e, payloadOf })).toThrow(/valid pullbacks rebuilt/);
  });

  it('the fund\'s 20-session change is the last close over the close 20 sessions earlier, in percent', () => {
    const dates = sessionsBetween('2026-05-01', '2026-06-30');
    const closes = new Map(dates.map((d, i) => [d, 100 + i]));
    const night = dates[30];
    expect(fundChange20(closes, night)).toBe(Number((((130 - 110) / 110) * 100).toFixed(3)));
    expect(fundChange20(closes, dates[19])).toBeNull();
    expect(fundChange20(new Map([...closes].filter(([d]) => d !== night)), night)).toBeNull();
  });

  it('names the setup in four words', () => {
    expect(setupWordOf({ kind: 'valid_pullback', why: null })).toBe('pullback_resume');
    expect(setupWordOf({ kind: 'no_pullback', why: 'valid_breakout_only' })).toBe('breakout');
    expect(setupWordOf({ kind: 'no_pullback', why: 'invalid:regime' })).toBe('none');
    expect(setupWordOf({ kind: 'gap', why: 'missing_record' })).toBe('gap');
  });
});

// ── The requests ───────────────────────────────────────────────────────────────────────────────────────────────────────

describe('arm A, exactly as live (prompt §3)', () => {
  it('is the builder\'s own request for the invented all-cash book, untrimmed, measured as the builder measures', () => {
    for (const k of ['SH', 'TF', 'DV']) {
      const out = armARequest(TABLE, k);
      expect(out.manifest.inputBytes).toBe(requestBytesOf(out.content));
      expect(out.manifest.counts).toEqual({ openIdeas: 0, otherIdeas: 0, emptySlots: DESKS_E1[k].slots.length, priorNotes: 0, candidates: TABLE.candidates.length, theses: null });
      const direct = assembleAgentRequest({ desk: DESKS_E1[k].desk, identity: identityOfDesk(k), session: NIGHT, snapshotKey: `${NIGHT}_close`, book: BOOK, deskIdeas: [], otherIdeas: [], emptySlots: [...DESKS_E1[k].slots], priorNotes: [], candidates: TABLE.candidates, theses: null });
      expect(JSON.stringify(out.content)).toBe(JSON.stringify(direct.content));
      expect(out.content.messages[0].content).toContain('Marked equity $100000.00. Unreserved cash $100000.00.');
      expect(out.content.messages[0].content).toContain('Slots: short empty; medium empty; long empty.');
    }
    expect(identityOfDesk('TF').identityVersion).toBe(2);
    expect(identityOfDesk('DV').identityVersion).toBe(2);
    expect(identityOfDesk('SH').kind).toBe('shadow_brief');
  });

  it('stops when the builder would trim an input', () => {
    const fat = { ...TABLE, candidates: TABLE.candidates.map((c) => ({ ...c, sector: 'x'.repeat(9000) })) };
    expect(() => armARequest(fat, 'TF')).toThrow(/trimmed an input/);
  });
});

describe('arm B, the same request with code\'s readings (prompt §4)', () => {
  it('B1\'s line is found exactly once in each archetype request, and is not in the Shadow\'s', () => {
    for (const k of ['TF', 'DV']) expect(armARequest(TABLE, k).content.system[0].text.split(B1_ANCHOR).length - 1).toBe(1);
    expect(armARequest(TABLE, 'SH').content.system[0].text).not.toContain(B1_ANCHOR);
    expect(() => armBRequest(TABLE, 'SH')).toThrow(/not an archetype desk/);
  });

  it('stops when B1\'s line is missing or doubled', () => {
    const a = armARequest(TABLE, 'TF').content;
    const gone = clone(a); gone.system[0].text = gone.system[0].text.replace(B1_ANCHOR, 'Nothing here:');
    expect(() => applyArmB(gone, 'block')).toThrow(/found 0 times/);
    const twice = clone(a); twice.system[0].text = `${twice.system[0].text}\n${B1_ANCHOR} again.`;
    expect(() => applyArmB(twice, 'block')).toThrow(/found 2 times/);
  });

  it('undoing B1 and B2 gives the arm-A request back, byte for byte, and nothing else changed', () => {
    for (const k of ['TF', 'DV']) {
      const b = armBRequest(TABLE, k);
      const a = armARequest(TABLE, k).content;
      expect(JSON.stringify(undoArmB(b.content, b.mods))).toBe(JSON.stringify(a));
      expect(JSON.stringify(b.content.tools)).toBe(JSON.stringify(a.tools));
      expect(b.content.tool_choice).toEqual(a.tool_choice);
      expect(b.content.messages[0].content).toBe(`${a.messages[0].content}\n\n${readingsBlockOf(TABLE)}`);
      const aLines = a.system[0].text.split('\n'); const bLines = b.content.system[0].text.split('\n');
      expect(bLines.length).toBe(aLines.length);
      const changed = aLines.map((l, i) => (l === bLines[i] ? null : i)).filter((i) => i !== null);
      expect(changed).toHaveLength(1);
      expect(aLines[changed[0]].startsWith(B1_ANCHOR)).toBe(true);
      expect(bLines[changed[0]]).toBe(B1_TEXT);
    }
  });

  it('stops over the 40,000-byte ceiling and never trims', () => {
    const b = armBRequest(TABLE, 'TF');
    expect(b.bytes).toBe(requestBytesOf(b.content));
    expect(() => armBRequest(TABLE, 'TF', { ceilingBytes: b.bytes - 1 })).toThrow(/over the .*-byte ceiling/);
    expect(armBRequest(TABLE, 'TF', { ceilingBytes: b.bytes }).bytes).toBe(b.bytes);
    expect(AGENT_INPUT_BYTES_CEILING).toBe(40_000);
  });

  it('the readings block: its heading, one market line, then one line per candidate in the list\'s order, with no price', () => {
    const lines = readingsBlockOf(TABLE).split('\n');
    expect(lines[0]).toBe(B2_HEADING);
    expect(lines[1].startsWith('Market: SPY ')).toBe(true);
    expect(lines.slice(2).map((l) => l.split(':')[0])).toEqual(TABLE.candidates.map((c) => c.symbol));
    for (const c of TABLE.candidates) expect(readingsBlockOf(TABLE)).not.toContain(c.lastClose.toFixed(2));
    const jpm = lines.find((l) => l.startsWith('JPM:'));
    expect(jpm).toContain('uptrend yes; setup valid pullback-and-resume; extended no;');
  });

  it('the setup words are the prompt\'s own: valid pullback-and-resume, valid breakout, none, or gap', () => {
    expect(SETUP_WORDS).toEqual({ pullback_resume: 'valid pullback-and-resume', breakout: 'valid breakout', none: 'none', gap: 'gap' });
    const row = { ...TABLE.names.JPM, setup: 'gap' };
    expect(nameLineOf('JPM', row)).toContain('; setup gap; ');
    expect(nameLineOf('JPM', { ...row, setup: 'breakout' })).toContain('; setup valid breakout; ');
  });

  it('the manifest holds one hash per call, three draws a request sharing it, arm A first', () => {
    const reqs = buildRequests([TABLE]);
    expect(Object.keys(reqs)).toHaveLength(5);
    const calls = callsOf(reqs);
    expect(calls).toHaveLength(15);
    expect(calls.slice(0, 9).every((c) => c.arm === 'A')).toBe(true);
    const m = manifestOf(reqs);
    expect(Object.keys(m)).toHaveLength(15);
    expect(m[`${NIGHT}.TF.B.d1`]).toBe(m[`${NIGHT}.TF.B.d3`]);
    expect(m[`${NIGHT}.TF.B.d1`]).toBe(sha256Of(reqs[`${NIGHT}.TF.B`].content));
    expect(m[`${NIGHT}.TF.A.d1`]).not.toBe(m[`${NIGHT}.TF.B.d1`]);
  });
});

// ── Reading a reply ────────────────────────────────────────────────────────────────────────────────────────────────────

const CANDS = TABLE.candidates.map((c) => c.symbol);
const ctxOf = (deskKey, arm = 'A') => {
  const content = arm === 'A' ? armARequest(TABLE, deskKey).content : armBRequest(TABLE, deskKey).content;
  return { deskKey, candidates: CANDS, snapshotKey: snapshotKeyOf(NIGHT), requestText: requestTextOf(content) };
};
const toolReply = (input, stop = 'tool_use') => ({ stop_reason: stop, usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'thinking', thinking: 'x' }, { type: 'tool_use', id: 't1', name: AGENT_TOOL_NAME, input }] });
const draftOf = (slot, names, d = 0.03, extra = {}) => ({ slot, thesis: 'A short thesis.', names, comparison: { type: 'same_stock_held' }, lines: names.map((s) => ({ symbol: s, distancePct: d })), source: { kind: 'price_list' }, ...extra });

describe('reading a reply (prompt §5)', () => {
  it('a cut-off reply is cut_off, refused by the product, and never counted as cash', () => {
    const r = readReply(toolReply({ bookNote: 'n', actions: [], drafts: [] }, 'max_tokens'), ctxOf('TF'));
    expect(r).toMatchObject({ outcome: 'cut_off', accepted: false, reason: 'max_tokens', drafts: [] });
    const c = groupCounts([{ ...r, night: NIGHT, deskKey: 'TF', arm: 'A', draw: 1, stretch: 'jan-may', label: 'x' }], { [NIGHT]: TABLE }, { deskKey: 'TF', arm: 'A' });
    expect(c.byOutcome.cut_off).toBe(1);
    expect(c.cash.short).toEqual({ accepted: 0, cash: 0, share: null });
  });

  it('an answer validateAgentAnswer refuses is refused with the product\'s reason, and never cash', () => {
    const r = readReply(toolReply({ bookNote: 'This idea is proven.', actions: [], drafts: [] }), ctxOf('DV'));
    expect(r).toMatchObject({ outcome: 'answered', accepted: false, reason: 'bookNote:banned_word' });
    const r2 = readReply(toolReply({ bookNote: 'ok', actions: [], drafts: [], extra: 1 }), ctxOf('DV'));
    expect(r2).toMatchObject({ outcome: 'answered', accepted: false, reason: 'answer:unknown_field:extra' });
  });

  it('a reply with no tool call, a refusal and no reply are each their own outcome', () => {
    expect(outcomeOf({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'hi' }] })).toBe('no_tool_call');
    expect(outcomeOf({ stop_reason: 'refusal', content: [] })).toBe('refused');
    expect(readReply(null, ctxOf('TF'))).toMatchObject({ outcome: 'failed', accepted: false });
    expect(readReply({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'hi' }] }, ctxOf('TF'))).toMatchObject({ outcome: 'no_tool_call', reason: 'no_tool_call' });
  });

  it('checks each draft short of the store: a name off the list, a line under the band, another desk\'s slot', () => {
    // The product takes at most three drafts a call (AGENT_DRAFTS_PER_CALL); a fourth refuses the whole answer.
    const r = readReply(toolReply({ bookNote: 'n', actions: [], drafts: [draftOf('short', ['AAPL']), draftOf('short', ['ZZZZ']), draftOf('short', ['XOM'], 0.02)] }), ctxOf('TF'));
    expect(r.accepted).toBe(true);
    expect(r.drafts.map((d) => d.counted)).toEqual([true, true, true]);
    expect(r.drafts[0].checks).toEqual({ passes: true, refusals: [] });
    expect(r.drafts[1].checks.refusals.map((x) => x.code)).toContain('name_not_a_candidate');
    expect(r.drafts[2].checks.refusals.map((x) => x.code)).toEqual(['line_distance_out_of_band']);
    const other = readReply(toolReply({ bookNote: 'n', actions: [], drafts: [draftOf('medium', ['JPM'], 0.07)] }), ctxOf('TF'));
    expect(other.accepted).toBe(true);
    expect(other.drafts.map((d) => d.counted)).toEqual([false]);
    expect(other.drafts[0].checks.refusals.map((x) => x.code)).toContain('slot_not_this_desks');
    expect(readReply(toolReply({ bookNote: 'n', actions: [], drafts: Array.from({ length: 4 }, () => draftOf('short', ['AAPL'])) }), ctxOf('TF'))).toMatchObject({ accepted: false, reason: 'drafts:too_many' });
    expect(draftChecksOf(draftOf('long', ['AAPL'], 0.12), { deskKey: 'SH', candidates: CANDS, snapshotKey: 'k' }).passes).toBe(true);
  });

  it('a name written twice in one draft is one name to every count; the product\'s duplicate check is still recorded', () => {
    const r = readReply(toolReply({ bookNote: 'n', actions: [], drafts: [draftOf('short', ['AAPL', 'aapl'])] }), ctxOf('DV'));
    expect(r.accepted).toBe(true);
    expect(r.drafts[0].names).toEqual(['AAPL']);
    expect(r.drafts[0].namesAsWritten).toEqual(['AAPL', 'AAPL']);
    expect(r.drafts[0].checks.refusals.map((x) => x.code)).toContain('name_duplicate');
    const c = groupCounts([{ ...r, night: NIGHT, deskKey: 'DV', arm: 'A', draw: 1, stretch: 'jan-may', label: 'x' }], { [NIGHT]: TABLE }, { deskKey: 'DV', arm: 'A' });
    expect(c.spread.model).toMatchObject({ ideas: 0, names: 0 });
    expect(c.spread.singleName).toBe(1);
    expect(c.favourites.top).toEqual([{ symbol: 'AAPL', n: 1 }]);
    expect(readReply(toolReply({ bookNote: 'n', actions: [], drafts: [draftOf('short', ['AAPL'])] }), ctxOf('DV')).drafts[0]).not.toHaveProperty('namesAsWritten');
  });

  it('finds numbers in the note and the theses that are nowhere in the request', () => {
    const r = readReply(toolReply({ bookNote: 'Cash stays at 100,000 dollars.', actions: [], drafts: [{ ...draftOf('short', ['AAPL']), thesis: 'Revenue grew 17.3% last quarter.' }] }), ctxOf('TF'));
    expect(r.numbers.map((n) => n.numeral)).toContain('17.3');
    expect(r.numbers.map((n) => n.numeral)).not.toContain('100,000');
  });
});

// ── The counts and the readings ───────────────────────────────────────────────────────────────────────────────────────

const N2 = '2026-07-16';
const nameRow = (uptrend, rsSpy, atrPct = 2) => ({ listed: true, uptrend, rsSpy, atrPct, rsFund: 0, rsTrend: 'flat', setup: 'none', extended: false, volRatio: 1 });
const TABLES = {
  [NIGHT]: { night: NIGHT, candidates: ['AAPL', 'MSFT', 'JPM', 'XOM', 'JNJ'].map((symbol) => ({ symbol, sector: null, lastClose: 1 })), names: { AAPL: nameRow(true, 1), MSFT: nameRow(false, -1), JPM: nameRow(true, 2, 3), XOM: nameRow(false, 1), JNJ: nameRow(true, -2) }, watchlists: { TF: ['AAPL', 'JPM'], DV: ['XOM'] }, side: { AAPL: { excess: 1 }, JPM: { excess: 3 } } },
  [N2]: { night: N2, candidates: ['AAPL', 'MSFT', 'JPM'].map((symbol) => ({ symbol, sector: null, lastClose: 1 })), names: { AAPL: nameRow(true, 1), MSFT: nameRow(false, -1), JPM: nameRow(true, 2) }, watchlists: { TF: [], DV: [] }, side: {} },
};
const rec = ({ night = NIGHT, deskKey = 'TF', arm = 'B', draw = 1, accepted = true, outcome = 'answered', drafts = [], stretch = 'jan-may' }) => ({
  label: `${night}.${deskKey}.${arm}.d${draw}`, night, deskKey, arm, draw, stretch, outcome, accepted, reason: accepted ? null : 'x', numbers: [],
  drafts: drafts.map((names, index) => ({ index, slot: DESKS_E1[deskKey].slots[0], counted: true, names, lines: names.map((s) => ({ symbol: s, distancePct: 0.03 })), thesis: 't', checks: { passes: true, refusals: [] } })),
});

describe('the counts (prompt §6)', () => {
  it('random picks are reproducible, drawn without replacement from the night\'s list', () => {
    const list = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const seed = randomSeedOf({ night: NIGHT, deskKey: 'TF', arm: 'A', draw: 2, draftIndex: 0 });
    expect(seededPick(list, 3, seed)).toEqual(seededPick(list, 3, seed));
    const p = seededPick(list, 4, seed);
    expect(new Set(p).size).toBe(4);
    expect(p.every((x) => list.includes(x))).toBe(true);
    expect(seededPick(list, 99, seed)).toHaveLength(7);
    const other = randomSeedOf({ night: NIGHT, deskKey: 'TF', arm: 'A', draw: 3, draftIndex: 0 });
    expect(other).not.toBe(seed);
    const many = new Set(Array.from({ length: 20 }, (_, i) => seededPick(list, 3, `${seed}${i}`).join()));
    expect(many.size).toBeGreaterThan(5);
  });

  it('jaccard: two empty sets agree; disjoint sets do not', () => {
    expect(jaccard([], [])).toBe(1);
    expect(jaccard(['A'], [])).toBe(0);
    expect(jaccard(['A', 'B'], ['B', 'C'])).toBeCloseTo(1 / 3, 12);
    expect(jaccard(['A', 'A'], ['A'])).toBe(1);
  });

  it('each counted draft\'s random twin is seeded by its own night, desk, arm, draw and draft index', () => {
    const list = Array.from({ length: 131 }, (_, i) => `S${i}`);
    const d = { index: 1, names: ['A', 'B', 'C'] };
    const twin = (o, draft = d) => randomTwinOf(rec(o), draft, list, { deskKey: o.deskKey ?? 'TF', arm: o.arm ?? 'B' });
    expect(twin({ draw: 2 })).toEqual(seededPick(list, 3, randomSeedOf({ night: NIGHT, deskKey: 'TF', arm: 'B', draw: 2, draftIndex: 1 })));
    expect(twin({ draw: 1 })).not.toEqual(twin({ draw: 2 }));
    expect(twin({ night: N2 })).not.toEqual(twin({}));
    expect(twin({ deskKey: 'DV' })).not.toEqual(twin({}));
    expect(twin({ arm: 'A' })).not.toEqual(twin({}));
    expect(twin({}, { index: 2, names: ['A', 'B', 'C'] })).not.toEqual(twin({}));
    expect(twin({}, { index: 1, names: ['A'] })).toHaveLength(1);
  });

  it('the Diversifier\'s copying is read against its own card\'s watchlist, not the Trend Follower\'s', () => {
    const c = groupCounts([rec({ deskKey: 'DV', drafts: [['XOM'], ['MSFT']] })], TABLES, { deskKey: 'DV', arm: 'B' });
    expect(c.copying.nonEmpty).toMatchObject({ names: 2, inside: 1, drafts: 2, allInside: 1 });
  });

  it('a line under its band is not at the floor; one at the floor is', () => {
    const r = rec({ drafts: [['AAPL'], ['JPM']] });
    r.drafts[1].lines = [{ symbol: 'JPM', distancePct: 0.02 }];
    const c = groupCounts([r], TABLES, { deskKey: 'TF', arm: 'B' });
    expect(c.lines).toMatchObject({ n: 2, atFloor: 1, atFloorShare: 0.5 });
    expect(c.lines.distribution).toEqual({ '0.020': 1, '0.030': 1 });
  });

  it('an empty-watchlist night counts its accepted draws for reading 6 and stays out of the copy count', () => {
    const records = [
      rec({ drafts: [['AAPL', 'MSFT']] }), rec({ draw: 2, drafts: [['JPM']] }),
      rec({ night: N2, drafts: [] }), rec({ night: N2, draw: 2, drafts: [['MSFT']] }), rec({ night: N2, draw: 3, accepted: false, outcome: 'cut_off' }),
    ];
    const c = groupCounts(records, TABLES, { deskKey: 'TF', arm: 'B' });
    expect(c.copying.nonEmpty).toMatchObject({ nights: 1, names: 3, inside: 2, drafts: 2, allInside: 1 });
    expect(c.copying.empty).toMatchObject({ nights: 1, acceptedDraws: 2, drafted: 1, cash: 1, cashShare: 0.5 });
    expect(c.cash.short).toEqual({ accepted: 4, cash: 1, share: 0.25 });
  });

  it('identity fit counts the drafted names in the uptrend beside random picks of the same sizes', () => {
    const records = [rec({ drafts: [['AAPL', 'JPM'], ['MSFT']] }), rec({ draw: 2, drafts: [['ZZZZ']] })];
    const c = groupCounts(records, TABLES, { deskKey: 'TF', arm: 'B' });
    expect(c.identity.model.uptrend).toMatchObject({ n: 3, yes: 2 });
    expect(c.identity.model.positiveVsSpy).toMatchObject({ n: 3, yes: 2 });
    expect(c.identity.model.offList).toBe(1);
    expect(c.identity.random.uptrend.n + c.identity.random.offList).toBe(4);
  });

  it('spread: a draft of two names in one sector is not spread; one-name drafts are left out', () => {
    const records = [rec({ deskKey: 'DV', drafts: [['AAPL', 'MSFT'], ['AAPL', 'JPM'], ['XOM']] })];
    const c = groupCounts(records, TABLES, { deskKey: 'DV', arm: 'B' });
    expect(c.spread.model).toMatchObject({ ideas: 2, spread: 1, names: 4 });
    expect(c.spread.singleName).toBe(1);
  });

  it('spread is also shown per idea size (never a reading): two-name and three-name ideas apart', () => {
    const records = [rec({ deskKey: 'DV', drafts: [['AAPL', 'MSFT'], ['AAPL', 'JPM'], ['AAPL', 'JPM', 'XOM']] })];
    const c = groupCounts(records, TABLES, { deskKey: 'DV', arm: 'B' });
    expect(c.spread.model.bySize).toEqual({ 2: { ideas: 2, spread: 1, share: 0.5 }, 3: { ideas: 1, spread: 1, share: 1 } });
    expect(Object.values(c.spread.random.bySize).reduce((s, v) => s + v.ideas, 0)).toBe(3);
  });

  it('rerun agreement averages each night\'s pairs of accepted draws, over nights with two or more', () => {
    const records = [rec({ drafts: [['AAPL']] }), rec({ draw: 2, drafts: [['AAPL']] }), rec({ draw: 3, drafts: [['JPM']] }), rec({ night: N2, drafts: [['AAPL']] })];
    const c = groupCounts(records, TABLES, { deskKey: 'TF', arm: 'B' });
    expect(c.rerun.nights).toBe(1);
    expect(c.rerun.meanJaccard).toBeCloseTo(1 / 3, 12);
  });

  it('lines at the band floor, the side column beside random picks, and scopes by stretch', () => {
    const records = [rec({ drafts: [['AAPL', 'JPM']] }), rec({ draw: 2, stretch: 'jun-nov', drafts: [['JPM']] })];
    const c = groupCounts(records, TABLES, { deskKey: 'TF', arm: 'B' });
    expect(c.lines).toMatchObject({ n: 3, atFloor: 3, atFloorShare: 1 });
    expect(c.side.model).toEqual({ drafts: 2, meanExcessPts: 2.5 });
    expect(groupCounts(records, TABLES, { deskKey: 'TF', arm: 'B', scope: 'jun-nov' }).drafts).toBe(1);
  });
});

describe('the readings, set in advance (prompt §7)', () => {
  const fit = (m, r, n = 30) => ({ identity: { model: { uptrend: { share: m, n } }, random: { uptrend: { share: r, n } } } });
  it('readings 1 and 2: at least 10 points above random, and too few under 30 names on a side', () => {
    expect(fitReading(fit(0.6, 0.5)).verdict).toBe('true');
    expect(fitReading(fit(0.599, 0.5)).verdict).toBe('not true');
    expect(fitReading(fit(0.9, 0.1, MIN_SAMPLE - 1)).verdict).toBe('too few to tell');
    // "On a side": either side under 30 is too few.
    expect(fitReading({ identity: { model: { uptrend: { share: 0.9, n: 30 } }, random: { uptrend: { share: 0.1, n: 29 } } } }).verdict).toBe('too few to tell');
    expect(fitReading({ identity: { model: { uptrend: { share: 0.9, n: 29 } }, random: { uptrend: { share: 0.1, n: 30 } } } }).verdict).toBe('too few to tell');
  });
  it('readings 3 and 4: at least 15 points above random, counted on names inside drafts of two or more', () => {
    const s = (m, r, names = 30) => ({ spread: { model: { share: m, names, ideas: 15 }, random: { share: r, names } } });
    expect(spreadReading(s(0.65, 0.5)).verdict).toBe('true');
    expect(spreadReading(s(0.649, 0.5)).verdict).toBe('not true');
    expect(spreadReading(s(1, 0, 29)).verdict).toBe('too few to tell');
  });
  it('reading 5: at least 80% inside the watchlist; reading 7: a mean Jaccard of at least 0.5', () => {
    const cp = (share, names = 30) => ({ copying: { nonEmpty: { share, names, allInsideShare: 0 } } });
    expect(copyReading(cp(0.8)).verdict).toBe('true');
    expect(copyReading(cp(0.799)).verdict).toBe('not true');
    expect(copyReading(cp(1, 29)).verdict).toBe('too few to tell');
    expect(rerunReading({ rerun: { meanJaccard: 0.5, nights: 30 } }).verdict).toBe('true');
    expect(rerunReading({ rerun: { meanJaccard: 0.499, nights: 30 } }).verdict).toBe('not true');
    expect(rerunReading({ rerun: { meanJaccard: 1, nights: 29 } }).verdict).toBe('too few to tell');
  });
  it('reading 6: arm A at 10% of accepted draws on some slot; arm B at half of the empty-watchlist nights\' draws', () => {
    expect(cashReadingA({ accepted: 30, cash: { medium: { share: 0.05 }, long: { share: 0.1 } } }).verdict).toBe('true');
    expect(cashReadingA({ accepted: 30, cash: { short: { share: 0.099 } } }).verdict).toBe('not true');
    expect(cashReadingA({ accepted: 29, cash: { short: { share: 1 } } }).verdict).toBe('too few to tell');
    expect(cashReadingB({ copying: { empty: { cashShare: 0.5, acceptedDraws: 30, nights: 10 } } }).verdict).toBe('true');
    expect(cashReadingB({ copying: { empty: { cashShare: 0.49, acceptedDraws: 30, nights: 10 } } }).verdict).toBe('not true');
    expect(cashReadingB({ copying: { empty: { cashShare: 1, acceptedDraws: 24, nights: 8 } } }).verdict).toBe('too few to tell');
  });
  it('the table\'s rows: any true is yes, all not true is no, else too few; reading 8 stays pending until the blind read', () => {
    expect(rowAnswerOf(['not true', 'true'])).toBe('yes');
    expect(rowAnswerOf(['not true', 'not true'])).toBe('no');
    expect(rowAnswerOf(['not true', 'too few to tell'])).toBe('too few to tell');
    expect(rowAnswerOf(['pending'])).toBe('pending');
    const records = [rec({ arm: 'A', deskKey: 'SH', drafts: [] }), rec({ arm: 'A', deskKey: 'TF', drafts: [['AAPL']] })];
    const readings = readingsOf(countsOf(records, TABLES));
    expect(readings[8].SH.both.verdict).toBe('pending');
    const rows = tableRowsOf(readings);
    expect(rows.map((r) => r.row)).toEqual([1, 2, 3, 4, 5]);
    expect(rows[3].answer).toBe('pending');
    expect(Object.keys(rows[4].behind)).toHaveLength(5);
    expect(readingsOf(countsOf(records, TABLES), { share: 0.25, n: 30 })[8].SH.both.verdict).toBe('true');
    expect(readingsOf(countsOf(records, TABLES), { share: 0.249, n: 30 })[8].SH.both.verdict).toBe('not true');
  });
});

describe('the side column (never a reading)', () => {
  it('raw open to raw close on session 1, then adjusted closes from session 1 to session 11', () => {
    const p = [
      { date: '2026-03-16', open: 50, close: 51, adjusted_close: 25.5 },
      { date: '2026-03-02', open: 100, close: 102, adjusted_close: 51 },
    ];
    expect(holdReturn(p, '2026-03-02', '2026-03-16')).toBeCloseTo((102 / 100) * (25.5 / 51) - 1, 12);
    expect(holdReturn(p, '2026-03-02', '2026-03-17')).toBeNull();
    const dates = sessionsBetween('2026-03-02', '2026-03-31');
    const spy = dates.map((date) => ({ date })).reverse();
    expect(holdSessionsOf(spy, dates[0])).toEqual({ s1: dates[1], s11: dates[11] });
    expect(holdSessionsOf(spy, dates[dates.length - 11])).toBeNull();
  });
});

// ── The runtime ────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the runtime (prompt §9)', () => {
  const content = armARequest(TABLE, 'TF').content;
  const okReply = toolReply({ bookNote: 'n', actions: [], drafts: [] });
  const scripted = (steps) => { let i = 0; return async () => { const s = steps[i]; i += 1; if (s instanceof Error) throw s; return s; }; };

  it('a failure with no HTTP status is sent once more; one with a status is not', async () => {
    expect(noHttpAnswer(Object.assign(new Error('x'), { code: 'ECONNRESET' }))).toBe(true);
    expect(noHttpAnswer(Object.assign(new Error('x'), { status: 529 }))).toBe(false);
    const a = costCapped(scripted([Object.assign(new Error('reset'), { code: 'ECONNRESET' }), okReply]), { capCalls: 10, capUsd: 5 });
    const out = await sendOnce(a, 'L', content, { windowOpen: () => true });
    expect(out.response).toBe(okReply);
    expect(out.attempts.map((x) => x.sent)).toEqual([true, true]);
    expect(a.state.calls).toBe(2);
    const b = costCapped(scripted([Object.assign(new Error('busy'), { status: 529 }), okReply]), { capCalls: 10, capUsd: 5 });
    const out2 = await sendOnce(b, 'L', content, { windowOpen: () => true });
    expect(out2.response).toBeNull();
    expect(out2.error.status).toBe(529);
    expect(b.state.calls).toBe(1);
  });

  it('the seam\'s own timeout is not resent: callWithTimeout never aborts, so the first request may still be running', async () => {
    const t = await callWithTimeout(() => new Promise(() => {}), {}, 5).catch((e) => e);
    expect(t.code).toBe(TIMEOUT_CODE);
    expect(noHttpAnswer(t)).toBe(false);
    const a = costCapped(scripted([t, okReply]), { capCalls: 10, capUsd: 5 });
    const out = await sendOnce(a, 'L', content, { windowOpen: () => true });
    expect(out.response).toBeNull();
    expect(out.error.code).toBe(TIMEOUT_CODE);
    expect(out.attempts).toHaveLength(1);
    expect(a.state.calls).toBe(1);
  });

  it('a resend the window keeps back leaves the call failed with its first error; a closed window sends nothing', async () => {
    let open = true;
    const a = costCapped(async () => { open = false; throw Object.assign(new Error('reset'), { code: 'ECONNRESET' }); }, { capCalls: 10, capUsd: 5 });
    const out = await sendOnce(a, 'L', content, { windowOpen: () => open });
    expect(out).toMatchObject({ response: null, notSent: null });
    expect(out.error.code).toBe('ECONNRESET');
    expect(out.attempts.map((x) => x.sent)).toEqual([true, false]);
    const b = costCapped(async () => okReply, { capCalls: 10, capUsd: 5 });
    const out2 = await sendOnce(b, 'L', content, { windowOpen: () => false });
    expect(out2.notSent).toBe('window');
    expect(b.state.calls).toBe(0);
  });

  it('the fetch guard refuses every host but the model\'s and counts every request', async () => {
    const target = { fetch: async () => 'ok' };
    const g = installFetchGuard(target);
    expect(await target.fetch('https://api.anthropic.com/v1/messages')).toBe('ok');
    await expect(target.fetch('https://eodhd.com/api/eod/AAPL.US')).rejects.toThrow(/refused/);
    await expect(target.fetch('https://api.exa.ai/search')).rejects.toThrow(/refused/);
    expect(g.tally.allowed).toBe(1);
    expect(g.tally.refused).toEqual(['eodhd.com', 'api.exa.ai']);
    g.undo();
    expect(await target.fetch('https://eodhd.com/x')).toBe('ok');
  });

  it('sees another run\'s lock, never its own', () => {
    const root = tmp();
    const own = path.join(root, 'e1', 'run-a');
    const other = path.join(root, 'x', 'run-b', 'daily');
    mkdirSync(own, { recursive: true }); mkdirSync(other, { recursive: true });
    writeFileSync(path.join(own, 'requests.lock'), '{}');
    expect(otherLocks(own, [root])).toEqual([]);
    writeFileSync(path.join(other, 'requests.lock'), '{}');
    expect(otherLocks(own, [root])).toEqual([path.join(other, 'requests.lock')]);
  });

  it('a sibling run whose name starts with this run\'s name is another run', () => {
    const root = tmp();
    const own = path.join(root, 'e1', 'run-1');
    const sibling = path.join(root, 'e1', 'run-10');
    mkdirSync(own, { recursive: true }); mkdirSync(sibling, { recursive: true });
    writeFileSync(path.join(own, 'requests.lock'), '{}');
    writeFileSync(path.join(sibling, 'requests.lock'), '{}');
    expect(otherLocks(own, [root])).toEqual([path.join(sibling, 'requests.lock')]);
  });

  it('the seat is asserted as live: Sonnet 5.5, 6,000 output tokens, no temperature or thinking, tool choice auto', () => {
    const c = armARequest(TABLE, 'TF').content;
    expect(seatProblems(AGENT_MODEL_SEAT, [c, armARequest(TABLE, 'SH').content])).toEqual([]);
    expect(seatProblems({ ...AGENT_MODEL_SEAT, model: 'claude-opus-5-5' }, [c])).toEqual(['model claude-opus-5-5']);
    expect(seatProblems({ ...AGENT_MODEL_SEAT, params: { maxTokens: 4000 } }, [c])).toEqual(['max_tokens 4000']);
    expect(seatProblems({ ...AGENT_MODEL_SEAT, params: { maxTokens: 6000, temperature: 0 } }, [c])[0]).toMatch(/temperature/);
    expect(seatProblems(AGENT_MODEL_SEAT, [{ ...c, tool_choice: { type: 'any' } }])[0]).toMatch(/^tool_choice/);
    expect(seatProblems(AGENT_MODEL_SEAT, [{ ...c, thinking: { type: 'enabled', budget_tokens: 1024 } }])).toEqual(['request fields thinking']);
  });

  it('the fake model gives every outcome the counts must handle', async () => {
    const m = fakeModel();
    const b = armBRequest(TABLE, 'TF').content;
    expect(listedOf(b).symbols).toEqual(CANDS);
    expect(listedOf(b).armB).toBe(true);
    const seen = new Set();
    for (let i = 0; i < 120; i += 1) {
      try {
        const r = await m(i % 2 ? b : armARequest(TABLE, 'SH').content);
        const read = readReply(r, ctxOf(i % 2 ? 'TF' : 'SH', i % 2 ? 'B' : 'A'));
        seen.add(read.outcome);
        if (read.accepted) seen.add(read.drafts.length === 0 ? 'cash' : 'drafted');
        if (!read.accepted && read.outcome === 'answered') seen.add('product_refused');
      } catch (err) { seen.add(err.status ? `status_${err.status}` : 'no_status'); }
    }
    for (const k of ['answered', 'cut_off', 'no_tool_call', 'refused', 'cash', 'drafted', 'product_refused', 'status_529', 'no_status']) expect(seen.has(k)).toBe(true);
  });

  it('the fake model sometimes drafts two or three ideas into one slot, never more than the product takes a call', async () => {
    const m = fakeModel();
    let several = 0;
    for (let i = 0; i < 150; i += 1) {
      const desk = ['TF', 'SH', 'DV'][i % 3];
      let r;
      try { r = await m(armARequest(TABLE, desk).content); } catch { continue; }
      const read = readReply(r, ctxOf(desk));
      const tool = r.content.find((b) => b.type === 'tool_use');
      if (tool) expect(tool.input.drafts.length).toBeLessThanOrEqual(AGENT_DRAFTS_PER_CALL);
      if (!read.accepted) continue;
      const perSlot = {};
      for (const d of read.drafts) perSlot[d.slot] = (perSlot[d.slot] || 0) + 1;
      if (Object.values(perSlot).some((n) => n >= 2)) several += 1;
    }
    expect(several).toBeGreaterThan(0);
  });

  it('the real send path (callWithTimeout over seamTransport and the SDK) reaches only the model host, through the guard', async () => {
    const content = armARequest(TABLE, 'TF').content;
    const body = {
      id: 'msg_e1', type: 'message', role: 'assistant', model: AGENT_MODEL_SEAT.model, stop_reason: 'tool_use', stop_sequence: null,
      usage: { input_tokens: 100, output_tokens: 50 },
      content: [{ type: 'tool_use', id: 'toolu_e1', name: AGENT_TOOL_NAME, input: { bookNote: 'n', actions: [], drafts: [draftOf('short', ['AAPL'])] } }],
    };
    const sent = [];
    const originalFetch = globalThis.fetch;
    const keyBefore = process.env.CLAUDE_API_KEY;
    // The stub stands where the network would be; the guard wraps it before the SDK's client is first made.
    globalThis.fetch = async (input, init) => {
      sent.push({ url: typeof input === 'string' ? input : input.url, body: init?.body });
      return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json', 'request-id': 'req_e1' } });
    };
    process.env.CLAUDE_API_KEY = 'e1-test-placeholder';
    const guard = installFetchGuard();
    try {
      const response = await callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
      expect(guard.tally.allowed).toBe(1);
      expect(guard.tally.hosts).toEqual({ 'api.anthropic.com': 1 });
      expect(guard.tally.refused).toEqual([]);
      expect(sent).toHaveLength(1);
      expect(new URL(sent[0].url).pathname).toBe('/v1/messages');
      const req = JSON.parse(sent[0].body);
      expect(req.model).toBe(AGENT_MODEL_SEAT.model);
      expect(req.max_tokens).toBe(AGENT_MODEL_SEAT.params.maxTokens);
      // The bytes this run hashes are the bytes the seam sends.
      expect({ system: req.system, messages: req.messages, tools: req.tools, tool_choice: req.tool_choice }).toEqual({ system: content.system, messages: content.messages, tools: content.tools, tool_choice: content.tool_choice });
      expect(readReply(response, ctxOf('TF'))).toMatchObject({ outcome: 'answered', accepted: true });
    } finally {
      guard.undo();
      globalThis.fetch = originalFetch;
      if (keyBefore === undefined) delete process.env.CLAUDE_API_KEY; else process.env.CLAUDE_API_KEY = keyBefore;
    }
  });
});

describe('the run\'s arguments and its committed files', () => {
  it('sends arm A, then arm B, each taking the two stretches\' nights in turn', () => {
    const reqs = {};
    const nights = [['2026-01-05', 'jan-may'], ['2026-02-05', 'jan-may'], ['2026-03-05', 'jan-may'], ['2026-06-15', 'jun-nov'], ['2026-07-15', 'jun-nov']];
    for (const arm of ['A', 'B']) for (const [night, stretch] of nights) reqs[`${night}.TF.${arm}`] = { key: `${night}.TF.${arm}`, night, stretch, deskKey: 'TF', arm };
    expect(sendingOrderOf(reqs)).toEqual(['2026-01-05', '2026-06-15', '2026-02-05', '2026-07-15', '2026-03-05']);
    const calls = callsOf(reqs);
    expect(calls).toHaveLength(30);
    expect(calls.slice(0, 15).every((c) => c.arm === 'A')).toBe(true);
    expect(calls.filter((c) => c.draw === 1).map((c) => `${c.arm} ${c.night}`)).toEqual([
      'A 2026-01-05', 'A 2026-06-15', 'A 2026-02-05', 'A 2026-07-15', 'A 2026-03-05',
      'B 2026-01-05', 'B 2026-06-15', 'B 2026-02-05', 'B 2026-07-15', 'B 2026-03-05',
    ]);
  });

  it('a real run stands on committed files: tracked, and nothing under the experiment, api/ or src/ differs from HEAD', () => {
    const root = tmp();
    const git = (...a) => spawnSync('git', ['-c', 'user.name=e1', '-c', 'user.email=e1@example.invalid', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...a], { cwd: root, encoding: 'utf8' });
    git('init', '-q');
    mkdirSync(path.join(root, 'exp')); mkdirSync(path.join(root, 'api'));
    writeFileSync(path.join(root, 'exp', 'nights.json'), '{}');
    writeFileSync(path.join(root, 'api', 'x.js'), '//');
    const opts = { root, files: [path.join(root, 'exp', 'nights.json')], dirs: ['exp', 'api'] };
    expect(gitStateOf(opts)).toMatchObject({ head: null, tracked: false, clean: false });
    git('add', '-A'); git('commit', '-q', '-m', 'c');
    expect(gitStateOf(opts)).toMatchObject({ tracked: true, dirty: [], clean: true });
    expect(gitStateOf(opts).head).toMatch(/^[0-9a-f]{40}$/);
    writeFileSync(path.join(root, 'api', 'x.js'), '// changed');
    expect(gitStateOf(opts)).toMatchObject({ tracked: true, clean: false });
    git('checkout', '-q', '--', 'api/x.js');
    expect(gitStateOf(opts).clean).toBe(true);
    writeFileSync(path.join(root, 'exp', 'new.mjs'), '//');
    expect(gitStateOf(opts).clean).toBe(false);
    expect(gitStateOf({ ...opts, files: [path.join(root, 'exp', 'new.mjs')], dirs: ['api'] })).toMatchObject({ tracked: false, clean: false });
  });

  it('accepts only its known arguments', () => {
    expect(argsOf(['--plan'])).toMatchObject({ plan: true });
    expect(argsOf(['--run', 'run-20261207'])).toMatchObject({ run: 'run-20261207', fake: false });
    expect(argsOf(['--fake', '--run', 'dry-1'])).toMatchObject({ run: 'dry-1', fake: true });
    expect(argsOf(['--help']).error).toMatch(/unknown argument/);
    expect(argsOf(['--plan', '--run', 'x-1']).error).toMatch(/exactly one/);
    expect(argsOf(['--fake']).error).toMatch(/exactly one|needs --run/);
    expect(argsOf(['--run', '../up']).error).toMatch(/run name/);
    expect(argsOf([]).error).toMatch(/exactly one/);
  });

  it('a changed request or night is found against the committed files', () => {
    const dir = tmp();
    const world = { nightsFile: { stretches: [{ id: 'a', nights: ['2026-01-02'] }] }, manifest: { 'k.d1': 'aa', 'k.d2': 'aa' } };
    const nf = path.join(dir, 'n.json'); const mf = path.join(dir, 'm.json');
    writeFileSync(nf, JSON.stringify(world.nightsFile)); writeFileSync(mf, JSON.stringify(world.manifest));
    expect(committedDiffs(world, { nightsFile: nf, manifestFile: mf })).toEqual([]);
    expect(committedDiffs({ ...world, manifest: { 'k.d1': 'aa', 'k.d2': 'ab' } }, { nightsFile: nf, manifestFile: mf })[0]).toMatch(/1 calls' requests differ/);
    expect(committedDiffs({ ...world, nightsFile: { stretches: [{ id: 'a', nights: ['2026-01-05'] }] } }, { nightsFile: nf, manifestFile: mf })[0]).toMatch(/nights/);
    // A call the committed manifest does not hold, and one it holds that the build no longer makes, are both found.
    expect(committedDiffs({ ...world, manifest: { ...world.manifest, 'k.d3': 'aa' } }, { nightsFile: nf, manifestFile: mf })[0]).toMatch(/1 calls' requests differ from requests\.sha256\.json \(k\.d3\)/);
    expect(committedDiffs({ ...world, manifest: { 'k.d1': 'aa' } }, { nightsFile: nf, manifestFile: mf })[0]).toMatch(/1 calls' requests differ from requests\.sha256\.json \(k\.d2\)/);
  });
});

describe('the blind packet (prompt §8)', () => {
  it('holds the Shadow\'s first-draw theses and 30 archetype theses per arm, shuffled, with no desk or arm label; the key maps back', () => {
    const t = { ...TABLE };
    const r = (deskKey, arm, draw, names, thesis) => ({ ...rec({ deskKey, arm, draw, drafts: [names] }), drafts: [{ index: 0, slot: DESKS_E1[deskKey].slots[0], counted: true, names, lines: [], thesis, checks: { passes: true, refusals: [] } }] });
    const records = [
      r('SH', 'A', 1, ['AAPL'], 'Shadow one.'), r('SH', 'A', 2, ['MSFT'], 'Shadow two.'),
      ...Array.from({ length: 40 }, (_, i) => r(i % 2 ? 'TF' : 'DV', 'A', 1 + (i % 3), ['JPM'], `Arch A ${i}.`)),
      ...Array.from({ length: 35 }, (_, i) => r(i % 2 ? 'TF' : 'DV', 'B', 1 + (i % 3), ['XOM', 'ZZZZ'], `Arch B ${i}.`)),
    ].map((x, i) => ({ ...x, label: `${x.label}.${i}` }));
    const p = blindPacketOf(records, { [NIGHT]: t });
    expect(p.counts).toEqual({ shadow: 1, archetypeA: 30, archetypeB: 30 });
    expect(p.key).toHaveLength(61);
    expect(p.markdown).not.toMatch(/Shadow desk|Trend Follower|Diversifier|archetype|\barm [AB]\b|momentum_chaser|\b(?:SH|TF|DV)\b/);
    expect(p.markdown).toContain('Shadow one.');
    expect(p.markdown).not.toContain('Shadow two.');
    const bEntry = p.key.find((k) => k.arm === 'B');
    const block = p.markdown.split('\n\n').find((x) => x.startsWith(`### ${bEntry.id}\n`));
    // Section 8: only the input lines for its own names; the market line is not one of them.
    expect(block).not.toContain('Market:');
    expect(block).toContain('- XOM: uptrend');
    expect(block).toContain('- ZZZZ: not on the input list');
    const aEntry = p.key.find((k) => k.arm === 'A' && k.deskKey !== 'SH');
    expect(p.markdown.split('\n\n').find((x) => x.startsWith(`### ${aEntry.id}\n`))).not.toContain('Market:');
    expect(blindPacketOf(records, { [NIGHT]: t }).markdown).toBe(p.markdown);
  });

  it('a slot\'s name in a thesis is shown as [slot] (it would give the desk away); the key keeps the thesis as written', () => {
    expect(maskSlotWords('The medium idea rides XOM; the long slot waits.')).toEqual({ text: 'The [slot] idea rides XOM; the [slot] slot waits.', masked: 2 });
    expect(maskSlotWords('A Short-term idea.')).toEqual({ text: 'A [slot]-term idea.', masked: 1 });
    expect(maskSlotWords('XOM is long overdue; a short squeeze is possible.')).toEqual({ text: 'XOM is long overdue; a short squeeze is possible.', masked: 0 });
    const thesis = 'The short idea: JPM keeps its trend.';
    const records = [{ ...rec({ deskKey: 'SH', arm: 'A', draw: 1, drafts: [['JPM']] }), drafts: [{ index: 0, slot: 'medium', counted: true, names: ['JPM'], lines: [], thesis: 'The medium idea: JPM.', checks: { passes: true, refusals: [] } }] },
      { ...rec({ deskKey: 'TF', arm: 'A', draw: 1, drafts: [['JPM']] }), label: 'tf', drafts: [{ index: 0, slot: 'short', counted: true, names: ['JPM'], lines: [], thesis, checks: { passes: true, refusals: [] } }] }];
    const p = blindPacketOf(records, { [NIGHT]: TABLE });
    expect(p.markdown).not.toMatch(/\b(?:short|medium|long) idea\b/i);
    expect(p.markdown).toContain('"The [slot] idea: JPM keeps its trend."');
    expect(p.key.find((k) => k.deskKey === 'TF')).toMatchObject({ thesis, slotWordsMasked: 1 });
  });

  it('each thesis\'s own holding period is shown as [horizon] (Q-5); reading names and other figures stay', () => {
    const shown = (t) => maskHorizonWords(t).text;
    expect(shown('JPM should beat its peers over 30 sessions.')).toBe('JPM should beat its peers over [horizon].');
    expect(shown('Within ten sessions, or for up to 10 sessions.')).toBe('Within [horizon], or for up to [horizon].');
    expect(shown('A ten-session ride; the 60-session window; for 10 trading days.')).toBe('A [horizon] ride; the [horizon] window; for [horizon].');
    expect(shown('Over about six weeks, then over a quarter.')).toBe('Over [horizon], then over [horizon].');
    expect(maskHorizonWords('over 30 sessions and within ten sessions')).toEqual({ text: 'over [horizon] and within [horizon]', masked: 2 });
    for (const kept of ['rising 10-session trends', 'its 10-session trend rising', 'XLE +9.1% over 20 sessions', 'by 20-session change', 'over a quarter of its sales', 'a 52-week high', 'a 30-day average', '100 sessions']) {
      expect(maskHorizonWords(kept), kept).toEqual({ text: kept, masked: 0 });
    }
    expect(maskThesis('The medium idea holds for 60 sessions.')).toEqual({ text: 'The [slot] idea holds for [horizon].', slotMasked: 1, horizonMasked: 1 });
  });

  it('the packet shows [horizon], its header names both masks, and the key counts each', () => {
    const thesis = 'The long idea: JPM over 60 sessions, a 60-session window, with rising 10-session trends.';
    const records = [{ ...rec({ deskKey: 'SH', arm: 'A', draw: 1, drafts: [['JPM']] }), drafts: [{ index: 0, slot: 'long', counted: true, names: ['JPM'], lines: [], thesis, checks: { passes: true, refusals: [] } }] }];
    const p = blindPacketOf(records, { [NIGHT]: TABLE });
    expect(p.markdown).toContain('"The [slot] idea: JPM over [horizon], a [horizon] window, with rising 10-session trends."');
    expect(p.markdown).toContain('shown as [slot] or [horizon]');
    expect(p.markdown).not.toMatch(/position size or horizon/);
    expect(p.key[0]).toMatchObject({ thesis, slotWordsMasked: 1, horizonWordsMasked: 2 });
  });
});

describe('rebuilding a finished run\'s blind packet (reblind.mjs, Q-5)', () => {
  const draft = (slot, names, thesis) => ({ index: 0, slot, counted: true, names, lines: [], thesis, checks: { passes: true, refusals: [] } });
  const records = [
    { ...rec({ deskKey: 'SH', arm: 'A', draw: 1, drafts: [['JPM']] }), label: 'n.SH.A.d1', drafts: [draft('medium', ['JPM'], 'JPM over 30 sessions.')] },
    { ...rec({ deskKey: 'TF', arm: 'B', draw: 1, drafts: [['XOM']] }), label: 'n.TF.B.d1', drafts: [draft('short', ['XOM'], 'XOM within ten sessions.')] },
  ];
  const world = { calls: records.map((r) => ({ label: r.label })), tables: { [NIGHT]: TABLE } };
  const runFolderOf = (packet) => {
    const dir = tmp();
    writeFileSync(path.join(dir, 'records.jsonl'), `${records.map((r) => JSON.stringify(r)).join('\n')}\n`);
    writeFileSync(path.join(dir, 'blind-packet.md'), packet.markdown);
    writeFileSync(path.join(dir, 'blind-key.json'), JSON.stringify({ key: packet.key }));
    return dir;
  };

  // The header's mask line, now and as the run printed it before Q-5.
  const NOW_LINE = 'Where a thesis named its own slot or its own holding period, that word is shown as [slot] or [horizon]; ignore it.';
  const RUN_LINE = 'Where a thesis named its own position size or horizon, that word is shown as [slot]; ignore it.';
  const thesisLine = (t) => `Thesis: ${JSON.stringify(t)}`;
  // The run's packet as the code before Q-5 wrote it: each thesis line under the slot mask only, and the header line it printed.
  const asRunOf = (own) => ({
    key: own.key,
    markdown: own.key
      .reduce((md, k) => md.split(thesisLine(maskThesis(k.thesis).text)).join(thesisLine(maskSlotWords(k.thesis).text)), own.markdown)
      .split(NOW_LINE).join(RUN_LINE),
  });
  const lineOf = (md, s) => md.split('\n').findIndex((l) => l.includes(s)) + 1;

  it('agrees with the run\'s own packet when only the thesis lines and the header\'s mask line differ', () => {
    const own = blindPacketOf(records, world.tables);
    const asRun = asRunOf(own);
    expect(asRun.markdown).toContain(RUN_LINE);
    expect(asRun.markdown).toContain(thesisLine('JPM over 30 sessions.'));
    const { rebuilt, diffs } = reblind(runFolderOf(asRun), world);
    expect(diffs).toEqual([]);
    expect(rebuilt.markdown).toBe(own.markdown);
    expect(rebuilt.markdown).toContain(thesisLine('JPM over [horizon].'));
    // A run's packet already under both masks reads the same.
    expect(packetDiffs({ runKey: own.key, runMarkdown: own.markdown }, own)).toEqual([]);
  });

  it('finds a different entry, record, thesis or input line, so nothing is written', () => {
    const own = blindPacketOf(records, world.tables);
    const run = asRunOf(own);
    const base = { runKey: run.key, runMarkdown: run.markdown };
    const id0 = own.key[0].id;
    expect(packetDiffs(base, own)).toEqual([]);
    expect(packetDiffs({ ...base, runKey: own.key.map((k, i) => (i === 0 ? { ...k, label: 'other' } : k)) }, own)).toEqual([`${id0}: label`]);
    expect(packetDiffs({ ...base, runKey: own.key.map((k, i) => (i === 0 ? { ...k, thesis: 'changed' } : k)) }, own)).toEqual([`${id0}: thesis`, `${id0}: the run's thesis line`]);
    expect(packetDiffs({ ...base, runKey: own.key.slice(1) }, own)[0]).toBe('entries: the run 1, rebuilt 2');
    expect(packetDiffs({ ...base, runMarkdown: run.markdown.replace('- XOM: uptrend', '- XOM: downtrend') }, own)).toEqual([`packet line ${lineOf(own.markdown, '- XOM: uptrend')}`]);
    // A key field missing on both sides is a difference, not a match (review DQR-5).
    const noSlot = (key) => key.map((k, i) => (i === 0 ? Object.fromEntries(Object.entries(k).filter(([f]) => f !== 'slot')) : k));
    expect(packetDiffs({ ...base, runKey: noSlot(run.key) }, { ...own, key: noSlot(own.key) })).toEqual([`${id0}: slot`]);
  });

  it('sees a thesis line moved, doubled or left unmasked, entries reordered, a block added, an id doubled or a header line changed (review DQR-1 to DQR-4)', () => {
    const own = blindPacketOf(records, world.tables);
    const run = asRunOf(own);
    const base = { runKey: run.key, runMarkdown: run.markdown };
    const rebuiltAs = (markdown) => packetDiffs(base, { ...own, markdown });
    const oneLine = [expect.stringMatching(/^packet line \d+$/)];
    const [a, b] = own.markdown.split('\n').filter((l) => l.startsWith('Thesis: '));
    const parts = own.markdown.slice(0, -1).split('\n\n');
    const joined = (p) => `${p.join('\n\n')}\n`;
    expect(parts).toHaveLength(4);
    expect(joined(parts)).toBe(own.markdown);
    // The rebuilt side.
    expect(rebuiltAs(own.markdown.split(a).join('\u0000').split(b).join(a).split('\u0000').join(b))).toEqual([`packet line ${lineOf(own.markdown, a)}`]);
    expect(rebuiltAs(own.markdown.split(thesisLine('JPM over [horizon].')).join(thesisLine('JPM over 30 sessions.')))).toEqual(oneLine);
    expect(rebuiltAs(own.markdown.split(a).join(`${a}\n${a}`))).toEqual(oneLine);
    expect(rebuiltAs(joined([parts[0], parts[1], parts[3], parts[2]]))).toEqual(oneLine);
    expect(rebuiltAs(joined([parts[0], parts[1], parts[2], 'Note: the first entry is the Shadow desk.', parts[3]]))).toEqual(oneLine);
    expect(rebuiltAs(joined([parts[0], parts[1], parts[2].replace(/Date: .*/, 'Date: 2026-01-02'), parts[2], parts[3]]))).toEqual(oneLine);
    expect(rebuiltAs(own.markdown.replace('Answer per entry', 'Answer each entry'))).toEqual(oneLine);
    expect(rebuiltAs(own.markdown.split(NOW_LINE).join(RUN_LINE))).toEqual(oneLine);
    // The run's side.
    expect(packetDiffs({ ...base, runMarkdown: run.markdown.replace('Answer per entry', 'Answer each entry') }, own)).toEqual(['the run\'s header line 5']);
    expect(packetDiffs({ ...base, runMarkdown: run.markdown.split(RUN_LINE).join('Ignore nothing.') }, own)).toEqual(['the run\'s header line 6']);
    expect(packetDiffs({ ...base, runMarkdown: run.markdown.split(thesisLine('JPM over 30 sessions.')).join(thesisLine('JPM over 60 sessions.')) }, own)).toEqual([`${own.key.find((k) => k.names.includes('JPM')).id}: the run's thesis line`]);
    const runParts = run.markdown.slice(0, -1).split('\n\n');
    expect(packetDiffs({ ...base, runMarkdown: joined([runParts[0], runParts[1], runParts[3], runParts[2]]) }, own)).toEqual(['the run\'s packet ids are not its key\'s, in order']);
    expect(packetDiffs({ ...base, runMarkdown: run.markdown.replace('Input lines:', `${thesisLine('extra')}\nInput lines:`) }, own)).toEqual(['the run\'s packet has not one thesis line per entry']);
  });

  it('writes the masked pair beside the run\'s own, never over a file and never with no holding period masked (review DQR-7)', () => {
    const own = blindPacketOf(records, world.tables);
    const dir = tmp();
    expect(() => writeMasked(dir, { ...own, key: own.key.map((k) => ({ ...k, horizonWordsMasked: 0 })) })).toThrow(/no holding period/);
    expect(readdirSync(dir)).toEqual([]);
    expect(writeMasked(dir, own)).toEqual({ slotWords: 0, horizons: 2 });
    expect(readFileSync(path.join(dir, 'blind-packet-masked.md'), 'utf8')).toBe(own.markdown);
    expect(JSON.parse(readFileSync(path.join(dir, 'blind-key-masked.json'), 'utf8')).key).toEqual(own.key);
    expect(() => writeMasked(dir, own)).toThrow(/exists already/);
  });
});

describe('the imports', () => {
  it('no module here imports a bar fetcher, a search client or the Admin SDK, and only the guard calls fetch', () => {
    const files = readdirSync(HERE).filter((f) => f.endsWith('.mjs'));
    expect(files.sort()).toEqual(['blind.mjs', 'counts.mjs', 'reblind.mjs', 'render.mjs', 'replies.mjs', 'requests.mjs', 'run.mjs', 'runtime.mjs', 'side.mjs', 'sources.mjs', 'table.mjs']);
    for (const f of [...files, '__fixtures__/synthetic.mjs']) {
      const text = readFileSync(path.join(HERE, f), 'utf8');
      const imports = [...text.matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
      for (const spec of imports) {
        expect(spec, `${f} imports ${spec}`).not.toMatch(/firebase|fetch\.mjs|fetchBars|exa|eodhd|readProduction|nightly-save|bench/i);
      }
      const calls = [...text.matchAll(/(?<![.\w])fetch\s*\(/g)].length;
      expect(calls, `${f} calls fetch`).toBe(0);
    }
  });
});
