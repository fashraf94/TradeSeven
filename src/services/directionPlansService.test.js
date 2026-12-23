// src/services/directionPlansService.test.js
//
// The Plans tab's client: its two requests, what each kind of answer resolves to, and the field-by-field reading of the answer (the
// contract accepted on 22 Dec 2026). The network is fetchWithAuth's stand-in; nothing here leaves the machine.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ calls: [], next: null }));
vi.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, init) => { net.calls.push({ url, ...init }); return net.next(); },
}));

import { DIRECTION_PLANS_READ, acceptPlansNotice, plansViewOf, readDirectionPlans } from './directionPlansService';
import { NOTICE_DUE, PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';

const answer = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => { if (body === undefined) throw new SyntaxError('no JSON'); return body; } });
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
    ['a refusal with its line', answer(409, { error: 'notice_changed', message: 'The note changed.' }), { ok: false, message: 'The note changed.' }],
    ['a refusal with no line', answer(500, { error: 'server_error' }), { ok: false, message: null }],
    ['a platform error page', answer(502), { ok: false, message: null }],
    ['a 200 that is not an object', answer(200, []), { ok: false, message: null }],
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
      expect(await acceptPlansNotice({ version: 1 }), JSON.stringify(body)).toEqual({ ok: false, message: null });
    }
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

  it('a notice is ready only with every word the sheet needs', () => {
    expect(plansViewOf({ notice: NOTICE_DUE }).notice).toEqual({ version: 1, accepted: false, ready: true, title: NOTICE_DUE.title, paragraphs: NOTICE_DUE.paragraphs, button: NOTICE_DUE.button });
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
