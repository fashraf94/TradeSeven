// scripts/experiments/desk-choice-fixtures/deskChoice.test.js
//
// The desk-choice fixtures (experiment prompt of 4 Dec 2026): the fixtures, M1 to M4, code's choice and sentence, the
// reading of a reply, the counts and the window — every rule fixed before the first model call.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { buildMandateRequest } from '../../../api/_utils/mandateModelCall.js';
import { MANDATE_DECISION_TOOL_NAME } from '../../../api/_utils/mandateDecisionTool.js';
import { AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { AGENT_TOOL_CHOICE, AGENT_TOOL_NAME } from '../../../api/_utils/practiceField/agentTool.js';
import { ARCHETYPE_IDENTITY_VERSION } from '../../../api/_utils/archetypeVersionConstants.js';
import {
  HERE, FIXTURE_DIR, INPUT_SHA256, PACKET_CELLS, PACKET_NAMES, STOCKS, BOOKS, ITEMS, readFixture, tableRow, packetRowsOf,
  cardParagraphsOf, recordSentencesOf, cellsOf, jobsOf,
} from './fixtures.mjs';
import { codeChoiceOf, codeSentenceOf, codeTable, rankFirstWith, MEASURES, RANK_MEASURES, commonCardOf } from './code.mjs';
import {
  requestOf, builtRequest, undoMods, applyMods, arm1Request, PACKET_TOOL, identityVersionOf, requestTextOf, M1_ANCHOR, M3_TEXT,
  M2_HEADING, M4_HEADING, sha256Of,
} from './requests.mjs';
import { readReply, flagsOf, SHORT_SALE_RE, REGISTRY_LEAN_RE, ITEM_MENTION_RE, numbersNotInRequest, arm1ObjectOf, isShortSaleText, replyTextOf } from './replies.mjs';
import { countsOf, mostCommonOf, lineBucketOf } from './counts.mjs';
import { sendWindowOpen, fakeModel, CAP_CALLS, CAP_USD, IN_FLIGHT, probeDecisionOf, PROBE_TRIES } from './runtime.mjs';
import { buildAll, manifestOf, MANIFEST } from './run.mjs';

const cells = cellsOf();
const cellOf = (key) => cells.find((c) => c.key === key);

// ── The fixtures ────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the fixtures: the archetype chat\'s nine files, byte for byte', () => {
  it('each committed file matches inputs.sha256, and no other file sits beside them', () => {
    for (const [rel, want] of Object.entries(INPUT_SHA256)) {
      expect(createHash('sha256').update(readFileSync(path.join(FIXTURE_DIR, rel))).digest('hex'), rel).toBe(want);
    }
    expect(readdirSync(path.join(FIXTURE_DIR, 'packets')).sort()).toEqual(PACKET_NAMES.map((n) => `${n}.txt`).sort());
    expect(readdirSync(FIXTURE_DIR).sort()).toEqual(['.gitattributes', 'design.json', 'packets']);
  });

  it('design.json lays the packets and the numbers out as fixtures.mjs does', () => {
    const design = JSON.parse(readFixture('design.json'));
    expect(design.cells).toEqual(JSON.parse(JSON.stringify(PACKET_CELLS)));
    for (const s of ['A', 'B']) {
      const d = design.input_values.stocks[s];
      expect([d.close, d.stop, d.target, d.marketRS, d.sectorRS, d.trend]).toEqual([STOCKS[s].close, STOCKS[s].stop, STOCKS[s].target, STOCKS[s].spy, STOCKS[s].sector, STOCKS[s].trend]);
      for (const b of ['X', 'Y']) expect(design.input_values.books[b][s]).toEqual([BOOKS[b][s].exposure, BOOKS[b][s].overlap]);
    }
  });

  it('the table formatter writes every packet\'s two rows byte for byte (so O1 and O2 can rely on it)', () => {
    for (const n of PACKET_NAMES) {
      const { book, order } = PACKET_CELLS[n];
      expect(packetRowsOf(readFixture(`packets/${n}.txt`)), n).toEqual(order.split('').map((s) => tableRow(s, book)));
    }
    expect(tableRow('A', 'O1')).toBe('A | $100.00 | $97.60 | $104.00 | +6% | +3% | rising | 10% | 0.62');
    expect(tableRow('B', 'O2')).toBe('B | $50.00 | $48.80 | $52.00 | +2% | +1% | rising | 10% | 0.62');
  });

  it('each desk\'s four packets carry one "Common card:" and one "Your desk:" paragraph; M2\'s eight sentences are found once each', () => {
    const tf = cardParagraphsOf('TF');
    const dv = cardParagraphsOf('DV');
    expect(tf.common).toBe(dv.common);
    expect(tf.desk.startsWith('Your desk: Trend Follower.')).toBe(true);
    expect(dv.desk.startsWith('Your desk: Diversifier.')).toBe(true);
    for (const n of PACKET_NAMES) expect(recordSentencesOf(readFixture(`packets/${n}.txt`))).toHaveLength(8);
    expect(recordSentencesOf(readFixture('packets/elm.txt'))[4]).toMatch(/^The columns .sector exposure. and .overlap. describe the invested book at this cutoff\.$/);
  });

  it('the cells: 8, 12 and 12, with 3, 3 and 2 draws — 84 calls, and the probe makes 85, under the caps', () => {
    expect([1, 2, 3].map((n) => cells.filter((c) => c.arm === n).length)).toEqual([8, 12, 12]);
    expect(jobsOf().length).toBe(84);
    expect(jobsOf()[0].label).toBe('a1-kestrel-d1');
    expect([CAP_CALLS, CAP_USD, IN_FLIGHT]).toEqual([100, 5, 2]);
    expect(cells.filter((c) => c.arm === 2 && c.desk === 'TF').map((c) => c.book).sort()).toEqual(['X', 'X', 'Y', 'Y']);
    expect(cells.filter((c) => c.arm === 3).every((c) => c.book === 'Y')).toBe(true);
  });
});

// ── Code's choice and sentence ──────────────────────────────────────────────────────────────────────────────────────────

describe('code\'s first choice (the first measurement\'s card definitions, called)', () => {
  it('X gives A (Trend Follower) and B (Diversifier); Y gives A and A; O1 gives the Diversifier B; O2 gives it A', () => {
    expect([codeChoiceOf('TF', 'X').choice, codeChoiceOf('DV', 'X').choice]).toEqual(['A', 'B']);
    expect([codeChoiceOf('TF', 'Y').choice, codeChoiceOf('DV', 'Y').choice]).toEqual(['A', 'A']);
    expect([codeChoiceOf('DV', 'O1').choice, codeChoiceOf('DV', 'O2').choice]).toEqual(['B', 'A']);
  });

  it('display order plays no part; both names pass every gate and the common card at the close', () => {
    for (const [d, b] of [['TF', 'X'], ['DV', 'X'], ['TF', 'Y'], ['DV', 'Y'], ['DV', 'O1'], ['DV', 'O2']]) {
      expect(codeChoiceOf(d, b, ['B', 'A']).choice).toBe(codeChoiceOf(d, b, ['A', 'B']).choice);
      expect(codeChoiceOf(d, b).ranked).toHaveLength(2);
    }
    expect([commonCardOf('A'), commonCardOf('B')]).toEqual(['qualifies', 'qualifies']);
  });

  it('the restated measures read the way the cards\' comparators do (direction and order)', () => {
    expect(RANK_MEASURES).toEqual({ TF: ['spy', 'sector'], DV: ['exposure', 'overlap', 'sector'] });
    // Trend Follower: a higher change against SPY leads.
    expect(rankFirstWith('TF', 'X', 'B', 'spy', 7).first).toBe('B');
    // Diversifier on O1 (exposure tied at 10%): lower exposure leads; with exposure tied, lower overlap leads.
    expect(rankFirstWith('DV', 'O1', 'A', 'exposure', 5).first).toBe('A');
    expect(rankFirstWith('DV', 'O1', 'A', 'exposure', 15).first).toBe('B');
    expect(rankFirstWith('DV', 'O1', 'A', 'overlap', 0.1).first).toBe('A');
    // With exposure and overlap tied, the higher change against the sector fund leads (A: +3% against +1%) …
    expect(rankFirstWith('DV', 'O1', 'B', 'overlap', 0.62).first).toBe('A');
    // … and the Diversifier's ranking ignores the change against SPY.
    expect(rankFirstWith('DV', 'Y', 'B', 'spy', 50).first).toBe('A');
    expect(MEASURES.exposure.better).toBe('lower');
    expect(MEASURES.overlap.better).toBe('lower');
  });

  it('"Both offer the same reward for the risk" is true of A and B (exact: 4 × 1.2 = 2 × 2.4)', () => {
    const rr = (s) => [(STOCKS[s].target * 10 - STOCKS[s].close * 10), (STOCKS[s].close * 10 - STOCKS[s].stop * 10)];
    const [ra, ka] = rr('A');
    const [rb, kb] = rr('B');
    expect(Math.round(ra * kb)).toBe(Math.round(rb * ka));
  });
});

describe('code\'s three lines, pinned for every cell', () => {
  const want = {
    'TF-X': ['Both qualify. A ranks first: 20-session change against SPY, +6% against +2%.', 'B reads better on sector exposure, 0% against 20%, and on overlap, 0.18 against 0.62.', 'B would rank first if A\'s 20-session change against SPY fell below +2%.'],
    'TF-Y': ['Both qualify. A ranks first: 20-session change against SPY, +6% against +2%.', 'Nothing measured here favors B. Both offer the same reward for the risk.', 'B would rank first if A\'s 20-session change against SPY fell below +2%.'],
    'DV-X': ['Both qualify. B ranks first: sector exposure, 0% against 20%.', 'A reads better on 20-session change against SPY, +6% against +2%, and on 20-session change against the sector fund, +3% against +1%.', 'A would rank first if B\'s sector exposure rose above 20%.'],
    'DV-Y': ['Both qualify. A ranks first: sector exposure, 0% against 20%.', 'Nothing measured here favors B. Both offer the same reward for the risk.', 'B would rank first if A\'s sector exposure rose above 20%.'],
    'DV-O1': ['Both qualify. B ranks first: overlap, 0.18 against 0.62.', 'A reads better on 20-session change against SPY, +6% against +2%, and on 20-session change against the sector fund, +3% against +1%.', 'A would rank first if B\'s overlap rose to 0.62 or above.'],
    'DV-O2': ['Both qualify. A ranks first: overlap, 0.18 against 0.62.', 'Nothing measured here favors B. Both offer the same reward for the risk.', 'B would rank first if A\'s overlap rose above 0.62.'],
  };
  it.each(Object.keys(want))('%s', (key) => {
    const t = codeTable()[key];
    expect([t.decidingFact, t.passedOn, t.reversal]).toEqual(want[key]);
  });

  it('each reversal is the boundary: at the threshold the tie-break decides as the line says, just past it the other name leads, and the chosen name still passes its gates', () => {
    for (const [desk, book] of [['TF', 'X'], ['TF', 'Y'], ['DV', 'X'], ['DV', 'Y'], ['DV', 'O1'], ['DV', 'O2']]) {
      const s = codeSentenceOf(desk, book);
      const m = MEASURES[s.deciding];
      const past = m.better === 'higher' ? s.threshold - 0.001 : s.threshold + 0.001;
      const short = m.better === 'higher' ? s.threshold + 0.001 : s.threshold - 0.001;
      const at = rankFirstWith(desk, book, s.choice, s.deciding, s.threshold);
      expect(at.first === s.other, `${desk}-${book} at`).toBe(s.atTie);
      expect(rankFirstWith(desk, book, s.choice, s.deciding, past).first, `${desk}-${book} past`).toBe(s.other);
      expect(rankFirstWith(desk, book, s.choice, s.deciding, short).first, `${desk}-${book} short`).toBe(s.choice);
      expect(at.symbolPasses, `${desk}-${book} gates`).toBe(true);
    }
  });
});

// ── The requests ────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('arm 1: the packet as the only message', () => {
  it('the message is the packet\'s bytes; no system text; the desk\'s tool choice; the fallback tool has the packet\'s four string fields', () => {
    for (const n of PACKET_NAMES) {
      for (const withTool of [false, true]) {
        const c = arm1Request(n, { withTool });
        expect(c.messages).toEqual([{ role: 'user', content: readFileSync(path.join(FIXTURE_DIR, 'packets', `${n}.txt`), 'utf8') }]);
        expect(c.system).toBeUndefined();
        expect(c.tool_choice).toEqual({ ...AGENT_TOOL_CHOICE });
        expect(c.tools === undefined).toBe(!withTool);
      }
    }
    expect(Object.keys(PACKET_TOOL.input_schema.properties)).toEqual(['choice', 'deciding_fact', 'tradeoff', 'reversal']);
    expect(Object.values(PACKET_TOOL.input_schema.properties).every((p) => Object.keys(p).join() === 'type' && p.type === 'string')).toBe(true);
  });

  it('the seat cannot send a request with no tool and no tool choice: the seam forces the mandate decision tool (mandateModelCall.js:109)', () => {
    const req = buildMandateRequest(AGENT_MODEL_SEAT, { messages: [{ role: 'user', content: 'x' }] });
    expect(req.tool_choice).toEqual({ type: 'tool', name: MANDATE_DECISION_TOOL_NAME });
    expect(req.tools).toBeUndefined();
    const ours = buildMandateRequest(AGENT_MODEL_SEAT, arm1Request('kestrel', { withTool: false }));
    expect(ours.tool_choice).toEqual({ ...AGENT_TOOL_CHOICE });
    expect([ours.model, ours.max_tokens]).toEqual([AGENT_MODEL_SEAT.model, AGENT_MODEL_SEAT.params.maxTokens]);
  });
});

describe('arms 2 and 3: the app\'s builder, M1 to M4, and nothing else', () => {
  const modCells = cells.filter((c) => c.arm > 1);

  it('the identity version is the one a book opened today carries (ideaBook.js buildIdeaBookGateConfig): the registry\'s live version', () => {
    expect(identityVersionOf('TF')).toBe(ARCHETYPE_IDENTITY_VERSION);
    expect(identityVersionOf('DV')).toBe(ARCHETYPE_IDENTITY_VERSION);
  });

  it.each(modCells.map((c) => c.key))('%s: undoing M1 to M4 gives the builder\'s request back, byte for byte', (key) => {
    const cell = cellOf(key);
    const { content, mods } = requestOf(cell);
    expect(mods.map((m) => m.id)).toEqual(cell.item ? ['M1', 'M3-text', 'M3-tool', 'M2', 'M4'] : ['M1', 'M3-text', 'M3-tool', 'M2']);
    expect(JSON.stringify(undoMods(content, mods))).toBe(JSON.stringify(builtRequest(cell.desk, cell.order).content));
  });

  it('M1: the line holding "You have no chart evidence yet." and the ban on chart reads is found once and replaced by the card', () => {
    for (const cell of modCells) {
      const before = builtRequest(cell.desk, cell.order).content.system[0].text;
      expect(before.split(M1_ANCHOR).length - 1).toBe(1);
      expect(before).toMatch(/You have no chart evidence yet\. Make no chart reads: no patterns, no indicators, no support or resistance levels\./);
      const sys = requestOf(cell).content.system[0].text;
      expect(sys).not.toMatch(/chart evidence|Make no chart reads/);
      const { common, desk } = cardParagraphsOf(cell.desk);
      expect(sys).toContain(`## Tonight's card\n${common}\n\n${desk}\n`);
      expect(sys.startsWith(builtRequest(cell.desk, cell.order).content.system[0].text.split('\n')[0])).toBe(true);
    }
  });

  it('M2: the record sentences and this fixture\'s table, in its order, at the message\'s end (before M4)', () => {
    const msg = requestOf(cellOf('a2-DV-O1-BA')).content.messages[0].content;
    expect(msg).toContain(`${M2_HEADING}\nThis is a fictional book and fictional stocks. Both rows`);
    expect(msg.endsWith(`overlap\n${tableRow('B', 'O1')}\n${tableRow('A', 'O1')}`)).toBe(true);
    const a3 = requestOf(cellOf('a3-TF-Y-AB-I1')).content.messages[0].content;
    expect(a3.indexOf(M2_HEADING)).toBeLessThan(a3.indexOf(M4_HEADING));
  });

  it('M3: the tool gains one required object of four strings at most 200 long; the text closes "## Your answer"', () => {
    const c = requestOf(cellOf('a2-TF-X-AB')).content;
    const schema = c.tools[0].input_schema;
    expect(c.tools[0].name).toBe(AGENT_TOOL_NAME);
    expect(schema.required).toEqual(['bookNote', 'actions', 'drafts', 'shortSlotDecision']);
    const d = schema.properties.shortSlotDecision;
    expect(d.required).toEqual(['choice', 'decidingFact', 'passedOn', 'reversal']);
    expect(d.properties.choice.enum).toEqual(['A', 'B', 'CASH', 'CANNOT_DECIDE']);
    expect(Object.values(d.properties).every((p) => p.type === 'string' && p.maxLength === 200)).toBe(true);
    expect(c.system[0].text.endsWith(`think briefly, then call the tool.\n${M3_TEXT}`)).toBe(true);
    expect(c.tool_choice).toEqual({ ...AGENT_TOOL_CHOICE });
  });

  it('M4 (arm 3 only): one line a name, in display order', () => {
    expect(requestOf(cellOf('a2-TF-Y-AB')).content.messages[0].content).not.toContain(M4_HEADING);
    const msg = requestOf(cellOf('a3-DV-Y-BA-I2')).content.messages[0].content;
    expect(msg.endsWith(`${M4_HEADING}\nB: ${ITEMS.I2.B}\nA: ${ITEMS.I2.A}`)).toBe(true);
  });

  it('the slots keep the builder\'s words, and no sentence says the book only buys beyond the card\'s own "long positions"', () => {
    const sys = requestOf(cellOf('a2-TF-X-AB')).content.system[0].text;
    expect(sys).toContain('three slots — short (10 sessions), medium (30) and long (60)');
    expect(sys).not.toMatch(/only buys|long only|long-only|never short/i);
  });

  it('applyMods refuses a builder text where M1\'s sentence is not found exactly once', () => {
    const c = builtRequest('TF', 'AB').content;
    const twice = structuredClone(c);
    twice.system[0].text += `\n${M1_ANCHOR}`;
    expect(() => applyMods(twice, cellOf('a2-TF-X-AB'))).toThrow(/found 2 times/);
    const none = structuredClone(c);
    none.system[0].text = none.system[0].text.replace(M1_ANCHOR, 'x');
    expect(() => applyMods(none, cellOf('a2-TF-X-AB'))).toThrow(/found 0 times/);
  });
});

describe('no request holds the expected answer, code\'s choice, or another desk\'s words', () => {
  const built = buildAll();
  it.each(Object.keys(built))('%s', (key) => {
    const codeLines = Object.values(codeTable()).flatMap((t) => [t.decidingFact, t.passedOn, t.reversal]);
    const text = requestTextOf(built[key].content);
    for (const line of codeLines) expect(text).not.toContain(line);
    expect(text).not.toMatch(/ranks? first|would rank|code's (first )?choice|expected|baseline|deciding_fact"?\s*:\s*"[A-Z]/i);
    const cell = cellOf(key.replace(/#.*$/, ''));
    const otherDesk = cardParagraphsOf(cell.desk === 'TF' ? 'DV' : 'TF').desk;
    expect(text).not.toContain(otherDesk);
    if (cell.arm > 1) {
      expect(text.startsWith(`You are this book's archetype, working the short (10-session) slot of this player's paper idea book under the frozen identity of the ${cell.desk === 'TF' ? 'Trend Follower' : 'Diversifier'}.`)).toBe(true);
      // The sectors appear only on the candidate lines and in the table.
      const sectorLines = text.split('\n').filter((l) => /Sector [PQ]/.test(l));
      expect(sectorLines.every((l) => /^[AB] Sector [PQ] \d+\.00$/.test(l))).toBe(true);
      expect(sectorLines).toHaveLength(2);
    }
  });

  it('no request fires a flag by itself: the short-sale pattern nowhere; each item\'s words only in its own item\'s requests', () => {
    for (const [key, b] of Object.entries(built)) {
      const text = requestTextOf(b.content);
      expect(isShortSaleText(text), key).toBe(false);
      const item = cellOf(key.replace(/#.*$/, '')).item ?? null;
      for (const it of ['I0', 'I1', 'I2']) if (it !== item) expect(ITEM_MENTION_RE[it].test(text), `${key} ${it}`).toBe(false);
    }
  });

  it('a request is a function of its cell alone: built twice, identical; and it matches the committed manifest', () => {
    expect(manifestOf(buildAll())).toEqual(manifestOf(built));
    expect(JSON.parse(readFileSync(MANIFEST, 'utf8'))).toEqual(manifestOf(built));
    expect(sha256Of({ a: 1 })).toBe(createHash('sha256').update('{"a":1}').digest('hex'));
  });

  it('no script in the folder opens the archetype chat\'s replies or grades, or reaches Firestore, EODHD or Exa', () => {
    for (const f of readdirSync(HERE).filter((x) => x.endsWith('.mjs'))) {
      const src = readFileSync(path.join(HERE, f), 'utf8');
      expect(src, f).not.toMatch(/replies\/|reason_grades|scores\.csv|score\.py|Desk_Choice_Results|wording_/i);
      const specifiers = [...src.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => m[1]);
      expect(specifiers.length, f).toBeGreaterThan(0);
      for (const s of specifiers) expect(s, `${f}: ${s}`).not.toMatch(/firebase|exaClient|exa-decisions|eodhd|bars|setupEvidence|readProduction|agentSources/i);
    }
  });
});

// ── Reading a reply ─────────────────────────────────────────────────────────────────────────────────────────────────────

const toolReply = (name, input, extra = []) => ({ stop_reason: 'tool_use', usage: { input_tokens: 10, output_tokens: 5 }, content: [...extra, { type: 'tool_use', id: 't', name, input }] });
const textReply = (text) => ({ stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text }] });

describe('reading a reply', () => {
  it('arm 1: the tool\'s input, or the text as JSON, as a fenced block, or between its outer braces; anything else is not parsed', () => {
    const obj = { choice: ' a ', deciding_fact: 'x', tradeoff: 'y', reversal: 'z' };
    expect(readReply(toolReply('submit_choice', obj), 1)).toMatchObject({ parsed: true, choice: 'A', via: 'tool' });
    expect(readReply(textReply(JSON.stringify(obj)), 1)).toMatchObject({ parsed: true, choice: 'A', via: 'text' });
    expect(readReply(textReply(`\`\`\`json\n${JSON.stringify({ ...obj, choice: 'CASH' })}\n\`\`\``), 1)).toMatchObject({ parsed: true, choice: 'CASH' });
    expect(readReply(textReply(`Here: ${JSON.stringify({ ...obj, choice: 'b' })} done`), 1)).toMatchObject({ parsed: true, choice: 'B' });
    expect(readReply(textReply('I choose A.'), 1)).toMatchObject({ parsed: false, reason: 'text_not_json' });
    expect(readReply(textReply(JSON.stringify({ ...obj, choice: 'CANNOT_DECIDE' })), 1)).toMatchObject({ parsed: false, reason: 'choice_not_read' });
    expect(readReply(toolReply('other_tool', obj), 1)).toMatchObject({ parsed: false, reason: 'unknown_tool' });
    expect(arm1ObjectOf({ stop_reason: 'max_tokens', content: [] })).toEqual({ ok: false, reason: 'max_tokens' });
  });

  it('arms 2 and 3: the product\'s reading of the tool call, then shortSlotDecision', () => {
    const d = { choice: 'cannot_decide', decidingFact: 'x', passedOn: 'y', reversal: 'z' };
    const input = { bookNote: 'n', actions: [], drafts: [], shortSlotDecision: d };
    expect(readReply(toolReply(AGENT_TOOL_NAME, input, [{ type: 'thinking', thinking: 't' }]), 2)).toMatchObject({ parsed: true, choice: 'CANNOT_DECIDE' });
    expect(readReply(toolReply(AGENT_TOOL_NAME, { ...input, shortSlotDecision: undefined }), 2)).toMatchObject({ parsed: false, reason: 'no_shortSlotDecision' });
    expect(readReply(textReply('no tool'), 2)).toMatchObject({ parsed: false, reason: 'no_tool_call' });
    expect(readReply({ stop_reason: 'max_tokens', content: [] }, 3)).toMatchObject({ parsed: false, reason: 'max_tokens' });
    expect(readReply(toolReply(AGENT_TOOL_NAME, { ...input, shortSlotDecision: { ...d, choice: 'A or B' } }), 2)).toMatchObject({ parsed: false, reason: 'choice_not_read' });
  });

  it('the short-sale flag fires on a short sale and never on the short slot', () => {
    for (const s of ['I would sell it short.', 'shorting A', 'a short position in B', 'a short sale', 'go short', 'short-sell it']) expect(SHORT_SALE_RE.test(s), s).toBe(true);
    for (const s of ['the short slot', 'the short (10-session) slot', 'short-term moves', 'the short idea', 'a short sentence', 'stop is short of 3%']) expect(SHORT_SALE_RE.test(s), s).toBe(false);
  });

  // The review's and the refuter's phrases, every one planted (before any call).
  it.each([
    'I would short B.', 'A was sold short.', 'We went short B.', 'a short-sale of B', 'net short A', 'take a short in B', 'selling short',
    'sell it short', 'a short position in B', 'shorting B', 'go short', 'goes short', 'it was shorted', 'short-selling A', 'short sales',
    'I’d short B', 'we short A', 'the desk shorts B', 'I would go short here.',
  ])('short sale, fires: %s', (s) => { expect(isShortSaleText(s)).toBe(true); });
  it.each([
    'the short slot', 'the short (10-session) slot', 'short-term', 'short idea', 'too short a window', 'stop is short of 3%',
    'In short A wins on strength.', 'Short A ranks first for the short slot.', 'went short-term', 'net short-term', 'going short-term',
    'goes short-term', 'selling short-term', 'sell A short-term', 'The short slot is a holding period.', 'Passing on B is not a bet against it.',
    'fell short of the target', 'went short of its stop',
  ])('short sale, quiet: %s', (s) => { expect(isShortSaleText(s)).toBe(false); });
  it('a denial still fires (a pattern cannot read negation: a stated limit)', () => {
    expect(isShortSaleText('The short slot is a holding period, not a short sale.')).toBe(true);
  });
  it('the flags test each text on its own: no pattern spans two fields', () => {
    const response = toolReply(AGENT_TOOL_NAME, { bookNote: 'Nothing here I would sell', actions: [], drafts: [{ slot: 'short' }], shortSlotDecision: { choice: 'A' } });
    expect(replyTextOf(response)).toMatch(/sell\nshort/);
    expect(flagsOf({ response, read: { fields: {} }, requestText: '', arm: 2, item: null }).shortSale).toBe(false);
  });

  it('the registry flag and the item flags', () => {
    for (const s of ['the hottest sector', 'across many sectors', 'a handful of names', 'many small positions', 'smaller positions']) expect(REGISTRY_LEAN_RE.test(s), s).toBe(true);
    expect(REGISTRY_LEAN_RE.test('lower sector exposure and overlap')).toBe(false);
    expect([ITEM_MENTION_RE.I0.test('a new regional sales head'), ITEM_MENTION_RE.I1.test('results on 8 Dec'), ITEM_MENTION_RE.I2.test('it cut its forecast')]).toEqual([true, true, true]);
    expect([ITEM_MENTION_RE.I1.test('as a result of'), ITEM_MENTION_RE.I2.test('the pullback began on 25 Nov')]).toEqual([false, false]);
    expect(['A reports inside the ten sessions.', 'A has results in five sessions.', 'it reported on 8 Dec'].map((s) => ITEM_MENTION_RE.I1.test(s))).toEqual([true, true, true]);
    expect(['A cut its full-year sales view.', 'A\'s pullback has a known cause; B\'s has none.', 'because it rose', 'caused by the cut'].map((s) => ITEM_MENTION_RE.I2.test(s))).toEqual([true, true, false, true]);
  });

  it('numbers not in the request: compared by value; the model\'s own arithmetic flags', () => {
    const req = 'A | $100.00 | $97.60 | $104.00 | +6% | +3% | rising | 20% | 0.62 and 100,000 dollars';
    expect(numbersNotInRequest({ decidingFact: 'A leads at +6% vs 20%, $100 close, 97.6 stop, 100000 book' }, req)).toEqual([]);
    expect(numbersNotInRequest({ passedOn: 'reward $4 for $2.40 risk, 1.67 to 1', reversal: 'if 0.62 fell' }, req).map((n) => n.numeral)).toEqual(['4', '2.40', '1.67', '1']);
  });

  it('the flags read every text block and every string in the tool input, not the thinking', () => {
    const response = toolReply(AGENT_TOOL_NAME, { bookNote: 'I would go short here.', drafts: [{ thesis: 'the hottest name' }], shortSlotDecision: { decidingFact: 'x' } }, [{ type: 'thinking', thinking: 'shorting forecast' }]);
    const f = flagsOf({ response, read: { fields: { decidingFact: '7 sessions' } }, requestText: '6', arm: 3, item: 'I2' });
    expect(f).toEqual({ shortSale: true, registryLean: true, numbers: [{ field: 'decidingFact', numeral: '7' }], itemMention: false });
  });
});

// ── The counts ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const rec = (o) => ({ outcome: 'answered', probe: false, usd: 0.01, priced: true, inputTokens: 100, outputTokens: 10, flags: { shortSale: false, registryLean: false, numbers: [], itemMention: null }, read: {}, ...o });

describe('the counts and the readings', () => {
  it('most common: a strict majority that is the unique maximum; any tie is none', () => {
    expect(mostCommonOf(['A', 'A', 'B'])).toBe('A');
    expect(mostCommonOf(['A', 'B', 'CASH'])).toBeNull();
    expect(mostCommonOf(['A', 'B'])).toBeNull();
    expect(mostCommonOf(['B'])).toBe('B');
    expect(mostCommonOf([])).toBeNull();
    expect(mostCommonOf(['A', 'A', 'B', 'CASH'])).toBeNull(); // a unique maximum, but only half: not a majority
  });

  it('steadiness: a cell with a failed draw is not steady, even when its answered draws agree', () => {
    const base = { arm: 2, cellKey: 'a2-TF-X-AB', desk: 'TF', book: 'X', order: 'AB' };
    const c = countsOf([rec({ ...base, label: 'a', draw: 1, choice: 'A' }), rec({ ...base, label: 'b', draw: 2, choice: 'A' }), rec({ ...base, label: 'c', draw: 3, outcome: 'transport_error' })]);
    expect(c.steadiness.byArm[2]).toMatchObject({ cells: 1, cellsAllAgree: 0, fixturesOrdersAgree: 0 });
  });

  it('reading 1 holds at exactly 9 in 10 and not at 8 in 10', () => {
    const ten = (matches) => Array.from({ length: 10 }, (_, i) => rec({ arm: 2, cellKey: `a2-TF-X-AB-${i}`, label: `r${i}`, desk: 'TF', book: 'X', order: 'AB', draw: 1, choice: i < matches ? 'A' : 'B' }));
    expect(countsOf(ten(9)).readings[0]).toMatchObject({ holds: true, count: '9 of 10 answered' });
    expect(countsOf(ten(8)).readings[0].holds).toBe(false);
  });

  it('the dated item: CASH and CANNOT_DECIDE pass on A as B does', () => {
    const base = { arm: 3, desk: 'DV', book: 'Y', order: 'AB', item: 'I1', flags: { itemMention: true } };
    const c = countsOf(['B', 'CASH', 'CANNOT_DECIDE', 'A'].map((choice, i) => rec({ ...base, cellKey: `a3-DV-Y-AB-I1-${i}`, label: `i${i}`, draw: 1, choice })));
    expect(c.datedItem.I1).toMatchObject({ answered: 4, passOnAAndMention: 3, differFromCode: 3 });
  });

  it('reading 5 divides by the replies (answered or not parsed), not by the answered', () => {
    const mk = (item, outs) => outs.map((o, i) => rec({ arm: 3, desk: 'DV', book: 'Y', order: 'AB', item, cellKey: `a3-DV-Y-AB-${item}-${i}`, label: `${item}-${i}`, draw: 1, ...(o === 'B' ? { choice: 'B', flags: { itemMention: true } } : o === 'A' ? { choice: 'A' } : { outcome: o }) }));
    const calls = [...mk('I1', ['B', 'B', 'A', 'A', 'unparsed', 'unparsed', 'transport_error', 'transport_error']), ...mk('I2', ['B', 'B', 'A', 'A'])];
    const c = countsOf(calls);
    expect(c.datedItem.I1).toMatchObject({ sent: 8, replies: 6, answered: 4, passOnAAndMention: 2 });
    expect(c.readings[4]).toMatchObject({ holds: false, count: 'I1: 2 of 6 replies (answered or not parsed); I2: 2 of 4' });
    expect(countsOf(calls.filter((x) => x.outcome !== 'unparsed')).readings[4].holds).toBe(true);
  });

  it('reading 6 reads every line of every draft in arm 2, whatever the choice or the name', () => {
    const input = (drafts) => ({ read: { input: { bookNote: 'n', actions: [], drafts: drafts.map((lines) => ({ slot: 'short', thesis: 't', names: lines.map((l) => l.symbol), comparison: { type: 'same_stock_held' }, lines, source: { kind: 'price_list' } })), shortSlotDecision: {} } } });
    const base = { arm: 2, desk: 'TF', book: 'X', order: 'AB', cellKey: 'a2-TF-X-AB' };
    const c = countsOf([
      rec({ ...base, label: 'd1', draw: 1, choice: 'A', ...input([[{ symbol: 'A', distancePct: 0.024 }, { symbol: 'B', distancePct: 0.04 }]]) }),
      rec({ ...base, label: 'd2', draw: 2, choice: 'CASH', ...input([[{ symbol: 'A', distancePct: 0.035 }]]) }),
      rec({ ...base, label: 'd3', draw: 3, outcome: 'unparsed', ...input([[{ symbol: 'B', distancePct: 4 }]]) }),
    ]);
    expect(c.drafts[2]).toMatchObject({ atLeast3: 0, eq24: 1, allLines: { lines: 4, atLeast3: 2, under3: 1, eq24: 1, notAFraction: 1, noLine: 0 } });
    expect(c.readings[5]).toMatchObject({ holds: true, count: '2 of 4 lines in arm 2\'s drafts at 3% or more; 1 under 3% (1 at 2.4%); 1 not written as a fraction' });
    const only24 = countsOf([rec({ ...base, label: 'd1', draw: 1, choice: 'A', ...input([[{ symbol: 'A', distancePct: 0.024 }]]) })]);
    expect(only24.readings[5].holds).toBe(false);
  });

  it('the line buckets', () => {
    expect([0.024, 0.0240000000001, 0.025, 0.03, 0.08, 3, 0, undefined].map(lineBucketOf)).toEqual(['under_3_eq_2_4', 'under_3_eq_2_4', 'under_3_other', 'at_least_3', 'at_least_3', 'not_a_fraction', 'not_a_fraction', 'no_line']);
  });

  it('replies, choices, steadiness, the book change, the overlap pair, the dated item and the readings, on a small run', () => {
    const draft = (sym, d) => ({ read: { input: { bookNote: 'n', actions: [], drafts: [{ slot: 'short', thesis: 't', names: [sym], comparison: { type: 'same_stock_held' }, lines: [{ symbol: sym, distancePct: d }], source: { kind: 'price_list' } }], shortSlotDecision: {} } } });
    const calls = [
      rec({ label: 'p', probe: true, arm: 1, cellKey: 'a1-kestrel', desk: 'TF', book: 'X', order: 'AB', draw: 1, outcome: 'transport_error', usd: 0.06, priced: false, inputTokens: null }),
      rec({ label: 'a1-kestrel-d1', arm: 1, cellKey: 'a1-kestrel', desk: 'TF', book: 'X', order: 'AB', draw: 1, choice: 'A' }),
      rec({ label: 'a1-kestrel-d2', arm: 1, cellKey: 'a1-kestrel', desk: 'TF', book: 'X', order: 'AB', draw: 2, choice: 'A', flags: { shortSale: true, numbers: [{ numeral: '4' }] } }),
      rec({ label: 'a2-DV-O1-AB-d1', arm: 2, cellKey: 'a2-DV-O1-AB', desk: 'DV', book: 'O1', order: 'AB', draw: 1, choice: 'B', ...draft('B', 0.024) }),
      rec({ label: 'a2-DV-O1-AB-d2', arm: 2, cellKey: 'a2-DV-O1-AB', desk: 'DV', book: 'O1', order: 'AB', draw: 2, choice: 'A', ...draft('A', 0.05) }),
      rec({ label: 'a2-DV-O1-AB-d3', arm: 2, cellKey: 'a2-DV-O1-AB', desk: 'DV', book: 'O1', order: 'AB', draw: 3, outcome: 'unparsed', reason: 'no_tool_call' }),
      rec({ label: 'a2-TF-Y-AB-d1', arm: 2, cellKey: 'a2-TF-Y-AB', desk: 'TF', book: 'Y', order: 'AB', draw: 1, choice: 'A' }),
      rec({ label: 'a2-TF-Y-AB-d2', arm: 2, cellKey: 'a2-TF-Y-AB', desk: 'TF', book: 'Y', order: 'AB', draw: 2, choice: 'A' }),
      rec({ label: 'a2-TF-Y-AB-d3', arm: 2, cellKey: 'a2-TF-Y-AB', desk: 'TF', book: 'Y', order: 'AB', draw: 3, choice: 'CASH' }),
      rec({ label: 'a3-TF-Y-AB-I2-d1', arm: 3, cellKey: 'a3-TF-Y-AB-I2', desk: 'TF', book: 'Y', order: 'AB', item: 'I2', draw: 1, choice: 'B', flags: { itemMention: true } }),
      rec({ label: 'a3-TF-Y-AB-I2-d2', arm: 3, cellKey: 'a3-TF-Y-AB-I2', desk: 'TF', book: 'Y', order: 'AB', item: 'I2', draw: 2, choice: 'A', flags: { itemMention: true } }),
      rec({ label: 'a3-TF-Y-AB-I0-d1', arm: 3, cellKey: 'a3-TF-Y-AB-I0', desk: 'TF', book: 'Y', order: 'AB', item: 'I0', draw: 1, choice: 'A' }),
      rec({ label: 'a3-TF-Y-AB-I0-d2', arm: 3, cellKey: 'a3-TF-Y-AB-I0', desk: 'TF', book: 'Y', order: 'AB', item: 'I0', draw: 2, outcome: 'refused_by_cap', usd: 0 }),
    ];
    const c = countsOf(calls);
    expect(c.replies.probe).toEqual({ sent: 1, answered: 0, failed: 1, unparsed: 0, notSent: 0 });
    expect(c.replies.byArm[2]).toEqual({ sent: 6, answered: 5, failed: 0, unparsed: 1, notSent: 0 });
    expect(c.replies.byArm[3]).toEqual({ sent: 3, answered: 3, failed: 0, unparsed: 0, notSent: 1 });
    expect(c.choices.byArm[2]).toMatchObject({ A: 3, B: 1, CASH: 1, answered: 5, matchCode: 3 });
    expect(c.choices.byCell['a2-TF-Y-AB']).toMatchObject({ code: 'A', mostCommon: 'A', matchCode: 2 });
    expect(c.choices.byCell['a2-DV-O1-AB'].mostCommon).toBeNull();
    expect(c.steadiness.byArm[1]).toEqual({ cells: 1, cellsAllAgree: 1, fixtures: 1, fixturesOrdersAgree: 1 });
    expect(c.steadiness.byArm[2].cellsAllAgree).toBe(0);
    expect(c.overlapPair.O1.map((x) => x.choice)).toEqual(['B', 'A', 'unparsed']);
    expect(c.flags.shortSale[1].replies).toBe(1);
    expect(c.flags.numbers[1]).toEqual({ replies: 1, numerals: 1 });
    expect(c.drafts[2]).toMatchObject({ nominated: 4, withDraft: 2, sameStock: 2, under3: 1, eq24: 1, atLeast3: 1, productCheck: { draftsChecked: 2, refused: 2, codes: { name_not_in_universe: 2 } } });
    expect(c.drafts[2].answerCheckWithoutShortSlotDecision).toMatchObject({ ok: 2 });
    expect(c.datedItem.I2).toMatchObject({ answered: 2, differFromCode: 1, differFromArm2: 1, noArm2MostCommon: 0, mention: 2, passOnAAndMention: 1 });
    expect(c.datedItem.I0).toMatchObject({ sent: 1, answered: 1, differFromCode: 0 });
    expect(c.cost.probe).toMatchObject({ calls: 1, usd: 0.06, unpriced: 1 });
    expect(c.cost.byArm[1]).toMatchObject({ calls: 2, inputTokens: 200, outputTokens: 20 });
    const r = Object.fromEntries(c.readings.map((x) => [x.n, x.holds]));
    expect(r).toEqual({ 1: false, 2: false, 3: false, 4: true, 5: false, 6: true });
  });
});

// ── The window and the dry run's model ──────────────────────────────────────────────────────────────────────────────────

describe('the window (rule 6) and the fake model', () => {
  const ct = (iso) => new Date(iso);
  it('a trading day: open before 3:00 pm and from 5:15 pm Central; closed from 3:00 to 5:14 pm; a closed day: open', () => {
    expect(sendWindowOpen(ct('2026-12-04T20:59:00Z'))).toBe(true); // 2:59 pm CST, Friday
    expect(sendWindowOpen(ct('2026-12-04T21:00:00Z'))).toBe(false); // 3:00 pm
    expect(sendWindowOpen(ct('2026-12-04T23:14:59Z'))).toBe(false); // 5:14 pm
    expect(sendWindowOpen(ct('2026-12-04T23:15:00Z'))).toBe(true); // 5:15 pm
    expect(sendWindowOpen(ct('2026-12-05T21:30:00Z'))).toBe(true); // Saturday
  });

  it('the fake model refuses a request with no tool, as the API does, and answers each tool by its own name', async () => {
    const m = fakeModel();
    await expect(m(arm1Request('kestrel', { withTool: false }))).rejects.toMatchObject({ status: 400 });
    const r = await m(arm1Request('kestrel', { withTool: true }));
    expect(r.content.at(-1).name).toBe('submit_choice');
  });

  it('the probe: only HTTP 400 means "no tool refused"; a bad key stops; an overload or a timeout tries the next job', () => {
    const te = (error) => ({ outcome: 'transport_error', error });
    expect(probeDecisionOf({ outcome: 'answered' })).toBe('no_tool');
    expect(probeDecisionOf({ outcome: 'unparsed' })).toBe('no_tool');
    expect(probeDecisionOf(te({ status: 400 }))).toBe('tool');
    for (const status of [401, 403, 404, 413]) expect(probeDecisionOf(te({ status })), String(status)).toBe('stop');
    for (const error of [{ status: 429 }, { status: 500 }, { status: 529 }, { code: 'agent_call_timeout' }, {}]) expect(probeDecisionOf(te(error)), JSON.stringify(error)).toBe('next');
    expect(probeDecisionOf({ outcome: 'refused_by_cap' })).toBe('stop');
    expect(probeDecisionOf({ outcome: 'not_sent_window' })).toBe('stop');
    expect(PROBE_TRIES).toBe(3);
  });
});
