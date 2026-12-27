// api/_utils/planUpdates/sources.test.js
//
// Part C: the sources a plan's research counted, one a site. Held here: the list is as long as the count stored with the
// evidence level, over forms of every shape; each part's cited findings are the level's own; and the link, the day and
// the parts of a site with more than one page. Every sentence, name and link below is made up.

import { describe, it, expect } from 'vitest';
import { citedIdsOf, evidenceOf } from '../directionPlans/evidence.js';
import { planRowOf } from '../directionPlans/row.js';
import { FORM_DONE_AT, formDocs } from '../ideaPlans/__fixtures__/planForms.js';
import { SOURCE_PARTS } from './model.js';
import { sourcesOf, storedLevelOf } from './sources.js';

const DAY = '2026-12-23';
const finding = (n, over = {}) => ({ findingId: `f${n}`, fact: `Fact ${n} about the company.`, source: { recordKind: 'retrieval', url: `https://site${n}.example.com/story` }, asOf: null, ...over });
const at = (n, url, over = {}) => finding(n, { source: { recordKind: 'retrieval', url }, ...over });
/** Where a form can cite a finding, and the part of the idea it is cited for there. */
const PLACES = [
  ['premise', (f, id) => { f.premise = { state: 'shown', findingId: id }; }],
  ['company', (f, id) => { f.candidates[1].findingId = id; }],
  ['link', (f, id) => { f.candidates[1].linkFindingId = id; }],
  ['fact', (f, id) => { f.fields.fact.findingId = id; }],
  ['fact', (f, id) => { f.fields.fact.citedFindingId = id; }],
  ['wrong_if', (f, id) => { f.fields.wrongIf.findingIds = [id]; }],
  ['question', (f, id) => { f.fields.question.findingIds = ['none-of-them', id]; }],
  ['peers', (f, id) => { f.fields.peers.items = [{ symbol: 'CAT' }, { symbol: 'NUE', findingId: id }]; }],
];
const bareForm = () => ({
  state: 'complete', premise: null, choice: { symbol: 'ETN', by: 'agent' }, candidates: [{ symbol: 'GEV' }, { symbol: 'ETN' }],
  fields: { fact: {}, wrongIf: { findingIds: [] }, question: { findingIds: [] }, peers: { items: [] } },
});
/** A form citing `ids[i]` in place `i` (null: nothing there). */
const formCiting = (ids) => { const f = bareForm(); ids.forEach((id, i) => { if (id !== null) PLACES[i][1](f, id); }); return f; };
/** The searches of a session: one step of the partner's for each list of `[url, day]`. */
const sessionOf = (form, ...steps) => ({ form, exchanges: steps.map((items) => ({ who: 'partner', kind: 'step', retrieval: { items: items.map(([url, day]) => ({ url, publishedDate: day === null ? null : `${day}T09:00:00.000Z` })) } })) });
const ask = (form, findings, ...steps) => sourcesOf({ session: sessionOf(form, ...steps), record: { findings } });

describe('which part of the idea a source was cited for', () => {
  it('each place the research cites a finding is one part, and the parts cite what the level counts', () => {
    for (const [i, [part]] of PLACES.entries()) {
      const form = formCiting(PLACES.map((_, k) => (k === i ? 'f1' : null)));
      expect(citedIdsOf(form).filter((id) => id === 'f1'), part).toEqual(['f1']);
      expect(ask(form, [finding(1)]), part).toEqual([{ site: 'site1.example.com', url: 'https://site1.example.com/story', day: null, parts: [part] }]);
    }
    expect([...new Set(PLACES.map(([part]) => part))]).toEqual([...SOURCE_PARTS]);
  });
  it('one finding cited in every place is one source, with every part in its own order', () => {
    expect(ask(formCiting(PLACES.map(() => 'f1')), [finding(1)])).toEqual([{ site: 'site1.example.com', url: 'https://site1.example.com/story', day: null, parts: [...SOURCE_PARTS] }]);
  });
  it('another candidate\'s findings are not cited, and neither is a finding of the record no part names', () => {
    const form = formCiting(['f1']);
    form.candidates[0] = { symbol: 'GEV', findingId: 'f2', linkFindingId: 'f3' };
    expect(ask(form, [1, 2, 3, 4].map((n) => finding(n))).map((s) => s.site)).toEqual(['site1.example.com']);
  });
});

describe('one a site', () => {
  it('the link and the day are of the site\'s newest counted page, whichever is cited first; its parts are all its pages\'', () => {
    const pages = [at(1, 'https://www.news.example.com/old'), at(2, 'https://news.example.com/new'), at(3, 'https://m.news.example.com/undated')];
    const days = [['https://www.news.example.com/old', '2026-11-02'], ['https://news.example.com/new', '2026-12-10'], ['https://m.news.example.com/undated', null]];
    for (const cited of [['f1', 'f2', 'f3'], ['f2', 'f1', 'f3'], ['f3', 'f2', 'f1']]) {
      expect(ask(formCiting(cited), pages, days), cited.join()).toEqual([{ site: 'news.example.com', url: 'https://news.example.com/new', day: '2026-12-10', parts: ['premise', 'company', 'link'] }]);
    }
  });
  it('two pages of one day: the first one cited; a site with no dated page: its first, with no day', () => {
    const pages = [at(1, 'https://news.example.com/a'), at(2, 'https://news.example.com/b')];
    expect(ask(formCiting(['f2', 'f1']), pages, [['https://news.example.com/a', '2026-12-10'], ['https://news.example.com/b', '2026-12-10']])).toEqual([{ site: 'news.example.com', url: 'https://news.example.com/b', day: '2026-12-10', parts: ['premise', 'company'] }]);
    expect(ask(formCiting(['f2', 'f1']), pages)).toEqual([{ site: 'news.example.com', url: 'https://news.example.com/b', day: null, parts: ['premise', 'company'] }]);
  });
  it('a page\'s day is the search\'s own, else the finding\'s', () => {
    const url = 'https://site1.example.com/story';
    expect(ask(formCiting(['f1']), [finding(1, { asOf: '2026-12-01T00:00:00.000Z' })])[0].day).toBe('2026-12-01');
    expect(ask(formCiting(['f1']), [finding(1, { asOf: '2026-12-01T00:00:00.000Z' })], [[url, '2026-12-09']])[0].day).toBe('2026-12-09');
  });
  it('sites come in the order the idea cites them', () => {
    expect(ask(formCiting(['f3', 'f1', 'f2']), [1, 2, 3].map((n) => finding(n))).map((s) => s.site)).toEqual(['site3.example.com', 'site1.example.com', 'site2.example.com']);
  });
  it('nothing here says which way a source points', () => {
    const [source] = ask(formCiting(['f1']), [finding(1)]);
    expect(Object.keys(source)).toEqual(['site', 'url', 'day', 'parts']);
  });
});

describe('as many as the level counted', () => {
  // each page of the world: some sites twice, one page that leaves the thing out, one the player typed, one with no link
  const WORLD = [
    at(1, 'https://www.alpha.example.com/1'), at(2, 'https://alpha.example.com/2'), at(3, 'https://beta.example.com/3'), at(4, 'https://amp.beta.example.com/4', { asOf: '2026-12-02T00:00:00.000Z' }),
    at(5, 'https://gamma.example.com/5', { fact: 'The article does not state how much the company sells.' }), finding(6, { source: { recordKind: 'player', url: 'https://delta.example.com/6' } }), finding(7, { source: { recordKind: 'retrieval' } }),
    at(8, 'https://ir.alpha.example.com/8'),
  ];
  const SEARCHES = [['https://www.alpha.example.com/1', '2026-12-20'], ['https://alpha.example.com/2', null], ['https://beta.example.com/3', '2026-10-01']];
  it('over a thousand forms, each citing eight places of a world with every kind of page', () => {
    let seed = 20261225;
    const next = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 2 ** 32) * n); };
    const counts = new Set();
    for (let i = 0; i < 1_000; i += 1) {
      const form = formCiting(PLACES.map(() => [null, 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'not-on-the-record'][next(10)]));
      const got = ask(form, WORLD, SEARCHES);
      const stored = evidenceOf({ form, findings: WORLD, urls: new Map(SEARCHES.map(([url, day]) => [url, day === null ? null : `${day}T09:00:00.000Z`])), finishedDay: DAY });
      expect(got).toHaveLength(stored.sources);
      expect(got.filter((s) => s.day !== null)).toHaveLength(stored.dated);
      expect(new Set(got.map((s) => s.site)).size).toBe(got.length);
      for (const s of got) expect(s.parts.length, JSON.stringify(s)).toBeGreaterThan(0);
      counts.add(got.length);
    }
    expect([...counts].sort()).toEqual([0, 1, 2, 3]);
  });
  it('the fixture form as the store keeps it, beside the row its last step stored', () => {
    const docs = formDocs({ sessionId: 'plan-1', userId: 'player-one' });
    const [session, record] = [docs['sharedResearchSessions/plan-1'], docs['researchWork/sr_plan-1']];
    session.planRow = planRowOf({ form: session.form, findings: record.findings, urls: new Map(), nowIso: FORM_DONE_AT });
    const got = sourcesOf({ session, record });
    expect(got).toEqual([{ site: 'news1.example.com', url: 'https://news1.example.com/story-1', day: '2026-12-01', parts: ['fact', 'wrong_if'] }]);
    expect(got).toHaveLength(session.planRow.evidence.sources);
    expect(storedLevelOf(session)).toBe('thin');
  });
});

describe('what could not be read is not "no sources"', () => {
  it('no form, or no record: null; a form that cites nothing: an empty list', () => {
    const form = formCiting(['f1']);
    for (const world of [{ session: null, record: { findings: [] } }, { session: {}, record: { findings: [] } }, { session: { form: 'x' }, record: { findings: [] } }, { session: { form }, record: null }, { session: { form }, record: {} }]) expect(sourcesOf(world)).toBeNull();
    expect(ask(bareForm(), [finding(1)])).toEqual([]);
    expect(ask({ state: 'complete' }, [finding(1)])).toEqual([]);
  });
  it('the level is the stored one, and null when none this build knows is stored', () => {
    for (const level of ['thin', 'supported', 'well']) expect(storedLevelOf({ planRow: { evidence: { level } } })).toBe(level);
    for (const session of [undefined, null, {}, { planRow: null }, { planRow: { evidence: {} } }, { planRow: { evidence: { level: 'strong' } } }]) expect(storedLevelOf(session)).toBeNull();
  });
});
