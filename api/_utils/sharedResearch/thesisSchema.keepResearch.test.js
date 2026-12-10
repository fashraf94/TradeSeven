// api/_utils/sharedResearch/thesisSchema.keepResearch.test.js
//
// Beta task 1.1 (Work an Idea keeps good research) — THE BUILDER'S PICK AND REPLY. "Supported" does not change: a
// company is supported only with a resolved symbol and a verified relationship finding for it.
//   - B1: a names-pick token is a symbol, a run of symbols, or the ONE supported company whose name it is.
//   - B2: a mixed pick narrows to its supported names, each other one left off with a note and one server line.
//   - B3: a research goal's pick reason with an unsupported number loses the reason, never the pick; any other rule (a
//     stray word) still drops the pick.
//   - B4: a segment pick matches a label with case, spacing and closing punctuation aside, when exactly one does.
//   - C3 and change 1: a pick that did not land no longer erases the reply; each sentence that mentions a refused company
//     goes (by its symbol, the token as written, or a name), then the server's lines; with nothing left, the plain line.
//   - Q-5 (iii): at a dead end, each sentence naming a listed company goes; the dead-end line is added where it was.
// Each row fails under the fault it names.

import { describe, it, expect } from 'vitest';
import { validateBuildTurn, narrowedLineOf, PICK_NOT_LANDED_LINE, DEAD_END_LINE } from './thesisSchema.js';
import { emptyCard } from './thesis.js';

const id = (n) => `f_00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOW = '2026-11-16T15:00:05.000Z';
const READ = '2026-11-16T15:00:01.000Z';
const vrec = (findings) => ({ researchWorkId: 'sr_s1', state: 'open', question: 'q', findings });
const vf = (n, kind, symbol, fact) => ({ findingId: id(n), kind, symbol, status: 'verified', fact, source: { recordKind: 'retrieval', recordId: `https://n.example/${n}`, label: 'n', url: `https://n.example/${n}` }, at: '2026-11-01T00:00:00.000Z', asOf: null, statusReason: null, supersedes: null });
// NVDA and AMD are supported (a verified relationship each); AVGO, INTC, QCOM, TXN and SO are not.
const RECORD = vrec([vf(1, 'relationship', 'NVDA', 'Supplier · Nvidia sells accelerators.'), vf(2, 'earnings_fact', 'NVDA', 'Nvidia shipped 1,200 racks.'), vf(5, 'relationship', 'AMD', 'Competitor · AMD sells accelerators.')]);
const ITEMS = [{ index: 0, url: 'https://news.example.com/a', title: 'Accelerator orders', host: 'news.example.com', publishedDate: '2026-11-10T00:00:00.000Z' }];
const NAMES = {
  NVDA: 'NVIDIA Corporation', AMD: 'Advanced Micro Devices, Inc.', AVGO: 'Broadcom Inc.', INTC: 'Intel Corporation',
  QCOM: 'QUALCOMM Incorporated', TXN: 'Texas Instruments Incorporated', SO: 'Southern Company',
};
const EMPTY = { reply: '', findings: [], companies: [], themeSuggestion: '', segments: [], why: null, wrongIfOptions: [], timeFramePick: null, pick: null };
function cardOf({ segment = 'set', map = null } = {}) {
  const c = emptyCard();
  c.theme = { state: 'set', value: 'AI', by: 'player_wrote', suggestion: null };
  if (segment === 'set') c.segment = { ...c.segment, state: 'set', value: 'GPUs', by: 'player_chose' };
  if (map) c.segment = { ...c.segment, map };
  return c;
}
function validate(over, { goal = 'find_names', part = null, card = cardOf(), record = RECORD, names = NAMES } = {}) {
  let n = 100;
  return validateBuildTurn({ ...EMPTY, ...over }, {
    record, items: ITEMS, readAt: READ, partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', partnerAt: NOW, nowIso: NOW,
    mintFindingId: () => id(++n), names, partnerName: 'Atlas', card, goal, part,
  });
}
const pick = (value, reason = 'They sell accelerators.') => ({ value, reason });
const coverage = (tempId, fact, over = {}) => ({ tempId, kind: 'coverage', fact, symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null, ...over });
const TSM_FACT = 'TSM makes the chips these buyers install.'; // a directory symbol the game list does not hold

describe('B1 and B2 — a names pick lands whole or narrowed (honesty holds)', () => {
  it('one supported and one unsupported: the card proposes only the supported one, and the other is on no part of the card', () => {
    const v = validate({ reply: 'Nvidia has the clearer sourced link.', pick: pick('NVDA, AVGO') });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.notes).toContain('narrowed:pick:AVGO:not_supported');
    expect(JSON.stringify(v.proposals)).not.toMatch(/AVGO|Broadcom/);
    expect(v.reply).toBe(`Nvidia has the clearer sourced link. ${narrowedLineOf('AVGO', NAMES)}`);
  });
  it('only unsupported names: dropped, the card unchanged, and the reply says the pick did not reach the card', () => {
    const v = validate({ reply: 'Nvidia has the clearer sourced link.', pick: pick('AVGO, INTC') });
    expect(v.proposals.pick).toBeNull();
    expect(v.notes).toContain('dropped:pick:not_supported');
    expect(v.cardChanged).toBe(false);
    expect(v.reply).toBe(`Nvidia has the clearer sourced link. ${PICK_NOT_LANDED_LINE}`);
  });
  it('a token read by name is the ONE supported company it is; two matches is no company', () => {
    expect(validate({ pick: pick('Nvidia and Advanced Micro Devices') }).proposals.pick.value).toEqual(['NVDA', 'AMD']);
    // "Devices" is a word of both stored names here: never a guess
    const two = validate({ pick: pick('NVDA, Devices') }, { names: { ...NAMES, NVDA: 'NVIDIA Devices Corporation' } });
    expect(two.proposals.pick.value).toEqual(['NVDA']);
    expect(two.notes).toContain('narrowed:pick:#1:not_supported');
  });
  it('the server line names a resolved company by name and symbol; an unresolved token is never repeated', () => {
    expect(narrowedLineOf('UNH', { UNH: 'UnitedHealth Group Incorporated' })).toBe('UnitedHealth Group Incorporated (UNH) is left off the card: its link to this idea is not yet checked against a source.');
    expect(narrowedLineOf('AVGO', {})).toBe('AVGO is left off the card: its link to this idea is not yet checked against a source.');
    expect(PICK_NOT_LANDED_LINE).toBe("This step's pick did not reach the card.");
    const v = validate({ reply: 'Nvidia has the clearer sourced link.', pick: pick('NVDA and Vertiv') });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.reply).toBe('Nvidia has the clearer sourced link.');
  });
});

describe('change 1 — a reply never keeps recommending a company the server refused', () => {
  it('narrowed: the sentence naming the company left off goes (by its name), the rest stays, then the narrowed line', () => {
    const v = validate({ reply: 'Nvidia and Broadcom both sell accelerators. Nvidia has the clearer link.', pick: pick('NVDA, AVGO') });
    expect(v.reply).toBe(`Nvidia has the clearer link. ${narrowedLineOf('AVGO', NAMES)}`);
    expect(v.notes).toContain('reply_sentence_removed:refused_company');
  });
  it('dropped: a pick dropped whole refuses every company it names — by symbol, as written, and by name', () => {
    const v = validate({ reply: 'Broadcom has a link. INTC may too. Nothing else is sourced yet.', pick: pick('AVGO, Intel') });
    expect(v.reply).toBe(`Nothing else is sourced yet. ${PICK_NOT_LANDED_LINE}`);
  });
  it('a refused SO never removes a sentence that says "so": a ticker-shaped form is matched only as written', () => {
    const v = validate({ reply: 'Nvidia has the link, so I would build on it. SO sells power to the sites.', pick: pick('NVDA, SO') });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.reply).toBe(`Nvidia has the link, so I would build on it. ${narrowedLineOf('SO', NAMES)}`);
  });
  it('every sentence names the refused pick: nothing is left, so the plain line stands', () => {
    const v = validate({ reply: 'Broadcom is the one to build on.', pick: pick('AVGO') });
    expect(v.notes).toContain('reply_replaced:refused_company');
    expect(v.reply).toBe('This step added 0 findings. The card did not change.');
  });
  it('the whole stays within the reply limit (600): the last kept sentences go first, the server lines stay', () => {
    const said = 'Nvidia has the clearest sourced link to the accelerator build-out this step read. Its supply deals are on the record. The others named here still need a source.';
    const v = validate({ reply: said, pick: pick('NVDA, AVGO, INTC, QCOM, TXN') });
    const lines = ['AVGO', 'INTC', 'QCOM', 'TXN'].map((s) => narrowedLineOf(s, NAMES)).join(' ');
    expect(v.reply.length).toBeLessThanOrEqual(600);
    expect(v.reply.endsWith(lines)).toBe(true);
    expect(v.reply.startsWith('Nvidia has the clearest sourced link')).toBe(true);
  });
});

describe('B3 — a research goal\'s pick reason', () => {
  it('an unsupported number costs the reason only: the pick lands with no reason', () => {
    const v = validate({ pick: pick('NVDA', 'It sells 61% of accelerators.') });
    expect(v.proposals.pick).toMatchObject({ value: ['NVDA'], reason: '' });
    expect(v.notes).toContain('dropped:pick.reason:unsupported_number');
  });
  it('a stray word in the reason still drops the pick (A1: a builder line is unchanged)', () => {
    const v = validate({ pick: pick('NVDA', 'TSM makes its chips.') });
    expect(v.proposals.pick).toBeNull();
    expect(v.notes).toContain('dropped:pick:stray_ticker');
  });
});

describe('B4 — a segment pick', () => {
  const map = [{ label: 'GPUs', line: 'chips for data centers', findingIds: [] }, { label: 'Power gear', line: 'switchgear and cooling', findingIds: [] }];
  it.each([['gpus'], ['GPUs.'], [' GPUs ']])('the pick goal: "%s" lands as the one label it is', (value) => {
    const v = validate({ pick: pick(value, 'Chips carry the most sourced orders.') }, { goal: 'pick', part: 'segment', card: cardOf({ segment: 'unset', map }) });
    expect(v.proposals.pick).toMatchObject({ part: 'segment', value: 'GPUs' });
  });
  it('a map turn: a pick differing from its label only in case lands', () => {
    const v = validate({
      findings: [coverage('t1', 'Data centers order accelerators and power gear.')],
      segments: [{ label: 'GPUs', line: 'chips for data centers', refs: ['t1'] }, { label: 'Power gear', line: 'switchgear and cooling', refs: ['t1'] }],
      pick: pick('gpus', 'Chips carry the most sourced orders.'),
    }, { goal: 'map_segments', card: cardOf({ segment: 'unset' }) });
    expect(v.proposals.pick).toMatchObject({ part: 'segment', value: 'GPUs' });
  });
  it('two labels with the same words is no choice; a segment dropped from the map stays dropped', () => {
    const twin = [{ label: 'GPUs', line: 'chips', findingIds: [] }, { label: 'GPUs!', line: 'more chips', findingIds: [] }, { label: 'Power', line: 'gear', findingIds: [] }];
    const v = validate({ reply: 'Chips lead.', segments: [], pick: pick('gpus', 'Chips lead.') }, { goal: 'map_segments', card: cardOf({ segment: 'unset', map: twin }) });
    expect(v.notes).toContain('dropped:pick:not_a_choice');
    const dropped = validate({
      findings: [coverage('t1', 'Data centers order accelerators and power gear.')],
      segments: [{ label: 'GPUs', line: 'chips', refs: ['t1'] }, { label: 'Cooling', line: 'liquid cooling', refs: ['t1'] }, { label: 'Power', line: 'TSM sells power gear.', refs: ['t1'] }],
      pick: pick('power', 'Power gear is the bottleneck.'),
    }, { goal: 'map_segments', card: cardOf({ segment: 'unset' }) });
    expect(dropped.notes).toEqual(expect.arrayContaining(['dropped:segment:2:stray_ticker', 'dropped:pick:not_a_choice']));
  });
});

describe('A1 in the builder — a dropped finding\'s citations fall away; refs map through the tempIds (research is kept)', () => {
  it('an inference, a company and a segment that cite a dropped finding each survive without it; the next finding\'s id is its own', () => {
    const v = validate({
      findings: [
        coverage('t1', TSM_FACT),
        coverage('t2', 'Data centers order accelerators and power gear.'),
        coverage('t3', 'Builders may order more gear next year.', { kind: 'inference', support: { kind: 'inference', from: ['t1', 't2'], reason: null } }),
      ],
      companies: [{ companyName: 'Vertiv', symbolCandidate: null, role: 'Supplier', relationshipRef: 't1', openRef: null, claim: null }],
      segments: [{ label: 'GPUs', line: 'chips for data centers', refs: ['t1', 't2'] }, { label: 'Power gear', line: 'switchgear and cooling', refs: ['t1'] }],
    }, { goal: 'map_segments', card: cardOf({ segment: 'unset' }) });
    expect(v.ok).toBe(true);
    expect(v.notes).toContain('dropped:finding:t1:stray_ticker');
    const [t2, t3] = v.findings;
    expect(t3).toMatchObject({ kind: 'inference' });
    expect(v.proposals.map).toEqual([
      { label: 'GPUs', line: 'chips for data centers', findingIds: [t2.findingId] },
      { label: 'Power gear', line: 'switchgear and cooling', findingIds: [] }, // reading 3: with none left, uncited
    ]);
  });
  it('every finding dropped while a pick lands from earlier support: the reply stands', () => {
    const v = validate({ findings: [coverage('t1', TSM_FACT)], reply: 'Nvidia stays the clearest sourced link.', pick: pick('NVDA') });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.notes).not.toContain('reply_replaced:all_findings_dropped');
    expect(v.reply).toBe('Nvidia stays the clearest sourced link.');
  });
  it('every finding dropped and nothing landed: the plain line', () => {
    const v = validate({ findings: [coverage('t1', TSM_FACT)], reply: 'Broadcom may fit.', pick: pick('AVGO') });
    expect(v.notes).toContain('reply_replaced:all_findings_dropped');
    expect(v.reply).toBe('This step added 0 findings. The card did not change.');
  });
});

describe('Q-5 (iii) — at a dead end, a sentence naming a listed company goes, then the dead-end line', () => {
  it('the honest sentence stays; the one naming NVDA goes; the dead-end line is added', () => {
    const v = validate({ reply: 'Nothing retrieved ties a listed company to this segment. NVDA might fit later.' }, { record: vrec([]) });
    expect(v.reply).toBe(`Nothing retrieved ties a listed company to this segment. ${DEAD_END_LINE}`);
    expect(v.notes).toContain('reply_sentence_removed:dead_end');
  });
  it('an honest dead-end reply stands whole, with no line added (as before)', () => {
    const v = validate({ reply: 'No listed company has a sourced connection to this segment.' }, { record: vrec([]) });
    expect(v.reply).toBe('No listed company has a sourced connection to this segment.');
  });
});
