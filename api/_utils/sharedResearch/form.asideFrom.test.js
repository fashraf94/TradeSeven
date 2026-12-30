// api/_utils/sharedResearch/form.asideFrom.test.js
//
// A DIRECTION THAT LEAVES COMPANIES OUT, ON THE FORM (form.js passOneOf for `area`; formPrompt.js formFocusOf;
// directionPlans/fanOut.js and named.js as they read the form; the plan thread's page of 29 Dec 2026).
//   - a company the player's sentence left out is never a candidate and is always filed `named_by_player`, whichever
//     way the area answer brings it: as a candidate (marked as losing too), as one of the area's companies, or as a
//     context name, by its symbol or by its name alone; so is its other share class; the other companies stay;
//   - the search texts of such a direction carry the sentence without the phrase, while the message the model reads
//     keeps the player's own sentence;
//   - the forms of the second and third plan carry the route's new field too;
//   - a form whose route has no such field runs as before (the control beside each row).
// Every sentence and every answer here is made up.

import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { FINDING_ID_PREFIX } from '../researchRecords/model.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import {
  openingFormOf, readFormInput, formStepKindOf, awaitingReadOf, formReadOf, checkFormTurn, settleFormStep, chooseIn, formViewOf, companiesNamedBy, DIRECTION_NAMED_BY_PLAYER,
} from './form.js';
import { formRouteOf } from './formRoute.js';
import { renderFormUser, formFocusOf } from './formPrompt.js';
import { fanOutOf } from '../directionPlans/fanOut.js';
import { areaFoundIn, NAMED_REASONS } from '../directionPlans/named.js';
import { newRunOf } from '../directionPlans/run.js';
import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';

const NOW = '2026-12-29T15:00:05.000Z';
const READ_AT = '2026-12-29T15:00:00.000Z';
const TODAY = '2026-12-29';
const mint = () => `${FINDING_ID_PREFIX}${randomUUID()}`;
const names = { ...GAME_COMPANY_NAMES };
const url = (n) => `https://news${n}.example.com/story-${n}`;
const item = (index) => ({ index, url: url(index), host: `news${index}.example.com`, title: `Story ${index}`, highlights: [`Highlight ${index}`], publishedDate: '2026-12-01T00:00:00.000Z' });
const ITEMS = [1, 2, 3, 4].map(item);
function ctxOf({ form, observation, universe = gameUniverse }) {
  return {
    form, observation, record: { findings: [] }, items: ITEMS, readAt: READ_AT, session: { exchanges: [] },
    partnerExchangeId: randomUUID(), nowIso: NOW, todayEt: TODAY, mintFindingId: mint, universe, names, partnerName: null,
  };
}
const step = (over = {}) => ({ stepId: randomUUID(), pass: 1, kind: 'area', searched: true, calls: 1, costUsd: 0.03, elapsedMs: 9000, at: NOW, ...over });
const byId = (findings) => new Map(findings.map((f) => [f.findingId, f]));
const contextOf = (form, s) => form.context.find((c) => c.symbol === s || c.name === s);
const read = (reading, extra = {}) => ({ ok: true, output: { reading, area: null, company: null, noneKind: null, plain: 'How I read it.', ...extra } });
const sentenceOf = (text, universe) => awaitingReadOf(openingFormOf({ text, input: readFormInput(text, { universe }), universe, names, nowIso: NOW }));
/** A sentence form, read as a direction: the route block as formRouteOf decides it. */
const directionOf = (text, area, universe = gameUniverse) => formReadOf(sentenceOf(text, universe), {
  ...formRouteOf({ sentence: text, turn: read('direction', { area }), universe }), stepId: randomUUID(), calls: 1, costUsd: 0.002, elapsedMs: 800, at: NOW,
}, { names, nowIso: NOW });
/** The control: the same form with the route's new field taken off, so it runs as a direction did before this build. */
const asBefore = (form) => { const { asideFrom: _new, ...route } = form.route; return { ...form, route }; };
const areaOut = (over = {}) => ({ findings: [], sellers: [], candidates: [], context: [], plain: 'Several companies sell chips.', ...over });
const runArea = (form, observation, out, universe = gameUniverse) => checkFormTurn('area', out, ctxOf({ form, observation, universe }));
const settled = (r) => settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });

const FOUNDERS = 'give me other semi stocks aside from NVDA, AVGO, and AMD';
const REST = 'give me other semi stocks';
const link = (tempId, n, symbol, company, fact) => ({ tempId, kind: 'relationship', fact, symbol, company, item: n, date: null });
const proposal = (name, symbol, sells, linkId, ifRight = 'gains') => ({ name, symbol, role: 'Product owner', sells, ifRight, link: linkId });
const LINKS = [
  link('t1', 1, 'INTC', 'Intel', 'Intel sells processors to the makers of computers and servers.'),
  link('t2', 2, 'QCOM', 'Qualcomm', 'Qualcomm sells modem chips to phone makers.'),
  link('t3', 3, 'AMD', 'AMD', 'AMD sells processors to the makers of servers.'),
  link('t4', 4, 'MU', 'Micron', 'Micron sells memory chips to the makers of servers.'),
];
const INTEL = proposal('Intel', 'INTC', 'Intel sells processors that computer makers pay for.', 't1');
const QUALCOMM = proposal('Qualcomm', 'QCOM', 'Qualcomm sells modem chips that phone makers pay for.', 't2');
const AMD = proposal('AMD', 'AMD', 'AMD sells processors that server makers pay for.', 't3');
const MICRON = proposal('Micron', 'MU', 'Micron sells memory chips that server makers pay for.', 't4');
/**
 * The made-up area answer for the founder's sentence: AMD as a candidate, marked as losing; Nvidia as one of the area's
 * companies; Broadcom as a context name, by its name alone. Intel and Qualcomm are right candidates, Texas Instruments
 * is one of the area's companies that was not proposed, Microsoft a context name that is not one of them.
 */
const FOUNDERS_AREA = areaOut({
  findings: LINKS,
  sellers: [{ name: 'Nvidia', symbol: 'NVDA' }, { name: 'Intel', symbol: 'INTC' }, { name: 'Qualcomm', symbol: 'QCOM' }, { name: 'Texas Instruments', symbol: 'TXN' }],
  candidates: [INTEL, { ...AMD, ifRight: 'loses' }, QUALCOMM],
  context: [{ name: 'Broadcom', symbol: null, why: 'Broadcom sells custom chips.' }, { name: 'Microsoft', symbol: 'MSFT', why: 'Microsoft buys chips for its data centers.' }],
});
const LISTS = [['the game list', gameUniverse], ['the research list', RESEARCH_SESSION_UNIVERSE]];

describe.each(LISTS)('the founder\'s sentence, its first look (%s)', (_list, universe) => {
  const form = directionOf(FOUNDERS, 'semiconductor stocks', universe);
  const r = runArea(form, FOUNDERS, FOUNDERS_AREA, universe);

  it('the form is a direction with the three companies set aside', () => {
    expect(form.route).toMatchObject({ kind: 'direction', area: 'semiconductor stocks', asideFrom: { rest: REST } });
    expect(form.route.asideFrom.companies.map((c) => c.symbol)).toEqual(['NVDA', 'AVGO', 'AMD']);
    expect(formStepKindOf(form)).toBe('area');
  });
  it('none of the three is a candidate; the other right companies stay, in the answer\'s order', () => {
    expect(r.ok).toBe(true);
    expect(r.form.candidates.map((c) => [c.symbol, c.linkFound, c.support])).toEqual([['INTC', 'area_step', 'this_step'], ['QCOM', 'area_step', 'this_step']]);
    expect(r.form.pending).toEqual([]);
    expect([r.form.next, r.form.blocked]).toEqual(['choose', null]);
  });
  it('all three are filed as named by the player: the candidate marked as losing, the area\'s company, the context name by its name alone', () => {
    expect(contextOf(r.form, 'AMD')).toMatchObject({ symbol: 'AMD', reason: 'named_by_player', why: DIRECTION_NAMED_BY_PLAYER, ifRight: 'loses' });
    expect(contextOf(r.form, 'NVDA')).toMatchObject({ symbol: 'NVDA', reason: 'named_by_player', why: DIRECTION_NAMED_BY_PLAYER });
    expect(contextOf(r.form, 'AVGO')).toMatchObject({ symbol: 'AVGO', reason: 'named_by_player', why: DIRECTION_NAMED_BY_PLAYER });
    expect(r.form.context.filter((c) => ['AMD', 'NVDA', 'AVGO'].includes(c.symbol)).map((c) => c.reason)).toEqual(['named_by_player', 'named_by_player', 'named_by_player']);
    expect(r.notes.filter((n) => n.code === 'context:named_by_player')).toHaveLength(3);
    // no reason of theirs is one a run with no plan offers a company for
    expect(NAMED_REASONS).not.toContain('named_by_player');
  });
  it('the other names keep the reasons they had: the area\'s company that was not proposed, the name that is not one of them', () => {
    expect(contextOf(r.form, 'TXN')).toMatchObject({ reason: 'area_not_proposed' });
    expect(contextOf(r.form, 'MSFT')).toMatchObject({ reason: 'area_not_seller' });
    expect(r.form.context.map((c) => c.symbol).sort()).toEqual(['AMD', 'AVGO', 'MSFT', 'NVDA', 'TXN']);
    // the list of the area's companies is stored as the answer wrote it
    expect(r.form.areaSellers.map((c) => c.symbol)).toEqual(['NVDA', 'INTC', 'QCOM', 'TXN']);
  });
  it('the control, the same answer on a form with no such field: losing, one of the area\'s companies, not one of them', () => {
    const c = runArea(asBefore(form), FOUNDERS, FOUNDERS_AREA, universe);
    expect(c.form.candidates.map((x) => x.symbol)).toEqual(['INTC', 'QCOM']);
    expect(contextOf(c.form, 'AMD')).toMatchObject({ reason: 'loses' });
    expect(contextOf(c.form, 'NVDA')).toMatchObject({ reason: 'area_not_proposed' });
    expect(contextOf(c.form, 'AVGO')).toMatchObject({ reason: 'area_not_seller' });
  });
  it('a run that came to no plan never offers a company left out for a tap; the control offers it', () => {
    const session = (f) => ({ form: f, userId: 'u1', universe: universe === gameUniverse ? undefined : 'research' });
    expect(areaFoundIn(session(r.form))).toEqual(['TXN']);
    expect(areaFoundIn(session(runArea(asBefore(form), FOUNDERS, FOUNDERS_AREA, universe).form))).toEqual(['NVDA', 'TXN']);
  });
  it('the player may still pick one, as any context name on the list: the pick is the player\'s own', () => {
    const chosen = chooseIn(settled(r), { symbol: 'NVDA' }, { universe, names });
    expect(chosen.form.choice).toMatchObject({ symbol: 'NVDA', by: 'player', fromContext: true });
  });
  it('what a player is sent of the form holds the route block as stored, but for the model\'s own line', () => {
    expect(formViewOf(r.form).route.asideFrom).toEqual(r.form.route.asideFrom);
  });
});

describe('each way the answer can bring a company left out, alone', () => {
  const form = directionOf(FOUNDERS, 'semiconductor stocks');
  const filed = (out, symbol, f = form) => contextOf(runArea(f, FOUNDERS, out).form, symbol)?.reason;
  const candidates = (out, f = form) => { const r = runArea(f, FOUNDERS, out); return [...r.form.candidates, ...r.form.pending].map((c) => c.symbol); };

  it.each([
    ['a candidate that gains, with a link that holds', areaOut({ findings: LINKS, candidates: [AMD] }), 'named_by_player'],
    ['a candidate marked as losing', areaOut({ findings: LINKS, candidates: [{ ...AMD, ifRight: 'loses' }] }), 'loses'],
    ['a candidate with no mark', areaOut({ findings: LINKS, candidates: [{ ...AMD, ifRight: null }] }), 'loses'],
    ['a candidate with no link yet', areaOut({ candidates: [{ ...AMD, link: null }] }), 'named_by_player'],
    ['a candidate by its name alone', areaOut({ findings: LINKS, candidates: [{ ...AMD, name: 'Advanced Micro Devices', symbol: null }] }), 'named_by_player'],
    ['a candidate in a role that is no candidate\'s', areaOut({ findings: LINKS, candidates: [{ ...AMD, role: 'Customer' }] }), 'named_by_player'],
    ['one of the area\'s companies', areaOut({ sellers: [{ name: 'AMD', symbol: 'AMD' }] }), 'area_not_proposed'],
    ['one of the area\'s companies, by its name alone', areaOut({ sellers: [{ name: 'Advanced Micro Devices', symbol: null }] }), 'area_not_proposed'],
    ['a context name', areaOut({ context: [{ name: 'AMD', symbol: 'AMD', why: 'AMD sells processors.' }] }), 'area_not_seller'],
    ['a context name, by its name alone', areaOut({ context: [{ name: 'Advanced Micro Devices', symbol: null, why: 'AMD sells processors.' }] }), 'area_not_seller'],
    ['a context name that is one of the area\'s companies too', areaOut({ sellers: [{ name: 'AMD', symbol: 'AMD' }], context: [{ name: 'AMD', symbol: 'AMD', why: 'AMD sells processors.' }] }), 'area_not_proposed'],
  ])('%s: filed as named by the player, never a candidate (the control files it as it did)', (_way, out, before) => {
    expect(filed(out, 'AMD')).toBe('named_by_player');
    expect(candidates(out)).not.toContain('AMD');
    expect(filed(out, 'AMD', asBefore(form))).toBe(before);
  });
  it('a candidate with no link yet never waits for the link step: only the others do', () => {
    const r = runArea(form, FOUNDERS, areaOut({ candidates: [{ ...AMD, link: null }, { ...INTEL, link: null }] }));
    expect(r.form.pending.map((p) => [p.symbol, p.reason])).toEqual([['INTC', 'link_missing']]);
    expect(contextOf(r.form, 'AMD')).toMatchObject({ reason: 'named_by_player' });
    expect(r.form.next).toBe('step');
    // the link step after it: an entry for the company left out changes nothing
    const after = settled(r);
    expect(formStepKindOf(after)).toBe('link');
    const linked = checkFormTurn('link', {
      findings: [link('t1', 1, 'INTC', 'Intel', 'Intel sells processors to the makers of computers and servers.'), link('t3', 3, 'AMD', 'AMD', 'AMD sells processors to the makers of servers.')],
      links: [{ name: 'Intel', symbol: 'INTC', sells: 'Intel sells processors that computer makers pay for.', ifRight: 'gains', link: 't1' }, { name: 'AMD', symbol: 'AMD', sells: 'AMD sells processors.', ifRight: 'gains', link: 't3' }],
      plain: 'Intel has a link.',
    }, ctxOf({ form: after, observation: FOUNDERS }));
    expect(linked.form.candidates.map((c) => c.symbol)).toEqual(['INTC']);
    expect(contextOf(linked.form, 'AMD')).toMatchObject({ reason: 'named_by_player' });
  });
  it('every company the area found was left out: none is a candidate, each is there to pick, and nothing says none was found', () => {
    const r = runArea(form, FOUNDERS, areaOut({ findings: LINKS, sellers: [{ name: 'Nvidia', symbol: 'NVDA' }, { name: 'AMD', symbol: 'AMD' }], candidates: [AMD] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.context.map((c) => [c.symbol, c.reason])).toEqual([['AMD', 'named_by_player'], ['NVDA', 'named_by_player']]);
    expect([r.form.next, r.form.blocked]).toEqual(['choose', null]);
  });
  it('a company that is not left out is filed as before, with the field on the route or without it', () => {
    const out = areaOut({ findings: LINKS, sellers: [{ name: 'Texas Instruments', symbol: 'TXN' }], candidates: [INTEL, { ...MICRON, ifRight: 'loses' }], context: [{ name: 'Microsoft', symbol: 'MSFT', why: 'It buys chips.' }] });
    const strip = (f) => JSON.stringify({ ...f, route: null, updatedAt: null, candidates: f.candidates.map((c) => ({ ...c, findingId: null, linkFindingId: null })) });
    expect(strip(runArea(form, FOUNDERS, out).form)).toBe(strip(runArea(asBefore(form), FOUNDERS, out).form));
  });
});

// Review round 1 (ASD1-11): the answer brings a company left out under a written name its own lookup gives no symbol.
describe.each(LISTS)('a company left out, brought under a written name with no symbol (%s)', (_list, universe) => {
  const WIDE = 'stocks other than NVDA, AVGO, AMD, Google and Johnson & Johnson';
  const form = directionOf(WIDE, 'large companies', universe);
  const base = { findings: LINKS, sellers: [{ name: 'Intel', symbol: 'INTC' }], candidates: [INTEL] };
  /** The same name brought each way the answer can bring it. */
  const ways = (name, symbol = null) => ({
    'a candidate': areaOut({ ...base, candidates: [INTEL, { name, symbol, role: 'Product owner', sells: `${name} sells chips.`, ifRight: 'gains', link: null }] }),
    'one of the area\'s companies': areaOut({ ...base, sellers: [...base.sellers, { name, symbol }] }),
    'a context name': areaOut({ ...base, context: [{ name, symbol, why: `${name} sells chips.` }] }),
  });
  const strip = (f) => JSON.stringify({ ...f, route: null, updatedAt: null, candidates: f.candidates.map((c) => ({ ...c, findingId: null, linkFindingId: null })) });

  it('the sentence left five companies out, and one other share class', () => {
    expect(form.route.asideFrom.companies.map((c) => c.symbol)).toEqual(['NVDA', 'AVGO', 'AMD', 'GOOGL', 'JNJ']);
    expect(form.route.asideFrom.classes.map((c) => c.symbol)).toEqual(['GOOG']);
  });
  it.each([
    ['AMD Inc', null, 'AMD'], ['AMD Inc', 'AMD', 'AMD'], ['AMD Corporation', null, 'AMD'], ['Advanced Micro Devices (AMD)', null, 'AMD'], ['Nvidia Corporation (NVDA)', null, 'NVDA'], ['Nvidia (NVDA)', null, 'NVDA'],
    ['Broadcom Inc. (AVGO)', null, 'AVGO'], ['Alphabet (Google)', null, 'GOOGL'], ['Alphabet Class A', null, 'GOOGL'], ['Johnson & Johnson (J&J)', null, 'JNJ'],
  ])('"%s" (symbol given: %s) is %s, filed as named by the player whichever way it comes, and never a candidate', (name, symbol, as) => {
    for (const [way, out] of Object.entries(ways(name, symbol))) {
      const r = runArea(form, WIDE, out, universe);
      expect(r.form.candidates.map((c) => c.symbol), way).toEqual(['INTC']);
      expect(r.form.context.map((c) => [c.symbol, c.name, c.reason, c.why]), way).toEqual([[as, names[as], 'named_by_player', DIRECTION_NAMED_BY_PLAYER]]);
    }
  });
  it('the control, the same name on a form with no such field: off the list, or not filed, as it was', () => {
    const before = Object.fromEntries(Object.entries(ways('Nvidia Corporation (NVDA)')).map(([way, out]) => [way, runArea(asBefore(form), WIDE, out, universe).form.context.map((c) => [c.symbol, c.reason])]));
    expect(before).toEqual({ 'a candidate': [[null, 'off_list']], 'one of the area\'s companies': [], 'a context name': [[null, 'off_list']] });
  });
  it.each(['Nvidia and Intel', 'Schneider Electric', 'Intel Corporation (INTC)', 'Nvidia (INTC)'])('"%s" reads a company that was not left out, or none: filed as before, with the field or without it', (name) => {
    for (const [way, out] of Object.entries(ways(name))) expect(strip(runArea(form, WIDE, out, universe).form), way).toBe(strip(runArea(asBefore(form), WIDE, out, universe).form));
  });
  // Review round 2 (ASD2-1): a name that only describes itself by a company left out is not that company
  it.each([
    'Foxconn (Nvidia supplier)', 'Samsung (Nvidia supplier)', 'TSMC (Nvidia foundry)', 'Waymo (Google)', 'Mellanox, part of Nvidia', 'OpenAI partner AMD', 'Nvidia rivals', 'Nvidia\'s suppliers', 'the Nvidia ecosystem',
    'Google Cloud', 'AMD and Nvidia', 'Nvidia or AMD', 'Foxconn (NVDA)', 'Nvidia supplier (Foxconn)', 'AMD rivals Inc', 'Mellanox (now Nvidia), Inc.',
  ])('"%s" only describes itself by a company left out, or names two: it is not that company, and is filed as before', (name) => {
    expect(companiesNamedBy(name, { universe }).some((n) => form.route.asideFrom.companies.some((c) => c.symbol === n.symbol)), 'the list\'s reader reads a company left out there').toBe(true);
    for (const [way, out] of Object.entries(ways(name))) {
      const r = runArea(form, WIDE, out, universe);
      expect(strip(r.form), way).toBe(strip(runArea(asBefore(form), WIDE, out, universe).form));
      // no entry is one of the companies left out: nothing was filed under their names
      expect(r.form.context.filter((c) => c.symbol !== null).map((c) => c.symbol), way).toEqual([]);
    }
  });
  it('two names that describe themselves by one company left out keep their own entries and their own lines', () => {
    const out = areaOut({ ...base, sellers: [...base.sellers, { name: 'Foxconn (Nvidia partner)', symbol: null }], context: [{ name: 'Samsung (Nvidia supplier)', symbol: null, why: 'Samsung sells memory chips.' }, { name: 'SK Hynix (Nvidia supplier)', symbol: null, why: 'SK Hynix sells high bandwidth memory.' }] });
    const r = runArea(form, WIDE, out, universe);
    expect(r.form.context.map((c) => [c.symbol, c.name, c.reason, c.line])).toEqual([
      [null, 'Samsung (Nvidia supplier)', 'off_list', 'Samsung sells memory chips.'], [null, 'SK Hynix (Nvidia supplier)', 'off_list', 'SK Hynix sells high bandwidth memory.'],
    ]);
    expect(strip(r.form)).toBe(strip(runArea(asBefore(form), WIDE, out, universe).form));
  });
  it.each([['Google (Alphabet)', 'GOOGL'], ['AMD Inc (chips)', 'AMD'], ['AMD, Inc.', 'AMD'], ['NVDA Corp', 'NVDA'], ['Nvidia (the chip maker)', 'NVDA'], ['Broadcom (AVGO, chips)', 'AVGO']])(
    '"%s" is the company left out, by the name outside its brackets: set aside as %s', (name, as) => {
      for (const [way, out] of Object.entries(ways(name))) {
        expect(runArea(form, WIDE, out, universe).form.context.map((c) => [c.symbol, c.reason]), way).toEqual([[as, 'named_by_player']]);
      }
    });
  it('"Meta Materials" is not Meta Platforms, with its symbol in brackets or without: the identity test companyOf uses decides', () => {
    const OBS = 'social media stocks other than Meta';
    const meta = directionOf(OBS, 'social media companies', universe);
    expect(meta.route.asideFrom.companies.map((c) => c.symbol)).toEqual(['META']);
    for (const name of ['Meta Materials', 'Meta Materials (META)', 'Meta rivals']) {
      expect(companiesNamedBy(name, { universe }).map((n) => n.symbol), name).toEqual(['META']);
      for (const [way, out] of Object.entries(ways(name))) expect(strip(runArea(meta, OBS, out, universe).form), `${name}: ${way}`).toBe(strip(runArea(asBefore(meta), OBS, out, universe).form));
    }
    // the company itself, under a written name its lookup gives no symbol, is set aside
    for (const name of ['Meta Platforms (Facebook)', 'META Inc', 'Meta Platforms, Inc. (META)']) {
      const r = runArea(meta, OBS, ways(name)['a context name'], universe);
      expect(r.form.context.map((c) => [c.symbol, c.reason]), name).toEqual([['META', 'named_by_player']]);
    }
  });
  it('one company brought twice, by its symbol and under a written name, is one entry', () => {
    const r = runArea(form, WIDE, areaOut({ ...base, sellers: [...base.sellers, { name: 'Nvidia', symbol: 'NVDA' }], context: [{ name: 'Nvidia Corporation (NVDA)', symbol: null, why: 'Nvidia sells graphics chips.' }] }), universe);
    expect(r.form.context.map((c) => [c.symbol, c.reason])).toEqual([['NVDA', 'named_by_player']]);
    // the partner's own line about it is kept on that one entry
    expect(r.form.context[0].line).toBe('Nvidia sells graphics chips.');
  });
  it('where the name reads several classes of one company, the entry is the class the sentence named first', () => {
    const r = runArea(form, WIDE, ways('Alphabet (Google)')['a context name'], universe);
    expect(companiesNamedBy('Alphabet (Google)', { universe }).map((n) => n.symbol)).toEqual(['GOOG', 'GOOGL']);
    expect(r.form.context.map((c) => c.symbol)).toEqual(['GOOGL']);
  });
});

// The by-name rule asks companyOf with the session's own list, so a company the game list does not hold is set aside too.
describe('a company on the research list alone, brought under a written name with no symbol', () => {
  const universe = RESEARCH_SESSION_UNIVERSE;
  const OBS = 'metal stocks other than Alcoa';
  const form = directionOf(OBS, 'metal producers', universe);
  const base = { findings: LINKS, sellers: [{ name: 'Intel', symbol: 'INTC' }], candidates: [INTEL] };
  const asContext = (name) => areaOut({ ...base, context: [{ name, symbol: null, why: `${name} makes aluminium.` }] });
  it('the sentence left Alcoa out, which the game list does not hold', () => {
    expect(form.route.asideFrom.companies.map((c) => c.symbol)).toEqual(['AA']);
    expect(gameUniverse.has('AA')).toBe(false);
  });
  it.each(['Alcoa (AA)', 'Alcoa Corp (AA)', 'Alcoa (the aluminium maker)'])('"%s" is Alcoa: named_by_player, where it was off the list before', (name) => {
    expect(runArea(form, OBS, asContext(name), universe).form.context.map((c) => [c.symbol, c.reason])).toEqual([['AA', 'named_by_player']]);
    expect(runArea(asBefore(form), OBS, asContext(name), universe).form.context.map((c) => [c.symbol, c.reason])).toEqual([[null, 'off_list']]);
  });
  it.each(['Alcoa suppliers', 'Arconic (once part of Alcoa)', 'Alcoa spin-off (Arconic)'])('"%s" is not Alcoa: filed as before', (name) => {
    expect(companiesNamedBy(name, { universe }).map((n) => n.symbol)).toEqual(['AA']);
    expect(runArea(form, OBS, asContext(name), universe).form.context.map((c) => [c.symbol, c.name, c.reason])).toEqual([[null, name, 'off_list']]);
  });
});

describe.each(LISTS)('the other share class of a company left out (%s)', (_list, universe) => {
  const OBS = 'ad companies other than Google';
  const form = directionOf(OBS, 'advertising companies', universe);
  const out = areaOut({
    findings: [link('t1', 1, 'GOOG', 'Alphabet', 'Alphabet sells search ads to advertisers.'), link('t2', 2, 'META', 'Meta', 'Meta sells ads on its apps to advertisers.')],
    sellers: [{ name: 'Alphabet', symbol: 'GOOGL' }, { name: 'Meta', symbol: 'META' }],
    candidates: [proposal('Alphabet', 'GOOG', 'Alphabet sells search ads that advertisers pay for.', 't1'), proposal('Meta', 'META', 'Meta sells ads that advertisers pay for.', 't2')],
  });
  it('the route keeps the class the sentence names and its other class', () => {
    expect(form.route.asideFrom).toEqual({ companies: [{ symbol: 'GOOGL', name: 'Alphabet Inc Class A', by: expect.any(String) }], classes: [{ symbol: 'GOOG', name: 'Alphabet Inc Class C' }], rest: 'ad companies' });
    // the sentence itself names one class alone, as before
    expect(form.route.named.map((n) => n.symbol)).toEqual(['GOOGL']);
  });
  it('GOOG is not offered after "other than Google": it is filed as named by the player, and so is GOOGL', () => {
    const r = runArea(form, OBS, out, universe);
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['META']);
    expect(contextOf(r.form, 'GOOG')).toMatchObject({ reason: 'named_by_player', why: DIRECTION_NAMED_BY_PLAYER });
    expect(contextOf(r.form, 'GOOGL')).toMatchObject({ reason: 'named_by_player' });
    expect(areaFoundIn({ form: r.form, userId: 'u1', universe: universe === gameUniverse ? undefined : 'research' })).toEqual([]);
  });
  it('the control, a form with no such field: GOOG is a candidate, as it was', () => {
    const c = runArea(asBefore(form), OBS, out, universe);
    expect(c.form.candidates.map((x) => x.symbol)).toEqual(['GOOG', 'META']);
  });
});

describe('the search text carries the sentence without the phrase; the message the model reads does not change', () => {
  const form = directionOf(FOUNDERS, 'semiconductor stocks');
  const before = asBefore(form);
  const pending = [{ name: 'Intel Corporation', symbol: 'INTC' }];
  const chosen = chooseIn(settled(runArea(form, FOUNDERS, FOUNDERS_AREA)), { agent: true }).form;
  const focus = (kind, f, extra = {}) => formFocusOf({ kind, observation: FOUNDERS, form: f, ...extra });

  it('the area step, the link step and the fill step each search with it', () => {
    expect(focus('area', form)).toBe(`the main listed companies in semiconductor stocks, what they sell and who pays them: ${REST}`);
    expect(focus('link', form, { pending })).toBe(`Intel Corporation: what they sell for this, and who buys it: ${REST}`);
    expect(chosen.choice).toMatchObject({ symbol: 'INTC', by: 'agent' });
    expect(focus('fill', chosen, { open: ['fact'] })).toBe(`${chosen.choice.name} latest results, guidance and news: ${REST}`);
    expect(focus('fill', chosen, { open: ['peers'] })).toBe(`${chosen.choice.name} suppliers, customers and competitors: ${REST}`);
    for (const text of [focus('area', form), focus('link', form, { pending }), focus('fill', chosen, { open: ['fact'] })]) expect(text).not.toMatch(/NVDA|AVGO|AMD|aside/);
  });
  it('the control, a form with no such field: the whole sentence, as before', () => {
    expect(focus('area', before)).toBe(`the main listed companies in semiconductor stocks, what they sell and who pays them: ${FOUNDERS}`);
    expect(focus('link', before, { pending })).toBe(`Intel Corporation: what they sell for this, and who buys it: ${FOUNDERS}`);
    expect(focus('fill', asBefore(chosen), { open: ['fact'] })).toBe(`${chosen.choice.name} latest results, guidance and news: ${FOUNDERS}`);
  });
  it('a form that is no direction never reads the field, were one there; a field that is no text is not used', () => {
    const idea = { ...form, route: { ...form.route, kind: 'idea' } };
    expect(focus('find', idea)).toBe(`who gets paid if this is right, which companies sell it: ${FOUNDERS}`);
    const odd = { ...form, route: { ...form.route, asideFrom: { companies: [], classes: [], rest: null } } };
    expect(focus('area', odd)).toBe(focus('area', before));
    expect(focus('area', { ...form, route: { ...form.route, asideFrom: null } })).toBe(focus('area', before));
  });
  it('the message the model reads holds the player\'s own sentence, the same with the field as without', () => {
    for (const kind of ['area', 'link', 'fill']) {
      const f = kind === 'fill' ? chosen : form;
      const args = { kind, observation: FOUNDERS, form: f, universe: gameUniverse, pending: kind === 'link' ? pending : [], open: kind === 'fill' ? ['fact'] : [] };
      const message = renderFormUser(args);
      expect(message, kind).toContain(FOUNDERS);
      expect(message, kind).toBe(renderFormUser({ ...args, form: asBefore(f) }));
    }
  });
});

describe('the forms of the second and third plan carry the new field too', () => {
  const RUN_ID = '9a8b7c6d-5e4f-4a3b-8c2d-0000000000a1';
  const form = directionOf(FOUNDERS, 'semiconductor stocks');
  const three = areaOut({ ...FOUNDERS_AREA, candidates: [...FOUNDERS_AREA.candidates, MICRON] });
  const first = runArea(form, FOUNDERS, three);
  const atChoice = settled(first);
  const origin = {
    sessionId: RUN_ID, userId: 'u1', shape: FORM_SHAPE, status: 'open', requestId: 'req-1', createdAt: NOW, updatedAt: NOW, stepsUsed: 1, stepBudget: 6, lastStep: null,
    researchWorkId: `rw_${RUN_ID}`, entry: { kind: 'observation', observation: FOUNDERS }, exchanges: [{ who: 'player', kind: 'observation', text: FOUNDERS, at: NOW }],
    form: atChoice, run: newRunOf({ id: RUN_ID, nowIso: NOW }),
  };
  const record = { question: FOUNDERS, findings: first.findings };
  const mintRecord = ({ sessionId, question, findings }) => ({ researchWorkId: `rw_${sessionId}`, question, findings });
  const out = fanOutOf({ origin, record, covered: 3, nowIso: NOW, mint: mintRecord });

  it('three plans open, on the three right companies, none of them a company left out', () => {
    expect(atChoice.candidates.map((c) => c.symbol)).toEqual(['INTC', 'QCOM', 'MU']);
    expect(out.ok).toBe(true);
    expect([out.origin.form.choice.symbol, ...out.siblings.map((s) => s.session.form.choice.symbol)]).toEqual(['INTC', 'QCOM', 'MU']);
  });
  it('each form holds the route block whole, the companies left out and the sentence without the phrase', () => {
    for (const f of [out.origin.form, ...out.siblings.map((s) => s.session.form)]) {
      expect(f.route).toEqual(atChoice.route);
      expect(f.route.asideFrom).toEqual({ companies: form.route.asideFrom.companies, classes: [], rest: REST });
    }
  });
  it('so each plan\'s own steps search with the sentence without the phrase', () => {
    for (const f of [out.origin.form, ...out.siblings.map((s) => s.session.form)]) {
      expect(formStepKindOf(f)).toBe('fill');
      expect(formFocusOf({ kind: 'fill', observation: FOUNDERS, form: f, open: ['fact'] })).toBe(`${f.choice.name} latest results, guidance and news: ${REST}`);
    }
  });
});
