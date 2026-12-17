// api/_utils/sharedResearch/form.removed.test.js
//
// Beta task 2.2, the event record (rulings Q-B, Q-C, Q-D and section 3.1): what checkFormTurn now also returns, and only
// returns. `removedSentences` holds what a step's checks took out, one entry beside each note that says so and in the
// notes' order, plus the question a check refused; `linkChecks` holds each candidate link a pass-1 step tested. Both are
// internal: nothing here reaches the stored form, its notes or the step's words (form.test.js holds those rows, and the
// replay proof holds them over the saved sittings). Every sentence below is made up for these rows.

import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { FINDING_ID_PREFIX, FINDINGS_MAX, buildFinding } from '../researchRecords/model.js';
import { gameUniverse } from './companies.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { readFormInput, openingFormOf, checkFormTurn } from './form.js';

const NOW = '2026-12-10T15:00:05.000Z';
const READ = '2026-12-10T15:00:00.000Z';
const TODAY = '2026-12-10';
const mint = () => `${FINDING_ID_PREFIX}${randomUUID()}`;
const universe = gameUniverse;
const names = { ...GAME_COMPANY_NAMES };
const url = (n) => `https://news${n}.example.com/story-${n}`;
const item = (index) => ({ index, url: url(index), host: `news${index}.example.com`, title: `Story ${index}`, highlights: [`Highlight ${index}`], publishedDate: '2026-12-01T00:00:00.000Z' });
const ctxOf = ({ form, observation, items = [], recordFindings = [] }) => ({
  form, observation, record: { findings: recordFindings }, items, readAt: items.length ? READ : null, session: { exchanges: [] },
  partnerExchangeId: randomUUID(), nowIso: NOW, todayEt: TODAY, mintFindingId: mint, universe, names, partnerName: null,
});
const OBS = 'Data centers are running short of power.';
const sentenceForm = () => openingFormOf({ text: OBS, input: readFormInput(OBS, { universe }), universe, names, nowIso: NOW });
const deereForm = () => openingFormOf({ text: 'DE', input: { read: 'ticker', symbol: 'DE' }, universe, names, nowIso: NOW });
const findOut = (over = {}) => ({
  flow: { payers: [], bought: 'power equipment for data centers', paid: [] },
  premise: { state: 'not_applicable', ref: null, line: 'This is a general trend, not one event.' },
  findings: [], candidates: [], context: [], plain: 'Data centers are buying more power equipment.', ...over,
});
const eatonLink = { tempId: 't1', kind: 'relationship', fact: 'Eaton supplies switchgear to data center builders.', symbol: 'ETN', company: 'Eaton', item: 1, date: null };
const eaton = { name: 'Eaton', symbol: 'ETN', role: 'Supplier', sells: 'Eaton sells switchgear that data center builders pay for.', ifRight: 'gains', link: 't1' };
const vernova = { name: 'GE Vernova', symbol: 'GEV', role: 'Supplier', sells: 'GE Vernova sells turbines to data center builders.', ifRight: 'gains', link: null };
const deereFact = { tempId: 't1', kind: 'earnings_fact', fact: 'Deere reported fiscal fourth-quarter sales down 11 percent.', symbol: 'DE', company: 'Deere', item: 1, date: null };
const catFinding = { tempId: 't2', kind: 'coverage', fact: 'Caterpillar sells tractors and loaders that compete with Deere.', symbol: 'CAT', company: 'Caterpillar', item: 2, date: null };
const fillOut = (over = {}) => ({
  findings: [deereFact, catFinding],
  question: "Will Deere's sales to farmers keep falling through next year?",
  fact: 't1',
  wrongIf: { text: "Deere's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
  peers: [{ name: 'Caterpillar', symbol: 'CAT', relation: 'competitor', why: 'Caterpillar competes with Deere for machine buyers.', ref: 't2' }],
  whatToCheck: "Whether Deere's orders from farmers keep falling.",
  plain: 'Deere reported lower sales.',
  ...over,
});

/** The notes that say something was taken out, in order: removal notes, and the findings screenedFindingsOf dropped. */
const VALIDATOR_DROP = 'A finding the record could not take was dropped.';
const removalNotesOf = (notes) => notes.filter((n) => /^(?:sentence_removed|name_removed):/.test(n.code) || (/^finding_dropped:/.test(n.code) && n.reason !== VALIDATOR_DROP));
const PREFIX = Object.freeze({ sentence: 'sentence_removed', name: 'name_removed', finding: 'finding_dropped' });
/** Each removed entry as the note beside it reads: code and field. The question has no note (ruling Q-D). */
const asNotes = (removed) => removed.filter((r) => r.kind !== 'question').map((r) => ({ code: `${PREFIX[r.kind]}:${r.code}`, field: r.field }));

describe('checkFormTurn: removedSentences, one entry beside each removal note, in order', () => {
  it('pass 1: sentences, names and screened findings, each beside its note; the field each came from', () => {
    const bad = { tempId: 't2', kind: 'coverage', fact: 'You should buy Eaton now.', symbol: 'ETN', company: 'Eaton', item: 1, date: null };
    const uncited = { tempId: 't3', kind: 'coverage', fact: 'Eaton is growing.', symbol: 'ETN', company: 'Eaton', item: 9, date: null };
    const r = checkFormTurn('find', findOut({
      flow: { payers: [{ name: 'Buy Nvidia now', symbol: null }], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      findings: [eatonLink, bad, uncited], candidates: [eaton],
      context: [{ name: 'Nvidia (strong buy)', symbol: null, why: 'It buys power gear.' }],
      plain: 'Data centers are buying more power gear. You should buy Eaton now.',
    }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    const kinds = r.removedSentences.map((x) => x.kind);
    expect(kinds).toEqual(expect.arrayContaining(['sentence', 'name', 'finding']));
    expect(asNotes(r.removedSentences)).toEqual(removalNotesOf(r.notes).map(({ code, field }) => ({ code, field })));
    // the screened findings: the cited item's link, or null; never a text
    const findings = r.removedSentences.filter((x) => x.kind === 'finding');
    expect(findings).toEqual([
      { kind: 'finding', field: 'findings', code: 'forbidden', url: url(1) },
      { kind: 'finding', field: 'findings', code: 'uncited', url: null },
    ]);
    // a name as written, and a sentence as written, are kept where the entry needs them (internal)
    expect(r.removedSentences.filter((x) => x.kind === 'name').map((x) => x.name)).toEqual(['Buy Nvidia now', 'Nvidia (strong buy)']);
    const sentence = r.removedSentences.find((x) => x.kind === 'sentence' && x.field === 'plain');
    expect(sentence).toEqual({ kind: 'sentence', field: 'plain', code: sentence.code, text: 'You should buy Eaton now.' });
  });

  it('a candidate\'s line on what it sells: the sentence its check took out, under candidates', () => {
    const sells = { ...eaton, sells: 'Eaton sells switchgear that data center builders pay for. You should buy Eaton now.' };
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [sells] }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    expect(r.form.candidates.map((c) => c.sells)).toEqual(['Eaton sells switchgear that data center builders pay for.']);
    expect(r.removedSentences).toEqual([{ kind: 'sentence', field: 'candidates', code: 'forbidden', text: 'You should buy Eaton now.' }]);
    expect(asNotes(r.removedSentences)).toEqual(removalNotesOf(r.notes).map(({ code, field }) => ({ code, field })));
  });

  it('nothing taken out: an empty list (never a missing one)', () => {
    const r = checkFormTurn('find', findOut({ flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    expect(r.removedSentences).toEqual([]);
    expect(removalNotesOf(r.notes)).toEqual([]);
  });

  it('pass 2: the refused question with its rule (no note names it), and a peer\'s removed name under peers', () => {
    const r = checkFormTurn('fill', fillOut({
      question: 'Will it fall?',
      peers: [...fillOut().peers, { name: 'Strong buy: Tesla', symbol: null, relation: 'competitor', why: 'x', ref: 't2' }],
      plain: 'Deere reported lower sales. Buy Deere now.',
    }), ctxOf({ form: deereForm(), observation: 'DE', items: [item(1), item(2)] }));
    expect(r.ok).toBe(true);
    expect(r.form.fields.question.state).toBe('not_verified');
    const question = r.removedSentences.filter((x) => x.kind === 'question');
    expect(question).toEqual([{ kind: 'question', field: 'question', code: 'length', text: 'Will it fall?' }]);
    expect(r.form.fields.question.reason).not.toBe('The question did not pass its checks.'); // the rule is one QUESTION_REASONS names
    expect(r.removedSentences.filter((x) => x.kind === 'name')).toEqual([{ kind: 'name', field: 'peers', code: 'forbidden', name: 'Strong buy: Tesla', symbol: null }]);
    expect(asNotes(r.removedSentences)).toEqual(removalNotesOf(r.notes).map(({ code, field }) => ({ code, field })));
  });

  it('a removed name is carried as the model wrote it, its symbol beside it (ruling Q-D; review EVR-A3)', () => {
    // the check reads the name cleaned and cut to 120 (companyOf), and drops a symbol that is not the name's; the entry
    // keeps both as written. The form, its notes and its text are the check's own: the second step below differs only in
    // what the model wrote past the check's reading, and all of them come out the same
    const long = `Buy Nvidia now,\n   ${'the best stock of all '.repeat(9)}`;
    expect(long.length).toBeGreaterThan(120);
    const step = (payer, peer) => [
      checkFormTurn('find', findOut({ flow: { payers: [payer], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] }, findings: [eatonLink], candidates: [eaton] }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)] })),
      checkFormTurn('fill', fillOut({ peers: [...fillOut().peers, peer] }), ctxOf({ form: deereForm(), observation: 'DE', items: [item(1), item(2)] })),
    ];
    const written = step({ name: long, symbol: 'NVDA' }, { name: 'Strong buy:   Tesla', symbol: 'TSLA', relation: 'competitor', why: 'x', ref: 't2' });
    const read = step({ name: long.replace(/\s+/g, ' ').trim().slice(0, 120), symbol: null }, { name: 'Strong buy: Tesla', symbol: null, relation: 'competitor', why: 'x', ref: 't2' });
    expect(written.map((r) => r.removedSentences.filter((x) => x.kind === 'name'))).toEqual([
      [{ kind: 'name', field: 'candidates', code: 'forbidden', name: long, symbol: 'NVDA' }],
      [{ kind: 'name', field: 'peers', code: 'forbidden', name: 'Strong buy:   Tesla', symbol: 'TSLA' }],
    ]);
    // each call mints its own finding ids: numbered in the order they first appear, the two compare
    const idsNumbered = (v) => {
      const seen = new Map();
      return JSON.parse(JSON.stringify(v).replace(new RegExp(`${FINDING_ID_PREFIX}[0-9a-f-]{36}`, 'g'), (id) => {
        if (!seen.has(id)) seen.set(id, `finding-${seen.size + 1}`);
        return seen.get(id);
      }));
    };
    for (const [i, r] of written.entries()) {
      expect(r.ok).toBe(true);
      const { removedSentences: _w, linkChecks: _l, ...rest } = r;
      const { removedSentences: _rw, linkChecks: _rl, ...asRead } = read[i];
      expect(idsNumbered(rest)).toEqual(idsNumbered(asRead));
      expect(asNotes(r.removedSentences)).toEqual(removalNotesOf(r.notes).map(({ code, field }) => ({ code, field })));
    }
    // a name or a symbol that is not text is carried as null
    const [odd] = step({ name: 'Buy Nvidia now', symbol: 7 }, fillOut().peers[0]);
    expect(odd.removedSentences.filter((x) => x.kind === 'name')).toEqual([{ kind: 'name', field: 'candidates', code: 'forbidden', name: 'Buy Nvidia now', symbol: null }]);
  });

  it('a question that is not text (review EVR-A1): the step goes on as on main, its entry has no text', () => {
    // the schema makes the question a string or null; a value past it must not make the step fail where main's would not
    for (const question of [JSON.parse('{"toString":1}'), 42]) {
      const r = checkFormTurn('fill', fillOut({ question }), ctxOf({ form: deereForm(), observation: 'DE', items: [item(1), item(2)] }));
      expect(r.ok).toBe(true);
      expect(r.form.fields.question.state).toBe('not_verified');
      expect(r.removedSentences.filter((x) => x.kind === 'question')).toEqual([{ kind: 'question', field: 'question', code: 'empty', text: null }]);
    }
  });

  it('a question that passes is not in it', () => {
    const r = checkFormTurn('fill', fillOut(), ctxOf({ form: deereForm(), observation: 'DE', items: [item(1), item(2)] }));
    expect(r.form.fields.question.state).toBe('filled');
    expect(r.removedSentences.filter((x) => x.kind === 'question')).toEqual([]);
  });

  it('a finding the record could not take (validatedOf) is not carried: the ruling names screenedFindingsOf', () => {
    // a record one finding short of full: the step's second finding is the one validateStepTurn refuses (findings_full)
    const stored = Array.from({ length: FINDINGS_MAX - 1 }, (_, i) => buildFinding({
      kind: 'coverage', symbol: null, fact: `Earlier finding number ${i + 1} on data center power.`,
      source: { recordKind: 'retrieval', recordId: url(100 + i), label: `news${100 + i}.example.com · Story`, url: url(100 + i) },
      at: '2026-12-01T00:00:00.000Z', asOf: '2026-12-01T00:00:00.000Z', status: 'verified', statusReason: null, supersedes: null,
    }, { findingId: mint(), nowIso: '2026-12-09T15:00:00.000Z' }));
    const second = { tempId: 't2', kind: 'coverage', fact: 'Data center builders keep ordering power gear.', symbol: null, company: null, item: 1, date: null };
    const r = checkFormTurn('find', findOut({ findings: [eatonLink, second], candidates: [eaton], flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] } }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)], recordFindings: stored }));
    expect(r.ok).toBe(true);
    const validated = r.notes.filter((n) => /^finding_dropped:/.test(n.code) && n.reason === VALIDATOR_DROP);
    expect(validated.map((n) => n.code)).toEqual(['finding_dropped:findings_full']); // the row reaches validatedOf's drop
    expect(r.removedSentences.filter((x) => x.kind === 'finding')).toEqual([]);
  });

  it('a step that fails whole returns no list: the route writes the failure, not the removals', () => {
    expect(checkFormTurn('find', null, ctxOf({ form: sentenceForm(), observation: OBS }))).toEqual({ ok: false, rule: 'unparseable' });
  });
});

describe('checkFormTurn: linkChecks, each candidate link a pass-1 step tested (section 3.1)', () => {
  it('a link that passed, with its finding and source, and a refused one with its reason code', () => {
    const r = checkFormTurn('find', findOut({
      flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }, { name: 'GE Vernova', symbol: 'GEV' }] },
      findings: [eatonLink], candidates: [eaton, vernova],
    }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    const [passed, refused] = r.linkChecks;
    expect(r.linkChecks).toHaveLength(2);
    // each under the name the form keeps for it (the list's own name)
    expect([passed.name, refused.name]).toEqual([r.form.candidates[0].name, r.form.pending[0].name]);
    expect(passed).toEqual({ name: passed.name, symbol: 'ETN', passed: true, code: null, findingId: expect.stringMatching(new RegExp(`^${FINDING_ID_PREFIX}`)), url: url(1) });
    expect(r.findings.map((f) => f.findingId)).toContain(passed.findingId);
    expect(refused).toEqual({ name: refused.name, symbol: 'GEV', passed: false, code: 'link_missing', findingId: null, url: null });
    // the waiting candidate keeps its reason on the form, as before: the list only adds
    expect(r.form.pending.map((p) => [p.symbol, p.reason])).toEqual([['GEV', 'link_missing']]);
  });

  it('a link that passed is not a candidate kept (review EVR-A4): with no line on what it sells, it goes to context', () => {
    const r = checkFormTurn('find', findOut({
      flow: { payers: [], bought: 'power gear', paid: [{ name: 'Eaton', symbol: 'ETN' }] },
      findings: [eatonLink], candidates: [{ ...eaton, sells: '' }],
    }), ctxOf({ form: sentenceForm(), observation: OBS, items: [item(1)] }));
    expect(r.ok).toBe(true);
    expect(r.linkChecks.map((l) => [l.symbol, l.passed, l.code])).toEqual([['ETN', true, null]]);
    expect(r.form.candidates).toEqual([]);
    expect(r.form.context.filter((c) => c.symbol === 'ETN').map((c) => c.reason)).toEqual(['no_sells_line']);
  });

  it('a pass-2 step tests no link: an empty list', () => {
    const r = checkFormTurn('fill', fillOut(), ctxOf({ form: deereForm(), observation: 'DE', items: [item(1), item(2)] }));
    expect(r.linkChecks).toEqual([]);
  });
});
