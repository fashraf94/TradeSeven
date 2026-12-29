// src/services/directionPlansService.test.js
//
// The Plans tab's client: its requests, what each kind of answer resolves to, and the field-by-field reading of the answers (the contract
// v1.1). The run's are read from the server's own 25 example answers (plansRunAnswers.json, cut by script from the server chat's page of
// 23 Dec 2026), one row each, so a renamed field reddens a row. The network is fetchWithAuth's stand-in; nothing here leaves the machine.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ calls: [], next: null }));
vi.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, init) => { net.calls.push({ url, ...init }); return net.next(); },
}));

import {
  DIRECTION_PLANS_READ, RATE_WAIT_MS, acceptPlansNotice, advancePlansRun, followPlan, newRequestId, plansViewOf, readDirectionPlans, readFollowedPlan,
  readPlanChart, readPlansRun, readPlanToChoose, startPlansRun, stopFollowingPlan,
} from './directionPlansService';
import { NOTICE_DUE, PLANS_ANSWERS, PLANS_PAGES } from '../components/CommandCenter/__fixtures__/plansFixtures';
import RUN_ANSWERS from '../components/CommandCenter/__fixtures__/plansRunAnswers.json';
import { pictures as PICTURES, refusals as REFUSALS } from '../components/CommandCenter/__fixtures__/planPageAnswers.json';
import { newRunOf, runFormBlockOf, runFormIdOf, runViewOf } from '../../api/_utils/directionPlans/run.js';
import { agentChoiceOf } from '../../api/_utils/directionPlans/fanOut.js';
import { awaitingReadOf, openingFormOf } from '../../api/_utils/sharedResearch/form.js';
import { FORM_FIELDS, FORM_SHAPE } from '../constants/sharedResearch.js';
import { isValidForgeId } from '../../api/_utils/idValidation.js';

const answer = (status, body, headers = {}) => async () => ({ ok: status >= 200 && status < 300, status, headers: { get: (k) => headers[k] ?? null }, json: async () => { if (body === undefined) throw new SyntaxError('no JSON'); return body; } });
beforeEach(() => { net.calls = []; });

describe('the requests', () => {
  it('the read is one GET at one address, with no body', async () => {
    net.next = answer(200, PLANS_ANSWERS.empty);
    expect(await readDirectionPlans()).toEqual({ ok: true, view: plansViewOf(PLANS_ANSWERS.empty) });
    expect(net.calls.map((c) => [c.url, c.method, c.body])).toEqual([[DIRECTION_PLANS_READ, 'GET', undefined]]);
    expect(DIRECTION_PLANS_READ).toBe('/api/forge/shared-research?list=plans');
  });

  it('accepting sends the notice action and the version shown, and nothing that could start a run', async () => {
    net.next = answer(200, { notice: { version: 1, accepted: true } });
    expect(await acceptPlansNotice({ version: 1 })).toEqual({ ok: true, notice: { version: 1 } });
    expect(net.calls).toHaveLength(1);
    expect([net.calls[0].url, net.calls[0].method]).toEqual(['/api/forge/shared-research', 'POST']);
    expect(JSON.parse(net.calls[0].body)).toEqual({ action: 'notice', op: 'accept', version: 1 });
  });

  it.each([
    ['404: not admitted', answer(404, { error: 'not_found' }), { ok: false, off: true }],
    ['a refusal with its line', answer(409, { error: 'notice_changed', message: 'The note changed.' }), { ok: false, message: 'The note changed.', code: 'notice_changed' }],
    ['a refusal with no line', answer(500, { error: 'server_error' }), { ok: false, message: null, code: 'server_error', unsure: true }],
    ['a platform error page', answer(502), { ok: false, message: null, code: null, unsure: true }],
    ['a 200 that is not an object', answer(200, []), { ok: false, message: null, code: null }],
    ['the connection cut', async () => { throw new TypeError('Failed to fetch'); }, { ok: false, network: true }],
  ])('%s: resolved, never thrown', async (_what, next, expected) => {
    net.next = next;
    expect(await readDirectionPlans()).toEqual(expected);
    expect(await acceptPlansNotice({ version: 1 })).toEqual(expected);
  });

  it('a request that never answers is given up after its own time, as a cut connection', async () => {
    vi.useFakeTimers();
    try {
      net.next = () => new Promise((_resolve, reject) => { net.calls.at(-1).signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))); });
      const out = readDirectionPlans();
      await vi.advanceTimersByTimeAsync(5 * 60_000);
      expect(await out).toEqual({ ok: false, network: true });
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it('an acceptance the server did not confirm is not one', async () => {
    for (const body of [{}, { notice: null }, { notice: { version: 1 } }, { notice: { version: 1, accepted: 'yes' } }, { notice: { accepted: true } }]) {
      net.next = answer(200, body);
      expect(await acceptPlansNotice({ version: 1 }), JSON.stringify(body)).toEqual({ ok: false, message: null, code: null, unsure: true });
    }
  });
});

const last = () => { const c = net.calls.at(-1); return [c.url, c.method, c.body === undefined ? undefined : JSON.parse(c.body)]; };
const ROUTE = '/api/forge/shared-research';
const numbered = RUN_ANSWERS.map((x) => [x.n, x.title, x]);
/** These 25 were cut on 23 Dec 2026, the day before a run began to say where its direction started and how it ended: neither is there, so each reads as none. */
const asRead = (run) => ({ ...run, startedFrom: null, ending: null });

describe('the run: the server\'s own answers', () => {
  it('there are 25, numbered as on its page', () => {
    expect(RUN_ANSWERS.map((x) => x.n)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });

  it.each(numbered.filter(([, , x]) => x.status === 200))('%i. %s: every field is read, none is lost or added', async (_n, _title, { body }) => {
    net.next = answer(200, body);
    const out = await advancePlansRun({ runId: 'run-x' });
    expect(out).toEqual({ ok: true, run: asRead(body.run), ...(body.busy ? { busy: true } : {}), ...(body.replay ? { replay: true } : {}) });
    // The tab's own read holds the same run.
    expect(plansViewOf({ ...PLANS_ANSWERS.empty, run: body.run }).run).toEqual(asRead(body.run));
  });

  it.each(numbered.filter(([, , x]) => x.status !== 200))('%i. %s: a refusal with its line, never thrown and never "not for you"', async (_n, _title, { status, body }) => {
    net.next = answer(status, body);
    const out = await startPlansRun({ requestId: 'req-1', text: 'Power for data centers' });
    expect(out).toEqual({ ok: false, message: body.message, code: body.error, ...(body.run ? { run: asRead(body.run) } : {}) });
    expect(typeof body.message).toBe('string');
  });

  it('and a run the server\'s own code makes here, in each of its five states, is read without a loss', () => {
    // runViewOf is the server's one function from what is stored to what is sent. The forms are the form's own, settled by hand.
    const NOW = '2026-12-17T15:00:00.000Z';
    const id = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
    const unread = awaitingReadOf(openingFormOf({ text: 'I like AI stocks.', input: { read: 'sentence' }, nowIso: NOW }));
    const looking = { ...unread, route: { state: 'read', kind: 'direction' } };
    const candidates = ['NVDA', 'AVGO'].map((symbol) => ({ symbol, name: symbol, role: 'Supplier', sells: `${symbol} sells chips.`, ifRight: 'gains', findingId: 'f_1' }));
    const atChoice = { ...looking, candidates, next: 'choose', steps: [{ stepId: 's1', pass: 1, kind: 'area', at: NOW }], stepsUsed: 1, searches: 1, costUsd: 0.04 };
    const fields = (state) => Object.fromEntries(FORM_FIELDS.map((k) => [k, { state }]));
    const plan = (i, over = {}) => ({ ...agentChoiceOf(atChoice, i).form, ...over });
    const finished = (i) => plan(i, { state: 'complete', next: 'done', fields: fields('filled') });
    const session = (form, sessionId, run) => ({ sessionId, userId: 'u1', shape: FORM_SHAPE, status: 'open', updatedAt: NOW, stepsUsed: 0, stepBudget: 6, lastStep: null, entry: { observation: 'I like AI stocks.' }, form, run });
    const viewOf = (forms, over = {}, nowMs = Date.parse(NOW)) => {
      const ids = forms.map((_, i) => (i === 0 ? id : runFormIdOf(id, i)));
      const origin = session(forms[0], id, { ...newRunOf({ id, nowIso: NOW }), ...(forms[0].choice ? { forms: ids, found: forms.length } : {}), ...over });
      return runViewOf({ origin, siblings: forms.slice(1).map((f, i) => session(f, ids[i + 1], runFormBlockOf({ id, index: i + 1 }))), nowMs });
    };
    const views = [
      viewOf([unread]),
      viewOf([looking]),
      viewOf([finished(0), plan(1)], { leftOut: [{ symbol: 'MSFT', name: 'Microsoft' }] }),
      viewOf([finished(0), finished(1)]),
      viewOf([finished(0), plan(1)], {}, Date.parse(NOW) + 8 * 86_400_000),
    ];
    expect(views.map((v) => v.state)).toEqual(['reading', 'finding', 'filling', 'done', 'stopped']);
    for (const view of views) expect(plansViewOf({ ...PLANS_ANSWERS.empty, run: view }).run, view.state).toEqual(view);
    expect(views[2].forms.map((f) => f.state)).toEqual(['finished', 'running']);
    expect(views[2].leftOut).toHaveLength(1);
  });
});

describe('the run: its requests', () => {
  const RUN = RUN_ANSWERS[0].body;

  it('a start sends the press\'s id and the words, or an offer\'s id in their place; never both', async () => {
    net.next = answer(200, RUN);
    await startPlansRun({ requestId: 'req-1', text: 'Power & <b>water</b>?' });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'run', op: 'start', requestId: 'req-1', text: 'Power & <b>water</b>?' }]);
    await startPlansRun({ requestId: 'req-2', text: 'Power', offerId: 'offer-grid' });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'run', op: 'start', requestId: 'req-2', offerId: 'offer-grid' }]);
  });

  it('an advance names the run and nothing else; a read has the run\'s id, escaped, and nothing the player typed', async () => {
    net.next = answer(200, RUN);
    await advancePlansRun({ runId: 'run-1' });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'run', op: 'advance', runId: 'run-1' }]);
    await readPlansRun({ runId: 'run 1&list=plans' });
    expect(last()).toEqual([`${ROUTE}?runId=run%201%26list%3Dplans`, 'GET', undefined]);
  });

  it('an id for a press is one the server takes, and no two are the same', () => {
    const ids = Array.from({ length: 50 }, newRequestId);
    expect(ids.every(isValidForgeId)).toBe(true);
    expect(new Set(ids).size).toBe(50);
    vi.stubGlobal('crypto', undefined);
    try { expect(isValidForgeId(newRequestId())).toBe(true); } finally { vi.unstubAllGlobals(); }
  });

  it('busy and replay are carried only when they are true; an answer with no run is a failure that may have been taken', async () => {
    for (const [body, expected] of [[{ busy: true }, { busy: true }], [{ busy: false }, {}], [{ replay: true }, { replay: true }], [{ busy: 'yes', replay: 1 }, {}]]) {
      net.next = answer(200, { ...RUN, ...body });
      expect(await advancePlansRun({ runId: 'run-1' })).toEqual({ ok: true, run: asRead(RUN.run), ...expected });
    }
    net.next = answer(200, { ok: true });
    expect(await startPlansRun({ requestId: 'r', text: 'x' })).toEqual({ ok: false, message: null, code: null, unsure: true });
  });
});

describe('a 404 is "not for you" only from the gate', () => {
  const asks = [
    ['start', () => startPlansRun({ requestId: 'r', text: 'x' })], ['advance', () => advancePlansRun({ runId: 'run-1' })], ['read', () => readPlansRun({ runId: 'run-1' })],
    ['a plan to choose', () => readPlanToChoose({ sessionId: 's-1' })], ['a followed plan', () => readFollowedPlan({ planId: 'p-1' })],
    ['follow', () => followPlan({ sessionId: 's-1' })], ['stop', () => stopFollowingPlan({ planId: 'p-1', rev: 1 })],
  ];
  it.each(asks)('%s', async (_what, ask) => {
    net.next = answer(404, { error: 'disabled' });
    expect(await ask()).toEqual({ ok: false, off: true });
    for (const code of ['run_not_found', 'session_not_found', 'plan_not_found']) {
      net.next = answer(404, { error: code, message: 'That could not be found.' });
      expect(await ask()).toEqual({ ok: false, message: 'That could not be found.', code });
    }
  });
});

describe('too many requests in the minute', () => {
  const wait = async (body, headers) => { net.next = answer(429, body, headers); return (await advancePlansRun({ runId: 'run-1' })).waitMs; };
  it('is a wait as long as the server asks, between five seconds and a minute', async () => {
    const LIMIT = { error: 'rate_limited', message: 'Too many requests in the last minute. Wait a moment and try again.' };
    expect(await wait(LIMIT, { 'Retry-After': '20' })).toBe(20_000);
    expect(await wait(LIMIT)).toBe(RATE_WAIT_MS);
    expect(await wait(LIMIT, { 'Retry-After': '1' })).toBe(RATE_WAIT_MS);
    expect(await wait(LIMIT, { 'Retry-After': '9999' })).toBe(60_000);
    expect(await wait(LIMIT, { 'Retry-After': 'soon' })).toBe(RATE_WAIT_MS);
    expect(await wait({ success: false, error: 'Rate limit exceeded', message: 'Too many requests.', retryAfter: 12 })).toBe(12_000);
    expect(await wait(undefined)).toBe(RATE_WAIT_MS);
  });
  it('the day\'s and the month\'s limits are not one', async () => {
    for (const x of RUN_ANSWERS.filter((r) => r.status === 429)) expect(await wait(x.body), x.title).toBeUndefined();
  });
});

describe('one plan: its saved facts', () => {
  const SAVED = {
    question: 'Will its new orders outlast this year?', isTrue: null, sells: [],
    fact: { text: 'It reported a third more switchgear orders than a year ago.', link: 'https://news.example.com/northline-orders', day: '2026-12-09' },
    wrongIf: 'orders fall below last quarter in its next report',
    peers: [{ symbol: 'CPVL', name: 'Coppervale Cable', why: 'It sells Northline the heavy cable inside each unit.' }, { symbol: 'HLDN', name: 'Halden Cooling', why: null }],
    nextCheck: { day: '2027-02-18', what: 'Whether orders are still rising.' },
  };

  it('a plan to choose is read from its session, by its id in the address', async () => {
    net.next = answer(200, PLANS_PAGES.free);
    expect(await readPlanToChoose({ sessionId: 'form-northline' })).toEqual({ ok: true, page: { kind: 'choose', id: 'form-northline', rev: null, following: false, symbol: 'NRTL', name: 'Northline Grid', saved: SAVED, sources: [], story: [] } });
    expect(last()).toEqual([`${ROUTE}?sessionId=form-northline`, 'GET', undefined]);
  });

  it('a followed plan is read, followed and stopped by the plan action, each with only what it needs', async () => {
    net.next = answer(200, PLANS_PAGES.checked);
    const page = { kind: 'followed', id: 'form-northline', rev: 2, following: true, symbol: 'NRTL', name: 'Northline Grid', saved: SAVED, sources: [], story: [{ day: '2026-12-22', text: 'You started following NRTL. Its next check is Feb 18.' }, { day: '2026-12-23', text: 'Nothing new on NRTL since you followed it.' }] };
    expect(await readFollowedPlan({ planId: 'form-northline' })).toEqual({ ok: true, page });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'plan', op: 'read', planId: 'form-northline' }]);
    expect(await followPlan({ sessionId: 'form-northline' })).toEqual({ ok: true, page });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'plan', op: 'save', sessionId: 'form-northline' }]);
    net.next = answer(200, PLANS_PAGES.stopped);
    expect((await stopFollowingPlan({ planId: 'form-northline', rev: 2 })).page).toMatchObject({ kind: 'followed', following: false, rev: 3 });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'plan', op: 'stop', planId: 'form-northline', rev: 2 }]);
  });

  it('a stop refused as out of date brings the plan as it is now', async () => {
    net.next = answer(409, { error: 'plan_stale', message: 'This plan changed.', ...PLANS_PAGES.checked });
    const out = await stopFollowingPlan({ planId: 'form-northline', rev: 1 });
    expect([out.ok, out.code, out.message, out.page.rev]).toEqual([false, 'plan_stale', 'This plan changed.', 2]);
  });

  it('no price, code, reason or internal id reaches the screen, and only a web address is a link', async () => {
    net.next = answer(200, PLANS_PAGES.free);
    expect(JSON.stringify((await readPlanToChoose({ sessionId: 'form-northline' })).page)).not.toMatch(/187\.2|171\.4|0\.42|secret|earnings|figure|supplier|customer|filled|made-up/);
    const withUrl = async (url) => {
      net.next = answer(200, { ...PLANS_PAGES.free, form: { ...PLANS_PAGES.free.form, fields: { ...PLANS_PAGES.free.form.fields, fact: { ...PLANS_PAGES.free.form.fields.fact, url } } } });
      return (await readPlanToChoose({ sessionId: 's' })).page.saved.fact.link;
    };
    expect(await withUrl('http://news.example.com/a')).toBe('http://news.example.com/a');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://x.example/a', '//x', 'x', '', null, 7]) expect(await withUrl(bad), String(bad)).toBeNull();
  });

  it('a part the server does not say is filled is left out, whatever it holds', async () => {
    const { form } = PLANS_PAGES.free;
    const fields = Object.fromEntries(Object.entries(form.fields).map(([k, v]) => [k, { ...v, state: 'not_verified' }]));
    net.next = answer(200, { form: { ...form, fields } });
    expect((await readPlanToChoose({ sessionId: 's' })).page.saved).toEqual({ question: null, isTrue: null, sells: [], fact: null, wrongIf: null, peers: [], nextCheck: null });
    net.next = answer(200, { form: { choice: null } });
    expect((await readPlanToChoose({ sessionId: 's' })).ok).toBe(false);
  });
});

describe('one plan: what its tabs read beside the five parts', () => {
  const SECRETS = /secret|made-up|187\.2|171\.4|0\.42|gains|coverage|inference|verified|retrieval|quoted|supplier|customer\b/;
  const choose = async (body) => { net.next = answer(200, body); return (await readPlanToChoose({ sessionId: 'form-northline' })).page; };
  const R = PLANS_PAGES.researched;
  const withForm = (over) => ({ ...R, form: { ...R.form, ...over } });

  it('what has to be true is the research\'s own sentence, with its day; never the claim\'s code word', async () => {
    const page = await choose(R);
    expect(page.saved.isTrue).toEqual({ text: 'A trade paper reports a year\'s wait for switchgear.', day: '2026-12-08' });
    expect(JSON.stringify(page)).not.toMatch(SECRETS);
  });

  it('it is there only when a source showed it: no other state, and no state without a sentence', async () => {
    const { premise } = R.form;
    for (const state of ['not_applicable', 'unconfirmed', 'not_shown', 'stale', null, undefined, 'SHOWN']) expect((await choose(withForm({ premise: { ...premise, state } }))).saved.isTrue, String(state)).toBeNull();
    for (const line of ['', ' ', null, 7]) expect((await choose(withForm({ premise: { ...premise, line } }))).saved.isTrue, String(line)).toBeNull();
    for (const none of [null, undefined, 'shown', []]) expect((await choose(withForm({ premise: none }))).saved.isTrue).toBeNull();
    expect((await choose(withForm({ premise: { ...premise, date: null } }))).saved.isTrue.day).toBeNull();
  });

  it('what each company sells: the plan\'s own first, the others as they came; none without a line or a name', async () => {
    const both = [{ symbol: 'NRTL', name: 'Northline Grid', sells: 'It sells the switchgear.' }, { symbol: 'CPVL', name: 'Coppervale Cable', sells: 'It sells the heavy cable inside each unit.' }];
    expect((await choose(R)).saved.sells).toEqual(both);
    const [cable, grid] = R.form.candidates;
    const HALDEN = { symbol: 'HLDN', name: 'Halden Cooling', sells: 'It sells the cooling.' };
    expect((await choose(withForm({ candidates: [HALDEN, cable, grid] }))).saved.sells.map((c) => c.symbol)).toEqual(['NRTL', 'HLDN', 'CPVL']);
    expect((await choose(withForm({ candidates: [{ ...cable, sells: null }, { ...grid, symbol: null, name: null }, null, 'x', { ...HALDEN, name: null }] }))).saved.sells).toEqual([{ ...HALDEN, name: null }]);
    for (const none of [undefined, null, {}, []]) expect((await choose(withForm({ candidates: none }))).saved.sells).toEqual([]);
  });

  it('a plan to choose has its session\'s sources: verified, not inferred, each with a web address; a corrected one is not there', async () => {
    expect((await choose(R)).sources).toEqual([
      { text: 'Orders grew by a third.', link: 'https://news.example.com/orders', day: '2026-12-09', symbol: 'NRTL' },
      { text: 'It names Northline among its customers.', link: 'https://www.filings.example.com/cpvl', day: null, symbol: 'CPVL' },
    ]);
    for (const record of [null, undefined, {}, { findings: null }, { findings: [null, 'x', {}] }]) expect((await choose({ ...R, record })).sources).toEqual([]);
  });

  it('a followed plan has what it knows, each with its own source', async () => {
    net.next = answer(200, PLANS_PAGES.researchedFollowed);
    const { page } = await readFollowedPlan({ planId: 'form-northline' });
    expect(page.sources).toEqual([
      { text: 'Orders grew by a third.', link: 'https://news.example.com/orders', day: '2026-12-09', symbol: 'NRTL' },
      { text: 'It sells Northline the heavy cable.', link: 'https://filings.example.com/cpvl', day: null, symbol: 'CPVL' },
    ]);
    expect([page.saved.isTrue.day, page.saved.sells.length]).toEqual(['2026-12-08', 2]);
    expect(JSON.stringify(page)).not.toMatch(SECRETS);
    for (const known of [undefined, null, {}, [null, 7]]) { net.next = answer(200, { plan: { ...PLANS_PAGES.researchedFollowed.plan, known } }); expect((await readFollowedPlan({ planId: 'x' })).page.sources).toEqual([]); }
  });
});

describe('one plan\'s chart', () => {
  const FAILED = { ok: false, message: null, code: null, unsure: true };
  const ask = async (body, status = 200) => { net.next = answer(status, body); return readPlanChart({ id: 'form-northline' }); };
  const T1 = PICTURES.T1;

  it('it is asked for by the plan\'s id, escaped, with a GET and nothing more', async () => {
    net.next = answer(200, { picture: T1, code: null });
    await readPlanChart({ id: 'a b/&c' });
    expect([net.calls.length, last()]).toEqual([1, [`${ROUTE}?picture=a%20b%2F%26c`, 'GET', undefined]]);
  });

  it.each(Object.keys(PICTURES))('the server\'s own answer (%s) comes through as it was sent', async (name) => {
    expect(await ask({ picture: PICTURES[name], code: null })).toEqual({ ok: true, picture: PICTURES[name], code: null });
  });

  it.each(Object.keys(REFUSALS))('a refusal (%s) is an answer, with its code', async (code) => {
    expect(await ask(REFUSALS[code])).toEqual({ ok: true, picture: null, code });
  });

  it('a failure is one: the server\'s, a platform page, the connection; and only the gate\'s 404 says the player is not admitted', async () => {
    expect(await ask({ error: 'server_error', message: 'Something went wrong.' }, 500)).toMatchObject({ ok: false, code: 'server_error' });
    expect(await ask(undefined, 502)).toMatchObject({ ok: false, code: null });
    expect(await ask({ error: 'rate_limited' }, 429)).toMatchObject({ ok: false, code: 'rate_limited' });
    expect(await ask({ error: 'disabled' }, 404)).toEqual({ ok: false, off: true });
    expect(await ask({ error: 'not_found' }, 404)).toMatchObject({ ok: false, code: 'not_found' });
    net.next = async () => { throw new TypeError('Failed to fetch'); };
    expect(await readPlanChart({ id: 'x' })).toEqual({ ok: false, network: true });
  });

  it('neither a picture nor a code is a failure, never "no chart"', async () => {
    for (const body of [{}, { picture: null }, { picture: null, code: null }, { picture: null, code: '' }, { code: 'off' }, { picture: undefined }, { picture: [], code: null }, { picture: 'x' }, { picture: {} }]) expect(await ask(body), JSON.stringify(body)).toEqual(FAILED);
  });

  /** Every place in a value, by its path; a list by its first entry. */
  const placesOf = (value, at = []) => (value === null || typeof value !== 'object' ? [at] : [at, ...Object.keys(value).filter((key) => !Array.isArray(value) || key === '0').flatMap((key) => placesOf(value[key], [...at, key]))]);
  const put = (value, [key, ...rest], to) => { if (key === undefined) return to; const copy = Array.isArray(value) ? [...value] : { ...value }; copy[key] = put(value[key], rest, to); return copy; };

  it.each(['D1split', 'caseFilled'])('a picture with one part of it of another kind (%s) either is a failure or changes nothing the page draws from: never half a chart', async (name) => {
    const { default: PlanStage } = await import('../components/CommandCenter/sections/PlanPlayer');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { createElement } = await import('react');
    const draw = (picture) => renderToStaticMarkup(createElement(PlanStage, { chart: { status: 'ready', picture }, row: { name: 'Northline Grid', symbol: 'NRTL' } }));
    const own = draw(PICTURES[name]);
    const kindOf = (value) => (value !== null && typeof value === 'object' ? 'object' : typeof value);
    let [refusedOnes, drawn] = [0, 0];
    for (const place of placesOf(PICTURES[name]).slice(1)) {
      const was = place.reduce((value, key) => value[key], PICTURES[name]);
      for (const other of [[{ a: 1 }, 'x', 7].find((one) => kindOf(one) !== kindOf(was)), null]) {
        const picture = put(PICTURES[name], place, other);
        const out = await ask({ picture, code: null });
        if (!out.ok) { refusedOnes += 1; continue; }
        // What it let through can be drawn, and nothing of it is a hole on the page.
        const html = draw(out.picture);
        expect(html, `${place.join('.')} = ${JSON.stringify(other)}`).not.toMatch(/undefined|NaN|null|\[object/);
        if (html === own) drawn += 1;
      }
    }
    expect([refusedOnes > 60, drawn > 20], `${refusedOnes} ${drawn}`).toEqual([true, true]);
  }, 30_000);

  it('a list too short, too long or empty is not a picture', async () => {
    const { candles } = T1;
    for (const over of [{ candles: { ...candles, days: [] } }, { averages: T1.averages.slice(1) }, { averages: [] }, { through: 7 }, { through: 0 }, { through: null }, { steps: [] }]) expect(await ask({ picture: { ...T1, ...over }, code: null }), Object.keys(over)[0]).toEqual(FAILED);
    expect((await ask({ picture: { ...T1, pattern: null, through: null, steps: [] }, code: null })).ok).toBe(true);
  });

  it('a level with a number and no text for it is not one: the page never prints a number of its own', async () => {
    for (const day of ['Mon', 7, {}]) for (const level of ['high20', 'low20']) expect(await ask({ picture: { ...T1, levels: { ...T1.levels, [level]: { ...T1.levels[level], day } } }, code: null }), level).toEqual(FAILED);
    for (const level of ['stop', 'target', 'high20', 'low20']) expect(await ask({ picture: { ...T1, levels: { ...T1.levels, [level]: { value: 101.5, text: null } } }, code: null }), level).toEqual(FAILED);
  });
});

describe('the answer, read field by field', () => {
  it('every fixture reads without a loss: its run, its rows and its counts', () => {
    for (const [name, body] of Object.entries(PLANS_ANSWERS).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x, i) => [`${k}[${i}]`, x]) : [[k, v]]))) {
      const view = plansViewOf(body);
      expect(view.rows, name).toHaveLength(body.rows?.length ?? 0);
      expect(view.run === null, name).toBe((body.run ?? null) === null);
      expect(view.run?.forms.length ?? 0, name).toBe(body.run?.forms.length ?? 0);
      expect(view.plansTab && view.pilot, name).toBe(true);
    }
  });

  it('nothing, or anything else, reads as an answer that admits nobody', () => {
    for (const body of [null, undefined, 'x', 7, [], {}, { plansTab: 'yes', pilot: 1, rows: 'x', run: [], notice: 'x', counts: 3, runs: { usedToday: -1 } }]) {
      expect(plansViewOf(body)).toEqual({
        plansTab: false, pilot: false, notice: null, runs: null, directionMax: null, offers: [], run: null, rows: [],
        counts: { toChoose: null, following: null, max: null }, blocked: null,
      });
    }
  });

  it('only the agreed fields are taken: a cost, a code or an id the contract does not name never reaches the screen', () => {
    const body = { ...PLANS_ANSWERS.boardChoose, costUsd: 0.42, rows: [{ ...PLANS_ANSWERS.boardChoose.rows[0], costUsd: 0.1, price: 187.2, userId: 'uid-A' }] };
    expect(JSON.stringify(plansViewOf(body))).not.toMatch(/costUsd|price|userId/);
  });

  it('an offer is its id, its words, its reason and that reason\'s footnote; a footnote with no reason, or none, is no field', () => {
    const offer = { id: 'offer-grid', text: 'Power for data centers' };
    const offersOf = (offers) => plansViewOf({ ...PLANS_ANSWERS.empty, offers }).offers;
    expect(offersOf([{ ...offer, why: 'Twelve moved.', footnote: 'What moved means.', whyCode: 'unusual_moves', slot: 2 }])).toEqual([{ ...offer, why: 'Twelve moved.', footnote: 'What moved means.' }]);
    for (const v of [{ why: 'Twelve moved.' }, { why: 'Twelve moved.', footnote: null }, { why: 'Twelve moved.', footnote: '' }, { why: 'Twelve moved.', footnote: { text: 'x' } }, { why: null, footnote: 'What moved means.' }]) {
      const [read] = offersOf([{ ...offer, ...v }]);
      expect(read, JSON.stringify(v)).toEqual({ ...offer, why: v.why });
      expect(Object.hasOwn(read, 'footnote')).toBe(false);
    }
  });

  it('a notice is ready only with every word the sheet needs', () => {
    expect(plansViewOf({ notice: NOTICE_DUE }).notice).toEqual({ version: 2, accepted: false, ready: true, title: NOTICE_DUE.title, paragraphs: NOTICE_DUE.paragraphs, button: NOTICE_DUE.button });
    for (const cut of [{ title: '' }, { paragraphs: [] }, { paragraphs: null }, { paragraphs: ['one', { text: 'two' }, 'three'] }, { paragraphs: ['one', '  '] }, { button: null }, { ready: 'true' }]) {
      expect(plansViewOf({ notice: { ...NOTICE_DUE, ...cut } }).notice.ready, JSON.stringify(cut)).toBe(false);
    }
    expect(plansViewOf({ notice: { ...NOTICE_DUE, version: null } }).notice).toBeNull();
  });

  it('the level never comes without its counts, and only a plain true says the run finishes alone', () => {
    const row = PLANS_ANSWERS.boardChoose.rows[0];
    const evidence = (over) => plansViewOf({ rows: [{ ...row, evidence: { ...row.evidence, ...over } }] }).rows[0].evidence;
    expect(evidence({})).toEqual(row.evidence);
    expect(evidence({ counts: null })).toBeNull();
    expect(evidence({ words: '' })).toBeNull();
    expect(evidence({ level: 'certain' })).toBeNull();
    const run = PLANS_ANSWERS.runFind.run;
    expect([true, false, 'true', 1, undefined].map((v) => plansViewOf({ run: { ...run, finishesAlone: v } }).run.finishesAlone)).toEqual([true, false, false, false, false]);
  });

  it('a path is an index of 2 to 30 points from 100; anything else is no path', () => {
    const row = PLANS_ANSWERS.boardChoose.rows[0];
    const path = (v) => plansViewOf({ rows: [{ ...row, path: v }] }).rows[0].path;
    expect(path([100, 101.5])).toEqual([100, 101.5]);
    expect(path(Array.from({ length: 30 }, () => 100))).toHaveLength(30);
    for (const bad of [null, [], [100], [187.2, 188], [100, 0], [100, '101'], [100, NaN], Array.from({ length: 31 }, () => 100)]) expect(path(bad), JSON.stringify(bad)).toBeNull();
  });

  it('a row with no id for its kind, or no symbol, is dropped; a row with an unknown lead is research', () => {
    const [choose] = PLANS_ANSWERS.boardChoose.rows;
    const [followed] = PLANS_ANSWERS.boardFollowing.rows;
    const rows = (...list) => plansViewOf({ rows: list }).rows;
    expect(rows(choose, followed)).toHaveLength(2);
    expect(rows({ ...choose, sessionId: null }, { ...followed, planId: '' }, { ...followed, rev: null }, { ...choose, symbol: '' }, { ...choose, kind: 'other' }, null)).toEqual([]);
    expect(rows({ ...choose, lead: 'other' })[0].lead).toBe('research');
    // A plan's own state belongs to a followed one.
    expect(rows({ ...choose, health: { state: 'holding', words: 'Holding' } })[0].health).toBeNull();
  });
});
