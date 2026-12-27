// api/_utils/ideaPlans/model.test.js
//
// The plan file (beta task 2.1, session 1): the record and its builder (model.js), on forms made by the form's own
// functions (openingFormOf, formRouteOf, formReadOf, chooseIn, settleFormStep), every route and end state:
//   - a complete form of each route makes the plan, the record whole: the five parts, the reserved fields null by name,
//     no undefined anywhere; anything else is refused with its own code, the choice read first;
//   - the builder is pure: the same inputs give the same plan, the inputs are not changed, no clock is read;
//   - the research is frozen: formViewOf(form), copied once, never the same object, never the model's route line;
//   - what we know: the fact, each map peer, each research peer whose finding is on the record with a link and a date
//     (ruling R1: the date is form.js publishedDayOf over searchedUrlsOf, the same date for the same session and finding);
//   - the story keeps the first line and the newest 19 (R2); a stop ends the plan once, and an ended plan stays as it is (R7).

import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  planOf, planRefusalOf, seededKnownOf, storyWith, stoppedPlanOf,
  PLAN_SCHEMA_ID, PLAN_FOLLOW_MAX, PLAN_STORY_MAX, PLAN_RESERVED_FIELDS, PLAN_REFUSAL_LINES, IDEA_PLANS_COLLECTION, IDEA_PLAN_INDEX_COLLECTION,
} from './model.js';
import { PLAN_WORDS_VERSION } from './words.js';
import {
  openingFormOf, readFormInput, awaitingReadOf, formReadOf, chooseIn, settleFormStep, formViewOf, labelOf, searchedUrlsOf, publishedDayOf,
  DIRECTION_NAMED_BY_PLAYER,
} from '../sharedResearch/form.js';
import { formRouteOf } from '../sharedResearch/formRoute.js';
import { peerMapPeersOf } from '../sharedResearch/peerMap.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { GAME_COMPANY_NAMES } from '../sharedResearch/gameCompanyNames.js';
import { buildFinding, FINDING_ID_PREFIX } from '../researchRecords/model.js';
import { FORM_SHAPE, ROLE_SEPARATOR } from '../../../src/constants/sharedResearch.js';

afterEach(() => { vi.useRealTimers(); });

const NOW = '2026-12-11T20:00:00.000Z'; // the form's last step
const TODAY = '2026-12-11'; // a Friday: the fifth session after it, the first check, is Friday 18 Dec
const SAVE = '2026-12-16T19:00:00.000Z'; // the save: Wednesday 16 Dec, 1:00 PM US Central
const UID = 'player-1';
const SESSION_ID = '5d0c3a52-1f7e-4d55-9a37-1c2b3d4e5f60';
const RW = `sr_${SESSION_ID}`;
const names = { ...GAME_COMPANY_NAMES };
const fid = (n) => `${FINDING_ID_PREFIX}00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const url = (n) => `https://news${n}.example.com/story-${n}`;
/** A finding a step stored from its own search `n` (asOf 1 Dec unless given). */
const finding = (n, over = {}) => buildFinding({
  kind: 'coverage', symbol: null, fact: `Story ${n} names the companies.`,
  source: { recordKind: 'retrieval', recordId: url(n), label: `news${n}.example.com · Story ${n}`, url: url(n) },
  at: '2026-12-01T00:00:00.000Z', asOf: '2026-12-01T00:00:00.000Z', status: 'verified', statusReason: null, supersedes: null, ...over,
}, { findingId: fid(n), nowIso: NOW });
/** This session's searches: each item `n` with its own publication date (or none). */
const searchesOf = (items) => [{ who: 'partner', kind: 'step', retrieval: { readAt: NOW, items: items.map(([n, publishedDate]) => ({ index: n, url: url(n), publishedDate })) } }];
const sessionOf = (form, { exchanges = [], userId = UID } = {}) => ({ sessionId: SESSION_ID, userId, researchWorkId: RW, shape: FORM_SHAPE, status: 'open', exchanges, form });
const recordOf = (findings, { userId = UID } = {}) => ({ researchWorkId: RW, userId, findings });
const read = (reading, extra = {}) => ({ ok: true, output: { reading, area: null, company: null, noneKind: null, plain: 'The model\'s own line on the read.', ...extra } });
/** A sentence form, read as the route reads it (the model's line kept on the route block, as the route stores it). */
const readAs = (text, turn) => formReadOf(awaitingReadOf(openingFormOf({ text, input: readFormInput(text, { universe: gameUniverse }), universe: gameUniverse, names, nowIso: NOW })), {
  ...formRouteOf({ sentence: text, turn, universe: gameUniverse }), stepId: 's-read', calls: 1, costUsd: 0.002, elapsedMs: 800, at: NOW,
}, { names, nowIso: NOW });
const peer = (symbol, n, relation = 'competitor') => ({ symbol, name: names[symbol] ?? symbol, relation, why: `${names[symbol] ?? symbol} sells to the same buyers.`, findingId: fid(n) });
/** The fields as checkFormTurn fills them (the fact from finding 1, dated 1 Dec), the form's last step done. */
function filled(form, { peers = [], fact = true } = {}) {
  const f = form.fields;
  return {
    ...form,
    next: 'done',
    fields: {
      question: { ...f.question, state: 'filled', reason: null, text: 'Will the new orders hold up?' },
      fact: fact ? { ...f.fact, state: 'filled', reason: null, text: 'The company reported higher orders.', findingId: fid(1), url: url(1), publishedDate: '2026-12-01' } : f.fact,
      wrongIf: { ...f.wrongIf, state: 'filled', reason: null, text: 'Orders fall in the next report.', check: 'figure', value: { figure: '20' }, findingIds: [fid(1)] },
      peers: { ...f.peers, items: peers, dropped: [], state: peers.length >= 2 ? 'filled' : 'not_verified', reason: peers.length >= 2 ? null : 'Fewer than 2 peers have a sourced finding.' },
      nextCheck: { ...f.nextCheck, what: 'Whether the next report shows orders still rising.' },
    },
  };
}
/** The form's last step settled: the map's peers joined, the next check dated, the match checked, the end state set. */
const settled = (form, findings, { mapPeers = null } = {}) => settleFormStep(form, {
  close: null, earnings: { ok: true, dates: {} }, todayEt: TODAY, findingsById: new Map(findings.map((x) => [x.findingId, x])), nowIso: NOW, mapPeers,
  step: { stepId: 's-last', pass: 2, kind: 'retry', searched: false, calls: 1, costUsd: 0.01, elapsedMs: 10, at: NOW },
});
const factOf = (symbol) => finding(1, { symbol, fact: `${names[symbol] ?? symbol} reported higher orders.` });

// ── the forms, one per route and end state ─────────────────────────────────────────────────────────────────────────

/** An idea, the agent's choice of its candidate CEG (its relationship finding: a product owner), the map's MSFT joined. */
function ideaComplete() {
  const rel = finding(9, { kind: 'relationship', symbol: 'CEG', fact: `Product owner${ROLE_SEPARATOR}Constellation sells power to data centers.` });
  const findings = [factOf('CEG'), rel, finding(2), finding(3, { asOf: null })];
  const passOne = { ...readAs('Data centers are running short of power.', read('idea')), candidates: [{ symbol: 'CEG', name: names.CEG, role: 'Product owner', sells: 'Power.', findingId: rel.findingId, linkFindingId: fid(2) }], next: 'choose' };
  const chosen = chooseIn(passOne, { agent: true }, { universe: gameUniverse, names });
  const form = settled(filled(chosen.form, { peers: [peer('ETN', 2, 'supplier'), peer('VST', 3)] }), findings, { mapPeers: peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY }) });
  return { form, findings, exchanges: searchesOf([[2, '2026-11-20T00:00:00.000Z'], [3, null]]) };
}
/** A ticker form (DE), no peers. */
function tickerComplete() {
  const f = openingFormOf({ text: 'DE', input: { read: 'ticker', symbol: 'DE' }, universe: gameUniverse, names, nowIso: NOW });
  const findings = [factOf('DE')];
  return { form: settled(filled(f), findings), findings, exchanges: [] };
}
/** A direction, the player's pick of a company named in their own words (a context name: fromContext). */
function directionPicked() {
  const area = readAs('I like AI stocks. How can we play them?', read('direction', { area: 'AI chips and servers' }));
  const passOne = { ...area, context: [{ name: names.NVDA, symbol: 'NVDA', role: null, findingId: null, reason: 'named_by_player', detail: null, why: DIRECTION_NAMED_BY_PLAYER, line: null, ifRight: null, sellsRemoved: null }], next: 'choose' };
  const chosen = chooseIn(passOne, { symbol: 'NVDA' }, { universe: gameUniverse, names });
  const findings = [factOf('NVDA'), finding(4)];
  return { form: settled(filled(chosen.form, { peers: [peer('AMD', 4)] }), findings), findings, exchanges: searchesOf([[4, '2026-11-30T00:00:00.000Z']]) };
}
/** One company: the sentence names Deere, so Deere is the choice (`by: 'sentence'`) and pass 2 runs at once. */
function oneCompanyComplete() {
  const f = readAs('What is going on with Deere & Company?', read('one_company', { company: { symbol: 'DE', name: 'Deere & Company' } }));
  const findings = [factOf('DE')];
  return { form: settled(filled(f), findings), findings, exchanges: [] };
}
const noneForm = () => ({ form: readAs('Stocks will go up this year.', read('none', { noneKind: 'market_view' })), findings: [], exchanges: [] });
const waitingAtChoice = () => ({ form: { ...readAs('Data centers are running short of power.', read('idea')), candidates: [{ symbol: 'CEG', name: names.CEG }], next: 'choose' }, findings: [], exchanges: [] });
const blockedNoCandidate = () => ({ form: { ...readAs('Data centers are running short of power.', read('idea')), blocked: 'no_listed_company', next: 'choose' }, findings: [], exchanges: [] });
function incompleteWithChoice() {
  const f = openingFormOf({ text: 'DE', input: { read: 'ticker', symbol: 'DE' }, universe: gameUniverse, names, nowIso: NOW });
  return { form: settled(filled(f, { fact: false }), [factOf('DE')]), findings: [factOf('DE')], exchanges: [] };
}
const runningWithChoice = () => ({ form: openingFormOf({ text: 'DE', input: { read: 'ticker', symbol: 'DE' }, universe: gameUniverse, names, nowIso: NOW }), findings: [], exchanges: [] });

const build = ({ form, findings, exchanges }, over = {}) => planOf({ session: sessionOf(form, { exchanges }), record: recordOf(findings), userId: UID, nowIso: SAVE, ...over });

describe('every route and end state: a complete form makes the plan; anything else is refused with its own code', () => {
  it.each([
    ['an idea, the agent\'s choice', ideaComplete, { symbol: 'CEG', by: 'agent', fromContext: false }, 'idea'],
    ['a ticker', tickerComplete, { symbol: 'DE', by: 'ticker', fromContext: false }, undefined],
    ['a direction, the player\'s pick of a name in their own words', directionPicked, { symbol: 'NVDA', by: 'player', fromContext: true }, 'direction'],
    ['one company', oneCompanyComplete, { symbol: 'DE', by: 'sentence', fromContext: false }, 'one_company'],
  ])('%s', (_, make, choice, route) => {
    const made = make();
    expect(made.form).toMatchObject({ state: 'complete', next: 'done' });
    expect(made.form.route?.kind).toBe(route);
    const out = build(made);
    expect(out.ok).toBe(true);
    expect(out.plan.choice).toEqual({ ...choice, name: names[choice.symbol], option: 'follow', at: SAVE });
    expect(planRefusalOf(made.form)).toBeNull();
  });
  it.each([
    ['none: the form ends at once, no choice', noneForm, 'plan_no_choice'],
    ['an idea waiting at its choice', waitingAtChoice, 'plan_no_choice'],
    ['an idea that found no listed company (blocked, no candidate)', blockedNoCandidate, 'plan_no_choice'],
    ['a chosen stock, the form ended incomplete (its fact not verified)', incompleteWithChoice, 'plan_not_finished'],
    ['a chosen stock, the form still running', runningWithChoice, 'plan_not_finished'],
  ])('%s → %s', (_, make, code) => {
    const made = make();
    expect(build(made)).toEqual({ ok: false, code });
    expect(PLAN_REFUSAL_LINES[code]).toEqual(expect.any(String));
  });
  it('the choice is read first: a form with no choice that is also not complete is plan_no_choice', () => {
    const { form } = noneForm();
    expect(form).toMatchObject({ state: 'incomplete', choice: null });
    expect(planRefusalOf(form)).toBe('plan_no_choice');
  });
  it('a complete form with no next check date is not finished (the first story line needs it)', () => {
    const { form } = tickerComplete();
    expect(planRefusalOf({ ...form, fields: { ...form.fields, nextCheck: { ...form.fields.nextCheck, date: null } } })).toBe('plan_not_finished');
  });
});

describe('the record, as built', () => {
  it('a ticker plan, whole: identity, status, choice, research, known, next check, health, story, words version, reserved', () => {
    const made = tickerComplete();
    const { plan } = build(made);
    expect(Object.keys(plan)).toEqual([
      'schema', 'planId', 'userId', 'rev', 'createdAt', 'updatedAt', 'source', 'status', 'ended', 'choice', 'archetype', 'research', 'known', 'nextCheck', 'health', 'story',
      'wordsVersion', ...PLAN_RESERVED_FIELDS,
    ]);
    expect(plan).toMatchObject({
      schema: PLAN_SCHEMA_ID, planId: SESSION_ID, userId: UID, rev: 1, createdAt: SAVE, updatedAt: SAVE, source: { sessionId: SESSION_ID, researchWorkId: RW },
      status: 'following', ended: null, health: { state: 'not_checked', at: null, reason: null }, wordsVersion: PLAN_WORDS_VERSION,
    });
    expect(plan.nextCheck).toEqual({ date: '2026-12-18', rule: 'first_check', what: 'Whether the next report shows orders still rising.', earningsSymbol: null });
    expect(plan.story).toEqual([{ at: SAVE, day: '2026-12-16', code: 'started', text: 'You started following Deere & Company (DE). Its next check is Friday, December 18.' }]);
    expect(plan.known).toEqual([{ kind: 'fact', symbol: 'DE', text: 'The company reported higher orders.', source: { from: 'form', url: url(1), publishedDate: '2026-12-01', findingId: fid(1) }, addedAt: SAVE }]);
  });
  it('the archetype is the one stamped on the form\'s session, by its code id; a session with none, or with one that is no text, gives null (the pattern\'s replay then reads today\'s)', () => {
    const made = tickerComplete();
    const archetypeOf = (attribution) => planOf({ session: { ...sessionOf(made.form, made), ...(attribution === undefined ? {} : { attribution }) }, record: recordOf(made.findings ?? []), userId: UID, nowIso: SAVE }).plan.archetype;
    expect(archetypeOf({ agentId: 'agent-1', archetypeCodeId: 'momentum_chaser', baggerbombArchetypeCodeId: null, identityVersion: 3, at: NOW })).toBe('momentum_chaser');
    expect([undefined, null, {}, { archetypeCodeId: null }, { archetypeCodeId: ' ' }, { archetypeCodeId: 7 }].map(archetypeOf)).toEqual(Array(6).fill(null));
  });
  it('a story line\'s day is the US Eastern day of its time: a save at 10:00 PM ET on 16 Dec is dated 16 Dec', () => {
    const { plan } = build(tickerComplete(), { nowIso: '2026-12-17T03:00:00.000Z' });
    expect(plan.story[0]).toMatchObject({ at: '2026-12-17T03:00:00.000Z', day: '2026-12-16' });
    expect(stoppedPlanOf(plan, { nowIso: '2026-12-18T04:30:00.000Z' }).story[1].day).toBe('2026-12-17');
  });
  it('the nine reserved fields are there, by name, each null (rule 9)', () => {
    const { plan } = build(ideaComplete());
    expect(PLAN_RESERVED_FIELDS).toEqual(['reviewDate', 'marketFacts', 'marketFactsAt', 'storyType', 'horizon', 'marks', 'setup', 'sizing', 'bookIdeaId']);
    for (const k of PLAN_RESERVED_FIELDS) expect(Object.hasOwn(plan, k) && plan[k] === null, k).toBe(true);
  });
  it.each([['idea', ideaComplete], ['ticker', tickerComplete], ['direction', directionPicked], ['one company', oneCompanyComplete]])('no undefined anywhere in the %s plan (the store would refuse it)', (_, make) => {
    const undefinedAt = [];
    const walk = (v, at) => {
      if (v === undefined) { undefinedAt.push(at); return; }
      if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
    };
    walk(build(make()).plan, 'plan');
    expect(undefinedAt).toEqual([]);
  });
  it('the plan\'s own fields hold no money, price target or score: the only numbers are the revision and the words version', () => {
    const { plan } = build(ideaComplete());
    const numbers = [];
    const walk = (v, at) => {
      if (typeof v === 'number') numbers.push(at);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
    };
    walk({ ...plan, research: null }, 'plan');
    expect(numbers).toEqual(['plan.rev', 'plan.wordsVersion']);
  });
  it('the names and limits of rulings R2 and R3', () => {
    expect([IDEA_PLANS_COLLECTION, IDEA_PLAN_INDEX_COLLECTION, PLAN_FOLLOW_MAX, PLAN_STORY_MAX]).toEqual(['ideaPlans', 'ideaPlanIndex', 5, 20]);
  });
});

describe('the builder is pure', () => {
  it('the same inputs give the same plan; the inputs are not changed; no clock is read', () => {
    const made = ideaComplete();
    const session = sessionOf(made.form, { exchanges: made.exchanges });
    const record = recordOf(made.findings);
    const before = structuredClone({ session, record });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2030-01-01T00:00:00.000Z'));
    const a = planOf({ session, record, userId: UID, nowIso: SAVE });
    vi.setSystemTime(new Date('2031-06-01T00:00:00.000Z'));
    const b = planOf({ session, record, userId: UID, nowIso: SAVE });
    expect(a).toEqual(b);
    expect({ session, record }).toEqual(before);
    expect(JSON.stringify(a)).not.toContain('2030-');
  });
  it('it throws on what no route sends: not a form, another player\'s session or record, a record that is not the session\'s, no time', () => {
    const made = tickerComplete();
    const session = sessionOf(made.form);
    const record = recordOf(made.findings);
    expect(() => planOf({ session: { ...session, shape: 'builder' }, record, userId: UID, nowIso: SAVE })).toThrow(TypeError);
    expect(() => planOf({ session, record, userId: 'player-2', nowIso: SAVE })).toThrow(TypeError);
    expect(() => planOf({ session: sessionOf(made.form, { userId: 'player-2' }), record, userId: UID, nowIso: SAVE })).toThrow('not this player');
    expect(() => planOf({ session, record: recordOf(made.findings, { userId: 'player-2' }), userId: UID, nowIso: SAVE })).toThrow(TypeError);
    expect(() => planOf({ session, record: { ...record, researchWorkId: 'sr_other' }, userId: UID, nowIso: SAVE })).toThrow(TypeError);
    expect(() => planOf({ session, record, userId: UID, nowIso: 'today' })).toThrow(TypeError);
    expect(() => planOf({ session, record, userId: '', nowIso: SAVE })).toThrow(TypeError);
  });
});

describe('the research is frozen (rule 7)', () => {
  it('it equals formViewOf(form): the model\'s route line is not copied; it is never the form\'s own object', () => {
    const made = directionPicked();
    expect(made.form.route.line).toBe('The model\'s own line on the read.');
    const session = sessionOf(made.form, { exchanges: made.exchanges });
    const { plan } = planOf({ session, record: recordOf(made.findings), userId: UID, nowIso: SAVE });
    expect(plan.research).toEqual(formViewOf(made.form));
    expect(Object.hasOwn(plan.research.route, 'line')).toBe(false);
    expect(JSON.stringify(plan)).not.toContain('The model\'s own line on the read.');
    // a later change to the session's form does not reach the plan
    session.form.fields.fact.text = 'Changed after the save.';
    session.form.route.area = 'Changed after the save.';
    expect(plan.research.fields.fact.text).toBe('The company reported higher orders.');
    expect(plan.research.route.area).toBe('AI chips and servers');
  });
  it('a price wrong-if keeps its last close and level in the research, as the form shows them', () => {
    const made = tickerComplete();
    const wrongIf = { ...made.form.fields.wrongIf, check: 'price', value: { percent: 10, direction: 'down', close: 101.5, closeDate: '2026-12-10', level: 91.35 } };
    const form = { ...made.form, fields: { ...made.form.fields, wrongIf } };
    expect(build({ ...made, form }).plan.research.fields.wrongIf.value).toEqual(wrongIf.value);
  });
});

describe('what we know about this stock (3.2; ruling R1)', () => {
  it('an idea: the fact, the map\'s peer (its sentence, its quote beside it, link, date), the research peer with a dated finding; the undated one is left out', () => {
    const made = ideaComplete();
    const msft = made.form.fields.peers.items.find((p) => p.symbol === 'MSFT');
    expect(msft).toMatchObject({ from: 'map', publishedDate: '2024-09-20' });
    expect(made.form.fields.peers.items.map((p) => [p.symbol, p.from])).toEqual([['MSFT', 'map'], ['ETN', 'research'], ['VST', 'research']]);
    expect(build(made).plan.known).toEqual([
      { kind: 'fact', symbol: 'CEG', text: 'The company reported higher orders.', source: { from: 'form', url: url(1), publishedDate: '2026-12-01', findingId: fid(1) }, addedAt: SAVE },
      { kind: 'peer', symbol: 'MSFT', relation: 'customer', text: msft.link, quote: msft.quote, source: { from: 'map', url: msft.url, publishedDate: '2024-09-20', linkId: msft.linkId }, addedAt: SAVE },
      { kind: 'peer', symbol: 'ETN', relation: 'supplier', text: peer('ETN', 2).why, source: { from: 'form', url: url(2), publishedDate: '2026-11-20', findingId: fid(2) }, addedAt: SAVE },
    ]);
  });
  it('a research peer\'s date is the form\'s own: publishedDayOf over searchedUrlsOf, for the same session and finding (the item\'s date, not the finding\'s asOf)', () => {
    const made = ideaComplete();
    const session = sessionOf(made.form, { exchanges: made.exchanges });
    const f2 = made.findings.find((f) => f.findingId === fid(2));
    expect(f2.asOf).toBe('2026-12-01T00:00:00.000Z');
    const entry = planOf({ session, record: recordOf(made.findings), userId: UID, nowIso: SAVE }).plan.known.find((k) => k.symbol === 'ETN');
    expect(entry.source.publishedDate).toBe(publishedDayOf(f2, searchedUrlsOf(session, [])));
    expect(entry.source.publishedDate).toBe('2026-11-20');
  });
  it('a research peer with no item date reads the finding\'s asOf, as the form does', () => {
    const made = ideaComplete();
    const findings = made.findings.map((f) => (f.findingId === fid(3) ? { ...f, asOf: '2026-11-25T00:00:00.000Z' } : f));
    expect(build({ ...made, findings }).plan.known.find((k) => k.symbol === 'VST').source).toEqual({ from: 'form', url: url(3), publishedDate: '2026-11-25', findingId: fid(3) });
  });
  it('a research peer is left out when its finding is not on the record, or is superseded there, or has no link', () => {
    const made = ideaComplete();
    const off = made.findings.filter((f) => f.findingId !== fid(2));
    expect(build({ ...made, findings: off }).plan.known.map((k) => k.symbol)).toEqual(['CEG', 'MSFT']);
    const newer = buildFinding({ kind: 'coverage', symbol: null, fact: 'A corrected story.', source: { recordKind: 'retrieval', recordId: url(8), label: 'news8.example.com · Story 8', url: url(8) }, at: '2026-12-02T00:00:00.000Z', asOf: '2026-12-02T00:00:00.000Z', status: 'verified', statusReason: null, supersedes: fid(2) }, { findingId: fid(8), nowIso: NOW });
    expect(build({ ...made, findings: [...made.findings, newer] }).plan.known.map((k) => k.symbol)).toEqual(['CEG', 'MSFT']);
    const noLink = made.findings.map((f) => (f.findingId === fid(2) ? { ...f, source: { ...f.source, url: undefined } } : f));
    expect(seededKnownOf({ form: made.form, session: sessionOf(made.form, { exchanges: made.exchanges }), record: recordOf(noLink), nowIso: SAVE }).map((k) => k.symbol)).toEqual(['CEG', 'MSFT']);
  });
  it('a map peer is left out with no link or no published date; a peer the map and the research both sourced is one entry, the map\'s', () => {
    const made = ideaComplete();
    const items = made.form.fields.peers.items;
    const swap = (fn) => ({ ...made.form, fields: { ...made.form.fields, peers: { ...made.form.fields.peers, items: items.map((p) => (p.from === 'map' ? fn(p) : p)) } } });
    const symbolsOf = (form) => seededKnownOf({ form, session: sessionOf(form, { exchanges: made.exchanges }), record: recordOf(made.findings), nowIso: SAVE }).map((k) => k.symbol);
    expect(symbolsOf(swap((p) => ({ ...p, publishedDate: null })))).toEqual(['CEG', 'ETN']);
    expect(symbolsOf(swap((p) => ({ ...p, url: '' })))).toEqual(['CEG', 'ETN']);
    const both = swap((p) => ({ ...p, research: { relation: 'competitor', why: 'It buys power.', findingId: fid(2) } }));
    expect(symbolsOf(both)).toEqual(['CEG', 'MSFT', 'ETN']);
  });
  it('the fact is left out with no link or no published date (a complete form never has that: the form refuses such a fact)', () => {
    const made = tickerComplete();
    const without = (over) => ({ ...made.form, fields: { ...made.form.fields, fact: { ...made.form.fields.fact, ...over } } });
    expect(seededKnownOf({ form: without({ url: null }), session: sessionOf(made.form), record: recordOf(made.findings), nowIso: SAVE })).toEqual([]);
    expect(seededKnownOf({ form: without({ publishedDate: null }), session: sessionOf(made.form), record: recordOf(made.findings), nowIso: SAVE })).toEqual([]);
  });
});

describe('the story and the stop (rulings R2 and R7)', () => {
  const line = (n) => ({ at: SAVE, day: '2026-12-16', code: 'stopped', text: `line ${n}` });
  it('at most 20 lines: the first always, then the newest 19', () => {
    let story = [];
    for (let n = 1; n <= 25; n += 1) story = storyWith(story, line(n));
    expect(story).toHaveLength(PLAN_STORY_MAX);
    expect(story.map((l) => l.text)).toEqual(['line 1', ...Array.from({ length: 19 }, (_, i) => `line ${i + 7}`)]);
    expect(storyWith(story.slice(0, 3), line(99))).toHaveLength(4);
  });
  it('a stop ends the plan by the player: rev + 1, one story line in the fixed words, the research unchanged', () => {
    const { plan } = build(tickerComplete());
    const stopped = stoppedPlanOf(plan, { nowIso: '2026-12-18T16:00:00.000Z' });
    expect(stopped).toEqual({
      ...plan, status: 'ended', ended: { at: '2026-12-18T16:00:00.000Z', by: 'player', reason: 'player_stopped' }, rev: 2, updatedAt: '2026-12-18T16:00:00.000Z',
      story: [...plan.story, { at: '2026-12-18T16:00:00.000Z', day: '2026-12-18', code: 'stopped', text: 'You stopped following Deere & Company (DE). Its research stays here to read.' }],
    });
    expect(plan.status).toBe('following');
  });
  it('an ended plan stays as it is: the same object, whatever the stop sends', () => {
    const { plan } = build(tickerComplete());
    const stopped = stoppedPlanOf(plan, { nowIso: '2026-12-18T16:00:00.000Z' });
    expect(stoppedPlanOf(stopped, { nowIso: '2026-12-19T16:00:00.000Z' })).toBe(stopped);
  });
  it('the label is the form\'s own (labelOf) for every route', () => {
    for (const make of [ideaComplete, tickerComplete, directionPicked, oneCompanyComplete]) {
      const made = make();
      expect(build(made).plan.story[0].text.startsWith(`You started following ${labelOf(made.form.choice)}.`)).toBe(true);
    }
  });
});
