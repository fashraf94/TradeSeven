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
function validate(over, { goal = 'find_names', part = null, card = cardOf(), record = RECORD, names = NAMES, shape = null } = {}) {
  let n = 100;
  return validateBuildTurn({ ...EMPTY, ...over }, {
    record, items: ITEMS, readAt: READ, partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', partnerAt: NOW, nowIso: NOW,
    mintFindingId: () => id(++n), names, partnerName: 'Atlas', card, goal, part, ...(shape ? { shape } : {}),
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
  it('a whole within the reply limit (600) is kept as it is: the partner\'s sentences, then every server line', () => {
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
  it('a direction step asked as map_segments that offers only a segment pick, and it is no label: the reply stays, then the not-landed line (C3)', () => {
    const v = validate({ reply: 'I would stand on the chips.', pick: pick('Memory', 'Closest to the theme.') }, { goal: 'direction', shape: { goal: 'map_segments', part: null }, card: cardOf({ segment: 'unset', map }) });
    expect(v.proposals.pick).toBeNull();
    expect(v.notes).toContain('dropped:pick:not_a_choice');
    expect(v.reply).toBe(`I would stand on the chips. ${PICK_NOT_LANDED_LINE}`);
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

// ── the review's fixes (BUILD_RULES §2 review of beta task 1.1): each row fails under the fault it names ─────────────

describe('review B-1 — a company the pick leaves off is on no part of the card', () => {
  it('a narrowed pick\'s own reason was written for every name ("Nvidia and Broadcom…"): the pick lands without it', () => {
    const v = validate({ reply: 'Nvidia has the link.', pick: pick('NVDA, AVGO', 'Nvidia and Broadcom both sell accelerators.') });
    expect(v.proposals.pick).toMatchObject({ value: ['NVDA'], reason: '' });
    expect(v.notes).toContain('dropped:pick.reason:narrowed');
    expect(JSON.stringify(v.proposals)).not.toMatch(/Broadcom|AVGO/);
  });
  it('a pick that lands whole keeps its reason (only a narrowed one loses it)', () => {
    const v = validate({ pick: pick('NVDA, AMD', 'Nvidia and AMD both sell accelerators.') });
    expect(v.proposals.pick).toMatchObject({ value: ['NVDA', 'AMD'], reason: 'Nvidia and AMD both sell accelerators.' });
  });
  it('the pick goal: a reason naming the company left off, or resting on a finding about it, goes; the others stay', () => {
    const record = vrec([...RECORD.findings, vf(7, 'earnings_fact', 'AVGO', 'Broadcom sold custom chips.')]);
    const out = {
      value: 'NVDA, AVGO', reason: 'Both sell accelerators.',
      reasons: [{ text: 'Nvidia sells accelerators.', refs: [id(1)] }, { text: 'Broadcom also sells custom chips.', refs: [id(1)] }, { text: 'Custom chips sell well.', refs: [id(7)] }],
    };
    const v = validate({ pick: out }, { goal: 'pick', part: 'names', record });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.proposals.pick.reasons.map((r) => r.text)).toEqual(['Nvidia sells accelerators.']);
    expect(v.notes).toEqual(expect.arrayContaining(['dropped:pick.reason:1:refused_company', 'dropped:pick.reason:2:refused_company', 'dropped:pick.reason:narrowed']));
    expect(JSON.stringify(v.proposals)).not.toMatch(/Broadcom|AVGO|Both/);
  });
});

describe('review B-3 and E-1 — a refused company is found under the names it goes by', () => {
  it('by the answer\'s own entry for its candidate, as written ("Taiwan Semiconductor" for TSM, a symbol on no list here)', () => {
    const v = validate({
      reply: 'Nvidia has the clearer link. Taiwan Semiconductor makes the chips, so it belongs too.',
      companies: [{ companyName: 'Taiwan Semiconductor', symbolCandidate: 'TSM', role: 'Supplier', relationshipRef: null, openRef: null, claim: null }],
      pick: pick('NVDA, TSM'),
    });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.reply).toBe('Nvidia has the clearer link.');
  });
  it('a class-share symbol written with a dot ("BRK.B" for BRK-B)', () => {
    const v = validate({ reply: 'Nvidia has the link. BRK.B also fits.', pick: pick('NVDA, BRK-B') }, { names: { ...NAMES, 'BRK-B': 'Berkshire Hathaway Inc' } });
    expect(v.reply).toBe(`Nvidia has the link. ${narrowedLineOf('BRK-B', { 'BRK-B': 'Berkshire Hathaway Inc' })}`);
  });
  it('a game name with a share-class tail: "General Motors" goes, a sentence about "the stock" stays (E-1)', () => {
    const names = { ...NAMES, GM: 'General Motors Company Common Stock' };
    const v = validate({ reply: 'Nvidia fits. General Motors buys the chips too. The stock has run hard this year.', pick: pick('NVDA, GM') }, { names });
    expect(v.reply).toBe(`Nvidia fits. The stock has run hard this year. ${narrowedLineOf('GM', names)}`);
  });
  it('on a research session, the session\'s own everyday name: "Google" for GOOGL, "TSMC" for TSM', async () => {
    const { RESEARCH_SESSION_UNIVERSE: universe } = await import('./sessionUniverse.js');
    const at = (reply, value) => validateBuildTurn({ ...EMPTY, reply, pick: pick(value) }, {
      record: RECORD, items: ITEMS, readAt: READ, partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d', partnerAt: NOW, nowIso: NOW,
      mintFindingId: (() => { let k = 300; return () => id(++k); })(), names: NAMES, partnerName: 'Atlas', card: cardOf(), goal: 'find_names', universe,
    });
    expect(at('Nvidia has the link. Google buys the chips too.', 'NVDA, GOOGL').reply).not.toContain('Google buys');
    expect(at('Nvidia has the link. TSMC makes them.', 'NVDA, TSM').reply).not.toContain('TSMC makes');
  });
});

describe('review B-5, B-6 and B-9 — the names pick read token by token', () => {
  it('a word in lower case is never read as a symbol: "be" names no Bloom Energy, and no server line is made up', () => {
    const v = validate({ reply: 'Nvidia has the link.', pick: pick('NVDA, be') }, { names: { ...NAMES, BE: 'Bloom Energy Corp', SO: 'Southern Company' } });
    expect(v.proposals.pick.value).toEqual(['NVDA']);
    expect(v.notes).toContain('narrowed:pick:#1:not_supported');
    expect(v.reply).toBe('Nvidia has the link.');
  });
  it('one company written twice ("AVGO, Broadcom") is one note and one line', () => {
    const v = validate({ reply: 'Nvidia has the link.', pick: pick('NVDA, AVGO, Broadcom') });
    expect(v.notes.filter((x) => x.startsWith('narrowed:'))).toEqual(['narrowed:pick:AVGO:not_supported']);
    expect(v.reply).toBe(`Nvidia has the link. ${narrowedLineOf('AVGO', NAMES)}`);
  });
  it('a 10,000-character token is read, never built into a pattern', () => {
    const v = validate({ reply: 'Nvidia has the link.', pick: pick(`NVDA, ${'Q'.repeat(10000)}`) });
    expect(v.ok).toBe(true);
    expect(v.proposals.pick.value).toEqual(['NVDA']);
  });
});

describe('review B-4 and D-1 — the reply never passes 600', () => {
  const names = { ...NAMES, INTC: 'Intel Corporation', QCOM: 'QUALCOMM Incorporated', TXN: 'Texas Instruments Incorporated', MU: 'Micron Technology Inc', AMAT: 'Applied Materials Inc', LRCX: 'Lam Research Corporation', ADI: 'Analog Devices Inc' };
  const first = 'Nvidia has the clearest sourced link to the accelerator build-out that this step read about in the sources.';
  const second = 'Its supply deals with the largest cloud buyers are on the record, and each one is tied to a dated source.';
  const third = 'The rest of this pick still needs a source that ties it to the same build-out.';
  it('over 600: a company\'s line past the first goes first, the last first; the partner\'s sentences stay', () => {
    const said = `${first} ${second} ${third}`;
    const v = validate({ reply: said, pick: pick('NVDA, INTC, QCOM, TXN') }, { names });
    const all = ['INTC', 'QCOM', 'TXN'].map((s) => narrowedLineOf(s, names));
    expect(said.length + 1 + all.join(' ').length).toBeGreaterThan(600); // the fit must run
    expect(v.reply).toBe(`${said} ${all.slice(0, 2).join(' ')}`);
    expect(v.notes).toContain('reply_line_dropped:narrowed:TXN');
  });
  it('lines alone past 600 (eight refused names): within 600, the partner\'s sentence and the first line stay', () => {
    const v = validate({ reply: first, pick: pick('NVDA, AVGO, INTC, QCOM, TXN, MU, AMAT, LRCX, ADI') }, { names });
    expect(v.reply.length).toBeLessThanOrEqual(600);
    expect(v.reply.startsWith(`${first} ${narrowedLineOf('AVGO', names)}`)).toBe(true);
    expect(v.notes.filter((x) => x.startsWith('reply_line_dropped:narrowed:')).length).toBeGreaterThan(0);
  });
  it('over 600 with one narrowed line: the partner\'s sentences go from the end, never its first', () => {
    const long = { ...names, TXN: `Texas Instruments ${'Analog '.repeat(55)}Incorporated` }; // a stored name of 415 characters
    const [a, b, c] = ['Nvidia has the clearer sourced link.', 'Its racks ship first.', 'AMD follows close behind it with accelerators.'];
    const line = narrowedLineOf('TXN', long);
    const v = validate({ reply: `${a} ${b} ${c}`, pick: pick('NVDA, TXN') }, { names: long });
    expect(`${a} ${b} ${c} ${line}`.length).toBeGreaterThan(600); // the fit must run
    expect(`${a} ${b} ${line}`.length).toBeLessThanOrEqual(600); // and one sentence is enough
    expect(v.reply).toBe(`${a} ${b} ${line}`);
    expect(v.notes).toContain('reply_sentence_removed:too_long');
  });
});

describe('review lens D — rows for what no row pinned', () => {
  it('Q-7: a word excused in a finding does not drop the segment line that repeats it', () => {
    const v = validate({
      findings: [coverage('t1', 'A CNBC report says data centers order accelerators and power gear.')],
      segments: [{ label: 'GPUs', line: 'CNBC says chips lead', refs: ['t1'] }, { label: 'Power gear', line: 'switchgear and cooling', refs: ['t1'] }],
    }, { goal: 'map_segments', card: cardOf({ segment: 'unset' }) });
    expect(v.proposals.map.map((m) => m.label)).toEqual(['GPUs', 'Power gear']);
  });
  it('a pick dropped whole for a stray word in its reason refuses its supported name too (change 1: every name it named)', () => {
    const v = validate({ reply: 'Nvidia is the one to build on. Supply is tight.', pick: pick('NVDA', 'TSM makes its chips.') });
    expect(v.notes).toContain('dropped:pick:stray_ticker');
    expect(v.reply).toBe(`Supply is tight. ${PICK_NOT_LANDED_LINE}`);
  });
  it('an unresolved refused token, as the partner wrote it, takes its sentence', () => {
    expect(validate({ reply: 'Nvidia has the link. Vertiv also fits.', pick: pick('NVDA, Vertiv') }).reply).toBe('Nvidia has the link.');
  });
  it('a run of symbols split by a space lands', () => {
    expect(validate({ pick: pick('NVDA AMD') }).proposals.pick.value).toEqual(['NVDA', 'AMD']);
  });
  it('a name tail ("and Company") is no token', () => {
    const v = validate({ reply: 'Nvidia is the company to build on.', pick: pick('NVDA and Company') });
    expect(v.notes.filter((x) => x.startsWith('narrowed:'))).toEqual([]);
    expect(v.reply).toBe('Nvidia is the company to build on.');
  });
  it('B3 reads the record as this turn leaves it: a number held only by this turn\'s own finding keeps the reason', () => {
    const v = validate({ findings: [coverage('t1', 'Nvidia sold 61% of data-center accelerators.')], pick: pick('NVDA', 'It sells 61% of accelerators.') });
    expect(v.proposals.pick.reason).toBe('It sells 61% of accelerators.');
  });
  it('an empty reply and a dropped names pick: the plain line', () => {
    const v = validate({ pick: pick('AVGO') });
    expect(v.notes).toContain('reply_replaced:proposals_dropped');
    expect(v.reply).toBe('This step added 0 findings. The card did not change.');
  });
  it('an empty pick value is the schema\'s "none": no not-landed line', () => {
    expect(validate({ reply: 'Nvidia leads, but I am not picking yet.', pick: pick('', '') }).reply).not.toContain(PICK_NOT_LANDED_LINE);
  });
  it('a refused company the names map lacks is still found by its game-list name', () => {
    const v = validate({ reply: 'Nvidia has the link. Broadcom also sells chips.', pick: pick('NVDA, AVGO') }, { names: { NVDA: 'NVIDIA Corporation', AMD: 'Advanced Micro Devices, Inc.' } });
    expect(v.reply).toBe(`Nvidia has the link. ${narrowedLineOf('AVGO', {})}`);
  });
  it('a refused company by the name this answer gives it ("Avago")', () => {
    const v = validate({ reply: 'Nvidia has the link. Avago also sells chips.', companies: [{ companyName: 'Avago', symbolCandidate: 'AVGO', role: 'Competitor', relationshipRef: null, openRef: null, claim: null }], pick: pick('NVDA, AVGO') });
    expect(v.reply).toBe(`Nvidia has the link. ${narrowedLineOf('AVGO', NAMES)}`);
  });
  it('a reply B1 replaced carries no second "reply_replaced:b1" note', () => {
    const v = validate({ reply: 'Its orders rose 47% last quarter.' }, { goal: 'direction' });
    expect(v.notes.filter((x) => x.startsWith('reply_replaced:'))).toEqual(['reply_replaced:unsupported_number:47']);
  });
});

describe('review E-5 — a pick with more supported names than the card holds', () => {
  it('is dropped for that ("too_many"), never as an unsupported link', () => {
    const record = vrec(['NVDA', 'AMD', 'AVGO', 'INTC', 'QCOM'].map((s, i) => vf(20 + i, 'relationship', s, `Supplier · ${s} sells accelerators.`)));
    const v = validate({ pick: pick('NVDA, AMD, AVGO, INTC, QCOM') }, { record });
    expect(v.proposals.pick).toBeNull();
    expect(v.notes).toContain('dropped:pick:too_many');
    expect(v.notes).not.toContain('dropped:pick:not_supported');
  });
});
