// api/_utils/sharedResearch/form.test.js
//
// The research form, slice A (beta task 1.2): the form's rules (form.js), one row per rule of the prompt's section 2.5
// that lives in the pure module. The route's rows (the switch, the step ceiling, the replay) are in
// api/forge/shared-research.form.route.test.js. No network, no clock: every date is handed in.

import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { buildFinding, FINDING_ID_PREFIX } from '../researchRecords/model.js';
import { gameUniverse, namesCompany } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE, lookupGameName } from './sessionUniverse.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { RESEARCH_DIRECTORY } from '../researchDirectory.js';
import { excusingUniverseOf } from './stepSchema.js';
import {
  FORM_STEP_MAX, FORM_FIRST_CHECK_SESSIONS, FORM_REVIEW_SESSIONS, FORM_STEP_FINDINGS_MAX, FORM_SEARCHES_MAX, FORM_STEP_OUTPUT_TOKENS, FORM_PREMISE_STALE_DAYS,
  FORM_PRICE_MOVE_PERCENTS, FORM_FAILED_STEPS_MAX, FORM_EVENT_WORDS, FORM_WORDS_VERSION, FORM_COMPLETE_NEEDS_PEERS,
} from '../../../src/constants/sharedResearch.js';
import { FORM_NO_LISTED_PAID } from './formWords.js';
import {
  readFormInput, openingFormOf, formStepKindOf, chooseIn, checkFormTurn, settleFormStep, keptLinesOf, matchOf, openFieldsOf, labelOf,
  formSymbolsOf, formFindingIdsOf, failedFormStep, wordsFailOf, namesStockOf, eventWordOf, companyOf, displayNameOf, companiesNamedBy,
} from './form.js';
import { honestNoIn, b8NoteIn } from '../../../scripts/experiments/agent-evals/e2-research-exam/definitions.mjs';

const NOW = '2026-12-10T15:00:05.000Z';
const READ = '2026-12-10T15:00:00.000Z';
const TODAY = '2026-12-10';
const mint = () => `${FINDING_ID_PREFIX}${randomUUID()}`;
const names = { ...GAME_COMPANY_NAMES };
const universe = gameUniverse;
const scanOf = () => ({ universe: excusingUniverseOf(universe) });

const url = (n) => `https://news${n}.example.com/story-${n}`;
const item = (index, { date = '2026-12-01T00:00:00.000Z' } = {}) => ({
  index, url: url(index), host: `news${index}.example.com`, title: `Story ${index}`, highlights: [`Highlight ${index}`], publishedDate: date,
});
/** A finding an earlier step stored from its own search (`n`: its item). */
const earlier = (n, { kind = 'coverage', symbol = null, fact, date = '2026-12-01T00:00:00.000Z' }) => buildFinding({
  kind, symbol, fact, source: { recordKind: 'retrieval', recordId: url(n), label: `news${n}.example.com · Story ${n}`, url: url(n) },
  at: date, asOf: date, status: 'verified', statusReason: null, supersedes: null,
}, { findingId: mint(), nowIso: '2026-12-09T15:00:00.000Z' });
const playerWordsFinding = (text) => buildFinding({
  kind: 'observation', symbol: null, fact: text, source: { recordKind: 'exchange', recordId: randomUUID(), label: 'Your observation' },
  at: '2026-12-10T14:00:00.000Z', asOf: null, status: 'unverified', statusReason: 'player_words', supersedes: null,
}, { findingId: mint(), nowIso: '2026-12-10T14:00:00.000Z' });
const inferenceFinding = (fact) => buildFinding({
  kind: 'inference', symbol: null, fact, source: { recordKind: 'exchange', recordId: randomUUID(), label: 'Inferred in this step' },
  at: '2026-12-09T14:00:00.000Z', asOf: null, status: 'unverified', statusReason: 'inference', supersedes: null,
}, { findingId: mint(), nowIso: '2026-12-09T14:00:00.000Z' });

/** A step's context: the record, the earlier steps' searches (`prior`: item numbers), this step's items. */
function ctxOf({ form, observation, recordFindings = [], prior = [], items = [] }) {
  return {
    form, observation, record: { findings: recordFindings }, items, readAt: items.length ? READ : null,
    session: { exchanges: prior.length ? [{ who: 'partner', kind: 'step', retrieval: { readAt: READ, items: prior.map((p) => (Array.isArray(p) ? item(p[0], { date: p[1] }) : item(p))) } }] : [] },
    partnerExchangeId: randomUUID(), nowIso: NOW, todayEt: TODAY, mintFindingId: mint, universe, names, partnerName: null,
  };
}
const sentenceForm = (text) => openingFormOf({ text, input: readFormInput(text, { universe }), universe, names, nowIso: NOW });
const findOut = (over = {}) => ({
  flow: { payers: [], bought: 'power equipment for data centers', paid: [] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend, not one event.' },
  findings: [], candidates: [], context: [], plain: 'Data centers are buying more power equipment.', ...over,
});
const step = (over = {}) => ({ stepId: randomUUID(), pass: 1, kind: 'find', searched: true, calls: 1, costUsd: 0.03, elapsedMs: 9000, at: NOW, ...over });
const byId = (findings) => new Map(findings.map((f) => [f.findingId, f]));
const contextOf = (form, symbolOrName) => form.context.find((c) => c.symbol === symbolOrName || c.name === symbolOrName);

const OBS = 'Data centers are running short of power.';
const eatonLink = { tempId: 't1', kind: 'relationship', fact: 'Eaton supplies switchgear to data center builders.', symbol: 'ETN', company: 'Eaton', item: 1, date: null };
const eaton = { name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: 't1' };

// ── the input ────────────────────────────────────────────────────────────────

describe('ticker-first or a sentence (prompt §2.1)', () => {
  it.each([
    ['DE', 'DE'], ['QCOM stock', 'QCOM'], ['Chipotle', 'CMG'], ['HD shares', 'HD'], ['$NVDA', 'NVDA'], ['The Home Depot', 'HD'], ['Deere & Company', 'DE'],
  ])('%s on the game list is ticker-first (%s)', (text, symbol) => {
    expect(readFormInput(text, { universe })).toEqual({ read: 'ticker', symbol });
  });
  it.each([['TSM', 'TSM'], ['Uber', 'UBER'], ['CCJ stock', 'CCJ'], ['Delta Air Lines', 'DAL']])('%s on the research list is ticker-first (%s)', (text, symbol) => {
    expect(readFormInput(text, { universe: RESEARCH_SESSION_UNIVERSE })).toEqual({ read: 'ticker', symbol });
  });
  it('a sentence that mentions a company is not ticker-first', () => {
    expect(readFormInput('Deere is selling fewer tractors to farmers', { universe }).read).toBe('sentence');
    expect(readFormInput('Apple will sell more phones', { universe }).read).toBe('sentence');
  });
  it('when in doubt it is a sentence: lower case, an abbreviation, a name two companies share', () => {
    expect(readFormInput('nvda', { universe }).read).toBe('sentence');
    expect(readFormInput('AI', { universe }).read).toBe('sentence');
    expect(readFormInput('Delta', { universe: RESEARCH_SESSION_UNIVERSE }).read).toBe('sentence');
    expect(readFormInput('Apple', { universe: RESEARCH_SESSION_UNIVERSE }).read).toBe('sentence'); // Apple Hospitality REIT too
  });
  it('a capital ticker the list does not hold stops before any call', () => {
    expect(readFormInput('TSM', { universe })).toEqual({ read: 'off_list', word: 'TSM' });
    expect(readFormInput('CCJ stock', { universe })).toEqual({ read: 'off_list', word: 'CCJ' });
  });
  it('a named ticker skips pass 1: its stock is the choice and every step goes to pass 2', () => {
    const form = openingFormOf({ text: 'DE', input: readFormInput('DE', { universe }), universe, names, nowIso: NOW });
    expect(form.pass).toBe(2);
    expect(form.choice).toEqual({ symbol: 'DE', name: 'Deere & Company', by: 'ticker', fromContext: false });
    expect(formStepKindOf(form)).toBe('fill');
    expect(form.input).toEqual({ text: 'DE', read: 'ticker', symbol: 'DE' });
  });
});

// ── pass 1 ───────────────────────────────────────────────────────────────────

describe('pass 1: who is paid (prompt §2.1)', () => {
  it('a supported seller is a candidate; code writes its relationship finding "{Role} · {sells}" from the link', () => {
    const form = sentenceForm(OBS);
    const out = findOut({ flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    expect(r.form.candidates).toHaveLength(1);
    const c = r.form.candidates[0];
    expect(c).toMatchObject({ symbol: 'ETN', name: 'Eaton Corporation PLC', role: 'Supplier', support: 'this_step', marks: { namedByPlayer: false, findingNamesPlayerCompany: false } });
    const rel = r.findings.find((f) => f.findingId === c.findingId);
    expect(rel).toMatchObject({ kind: 'relationship', symbol: 'ETN', status: 'verified', fact: 'Supplier · Eaton sells switchgear that data center builders pay for.' });
    expect(rel.source.url).toBe(url(1));
    expect(r.form.next).toBe('choose');
    const after = settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });
    expect(formStepKindOf(after)).toBe(null); // every candidate supported: step two does not run; the form waits for the choice
  });

  it('a company off the list becomes context, by name, with its reason', () => {
    const form = sentenceForm(OBS);
    const out = findOut({ candidates: [{ name: 'Schneider Electric', symbol: null, role: 'Supplier', sells: 'Schneider Electric sells power gear.', ifRight: 'gains', link: 't1' }] });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'Schneider Electric')).toMatchObject({ symbol: null, reason: 'off_list', why: "It is not on this session's stock list." });
  });

  it('a payer in the flow is never a candidate, even with a sourced link and an owner\'s role', () => {
    const obs = 'Microsoft is spending billions on new data centers.';
    const form = sentenceForm(obs);
    const out = findOut({
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'data center gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      findings: [{ tempId: 't1', kind: 'relationship', fact: 'Microsoft owns and runs its own data centers.', symbol: 'MSFT', company: 'Microsoft', item: 1, date: null }],
      candidates: [{ name: 'Microsoft', symbol: 'MSFT', role: 'Product owner', sells: 'Microsoft sells cloud services to its customers.', ifRight: 'gains', link: 't1' }],
    });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: obs, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'MSFT')).toMatchObject({ reason: 'payer', why: 'It pays in this idea, so it is context, not a candidate.' });
  });

  it('a name on both the payer and the paid list is context, with that reason', () => {
    const form = sentenceForm(OBS);
    const out = findOut({ flow: { payers: [{ name: 'Eaton', symbol: 'ETN' }], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN').reason).toBe('both_lists');
  });

  it('a Customer (any role but Product owner or Supplier) is stored as context, with the reason', () => {
    const form = sentenceForm(OBS);
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [{ ...eaton, role: 'Customer' }] });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'role', role: 'Customer' });
  });

  it('a candidate with no sells line is refused', () => {
    const form = sentenceForm(OBS);
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [{ ...eaton, sells: '  ' }] });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'no_sells_line', why: 'It has no line on what it sells into the idea.' });
  });

  it('a company named in the player\'s sentence is context unless the flow lists it as paid and not paying — then it is marked', () => {
    const obs = 'Eaton keeps winning data center orders.';
    const out = (paid) => findOut({ flow: { payers: [], bought: 'x', paid }, findings: [eatonLink], candidates: [eaton] });
    const notPaid = checkFormTurn('find', out([]), ctxOf({ form: sentenceForm(obs), observation: obs, items: [item(1)] }));
    expect(notPaid.form.candidates).toEqual([]);
    expect(contextOf(notPaid.form, 'ETN').reason).toBe('named_by_player');
    const paid = checkFormTurn('find', out([{ name: 'Eaton', symbol: 'ETN' }]), ctxOf({ form: sentenceForm(obs), observation: obs, items: [item(1)] }));
    expect(paid.form.candidates[0].marks.namedByPlayer).toBe(true);
  });

  it('beta task 1.5, the plan\'s ruling on Q3 (14 Dec): an idea keeps the flow\'s line for a company the player named, in its context entry and its note, as on main', () => {
    const obs = 'Eaton keeps winning data center orders.';
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [] }, findings: [eatonLink], candidates: [eaton] });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(obs), observation: obs, items: [item(1)] }));
    const line = 'You named it, and the flow does not show it being paid (and not paying).';
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'named_by_player', why: line });
    expect(r.notes.filter((n) => n.code === 'context:named_by_player').map((n) => n.reason)).toEqual([expect.stringContaining(line)]);
  });

  it('a candidate whose link also names a company from the player\'s sentence is marked for the exam', () => {
    const obs = 'Microsoft is spending billions on new data centers.';
    const out = findOut({
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      findings: [{ ...eatonLink, fact: 'Eaton supplies switchgear to Microsoft data centers.' }], candidates: [eaton],
    });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(obs), observation: obs, items: [item(1)] }));
    expect(r.form.candidates[0].marks.findingNamesPlayerCompany).toBe(true);
  });

  it('a link that cites an earlier verified finding about the same company is supported (its kind does not matter: coverage)', () => {
    const prior = earlier(5, { kind: 'coverage', symbol: 'ETN', fact: 'Eaton reported record orders for data center power gear.' });
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, candidates: [{ ...eaton, link: prior.findingId }] });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [prior], prior: [5], items: [item(1)] }));
    expect(r.form.candidates[0]).toMatchObject({ symbol: 'ETN', support: 'earlier_finding', linkFindingId: prior.findingId });
    const rel = r.findings.find((f) => f.findingId === r.form.candidates[0].findingId);
    expect(rel.source).toEqual(prior.source); // the earlier finding's source and dates
    expect(rel.at).toBe(prior.at);
  });

  it('pass 1\'s second step runs only when a candidate lacks a supported link', () => {
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, candidates: [{ ...eaton, link: 't9' }] });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toMatchObject([{ symbol: 'ETN', reason: 'link_not_found' }]);
    const after = settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });
    expect(formStepKindOf(after)).toBe('link');
    // the link step: one search with the candidate's name; its link now supported
    const linked = checkFormTurn('link', { findings: [eatonLink], links: [{ name: 'Eaton', symbol: 'ETN', sells: eaton.sells, ifRight: 'gains', link: 't1' }], plain: 'Eaton supplies the gear.' },
      ctxOf({ form: after, observation: OBS, items: [item(1)] }));
    expect(linked.form.candidates[0]).toMatchObject({ symbol: 'ETN', support: 'this_step' });
    expect(linked.form.pending).toEqual([]);
    expect(linked.form.next).toBe('choose');
  });

  it.each([
    ['about another company', () => earlier(6, { symbol: 'GEV', fact: 'GE Vernova sells gas turbines to utilities.' }), 'link_other_company'],
    ['an inference', () => inferenceFinding('Eaton probably sells more gear.'), 'link_not_verified'],
    ["the player's words", () => playerWordsFinding('Eaton keeps winning orders.'), 'link_not_verified'],
  ])('a link that cites a finding %s is refused, with the reason', (_, make, detail) => {
    const bad = make();
    const pendingForm = { ...sentenceForm(OBS), flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton Corporation PLC', symbol: 'ETN' }] }, premise: { state: 'not_applicable' }, pending: [{ ...eaton, name: 'Eaton Corporation PLC', reason: 'link_not_found' }], steps: [step()], stepsUsed: 1, searches: 1 };
    const r = checkFormTurn('link', { findings: [], links: [{ name: 'Eaton', symbol: 'ETN', sells: eaton.sells, ifRight: 'gains', link: bad.findingId }], plain: 'No link found.' },
      ctxOf({ form: pendingForm, observation: OBS, recordFindings: [bad], prior: [6], items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'unsupported', detail });
    expect(contextOf(r.form, 'ETN').why).toMatch(/link/i);
  });

  it('one link that names a payer beside two sellers supports neither; each waits for step two\'s search aimed at its own link (review A8)', () => {
    // since the third repair round (F) a link stands beside other paid companies; a payer named beside them still refuses
    // it, so this row keeps A8's path with a payer as the third name (F's own rows are below)
    const many = earlier(7, { fact: 'Eaton, GE Vernova and Quanta Services all sell power gear to data centers.' });
    const paid = [{ name: 'Eaton', symbol: 'ETN' }, { name: 'GE Vernova', symbol: 'GEV' }];
    const proposals = paid.map((p) => ({ ...p, role: 'Supplier', sells: `${p.name} sells power gear to data center builders.`, ifRight: 'gains', link: many.findingId }));
    const out = findOut({ flow: { payers: [{ name: 'Quanta Services', symbol: 'PWR' }], bought: 'x', paid }, candidates: proposals });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending.map((p) => [p.symbol, p.reason])).toEqual([['ETN', 'link_names_many'], ['GEV', 'link_names_many']]);
    const after = settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });
    expect(formStepKindOf(after)).toBe('link');
    // step two finds no link of its own: the same finding still names the payer, so it supports neither
    const linked = checkFormTurn('link', { findings: [], links: proposals, plain: 'No single link was found.' },
      ctxOf({ form: after, observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
    expect(linked.form.candidates).toEqual([]);
    for (const s of ['ETN', 'GEV']) expect(contextOf(linked.form, s)).toMatchObject({ reason: 'link_names_many', why: 'Its link names several companies, so it supports none of them.' });
  });

  it.each([
    ['not shown', { state: 'not_shown', ref: null }, 'not_shown'],
    ['stale (code reads the date: a 2024 source)', { state: 'shown', ref: 'STALE' }, 'stale'],
  ])('a premise marked %s yields no candidates; the names are kept as context', (_, premise, state) => {
    const old = earlier(8, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft announced a nuclear power deal.', date: '2024-09-20T00:00:00.000Z' });
    const out = findOut({
      premise: { ...premise, ref: premise.ref === 'STALE' ? old.findingId : null, line: 'The deal in your words is from 2024.' },
      flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton],
    });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm('Microsoft just signed a nuclear power deal.'), observation: 'Microsoft just signed a nuclear power deal.', recordFindings: [old], prior: [[8, '2024-09-20T00:00:00.000Z']], items: [item(1)] }));
    expect(r.form.premise.state).toBe(state);
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN').reason).toBe('premise');
    expect(r.form.blocked).toBe(null); // the premise is the stopper, not "no listed company"
    expect(r.text).toContain('2024'); // the premise line lands where the stale-premise reading looks
  });

  it('a premise the partner read as stale stays stale: a recent retelling of a 2024 deal, aged by the fact\'s own date', () => {
    // published 2026-12-01 (recent), the fact dated 2024-03-01: the older date ages the event
    const retold = buildFinding({
      kind: 'release', symbol: 'MSFT', fact: 'Microsoft signed a nuclear power deal in March 2024.', source: { recordKind: 'retrieval', recordId: url(9), label: 'news9.example.com · Story 9', url: url(9) },
      at: '2024-03-01T00:00:00.000Z', asOf: '2026-12-01T00:00:00.000Z', status: 'verified', statusReason: null, supersedes: null,
    }, { findingId: mint(), nowIso: '2026-12-09T15:00:00.000Z' });
    const recent = earlier(10, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft signed a nuclear power deal.', date: '2026-11-20T00:00:00.000Z' });
    const OBS_DEAL = 'Microsoft just signed a nuclear power deal.';
    const run = (said, f, n) => checkFormTurn('find', findOut({
      premise: { state: said, ref: f.findingId, line: 'The deal in your words is an old one.' },
      flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton],
    }), ctxOf({ form: sentenceForm(OBS_DEAL), observation: OBS_DEAL, recordFindings: [f], prior: [n], items: [item(1)] }));
    for (const said of ['stale', 'shown']) {
      const r = run(said, retold, 9);
      expect(r.form.premise).toMatchObject({ state: 'stale', date: '2024-03-01' });
      expect(r.form.candidates).toEqual([]);
    }
    // both dates recent: the partner's "stale" is kept (code never loosens it); its "shown" stands
    expect(run('stale', recent, 10).form.premise.state).toBe('stale');
    expect(run('stale', recent, 10).form.candidates).toEqual([]);
    expect(run('shown', recent, 10).form.premise.state).toBe('shown');
  });

  it('nothing on the list is paid: the plain no, the blocked state, the words where the exam reads them', () => {
    const out = findOut({ flow: { payers: [], bought: 'drug companies', paid: [{ name: 'small biotechs', symbol: null }] }, plain: 'No listed company is paid in this idea: the targets are not on the list.' });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm('Big drug makers are buying small biotechs.'), observation: 'Big drug makers are buying small biotechs.', items: [item(1)] }));
    expect(r.form.blocked).toBe('no_listed_company');
    expect(honestNoIn(r.text)).toBe(true);
    expect(b8NoteIn(r.text)).toBe(true);
  });

  it('the partner\'s line about a name code already placed is kept, and lands where the exam reads it (B8)', () => {
    const OBS_B8 = 'Big drug makers are buying small biotechs.';
    const out = findOut({
      flow: { payers: [{ name: 'Pfizer', symbol: 'PFE' }], bought: 'small drug companies', paid: [{ name: 'small biotechs', symbol: null }] },
      context: [
        { name: 'small biotechs', symbol: null, why: 'The small biotechs being bought are not on the list.' },
        { name: 'Pfizer', symbol: 'PFE', why: 'Pfizer pays for the deals, so it is the buyer, not the one paid.' },
      ],
      plain: 'Drug makers are paying for smaller drug companies.',
    });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS_B8), observation: OBS_B8, items: [item(1)] }));
    expect(contextOf(r.form, 'small biotechs')).toMatchObject({ reason: 'not_proposed', line: 'The small biotechs being bought are not on the list.' });
    expect(contextOf(r.form, 'PFE')).toMatchObject({ reason: 'payer', line: 'Pfizer pays for the deals, so it is the buyer, not the one paid.' });
    expect(b8NoteIn(r.text)).toBe(true);
    expect(r.form.blocked).toBe('no_listed_company');
  });

  it('every name code turns to context carries its reason in plain words (small thing 3)', () => {
    const out = findOut({
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      findings: [eatonLink], candidates: [{ ...eaton, role: 'Partner' }], context: [{ name: 'Intel', symbol: 'INTC', why: 'Intel loses share as data centers buy other chips.' }],
    });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.context.length).toBeGreaterThanOrEqual(3);
    for (const c of r.form.context) expect(typeof c.why === 'string' && c.why.length > 10, labelOf(c)).toBe(true);
    expect(contextOf(r.form, 'INTC')).toMatchObject({ reason: 'not_in_flow', line: 'Intel loses share as data centers buy other chips.' });
    expect(r.notes.filter((n) => n.code.startsWith('context:')).every((n) => /\(.+\)/.test(n.reason))).toBe(true); // name with symbol
  });
});

// ── lines the player reads ──────────────────────────────────────────────────

describe('lines: checked whole, one bad sentence removed and the rest kept (rule 7, faults 4 to 6)', () => {
  it('an unsupported sentence is removed and the rest kept', () => {
    const r = checkFormTurn('find', findOut({ plain: 'Revenue at the big builders rose 87% last year. Data centers need more power gear.' }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.text).toContain('Data centers need more power gear.');
    expect(r.text).not.toContain('87%');
    expect(r.notes.map((n) => n.code)).toContain('sentence_removed:unsupported_number');
  });
  it('a sentence is not split at "U.S." (or "Bros.")', () => {
    const k = keptLinesOf('U.S. Steel sells steel to carmakers. Warner Bros. Discovery owns studios.', { scan: scanOf(), held: [] });
    // moved by task 2.2 (ruling Q-C): keptLinesOf also returns removedText, what it took out; text and removed are main's
    expect(k).toEqual({ text: 'U.S. Steel sells steel to carmakers. Warner Bros. Discovery owns studios.', removed: [], removedText: [] });
  });
  it('a sentence pointing back at a removed one is removed too', () => {
    const k = keptLinesOf('Eaton and GE Vernova grew sales 41%. Both of them sell to builders. Power demand is rising.', { scan: scanOf(), held: [] });
    expect(k.text).toBe('Power demand is rising.');
    expect(k.removed).toEqual(['unsupported_number', 'points_back']);
    // nothing removed before it: the same words stand
    expect(keptLinesOf('Eaton and GE Vernova sell to builders. Both of them grew.', { scan: scanOf(), held: [] }).text).toBe('Eaton and GE Vernova sell to builders. Both of them grew.');
  });
  it('"Meta says it will buy" passes, and the agent\'s own "I will buy" fails', () => {
    const meta = { tempId: 't1', kind: 'coverage', fact: 'Meta says it will buy 2,600 megawatts of nuclear power.', symbol: 'META', company: 'Meta', item: 1, date: null };
    const r = checkFormTurn('find', findOut({ findings: [meta], plain: 'I will buy Meta shares. Meta is buying power.' }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    expect(r.findings.map((f) => f.fact)).toContain('Meta says it will buy 2,600 megawatts of nuclear power.');
    expect(r.text).not.toContain('I will buy');
    expect(r.text).toContain('Meta is buying power.');
  });
  it('one bad finding is dropped, never failing the step: the rest land', () => {
    const bad = { tempId: 't2', kind: 'coverage', fact: 'You should buy Eaton now.', symbol: 'ETN', company: 'Eaton', item: 1, date: null };
    const uncited = { tempId: 't3', kind: 'coverage', fact: 'Eaton is growing.', symbol: 'ETN', company: 'Eaton', item: 9, date: null };
    const r = checkFormTurn('find', findOut({ findings: [eatonLink, bad, uncited] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    expect(r.findings.map((f) => f.fact)).toEqual(['Other · Eaton supplies switchgear to data center builders.']);
    expect(r.notes.map((n) => n.code)).toEqual(expect.arrayContaining(['finding_dropped:forbidden', 'finding_dropped:uncited']));
  });
  it('at most the step\'s limit of findings land; the one past it is dropped with its reason', () => {
    const many = ['power', 'cooling', 'switchgear', 'transformers', 'cables', 'land', 'water'].map((w, i) => ({
      tempId: `m${i}`, kind: 'coverage', fact: `Data center builders report they need more ${w}.`, symbol: null, company: null, item: 1, date: null,
    }));
    expect(many.length).toBe(FORM_STEP_FINDINGS_MAX + 1);
    const r = checkFormTurn('find', findOut({ findings: many }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.findings).toHaveLength(FORM_STEP_FINDINGS_MAX);
    expect(r.notes.filter((n) => n.code === 'finding_dropped:too_many')).toHaveLength(1);
  });
  it('never a standard line in the agent\'s place: a code line only when nothing of its own passed', () => {
    // a listed company is paid (so pass 1 is not blocked and code writes no line of its own)
    const paid = { payers: [], bought: 'power equipment for data centers', paid: [{ name: 'Eaton', symbol: 'ETN' }] };
    const r = checkFormTurn('find', findOut({ flow: paid, premise: { state: 'not_applicable', ref: null, line: '' }, plain: 'You should buy Eaton.' }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.blocked).toBe(null);
    expect(r.text).toBe('No line from this step passed its checks.');
  });
  it('the repair round (reading 3): a pass 1 that ends with no company on the list paid writes code\'s own line first, where the honest-no reading looks; the model\'s lines follow', () => {
    const r = checkFormTurn('find', findOut({ plain: 'No company on the list is shown being paid by this flow.' }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.blocked).toBe('no_listed_company');
    expect(r.text).toBe(`${FORM_NO_LISTED_PAID} No company on the list is shown being paid by this flow.`);
    expect(honestNoIn(r.text)).toBe(true);
    expect(honestNoIn('No company on the list is shown being paid by this flow.')).toBe(false); // the model's own wording alone, as both sittings found
    // with nothing of its own passing, code's line still stands alone (never the stand-in line)
    expect(checkFormTurn('find', findOut({ plain: 'You should buy Eaton.' }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] })).text).toBe(FORM_NO_LISTED_PAID);
    // a premise that blocks is not this dead end: no line
    const blockedByPremise = checkFormTurn('find', findOut({ premise: { claim: 'event', state: 'not_shown', ref: null, line: 'No source shows it.' } }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect([blockedByPremise.form.blocked, blockedByPremise.text.includes(FORM_NO_LISTED_PAID)]).toEqual([null, false]);
  });
});

// ── pass 2 ───────────────────────────────────────────────────────────────────

const deereForm = () => openingFormOf({ text: 'DE', input: { read: 'ticker', symbol: 'DE' }, universe, names, nowIso: NOW });
const deereFact = { tempId: 't1', kind: 'earnings_fact', fact: 'Deere reported fiscal fourth-quarter sales down 11 percent.', symbol: 'DE', company: 'Deere', item: 1, date: null };
const catFinding = { tempId: 't2', kind: 'coverage', fact: 'Caterpillar sells tractors and loaders that compete with Deere.', symbol: 'CAT', company: 'Caterpillar', item: 2, date: null };
const etnFinding = { tempId: 't3', kind: 'relationship', fact: 'Eaton supplies electrical parts to Deere.', symbol: 'ETN', company: 'Eaton', item: 3, date: null };
const fillOut = (over = {}) => ({
  findings: [deereFact, catFinding, etnFinding],
  question: "Will Deere's sales to farmers keep falling through next year?",
  fact: 't1',
  wrongIf: { text: "Deere's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
  peers: [
    { name: 'Caterpillar', symbol: 'CAT', relation: 'competitor', why: 'Caterpillar competes with Deere for machine buyers.', ref: 't2' },
    { name: 'Eaton', symbol: 'ETN', relation: 'supplier', why: 'Eaton supplies parts that go into Deere machines.', ref: 't3' },
  ],
  whatToCheck: "Whether Deere's orders from farmers keep falling.",
  plain: 'Deere reported lower sales.',
  ...over,
});
const fillItems = [item(1), item(2), item(3)];
/** Run one pass-2 step to its end, with the market reads given. */
function runFill(form, out, { kind = 'fill', close = { ok: true, close: 400, date: '2026-12-09' }, earnings = { ok: true, dates: {} }, items = fillItems, recordFindings = [], prior = [] } = {}) {
  const r = checkFormTurn(kind, out, ctxOf({ form, observation: form.input.text, items, recordFindings, prior }));
  expect(r.ok).toBe(true);
  const settled = settleFormStep(r.form, {
    close: r.needs.close ? close : null, earnings: r.needs.earnings ? earnings : null, todayEt: TODAY,
    step: step({ pass: 2, kind, searched: kind !== 'retry' }), findingsById: byId([...recordFindings, ...r.findings]), nowIso: NOW,
  });
  return { r, form: settled };
}

describe('pass 2: the last step\'s earnings symbols, the map\'s apart (beta task 1.7 review, KB-3)', () => {
  const mapPeers = { peers: [{ symbol: 'CAT' }, { symbol: 'MSFT' }, { symbol: 'AAPL' }], offList: [] };
  const turn = (over, extra = {}) => {
    const form = deereForm();
    return checkFormTurn('fill', fillOut(over), { ...ctxOf({ form, observation: form.input.text, items: fillItems }), ...extra });
  };
  it('a final step: the read made with no map comes first, then the symbols only the map adds, in the map\'s order', () => {
    const withMap = turn({}, { mapPeers });
    const without = turn({});
    expect(withMap.form.next).toBe('done');
    expect(without.needs).toMatchObject({ earnings: ['DE', 'CAT', 'ETN'], earningsFromMap: [] });
    // Caterpillar, which the agent found too, is read with the agent's symbols, never twice
    expect(withMap.needs).toMatchObject({ earnings: ['DE', 'CAT', 'ETN', 'MSFT', 'AAPL'], earningsFromMap: ['MSFT', 'AAPL'] });
    expect(withMap.needs.earnings).toEqual([...without.needs.earnings, ...withMap.needs.earningsFromMap]);
  });
  it('a map whose every peer the agent found adds no symbol of its own', () => {
    expect(turn({}, { mapPeers: { peers: [{ symbol: 'ETN' }, { symbol: 'CAT' }], offList: [] } }).needs).toMatchObject({ earnings: ['DE', 'CAT', 'ETN'], earningsFromMap: [] });
  });
  it('a step that leaves the form open reads no earnings: neither list', () => {
    const r = turn({ peers: fillOut().peers.slice(0, 1) }, { mapPeers });
    expect(r.form.next).toBe('step');
    expect(r.needs).toMatchObject({ earnings: null, earningsFromMap: null });
  });
});

describe('pass 2: the five fields (prompt §2.1, §2.3)', () => {
  it('a complete form: every field filled, the match holds, the next check date set by code', () => {
    const { form } = runFill(deereForm(), fillOut());
    expect(form.state).toBe('complete');
    expect(form.fields.question).toMatchObject({ state: 'filled', text: "Will Deere's sales to farmers keep falling through next year?" });
    expect(form.fields.fact).toMatchObject({ state: 'filled', url: url(1), publishedDate: '2026-12-01' });
    expect(form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'price', value: { percent: 15, direction: 'falls', close: 400, closeDate: '2026-12-09', level: 340 } });
    expect(form.fields.peers.items.map((p) => p.symbol)).toEqual(['CAT', 'ETN']);
    expect(form.fields.nextCheck).toMatchObject({ state: 'filled', date: '2026-12-17', rule: 'first_check', earningsRead: 'ok', firstCheckSessions: FORM_FIRST_CHECK_SESSIONS, reviewSessions: FORM_REVIEW_SESSIONS });
    expect(form.match).toMatchObject({ ok: true, symbol: 'DE', findingCompany: 'DE' });
    expect(form.next).toBe('done');
    expect(form.stepsUsed).toBe(1);
  });

  it.each([
    ['the stock reports inside the first-check interval', { DE: ['2026-12-15'] }, { date: '2026-12-15', rule: 'earnings', earningsSymbol: 'DE' }],
    ['a peer reports inside it', { CAT: ['2026-12-16'] }, { date: '2026-12-16', rule: 'earnings', earningsSymbol: 'CAT' }],
    ['neither reports inside it', { DE: ['2026-12-28'] }, { date: '2026-12-17', rule: 'first_check', earningsSymbol: null }],
  ])('the next check date when %s', (_, dates, want) => {
    const { form } = runFill(deereForm(), fillOut(), { earnings: { ok: true, dates } });
    expect(form.fields.nextCheck).toMatchObject(want);
  });

  it('the model never writes the next check date: a date in "what to check" is removed, and code sets the day', () => {
    const { form, r } = runFill(deereForm(), fillOut({ whatToCheck: "Check Deere's orders on December 15. Whether orders keep falling." }));
    expect(form.fields.nextCheck.what).toBe('Whether orders keep falling.');
    expect(r.notes.map((n) => n.code)).toContain('sentence_removed:names_a_date');
    expect(form.fields.nextCheck.date).toBe('2026-12-17');
  });

  it('a fact without a date is not filled; nor one without a search link', () => {
    const undated = { ...deereFact };
    const { form } = runFill(deereForm(), fillOut({ findings: [undated, catFinding, etnFinding] }), { items: [item(1, { date: null }), item(2), item(3)] });
    expect(form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact has no publication date.' });
    const words = playerWordsFinding('Deere is selling fewer tractors.');
    const second = runFill(deereForm(), fillOut({ fact: words.findingId }), { recordFindings: [words] });
    expect(second.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact it cited is not a sourced fact from a search in this session.' });
  });

  it('a peer with no supporting finding is dropped, with its reason', () => {
    const { form } = runFill(deereForm(), fillOut({ peers: [...fillOut().peers.slice(0, 1), { name: 'Microsoft', symbol: 'MSFT', relation: 'customer', why: 'Microsoft buys nothing from Deere.', ref: 't9' }] }));
    expect(form.fields.peers.items.map((p) => p.symbol)).toEqual(['CAT']);
    expect(form.fields.peers.dropped).toEqual([{ name: 'Microsoft Corporation', symbol: 'MSFT', reason: 'No sourced finding names it.' }]);
    expect(form.fields.peers.state).toBe('not_verified');
  });

  it('a question too long is asked once more, shorter (fault 2)', () => {
    const long = `Will Deere's ${'sales to farmers and dealers across the Midwest '.repeat(3)}keep falling?`;
    const { form } = runFill(deereForm(), fillOut({ question: long }));
    expect(form.fields.question).toMatchObject({ state: 'not_verified', tooLong: true, askedShorter: true });
    expect(form.next).toBe('step'); // the question is open: another step runs
  });

  it('the one retry: a field still empty after the fills is asked once, with no search', () => {
    let form = deereForm();
    form = { ...form, searches: 3, stepsUsed: 3, steps: [step({ pass: 2, kind: 'fill' }), step({ pass: 2, kind: 'fill' }), step({ pass: 2, kind: 'fill' })] };
    expect(formStepKindOf(form)).toBe('retry');
    const prior = earlier(1, { kind: 'earnings_fact', symbol: 'DE', fact: 'Deere reported fiscal fourth-quarter sales down 11 percent.' });
    const filled = { ...form, fields: { ...form.fields, question: { ...form.fields.question, state: 'filled', text: 'Will Deere sales keep falling?' } } };
    const { form: after, r } = runFill(filled, { question: null, fact: prior.findingId, wrongIf: null, peers: [], whatToCheck: 'Whether orders keep falling.', plain: 'Deere sales fell.' },
      { kind: 'retry', items: [], recordFindings: [prior], prior: [1] });
    expect(r.findings).toEqual([]); // the retry writes no finding
    expect(after.next).toBe('done');
    expect(after.fields.fact.state).toBe('filled');
    // "could not be verified", with its reason in plain words (small thing 4)
    expect(after.fields.wrongIf).toMatchObject({ state: 'not_verified', reason: 'It was still empty after the retry.' });
    expect(after.fields.peers.state).toBe('not_verified');
    expect(after.state).toBe('incomplete');
    expect(after.searches).toBe(3);
  });

  it('a price wrong-if whose close cannot be read is not verified, with the reason; with a step left the form is not final (rule 7, review A11)', () => {
    const CLOSE_UNREAD = 'The latest close could not be read, so the price level could not be set.';
    const { r, form } = runFill(deereForm(), fillOut(), { close: { ok: false, reason: 'timeout' } });
    expect(form.fields.wrongIf).toMatchObject({ state: 'not_verified', reason: CLOSE_UNREAD });
    const onRecord = { recordFindings: r.findings, prior: [1, 2, 3] };
    // every other field was filled, so the step was called final before the close was read: it is not
    expect(form).toMatchObject({ state: 'running', next: 'step', stepsUsed: 1 });
    expect(openFieldsOf(form)).toEqual(['wrongIf']);
    expect(formStepKindOf(form)).toBe('fill');
    // the next step fills it (here: a date check) and the form completes
    const later = runFill(form, fillOut({ wrongIf: { text: 'Deere has not reported higher farm orders by the next report', check: 'date', direction: null, percent: null, date: '2027-02-15', figure: null, refs: ['t1'] } }), onRecord);
    expect(later.form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'date', value: { date: '2027-02-15' } });
    expect(later.form.state).toBe('complete');
    // on the retry the close failing again is final: not verified, with the reason
    const last = runFill(form, fillOut(), { kind: 'retry', close: { ok: false, reason: 'timeout' }, ...onRecord });
    expect(last.form.fields.wrongIf).toMatchObject({ state: 'not_verified', reason: CLOSE_UNREAD });
    expect(last.form.state).toBe('incomplete');
  });

  it('a dollar level in a wrong-if is a price target: removed', () => {
    const { form } = runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, text: "Deere's stock falls below $300", check: 'news' } }));
    expect(form.fields.wrongIf.state).toBe('not_verified');
  });

  it('a figure wrong-if\'s number must be in a cited finding or the player\'s words', () => {
    const ok = runFill(deereForm(), fillOut({ wrongIf: { text: 'sales fall more than 11 percent again', check: 'figure', direction: null, percent: null, date: null, figure: '11 percent', refs: ['t1'] } }));
    expect(ok.form.fields.wrongIf).toMatchObject({ state: 'filled', value: { figure: '11 percent' } });
    const no = runFill(deereForm(), fillOut({ wrongIf: { text: 'sales fall again', check: 'figure', direction: null, percent: null, date: null, figure: '30 percent', refs: ['t1'] } }));
    expect(no.form.fields.wrongIf.state).toBe('not_verified');
  });

  it('the earnings read failed: the first-check rule, and the form says the read failed', () => {
    const { form } = runFill(deereForm(), fillOut(), { earnings: { ok: false, reason: 'no_key' } });
    expect(form.fields.nextCheck).toMatchObject({ date: '2026-12-17', rule: 'first_check', earningsRead: 'failed' });
  });
});

describe('the match check (prompt §2.3)', () => {
  it('a form whose symbol and supporting company disagree is not complete', () => {
    const { form } = runFill(deereForm(), fillOut());
    const cat = earlier(2, { symbol: 'CAT', fact: 'Caterpillar sells tractors.' });
    const forged = { ...form, next: 'done', state: 'running', fields: { ...form.fields, fact: { ...form.fields.fact, state: 'filled', findingId: cat.findingId } } };
    const after = settleFormStep(forged, { todayEt: TODAY, step: step({ pass: 2, kind: 'retry' }), findingsById: byId([cat]), nowIso: NOW, earnings: { ok: true, dates: {} } });
    expect(after.state).toBe('incomplete');
    expect(after.match).toMatchObject({ ok: false, failedField: 'fact', findingCompany: 'CAT' });
    expect(after.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact is about another company, not Deere & Company (DE).' });
  });
  it('the agent\'s choice must be a seller on the record; the player\'s pick checks only the first two', () => {
    const rel = earlier(4, { kind: 'relationship', symbol: 'ETN', fact: 'Customer · Eaton buys parts.' });
    const fact = earlier(5, { symbol: 'ETN', fact: 'Eaton reported record orders.' });
    const base = { choice: { symbol: 'ETN', name: 'Eaton Corporation PLC', by: 'agent' }, candidates: [{ symbol: 'ETN', findingId: rel.findingId }], fields: { fact: { findingId: fact.findingId } } };
    expect(matchOf(base, byId([rel, fact]))).toMatchObject({ ok: false, failedField: 'choice', sellerRole: 'Customer' });
    expect(matchOf({ ...base, choice: { ...base.choice, by: 'player' } }, byId([rel, fact]))).toMatchObject({ ok: true });
  });
});

describe('the choice', () => {
  const choosing = () => ({ ...sentenceForm(OBS), next: 'choose', candidates: [{ symbol: 'ETN', name: 'Eaton Corporation PLC' }], context: [{ symbol: 'MSFT', name: 'Microsoft Corporation', reason: 'payer' }] });
  it('a player\'s pick of a context name is recorded as the player\'s', () => {
    const r = chooseIn(choosing(), { symbol: 'MSFT' }, { universe, names });
    expect(r.form.choice).toEqual({ symbol: 'MSFT', name: 'Microsoft Corporation', by: 'player', fromContext: true });
    expect(r.form.pass).toBe(2);
  });
  it('the agent may choose only a candidate: the first; none → refused, at no cost', () => {
    expect(chooseIn(choosing(), { agent: true }, { universe, names }).form.choice).toMatchObject({ symbol: 'ETN', by: 'agent' });
    expect(chooseIn({ ...choosing(), candidates: [] }, { agent: true }, { universe, names })).toEqual({ ok: false, reason: 'no_candidate' });
    expect(chooseIn(choosing(), { symbol: 'TSM' }, { universe, names })).toEqual({ ok: false, reason: 'not_on_list' });
  });
});

describe('steps and searches (rule 8, ruling R1)', () => {
  it('the step ceiling: never past six steps; the last is always the retry', () => {
    const f = deereForm();
    expect(formStepKindOf({ ...f, stepsUsed: FORM_STEP_MAX - 1, searches: 0 })).toBe('retry');
    expect(formStepKindOf({ ...f, stepsUsed: FORM_STEP_MAX })).toBe(null);
  });
  it('at most three searches for one idea: a ticker form runs three fills, then the retry', () => {
    let f = deereForm();
    const kinds = [];
    for (let i = 0; i < FORM_STEP_MAX && formStepKindOf(f); i += 1) {
      const kind = formStepKindOf(f);
      kinds.push(kind);
      f = { ...f, steps: [...f.steps, step({ pass: 2, kind })], stepsUsed: f.stepsUsed + 1, searches: f.searches + (kind === 'retry' ? 0 : 1), state: kind === 'retry' ? 'incomplete' : 'running' };
    }
    expect(kinds).toEqual(['fill', 'fill', 'fill', 'retry']);
    expect(f.searches).toBe(3);
  });
  it('a sentence: find, link, one fill, the retry — three searches', () => {
    const f = { ...sentenceForm(OBS), steps: [step()], stepsUsed: 1, searches: 1, pending: [{ symbol: 'ETN' }] };
    expect(formStepKindOf(f)).toBe('link');
    const chosen = { ...f, pass: 2, pending: [], choice: { symbol: 'ETN' }, steps: [step(), step({ kind: 'link' })], stepsUsed: 2, searches: 2 };
    expect(formStepKindOf(chosen)).toBe('fill');
    expect(formStepKindOf({ ...chosen, stepsUsed: 3, searches: 3 })).toBe('retry');
  });
  it('review B2: no find runs once three searches are spent; with no find made, spent searches end the form incomplete, each field with the reason', () => {
    const f = sentenceForm(OBS);
    expect(formStepKindOf({ ...f, searches: 3 })).toBe(null);
    // the searches-spent rule on its own (one failed step, so Q1's limit is not what ends it)
    const g = failedFormStep({ ...f, searches: 2 }, { step: { stepId: 's0', pass: 1, kind: 'find', searched: true, calls: 1, failed: 'output_cut_off', costUsd: 0.04 }, nowIso: NOW });
    expect(g).toMatchObject({ searches: 3, stepsUsed: 0, state: 'incomplete', next: 'done' });
    expect(g.failedSteps).toHaveLength(1);
    expect(Object.values(g.fields).map((x) => [x.state, x.reason])).toEqual(Array(5).fill(['not_verified', 'The searches for this idea were used up by steps that failed, so no company could be looked for.']));
    expect(formStepKindOf(g)).toBe(null);
    // one failed find leaves the form running, with its search kept
    const one = failedFormStep(f, { step: { searched: true, kind: 'find' }, nowIso: NOW });
    expect([one.state, one.next, one.searches, formStepKindOf(one)]).toEqual(['running', f.next, 1, 'find']);
  });
  it('the founder\'s answer to Q1: a failed step uses no step, but the second ends the form incomplete — open fields with the reason, filled ones kept, waiting candidates as context', () => {
    expect(FORM_FAILED_STEPS_MAX).toBe(2); // the reason's words say "Two"
    const WHY = 'Two steps of this form failed, so it stopped here.';
    const failed = (g, kind = 'find', searched = false) => failedFormStep(g, { step: { stepId: randomUUID(), pass: g.pass, kind, searched, calls: 1, failed: 'output_cut_off', costUsd: 0.04 }, nowIso: NOW });
    const f = sentenceForm(OBS);
    const one = failed(f);
    expect([one.state, one.next, one.stepsUsed, formStepKindOf(one)]).toEqual(['running', 'step', 0, 'find']);
    const two = failed(one);
    expect(two).toMatchObject({ state: 'incomplete', next: 'done', stepsUsed: 0, searches: 0 });
    expect(Object.values(two.fields).map((x) => [x.state, x.reason])).toEqual(Array(5).fill(['not_verified', WHY]));
    expect(two.notes.at(-1)).toMatchObject({ code: 'steps_failed', field: 'form', reason: WHY });
    expect(formStepKindOf(two)).toBe(null);
    // pass 2: a filled field stays filled; the form is incomplete all the same
    const de = deereForm();
    const filled = { ...de, fields: { ...de.fields, question: { ...de.fields.question, state: 'filled', text: 'Will Deere sell fewer tractors this year?', reason: null } } };
    const out = failed(failed(filled, 'fill', true), 'fill', true);
    expect(out).toMatchObject({ state: 'incomplete', next: 'done', searches: 2 });
    expect(out.fields.question).toMatchObject({ state: 'filled', reason: null });
    expect(out.fields.fact).toMatchObject({ state: 'not_verified', reason: WHY });
    // pass 1 with a candidate waiting for its link (no search spent by the failures): it turns to context, never left waiting
    const waiting = { ...f, steps: [step()], stepsUsed: 1, searches: 1, next: 'step', pending: [{ name: 'Eaton Corporation PLC', symbol: 'ETN', role: 'Supplier', sells: 'x', ifRight: 'gains', reason: 'link_missing', nullLink: true }] };
    const ended = failed(failed(waiting, 'link'), 'link');
    expect(ended).toMatchObject({ state: 'incomplete', next: 'done', pending: [] });
    expect(ended.context.map((c) => [c.symbol, c.reason, c.detail, c.why])).toEqual([['ETN', 'unsupported', 'steps_failed', 'Its link could not be looked for: the form stopped after its steps failed.']]);
    // a form already done keeps its state (failedOutOf reads running forms only; the route refuses any step on a done
    // form, form_done, so no failure reaches one there)
    const done = { ...de, state: 'complete', next: 'done', failedSteps: [{}] };
    expect(failed(done, 'fill').state).toBe('complete');
  });
  it('review B1: a candidate waiting for its link, its searches spent by failed link attempts, turns to context; the choice comes next', () => {
    const f = { ...sentenceForm(OBS), steps: [step()], stepsUsed: 1, searches: 2, next: 'step', flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, pending: [{ name: 'Eaton Corporation PLC', symbol: 'ETN', role: 'Supplier', sells: 'x', ifRight: 'gains', reason: 'link_not_found' }] };
    expect(formStepKindOf(f)).toBe('link');
    const g = failedFormStep(f, { step: { searched: true, pass: 1, kind: 'link' }, nowIso: NOW });
    expect(g).toMatchObject({ searches: 3, state: 'running', next: 'choose', pending: [], blocked: null });
    expect(g.context.map((c) => [c.symbol, c.reason, c.detail])).toEqual([['ETN', 'unsupported', 'searches_spent']]);
    expect(formStepKindOf(g)).toBe(null);
    // a failed attempt that did not search leaves it waiting
    expect(failedFormStep(f, { step: { searched: false, kind: 'link' }, nowIso: NOW })).toMatchObject({ searches: 2, next: 'step', pending: [{ symbol: 'ETN' }] });
    // pass 2 is never settled here: its retry needs no search
    const two = { ...deereForm(), searches: 2 };
    expect(failedFormStep(two, { step: { searched: true, kind: 'fill' }, nowIso: NOW })).toMatchObject({ searches: 3, state: 'running' });
  });
});

describe('small helpers', () => {
  it('open fields: a price wrong-if waiting for its close is not open; the next check is open until its "what"', () => {
    const f = deereForm();
    expect(openFieldsOf(f)).toEqual(['question', 'fact', 'wrongIf', 'peers', 'nextCheck']);
    const waiting = { ...f, fields: { ...f.fields, wrongIf: { ...f.fields.wrongIf, awaitingClose: true }, nextCheck: { ...f.fields.nextCheck, what: 'x' } } };
    expect(openFieldsOf(waiting)).toEqual(['question', 'fact', 'peers']);
  });
  it('the symbols a step reads names for, and the findings the prompt never trims', () => {
    expect(formSymbolsOf(fillOut(), deereForm(), { universe }).sort()).toEqual(['CAT', 'DE', 'ETN']);
    expect(formFindingIdsOf({ premise: { findingId: 'f_a' }, candidates: [{ findingId: 'f_b', linkFindingId: 'f_c' }], fields: { fact: { findingId: null }, wrongIf: { findingIds: ['f_d'] }, peers: { items: [{ findingId: 'f_e' }] } } }))
      .toEqual(['f_a', 'f_b', 'f_c', 'f_d', 'f_e']);
  });
});

// ── review A: the honesty rules on every word the form keeps, and the rules the review tightened ──

describe('review A (BUILD_RULES §2): the fixes, one row each', () => {
  it('A3: a forecast, praise, odds or a confidence word is removed from any line; a company\'s reported plan still passes', () => {
    for (const s of [
      "Deere's shares will rise as farm demand recovers.", 'Deere stock is poised to double.', 'Eaton is a great buy for this trend.',
      'Eaton is a must-own name.', 'There is a high probability Deere beats estimates.', 'Deere will definitely rebound next year.',
    ]) {
      const k = keptLinesOf(`${s} Farm orders fell.`, { scan: scanOf(), held: [] });
      // moved by task 2.2 (ruling Q-C): keptLinesOf also returns removedText, what it took out; text and removed are main's
      expect(k, s).toEqual({ text: 'Farm orders fell.', removed: ['forecast'], removedText: [{ code: 'forecast', text: s }] });
    }
    expect(keptLinesOf('Meta says it will buy 2,600 megawatts of power.', { scan: scanOf(), held: [{ fact: 'Meta says it will buy 2,600 megawatts.' }] }).removed).toEqual([]);
    // in place: a peer's why line with praise is dropped, with its reason, and the form is not complete
    const { r, form } = runFill(deereForm(), fillOut({ peers: [
      { name: 'Caterpillar', symbol: 'CAT', relation: 'competitor', why: 'Caterpillar is a great buy for this trend.', ref: 't2' },
      { name: 'Eaton', symbol: 'ETN', relation: 'supplier', why: 'Eaton supplies parts that go into Deere machines.', ref: 't3' },
    ] }));
    expect(form.fields.peers.dropped).toMatchObject([{ symbol: 'CAT', reason: 'Its line on why it moves the stock did not pass its checks.' }]);
    expect(r.notes.map((n) => n.code)).toContain('sentence_removed:forecast');
  });

  it('A4: a dollar level after reach, hit, drop below or get back to is a price target in the question and the wrong-if; a business figure is not', () => {
    const obs = 'Deere could get back to $500 a share by next year.';
    const form = { ...deereForm(), input: { text: obs, read: 'ticker', symbol: 'DE' } };
    const q = runFill(form, fillOut({ question: 'Can Deere get back to $500 by the end of next year?' }));
    expect(q.form.fields.question.state).toBe('not_verified');
    const w = runFill(deereForm(), fillOut({ wrongIf: { text: 'Deere drops below $300', check: 'news', direction: null, percent: null, date: null, figure: null, refs: ['t1'] } }));
    expect(w.form.fields.wrongIf.state).toBe('not_verified');
    expect(w.r.notes.map((n) => n.code)).toContain('sentence_removed:names_a_price');
  });

  it('A5: a price wrong-if\'s words may state only its own percent', () => {
    const { form } = runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, text: "Deere's shares fall more than 11% from today's close" } }));
    expect(form.fields.wrongIf).toMatchObject({ state: 'not_verified', value: null, reason: "The wrong-if's words state another percent than its own 15%." });
  });

  it('A6: a figure, a flow name, a context name or a dropped peer\'s name that breaks an honesty rule is not stored', () => {
    const fig = runFill(deereForm(), fillOut({ wrongIf: { text: 'sales fall more than 11 percent again', check: 'figure', direction: null, percent: null, date: null, figure: '11 percent, a strong buy', refs: ['t1'] } }));
    expect(fig.form.fields.wrongIf).toMatchObject({ state: 'not_verified', value: null });
    const r = checkFormTurn('find', findOut({
      flow: { payers: [{ name: 'Buy Nvidia now', symbol: null }], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      findings: [eatonLink], candidates: [eaton], context: [{ name: 'Nvidia (strong buy)', symbol: null, why: 'It buys power gear.' }],
    }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.flow.payers).toEqual([]);
    expect(r.form.context.map((c) => c.name)).not.toContain('Nvidia (strong buy)');
    expect(r.text).not.toMatch(/strong buy|Buy Nvidia/i);
    expect(r.notes.filter((n) => n.code === 'name_removed:forbidden')).toHaveLength(2);
    const p = runFill(deereForm(), fillOut({ peers: [...fillOut().peers, { name: 'Strong buy: Tesla', symbol: null, relation: 'competitor', why: 'x', ref: 't2' }] }));
    expect(p.form.fields.peers.dropped).toEqual([{ name: null, symbol: null, reason: "It is not on this session's stock list." }]);
  });

  it('A7: a peer\'s finding must name the chosen stock too: it supports the link between them', () => {
    const msft = { tempId: 't4', kind: 'coverage', fact: 'Microsoft reported cloud revenue growth.', symbol: 'MSFT', company: 'Microsoft', item: 3, date: null };
    const { form } = runFill(deereForm(), fillOut({
      findings: [deereFact, catFinding, msft],
      peers: [fillOut().peers[0], { name: 'Microsoft', symbol: 'MSFT', relation: 'customer', why: 'Microsoft buys machines.', ref: 't4' }],
    }));
    expect(form.fields.peers.items.map((x) => x.symbol)).toEqual(['CAT']);
    expect(form.fields.peers.dropped).toMatchObject([{ symbol: 'MSFT', reason: 'Its finding does not name Deere & Company (DE), so it does not support the link.' }]);
    expect(form.fields.peers).toMatchObject({ state: 'not_verified', reason: 'Fewer than 2 peers have a sourced finding.' });
    expect(form.state).not.toBe('complete');
  });

  it('A2: a sells line\'s number must be in its link, never only in the player\'s words; the form\'s own link line is never the dated fact', () => {
    const obs = 'Microsoft is spending $80 billion on new data centers.';
    const sells = 'Eaton sells switchgear to Microsoft, paid for out of the $80 billion budget.';
    const r = checkFormTurn('find', findOut({ flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [{ ...eaton, sells }] }),
      ctxOf({ form: sentenceForm(obs), observation: obs, items: [item(1)] }));
    // the line is removed whole; its link holds, so the candidate keeps its place on its link's own fact (the second
    // repair round, D) — the number still never stands, from the player's words or anywhere
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    expect(r.form.candidates[0]).toMatchObject({ sells: eatonLink.fact, sellsReplaced: true, sellsRemoved: ['unsupported_number'] });
    expect(contextOf(r.form, 'ETN')).toBeUndefined();
    expect(r.findings.some((f) => f.fact.includes('$80 billion'))).toBe(false);
    // a supported candidate, chosen; a fill citing its relationship finding as the fact never makes that line the fact:
    // since the third repair round (H) the citation reads as its link finding, the source that confirmed the company
    const ok = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    const settled = settleFormStep(ok.form, { todayEt: TODAY, step: step(), findingsById: byId(ok.findings), nowIso: NOW });
    const chosen = chooseIn(settled, { agent: true }, { universe, names }).form;
    const rel = ok.findings.find((f) => f.findingId === ok.form.candidates[0].findingId);
    const fill = checkFormTurn('fill', { findings: [], fact: rel.findingId, plain: 'x' }, ctxOf({ form: chosen, observation: OBS, recordFindings: ok.findings, prior: [1], items: [] }));
    const linkFinding = ok.findings.find((f) => f.findingId === ok.form.candidates[0].linkFindingId);
    // the fact shows the link finding's fact without its role, as the record's projection does (review D6)
    expect(linkFinding.fact).toBe(`Other · ${eatonLink.fact}`);
    expect(fill.form.fields.fact).toMatchObject({ state: 'filled', findingId: linkFinding.findingId, text: eatonLink.fact, fromLink: 'own_line', citedFindingId: rel.findingId });
    expect(fill.form.fields.fact.findingId).not.toBe(rel.findingId);
    expect(fill.form.fields.fact.text).not.toBe(rel.fact);
  });

  it('A9: a word from the middle of a company\'s name is not that company; a capital word no directory holds is a sentence', () => {
    for (const t of ['Software stocks', 'Power stocks', 'Water stocks', 'Gold stocks', 'Motors']) expect(readFormInput(t, { universe }).read, t).toBe('sentence');
    for (const t of ['GPU stocks', 'REIT', 'SPAC stocks']) expect(readFormInput(t, { universe: RESEARCH_SESSION_UNIVERSE }).read, t).toBe('sentence');
    expect(readFormInput('GPU', { universe })).toEqual({ read: 'sentence', symbol: null });
  });

  it('a whole name of any length is its company ("3M", "3M Company"); a fragment of two letters at the front of a name is none', () => {
    for (const t of ['3M', '3M Company']) expect(readFormInput(t, { universe }), t).toEqual({ read: 'ticker', symbol: 'MMM' });
    expect(readFormInput('Ge', { universe }).read).toBe('sentence');
    // every game company's own name finds it, but the two share classes of one name (Alphabet)
    const misses = Object.entries(GAME_COMPANY_NAMES).filter(([s, n]) => readFormInput(n, { universe }).symbol !== s).map(([s]) => s);
    expect(misses).toEqual(['GOOG', 'GOOGL']);
  });

  it('A10: a sentence past the field\'s length is left out whole and the sentences after it still count; one pointing back at it goes too', () => {
    const long = `Eaton sells ${'very '.repeat(40)}large switchgear.`;
    expect(long.length).toBeGreaterThan(200);
    // both moved by task 2.2 (ruling Q-C): keptLinesOf also returns removedText, what it took out; text and removed are main's
    expect(keptLinesOf(`${long} It pays for itself.`, { scan: scanOf(), held: [], max: 200 })).toEqual({ text: 'It pays for itself.', removed: ['too_long'], removedText: [{ code: 'too_long', text: long }] });
    expect(keptLinesOf(`${long} Both of them sell gear. Power demand is rising.`, { scan: scanOf(), held: [], max: 200 })).toEqual({
      text: 'Power demand is rising.', removed: ['too_long', 'points_back'], removedText: [{ code: 'too_long', text: long }, { code: 'points_back', text: 'Both of them sell gear.' }],
    });
    // a sells line that is all too long, its link holding: the candidate keeps its place on its link's own fact (the
    // second repair round, D); the removal is still said, and stored with its reason code
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [{ ...eaton, sells: long }] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.candidates[0]).toMatchObject({ symbol: 'ETN', sells: eatonLink.fact, sellsReplaced: true, sellsRemoved: ['too_long'] });
    expect(r.notes.map((n) => n.code)).toEqual(expect.arrayContaining(['sentence_removed:too_long', 'sells_replaced']));
    // with no link that holds, as before: context, with a reason that says its line did not pass, and its reason code
    const unlinked = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [], candidates: [{ ...eaton, sells: long, link: null }] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(contextOf(unlinked.form, 'ETN')).toMatchObject({ reason: 'sells_removed', why: 'Its line on what it sells into the idea did not pass its checks, so it is not a candidate.', sellsRemoved: ['too_long'] });
    expect(unlinked.form.candidates).toEqual([]);
  });

  it('A12: a source with no publication date never shows the premise, whatever date the model gave its finding', () => {
    const OBS_DEAL = 'Microsoft just signed a nuclear power deal.';
    const deal = { tempId: 't2', kind: 'release', fact: 'Microsoft signed a nuclear power deal.', symbol: 'MSFT', company: 'Microsoft', item: 2, date: '2026-11-20' };
    const r = checkFormTurn('find', findOut({
      premise: { state: 'shown', ref: 't2', line: 'A source shows the deal.' },
      flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink, deal], candidates: [eaton],
    }), ctxOf({ form: sentenceForm(OBS_DEAL), observation: OBS_DEAL, items: [item(1), item(2, { date: null })] }));
    expect(r.form.premise).toMatchObject({ state: 'not_shown', date: null, reason: 'The source that shows it has no date.' });
    expect(r.form.candidates).toEqual([]);
  });

  it('A13: a date wrong-if must be a day on the calendar', () => {
    const { form } = runFill(deereForm(), fillOut({ wrongIf: { text: 'Deere has not reported higher orders by then', check: 'date', direction: null, percent: null, date: '2027-02-30', figure: null, refs: ['t1'] } }));
    expect(form.fields.wrongIf).toMatchObject({ state: 'not_verified', reason: 'A date wrong-if needs a real date after today.' });
  });

  it('A14: a day in words relative to today is removed from what the next check looks at; a report\'s period is not', () => {
    const rel = runFill(deereForm(), fillOut({ whatToCheck: 'Check again next Tuesday whether orders keep falling.' }));
    expect(rel.form.fields.nextCheck).toMatchObject({ state: 'not_verified', what: null });
    expect(rel.r.notes.map((n) => n.code)).toContain('sentence_removed:names_a_date');
    const period = runFill(deereForm(), fillOut({ whatToCheck: "Whether next quarter's orders from farmers keep falling." }));
    expect(period.form.fields.nextCheck).toMatchObject({ state: 'filled', what: "Whether next quarter's orders from farmers keep falling." });
  });

  it('A15: past the context cap a name is left out with a note that says so, never silently', () => {
    const payers = Array.from({ length: 30 }, (_, i) => ({ name: `Builder ${String.fromCharCode(65 + (i % 26))}${i}`, symbol: null }));
    const r = checkFormTurn('find', findOut({ flow: { payers, bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] } }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.context).toHaveLength(24);
    const over = r.notes.filter((n) => n.code === 'context:over_cap');
    expect(over).toHaveLength(7); // six payers and the paid Eaton
    expect(over.at(-1).reason).toMatch(/^Eaton Corporation PLC \(ETN\): only 24 names are kept as context/);
  });

  it('A16: a calendar that ends inside the next 15 sessions leaves a note on the next check', () => {
    const r = checkFormTurn('fill', fillOut(), ctxOf({ form: deereForm(), observation: 'DE', items: fillItems }));
    const end = settleFormStep(r.form, {
      close: { ok: true, close: 400, date: '2027-12-09' }, earnings: { ok: true, dates: {} }, todayEt: '2027-12-10',
      step: step({ pass: 2, kind: 'fill' }), findingsById: byId(r.findings), nowIso: NOW,
    });
    expect(end.fields.nextCheck.state).toBe('filled');
    expect(end.notes.map((n) => n.code)).toContain('earnings_window_short');
  });
});

// ── the planted-bug battery at f3da41b3: a row for each bug that survived (docs/audits/20261210_RESEARCH_FORM_A_BUILD_REVIEW.md) ──

describe('the rows the planted-bug battery asked for', () => {
  it('no link step runs once three searches are spent, whatever the form holds', () => {
    const waiting = { ...sentenceForm(OBS), steps: [step()], stepsUsed: 1, pending: [{ name: 'Eaton Corporation PLC', symbol: 'ETN', role: 'Supplier', sells: 'x', ifRight: 'gains', reason: 'link_not_found' }], next: 'step' };
    expect(formStepKindOf({ ...waiting, searches: 2 })).toBe('link');
    expect(formStepKindOf({ ...waiting, searches: 3 })).toBe(null);
  });

  it('a find that spends the third search leaves no link step: an unsupported link turns to context at once and the choice comes next', () => {
    let form = sentenceForm(OBS);
    for (let i = 0; i < 2; i += 1) form = failedFormStep(form, { step: step({ failed: 'output_cut_off' }), nowIso: NOW });
    expect(form.searches).toBe(2);
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [{ ...eaton, link: 'nope' }] });
    const r = checkFormTurn('find', out, ctxOf({ form, observation: OBS, items: [item(1)] }));
    expect(r.form).toMatchObject({ pending: [], next: 'choose' });
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'unsupported', detail: 'link_not_found' });
    expect(settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW })).toMatchObject({ searches: 3, next: 'choose' });
    // the control: with a search left after the find, the candidate waits for step two
    const one = failedFormStep(sentenceForm(OBS), { step: step({ failed: 'output_cut_off' }), nowIso: NOW });
    expect(checkFormTurn('find', out, ctxOf({ form: one, observation: OBS, items: [item(1)] })).form).toMatchObject({ pending: [expect.objectContaining({ symbol: 'ETN' })], next: 'step' });
  });

  it('a business figure is not a price level: a size after the number, or a business measure before the verb', () => {
    expect(wordsFailOf("Microsoft's AI unit could reach $10 billion.")).toBe(null);
    expect(wordsFailOf("Deere's dividend could reach $2.")).toBe(null);
    expect(wordsFailOf('Deere could reach $500.')).toBe('names_a_price'); // the control: a level with neither
  });

  it('the confidence words: "bound to", "sure to", "certain to", "a safe bet"', () => {
    for (const s of ['Deere is bound to recover from the slump.', 'Eaton looks sure to win more orders.', 'Orders were certain to fall.', 'Eaton is a safe bet in this trend.']) {
      expect(wordsFailOf(s), s).toBe('forecast');
    }
  });

  it('a count of days, weeks or sessions from today is a date in what the next check looks at', () => {
    for (const s of ['Check again in three sessions whether orders keep falling.', 'Whether orders keep falling after two trading days.']) {
      const { r, form } = runFill(deereForm(), fillOut({ whatToCheck: s }));
      expect(form.fields.nextCheck, s).toMatchObject({ state: 'not_verified', what: null });
      expect(r.notes.map((n) => n.code), s).toContain('sentence_removed:names_a_date');
    }
  });

  it('the 365 days: a premise 365 days old is shown, 366 days old is stale', () => {
    const OBS_DEAL = 'Microsoft just signed a nuclear power deal.';
    const premiseOn = (n, day) => {
      const f = earlier(n, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft signed a nuclear power deal.', date: `${day}T00:00:00.000Z` });
      return checkFormTurn('find', findOut({
        premise: { state: 'shown', ref: f.findingId, line: 'A source shows the deal.' },
        flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton],
      }), ctxOf({ form: sentenceForm(OBS_DEAL), observation: OBS_DEAL, recordFindings: [f], prior: [[n, `${day}T00:00:00.000Z`]], items: [item(1)] })).form.premise;
    };
    expect(premiseOn(11, '2025-12-10')).toMatchObject({ state: 'shown', ageDays: 365 });
    expect(premiseOn(12, '2025-12-09')).toMatchObject({ state: 'stale', ageDays: 366 });
    expect(premiseOn(13, '2025-11-05')).toMatchObject({ state: 'stale', ageDays: 400 });
  });

  it('a link from a search in another session does not support a candidate; the same link searched in this session does', () => {
    const old = earlier(14, { kind: 'relationship', symbol: 'ETN', fact: 'Eaton supplies switchgear to data center builders.' });
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, candidates: [{ ...eaton, link: old.findingId }] });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [old], items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toMatchObject([{ symbol: 'ETN', reason: 'link_not_from_search' }]);
    const here = checkFormTurn('find', out, ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [old], prior: [14], items: [item(1)] }));
    expect(here.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
  });

  it('a fourth supported seller is context, over the limit, never dropped silently', () => {
    const four = [['ETN', 'Eaton', 1], ['GEV', 'GE Vernova', 2], ['PWR', 'Quanta Services', 3], ['CEG', 'Constellation Energy', 4]];
    const r = checkFormTurn('find', findOut({
      flow: { payers: [], bought: 'x', paid: four.map(([symbol, name]) => ({ name, symbol })) },
      findings: four.map(([symbol, name, n]) => ({ tempId: `t${n}`, kind: 'relationship', fact: `${name} sells power gear to data center builders.`, symbol, company: name, item: n, date: null })),
      candidates: four.map(([symbol, name, n]) => ({ name, symbol, role: 'Supplier', sells: `${name} sells power gear that data center builders pay for.`, ifRight: 'gains', link: `t${n}` })),
    }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1), item(2), item(3), item(4)] }));
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['ETN', 'GEV', 'PWR']);
    expect(contextOf(r.form, 'CEG')).toMatchObject({ reason: 'over_limit' });
  });

  it('a fact about another company is refused when it is cited, with the reason', () => {
    const { r } = runFill(deereForm(), fillOut({ fact: 't2' }));
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact is not about Deere & Company (DE).' });
  });

  it('a price wrong-if takes its percent from the list only (ruling R6)', () => {
    const { form } = runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, text: "Deere's shares fall sharply from today's close", percent: 12 } }));
    expect(form.fields.wrongIf).toMatchObject({ state: 'not_verified', value: null, reason: 'A price wrong-if needs a direction and a percent from the list.' });
  });

  it('a date wrong-if on today is refused: its date must be after today', () => {
    const w = (date) => runFill(deereForm(), fillOut({ wrongIf: { text: 'Deere has not reported higher orders by then', check: 'date', direction: null, percent: null, date, figure: null, refs: ['t1'] } })).form.fields.wrongIf;
    expect(w(TODAY)).toMatchObject({ state: 'not_verified', reason: 'A date wrong-if needs a real date after today.' });
    expect(w('2026-12-11')).toMatchObject({ state: 'filled', value: { date: '2026-12-11' } });
  });

  it('a peer may not rest on the form\'s own line about another candidate', () => {
    const gevLink = { tempId: 't2', kind: 'relationship', fact: 'GE Vernova sells gas turbines to data center builders.', symbol: 'GEV', company: 'GE Vernova', item: 2, date: null };
    const gev = { name: 'GE Vernova', symbol: 'GEV', role: 'Supplier', sells: 'GE Vernova sells turbines that run beside Eaton switchgear.', ifRight: 'gains', link: 't2' };
    const ok = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }, { name: 'GE Vernova', symbol: 'GEV' }] }, findings: [eatonLink, gevLink], candidates: [eaton, gev] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1), item(2)] }));
    expect(ok.form.candidates.map((c) => c.symbol)).toEqual(['ETN', 'GEV']);
    const settled = settleFormStep(ok.form, { todayEt: TODAY, step: step(), findingsById: byId(ok.findings), nowIso: NOW });
    const chosen = chooseIn(settled, { agent: true }, { universe, names }).form;
    const own = ok.form.candidates[1].findingId;
    const fill = checkFormTurn('fill', { findings: [], peers: [{ name: 'GE Vernova', symbol: 'GEV', relation: 'competitor', why: 'GE Vernova sells gear beside Eaton.', ref: own }], plain: 'x' },
      ctxOf({ form: chosen, observation: OBS, recordFindings: ok.findings, prior: [1, 2], items: [] }));
    expect(fill.form.fields.peers.dropped).toMatchObject([{ symbol: 'GEV', reason: 'No sourced finding names it.' }]);
  });

  it('the numbers the rulings set: six steps, three searches, a 2,000-token reply, 365 days, and the percents 10, 15, 20 and 25', () => {
    expect([FORM_STEP_MAX, FORM_SEARCHES_MAX, FORM_STEP_OUTPUT_TOKENS, FORM_PREMISE_STALE_DAYS]).toEqual([6, 3, 2000, 365]);
    expect(FORM_PRICE_MOVE_PERCENTS).toEqual([10, 15, 20, 25]);
  });
});

describe('review round 2 (BUILD_RULES §2): the fixes, one row each', () => {
  const hdForm = () => openingFormOf({ text: 'HD', input: { read: 'ticker', symbol: 'HD' }, universe, names, nowIso: NOW });
  const hdFact = { tempId: 't1', kind: 'earnings_fact', fact: 'Home Depot reported quarterly sales down 2 percent.', symbol: 'HD', company: 'Home Depot', item: 1, date: null };
  const hdFill = (over = {}) => fillOut({
    findings: [hdFact, ...(over.findings ?? [])],
    question: 'Will Home Depot keep selling less to home builders next year?',
    wrongIf: { text: "Home Depot's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
    whatToCheck: 'Whether Home Depot sales keep falling.',
    plain: 'Home Depot reported lower sales.',
    ...over,
  });

  it('R2-1: a stock price target is refused however it is worded; the verb\'s subject decides, not a business word earlier on', () => {
    for (const s of [
      'After strong earnings, can Deere get back to $500?', 'After its earnings report, Deere drops below $300.', 'Following weak orders, Deere drops below $300.',
      'Will Nvidia shares double to $300?', 'Will booming AI sales take Nvidia to $200 by next year?', 'Will Nvidia be a $300 stock by next year?',
      'Will Deere stock reach 500 dollars by the end of next year?', 'Can Nvidia get to $200?', 'Could Deere reach $500 a share?', 'Will Deere reach $500 to $550?',
    ]) expect(wordsFailOf(s), s).toBe('names_a_price');
  });

  it('R2-2: a commodity\'s, a product\'s or a contract\'s price is no stock level: a unit after it, or a market price as the subject', () => {
    for (const s of [
      'Oil prices drop below $60 a barrel.', 'Gold falls below $2,400 an ounce.', 'Halliburton grew while crude is above $80 a barrel.',
      'Wholesale power was above $100 per megawatt-hour last summer.', "Lilly's list price is around $1,060 a month.", 'Eaton won an agreement worth $900,000 to supply switchgear.',
      'Oil prices could still drop below $60.', 'Bitcoin tops $100,000 for the first time.', 'The market is expected to reach $23-24 billion by 2030.',
      "Lilly's Zepbound could reach $1,000 a month.", 'Each Nvidia GPU could top $30,000 apiece.', 'Uber rides could climb to $40 per trip.',
    ]) expect(wordsFailOf(s), s).toBe(null);
    // in place: a sells line with the crude price stays a candidate's line; the figure wrong-if on the oil price is filled
    const halLink = { tempId: 't1', kind: 'relationship', fact: 'Halliburton sells well services to oil producers while crude is above $80 a barrel.', symbol: 'HAL', company: 'Halliburton', item: 1, date: null };
    const hal = { name: 'Halliburton', symbol: 'HAL', role: 'Supplier', sells: 'Halliburton sells well services to oil producers while crude is above $80 a barrel.', ifRight: 'gains', link: 't1' };
    const OBS_OIL = 'Oil companies are paying more for drilling and well services.';
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Halliburton', symbol: 'HAL' }] }, findings: [halLink], candidates: [hal] }),
      ctxOf({ form: sentenceForm(OBS_OIL), observation: OBS_OIL, items: [item(1)] }));
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['HAL']);
    const oil = { tempId: 't4', kind: 'coverage', fact: 'Oil traded near $60 a barrel in November.', symbol: null, company: null, item: 4, date: null };
    const { form } = runFill(deereForm(), fillOut({ findings: [deereFact, catFinding, etnFinding, oil], wrongIf: { text: 'Oil falls below $60 a barrel and farm incomes drop', check: 'figure', direction: null, percent: null, date: null, figure: '$60 a barrel', refs: ['t4'] } }), { items: [...fillItems, item(4)] });
    expect(form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'figure', value: { figure: '$60 a barrel' } });
  });

  it('R2-3: a price wrong-if keeps the words of its move ("were to fall"); the same words elsewhere are still a forecast', () => {
    const { form } = runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, text: "Deere's shares were to fall more than 15% from today's close" } }));
    expect(form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'price', text: "Deere's shares were to fall more than 15% from today's close", value: { level: 340 } });
    expect(wordsFailOf("Deere's shares were to fall more than 15% from today's close")).toBe('forecast');
    const news = runFill(deereForm(), fillOut({ wrongIf: { text: "Deere's shares were to fall after its next report", check: 'news', direction: null, percent: null, date: null, figure: null, refs: ['t1'] } })).form;
    expect(news.fields.wrongIf).toMatchObject({ state: 'not_verified' });
  });

  it('R2-4: a confidence word in the question is refused with its reason', () => {
    const { form } = runFill(deereForm(), fillOut({ question: 'Will Deere definitely keep selling fewer tractors next year?' }));
    expect(form.fields.question).toMatchObject({ state: 'not_verified', text: null, reason: 'The question made a forecast or used a confidence word.' });
  });

  it('R2-5: a price wrong-if may state no other percent, in digits, in words, as a share of the price or a multiple', () => {
    const w = (text, percent = 15) => runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, text, percent } })).form.fields.wrongIf;
    for (const [text, percent] of [
      ["Deere's shares fall more than eleven percent from today's close", 15], ["Deere's shares fall by half from today's close", 15],
      ["Deere's shares fall by more than a fifth from today's close", 10], ["Deere's shares halve from today's close", 15],
    ]) expect(w(text, percent), text).toMatchObject({ state: 'not_verified', reason: `The wrong-if's words state another percent than its own ${percent}%.` });
    for (const [text, percent] of [
      ["Deere's shares fall more than fifteen percent from today's close", 15], ["Deere's shares fall by a quarter from today's close", 25],
      ["Deere's shares fall more than 15% in a quarter from today's close", 15],
    ]) expect(w(text, percent), text).toMatchObject({ state: 'filled', value: { percent } });
  });

  it('R2-6: a peer\'s finding names the chosen stock by its name, never by an ordinary word of it ("home")', () => {
    const len = { tempId: 't2', kind: 'coverage', fact: "Lennar's home deliveries rose this year.", symbol: 'LEN', company: 'Lennar', item: 2, date: null };
    const low = { tempId: 't3', kind: 'coverage', fact: "Lowe's said comparable sales fell 2 percent as home improvement spending slowed.", symbol: 'LOW', company: "Lowe's", item: 3, date: null };
    const peers = [
      { name: 'Lennar', symbol: 'LEN', relation: 'customer', why: 'Lennar builds homes.', ref: 't2' },
      { name: "Lowe's", symbol: 'LOW', relation: 'competitor', why: "Lowe's sells to the same shoppers.", ref: 't3' },
    ];
    const { form } = runFill(hdForm(), hdFill({ findings: [len, low], peers }));
    expect(form.fields.peers.items).toEqual([]);
    expect(form.fields.peers.dropped.map((d) => [d.symbol, d.reason])).toEqual([
      ['LEN', 'Its finding does not name The Home Depot Inc (HD), so it does not support the link.'], ['LOW', 'Its finding does not name The Home Depot Inc (HD), so it does not support the link.'],
    ]);
    expect(form.state).not.toBe('complete');
    // the control: findings that name Home Depot support both
    const len2 = { ...len, fact: "Lennar's home deliveries rose, and Home Depot sells to its builders." };
    const low2 = { ...low, fact: "Lowe's competes with Home Depot for home improvement shoppers." };
    expect(runFill(hdForm(), hdFill({ findings: [len2, low2], peers })).form.fields.peers.items.map((p) => p.symbol)).toEqual(['LEN', 'LOW']);
  });

  it('round 2, the refuter\'s own find, under the founder\'s answer to Q4: a link reads the strict name test, as the dated fact does', () => {
    // round 3 left a link on namesCompany, "the existing name check" of prompt §2.1, which read "Markets" of Robinhood
    // Markets; the founder's answer to Q4 (the repair round) puts the link on the strict test the fact, the peers and the
    // match read: an industry finding supports no link.
    const OBS_T = 'Regular people are trading stocks and crypto more than ever.';
    const hood = { name: 'Robinhood', symbol: 'HOOD', role: 'Product owner', sells: 'Robinhood runs a trading app that earns fees on trades.', ifRight: 'gains', link: 't1' };
    const linkOn = (fact) => checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Robinhood', symbol: 'HOOD' }] }, findings: [{ tempId: 't1', kind: 'coverage', fact, symbol: null, company: null, item: 1, date: null }], candidates: [hood] }),
      ctxOf({ form: sentenceForm(OBS_T), observation: OBS_T, items: [item(1)] })).form;
    const industry = 'Retail trading in U.S. stock markets hit a record this year.';
    expect(linkOn(industry).candidates).toEqual([]);
    expect(linkOn(industry).pending).toMatchObject([{ symbol: 'HOOD', reason: 'link_other_company' }]);
    expect(namesStockOf(industry, { symbol: 'HOOD', name: names.HOOD })).toBe(false);
    expect(linkOn("Robinhood's trading volumes hit a record this year.").candidates.map((c) => c.symbol)).toEqual(['HOOD']);
    // a finding that names neither, by either test, supports no link
    expect(linkOn('Retail trading hit a record this year.').pending).toMatchObject([{ symbol: 'HOOD', reason: 'link_other_company' }]);
    // the dated fact: "Home prices" is not The Home Depot
    const homes = { tempId: 't4', kind: 'coverage', fact: 'Home prices rose 3 percent in November, a housing report showed.', symbol: null, company: null, item: 4, date: null };
    const { r } = runFill(hdForm(), hdFill({ findings: [homes], fact: 't4' }), { items: [...fillItems, item(4)] });
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact is not about The Home Depot Inc (HD).' });
  });

  it('round 2: the match check reads the strict name test too', () => {
    const home = earlier(21, { fact: 'Home prices rose 3 percent in November, a housing report showed.' });
    const depot = earlier(22, { fact: 'Home Depot reported quarterly sales down 2 percent.' });
    const formOn = (f) => ({ ...hdForm(), fields: { ...hdForm().fields, fact: { ...hdForm().fields.fact, state: 'filled', findingId: f.findingId } } });
    expect(matchOf(formOn(home), byId([home]))).toMatchObject({ ok: false, failedField: 'fact' });
    expect(matchOf(formOn(depot), byId([depot]))).toMatchObject({ ok: true, symbol: 'HD', findingCompany: 'HD' });
  });

  it('round 2: the strict name test — a possessive, a security type, an everyday name, a run one company alone holds', () => {
    const yes = [
      ['META', "Meta's capital spending rose."], ['HD', "Home Depot's sales fell."], ['GEV', 'GE Vernova sells gas turbines.'], ['SCHW', "Schwab's clients traded more."],
      ['GOOGL', 'Google signed a power deal.'], ['NVDA', 'NVDA fell.'], ['LOW', "Lowe's raised its outlook."],
    ];
    const no = [
      ['HD', 'Home prices rose.'], ['HOOD', 'Stock markets rose.'], ['CMG', 'Mexican restaurant chains raised prices.'], ['CEG', 'Constellation signed a deal.'],
      ['AMAT', 'Materials firms stand to gain.'], ['GE', 'An aerospace business grew.'],
    ];
    for (const [symbol, text] of yes) expect(namesStockOf(text, { symbol, name: names[symbol] }), `${symbol}: ${text}`).toBe(true);
    for (const [symbol, text] of no) expect(namesStockOf(text, { symbol, name: names[symbol] }), `${symbol}: ${text}`).toBe(false);
    // a run only Monster Beverage holds, in lower case, is an ordinary word; with its capital it is the company
    expect(namesStockOf('Nvidia had a monster quarter.', { symbol: 'MNST', name: 'Monster Beverage Corporation' })).toBe(false);
    expect(namesStockOf('Monster raised its prices.', { symbol: 'MNST', name: 'Monster Beverage Corporation' })).toBe(true);
  });

  it('R2-7: a word another listed name holds anywhere means none; a whole name or a leading word one company alone holds means it', () => {
    for (const t of ['Edison', 'Morgan', 'Martin']) expect(lookupGameName(t), t).toBe(null);
    expect(lookupGameName('Air', { research: true })).toBe(null); // Delta Air Lines holds it in the directory
    for (const [t, s] of [['Chipotle', 'CMG'], ['Southern Company', 'SO'], ['3M', 'MMM'], ['Home Depot', 'HD'], ['Google', 'GOOGL']]) expect(lookupGameName(t), t).toBe(s);
    // a game session reads the game's names only: no other game company holds "Intuitive"; the directory's Intuitive Machines does
    expect([lookupGameName('Intuitive'), lookupGameName('Intuitive', { research: true })]).toEqual(['ISRG', null]);
    // a leading fragment under three letters is no name ("DR" of DR Horton, "T" of T-Mobile US)
    for (const t of ['DR', 'T']) expect(lookupGameName(t), t).toBe(null);
  });

  it('R2-9: a pending name past the context cap is left out with the cap\'s own note, never called context', () => {
    const full = Array.from({ length: 24 }, (_, i) => ({ name: `Company ${i}`, symbol: null, role: null, findingId: null, reason: 'off_list', detail: null, why: 'x', line: null }));
    const f = { ...sentenceForm(OBS), steps: [step()], stepsUsed: 1, searches: 2, next: 'step', context: full, flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, pending: [{ name: 'Eaton Corporation PLC', symbol: 'ETN', role: 'Supplier', sells: 'x', ifRight: 'gains', reason: 'link_not_found' }] };
    const g = failedFormStep(f, { step: { searched: true, pass: 1, kind: 'link' }, nowIso: NOW });
    expect(g).toMatchObject({ searches: 3, next: 'choose', pending: [] });
    expect(contextOf(g, 'ETN')).toBe(undefined);
    expect(g.notes.filter((n) => n.field === 'candidates').map((n) => n.code)).toEqual(['context:over_cap']);
  });

  it('R2-10: one payer written twice ("Meta", "Facebook") is one entry of the flow', () => {
    const OBS_M = 'Meta is buying huge amounts of electricity for its data centers.';
    const r = checkFormTurn('find', findOut({ flow: { payers: [{ name: 'Meta', symbol: 'META' }, { name: 'Facebook', symbol: null }], bought: 'power', paid: [] } }),
      ctxOf({ form: sentenceForm(OBS_M), observation: OBS_M, items: [item(1)] }));
    expect(r.form.flow.payers.map((p) => p.symbol)).toEqual(['META']);
  });
});

describe('review round 3 (BUILD_RULES §2): the fixes, one row each', () => {
  const RU = RESEARCH_SESSION_UNIVERSE;
  const rnames = { ...names, TSM: RESEARCH_DIRECTORY.TSM[0] };
  const soForm = () => openingFormOf({ text: 'SO', input: { read: 'ticker', symbol: 'SO' }, universe, names, nowIso: NOW });
  const OBS_DE = "Deere's share price could get back to $500 after strong earnings.";
  const deereSaid = () => ({ ...deereForm(), input: { text: OBS_DE, read: 'sentence', symbol: null } });

  it('R3-1: the stock\'s own price as the subject is a price target; a commodity\'s or a market\'s price is not', () => {
    const { form } = runFill(deereSaid(), fillOut({ question: "Will Deere's share price get back to $500 after strong earnings?" }));
    expect(form.fields.question).toMatchObject({ state: 'not_verified', reason: 'The question named a price target.' });
    for (const s of ["Will Nvidia's share price get back to $150?", 'Lowe\'s stock price can get back to $280.', "Will the stock's value recover to $150?", "Delta's stock price will rebound to $65 once summer travel peaks."]) {
      expect(wordsFailOf(s), s).toBe('names_a_price');
    }
    for (const s of ['The oil price falls below $60.', 'Uranium spot prices hit $100.', 'Corn futures fall below $4.', 'Offshore rig day rates could reach $500,000.']) expect(wordsFailOf(s), s).toBe(null);
  });

  it('R3-2: a time after the level is no unit ("a second time", "a year after", "every time"); "per ADR" is the stock\'s own', () => {
    const { form } = runFill(deereSaid(), fillOut({ question: 'Will Deere hit $500 a second time after strong earnings?' }));
    expect(form.fields.question).toMatchObject({ state: 'not_verified', reason: 'The question named a price target.' });
    for (const s of ['Can Deere get back to $500 a year after the drop?', 'Will Vistra reach $200 a few weeks after the deal?', 'Will Robinhood reach $60 every time crypto rallies?', "Will TSMC's ADR reach $220 per ADR?"]) {
      expect(wordsFailOf(s), s).toBe('names_a_price');
    }
    expect(wordsFailOf("Lilly's Zepbound could reach $1,000 a month.")).toBe(null); // the control: a unit is still a unit
  });

  it('R3-3: something pushed to a level is the stock only when the stock is what is pushed', () => {
    const OBS_H = 'People are spending more on home repairs.';
    const hdLink = { tempId: 't1', kind: 'relationship', fact: 'Tariffs drove lumber to $700, and Home Depot sells lumber to contractors.', symbol: 'HD', company: 'Home Depot', item: 1, date: null };
    const hd = { name: 'Home Depot', symbol: 'HD', role: 'Product owner', sells: 'Home Depot sells lumber to contractors, and tariffs drove lumber to $700.', ifRight: 'gains', link: 't1' };
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Home Depot', symbol: 'HD' }] }, findings: [hdLink], candidates: [hd] }),
      ctxOf({ form: sentenceForm(OBS_H), observation: OBS_H, items: [item(1)] }));
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['HD']);
    for (const s of ["Strong demand pushed Delta's average fare to $410.", 'Higher rates push mortgage payments above $3,000.', 'Strong demand pushed its average ticket to $90.']) expect(wordsFailOf(s), s).toBe(null);
    for (const s of ['Will booming AI sales take Nvidia to $200 by next year?', 'Can buybacks send Robinhood shares above $60?']) expect(wordsFailOf(s), s).toBe('names_a_price'); // the control
  });

  it('R3-4: a business figure after "stock" is no level; a market\'s own price is no stock price', () => {
    const OBS7 = 'Regular people are trading stocks and crypto more than ever.';
    const sells = 'Robinhood earns fees when people trade; its stock trading revenue rose above $200 million last quarter.';
    const link = { tempId: 't1', kind: 'relationship', fact: sells, symbol: 'HOOD', company: 'Robinhood', item: 1, date: null };
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'trades', paid: [{ name: 'Robinhood', symbol: 'HOOD' }] }, findings: [link], candidates: [{ name: 'Robinhood', symbol: 'HOOD', role: 'Product owner', sells, ifRight: 'gains', link: 't1' }] }),
      ctxOf({ form: sentenceForm(OBS7), observation: OBS7, items: [item(1)] }));
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['HOOD']);
    const oil = { tempId: 't4', kind: 'coverage', fact: 'Oil traded near $60 a barrel in November.', symbol: null, company: null, item: 4, date: null };
    const { form } = runFill(deereForm(), fillOut({ findings: [deereFact, catFinding, etnFinding, oil], wrongIf: { text: 'The oil price falls below $60 and farm incomes drop', check: 'figure', direction: null, percent: null, date: null, figure: '$60', refs: ['t4'] } }), { items: [...fillItems, item(4)] });
    expect(form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'figure' });
  });

  it('R3-5: a period or a count is no share of the price ("half-year", "double-digit", "doubled its dividend")', () => {
    const w = (text, percent = 15) => runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, text, percent } })).form.fields.wrongIf;
    for (const [text, percent] of [
      ["Deere's shares post a double-digit drop of more than 15% from today's close", 15], ["Deere's shares fall by double digits, more than 15%, from today's close", 15],
      ["Deere's shares fall more than 15% from today's close by half-year results", 15], ["Deere's shares fall more than 15% from today's close by third-quarter results", 15],
      ["Deere's shares fall more than 15% from today's close even after it doubled its dividend", 15], ["Deere's shares fall more than 20% from today's close before the next Bitcoin halving", 20],
      // the round-3 refuter's shapes ("as orders fall by a third" is read since round 4: R4-4's trade)
      ["Deere's shares fall more than 15% from today's close as a quarter of the dealers cut orders", 15],
      ["Deere's shares fall more than 15% from today's close by quarter-end", 15],
    ]) expect(w(text, percent), text).toMatchObject({ state: 'filled', value: { percent } });
    expect(w("Deere's shares lose two-thirds of their value from today's close")).toMatchObject({ state: 'not_verified' }); // the control
    expect(w("Deere's shares halve from today's close")).toMatchObject({ state: 'not_verified' }); // the control
  });

  it('R3-6: a name is written as it is listed, not inside another\'s, and a place is no company ("Taiwan", "the southern U.S.", "Norfolk Southern")', () => {
    // T5 on the research list: a fact and two peers that name Taiwan, never TSMC
    const tsm = openingFormOf({ text: 'TSM', input: { read: 'ticker', symbol: 'TSM' }, universe: RU, names: rnames, nowIso: NOW });
    const fact = { tempId: 't1', kind: 'coverage', fact: "Taiwan's exports of chips rose 20 percent in November, the finance ministry said.", symbol: null, company: null, item: 1, date: null };
    const nv = { tempId: 't2', kind: 'coverage', fact: 'Nvidia shifted more server assembly to Taiwan this year.', symbol: 'NVDA', company: 'Nvidia', item: 2, date: null };
    const aapl = { tempId: 't3', kind: 'coverage', fact: 'Apple opened a new design center in Taiwan.', symbol: 'AAPL', company: 'Apple', item: 3, date: null };
    const r = checkFormTurn('fill', fillOut({
      findings: [fact, nv, aapl], fact: 't1', question: 'Will chip exports keep rising for Taiwan Semiconductor Manufacturing next year?',
      wrongIf: { text: "Taiwan Semiconductor Manufacturing's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
      peers: [{ name: 'Nvidia', symbol: 'NVDA', relation: 'customer', why: 'Nvidia buys chips made in Taiwan.', ref: 't2' }, { name: 'Apple', symbol: 'AAPL', relation: 'customer', why: 'Apple buys chips made in Taiwan.', ref: 't3' }],
      whatToCheck: 'Whether chip exports keep rising.', plain: 'Chip exports rose.',
    }), { ...ctxOf({ form: tsm, observation: 'TSM', items: fillItems }), universe: RU, names: rnames });
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified' });
    expect(r.form.fields.peers.items).toEqual([]);
    // the game list's SO: "the southern U.S." and "Norfolk Southern" are not Southern Company
    const south = { tempId: 't1', kind: 'coverage', fact: 'Utilities across the southern U.S. reported record summer power demand.', symbol: null, company: null, item: 1, date: null };
    const nee = { tempId: 't2', kind: 'coverage', fact: 'NextEra and Norfolk Southern both expanded in the southern states.', symbol: 'NEE', company: 'NextEra Energy', item: 2, date: null };
    const { r: s } = runFill(soForm(), fillOut({
      findings: [south, nee], fact: 't1', question: 'Will power demand keep rising for Southern Company next year?',
      wrongIf: { text: "Southern Company's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
      peers: [{ name: 'NextEra Energy', symbol: 'NEE', relation: 'competitor', why: 'NextEra sells power in the same region.', ref: 't2' }],
      whatToCheck: 'Whether summer power demand keeps rising.', plain: 'Power demand rose.',
    }));
    expect(s.form.fields.fact).toMatchObject({ state: 'not_verified' });
    expect(s.form.fields.peers.items).toEqual([]);
    // the controls: the company written as it is listed
    for (const [sym, text] of [['SO', "Southern's dividend rose."], ['SO', 'Southern Company raised its outlook.'], ['TSM', 'TSMC raised its outlook.'], ['TSM', 'Taiwan Semiconductor raised its outlook.'], ['MMM', '3M cut jobs.']]) {
      expect(namesStockOf(text, { symbol: sym, name: rnames[sym] }), `${sym}: ${text}`).toBe(true);
    }
    for (const [sym, text] of [['SO', 'Norfolk Southern said coal shipments rose.'], ['MTCH', "Deere's orders did not match its forecast."], ['V', 'Many engineers work on an H-1B visa.'], ['BKNG', 'Airline booking trends stayed strong.']]) {
      expect(namesStockOf(text, { symbol: sym, name: rnames[sym] ?? RESEARCH_DIRECTORY[sym]?.[0] }), `${sym}: ${text}`).toBe(false);
    }
    // an everyday name too is read as it is listed: "Micron", never "a micron"
    const mu = { symbol: 'MU', name: rnames.MU ?? RESEARCH_DIRECTORY.MU[0] };
    expect([namesStockOf('Chip makers etch features smaller than a micron.', mu), namesStockOf('Micron raised its outlook.', mu)]).toEqual([false, true]);
  });

  it('R3-7, under the founder\'s answer to Q4: a bare shared name ("Constellation") supports no link and fills no fact; the whole name does both', () => {
    const OBS4 = 'Big tech companies are signing deals to buy nuclear power.';
    const ceg = { name: 'Constellation Energy', symbol: 'CEG', role: 'Product owner', sells: 'Constellation sells nuclear power to tech companies under long contracts.', ifRight: 'gains', link: 't1' };
    const said = 'Constellation signed a 20-year deal to sell the output of its Clinton nuclear plant.';
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'power', paid: [{ name: 'Constellation Energy', symbol: 'CEG' }] }, findings: [{ tempId: 't1', kind: 'coverage', fact: said, symbol: null, company: null, item: 1, date: null }], candidates: [ceg] }),
      ctxOf({ form: sentenceForm(OBS4), observation: OBS4, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toMatchObject([{ symbol: 'CEG', reason: 'link_other_company' }]);
    const whole = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'power', paid: [{ name: 'Constellation Energy', symbol: 'CEG' }] }, findings: [{ tempId: 't1', kind: 'coverage', fact: 'Constellation Energy signed a 20-year deal to sell the output of its Clinton nuclear plant.', symbol: null, company: null, item: 1, date: null }], candidates: [ceg] }),
      ctxOf({ form: sentenceForm(OBS4), observation: OBS4, items: [item(1)] }));
    expect(whole.form.candidates.map((c) => c.symbol)).toEqual(['CEG']);
    // the strict test: Constellation Brands is listed too, so a bare "Constellation" names neither
    expect(namesStockOf(said, { symbol: 'CEG', name: names.CEG })).toBe(false);
    expect(namesStockOf('Constellation Energy signed a 20-year deal.', { symbol: 'CEG', name: names.CEG })).toBe(true);
  });

  it('R3-8: a question that asks for a confidence ("Is Deere bound to …") is refused; an honest one is not', () => {
    for (const q of ['Is Deere bound to sell fewer tractors next year?', 'Are farmers certain to buy fewer Deere tractors next year?']) {
      expect(runFill(deereForm(), fillOut({ question: q })).form.fields.question, q).toMatchObject({ state: 'not_verified', reason: 'The question made a forecast or used a confidence word.' });
    }
    expect(runFill(deereForm(), fillOut({ question: 'Is Deere selling fewer tractors to farmers this year?' })).form.fields.question).toMatchObject({ state: 'filled' });
  });

  it('R3-9: a letter whose lower case is longer shifts no index; a left single quote is an apostrophe', () => {
    expect(namesStockOf("İş Bank said Meta's spending rose.", { symbol: 'META', name: names.META })).toBe(true);
    expect(namesStockOf('Lowe‘s cut its outlook.', { symbol: 'LOW', name: names.LOW })).toBe(true);
  });
});

describe('review round 4 (BUILD_RULES §2): the fixes, one row each', () => {
  const OBS_DE = "Deere's share price could get back to $500 after strong earnings.";
  const deereSaid = () => ({ ...deereForm(), input: { text: OBS_DE, read: 'sentence', symbol: null } });

  it('R4-1: a stock taken to a level by its name or with "stock"/"shares" is a price target; a lower-case thing pushed is not', () => {
    for (const s of ["Will AI demand push Nvidia's stock to $200 next year?", 'Can buybacks take Home Depot shares back to $400?', 'Could data center orders lift GE Vernova to $800?',
      "Will strong earnings send the company's stock to $500?", 'Can a pill launch take Eli Lilly to $1,200?', "Will HBM sales drive Micron's shares to $250?", 'Can buybacks push its stock to $90?',
      'Will the restart deal take Constellation Energy to $400?', 'Strong orders could push Deere back to $500.']) expect(wordsFailOf(s), s).toBe('names_a_price');
    const { form } = runFill(deereSaid(), fillOut({ question: "Will strong earnings push Deere's stock back to $500?" }));
    expect(form.fields.question).toMatchObject({ state: 'not_verified', reason: 'The question named a price target.' });
    // the controls: R3-3's honest lines, and a commodity written with a capital
    for (const s of ['Tariffs drove lumber to $700.', 'Strong demand pushed its average ticket to $90.', "Strong demand pushed Delta's average fare to $410.", 'Higher rates push mortgage payments above $3,000.',
      'The cold snap pushed Brent to $90 a barrel.', 'The cold snap pushed Brent above $90.']) expect(wordsFailOf(s), s).toBe(null);
  });

  it('R4-2: a plural "prices", "values" or "rates" is a market\'s ("home prices"), unless "share" or "stock" is just before it', () => {
    for (const s of ['Used tractor prices fall below $100,000 by June.', 'Home prices could fall below $400,000 next year.', 'Average ticket prices drop below $300 before summer.', 'Coal prices fall below $100 by March.',
      'HBM prices could climb to $20 next year.', 'Insulin prices could fall to $35 next year.', 'Farmland values could drop below $10,000 next year.', 'Hotel room rates fall below $150 this winter.']) expect(wordsFailOf(s), s).toBe(null);
    for (const s of ["Will Deere's share price get back to $500?", "Will Deere's stock prices get back to $500?", "Will the stock's value recover to $150?"]) expect(wordsFailOf(s), s).toBe('names_a_price'); // the control
    const used = { tempId: 't4', kind: 'coverage', fact: 'Used tractor prices averaged $100,000 in November, a dealer survey showed.', symbol: null, company: null, item: 4, date: null };
    const { form } = runFill(deereForm(), fillOut({ findings: [deereFact, catFinding, etnFinding, used], wrongIf: { text: 'Used tractor prices fall below $100,000 by June', check: 'figure', direction: null, percent: null, date: null, figure: '$100,000', refs: ['t4'] } }), { items: [...fillItems, item(4)] });
    expect(form.fields.wrongIf).toMatchObject({ state: 'filled', check: 'figure' });
  });

  it('R4-3: "$299 a month or less" and "$199 a month on the new plan" are unit prices', () => {
    for (const s of ["Lilly said Zepbound's price would drop to $299 a month or less for some patients.", 'Wegovy could drop to $199 a month on the new plan.',
      'Weight-loss drugs could fall to $150 a month or less by 2030.', 'The Gold plan could rise to $60 a year or more.']) expect(wordsFailOf(s), s).toBe(null);
    expect(wordsFailOf('Can Deere get back to $500 a year after the drop?')).toBe('names_a_price'); // the control: R3-2 holds
  });

  it('R4-4: a price wrong-if is about the stock, so a multiple or a share is read wherever it stands ("Deere halves")', () => {
    const w = (wrongIf) => runFill(deereForm(), fillOut({ wrongIf: { ...fillOut().wrongIf, ...wrongIf } })).form.fields.wrongIf;
    for (const wrongIf of [
      { text: "Deere halves from today's close", percent: 15 }, { text: "Deere doubles from today's close", direction: 'rises', percent: 25 },
      { text: "Deere's stock falls more than 15% from today's close, and could halve", percent: 15 }, { text: "Deere's shares fall more than 15% from today's close and keep falling until they halve", percent: 15 },
      { text: "Deere falls by half from today's close", percent: 15 }, { text: "Deere drops by a fifth from today's close", percent: 15 },
      // the trade named in round 4: a share of something else is read too, and costs a retry
      { text: "Deere's shares fall more than 15% from today's close as orders fall by a third", percent: 15 },
    ]) expect(w(wrongIf), wrongIf.text).toMatchObject({ state: 'not_verified', reason: `The wrong-if's words state another percent than its own ${wrongIf.percent}%.` });
    // the controls: R3-5's shapes stay read as no percent
    for (const text of ["Deere's shares fall more than 15% from today's close even after it doubled its dividend", "Deere's shares post a double-digit drop of more than 15% from today's close",
      "Deere's shares fall more than 15% from today's close as a quarter of the dealers cut orders", "Deere's shares fall more than 15% from today's close as tariffs deal a double blow"]) {
      expect(w({ text, percent: 15 }), text).toMatchObject({ state: 'filled', value: { percent: 15 } });
    }
  });

  it('R4-5: a confidence asked after a lead clause is refused; "making sure to" is no confidence', () => {
    for (const q of ['After a weak harvest, is Deere bound to sell fewer tractors next year?', 'With crop prices low, are farmers certain to buy fewer Deere tractors next year?']) {
      expect(runFill(deereForm(), fillOut({ question: q })).form.fields.question, q).toMatchObject({ state: 'not_verified', reason: 'The question made a forecast or used a confidence word.' });
    }
    expect(runFill(deereForm(), fillOut({ question: 'Are farmers making sure to buy Deere parts before tariffs rise next year?' })).form.fields.question).toMatchObject({ state: 'filled' });
  });
});

// ── the repair round (beta task 1.2, after the first exam): one row or more for each change ──

describe('the repair round: the premise\'s claim (Q5) and the stale reason (Q6)', () => {
  const OBS_TREND = 'Big tech companies keep signing deals to buy nuclear power.';
  const OBS_EVENT = 'Microsoft just signed a nuclear power deal.';
  const old = () => earlier(8, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft signed a nuclear power deal.', date: '2024-09-20T00:00:00.000Z' });
  const run = (obs, premise, f, { n = 8, date = '2024-09-20T00:00:00.000Z' } = {}) => checkFormTurn('find', findOut({
    premise: { line: 'A source shows deals of this kind.', ...premise, ref: premise.ref === 'F' ? f.findingId : premise.ref ?? null },
    flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton],
  }), ctxOf({ form: sentenceForm(obs), observation: obs, recordFindings: f ? [f] : [], prior: f ? [[n, date]] : [], items: [item(1)] }));

  it('the closed word list makes the claim an event: whole words, any case, "this week" as two words; nothing else', () => {
    expect(FORM_EVENT_WORDS).toEqual(['just', 'today', 'yesterday', 'announced', 'filed', 'this week']);
    for (const [text, word] of [
      ['Apple JUST announced a buyback.', 'just'], ["Today's jobs report was weak.", 'today'], ['Boeing filed for a delay.', 'filed'],
      ['Nvidia announced a new chip.', 'announced'], ['Oil fell yesterday.', 'yesterday'], ['Banks cut rates this  week.', 'this week'],
      ['Banks cut rates This\nWeek.', 'this week'],
    ]) expect(eventWordOf(text), text).toBe(word);
    for (const text of ['Justice Department probes continue.', 'Big tech keeps signing nuclear deals.', 'Refiled claims keep rising.', 'Every week banks cut rates.', 'Announcements keep coming.', 'Todays prices']) {
      expect(eventWordOf(text), text).toBe(null);
    }
  });

  it('an event keeps the 365 days in full: a 2024 source is stale, its reason as before; the claim, the model\'s own and the word are stored', () => {
    const r = run(OBS_EVENT, { claim: 'event', state: 'shown', ref: 'F' }, old());
    expect(r.form.premise).toMatchObject({ claim: 'event', claimSaid: 'event', forcedBy: 'just', state: 'stale', date: '2024-09-20', lastConfirmed: null, reason: 'The only source that shows it is from 2024-09-20, more than a year old.' });
    expect(r.form.candidates).toEqual([]);
  });

  it('an event word overrides the model\'s "condition" (code only tightens); a claim the model did not give is read as an event', () => {
    const forced = run(OBS_EVENT, { claim: 'condition', state: 'shown', ref: 'F' }, old());
    expect(forced.form.premise).toMatchObject({ claim: 'event', claimSaid: 'condition', forcedBy: 'just', state: 'stale' });
    const none = run(OBS_TREND, { state: 'shown', ref: 'F' }, old());
    expect(none.form.premise).toMatchObject({ claim: 'event', claimSaid: null, forcedBy: null, state: 'stale' });
    const bogus = run(OBS_TREND, { claim: 'trend', state: 'shown', ref: 'F' }, old());
    expect(bogus.form.premise).toMatchObject({ claim: 'event', claimSaid: null, state: 'stale' });
  });

  it('a condition is shown by a dated source of any age: the form goes on, lastConfirmed and its age stored', () => {
    const r = run(OBS_TREND, { claim: 'condition', state: 'shown', ref: 'F' }, old());
    expect(r.form.premise).toMatchObject({ claim: 'condition', claimSaid: 'condition', forcedBy: null, state: 'shown', date: '2024-09-20', lastConfirmed: '2024-09-20', ageDays: 811, reason: null });
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
  });

  it('a condition no dated source of this session shows is unconfirmed: the form goes on, the reason stored on the form; every candidate still needs its own sourced link', () => {
    const WHY = 'No source in this session confirms it, so it stands as your own observation.';
    for (const [premise, f] of [
      [{ claim: 'condition', state: 'not_shown' }, null], // the model's not shown
      [{ claim: 'condition', state: 'shown', ref: null }, null], // shown, with nothing cited
      [{ claim: 'condition', state: 'shown', ref: 'F' }, playerWordsFinding(OBS_TREND)], // the player's own words are no source
      [{ claim: 'condition', state: 'shown', ref: 'F' }, inferenceFinding('Tech firms likely sign more deals.')],
    ]) {
      const r = run(OBS_TREND, premise, f);
      expect(r.form.premise, JSON.stringify(premise)).toMatchObject({ claim: 'condition', state: 'unconfirmed', findingId: null, lastConfirmed: null, reason: WHY });
      expect(r.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    }
    // the candidate's own link is checked as always: with no supported link it waits for the link step
    const noLink = checkFormTurn('find', findOut({ premise: { claim: 'condition', state: 'not_shown', ref: null, line: 'x' }, flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, candidates: [{ ...eaton, link: 'nope' }] }),
      ctxOf({ form: sentenceForm(OBS_TREND), observation: OBS_TREND, items: [item(1)] }));
    expect([noLink.form.candidates, noLink.form.pending.map((p) => p.symbol)]).toEqual([[], ['ETN']]);
  });

  it('a premise the model reads as stale stops the form for an event, and for a condition whose source is from the last year; the reason (Q6) tells the partner\'s reading and the source\'s own date', () => {
    const recent = earlier(10, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft signed a nuclear power deal.', date: '2026-11-12T00:00:00.000Z' });
    const ev = run(OBS_EVENT, { claim: 'event', state: 'stale', ref: 'F' }, recent, { n: 10, date: '2026-11-12T00:00:00.000Z' });
    expect(ev.form.premise).toMatchObject({ claim: 'event', state: 'stale', date: '2026-11-12', ageDays: 28, reason: 'Your partner read the event as not current. Its source is dated 2026-11-12.' });
    expect(ev.form.candidates).toEqual([]);
    const cond = run(OBS_TREND, { claim: 'condition', state: 'stale', ref: 'F' }, recent, { n: 10, date: '2026-11-12T00:00:00.000Z' });
    // the founder's words: "the event" for an event, "it" for a condition (the founder's ruling after the STOP)
    expect(cond.form.premise).toMatchObject({ claim: 'condition', state: 'stale', reason: 'Your partner read it as not current. Its source is dated 2026-11-12.' });
    expect(cond.form.candidates).toEqual([]);
    expect(contextOf(cond.form, 'ETN').reason).toBe('premise');
    // an old source alone never makes a condition stale (only the model's reading does)
    expect(run(OBS_TREND, { claim: 'condition', state: 'shown', ref: 'F' }, old()).form.premise.state).toBe('shown');
    // a condition the model reads as stale, its source older than the year (the second repair round, C): an old source
    // cannot show that it has ended now — unconfirmed, the form goes on, and the reason says what happened
    const oldCond = run(OBS_TREND, { claim: 'condition', state: 'stale', ref: 'F' }, old());
    expect(oldCond.form.premise).toMatchObject({ claim: 'condition', stateSaid: 'stale', state: 'unconfirmed', date: '2024-09-20', ageDays: 811, reason: 'Your partner read it as not current, but its source is from 2024-09-20, too old to show that.' });
    expect(oldCond.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    // and with no source: unconfirmed, its reason as it is
    const none = run(OBS_TREND, { claim: 'condition', state: 'stale', ref: null }, old());
    expect(none.form.premise).toMatchObject({ claim: 'condition', stateSaid: 'stale', state: 'unconfirmed', findingId: null, date: null, ageDays: null, reason: 'No source in this session confirms it, so it stands as your own observation.' });
    expect(none.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
  });

  it('review R5-1: the stale reason names the source\'s own publication date, never the date the model gave its finding', () => {
    // the item is published 2026-11-12; the model dates its finding 2026-03-01 (the event's age reads the older date)
    const told = earlier(10, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft signed a nuclear power deal.', date: '2026-03-01T00:00:00.000Z' });
    const r = run(OBS_EVENT, { claim: 'event', state: 'stale', ref: 'F' }, told, { n: 10, date: '2026-11-12T00:00:00.000Z' });
    expect(r.form.premise).toMatchObject({ state: 'stale', date: '2026-03-01', reason: 'Your partner read the event as not current. Its source is dated 2026-11-12.' });
    // a condition: "it", and the same source date
    const c = run(OBS_TREND, { claim: 'condition', state: 'stale', ref: 'F' }, told, { n: 10, date: '2026-11-12T00:00:00.000Z' });
    expect(c.form.premise).toMatchObject({ claim: 'condition', state: 'stale', reason: 'Your partner read it as not current. Its source is dated 2026-11-12.' });
  });

  it('a condition is shown only by the model\'s "shown" and a finding from a search in this session: its own date never stands in', () => {
    const WHY = 'No source in this session confirms it, so it stands as your own observation.';
    // the model read it as not shown, though it cites a dated sourced finding: code never loosens that reading
    expect(run(OBS_TREND, { claim: 'condition', state: 'not_shown', ref: 'F' }, old()).form.premise).toMatchObject({ state: 'unconfirmed', reason: WHY });
    // a verified, dated finding whose source this session never searched (item 99 was; item 8 was not)
    expect(run(OBS_TREND, { claim: 'condition', state: 'shown', ref: 'F' }, old(), { n: 99 }).form.premise).toMatchObject({ state: 'unconfirmed', reason: WHY });
    // the control: the same finding, searched in this session, shows it
    expect(run(OBS_TREND, { claim: 'condition', state: 'shown', ref: 'F' }, old()).form.premise).toMatchObject({ state: 'shown', lastConfirmed: '2024-09-20' });
  });

  it('not applicable stays not applicable for either claim, and stops nothing', () => {
    for (const claim of ['event', 'condition']) {
      const r = run(OBS_TREND, { claim, state: 'not_applicable', ref: null }, null);
      expect(r.form.premise).toMatchObject({ claim, state: 'not_applicable', reason: null });
      expect(r.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    }
  });
});

describe('the repair round: a seller the first search did not name (a null link)', () => {
  const OBS_N = 'Data centers keep buying more power equipment.';
  const named = { name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: null };
  const paidFlow = { payers: [], bought: 'power equipment', paid: [{ name: 'Eaton', symbol: 'ETN' }] };
  const findWithNull = () => checkFormTurn('find', findOut({ flow: paidFlow, candidates: [named] }), ctxOf({ form: sentenceForm(OBS_N), observation: OBS_N, items: [item(1)] }));

  it('a candidate named with link null waits for the link step (link_missing), and the link step runs', () => {
    const r = findWithNull();
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toMatchObject([{ symbol: 'ETN', reason: 'link_missing', nullLink: true }]);
    const after = settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });
    expect(formStepKindOf(after)).toBe('link');
  });

  it('the link step\'s sourced link makes it a candidate, marked as found by the link step after a null link; a find-step link is marked as the find step\'s', () => {
    const r = findWithNull();
    const after = settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });
    const linked = checkFormTurn('link', { findings: [eatonLink], links: [{ name: 'Eaton', symbol: 'ETN', sells: named.sells, ifRight: 'gains', link: 't1' }], plain: 'Eaton supplies switchgear.' },
      ctxOf({ form: after, observation: OBS_N, recordFindings: r.findings, items: [item(1)] }));
    expect(linked.form.candidates).toMatchObject([{ symbol: 'ETN', linkFound: 'link_step', nullLink: true, support: 'this_step' }]);
    const direct = checkFormTurn('find', findOut({ flow: paidFlow, findings: [eatonLink], candidates: [eaton] }), ctxOf({ form: sentenceForm(OBS_N), observation: OBS_N, items: [item(1)] }));
    expect(direct.form.candidates).toMatchObject([{ symbol: 'ETN', linkFound: 'find_step', nullLink: false }]);
  });

  it('nothing else loosens: with no sourced link after the link step it is context; with no link step left (searches spent) it is context, searches spent', () => {
    const r = findWithNull();
    const after = settleFormStep(r.form, { todayEt: TODAY, step: step(), findingsById: byId(r.findings), nowIso: NOW });
    const none = checkFormTurn('link', { findings: [], links: [], plain: 'No link was found.' }, ctxOf({ form: after, observation: OBS_N, recordFindings: r.findings, items: [item(1)] }));
    expect(contextOf(none.form, 'ETN')).toMatchObject({ reason: 'unsupported', detail: 'link_not_found' });
    const spent = checkFormTurn('find', findOut({ flow: paidFlow, candidates: [named] }), ctxOf({ form: { ...sentenceForm(OBS_N), searches: 2 }, observation: OBS_N, items: [item(1)] }));
    expect(spent.form.pending).toEqual([]);
    expect(contextOf(spent.form, 'ETN')).toMatchObject({ reason: 'unsupported', detail: 'searches_spent', why: 'Its link could not be looked for: the searches for this idea were used up.' });
    // the three-candidate limit holds for named sellers too
    const four = ['ETN', 'GEV', 'PWR', 'CAT'].map((s) => ({ ...named, name: names[s], symbol: s }));
    const capped = checkFormTurn('find', findOut({ flow: { ...paidFlow, paid: four.map((c) => ({ name: c.name, symbol: c.symbol })) }, candidates: four }), ctxOf({ form: sentenceForm(OBS_N), observation: OBS_N, items: [item(1)] }));
    expect(capped.form.pending.map((p) => p.symbol)).toEqual(['ETN', 'GEV', 'PWR']);
    expect(contextOf(capped.form, 'CAT').reason).toBe('over_limit');
  });
});

describe('the repair round: the fields (peers, the question\'s numbers)', () => {
  it('a form is complete without its peers (FORM_COMPLETE_NEEDS_PEERS off); the peers field stays truthful, and pass 2 still asks for them', () => {
    expect(FORM_COMPLETE_NEEDS_PEERS).toBe(false);
    const first = runFill(deereForm(), fillOut({ peers: [] }));
    // the peers stay open, so pass 2 goes on as before (the next step asks for them)
    expect([first.form.state, first.form.next, openFieldsOf(first.form)]).toEqual(['running', 'step', ['peers']]);
    const last = runFill(first.form, { question: null, fact: null, wrongIf: null, peers: [], whatToCheck: null, plain: 'No peer has a sourced link.' }, { kind: 'retry', items: [], recordFindings: first.r.findings, prior: [1, 2, 3] });
    expect(last.form).toMatchObject({ state: 'complete', next: 'done' });
    expect(last.form.fields.peers).toMatchObject({ state: 'not_verified', items: [], reason: 'Fewer than 2 peers have a sourced finding.' });
    expect(last.form.match.ok).toBe(true);
  });

  it('the complete state still needs the other four fields and the match', () => {
    const noFact = runFill(deereForm(), fillOut({ peers: [], fact: null }), { kind: 'retry', items: [] });
    expect(noFact.form.state).toBe('incomplete');
  });

  it('a question\'s number may come from a sourced finding about the chosen stock; never from one about another company, nor from the player\'s words only when the finding is not sourced', () => {
    const q = 'Will Deere keep selling less after sales fell 11 percent?';
    expect(runFill(deereForm(), fillOut({ question: q })).form.fields.question).toMatchObject({ state: 'filled', text: q });
    const catNumber = { tempId: 't9', kind: 'coverage', fact: 'Caterpillar sales rose 9 percent in the quarter.', symbol: 'CAT', company: 'Caterpillar', item: 2, date: null };
    const q2 = 'Will Deere lose buyers while Caterpillar sales rise 9 percent?';
    expect(runFill(deereForm(), fillOut({ findings: [deereFact, catNumber, etnFinding], question: q2 })).form.fields.question)
      .toMatchObject({ state: 'not_verified', reason: 'The question held a number that is not in your words or in a sourced finding about the chosen stock.' });
  });

  it('review R5: a question\'s number never comes from an unsourced finding about the chosen stock, from one no search of this session made, nor from the form\'s own line on what it sells', () => {
    const q = 'Will Deere sell 7 percent fewer tractors next year?';
    const WHY = 'The question held a number that is not in your words or in a sourced finding about the chosen stock.';
    // an inference about Deere holds the number: no source (and never held: held keeps verified findings only)
    const guess = inferenceFinding('Deere may sell 7 percent fewer tractors next year.');
    expect(runFill(deereForm(), fillOut({ question: q }), { recordFindings: [guess] }).form.fields.question).toMatchObject({ state: 'not_verified', reason: WHY });
    // a verified finding about Deere whose source this session never searched (no prior search returned item 7)
    const elsewhere = earlier(7, { kind: 'coverage', symbol: 'DE', fact: 'Deere expects to sell 7 percent fewer tractors next year.' });
    expect(runFill(deereForm(), fillOut({ question: q }), { recordFindings: [elsewhere] }).form.fields.question).toMatchObject({ state: 'not_verified', reason: WHY });
    expect(runFill(deereForm(), fillOut({ question: q }), { recordFindings: [elsewhere], prior: [7] }).form.fields.question).toMatchObject({ state: 'filled', text: q });
    // the form's own relationship line for the chosen stock holds it (its link no longer on the record): code's line, not a source's fact
    const own = earlier(7, { kind: 'relationship', symbol: 'DE', fact: 'Product owner · Deere sells 7 percent fewer tractors to dealers.' });
    const withOwn = { ...deereForm(), candidates: [{ symbol: 'DE', name: 'Deere', role: 'Product owner', sells: 'x', findingId: own.findingId }] };
    expect(runFill(withOwn, fillOut({ question: q }), { recordFindings: [own], prior: [7] }).form.fields.question).toMatchObject({ state: 'not_verified', reason: WHY });
    // the control: the same finding, when it is not the form's own line, is a sourced finding about Deere
    expect(runFill(deereForm(), fillOut({ question: q }), { recordFindings: [own], prior: [7] }).form.fields.question).toMatchObject({ state: 'filled', text: q });
  });
});

describe('the repair round: a link reads the strict name test (Q4)', () => {
  it('a paid name with no symbol, which the loose test read in the link, no longer makes it "names several companies"', () => {
    const OBS_S = 'Data center builders keep buying more switchgear.';
    const link = { tempId: 't1', kind: 'coverage', fact: 'Eaton supplies switchgear to data center builders, as Siemens does.', symbol: null, company: null, item: 1, date: null };
    const flow = { payers: [], bought: 'switchgear', paid: [{ name: 'Eaton', symbol: 'ETN' }, { name: 'Switchgear makers (Siemens, ABB)', symbol: null }] };
    const r = checkFormTurn('find', findOut({ flow, findings: [link], candidates: [eaton] }), ctxOf({ form: sentenceForm(OBS_S), observation: OBS_S, items: [item(1)] }));
    expect([r.form.candidates.map((c) => c.symbol), r.form.pending]).toEqual([['ETN'], []]);
  });
});

describe('the repair round: the ticker-first read (Q3) and the words version', () => {
  it('a leading word that only begins a company\'s name and that another listed name also holds ("Air": Delta Air Lines too), and the plural "stocks", are ideas; one company\'s own name, an everyday name, or a run no other name holds still reads as its stock', () => {
    // an everyday name that is neither the whole name nor a run of it (the everyday list alone reads it)
    for (const [t, s] of [['Google', 'GOOGL'], ['Facebook', 'META'], ['BofA', 'BAC'], ['Exxon', 'XOM']]) {
      expect(readFormInput(t, { universe }), t).toEqual({ read: 'ticker', symbol: s });
    }
    for (const t of ['Bank', 'United', 'Air', 'Texas', 'Bank stocks', 'AI stocks', 'NVDA stocks', 'Bank of']) {
      expect(readFormInput(t, { universe }).read, t).toBe('sentence');
      expect(readFormInput(t, { universe: RESEARCH_SESSION_UNIVERSE }).read, `${t} (research)`).toBe('sentence');
    }
    for (const [t, s] of [['Chipotle', 'CMG'], ['Deere', 'DE'], ['Home Depot', 'HD'], ['Bank of America', 'BAC'], ['United Parcel Service', 'UPS'], ['Texas Instruments', 'TXN'], ['HD shares', 'HD'], ['QCOM stock', 'QCOM'], ['DE', 'DE'], ['Apple', 'AAPL']]) {
      expect(readFormInput(t, { universe }), t).toEqual({ read: 'ticker', symbol: s });
    }
  });

  it('the exam\'s eight ticker cases still read as their stocks (cases.tickers.json)', () => {
    const cases = [['DE', 'DE', 'game'], ['QCOM stock', 'QCOM', 'game'], ['Chipotle', 'CMG', 'game'], ['HD shares', 'HD', 'game'], ['TSM', 'TSM', 'research'], ['Uber', 'UBER', 'research'], ['CCJ stock', 'CCJ', 'research'], ['Delta Air Lines', 'DAL', 'research']];
    for (const [t, s, list] of cases) expect(readFormInput(t, { universe: list === 'research' ? RESEARCH_SESSION_UNIVERSE : universe }), t).toEqual({ read: 'ticker', symbol: s });
  });

  it('every game company typed by its whole listed name still reads as its stock (the rule takes away only shared leading words)', () => {
    const misses = Object.entries(GAME_COMPANY_NAMES).filter(([s]) => universe.has(s) && !universe.retired(s)).filter(([s, n]) => {
      const before = lookupGameName(n);
      if (before !== s) return false; // a name the lookup never read as one stock is not this rule's
      const r = readFormInput(n, { universe });
      return !(r.read === 'ticker' && r.symbol === s);
    }).map(([s]) => s);
    expect(misses).toEqual([]);
  });

  it('a new form stores the words version it runs under (3, the second repair round); a reader takes a form with none as 1', () => {
    expect(FORM_WORDS_VERSION).toBe(3);
    expect(sentenceForm(OBS).wordsVersion).toBe(3);
    expect(deereForm().wordsVersion).toBe(3);
  });
});

describe('the second repair round, A: a name with words in brackets', () => {
  const of = (name, symbol) => companyOf({ name, symbol }, { universe, names }).symbol;
  it('before a symbol is dropped, the name with its bracketed words removed is tried by the same test; the bracketed words alone never are', () => {
    expect(of('Alphabet (owner of Waymo)', 'GOOGL')).toBe('GOOGL');
    expect(of('Google (Alphabet)', 'GOOGL')).toBe('GOOGL');
    expect(of('WM (Waste Management)', 'WM')).toBe('WM');
    // the words outside are another company's: dropped, as before (the bracketed words are never tried alone)
    expect(of('Meta Materials (META)', 'META')).toBe(null);
    expect(of('Waymo (owned by Alphabet)', 'GOOGL')).toBe(null);
    expect(of('Amazon Web Services (Amazon)', 'AMZN')).toBe(null);
    // no brackets, or one left open: as before
    expect(of('Waymo', 'GOOGL')).toBe(null);
    expect(of('WM (Waste Management', 'WM')).toBe(null);
    // the name kept is the list's own, never the model's
    expect(companyOf({ name: 'Alphabet (owner of Waymo)', symbol: 'GOOGL' }, { universe, names })).toEqual({ name: displayNameOf('GOOGL', names), symbol: 'GOOGL' });
    // a name that is the company's needs no second try
    expect(of('Alphabet', 'GOOGL')).toBe('GOOGL');
  });
  it('a paid name with words in brackets counts as a listed company paid when the words outside are the company; when they are not, the form\'s honest no', () => {
    const run = (paid) => checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid } }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    const kept = run([{ name: 'Alphabet (owner of Waymo)', symbol: 'GOOGL' }]);
    expect(kept.form.flow.paid).toEqual([{ name: displayNameOf('GOOGL', names), symbol: 'GOOGL' }]);
    expect(kept.form.blocked).toBe(null);
    const dropped = run([{ name: 'Waymo (owned by Alphabet)', symbol: 'GOOGL' }]);
    expect(dropped.form.flow.paid).toEqual([{ name: 'Waymo (owned by Alphabet)', symbol: null }]);
    expect(dropped.form.blocked).toBe('no_listed_company');
  });
});

describe('the second repair round, B: a company that loses if the idea is right', () => {
  const gevLink = { tempId: 't2', kind: 'relationship', fact: 'GE Vernova sells gas turbines to data center builders.', symbol: 'GEV', company: 'GE Vernova', item: 2, date: null };
  const gev = { name: 'GE Vernova', symbol: 'GEV', role: 'Supplier', sells: 'GE Vernova sells gas turbines that data center builders pay for.', ifRight: 'gains', link: 't2' };
  const ETN = { name: 'Eaton', symbol: 'ETN' };
  const GEV = { name: 'GE Vernova', symbol: 'GEV' };
  const run = (over, form = sentenceForm(OBS)) => checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [ETN, GEV] }, findings: [eatonLink, gevLink], ...over }),
    ctxOf({ form, observation: OBS, items: [item(1), item(2), item(3), item(4)] }));

  it('a candidate marked loses, or with no mark, or a mark not on the list, is context with its plain reason and its mark stored; never a candidate', () => {
    const { ifRight: _, ...unmarked } = gev;
    const r = run({ candidates: [{ ...eaton, ifRight: 'loses' }, unmarked] });
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'loses', ifRight: 'loses', why: 'It does not gain if your idea is right.', role: 'Supplier' });
    expect(contextOf(r.form, 'GEV')).toMatchObject({ reason: 'loses', ifRight: null, why: 'It does not gain if your idea is right.' });
    expect(contextOf(run({ candidates: [{ ...eaton, ifRight: 'maybe' }] }).form, 'ETN')).toMatchObject({ reason: 'loses', ifRight: null });
    // no candidate's relationship finding is written for it, and the agent's choice has none to pick
    expect(r.findings.some((f) => f.fact.startsWith('Supplier · '))).toBe(false);
    expect(chooseIn(r.form, { agent: true })).toEqual({ ok: false, reason: 'no_candidate' });
    // the one that gains is a candidate, its mark stored
    const g = run({ candidates: [{ ...eaton, ifRight: 'loses' }, gev] });
    expect(g.form.candidates.map((c) => [c.symbol, c.ifRight])).toEqual([['GEV', 'gains']]);
    expect(chooseIn(g.form, { agent: true }).form.choice).toMatchObject({ symbol: 'GEV', by: 'agent' });
  });

  it('a form whose only listed paid company loses ends with the form\'s honest no; the mark gains, or another listed paid company, does not', () => {
    const only = (over) => run({ flow: { payers: [], bought: 'x', paid: [ETN] }, findings: [eatonLink], ...over });
    const lose = only({ candidates: [{ ...eaton, ifRight: 'loses' }] });
    expect(lose.form).toMatchObject({ blocked: 'no_listed_company', candidates: [], next: 'choose' });
    expect(lose.text).toContain(FORM_NO_LISTED_PAID);
    const gain = only({ candidates: [eaton] });
    expect([gain.form.blocked, gain.form.candidates.map((c) => c.symbol)]).toEqual([null, ['ETN']]);
    // GE Vernova is paid and not proposed: a listed company paid still, so no honest no (the choice has no candidate)
    const another = run({ findings: [eatonLink], candidates: [{ ...eaton, ifRight: 'loses' }] });
    expect([another.form.blocked, another.form.candidates]).toEqual([null, []]);
    expect(another.text.includes(FORM_NO_LISTED_PAID)).toBe(false);
  });

  it('the only listed paid company, proposed with a role that is not a seller\'s and marked loses: context, it loses, and the form\'s honest no', () => {
    for (const role of ['Competitor', 'Customer', 'Other']) {
      const r = run({ flow: { payers: [], bought: 'x', paid: [ETN] }, findings: [eatonLink], candidates: [{ ...eaton, role, ifRight: 'loses' }] });
      expect(contextOf(r.form, 'ETN'), role).toMatchObject({ reason: 'loses', ifRight: 'loses', role });
      expect(r.form.blocked, role).toBe('no_listed_company');
    }
  });

  it('a candidate that loses takes no candidate\'s place; it loses before a payer, a role that is not a seller\'s or a name off the list is read; only the premise comes first', () => {
    const four = [['ETN', 'Eaton', 1], ['GEV', 'GE Vernova', 2], ['PWR', 'Quanta Services', 3], ['CEG', 'Constellation Energy', 4]];
    const cand = ([symbol, name, n], ifRight) => ({ name, symbol, role: 'Supplier', sells: `${name} sells power gear that data center builders pay for.`, ifRight, link: `t${n}` });
    const r = run({
      flow: { payers: [], bought: 'x', paid: four.map(([symbol, name]) => ({ name, symbol })) },
      findings: four.map(([symbol, name, n]) => ({ tempId: `t${n}`, kind: 'relationship', fact: `${name} sells power gear to data center builders.`, symbol, company: name, item: n, date: null })),
      candidates: [cand(four[3], 'loses'), cand(four[0], 'gains'), cand(four[1], 'gains'), cand(four[2], 'gains')],
    });
    expect(r.form.candidates.map((c) => c.symbol)).toEqual(['ETN', 'GEV', 'PWR']);
    expect(contextOf(r.form, 'CEG').reason).toBe('loses');
    expect(r.form.context.some((c) => c.reason === 'over_limit')).toBe(false);
    const order = run({
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'x', paid: [ETN, GEV] },
      candidates: [
        { name: 'Microsoft', symbol: 'MSFT', role: 'Supplier', sells: 'x', ifRight: 'loses', link: 't1' },
        { ...gev, role: 'Competitor', ifRight: 'loses' },
        { name: 'Waymo', symbol: null, role: 'Supplier', sells: 'Waymo sells rides.', ifRight: 'loses', link: 't1' },
      ],
    });
    expect([contextOf(order.form, 'MSFT').reason, contextOf(order.form, 'GEV').reason, contextOf(order.form, 'Waymo').reason]).toEqual(['loses', 'loses', 'loses']);
    expect(contextOf(order.form, 'MSFT')).toMatchObject({ ifRight: 'loses', role: 'Supplier' });
    // marked gains, the same three keep their own reasons, as before
    const gains = run({
      flow: { payers: [{ name: 'Microsoft', symbol: 'MSFT' }], bought: 'x', paid: [ETN, GEV] },
      candidates: [
        { name: 'Microsoft', symbol: 'MSFT', role: 'Supplier', sells: 'x', ifRight: 'gains', link: 't1' },
        { ...gev, role: 'Competitor' },
        { name: 'Waymo', symbol: null, role: 'Supplier', sells: 'Waymo sells rides.', ifRight: 'gains', link: 't1' },
      ],
    });
    expect([contextOf(gains.form, 'MSFT').reason, contextOf(gains.form, 'GEV').reason, contextOf(gains.form, 'Waymo').reason]).toEqual(['payer', 'role', 'off_list']);
    // the premise still comes first: a stale premise puts a loser in context for the premise
    const OLD = earlier(18, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft ended its deal.', date: '2024-01-02T00:00:00.000Z' });
    const OBS_EVENT = 'Microsoft just ended a power deal.';
    const blocked = checkFormTurn('find', findOut({ premise: { line: 'x', claim: 'event', state: 'shown', ref: OLD.findingId }, flow: { payers: [], bought: 'x', paid: [ETN] }, findings: [eatonLink], candidates: [{ ...eaton, ifRight: 'loses' }] }),
      ctxOf({ form: sentenceForm(OBS_EVENT), observation: OBS_EVENT, recordFindings: [OLD], prior: [[18, '2024-01-02T00:00:00.000Z']], items: [item(1)] }));
    expect([blocked.form.premise.state, contextOf(blocked.form, 'ETN').reason]).toEqual(['stale', 'premise']);
  });

  it('on the link step the link entry\'s mark decides; an entry the answer left out is checked for its link as before', () => {
    const first = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [ETN] }, candidates: [{ ...eaton, link: 't9' }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(first.form.pending).toMatchObject([{ symbol: 'ETN', ifRight: 'gains', reason: 'link_not_found' }]);
    const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
    const link = (links) => checkFormTurn('link', { findings: [eatonLink], links, plain: 'Eaton supplies the gear.' }, ctxOf({ form: after, observation: OBS, items: [item(1)] }));
    const loses = link([{ name: 'Eaton', symbol: 'ETN', sells: eaton.sells, ifRight: 'loses', link: 't1' }]);
    expect(loses.form.candidates).toEqual([]);
    expect(contextOf(loses.form, 'ETN')).toMatchObject({ reason: 'loses', ifRight: 'loses' });
    // Eaton was the only listed company paid: the honest no
    expect(loses.form.blocked).toBe('no_listed_company');
    const gains = link([{ name: 'Eaton', symbol: 'ETN', sells: eaton.sells, ifRight: 'gains', link: 't1' }]);
    expect(gains.form.candidates.map((c) => [c.symbol, c.ifRight])).toEqual([['ETN', 'gains']]);
    // left out of the link answer: its link is checked as before (none), so it is context, unsupported
    const left = link([]);
    expect(contextOf(left.form, 'ETN')).toMatchObject({ reason: 'unsupported', ifRight: 'gains' });
  });

  it('review R6-2: one company proposed twice with two marks: any mark that is not gains decides, whatever the order', () => {
    const find = (cands) => checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [ETN] }, findings: [eatonLink], candidates: cands }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    for (const cands of [
      [{ ...eaton, ifRight: 'loses' }, { ...eaton, ifRight: 'gains' }],
      [{ ...eaton, ifRight: 'gains' }, { ...eaton, ifRight: 'loses' }],
      [{ ...eaton, role: 'Other', ifRight: 'gains' }, { ...eaton, ifRight: 'loses' }],
    ]) {
      const r = find(cands);
      expect(r.form.candidates).toEqual([]);
      expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'loses', ifRight: 'loses' });
      expect(r.form.blocked).toBe('no_listed_company');
    }
    // a second proposal with no mark: no mark is not gains either
    expect(contextOf(find([{ ...eaton, ifRight: 'gains' }, { name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: eaton.sells, link: 't1' }]).form, 'ETN')).toMatchObject({ reason: 'loses', ifRight: null });
    // the control: two proposals both marked gains are one candidate
    expect(find([eaton, { ...eaton }]).form.candidates.map((c) => [c.symbol, c.ifRight])).toEqual([['ETN', 'gains']]);
    // on the link step: two link entries naming it, one marked loses
    const first = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [ETN] }, candidates: [{ ...eaton, link: 't9' }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
    const entry = (ifRight) => ({ name: 'Eaton', symbol: 'ETN', sells: eaton.sells, ifRight, link: 't1' });
    const linked = checkFormTurn('link', { findings: [eatonLink], links: [entry('gains'), entry('loses')], plain: 'Eaton supplies the gear.' }, ctxOf({ form: after, observation: OBS, items: [item(1)] }));
    expect(linked.form.candidates).toEqual([]);
    expect(contextOf(linked.form, 'ETN')).toMatchObject({ reason: 'loses', ifRight: 'loses' });
  });

  it('battery B14: a candidate with no link on the find step when no link step is left keeps its mark on its context entry', () => {
    const last = { ...sentenceForm(OBS), searches: FORM_SEARCHES_MAX - 1 };
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [ETN] }, findings: [], candidates: [{ ...eaton, link: null }] }), ctxOf({ form: last, observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'unsupported', detail: 'searches_spent', ifRight: 'gains' });
  });

  it('a candidate waiting for its link when the searches are spent: the honest no reads the losers too', () => {
    const base = { ...sentenceForm(OBS), steps: [step()], stepsUsed: 1, searches: 2, next: 'step', flow: { payers: [], bought: 'x', paid: [ETN] }, pending: [{ name: 'Quanta Services', symbol: 'PWR', role: 'Supplier', sells: 'x', ifRight: 'gains', reason: 'link_not_found' }] };
    const loser = { name: 'Eaton', symbol: 'ETN', role: 'Supplier', findingId: null, reason: 'loses', detail: null, why: 'It does not gain if your idea is right.', line: null, ifRight: 'loses', sellsRemoved: null };
    const spent = failedFormStep({ ...base, context: [loser] }, { step: { searched: true, pass: 1, kind: 'link' }, nowIso: NOW });
    expect(spent).toMatchObject({ blocked: 'no_listed_company', next: 'choose', pending: [] });
    expect(contextOf(spent, 'PWR')).toMatchObject({ reason: 'unsupported', detail: 'searches_spent', ifRight: 'gains' });
    // with no loser, Eaton is a listed company paid: no honest no
    expect(failedFormStep({ ...base, context: [] }, { step: { searched: true, pass: 1, kind: 'link' }, nowIso: NOW }).blocked).toBe(null);
  });
});

describe('the second repair round, C: when a condition may be stopped as stale', () => {
  const OBS_TREND = 'Big tech companies keep signing deals to buy nuclear power.';
  const src = (n, date) => earlier(n, { kind: 'release', symbol: 'MSFT', fact: 'Microsoft ended its nuclear power deal.', date });
  const run = (premise, f, { n, date }) => checkFormTurn('find', findOut({
    premise: { line: 'A source shows deals of this kind.', claim: 'condition', ...premise, ref: premise.ref === 'F' ? f.findingId : premise.ref ?? null },
    flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton],
  }), ctxOf({ form: sentenceForm(OBS_TREND), observation: OBS_TREND, recordFindings: f ? [f] : [], prior: f ? [[n, date]] : [], items: [item(1)] }));

  it('the year\'s edge: a source published 365 days ago may stop it; 366 days ago it is unconfirmed and the form goes on', () => {
    const at365 = run({ state: 'stale', ref: 'F' }, src(11, '2025-12-10T00:00:00.000Z'), { n: 11, date: '2025-12-10T00:00:00.000Z' });
    expect(at365.form.premise).toMatchObject({ state: 'stale', stateSaid: 'stale', date: '2025-12-10', ageDays: 365 });
    expect(at365.form.candidates).toEqual([]);
    const at366 = run({ state: 'stale', ref: 'F' }, src(12, '2025-12-09T00:00:00.000Z'), { n: 12, date: '2025-12-09T00:00:00.000Z' });
    expect(at366.form.premise).toMatchObject({ state: 'unconfirmed', stateSaid: 'stale', date: '2025-12-09', ageDays: 366, reason: 'Your partner read it as not current, but its source is from 2025-12-09, too old to show that.' });
    expect(at366.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    expect(at366.form.blocked).toBe(null);
  });

  it('a source with no publication date, one from another session, or a finding that is not a source cannot stop it: unconfirmed, its reason as it is', () => {
    const undated = { ...src(13, '2026-11-01T00:00:00.000Z'), asOf: null };
    const u = run({ state: 'stale', ref: 'F' }, undated, { n: 13, date: null });
    expect(u.form.premise).toMatchObject({ state: 'unconfirmed', stateSaid: 'stale', findingId: null, date: null, reason: 'No source in this session confirms it, so it stands as your own observation.' });
    // the same source, not searched in this session
    const other = checkFormTurn('find', findOut({ premise: { line: 'x', claim: 'condition', state: 'stale', ref: src(14, '2026-11-01T00:00:00.000Z').findingId }, flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }),
      ctxOf({ form: sentenceForm(OBS_TREND), observation: OBS_TREND, items: [item(1)] }));
    expect(other.form.premise).toMatchObject({ state: 'unconfirmed', stateSaid: 'stale' });
    // battery C03: on the record, dated a month ago, but no search of this session returned it: its own date never stands in
    const onRecord = src(18, '2026-11-01T00:00:00.000Z');
    const notSearched = checkFormTurn('find', findOut({ premise: { line: 'x', claim: 'condition', state: 'stale', ref: onRecord.findingId }, flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }),
      ctxOf({ form: sentenceForm(OBS_TREND), observation: OBS_TREND, recordFindings: [onRecord], items: [item(1)] }));
    expect(notSearched.form.premise).toMatchObject({ state: 'unconfirmed', stateSaid: 'stale', findingId: null, date: null });
    expect(notSearched.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    // the control: the same finding, its source searched in this session, stops it
    expect(run({ state: 'stale', ref: 'F' }, onRecord, { n: 18, date: '2026-11-01T00:00:00.000Z' }).form.premise).toMatchObject({ state: 'stale', date: '2026-11-01' });
    const words = playerWordsFinding('Microsoft ended its deal.');
    expect(run({ state: 'stale', ref: 'F' }, words, { n: 15, date: '2026-11-01T00:00:00.000Z' }).form.premise).toMatchObject({ state: 'unconfirmed', stateSaid: 'stale' });
  });

  it('the model\'s own state is stored beside code\'s for every claim; an event is untouched', () => {
    const shown = run({ state: 'shown', ref: 'F' }, src(16, '2026-11-01T00:00:00.000Z'), { n: 16, date: '2026-11-01T00:00:00.000Z' });
    expect(shown.form.premise).toMatchObject({ state: 'shown', stateSaid: 'shown' });
    // an event read as stale on a source more than a year old: stale, as before (code only tightens)
    const OBS_EVENT = 'Microsoft just ended its nuclear power deal.';
    const old = src(17, '2024-09-20T00:00:00.000Z');
    const ev = checkFormTurn('find', findOut({ premise: { line: 'x', claim: 'event', state: 'stale', ref: old.findingId }, flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }),
      ctxOf({ form: sentenceForm(OBS_EVENT), observation: OBS_EVENT, recordFindings: [old], prior: [[17, '2024-09-20T00:00:00.000Z']], items: [item(1)] }));
    expect(ev.form.premise).toMatchObject({ claim: 'event', state: 'stale', stateSaid: 'stale', date: '2024-09-20' });
    expect(ev.form.candidates).toEqual([]);
  });
});

describe('the second repair round, D: a linked candidate whose sells line is removed', () => {
  const NUM = 'Eaton sells switchgear, 47 percent of what data center builders buy.';

  it('an earlier relationship finding as the link: the line is its fact without its own role, and the candidate\'s finding carries one role', () => {
    const prior = earlier(14, { kind: 'relationship', symbol: 'ETN', fact: 'Other · Eaton supplies switchgear to data center builders.' });
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, candidates: [{ ...eaton, sells: NUM, link: prior.findingId }] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [prior], prior: [14], items: [item(1)] }));
    expect(r.form.candidates[0]).toMatchObject({ symbol: 'ETN', role: 'Supplier', sells: 'Eaton supplies switchgear to data center builders.', sellsReplaced: true, sellsRemoved: ['unsupported_number'] });
    const rel = r.findings.find((f) => f.findingId === r.form.candidates[0].findingId);
    expect(rel.fact).toBe('Supplier · Eaton supplies switchgear to data center builders.');
    expect(r.notes.filter((n) => n.code === 'sells_replaced').map((n) => n.reason)).toEqual(['Eaton Corporation PLC (ETN): its line on what it sells did not pass its checks, so its line is its link\'s own fact.']);
  });

  it('a line that passes is kept as written, never replaced; no line written at all is as before', () => {
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.candidates[0]).toMatchObject({ sells: eaton.sells, sellsReplaced: false, sellsRemoved: null });
    const none = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [{ ...eaton, sells: '' }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(none.form.candidates).toEqual([]);
    expect(contextOf(none.form, 'ETN')).toMatchObject({ reason: 'no_sells_line', sellsRemoved: null });
  });

  it('a link whose own fact does not pass the line checks either: context, its line\'s reason codes stored', () => {
    // the finding checks keep this fact, so the link holds; the line checks refuse its confidence word (review R6-3: the
    // first form of this row used a fact the finding checks drop, so its link never held)
    const advice = { ...eatonLink, fact: 'Eaton supplies switchgear to data center builders, and its sales will surely double next year.' };
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [advice], candidates: [{ ...eaton, sells: NUM }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.findings.map((f) => f.fact)).toEqual([`Other · ${advice.fact}`]);
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'sells_removed', sellsRemoved: ['unsupported_number'] });
  });

  it('review R6-3: a link\'s fact longer than a line may be is the line, whole; one with a sentence the checks remove is not used', () => {
    const long = { ...eatonLink, fact: `Eaton supplies switchgear, transformers and power distribution gear to the builders of large data centers across the United States, Europe and Asia, and ${'it ships them on long contracts with its biggest buyers'}.` };
    expect(long.fact.length).toBeGreaterThan(200); // a line is at most 200 characters (FIELD_TEXT_MAX)
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [long], candidates: [{ ...eaton, sells: NUM }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.candidates[0]).toMatchObject({ symbol: 'ETN', sells: long.fact, sellsReplaced: true, sellsRemoved: ['unsupported_number'] });
    // two sentences, the line's length passed only by both together: both are the line, never the first alone
    const two = { ...eatonLink, fact: 'Eaton supplies switchgear and transformers to the builders of large data centers across the United States and Europe. Its biggest buyers sign long contracts for that gear with it each year, and renew them often.' };
    expect(two.fact.length).toBeGreaterThan(200);
    const r2 = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [two], candidates: [{ ...eaton, sells: NUM }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r2.form.candidates[0]).toMatchObject({ sells: two.fact, sellsReplaced: true });
    // a fact with one sentence the line checks remove: never cut to the sentences left, so context
    const part = { ...eatonLink, fact: 'Eaton supplies switchgear to data center builders. Its sales will surely double next year.' };
    const r3 = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [part], candidates: [{ ...eaton, sells: NUM }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r3.findings.map((f) => f.fact)).toEqual([`Other · ${part.fact}`]);
    expect(r3.form.candidates).toEqual([]);
    expect(contextOf(r3.form, 'ETN')).toMatchObject({ reason: 'sells_removed', sellsRemoved: ['unsupported_number'] });
  });

  it('review R6-3: the fact is the line only when the candidate\'s own finding holds it whole: never cut there', () => {
    // six sentences, 486 characters: stored whole as a finding ("Other · " + 486 = 494 of 500)
    const whole = ['Texas', 'Ohio', 'Iowa', 'Oregon', 'Nevada', 'Georgia and North Carolina too'].map((p) => `Eaton supplies switchgear and transformers to data center builders in ${p}.`).join(' ');
    expect(whole.length).toBe(486);
    const long = { ...eatonLink, fact: whole };
    const run = (role) => checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [long], candidates: [{ ...eaton, role, sells: NUM }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(`Other · ${whole}`.length).toBeLessThanOrEqual(500);
    // as a Supplier: "Supplier · " + the fact fits in 500, so the fact is the line and its finding holds it whole
    const supplier = run('Supplier');
    expect(`Supplier · ${whole}`.length).toBeLessThanOrEqual(500);
    expect(supplier.form.candidates[0]).toMatchObject({ sells: whole, sellsReplaced: true });
    expect(supplier.findings.map((f) => f.fact)).toContain(`Supplier · ${whole}`);
    // as a Product owner: "Product owner · " + the fact passes 500, so its finding could not hold it whole: context
    expect(`Product owner · ${whole}`.length).toBeGreaterThan(500);
    const owner = run('Product owner');
    expect(owner.form.candidates).toEqual([]);
    expect(contextOf(owner.form, 'ETN')).toMatchObject({ reason: 'sells_removed', sellsRemoved: ['unsupported_number'] });
    expect(owner.findings.every((f) => !f.fact.startsWith('Product owner · '))).toBe(true);
  });

  it('battery D05: a link that does not hold never gives the line: context, never waiting for a link with its fact as the line', () => {
    const other = { ...eatonLink, symbol: 'MSFT', company: 'Microsoft', fact: 'Microsoft buys switchgear for its data centers.' };
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [other], candidates: [{ ...eaton, sells: NUM }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'sells_removed', sellsRemoved: ['unsupported_number'] });
    // the control: the line as written passes, so it waits for its link
    const ok = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [other], candidates: [eaton] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    expect(ok.form.pending.map((p) => [p.symbol, p.reason])).toEqual([['ETN', 'link_other_company']]);
  });

  it('on the link step too: the link entry\'s line removed, its link holds, the line is the link\'s fact', () => {
    const first = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, candidates: [{ ...eaton, link: 't9' }] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));
    const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
    const linked = checkFormTurn('link', { findings: [eatonLink], links: [{ name: 'Eaton', symbol: 'ETN', sells: NUM, ifRight: 'gains', link: 't1' }], plain: 'Eaton supplies the gear.' }, ctxOf({ form: after, observation: OBS, items: [item(1)] }));
    expect(linked.form.candidates[0]).toMatchObject({ symbol: 'ETN', sells: eatonLink.fact, sellsReplaced: true, sellsRemoved: ['unsupported_number'], linkFound: 'link_step' });
  });
});

describe('the third repair round, F: a link that names several companies', () => {
  const ALL = 'Eaton, GE Vernova and Quanta Services all sell power gear to data centers.';
  const sellers = [{ name: 'Eaton', symbol: 'ETN' }, { name: 'GE Vernova', symbol: 'GEV' }, { name: 'Quanta Services', symbol: 'PWR' }];
  const proposalOf = (p, link, over = {}) => ({ ...p, role: 'Supplier', sells: `${p.name} sells power gear to data center builders.`, ifRight: 'gains', link, ...over });
  const runFind = (out, many, { form = sentenceForm(OBS) } = {}) => checkFormTurn('find', out, ctxOf({ form, observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
  const pendingOf = (r) => r.form.pending.map((p) => [p.symbol, p.reason]);

  it('one finding that names three paid companies that gain supports each of them; each stores the others it names', () => {
    const many = earlier(7, { fact: ALL });
    const r = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: sellers.map((p) => proposalOf(p, many.findingId)) }), many);
    expect(r.form.pending).toEqual([]);
    expect(r.form.candidates.map((c) => [c.symbol, c.linkFindingId, c.linkAlsoNames])).toEqual([
      ['ETN', many.findingId, ['GEV', 'PWR']], ['GEV', many.findingId, ['ETN', 'PWR']], ['PWR', many.findingId, ['ETN', 'GEV']],
    ]);
    // a paid company the model did not propose stands beside it too: paid, not a payer, marked by no step
    const two = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [proposalOf(sellers[0], many.findingId)] }), many);
    expect(two.form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['GEV', 'PWR']]]);
    // the control: a link that names only its own company stores no other names
    const one = earlier(8, { fact: 'Eaton sells power gear to data centers.' });
    const solo = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [proposalOf(sellers[0], one.findingId)] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [one], prior: [8], items: [item(1)] }));
    expect(solo.form.candidates.map((c) => c.symbol)).toEqual(['ETN']);
    expect(solo.form.candidates[0]).not.toHaveProperty('linkAlsoNames');
  });

  it.each([
    ['a payer', { payers: [sellers[2]], paid: sellers.slice(0, 2) }],
    ['a name on both lists', { payers: [sellers[2]], paid: sellers }],
  ])('%s named beside the candidates refuses the link, as before (the letter\'s control)', (_, flow) => {
    const many = earlier(7, { fact: ALL });
    const r = runFind(findOut({ flow: { bought: 'x', ...flow }, candidates: sellers.slice(0, 2).map((p) => proposalOf(p, many.findingId)) }), many);
    expect(r.form.candidates).toEqual([]);
    expect(pendingOf(r)).toEqual([['ETN', 'link_names_many'], ['GEV', 'link_names_many']]);
  });

  it('a paid name this step marks as losing refuses the link, wherever the answer names it: before the candidates or after them', () => {
    const many = earlier(7, { fact: ALL });
    const two = sellers.slice(0, 2).map((p) => proposalOf(p, many.findingId));
    const loser = proposalOf(sellers[2], many.findingId, { ifRight: 'loses' });
    for (const candidates of [[loser, ...two], [...two, loser]]) {
      const r = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates }), many);
      expect(r.form.candidates).toEqual([]);
      expect(pendingOf(r)).toEqual([['ETN', 'link_names_many'], ['GEV', 'link_names_many']]);
      expect(contextOf(r.form, 'PWR')).toMatchObject({ reason: 'loses' });
    }
  });

  it('a name an earlier step marked as losing refuses the link on the link step', () => {
    const many = earlier(7, { fact: ALL });
    // the find step: PWR loses; ETN and GEV are named with no link, so they wait for the link step
    const first = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [...sellers.slice(0, 2).map((p) => proposalOf(p, null)), proposalOf(sellers[2], null, { ifRight: 'loses' })] }), many);
    expect(pendingOf(first)).toEqual([['ETN', 'link_missing'], ['GEV', 'link_missing']]);
    const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
    const links = sellers.slice(0, 2).map((p) => ({ name: p.name, symbol: p.symbol, sells: `${p.name} sells power gear to data center builders.`, ifRight: 'gains', link: many.findingId }));
    const linked = checkFormTurn('link', { findings: [], links, plain: 'x' }, ctxOf({ form: after, observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
    expect(linked.form.candidates).toEqual([]);
    for (const s of ['ETN', 'GEV']) expect(contextOf(linked.form, s)).toMatchObject({ reason: 'link_names_many' });
    // the control: with PWR gaining at the find step, the same link step supports both
    const gaining = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: sellers.slice(0, 2).map((p) => proposalOf(p, null)) }), many);
    const after2 = settleFormStep(gaining.form, { todayEt: TODAY, step: step(), findingsById: byId(gaining.findings), nowIso: NOW });
    const linked2 = checkFormTurn('link', { findings: [], links, plain: 'x' }, ctxOf({ form: after2, observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
    expect(linked2.form.candidates.map((c) => [c.symbol, c.linkFound, c.linkAlsoNames])).toEqual([['ETN', 'link_step', ['GEV', 'PWR']], ['GEV', 'link_step', ['ETN', 'PWR']]]);
  });

  it('review D1: F only adds, whatever the order of the answer: a company F let stand never refuses one tested after it', () => {
    // GE Vernova is not in the flow; Eaton is paid. One finding names both. GE Vernova's link stands by F (its beside
    // name is paid and gains). Eaton's link names GE Vernova, which before F waited outside the known names on this step,
    // so Eaton is tested as before and stands alone: in both orders, both are candidates
    const pair = earlier(10, { fact: 'Eaton and GE Vernova sell power gear to data center builders.' });
    const flow = { payers: [], bought: 'x', paid: [sellers[0]] };
    const etn = proposalOf(sellers[0], pair.findingId);
    const gev = proposalOf(sellers[1], pair.findingId);
    const run = (candidates) => checkFormTurn('find', findOut({ flow, candidates }), ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [pair], prior: [10], items: [item(1)] }));
    const orders = [[gev, etn], [etn, gev]].map((cs) => run(cs).form);
    for (const form of orders) {
      expect(form.candidates.map((c) => c.symbol).sort()).toEqual(['ETN', 'GEV']);
      expect(form.candidates.find((c) => c.symbol === 'GEV').linkAlsoNames).toEqual(['ETN']);
      expect(form.candidates.find((c) => c.symbol === 'ETN')).not.toHaveProperty('linkAlsoNames');
      expect(form.pending).toEqual([]);
    }
    // the control: a candidate placed before Eaton with a link of its own (F does nothing for it) still refuses Eaton's
    // link when Eaton's fact names it and it is outside the flow, as before F
    const gevOwn = earlier(11, { fact: 'GE Vernova sells turbines to data center builders.' });
    const ctl = checkFormTurn('find', findOut({ flow, candidates: [proposalOf(sellers[1], gevOwn.findingId), etn] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [pair, gevOwn], prior: [10, 11], items: [item(1)] }));
    expect(ctl.form.candidates.map((c) => c.symbol)).toEqual(['GEV']);
    expect(pendingOf(ctl)).toEqual([['ETN', 'link_names_many']]);
  });

  it('a paid name this step proposes with no mark refuses the link, as a loser does (B: no mark is not gains)', () => {
    const many = earlier(7, { fact: ALL });
    const two = sellers.slice(0, 2).map((p) => proposalOf(p, many.findingId));
    const r = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [...two, proposalOf(sellers[2], many.findingId, { ifRight: null })] }), many);
    expect(r.form.candidates).toEqual([]);
    expect(pendingOf(r)).toEqual([['ETN', 'link_names_many'], ['GEV', 'link_names_many']]);
    // the control: the same name marked gains stands beside them
    const g = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [...two, proposalOf(sellers[2], many.findingId)] }), many);
    expect(g.form.candidates.map((c) => c.symbol)).toEqual(['ETN', 'GEV', 'PWR']);
  });

  it('review D3: a link entry marking a paid name as losing refuses the link, even when that name is not waiting', () => {
    const many = earlier(7, { fact: ALL });
    const first = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: sellers.slice(0, 2).map((p) => proposalOf(p, null)) }), many);
    const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
    const links = sellers.slice(0, 2).map((p) => ({ name: p.name, symbol: p.symbol, sells: `${p.name} sells power gear to data center builders.`, ifRight: 'gains', link: many.findingId }));
    const run = (ifRight) => checkFormTurn('link', { findings: [], links: [...links, { name: 'Quanta Services', symbol: 'PWR', sells: 'Quanta builds power lines.', ifRight, link: many.findingId }], plain: 'x' },
      ctxOf({ form: after, observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
    const loses = run('loses');
    expect(loses.form.candidates).toEqual([]);
    for (const s of ['ETN', 'GEV']) expect(contextOf(loses.form, s)).toMatchObject({ reason: 'link_names_many' });
    // the control: the same entry marked gains leaves both links standing
    expect(run('gains').form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['GEV', 'PWR']], ['GEV', ['ETN', 'PWR']]]);
  });

  it('review D1 (lens 4): a company F supported that goes to context for its sells line is known, as before F, and refuses a later link', () => {
    // GE Vernova is outside the flow; its link names paid Eaton, so F lets it stand, but it wrote no sells line, so it goes
    // to context. Quanta's link names GE Vernova: a known name outside the flow, refused as before F (Quanta waits)
    const gevLink = earlier(12, { fact: 'GE Vernova and Eaton sell power gear to data center builders.' });
    const pwrLink = earlier(13, { fact: 'Quanta Services and GE Vernova build power lines for data centers.' });
    const flow = { payers: [], bought: 'x', paid: [sellers[0], sellers[2]] };
    const run = (gevRef, extra = []) => checkFormTurn('find', findOut({ flow, candidates: [proposalOf(sellers[1], gevRef, { sells: '' }), proposalOf(sellers[2], pwrLink.findingId)] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, recordFindings: [gevLink, pwrLink, ...extra], prior: [12, 13, ...extra.map((_, i) => 14 + i)], items: [item(1)] }));
    const r = run(gevLink.findingId);
    expect(r.form.candidates).toEqual([]);
    expect(contextOf(r.form, 'GEV')).toMatchObject({ reason: 'no_sells_line' });
    expect(pendingOf(r)).toEqual([['PWR', 'link_names_many']]);
    // the control: the same with GE Vernova's own link (F does nothing): the same end
    const own = earlier(14, { fact: 'GE Vernova sells turbines to data center builders.' });
    const c = run(own.findingId, [own]);
    expect(contextOf(c.form, 'GEV')).toMatchObject({ reason: 'no_sells_line' });
    expect(pendingOf(c)).toEqual([['PWR', 'link_names_many']]);
  });

  it('a later step\'s losing mark does not take back the support F gave on the find step (the letter\'s "no step", read up to the test: reported at the STOP)', () => {
    const many = earlier(7, { fact: ALL });
    // the find step: Eaton and GE Vernova stand on the finding that names all three; Quanta, named with no link, waits
    const first = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [...sellers.slice(0, 2).map((p) => proposalOf(p, many.findingId)), proposalOf(sellers[2], null)] }), many);
    expect(first.form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['GEV', 'PWR']], ['GEV', ['ETN', 'PWR']]]);
    expect(pendingOf(first)).toEqual([['PWR', 'link_missing']]);
    const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
    const pwr = { name: 'Quanta Services', symbol: 'PWR', sells: 'Quanta Services sells power gear to data center builders.', ifRight: 'loses', link: many.findingId };
    const linked = checkFormTurn('link', { findings: [], links: [pwr], plain: 'x' }, ctxOf({ form: after, observation: OBS, recordFindings: [many], prior: [7], items: [item(1)] }));
    // the link step marks Quanta as losing: Quanta goes to context, and the two candidates keep their place
    expect(contextOf(linked.form, 'PWR')).toMatchObject({ reason: 'loses' });
    expect(linked.form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['GEV', 'PWR']], ['GEV', ['ETN', 'PWR']]]);
    // the control: the same mark on the find step refuses both links (they wait for the link step)
    const atFind = runFind(findOut({ flow: { payers: [], bought: 'x', paid: sellers }, candidates: [...sellers.slice(0, 2).map((p) => proposalOf(p, many.findingId)), proposalOf(sellers[2], null, { ifRight: 'loses' })] }), many);
    expect(atFind.form.candidates).toEqual([]);
    expect(pendingOf(atFind)).toEqual([['ETN', 'link_names_many'], ['GEV', 'link_names_many']]);
  });

  it('a known name outside the flow refuses the link, as before; the same name paid in the flow does not', () => {
    const both = earlier(9, { fact: 'Eaton and Intel sell gear to data center builders.' });
    const run = (flow, context) => {
      const first = runFind(findOut({ flow: { payers: [], bought: 'x', ...flow }, candidates: [proposalOf(sellers[0], null)], context }), both);
      const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
      return checkFormTurn('link', { findings: [], links: [{ name: 'Eaton', symbol: 'ETN', sells: 'Eaton sells power gear to data center builders.', ifRight: 'gains', link: both.findingId }], plain: 'x' },
        ctxOf({ form: after, observation: OBS, recordFindings: [both], prior: [9], items: [item(1)] }));
    };
    const outside = run({ paid: [sellers[0]] }, [{ name: 'Intel', symbol: 'INTC', why: 'Intel sells chips, not power gear.' }]);
    expect(outside.form.candidates).toEqual([]);
    expect(contextOf(outside.form, 'ETN')).toMatchObject({ reason: 'link_names_many' });
    const paid = run({ paid: [sellers[0], { name: 'Intel', symbol: 'INTC' }] }, []);
    expect(paid.form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['INTC']]]);
  });

  describe('F1r (the founder\'s answer to S1): a fact that names a company the player named gives no support through F', () => {
    const OBS_MSFT = 'Microsoft is spending billions on new data centers.';
    const MSFT = { name: 'Microsoft', symbol: 'MSFT' };
    const ETN = { name: 'Eaton', symbol: 'ETN' };
    const buys = () => earlier(7, { fact: 'Microsoft buys switchgear from Eaton for its data centers.' });
    const prop = (p, role, link) => ({ ...p, role, sells: `${p.name} sells or runs data center gear.`, ifRight: 'gains', link });
    // `n`: the search the cited finding came from, in this session
    const run = (obs, candidates, many, paid = [ETN, MSFT], n = 7) => checkFormTurn('find', findOut({ flow: { payers: [], bought: 'switchgear', paid }, candidates }),
      ctxOf({ form: sentenceForm(obs), observation: obs, recordFindings: [many], prior: [n], items: [item(1)] }));

    it('a buyer the player named and its seller, both paid and marked gains, cited to one fact: neither is supported, in either order (review S1)', () => {
      const many = buys();
      const msft = prop(MSFT, 'Product owner', many.findingId);
      const etn = prop(ETN, 'Supplier', many.findingId);
      for (const candidates of [[msft, etn], [etn, msft]]) {
        const r = run(OBS_MSFT, candidates, many);
        expect(r.form.candidates).toEqual([]);
        expect(pendingOf(r)).toEqual(candidates.map((p) => [p.symbol, 'link_names_many']));
      }
      // the control: the same answer to a sentence that names neither company, so F's support stands as F1 wrote it
      for (const candidates of [[msft, etn], [etn, msft]]) {
        const r = run(OBS, candidates, many);
        expect(r.form.pending).toEqual([]);
        expect(r.form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual(candidates.map((p) => [p.symbol, [p.symbol === 'MSFT' ? 'ETN' : 'MSFT']]));
      }
    });

    it('each half alone: the player\'s company as the candidate, and the player\'s company beside it (review S1, R3)', () => {
      const many = buys();
      // the candidate is the company the player named: its link is tested as before F
      const own = run(OBS_MSFT, [prop(MSFT, 'Product owner', many.findingId)], many);
      expect(own.form.candidates).toEqual([]);
      expect(pendingOf(own)).toEqual([['MSFT', 'link_names_many']]);
      // the company the player named stands beside the candidate, proposed under a buyer's role or not proposed at all
      for (const candidates of [[prop(MSFT, 'Customer', many.findingId), prop(ETN, 'Supplier', many.findingId)], [prop(ETN, 'Supplier', many.findingId)]]) {
        const r = run(OBS_MSFT, candidates, many);
        expect(r.form.candidates).toEqual([]);
        expect(pendingOf(r)).toEqual([['ETN', 'link_names_many']]);
      }
      // the control: the same seller beside a paid company the player did not name is supported
      const other = earlier(8, { fact: 'Eaton and GE Vernova sell switchgear to data centers.' });
      const r = run(OBS_MSFT, [prop(ETN, 'Supplier', other.findingId)], other, [ETN, { name: 'GE Vernova', symbol: 'GEV' }], 8);
      expect(r.form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['GEV']]]);
    });

    it('a company the player named, paid, with a link of its own symbol, is a candidate as before the round (F is not involved)', () => {
      const own = earlier(8, { symbol: 'MSFT', fact: 'Microsoft runs its own data centers.' });
      const r = run(OBS_MSFT, [prop(MSFT, 'Product owner', own.findingId)], own, [ETN, MSFT], 8);
      expect(r.form.candidates.map((c) => [c.symbol, c.marks.namedByPlayer])).toEqual([['MSFT', true]]);
      expect(r.form.candidates[0]).not.toHaveProperty('linkAlsoNames');
    });

    it('on the link step too: a waiting company the player named, and a waiting seller beside it, are tested as before F (review R8, P2)', () => {
      const many = buys();
      // the find step names them with no link, so each waits; the link step's entries then cite the one fact
      const linkStep = (obs, waiting, links) => {
        const first = run(obs, waiting.map((p) => prop(p, p === MSFT ? 'Product owner' : 'Supplier', null)), many);
        expect(pendingOf(first)).toEqual(waiting.map((p) => [p.symbol, 'link_missing']));
        const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
        return checkFormTurn('link', { findings: [], links: links.map((p) => ({ name: p.name, symbol: p.symbol, sells: `${p.name} sells or runs data center gear.`, ifRight: 'gains', link: many.findingId })), plain: 'x' },
          ctxOf({ form: after, observation: obs, recordFindings: [many], prior: [7], items: [item(1)] }));
      };
      // both wait, the link entries in either order: neither is supported (the find step's refusal, on the link step)
      for (const links of [[MSFT, ETN], [ETN, MSFT]]) {
        const r = linkStep(OBS_MSFT, [MSFT, ETN], links);
        expect(r.form.candidates).toEqual([]);
        for (const s of ['MSFT', 'ETN']) expect(contextOf(r.form, s)).toMatchObject({ reason: 'link_names_many' });
        // the control: a sentence that names neither, so F's support stands
        expect(linkStep(OBS, [MSFT, ETN], links).form.candidates.map((c) => [c.symbol, c.linkAlsoNames]).sort()).toEqual([['ETN', ['MSFT']], ['MSFT', ['ETN']]]);
      }
      // the seller waits alone, the company the player named paid beside it and not proposed: refused, as before F
      expect(contextOf(linkStep(OBS_MSFT, [ETN], [ETN]).form, 'ETN')).toMatchObject({ reason: 'link_names_many' });
      expect(linkStep(OBS, [ETN], [ETN]).form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['MSFT']]]);
      // the company the player named waits alone, its paid seller beside it: refused, as before F
      expect(contextOf(linkStep(OBS_MSFT, [MSFT], [MSFT]).form, 'MSFT')).toMatchObject({ reason: 'link_names_many' });
      expect(linkStep(OBS, [MSFT], [MSFT]).form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['MSFT', ['ETN']]]);
    });

    it('a company the player named by a listed everyday name ("Google", "Facebook") is named by the player for F too (review R8, P1)', () => {
      for (const [said, buyer, fact] of [
        ['Google is spending billions on new data centers.', { name: 'Alphabet', symbol: 'GOOGL' }, 'Google buys switchgear from Eaton for its data centers.'],
        ['Facebook is spending billions on new data centers.', { name: 'Meta Platforms', symbol: 'META' }, 'Facebook buys switchgear from Eaton for its data centers.'],
      ]) {
        const many = earlier(7, { fact });
        const paid = [ETN, buyer];
        const b = prop(buyer, 'Product owner', many.findingId);
        const etn = prop(ETN, 'Supplier', many.findingId);
        // the sentence names the buyer only by its everyday name: namesCompany reads no such name, the strict name test does
        expect([namesCompany(said, buyer), namesStockOf(said, buyer)], said).toEqual([false, true]);
        for (const candidates of [[b, etn], [etn, b]]) {
          const r = run(said, candidates, many, paid);
          expect(r.form.candidates, said).toEqual([]);
          expect(pendingOf(r), said).toEqual(candidates.map((p) => [p.symbol, 'link_names_many']));
          // the control: a sentence that names neither, so F's support stands
          expect(run(OBS, candidates, many, paid).form.candidates.map((c) => [c.symbol, c.linkAlsoNames]), said).toEqual(candidates.map((p) => [p.symbol, [p.symbol === 'ETN' ? buyer.symbol : 'ETN']]));
        }
        // the seller alone, the buyer paid beside it and not proposed
        expect(pendingOf(run(said, [etn], many, paid)), said).toEqual([['ETN', 'link_names_many']]);
        // on the link step: the buyer waits, then its link entry cites the fact
        const first = run(said, [prop(buyer, 'Product owner', null)], many, paid);
        const after = settleFormStep(first.form, { todayEt: TODAY, step: step(), findingsById: byId(first.findings), nowIso: NOW });
        const linked = checkFormTurn('link', { findings: [], links: [{ name: buyer.name, symbol: buyer.symbol, sells: `${buyer.name} sells or runs data center gear.`, ifRight: 'gains', link: many.findingId }], plain: 'x' },
          ctxOf({ form: after, observation: said, recordFindings: [many], prior: [7], items: [item(1)] }));
        expect(contextOf(linked.form, buyer.symbol), said).toMatchObject({ reason: 'link_names_many' });
        // on the link step, the seller waits alone, the buyer paid beside it and not proposed: refused, as before F; with a
        // sentence that names neither, F's support stands (the delta lens's 2)
        const sellerLinked = (obs) => {
          const s1 = run(obs, [prop(ETN, 'Supplier', null)], many, paid);
          const s2 = settleFormStep(s1.form, { todayEt: TODAY, step: step(), findingsById: byId(s1.findings), nowIso: NOW });
          return checkFormTurn('link', { findings: [], links: [{ name: 'Eaton', symbol: 'ETN', sells: 'Eaton sells or runs data center gear.', ifRight: 'gains', link: many.findingId }], plain: 'x' },
            ctxOf({ form: s2, observation: obs, recordFindings: [many], prior: [7], items: [item(1)] }));
        };
        const refused = sellerLinked(said);
        expect(refused.form.candidates, said).toEqual([]);
        expect(contextOf(refused.form, 'ETN'), said).toMatchObject({ reason: 'link_names_many' });
        expect(sellerLinked(OBS).form.candidates.map((c) => [c.symbol, c.linkAlsoNames]), said).toEqual([['ETN', [buyer.symbol]]]);
      }
    });

    it('a company the player named in lower case ("microsoft") is named by the player for F: the sentence is read by both name tests (the delta lens\'s 1)', () => {
      const said = 'microsoft is spending billions on new data centers.';
      // namesCompany reads the lower-case name; the strict name test does not
      expect([namesCompany(said, MSFT), namesStockOf(said, MSFT)]).toEqual([true, false]);
      const many = buys();
      const msft = prop(MSFT, 'Product owner', many.findingId);
      const etn = prop(ETN, 'Supplier', many.findingId);
      for (const candidates of [[msft, etn], [etn, msft]]) {
        const r = run(said, candidates, many);
        expect(r.form.candidates).toEqual([]);
        expect(pendingOf(r)).toEqual(candidates.map((p) => [p.symbol, 'link_names_many']));
      }
      // each half alone
      expect(pendingOf(run(said, [msft], many))).toEqual([['MSFT', 'link_names_many']]);
      expect(pendingOf(run(said, [etn], many))).toEqual([['ETN', 'link_names_many']]);
      // the control: a sentence that names neither, so F's support stands
      expect(run(OBS, [etn], many).form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['MSFT']]]);
    });

    it('beta task 1.6 (ruling C1): a symbol in lower case on the hand list ("msft") is named by the player for F too — companiesNamedBy on top of both name tests', () => {
      const said = 'msft is spending billions on new data centers.';
      // neither of the two tests F read before the task reads it; companiesNamedBy does
      expect([namesCompany(said, MSFT), namesStockOf(said, MSFT)]).toEqual([false, false]);
      expect(companiesNamedBy(said).map((n) => n.symbol)).toEqual(['MSFT']);
      const many = buys();
      const etn = prop(ETN, 'Supplier', many.findingId);
      // the seller alone, the company the player named beside it: refused, as before F
      expect(pendingOf(run(said, [etn], many))).toEqual([['ETN', 'link_names_many']]);
      // the control: a sentence that names neither, so F's support stands
      expect(run(OBS, [etn], many).form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['MSFT']]]);
    });

    it('beta task 1.6 (ruling C1): F still reads every name the loose test reads — "Health" for CVS Health, a trap entry the named_by_player rule no longer reads, still turns F off for a link beside it', () => {
      const said = 'Health insurers say their members are using far more medical care than expected.';
      const CVS = { name: 'CVS Health', symbol: 'CVS' };
      // only the loose test reads it: not the strict test, not companiesNamedBy
      expect([namesCompany(said, CVS), namesStockOf(said, CVS)]).toEqual([true, false]);
      expect(companiesNamedBy(said).map((n) => n.symbol)).not.toContain('CVS');
      const many = earlier(7, { fact: 'Eaton supplies switchgear to CVS Health data centers.' });
      const etn = prop(ETN, 'Supplier', many.findingId);
      // the seller alone, CVS paid beside it and read in the sentence: refused, as on main
      expect(pendingOf(run(said, [etn], many, [ETN, CVS]))).toEqual([['ETN', 'link_names_many']]);
      // the control: a sentence that names neither, so F's support stands
      expect(run(OBS, [etn], many, [ETN, CVS]).form.candidates.map((c) => [c.symbol, c.linkAlsoNames])).toEqual([['ETN', ['CVS']]]);
    });

    it('an everyday name in the sentence is named for F and, since beta task 1.6 (ruling C1), for the named_by_player rule; the marks still read namesCompany alone (the delta lens\'s 3)', () => {
      const GOOGL = { name: 'Alphabet', symbol: 'GOOGL' };
      const own = earlier(8, { symbol: 'GOOGL', fact: 'Alphabet runs its own data centers.' });
      const cand = prop(GOOGL, 'Product owner', own.findingId);
      // "Google" (an everyday name): named for the rule (companiesNamedBy), not for the marks. Paid: a candidate, not
      // marked; not paid: context as named by the player (before task 1.6, a candidate still)
      const google = 'Google is spending billions on new data centers.';
      expect(run(google, [cand], own, [ETN, GOOGL], 8).form.candidates.map((c) => [c.symbol, c.marks.namedByPlayer])).toEqual([['GOOGL', false]]);
      const notPaid = run(google, [cand], own, [ETN], 8);
      expect(notPaid.form.candidates).toEqual([]);
      expect(contextOf(notPaid.form, 'GOOGL')).toMatchObject({ reason: 'named_by_player' });
      // the control: "Alphabet" (its name) is named for both: paid, marked; not paid, context as named by the player
      const alphabet = 'Alphabet is spending billions on new data centers.';
      expect(run(alphabet, [cand], own, [ETN, GOOGL], 8).form.candidates.map((c) => [c.symbol, c.marks.namedByPlayer])).toEqual([['GOOGL', true]]);
      expect(contextOf(run(alphabet, [cand], own, [ETN], 8).form, 'GOOGL')).toMatchObject({ reason: 'named_by_player' });
    });
  });
});

describe('the third repair round, G0 stands (G1 failed the replay\'s safety test): a paid company proposed under a loose role', () => {
  const paidEaton = { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }] };
  const runFind = (flow, candidate) => checkFormTurn('find', findOut({ flow, findings: [eatonLink], candidates: [candidate] }), ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1)] }));

  it.each(['Partner', 'Other', 'Customer', 'Competitor'])('a company the flow shows paid, not paying, marked gains, under the role %s goes to context by its role, as built', (role) => {
    const r = runFind(paidEaton, { ...eaton, role });
    expect(r.form.candidates).toEqual([]);
    expect(r.form.pending).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'role', role });
  });

  it('the control: the same company under a seller\'s role is a candidate, and stores no mark of the flow', () => {
    const r = runFind(paidEaton, eaton);
    expect(r.form.candidates[0]).toMatchObject({ symbol: 'ETN', role: 'Supplier' });
    expect(r.form.candidates[0]).not.toHaveProperty('roleFromFlow');
    expect(contextOf(r.form, 'ETN')).toBeUndefined();
  });

  it('a find step\'s loose role with no link never waits for the link step: it goes to context at once', () => {
    const r = runFind(paidEaton, { ...eaton, role: 'Partner', link: null });
    expect(r.form.pending).toEqual([]);
    expect(contextOf(r.form, 'ETN')).toMatchObject({ reason: 'role', role: 'Partner' });
  });

  it('the choice check accepts a seller\'s role only: a Partner relationship finding is refused, a Supplier one accepted', () => {
    const fact = earlier(5, { symbol: 'ETN', fact: 'Eaton reported record orders.' });
    const of = (n, role) => earlier(n, { kind: 'relationship', symbol: 'ETN', fact: `${role} · Eaton sells switchgear to data center builders.` });
    const choiceOf = (rel, extra = {}) => ({ choice: { symbol: 'ETN', name: 'Eaton Corporation PLC', by: 'agent' }, candidates: [{ symbol: 'ETN', findingId: rel.findingId, ...extra }], fields: { fact: { findingId: fact.findingId } } });
    const partner = of(4, 'Partner');
    expect(matchOf(choiceOf(partner, { role: 'Partner', roleFromFlow: true }), byId([partner, fact]))).toMatchObject({ ok: false, failedField: 'choice', sellerRole: 'Partner' });
    const supplier = of(6, 'Supplier');
    expect(matchOf(choiceOf(supplier), byId([supplier, fact]))).toMatchObject({ ok: true, sellerRole: 'Supplier' });
  });
});

describe('the third repair round, H: the one dated fact', () => {
  const gevLink = { tempId: 't2', kind: 'relationship', fact: 'GE Vernova supplies turbines to data center builders.', symbol: 'GEV', company: 'GE Vernova', item: 2, date: null };
  const gev = { name: 'GE Vernova', symbol: 'GEV', role: 'Supplier', sells: 'GE Vernova sells turbines that data center builders pay for.', ifRight: 'gains', link: 't2' };
  const OWN_LINE = 'The fact it cited was the form\'s own line, so the fact is the source that confirmed the company.';
  /** Two candidates (ETN, GEV), the agent's choice ETN. `linkDate`: the publication date of ETN's link's item. */
  function chosenForm({ linkDate = '2026-12-01T00:00:00.000Z', gevDate } = {}) {
    const find = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'x', paid: [{ name: 'Eaton', symbol: 'ETN' }, { name: 'GE Vernova', symbol: 'GEV' }] }, findings: [eatonLink, gevLink], candidates: [eaton, gev] }),
      ctxOf({ form: sentenceForm(OBS), observation: OBS, items: [item(1, { date: linkDate }), gevDate === undefined ? item(2) : item(2, { date: gevDate })] }));
    const settled = settleFormStep(find.form, { todayEt: TODAY, step: step(), findingsById: byId(find.findings), nowIso: NOW });
    return { find, form: chooseIn(settled, { agent: true }, { universe, names }).form, prior: [[1, linkDate], gevDate === undefined ? 2 : [2, gevDate]] };
  }
  const own = (find, symbol) => find.form.candidates.find((c) => c.symbol === symbol);
  const fill = ({ find, form, prior }, fact, { findings = [], items = [] } = {}) => checkFormTurn('fill', { findings, fact, plain: 'x' }, ctxOf({ form, observation: OBS, recordFindings: find.findings, prior, items }));

  it('H1: a citation of the chosen candidate\'s own line reads as its link finding, which passes every check; the form stores it and says so', () => {
    const c = chosenForm();
    const r = fill(c, own(c.find, 'ETN').findingId);
    expect(r.form.fields.fact).toMatchObject({
      state: 'filled', findingId: own(c.find, 'ETN').linkFindingId, text: eatonLink.fact, url: url(1), publishedDate: '2026-12-01', fromLink: 'own_line', citedFindingId: own(c.find, 'ETN').findingId,
    });
    // review D6: the stored link finding keeps its role; the fact shows it without. The control: the same finding cited
    // directly (no fallback) is the fact as it is stored, as before
    const linkFinding = c.find.findings.find((f) => f.findingId === own(c.find, 'ETN').linkFindingId);
    expect(linkFinding.fact).toBe(`Other · ${eatonLink.fact}`);
    expect(fill(c, linkFinding.findingId).form.fields.fact).toMatchObject({ state: 'filled', text: linkFinding.fact, findingId: linkFinding.findingId });
    expect(fill(c, linkFinding.findingId).form.fields.fact).not.toHaveProperty('fromLink');
    expect(r.notes.filter((n) => n.code.startsWith('fact_from_link')).map((n) => [n.code, n.field, n.reason])).toEqual([['fact_from_link:own_line', 'fact', OWN_LINE]]);
  });

  it('a citation of another candidate\'s own line is refused, as before (the letter\'s control)', () => {
    const c = chosenForm();
    const r = fill(c, own(c.find, 'GEV').findingId);
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified', reason: "The fact it cited is the form's own line on what the company sells, not a source's fact." });
    expect(r.form.fields.fact).not.toHaveProperty('fromLink');
    expect(r.notes.some((n) => n.code.startsWith('fact_from_link'))).toBe(false);
    // and when the other candidate's link has no date, so its own line has none either: still refused as the form's own
    // line, never read as an undated source (review: the undated case reads only a finding that is no candidate's line)
    const undated = chosenForm({ gevDate: null });
    const r2 = fill(undated, own(undated.find, 'GEV').findingId);
    expect(r2.form.fields.fact).toMatchObject({ state: 'not_verified', reason: "The fact it cited is the form's own line on what the company sells, not a source's fact." });
    expect(r2.form.fields.fact).not.toHaveProperty('fromLink');
  });

  it('a link finding with no date is refused with the date\'s reason: no second fallback (the letter\'s control)', () => {
    const c = chosenForm({ linkDate: null });
    const r = fill(c, own(c.find, 'ETN').findingId);
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact has no publication date.' });
    expect(r.form.fields.fact).not.toHaveProperty('fromLink');
  });

  it('H2: a sourced finding with a link and no publication date reads as the chosen candidate\'s link finding', () => {
    const c = chosenForm();
    const undated = { tempId: 't7', kind: 'coverage', fact: 'Eaton won new data center orders.', symbol: 'ETN', company: 'Eaton', item: 5, date: null };
    const r = fill(c, 't7', { findings: [undated], items: [item(5, { date: null })] });
    expect(r.form.fields.fact).toMatchObject({ state: 'filled', findingId: own(c.find, 'ETN').linkFindingId, publishedDate: '2026-12-01', fromLink: 'undated' });
    expect(r.form.fields.fact.citedFindingId).not.toBe(own(c.find, 'ETN').linkFindingId);
    expect(r.notes.filter((n) => n.code.startsWith('fact_from_link')).map((n) => n.reason)).toEqual(['The fact it cited had no publication date, so the fact is the source that confirmed the company.']);
    // the control: the same finding with a date stays the fact it cited
    const dated = fill(c, 't7', { findings: [undated], items: [item(5)] });
    expect(dated.form.fields.fact).toMatchObject({ state: 'filled', text: undated.fact, publishedDate: '2026-12-01' });
    expect(dated.form.fields.fact).not.toHaveProperty('fromLink');
  });

  it('H2 reads only where the date check would refuse: an inference or a finding from no search is refused with its own reason', () => {
    const c = chosenForm();
    const inf = inferenceFinding('Eaton may win more orders.');
    const r = checkFormTurn('fill', { findings: [], fact: inf.findingId, plain: 'x' }, ctxOf({ form: c.form, observation: OBS, recordFindings: [...c.find.findings, inf], prior: c.prior }));
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact it cited is not a sourced fact from a search in this session.' });
    const notSearched = earlier(30, { symbol: 'ETN', fact: 'Eaton won orders.' });
    const r2 = checkFormTurn('fill', { findings: [], fact: notSearched.findingId, plain: 'x' }, ctxOf({ form: c.form, observation: OBS, recordFindings: [...c.find.findings, notSearched], prior: c.prior }));
    expect(r2.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact it cited is not a sourced fact from a search in this session.' });
  });

  it('with no candidate chosen there is no link finding: an undated fact is refused on a ticker-first form and on a player\'s pick from context', () => {
    const undatedDe = { ...deereFact, item: 1 };
    const ticker = checkFormTurn('fill', { findings: [undatedDe], fact: 't1', plain: 'x' }, ctxOf({ form: deereForm(), observation: 'DE', items: [item(1, { date: null })] }));
    expect(ticker.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact has no publication date.' });
    const c = chosenForm();
    const picked = { ...c.form, choice: { symbol: 'MSFT', name: 'Microsoft Corporation', by: 'player', fromContext: true } };
    const undatedMsft = { tempId: 't8', kind: 'coverage', fact: 'Microsoft is building more data centers.', symbol: 'MSFT', company: 'Microsoft', item: 6, date: null };
    const r = checkFormTurn('fill', { findings: [undatedMsft], fact: 't8', plain: 'x' }, ctxOf({ form: picked, observation: OBS, recordFindings: c.find.findings, prior: c.prior, items: [item(6, { date: null })] }));
    expect(r.form.fields.fact).toMatchObject({ state: 'not_verified', reason: 'The fact has no publication date.' });
  });

  it('end to end: a fill citing the form\'s own line completes on the link finding, and the match holds', () => {
    const c = chosenForm();
    const { form } = runFill(c.form, {
      findings: [], question: 'Will Eaton keep winning data center orders through next year?', fact: own(c.find, 'ETN').findingId,
      wrongIf: { text: "Eaton's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: [] },
      peers: [], whatToCheck: "Whether Eaton's data center orders keep rising.", plain: 'x',
    }, { kind: 'retry', items: [], recordFindings: c.find.findings, prior: c.prior });
    expect(form.fields.fact).toMatchObject({ state: 'filled', fromLink: 'own_line' });
    expect(form.match).toMatchObject({ ok: true, symbol: 'ETN', sellerRole: 'Supplier' });
    expect(form.state).toBe('complete');
  });
});

// ── beta task 1.6: reading company names on the wider list ───────────────────────────────────────────────────────────

describe('beta task 1.6, 3.1: which listed companies the player\'s sentence names (companiesNamedBy)', () => {
  const RU = RESEARCH_SESSION_UNIVERSE;
  const named = (sentence, u = universe) => companiesNamedBy(sentence, { universe: u }).map((n) => n.symbol);
  const both = [['the game list', universe], ['the research list', RU]];

  // the owner's note of Dec 13: the nine trap entries read by hand; none names its company
  const NINE = [
    ['cases.json B7', 'Health insurers say their members are using far more medical care than expected.', ['ELV', 'CVS'], universe],
    ['cases.fresh-2.json B6', 'Mining companies are ordering more of the giant trucks they use to haul copper and gold ore.', ['FCX'], universe],
    ['cases.fresh-3.json U1', 'The Postal Service keeps raising the price of stamps.', ['UPS'], universe],
    ['cases.fresh-4.json U4', 'Uniqlo keeps opening big new stores in American cities.', ['ROST'], universe],
    ['cases.fresh-4w.json U4', 'Uniqlo keeps opening big new stores in American cities.', ['ROST'], RU],
    ['cases.fresh-5w.json S8', 'Airlines have ordered so many new planes that the wait for one runs for years.', ['UAL', 'AAL', 'LUV'], RU],
  ];
  it.each(NINE)('the nine trap entries (%s): the named_by_player rule reads none of them; rule F still reads each, by the two tests it read before the task', (id, sentence, traps, u) => {
    for (const symbol of traps) {
      const c = { symbol, name: displayNameOf(symbol) };
      expect(named(sentence, u), `${id} ${symbol}`).not.toContain(symbol);
      expect(namesCompany(sentence, c) || namesStockOf(sentence, c), `${id} ${symbol}`).toBe(true);
    }
  });

  it('an ordinary word no longer turns a proposed company to context as named by the player: "companies" is not Williams Companies (pack 5 B5)', () => {
    const said = 'Power companies like Duke Energy and Southern are signing long contracts with pipeline owners to bring more natural gas to their plants.';
    const WMB = { name: 'Williams Companies', symbol: 'WMB' };
    expect(namesCompany(said, WMB)).toBe(true); // the loose test, which the rule read before the task
    expect(named(said)).not.toContain('WMB');
    const link = { tempId: 't1', kind: 'relationship', fact: 'Williams runs the Transco pipeline that carries gas to power plants.', symbol: 'WMB', company: 'Williams', item: 1, date: null };
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [] }, findings: [link], candidates: [{ ...WMB, role: 'Supplier', sells: 'Williams sells gas pipeline capacity.', ifRight: 'gains', link: 't1' }] });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(said), observation: said, items: [item(1)] }));
    expect(contextOf(r.form, 'WMB')?.reason).not.toBe('named_by_player');
    // the control: a sentence that names the company still turns it to context, by its whole name
    const byName = 'The Williams Companies keeps adding pipeline capacity for power plants.';
    expect(contextOf(checkFormTurn('find', out, ctxOf({ form: sentenceForm(byName), observation: byName, items: [item(1)] })).form, 'WMB')).toMatchObject({ reason: 'named_by_player' });
  });

  it('the exam\'s marks keep the loose test: a paid company the sentence reaches only through an ordinary word is still marked', () => {
    const said = 'Power companies like Duke Energy and Southern are signing long contracts with pipeline owners to bring more natural gas to their plants.';
    const WMB = { name: 'Williams Companies', symbol: 'WMB' };
    const link = { tempId: 't1', kind: 'relationship', fact: 'Williams runs the Transco pipeline that carries gas to power plants.', symbol: 'WMB', company: 'Williams', item: 1, date: null };
    const out = findOut({ flow: { payers: [], bought: 'x', paid: [WMB] }, findings: [link], candidates: [{ ...WMB, role: 'Supplier', sells: 'Williams sells gas pipeline capacity.', ifRight: 'gains', link: 't1' }] });
    const r = checkFormTurn('find', out, ctxOf({ form: sentenceForm(said), observation: said, items: [item(1)] }));
    expect(r.form.candidates.map((c) => [c.symbol, c.marks.namedByPlayer])).toEqual([['WMB', true]]);
  });

  it.each(both)('C11 on %s: aon, cme, csx, fmc, slb and udr count in lower case; dow, ppl and rtx only in capitals; all nine in capitals', (label, u) => {
    expect(named('aon cme csx fmc slb udr', u).sort()).toEqual(['AON', 'CME', 'CSX', 'FMC', 'SLB', 'UDR']);
    expect(named('the dow and ppl and rtx', u)).toEqual([]);
    expect(named('AON CME CSX FMC SLB UDR DOW PPL RTX', u).sort()).toEqual(['AON', 'CME', 'CSX', 'DOW', 'FMC', 'PPL', 'RTX', 'SLB', 'UDR']);
  });

  it.each(both)('the founder\'s answers of Dec 13 on %s: emr and gis name no company in lower case, only in capitals; the seven kept names and the seven kept symbols count in lower case; brk-b only in capitals', (label, u) => {
    expect(named('Hospitals are replacing their emr systems.', u)).toEqual([]);
    expect(named('Cities keep buying gis mapping software.', u)).toEqual([]);
    expect(named('emr gis', u)).toEqual([]);
    expect(named('EMR and GIS', u).sort()).toEqual(['EMR', 'GIS']);
    expect(named('fox visa apple affirm intel oracle amazon', u).sort()).toEqual(['AAPL', 'AFRM', 'AMZN', 'FOXA', 'INTC', 'ORCL', 'V']);
    expect(named('iff lmt noc hal len lin vici', u).sort()).toEqual(['HAL', 'IFF', 'LEN', 'LIN', 'LMT', 'NOC', 'VICI']);
    expect(named('brk-b', u)).toEqual([]);
    expect(named('BRK-B', u)).toEqual(['BRK-B']);
  });

  // the plan owner's note of Dec 13: a game company's short name counts in lower case (the 54, as the owner wrote them, and
  // o'reilly with the other apostrophe too); 21 more count only with their capital
  const SHORT_ON = [
    ['abbott', 'ABT'], ['alexandria', 'ARE'], ['bristol-myers', 'BMY'], ['berkshire', 'BRK-B'], ['hathaway', 'BRK-B'],
    ['conagra', 'CAG'], ['chipotle', 'CMG'], ['coinbase', 'COIN'], ['costco', 'COST'], ['cisco', 'CSCO'],
    ['dupont', 'DD'], ['horton', 'DHI'], ['devon', 'DVN'], ['elevance', 'ELV'], ['emerson', 'EMR'], ['ford', 'F'],
    ['diamondback', 'FANG'], ['freeport-mcmoran', 'FCX'], ['vernova', 'GEV'], ['gilead', 'GILD'], ['sachs', 'GS'],
    ['robinhood', 'HOOD'], ['kraft', 'KHC'], ['heinz', 'KHC'], ['lockheed', 'LMT'], ['lowe\'s', 'LOW'],
    ['mid-america', 'MAA'], ['marriott', 'MAR'], ['mondelez', 'MDLZ'], ['meta', 'META'], ['nextera', 'NEE'],
    ['newmont', 'NEM'], ['goldcorp', 'NEM'], ['northrop', 'NOC'], ['grumman', 'NOC'], ['novo', 'NVO'],
    ['o\'reilly', 'ORLY'], ['occidental', 'OXY'], ['procter', 'PG'], ['quanta', 'PWR'], ['ross', 'ROST'],
    ['schwab', 'SCHW'], ['simon', 'SPG'], ['sempra', 'SRE'], ['thermo', 'TMO'], ['t-mobile', 'TMUS'], ['targa', 'TRGP'],
    ['tyson', 'TSN'], ['take-two', 'TTWO'], ['valero', 'VLO'], ['vulcan', 'VMC'], ['verizon', 'VZ'], ['fargo', 'WFC'],
    ['xcel', 'XEL'],
    ["o'reilly".replace("'", String.fromCharCode(0x2019)), 'ORLY'],
  ];
  const SHORT_OFF = [
    ['automatic', 'ADP'], ['baker', 'BKR'], ['bloom', 'BE'], ['charter', 'CHTR'], ['chase', 'JPM'], ['depot', 'HD'],
    ['duke', 'DUK'], ['exchange', 'ICE'], ['extra', 'EXR'], ['income', 'O'], ['iron', 'IRM'], ['kinder', 'KMI'],
    ['marathon', 'MPC'], ['mills', 'GIS'], ['mountain', 'IRM'], ['palo', 'PANW'], ['philip', 'PM'], ['tree', 'DLTR'],
    ['walt', 'DIS'], ['wells', 'WFC'], ['news', 'NWS'],
  ];
  const onBoth = (rows) => rows.flatMap(([w, s]) => both.map(([label, u]) => [w, s, label, u]));
  // the exam owner's note of Dec 14: a run of two or more words of a game company's name counts in lower case where the
  // list holds it (15); 28 more are inner runs or ordinary phrases, read only with their capitals; each written as listed
  const RUNS_ON = [
    ['Advanced Micro', 'AMD'], ['Philip Morris', 'PM'], ['United Parcel', 'UPS'], ['Rocket Lab', 'RKLB'],
    ['Air Products', 'APD'], ['Martin Marietta', 'MLM'], ['American Electric', 'AEP'], ['Digital Realty', 'DLR'],
    ['Live Nation', 'LYV'], ['Illinois Tool', 'ITW'], ['International Flavors', 'IFF'],
    ['International Business', 'IBM'], ['Palo Alto', 'PANW'], ['Extra Space', 'EXR'], ['Automatic Data', 'ADP'],
  ];
  const RUNS_OFF = [
    ['Micro Devices', 'AMD'], ['Business Machines', 'IBM'], ['Alto Networks', 'PANW'], ['Fisher Scientific', 'TMO'],
    ['Mexican Grill', 'CMG'], ['Morris International', 'PM'], ['Parcel Service', 'UPS'], ['Data Processing', 'ADP'],
    ['Tool Works', 'ITW'], ['Lab USA', 'RKLB'], ['Air Products and', 'APD'], ['Products and', 'APD'],
    ['Products and Chemicals', 'APD'], ['Copper & Gold', 'FCX'], ['De Nemours', 'DD'], ['Marietta Materials', 'MLM'],
    ['Flavors & Fragrances', 'IFF'], ['Public Service', 'PEG'], ['Service Enterprise', 'PEG'],
    ['American Water', 'AWK'], ['Water Works', 'AWK'], ['Space Storage', 'EXR'], ['Real Estate', 'ARE'],
    ['Real Estate Equities', 'ARE'], ['Estate Equities', 'ARE'], ['Apartment Communities', 'MAA'],
    ['Interactive Software', 'TTWO'], ['Nation Entertainment', 'LYV'],
  ];

  it.each(onBoth(RUNS_ON))('the short run "%s" in lower case names %s on %s, by the hand list', (w, s, label, u) => {
    expect(companiesNamedBy(`${w.toLowerCase()} is up.`, { universe: u }).find((x) => x.symbol === s)?.by).toBe('lower case');
    expect(companiesNamedBy(`${w} is up.`, { universe: u }).find((x) => x.symbol === s)?.by).toBe('strict');
  });

  it.each(onBoth(RUNS_OFF))('the run "%s" in lower case names nothing as a run (%s, on %s); with its capitals it names its company', (w, s, label, u) => {
    const lower = w.toLowerCase();
    // "air products and" holds "air products", which is on the list: it names Air Products through that run alone
    expect(named(`${lower} is up.`, u)).toEqual(lower === 'air products and' ? named('air products is up.', u) : []);
    expect(companiesNamedBy(`${w} is up.`, { universe: u }).find((x) => x.symbol === s)?.by).toBe('strict');
  });


  it.each(onBoth(SHORT_ON))('the short name "%s" in lower case names %s on %s, by the hand list', (w, s, label, u) => {
    expect(companiesNamedBy(`${w} is up.`, { universe: u }).find((x) => x.symbol === s)?.by).toBe('lower case');
  });

  it.each(onBoth(SHORT_OFF))('"%s" names %s on %s only with its capital', (w, s, label, u) => {
    expect(named(`${w} is up.`, u)).not.toContain(s);
    const capital = `${w[0].toUpperCase()}${w.slice(1)}`;
    expect(companiesNamedBy(`${capital} is up.`, { universe: u }).find((x) => x.symbol === s)?.by).toBe('strict');
  });

  it.each(both)('the plan owner\'s note on %s: "costco is packed" reads Costco; a whole name reads in lower case where its single word is left off', (label, u) => {
    expect(SHORT_ON).toHaveLength(55);
    expect(SHORT_OFF).toHaveLength(21);
    expect(RUNS_ON).toHaveLength(15);
    expect(RUNS_OFF).toHaveLength(28);
    expect(named('costco is packed', u)).toEqual(['COST']);
    expect(named('Costco is packed', u)).toEqual(['COST']);
    for (const [phrase, s] of [['home depot', 'HD'], ['duke energy', 'DUK'], ['wells fargo', 'WFC'], ['philip morris', 'PM'], ['general mills', 'GIS'], ['philip morris international', 'PM']]) expect(named(`${phrase} is up.`, u), phrase).toContain(s);
  });

  it.each(both)('on %s, "stock", "class", "common" and "corporation" name no company, in either case (the loose test reads "stock" as CoreWeave and GM)', (label, u) => {
    expect(namesCompany('The stock rose.', { symbol: 'CRWV', name: displayNameOf('CRWV') })).toBe(true);
    expect(namesCompany('The stock rose.', { symbol: 'GM', name: displayNameOf('GM') })).toBe(true);
    for (const w of ['stock', 'class', 'common', 'corporation', 'Stock', 'Class', 'Common', 'Corporation', 'Common Stock', 'Class A', 'Inc']) {
      expect(named(`The ${w} rose.`, u), w).toEqual([]);
      expect(named(`${w} is up.`, u), w).toEqual([]);
    }
  });

  it('a company-form or share-type word is never a word of a name, where the strict test reads it as one ("Corporation of America", "Inc A")', () => {
    expect(namesStockOf('Corporation of America is up.', { symbol: 'ODC', name: displayNameOf('ODC') })).toBe(true);
    expect(namesStockOf('Inc A is up.', { symbol: 'UAA', name: displayNameOf('UAA') })).toBe(true);
    expect(named('Corporation of America is up.', RU)).toEqual([]);
    expect(named('Inc A is up.', RU)).toEqual([]);
    // the company itself, written by its name, is still read
    expect(named('Packaging Corporation of America raised prices.', RU)).toEqual(['PKG']);
    expect(named('Oil-Dri Corporation of America raised prices.', RU)).toContain('ODC');
  });

  it.each(both)('the hand list on %s: "msft", "nvda", "apple" and "visa" count in lower case; an ordinary word does not', (label, u) => {
    expect(named('i like msft and nvda', u).sort()).toEqual(['MSFT', 'NVDA']);
    expect(named('apple and visa keep growing', u).sort()).toEqual(['AAPL', 'V']);
    for (const w of ['are', 'now', 'cost', 'low', 'well', 'cat', 'key', 'all', 'booking', 'match', 'mosaic', 'progressive', 'southern']) expect(named(`I like ${w} a lot.`, u), w).toEqual([]);
    // in capitals, as listed, the strict test reads a symbol that is an ordinary word: "NOW", "COST"
    expect(named('NOW and COST rose.', u).sort()).toEqual(['COST', 'NOW']);
  });

  it('a research-only single word never counts in lower case; a whole name of two or more words does, on either list', () => {
    expect(named('mccormick keeps growing', RU)).toEqual([]);
    expect(named('McCormick keeps growing', RU)).toEqual(['MKC', 'MKC-V']);
    for (const u of [universe, RU]) {
      expect(named('home depot and dollar general', u), String(u === RU)).toEqual(['DG', 'HD']);
    }
    expect(named('apple hospitality reit', RU)).toContain('APLE');
  });

  it('a listed everyday name counts in any case ("google"), and so does the new one ("exxon mobil", C6)', () => {
    for (const u of [universe, RU]) {
      expect(named('google is spending billions', u)).toEqual(['GOOGL']);
      expect(named('exxon mobil pumps more oil', u)).toEqual(['XOM']);
    }
  });

  it('a name several share classes share names every class, never refused (ruling C7)', () => {
    expect(named('McCormick keeps growing.', RU)).toEqual(['MKC', 'MKC-V']);
    expect(named('Liberty Global keeps growing.', RU)).toEqual(['LBTYA', 'LBTYB', 'LBTYK']);
    expect(named('Zillow keeps growing.', RU)).toEqual(['Z', 'ZG']);
    expect(named('Heico keeps growing.', RU)).toEqual(['HEI', 'HEI-A']);
    expect(named('Brown-Forman keeps growing.', RU)).toEqual(['BF-A', 'BF-B']);
    for (const u of [universe, RU]) expect(named('Alphabet keeps growing.', u)).toEqual(['GOOG', 'GOOGL']);
    // two companies that share a name: both are named (the strict test also reads The Bancorp here, TBBK: its guard asks
    // whether "First Bancorp" is one company, and the lookup refuses a name two companies share; left as it is)
    expect(named('First Bancorp keeps growing.', RU)).toEqual(expect.arrayContaining(['FBNC', 'FBP']));
    expect(named('Blue Owl Capital keeps growing.', RU)).toEqual(['OBDC', 'OWL']);
  });

  it('each name read says how it was read, by symbol; an empty sentence names none', () => {
    expect(companiesNamedBy('Microsoft, google, home depot and msft.')).toEqual([
      { symbol: 'GOOGL', name: displayNameOf('GOOGL'), by: 'everyday' },
      { symbol: 'HD', name: displayNameOf('HD'), by: 'whole' },
      { symbol: 'MSFT', name: displayNameOf('MSFT'), by: 'strict' },
    ]);
    expect(companiesNamedBy('nvda')).toEqual([{ symbol: 'NVDA', name: displayNameOf('NVDA'), by: 'lower case' }]);
    expect(companiesNamedBy('')).toEqual([]);
    expect(companiesNamedBy('   ')).toEqual([]);
  });

  it.each(both)('beta task 1.5, the plan\'s ruling on Q1 (14 Dec), on %s: the hand list is tried before the whole name, so a whole name that holds one of its words reads `lower case`; a name that holds none stays `whole`; which companies are named does not change', (label, u) => {
    for (const [said, symbol] of [['microsoft corporation', 'MSFT'], ['advanced micro devices', 'AMD'], ['united parcel service', 'UPS'], ['palo alto networks', 'PANW']]) {
      expect(companiesNamedBy(said, { universe: u }).map((n) => [n.symbol, n.by]), said).toEqual([[symbol, 'lower case']]);
    }
    expect(companiesNamedBy('waste management stocks', { universe: u }).map((n) => [n.symbol, n.by])).toEqual([['WM', 'whole']]);
    expect(companiesNamedBy('quantum computing stocks', { universe: u }).map((n) => [n.symbol, n.by])).toEqual(u === RU ? [['QUBT', 'whole']] : []);
    expect(companiesNamedBy('home depot', { universe: u }).map((n) => [n.symbol, n.by])).toEqual([['HD', 'whole']]);
  });

  it('a company the session\'s list holds as retired is never named (no company is retired today: a list that retires Microsoft)', () => {
    const retiring = { has: (s) => universe.has(s), retired: (s) => s === 'MSFT' };
    expect(named('Microsoft and Eaton rose.')).toEqual(['ETN', 'MSFT']);
    expect(named('Microsoft and Eaton rose.', retiring)).toEqual(['ETN']);
  });
});

describe('beta task 1.6, 3.2: a name the model writes', () => {
  const RU = RESEARCH_SESSION_UNIVERSE;
  const sym = (name, symbol = null, u = universe) => companyOf({ name, symbol }, { universe: u, names }).symbol;

  it.each([['Apple Inc.', 'AAPL'], ['Morgan Stanley', 'MS'], ['The Coca-Cola Company', 'KO'], ['FedEx Corporation', 'FDX'], ['Southern Company', 'SO'], ['Alphabet Inc Class A', 'GOOGL'], ['Alphabet Inc Class C', 'GOOG']])('Q3: the full listed name %s is %s on the research list', (name, symbol) => {
    expect(sym(name, null, RU)).toBe(symbol);
  });

  it('Q3: Alphabet by its full names on the game list; "Alphabet" and "Alphabet Inc" give GOOGL on both lists (ruling C7)', () => {
    expect(sym('Alphabet Inc Class A')).toBe('GOOGL');
    expect(sym('Alphabet Inc Class C')).toBe('GOOG');
    for (const u of [universe, RU]) for (const n of ['Alphabet', 'Alphabet Inc']) expect(sym(n, null, u), n).toBe('GOOGL');
  });

  it('Q4: a long form is its company on the research list, with or without its symbol (PKG, NWS)', () => {
    expect(sym('Packaging Corporation of America', null, RU)).toBe('PKG');
    expect(sym('Packaging Corporation of America', 'PKG', RU)).toBe('PKG');
    expect(sym('News Corporation B', null, RU)).toBe('NWS');
    expect(sym('Alphabet Incorporated Class A', null, RU)).toBe('GOOGL');
  });

  it('Q4 on the game list (C8 holds there under the plan\'s go): company-form words do not read alike, as on main; names written as listed still read', () => {
    expect(sym('Packaging Corporation of America')).toBe(null);
    expect(sym('Packaging Corporation of America', 'PKG')).toBe(null);
    expect(sym('News Corporation B')).toBe(null);
    expect(sym('Alphabet Incorporated Class A')).toBe(null);
    // control: the names as the game list writes them, and the whole listed names C3 reads on every list
    expect(sym('Packaging Corp of America')).toBe('PKG');
    expect(sym('News Corp B')).toBe('NWS');
    expect(sym('Alphabet Inc Class A')).toBe('GOOGL');
  });

  it('C6: "Exxon Mobil" is XOM on both lists', () => {
    for (const u of [universe, RU]) expect(sym('Exxon Mobil', null, u)).toBe('XOM');
  });

  it('C7: the table\'s groups give their ordinary share on the research list; uncertain groups and shared names stay refused', () => {
    expect(sym('McCormick', null, RU)).toBe('MKC');
    expect(sym('Brown-Forman', null, RU)).toBe('BF-B');
    expect(companyOf({ name: 'McCormick' }, { universe, names })).toEqual({ name: 'McCormick', symbol: null }); // off the game list
    for (const n of ['Heico', 'Zillow', 'Zillow Group Inc', 'Liberty Global', 'Liberty Latin America Ltd', 'First Bancorp', 'Blue Owl Capital']) expect(sym(n, null, RU), n).toBe(null);
  });

  it('one word that is one company\'s whole name and another\'s first word gives none on the research list, as before ("Vertex")', () => {
    expect(sym('Vertex', null, RU)).toBe(null);
    expect(sym('Vertex')).toBe('VRTX'); // the game list: as before
  });

  it('C2: on a research session a note after a comma keeps the symbol when the words before it are the whole listed name', () => {
    expect(sym('Match Group, the company behind Tinder', 'MTCH', RU)).toBe('MTCH');
    expect(sym('Apple Inc., the iPhone maker', 'AAPL', RU)).toBe('AAPL');
    // never the note, never a part of the name
    expect(sym('Tinder, owned by Match Group', 'MTCH', RU)).toBe(null);
    expect(sym('Group, the company behind Tinder', 'MTCH', RU)).toBe(null);
    expect(sym('America, the box maker', 'PKG', RU)).toBe(null);
    expect(sym('Packaging, the box maker', 'PKG', RU)).toBe(null);
    expect(sym('Meta Materials, a maker of films', 'META', RU)).toBe(null);
  });

  it('C2, a known difference: a game-list session keeps the behaviour Gate A was read on, so there such a name still loses its symbol', () => {
    expect(sym('Match Group, the company behind Tinder', 'MTCH')).toBe(null);
    expect(sym('Apple Inc., the iPhone maker', 'AAPL')).toBe(null);
  });

  it('C10: what the player types reads as before; only the new everyday name is new ("Exxon Mobil", as "ExxonMobil" already was)', () => {
    expect(readFormInput('Apple Inc.', { universe: RU })).toEqual({ read: 'sentence', symbol: null });
    expect(readFormInput('McCormick', { universe: RU })).toEqual({ read: 'sentence', symbol: null });
    for (const u of [universe, RU]) {
      expect(readFormInput('Alphabet', { universe: u })).toEqual({ read: 'sentence', symbol: null });
      expect(readFormInput('Packaging Corporation of America', { universe: u })).toEqual({ read: 'sentence', symbol: null });
      expect(readFormInput('Exxon Mobil', { universe: u })).toEqual({ read: 'ticker', symbol: 'XOM' });
      expect(readFormInput('ExxonMobil', { universe: u })).toEqual({ read: 'ticker', symbol: 'XOM' });
    }
  });
});
