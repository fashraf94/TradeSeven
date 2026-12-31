// src/services/directionPlansService.monitoring.test.js
//
// Monitoring in tabs, the screens — THE CLIENT'S PART OF IT: a followed row's last check, the opened row's panel, the player's four answers
// to it, and the replay of its pattern. What is read here is the server's own answers, as an invited player is sent them
// (__fixtures__/monitoringAnswers.json, made and held by api/_utils/planUpdates/monitoringAnswers.test.js). The network is fetchWithAuth's
// stand-in; nothing here leaves the machine.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ calls: [], next: null }));
vi.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, init) => { net.calls.push({ url, ...init }); return net.next(); },
}));

import { answerPlanPanel, plansViewOf, readPatternReplay, readPlanPanel } from './directionPlansService';
import { answers as ANSWERS, refusals as REFUSALS, worlds as WORLDS } from '../components/CommandCenter/__fixtures__/monitoringAnswers.json';

const ROUTE = '/api/forge/shared-research';
const FAILED = { ok: false, message: null, code: null, unsure: true };
const answer = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => { if (body === undefined) throw new SyntaxError('no JSON'); return body; } });
const last = () => { const c = net.calls.at(-1); return [c.url, c.method, c.body === undefined ? undefined : JSON.parse(c.body)]; };
const panelFrom = async (body, status = 200) => { net.next = answer(status, body); return readPlanPanel({ planId: 'plan-1' }); };
const replayFrom = async (body, status = 200) => { net.next = answer(status, body); return readPatternReplay({ planId: 'plan-1' }); };
beforeEach(() => { net.calls = []; });

describe('a followed row\'s last check', () => {
  const rowFrom = (row) => plansViewOf({ rows: [row] }).rows[0];
  it.each(Object.keys(WORLDS))('%s: comes through as it was sent, and is the panel\'s own', async (name) => {
    const { row, panel } = WORLDS[name];
    expect(rowFrom(row).check).toEqual(row.check);
    expect((await panelFrom({ panel })).panel.check).toEqual(row.check);
  });
  it('a row without one, or with something else, has none; a state we do not know is a state that could not be read; a plan to choose has none', () => {
    const { row } = WORLDS.quiet;
    for (const check of [null, undefined, 'quiet', [], 7]) expect(rowFrom({ ...row, check }).check, String(check)).toBeNull();
    expect(rowFrom({ ...row, check: { code: 'fine', day: 'Wed', words: '', next: 'soon', on: 'yes' } }).check).toEqual({ code: null, day: null, words: null, next: null, on: false });
    expect(rowFrom({ ...row, check: { ...row.check, next: { day: 7, words: ' ', due: 'true' } } }).check.next).toEqual({ day: null, words: null, due: false });
    expect(rowFrom({ ...row, kind: 'choose', sessionId: 'form-1' }).check).toBeNull();
  });
});

// What the archetype's pattern is doing on a followed plan's stock (the plan thread's page of Dec 31, 2026, part 1): the server sends the piece
// with a followed row only while its switch is on (api/_utils/planUpdates/panel.js rowPatternOf).
describe('a followed row\'s pattern piece', () => {
  const { row } = WORLDS.quiet;
  const rowFrom = (over) => plansViewOf({ rows: [{ ...row, ...over }] }).rows[0];
  const ANSWERED = { archetype: 'momentum_chaser', answer: 'waiting', night: '2026-12-22', nightWords: 'Tue Dec 22', why: null };
  const NONE = { answer: null, night: null, nightWords: null };
  it('a row that was sent none is today\'s row, key for key: no `pattern` key at all', () => {
    const today = rowFrom({});
    expect(Object.hasOwn(today, 'pattern')).toBe(false);
    for (const pattern of [undefined, null, 'found', 7, [], {}]) expect(rowFrom({ pattern }), String(pattern)).toEqual(today);
  });
  it.each(['found', 'waiting', 'nothing_yet', 'not_judged'])('an answer, %s: comes through as it was sent, as the row\'s last key, and the rest of the row is today\'s', (answer) => {
    const said = { ...ANSWERED, answer };
    const got = rowFrom({ pattern: said });
    expect(got.pattern).toEqual(said);
    expect(Object.keys(got).at(-1)).toBe('pattern');
    const { pattern: _pattern, ...rest } = got;
    expect(rest).toEqual(rowFrom({}));
  });
  it.each([['no_read', 'contrarian'], ['no_pattern', 'degen'], ['no_archetype', null]])('no answer, and why (%s): comes through, with no night', (why, archetype) => {
    expect(rowFrom({ pattern: { archetype, ...NONE, why } }).pattern).toEqual({ archetype, ...NONE, why });
    // a night sent beside a reason is not kept: there is no answer for it to be the night of
    expect(rowFrom({ pattern: { archetype, answer: null, night: '2026-12-22', nightWords: 'Tue Dec 22', why } }).pattern).toEqual({ archetype, ...NONE, why });
  });
  it('only the agreed parts, each of its type: nothing else the server might send comes through', () => {
    expect(rowFrom({ pattern: { ...ANSWERED, levels: [1, 2], userId: 'uid-A', line: 'A sentence.' } }).pattern).toEqual(ANSWERED);
    expect(rowFrom({ pattern: { ...ANSWERED, archetype: 7, night: 'Tuesday', nightWords: '  ' } }).pattern).toEqual({ archetype: null, answer: 'waiting', night: null, nightWords: null, why: null });
  });
  it('exactly one of an answer and a reason: both, neither, or one this build does not know is no piece', () => {
    const today = rowFrom({});
    for (const over of [{ why: 'no_read' }, { answer: null }, { answer: 'forming' }, { answer: null, why: 'some_new_reason' }, { answer: 'not_computed_yet' }]) {
      expect(rowFrom({ pattern: { ...ANSWERED, ...over } }), JSON.stringify(over)).toEqual(today);
    }
  });
  it('a plan to choose has none, whatever it was sent', () => {
    const choose = { kind: 'choose', sessionId: 'form-1' };
    expect(rowFrom({ ...choose, pattern: ANSWERED })).toEqual(rowFrom(choose));
    expect(Object.hasOwn(rowFrom({ ...choose, pattern: ANSWERED }), 'pattern')).toBe(false);
  });
});

describe('the panel', () => {
  it('is asked for by the plan\'s id, escaped, with one GET and nothing more', async () => {
    net.next = answer(200, { panel: WORLDS.quiet.panel });
    expect((await readPlanPanel({ planId: 'a b/&c' })).ok).toBe(true);
    expect([net.calls.length, last()]).toEqual([1, [`${ROUTE}?panel=a%20b%2F%26c`, 'GET', undefined]]);
  });

  /** The parts the screens draw from, as they were sent. */
  const AS_SENT = ['planId', 'rev', 'symbol', 'name', 'following', 'ended', 'check', 'health', 'update', 'earlier', 'parts', 'price', 'scan', 'calendar', 'level', 'pattern', 'sources', 'notes', 'actions'];
  it.each(Object.keys(WORLDS))('%s: every part of the server\'s own answer comes through as it was sent', async (name) => {
    const { panel: said } = WORLDS[name];
    const { ok, panel } = await panelFrom({ panel: said });
    expect(ok).toBe(true);
    for (const key of AS_SENT) expect([key, panel[key]]).toEqual([key, said[key]]);
    expect([panel.head, panel.test?.line, panel.test?.answerBy ?? null, panel.companyInfo.name, panel.companyInfo.industry]).toEqual([said.head.code, said.test.line, said.test.answerBy, said.companyInfo.name, said.companyInfo.industry]);
  });
  it('and only the agreed parts: no version, and nothing the screens have no use for yet', async () => {
    const { panel } = await panelFrom({ panel: { ...WORLDS.quiet.panel, userId: 'uid-A', costUsd: 1 } });
    expect(Object.keys(panel).sort()).toEqual([...AS_SENT, 'head', 'test', 'companyInfo'].sort());
  });

  describe('a part that is not made as the screens draw it could not be read, and is never "there is none"', () => {
    const said = WORLDS.quiet.panel;
    const withPart = async (key, v) => (await panelFrom({ panel: { ...said, [key]: v } })).panel;
    /** Every place in a part, by its path; a list by its first entry. */
    const placesOf = (value, at = []) => (value === null || typeof value !== 'object' ? [at] : [at, ...Object.keys(value).filter((key) => !Array.isArray(value) || key === '0').flatMap((key) => placesOf(value[key], [...at, key]))]);
    const put = (value, [key, ...rest], to) => { if (key === undefined) return to; const copy = Array.isArray(value) ? [...value] : { ...value }; copy[key] = put(value[key], rest, to); return copy; };
    const UNREAD = { price: { state: 'withheld', why: 'not_read' }, scan: { state: 'not_read' }, parts: null, calendar: null, pattern: null, earlier: null, sources: null, notes: null };

    it.each(Object.keys(UNREAD))('%s: any one place of it of another kind, or the part itself, and the rest of the panel stands', async (key) => {
      let found = 0;
      for (const place of placesOf(said[key])) {
        const was = place.reduce((value, k) => value[k], said[key]);
        const other = was !== null && typeof was === 'object' ? 'x' : { a: 1 };
        const panel = await withPart(key, put(said[key], place, other));
        const [is, sentAs] = [panel[key], put(said[key], place, other)];
        // it is unread, or it came through whole because the screens draw nothing from that place
        if (JSON.stringify(is) !== JSON.stringify(sentAs)) { found += 1; expect(is, place.join('.')).toEqual(UNREAD[key]); }
        for (const rest of AS_SENT) if (rest !== key) expect(panel[rest], `${key} ${place.join('.')} ${rest}`).toEqual(said[rest]);
      }
      expect(found).toBeGreaterThan(2);
      // An empty list says something of the sources alone (the row after this one).
      for (const none of [undefined, 'x', 7, key === 'sources' ? {} : []]) expect((await withPart(key, none))[key], String(none)).toEqual(UNREAD[key]);
    });
    it('a price and a scan sent as null are an ended plan\'s; a part of the idea sent as null is one the plan does not have', async () => {
      expect([(await withPart('price', null)).price, (await withPart('scan', null)).scan]).toEqual([null, null]);
      expect((await withPart('parts', { premise: null, link: null, open: 0 })).parts).toEqual({ premise: null, link: null, open: 0 });
    });
    it('no source that counts is an empty list and never "not read"; a source without a day, and a week whose answers could not be read, come through', async () => {
      expect([(await withPart('sources', [])).sources, (await withPart('sources', null)).sources]).toEqual([[], null]);
      const undated = [{ ...said.sources[0], day: null }];
      expect((await withPart('sources', undated)).sources).toEqual(undated);
      const notes = { ...said.notes, weeks: said.notes.weeks.map((week) => ({ ...week, did: null, code: null })) };
      expect((await withPart('notes', notes)).notes).toEqual(notes);
      // Every number a page is written with is there, or there are no notes.
      for (const name of ['checks', 'gaps', 'every']) expect((await withPart('notes', { ...said.notes, weeks: said.notes.weeks.map((week) => ({ ...week, numbers: { ...week.numbers, [name]: undefined } })) })).notes, name).toBeNull();
    });
    it('a newest update that is not whole is no panel to stand on: the read failed', async () => {
      for (const [key, v] of [['updateId', null], ['line', { text: '' }], ['line', 'x'], ['answers', null], ['answers', [7]], ['current', 'yes'], ['why', 'x'], ['read', { headlines: 'six' }]]) expect(await panelFrom({ panel: { ...said, update: { ...said.update, [key]: v } } }), key).toEqual(FAILED);
      expect((await withPart('update', null)).update).toBeNull();
    });
    it('a level, a head, a test or an action we do not know draws nothing', async () => {
      expect((await withPart('level', 'certain')).level).toBeNull();
      expect([(await withPart('head', null)).head, (await withPart('test', { line: ' ' })).test, (await withPart('test', null)).test, (await withPart('companyInfo', null)).companyInfo]).toEqual([null, null, null, null]);
      expect((await withPart('test', { line: 'It falls.', answerBy: { day: 'soon', words: 'Soon', passed: true } })).test).toEqual({ line: 'It falls.', answerBy: null });
      expect((await withPart('actions', { first: 'buy', keep: 'yes', again: 1, stop: true })).actions).toEqual({ first: null, keep: false, again: false, stop: true, mark: false, newIdea: false });
      expect((await withPart('actions', undefined)).actions.stop).toBe(false);
    });
  });

  it('no plan, no revision or no stock is a failure, and so is an answer with no panel', async () => {
    const { panel } = WORLDS.quiet;
    for (const body of [{}, { panel: null }, { panel: 'x' }, { panel: [] }, { panel: { ...panel, planId: '' } }, { panel: { ...panel, rev: null } }, { panel: { ...panel, symbol: null } }]) expect(await panelFrom(body), JSON.stringify(body).slice(0, 60)).toEqual(FAILED);
  });
  it('a refusal keeps the server\'s line; only the gate\'s own 404 says the player is not admitted', async () => {
    expect(await panelFrom({ error: 'notice_needed', message: 'Read the note first.' }, 403)).toEqual({ ok: false, message: 'Read the note first.', code: 'notice_needed' });
    expect(await panelFrom({ error: 'plan_not_found', message: 'That plan is not here.' }, 404)).toEqual({ ok: false, message: 'That plan is not here.', code: 'plan_not_found' });
    expect(await panelFrom({ error: 'disabled' }, 404)).toEqual({ ok: false, off: true });
    expect(await panelFrom(undefined, 502)).toEqual(FAILED);
    net.next = async () => { throw new TypeError('Failed to fetch'); };
    expect(await readPlanPanel({ planId: 'plan-1' })).toEqual({ ok: false, network: true });
  });
});

describe('the player\'s answers', () => {
  const give = async (p, body = ANSWERS.kept, status = 200) => { net.next = answer(status, body); return answerPlanPanel({ planId: 'plan-1', ...p }); };

  it('each sends its own few things and nothing else', async () => {
    await give({ op: 'keep', updateId: 'upd-1', mark: 'useful', rev: 3, requestId: 'press-1' });
    expect(last()).toEqual([ROUTE, 'POST', { action: 'panel', op: 'keep', planId: 'plan-1', updateId: 'upd-1' }]);
    await give({ op: 'again', updateId: 'upd-1', requestId: 'press-1', rev: 3 });
    expect(last()[2]).toEqual({ action: 'panel', op: 'again', planId: 'plan-1', updateId: 'upd-1', requestId: 'press-1' });
    await give({ op: 'again', requestId: 'press-1' });
    expect(last()[2]).toEqual({ action: 'panel', op: 'again', planId: 'plan-1', requestId: 'press-1' });
    await give({ op: 'mark', updateId: 'upd-1', mark: 'not_useful' });
    expect(last()[2]).toEqual({ action: 'panel', op: 'mark', planId: 'plan-1', updateId: 'upd-1', mark: 'not_useful' });
    await give({ op: 'stop', updateId: 'upd-1', rev: 3, requestId: 'press-1' });
    expect(last()[2]).toEqual({ action: 'panel', op: 'stop', planId: 'plan-1', updateId: 'upd-1', rev: 3 });
    expect(net.calls).toHaveLength(5);
  });

  it.each(Object.keys(ANSWERS))('%s: the panel as it is after it, and what it did', async (name) => {
    const { panel: said, done } = ANSWERS[name];
    const out = await give({ op: done.op }, ANSWERS[name]);
    expect(out).toMatchObject({ ok: true, done: { op: done.op, request: done.request, allowedFrom: done.allowedFromWords } });
    expect([out.panel.rev, out.panel.check, out.panel.update, out.panel.actions.stop]).toEqual([said.rev, said.check, said.update, said.actions.stop]);
  });
  it('what became of a request is one of the server\'s five states, or not said', async () => {
    expect((await give({ op: 'again', requestId: 'p' }, { panel: ANSWERS.asked.panel, done: { op: 'again', request: 'maybe', allowedFromWords: 7 } })).done).toEqual({ op: 'again', request: null, allowedFrom: null });
    expect((await give({ op: 'again', requestId: 'p' }, { panel: ANSWERS.asked.panel })).done).toEqual({ op: 'again', request: null, allowedFrom: null });
  });
  it('a refusal, a failure and an answer with no panel are what they are', async () => {
    expect(await give({ op: 'mark', mark: 'useful', updateId: 'upd-1' }, { error: 'update_not_found', message: null }, 404)).toEqual({ ok: false, message: null, code: 'update_not_found' });
    expect(await give({ op: 'keep', updateId: 'upd-1' }, {})).toEqual(FAILED);
    expect(await give({ op: 'again', requestId: 'p' }, { error: 'disabled' }, 404)).toEqual({ ok: false, off: true });
    expect(await give({ op: 'stop', rev: 2 }, { error: 'plan_stale', message: 'This plan changed.', plan: null }, 409)).toEqual({ ok: false, message: 'This plan changed.', code: 'plan_stale' });
  });
});

describe('the replay', () => {
  const REPLAYED = Object.keys(WORLDS).filter((name) => WORLDS[name].replay);
  it('is asked for by the plan\'s id with its own word, one GET and nothing more', async () => {
    net.next = answer(200, WORLDS.quiet.replay);
    await readPatternReplay({ planId: 'a b/&c' });
    expect([net.calls.length, last()]).toEqual([1, [`${ROUTE}?picture=a%20b%2F%26c&replay=1`, 'GET', undefined]]);
  });
  it.each(REPLAYED)('%s: the server\'s own answer comes through as it was sent', async (name) => {
    expect(await replayFrom(WORLDS[name].replay)).toEqual({ ok: true, replay: WORLDS[name].replay.patternReplay, code: null });
  });
  it('and there are enough of them to mean something', () => expect(REPLAYED.length).toBeGreaterThan(18));
  it.each(Object.keys(REFUSALS))('one that cannot be shown (%s) is an answer, with its code', async (code) => {
    expect(await replayFrom(REFUSALS[code])).toEqual({ ok: true, replay: null, code });
  });
  it('anything else is a failure, never "none", and never half a replay', async () => {
    const { patternReplay: said } = WORLDS.quiet.replay;
    for (const body of [{}, { patternReplay: null }, { patternReplay: null, code: '' }, { patternReplay: 'x' }, { patternReplay: [] }, { code: 'off' }]) expect(await replayFrom(body), JSON.stringify(body)).toEqual(FAILED);
    const cut = {
      'the first night\'s picture without its candles': { ...said, then: { ...said.then, picture: { ...said.then.picture, candles: null } } },
      'a day of it that is not one': { ...said, then: { ...said.then, picture: { ...said.then.picture, averages: said.then.picture.averages.slice(1) } } },
      'a day since with no close': { ...said, since: { ...said.since, days: said.since.days.map((d, i) => (i === 2 ? { ...d, close: null } : d)) } },
      'tonight\'s close with no words': { ...said, now: { ...said.now, close: { value: 441.3, text: null } } },
      'a hurdle with no number': { ...said, hurdles: [{ ...said.hurdles[0], value: null }] },
      'no list of what is below': { ...said, below: null },
      'a hurdle of a newer server': { ...said, hurdles: [{ ...said.hurdles[0], code: 'sma200' }] },
      'one below of a newer server': { ...said, below: [{ ...said.below[0], code: 'sma200' }] },
      'one passed of a newer server': { ...said, passed: [{ ...said.below[0], code: 'sma200' }] },
      'no labels': { ...said, labels: null },
    };
    for (const [what, patternReplay] of Object.entries(cut)) expect(await replayFrom({ patternReplay, code: null }), what).toEqual(FAILED);
    expect(await replayFrom(undefined, 502)).toEqual(FAILED);
    expect(await replayFrom({ error: 'disabled' }, 404)).toEqual({ ok: false, off: true });
  });
});
