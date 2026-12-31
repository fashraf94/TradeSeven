// scripts/experiments/directions-exam-run/drive.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE DRIVER'S OWN RULES, on a scripted app: where each part stops, and what is sent
// again. The same rules through the route's own handler: dryRun.test.js and realRun.test.js.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CUT_OFF, MOVES_MAX, readWasCutOff, sitCase, stopOf } from './drive.mjs';
import { CAP_USD, makeLedger, resetRun, seam, sendThroughSeam } from './seams.mjs';

const body = { model: 'made-up', max_tokens: 100, messages: [] };
beforeEach(() => {
  resetRun();
  seam.uid = 'p1';
  seam.prices = { 'made-up': { inputPerMTok: 1, outputPerMTok: 1 } };
  seam.ledger = makeLedger(CAP_USD);
  seam.transport = async () => ({ content: [], usage: { input_tokens: 1, output_tokens: 1 } });
});
afterEach(() => { resetRun(); seam.uid = null; seam.ledger = null; seam.transport = null; seam.prices = null; });

/**
 * An app that does what `script` says: each entry is one move, the state the stored run stands in after it. Each move
 * makes one model call through the seam, so what was sent is counted as in a run.
 */
function scripted({ states, research = true, onMove = async () => {} }) {
  const made = [];
  const app = {
    made,
    resetUidRateLimits: () => {},
    makeStore: () => { const db = { at: 0, n: made.length + 1, asked: [] }; made.push(db); return { db, eventsOf: () => [] }; },
    isResearchSession: () => research,
    idOf: () => 'an-id',
    readRun: async (db) => ({ origin: db.session(), siblings: [] }),
    runStandingOf: ({ origin }) => origin.standing,
    readInvestigation: async (db) => ({ session: db.session(), record: { findings: [] } }),
    handler: async (req, res) => {
      const db = made.at(-1);
      db.asked.push(req.body);
      const say = states[db.n - 1] ?? states.at(-1);
      db.session = () => ({ sessionId: `s${db.n}`, entry: { observation: db.text }, run: {}, ...say[db.at] });
      if (req.body.op === 'start') { db.text = req.body.text; return res.status(200).json({ run: { runId: 'r1' } }); }
      if (req.body.op === 'open') { db.text = req.body.text; return res.status(200).json({ session: { sessionId: `s${db.n}` } }); }
      await onMove(db);
      await sendThroughSeam(body, {}, null).catch(() => {});
      db.at = Math.min(db.at + 1, say.length - 1);
      return res.status(200).json({ run: {} });
    },
  };
  return app;
}
const form = (over = {}) => ({ route: { state: 'unread' }, candidates: [], pending: [], context: [], steps: [], choice: null, state: 'running', next: 'read', ...over });
const read = (over = {}) => ({ state: 'read', kind: 'direction', said: 'direction', failed: null, ...over });
const at = (phase, over = false) => ({ phase, over });
const kase = (part, id = 'F1') => ({ id, part, sentence: 'Made-up words.' });

describe('where a part stops', () => {
  const first = (over, phase, isOver = false) => stopOf('first_look', { origin: { form: form(over) }, at: at(phase, isOver), moves: 1 });
  it('a read: after its one move, whatever came back, and never before it', () => {
    for (const phase of ['first', 'choose', 'forms', 'ended']) expect(stopOf('read', { origin: { form: form({ route: read() }) }, at: at(phase), moves: 1 }), phase).toBe('after_the_read');
    expect(stopOf('read', { origin: { form: form() }, at: at('read'), moves: 0 })).toBeNull();
  });
  it('a first look: only once the form\'s candidates are stored, on every route that opens a form', () => {
    for (const kind of ['direction', 'idea']) {
      expect(first({ route: read({ kind }) }, 'first'), `${kind}: after the read, nothing is stored`).toBeNull();
      expect(first({ route: read({ kind }), pending: [{ symbol: 'A' }] }, 'first'), `${kind}: a name waits for its link`).toBeNull();
      expect(first({ route: read({ kind }), candidates: [{ symbol: 'A' }] }, 'choose'), `${kind}: stored`).toBe('candidates_stored');
      expect(first({ route: read({ kind }) }, 'choose'), `${kind}: the first look ended with none`).toBe('no_company_kept');
    }
    expect(first({ route: read({ kind: 'one_company' }), choice: { symbol: 'A' } }, 'forms')).toBe('company_kept_at_the_read');
    expect(first({ route: read({ kind: 'none' }) }, 'ended')).toBe('nothing_to_research');
    expect(first({ route: read({ kind: 'direction' }), blocked: 'no_listed_company' }, 'ended')).toBe('ended_with_no_company');
    expect(first({ route: read() }, 'first', true)).toBe('the_run_is_over');
  });
  it('words that are one company\'s name: a read case and a first look stop before any call, since the app makes no read of them; a whole run goes on', () => {
    const taken = { origin: { form: form({ input: { read: 'ticker' }, route: undefined, choice: { symbol: 'A' } }) }, at: at('forms'), moves: 0 };
    expect(['read', 'first_look', 'whole_run'].map((part) => stopOf(part, taken))).toEqual(['company_taken_from_the_words', 'company_taken_from_the_words', null]);
    expect(stopOf('read', { ...taken, origin: { form: form({ input: { read: 'sentence' } }) }, at: at('read') })).toBeNull();
  });
  it('a whole run: when nothing more can move it, and not one move sooner', () => {
    for (const phase of ['read', 'first', 'choose', 'forms', 'ended']) {
      expect(stopOf('whole_run', { origin: { form: form() }, at: at(phase, false), moves: 3 }), phase).toBeNull();
      expect(stopOf('whole_run', { origin: { form: form() }, at: at(phase, true), moves: 3 }), phase).toBe('the_run_is_over');
    }
  });
  it('a filled form is not driven as a run', () => {
    expect(() => stopOf('filled_form', { origin: { form: form() }, at: at('first'), moves: 1 })).toThrow('not driven as a run');
  });
});

describe('a read case is one move', () => {
  it('one model call and no search a try, though the run could go on', async () => {
    const app = scripted({ states: [[{ form: form(), standing: at('read') }, { form: form({ route: read() }), standing: at('first') }, { form: form({ route: read(), candidates: [{ symbol: 'A' }] }), standing: at('choose') }]] });
    const out = await sitCase(app, { kase: kase('read', 'S1'), run: 1 });
    expect([out.counted.stop, out.firstTry, out.counted.sends.length, out.counted.searches.length]).toEqual(['after_the_read', null, 1, 0]);
    expect(app.made.map((db) => db.asked.map((b) => b.op))).toEqual([['start', 'advance']]);
  });
});

describe('a cut-off read is sent once more, and nothing else is', () => {
  const FAILED = ['aborted', 'no_call', 'model_error_529', 'model_error_network', 'model_refusal', 'output_cut_off', 'unparseable_output', 'read_threw', 'route_threw'];
  const tryOf = (failed, kind = 'idea') => [{ form: form(), standing: at('read') }, { form: form({ route: read({ kind, said: null, failed }) }), standing: at('first') }, { form: form({ route: read({ kind, said: null, failed }), candidates: [{ symbol: 'A' }], steps: [{ kind: 'find' }] }), standing: at('choose') }];
  const well = [{ form: form(), standing: at('read') }, { form: form({ route: read() }), standing: at('first') }, { form: form({ route: read(), candidates: [{ symbol: 'A' }], steps: [{ kind: 'area' }] }), standing: at('choose') }];

  it.each(FAILED)('a read that failed as %s', async (failed) => {
    const again = failed === 'aborted' || failed === 'no_call';
    expect(CUT_OFF.includes(failed)).toBe(again);
    const app = scripted({ states: [tryOf(failed), well] });
    const out = await sitCase(app, { kase: kase('first_look'), run: 1 });
    expect(app.made).toHaveLength(again ? 2 : 1);
    if (again) {
      // decided before anything else was sent: the first try made its read's one call and no other
      expect([out.firstTry.stop, out.firstTry.sends.length, out.firstTry.requests.map((r) => r.op)]).toEqual(['read_cut_off', 1, ['run.start', 'run.advance']]);
      expect([out.firstTry.route.failed, out.counted.route.failed, out.counted.attempt, out.counted.stop]).toEqual([failed, null, 2, 'candidates_stored']);
    } else {
      expect([out.firstTry, out.counted.route.failed, out.counted.attempt, out.counted.stop]).toEqual([null, failed, 1, 'candidates_stored']);
    }
  });
  it('cut off twice: the second try goes on as the app does, and there is no third', async () => {
    const app = scripted({ states: [tryOf('aborted'), tryOf('aborted'), well] });
    const out = await sitCase(app, { kase: kase('first_look'), run: 1 });
    expect(app.made).toHaveLength(2);
    expect([out.firstTry.stop, out.counted.stop, out.counted.route.failed, out.counted.sends.length]).toEqual(['read_cut_off', 'candidates_stored', 'aborted', 2]);
  });
  it('a reading that came back is never sent again, whatever its route: idea, one company, none', async () => {
    for (const kind of ['idea', 'one_company', 'none', 'direction']) {
      const app = scripted({ states: [[{ form: form(), standing: at('read') }, { form: form({ route: read({ kind, said: kind }) }), standing: at('ended', true) }]] });
      const out = await sitCase(app, { kase: kase('whole_run', 'W1'), run: 1 });
      expect([app.made.length, out.firstTry, out.counted.route.kind], kind).toEqual([1, null, kind]);
    }
    expect(readWasCutOff(read({ kind: 'idea' }))).toBe(false);
    expect(readWasCutOff({ state: 'unread', failed: 'aborted' })).toBe(false);
  });
  it('once the run has halted, a cut-off read is not sent again', async () => {
    const app = scripted({ states: [tryOf('aborted'), well], onMove: async () => { seam.halt = 'cap_usd'; } });
    const out = await sitCase(app, { kase: kase('first_look'), run: 1 });
    expect([app.made.length, out.firstTry, out.counted.stop]).toEqual([1, null, 'cut_short']);
  });
  it('a filled form\'s read too: opened again on a fresh store, before any other step', async () => {
    const step = (over) => ({ form: form(over), standing: null });
    const app = scripted({ states: [
      [step({}), step({ route: read({ kind: 'idea', said: null, failed: 'aborted' }), next: 'find' })],
      [step({}), step({ route: read({ kind: 'one_company' }), next: 'fill', choice: { symbol: 'A' } }), step({ route: read({ kind: 'one_company' }), next: 'done', state: 'complete', choice: { symbol: 'A' } })],
    ] });
    const out = await sitCase(app, { kase: kase('filled_form', 'D1'), run: 1 });
    expect(app.made.map((db) => db.asked.map((b) => b.op))).toEqual([['open', 'step'], ['open', 'step', 'step']]);
    expect([out.firstTry.stop, out.counted.stop, out.counted.attempt]).toEqual(['read_cut_off', 'the_form_is_over', 2]);
  });
});

describe('a case ends', () => {
  it('a run that never ends is stopped at the last move this harness makes', async () => {
    const app = scripted({ states: [[{ form: form(), standing: at('read') }, { form: form({ route: read() }), standing: at('forms') }]] });
    const out = await sitCase(app, { kase: kase('whole_run', 'W1'), run: 1 });
    expect([out.counted.stop, out.counted.requests.length]).toEqual(['did_not_end', MOVES_MAX + 1]);
  });
  it('a run that waits goes on while its moves still make calls (a form the month could not take waits while the others move), and ends at the first that makes none', async () => {
    const waits = { form: form({ route: read() }), standing: at('forms'), run: { wait: { code: 'month' } } };
    const states = [[{ form: form(), standing: at('read') }, waits, waits, { ...waits, run: {}, standing: at('forms', true) }]];
    const goesOn = await sitCase(scripted({ states }), { kase: kase('whole_run', 'W1'), run: 1 });
    expect([goesOn.counted.stop, goesOn.counted.waits, goesOn.counted.sends.length]).toEqual(['the_run_is_over', null, 3]);
    const still = scripted({ states: [[{ form: form(), standing: at('read') }, waits, waits]] });
    const handler = still.handler;
    let moves = 0;
    still.handler = async (req, res) => { if (req.body.op === 'advance') { moves += 1; if (moves > 1) return res.status(200).json({ run: {} }); } return handler(req, res); };
    const ends = await sitCase(still, { kase: kase('whole_run', 'W1'), run: 1 });
    expect([ends.counted.stop, ends.counted.waits, moves]).toEqual(['did_not_end', 'month', 2]);
  });
  it('a session that is not on the wider list halts the run before anything is sent', async () => {
    for (const part of ['read', 'filled_form']) {
      resetRun();
      const app = scripted({ research: false, states: [[{ form: form(), standing: at('read') }]] });
      const out = await sitCase(app, { kase: kase(part), run: 1 });
      expect([out.counted.stop, out.counted.sends.length, seam.halt], part).toEqual(['not_on_the_wider_list', 0, 'not_on_the_wider_list']);
    }
  });
  it('the cap refusing a call is "cut short", never an end of the app\'s own', async () => {
    seam.ledger = makeLedger(0.000001);
    const app = scripted({ states: [[{ form: form(), standing: at('read') }, { form: form({ route: read({ kind: 'idea', failed: 'model_error_403', said: null }) }), standing: at('first') }]] });
    const out = await sitCase(app, { kase: kase('read', 'S1'), run: 1 });
    expect([out.counted.stop, seam.halt, out.counted.sends.map((s) => s.sent)]).toEqual(['cut_short', 'cap_usd', [false]]);
  });
});
