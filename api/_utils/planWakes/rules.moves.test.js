// api/_utils/planWakes/rules.moves.test.js
//
// THE PRICE-MOVE WAKE IN THE NIGHT'S DECISION (rule version plan-wake/2; the founder's rulings of 22 Dec 2026 and the go
// of 23 Dec), row by row on one made-up plan, the way rules.test.js holds version 1's rules. The pure answer for one stock
// is moves.test.js; here: what the decision makes of it. The switch off decides as version 1 (the whole replay holds
// that: replay.test.js, the dark test); the plan's own stock only; both directions; a move on a night that already wakes
// the plan adds its reason and no check; not known is no wake, counted by reason; an owner not admitted writes nothing; a
// plan that cannot be judged gets no wake; three hard nights make three wakes; the echo after a report wakes and is
// counted. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { decideNight, wakeIdsToReadOf, changesOf, MOVE_BEFORE_PLAN_CODES } from './rules.js';
import { wakeIdOf, PLAN_WAKE_RULE_VERSION } from './model.js';
import { MOVE_NOT_KNOWN_CODES, moveAnswerOf } from './moves.js';
import { stockDoc, quietDoc, downDoc, marketDoc, notKnownCases, movesRead, RESTATED } from './__fixtures__/moveFacts.js';

const NIGHT = '2026-12-15';
const PLAN = Object.freeze({
  // made on 16 Nov 2026; its check date is a week after the night, so on NIGHT nothing else wakes it
  planId: 'p1', userId: 'u1', rev: 3, createdAt: '2026-11-16T15:00:00.000Z', status: 'following', choice: { symbol: 'AAA', option: 'follow' },
  nextCheck: { date: '2026-12-22', rule: 'interval' }, health: { state: 'quiet' }, known: [],
  research: { fields: { peers: { items: [{ symbol: 'BBB', from: 'research' }], dropped: [] } } },
});
const read = (...reports) => ({ state: 'read', reports });
const rep = (date, period = '2026-10-31', timing = 'AfterMarket') => ({ date, timing, period });
const deepFreeze = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); } return v; };
const input = (over = {}) => deepFreeze(structuredClone({
  night: NIGHT, nowIso: '2026-12-16T11:45:00.000Z', plans: [PLAN], admission: { u1: 'owner' },
  earnings: { state: 'complete', bySymbol: { AAA: read(), BBB: read() } }, requests: [], peerMap: { linkIds: [], dueLinkIds: [] }, wakes: [], ...over,
}));
const decide = (over) => decideNight(input(over));
const hard = (night = NIGHT, symbol = 'AAA') => stockDoc({ night, symbol });
const hardNight = (night = NIGHT) => movesRead([hard(night)], { market: marketDoc({ night }) });
/** The store after a night's writes, as the job applies them. */
function applied(wakes, result) {
  const store = new Map(wakes.map((w) => [w.wakeId, structuredClone(w)]));
  for (const w of result.writes) {
    if (w.op === 'create') store.set(w.wakeId, structuredClone(w.doc));
    if (w.op === 'update') store.set(w.wakeId, { ...store.get(w.wakeId), ...structuredClone(w.patch) });
  }
  return [...store.values()];
}
const close = (w, night) => ({ ...w, state: 'closed', closed: { night, checkId: `c-${night}`, at: 'x' } });
const moveId = (night = NIGHT, planId = 'p1', symbol = 'AAA') => wakeIdOf({ planId, reason: 'unusual_move', key: { symbol, date: night } });
const QUIET_COUNTS = { followed: 1, of: 1, woken: 0, up: 0, down: 0, quiet: 0, notKnown: {}, withheld: {}, beforePlan: {} };

describe('the switch off: `moves` is not handed in, and nothing of a move is asked or said', () => {
  it('no `moves` in the summary, no `unusual_move` counted, no wake: with nothing, null or undefined handed in', () => {
    const plain = decide();
    for (const r of [plain, decide({ moves: null }), decideNight({ ...input(), moves: undefined })]) {
      expect(r).toEqual(plain);
      expect(Object.hasOwn(r.summary, 'moves')).toBe(false);
      expect(r.summary.wokenBy).toEqual({ check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0 });
      expect(r.writes).toEqual([]);
    }
    expect(plain.ruleVersion).toBe('plan-wake/2');
    expect(PLAN_WAKE_RULE_VERSION).toBe('plan-wake/2');
  });
  it('the control: the same night with a hard move handed in does wake, so the rows above are silent for the switch alone', () => {
    expect(decide({ moves: hardNight() }).plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
  });
});

describe('a hard night in the plan\'s own stock wakes it, up or down', () => {
  it('up: one wake, made open on the night of the move, the move recorded as facts on it', () => {
    const moves = hardNight();
    const r = decide({ moves });
    expect(r.writes).toHaveLength(1);
    const [w] = r.writes;
    expect(w).toMatchObject({ op: 'create', planId: 'p1', planRev: 3, wakeId: moveId() });
    const { facts, ...doc } = w.doc;
    expect(doc).toEqual({
      schema: 'fantasytrades.planWake/1', wakeId: moveId(), userId: 'u1', planId: 'p1', planRev: 3, reason: 'unusual_move', key: { symbol: 'AAA', date: NIGHT },
      state: 'open', dueSession: NIGHT, report: null, rewakeOf: null, rewakeOfNight: null, datesRead: null, detail: null,
      createdNight: NIGHT, createdAt: '2026-12-16T11:45:00.000Z', ruleVersion: 'plan-wake/2',
      opened: { night: NIGHT, nightCloseIso: '2026-12-15T21:00:00.000Z', late: false, ruleVersion: 'plan-wake/2' },
      withdrawn: null, reinstated: null, closed: null,
    });
    // the move of record: what moves.js answers for the stored document, whole (moves.test.js holds it field by field)
    expect(facts.move).toEqual(moveAnswerOf({ night: NIGHT, symbol: 'AAA', doc: moves.facts.AAA, market: moves.market }).move);
    expect(facts.move.stock).toEqual({ symbol: 'AAA', move: 51.99 / 47.7 - 1, close: 51.99, priorClose: 47.7 });
    expect(facts.move.sectorFund).toMatchObject({ known: true, symbol: 'XLK' });
    expect(facts.move.market).toMatchObject({ known: true, symbol: 'SPY' });
    expect(facts.move.measure).toMatchObject({ name: 'unusualMove', beyond: true });
    // and the facts every wake carries (rule 6): the night, the plan and its revision, the rule version
    expect(facts).toMatchObject({ night: NIGHT, plan: { planId: 'p1', rev: 3, madeSession: '2026-11-16' }, admission: 'owner', ruleVersion: 'plan-wake/2' });
    expect(facts.symbols.counted[0]).toEqual({ symbol: 'AAA', as: 'stock' });
    expect(r.plans).toEqual([{
      planId: 'p1', userId: 'u1', outcome: 'woken', reasons: ['unusual_move'], wakeIds: [moveId()], nightCloseIso: '2026-12-15T21:00:00.000Z',
      since: NIGHT, late: false, left: [], suppressed: [],
    }]);
    expect(r.summary.wokenBy).toEqual({ check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0, unusual_move: 1 });
    expect(r.summary.plans).toMatchObject({ considered: 1, woken: 1 });
    expect(r.summary.openWakes).toBe(1);
    expect(r.summary.moves).toEqual({
      read: true, plans: { ...QUIET_COUNTS, woken: 1, up: 1 }, afterOwnReport: 0, stocks: { asked: 1, stored: 1, notStored: 0 }, market: { known: true },
    });
    expect(r.summary.changes).toEqual(changesOf(r.writes));
    expect(r.summary.changes.created).toEqual({ scheduled: 0, open: 1, not_judged: 0 });
  });
  it('down: the same wake, counted as down', () => {
    const r = decide({ moves: movesRead([downDoc({ night: NIGHT, symbol: 'AAA' })], { market: marketDoc({ night: NIGHT }) }) });
    expect(r.writes.map((w) => [w.op, w.doc.reason, w.doc.state])).toEqual([['create', 'unusual_move', 'open']]);
    expect(r.writes[0].doc.facts.move.stock.move).toBeLessThan(-0.08);
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, down: 1 });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
  });
  it('a quiet night: no wake, nothing written, counted as quiet', () => {
    const r = decide({ moves: movesRead([quietDoc({ night: NIGHT, symbol: 'AAA' })], { market: marketDoc({ night: NIGHT }) }) });
    expect(r.writes).toEqual([]);
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', nextPossible: '2026-12-22' });
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, quiet: 1 });
    expect(r.summary.wokenBy.unusual_move).toBe(0);
  });
  it.each([['down', 47.48], ['flat', 47.7]])('a quiet night %s is quiet too: the stored answer decides, never the move\'s sign', (_, close) => {
    const r = decide({ moves: movesRead([quietDoc({ night: NIGHT, symbol: 'AAA', close })], { market: marketDoc({ night: NIGHT }) }) });
    expect(r.writes).toEqual([]);
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due', nextPossible: '2026-12-22' });
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, quiet: 1 });
    expect(r.summary.wokenBy.unusual_move).toBe(0);
  });
  it('the wake can be rebuilt from its stored facts alone (rule 6): the stock, the night and the stored answer are all on it', () => {
    const { doc } = decide({ moves: hardNight() }).writes[0];
    const f = doc.facts;
    expect(f.move.measure.beyond).toBe(true);
    expect([f.move.symbol, f.move.night]).toEqual([doc.key.symbol, doc.key.date]);
    expect(f.symbols.counted[0].symbol).toBe(doc.key.symbol);
    expect(f.night).toBe(doc.createdNight);
    expect(f.plan.madeSession <= doc.key.date).toBe(true);
    expect(f.move.source.stock.id).toBe(`${NIGHT}_AAA`);
  });
  it('the read contract names the wake\'s id, so a later run reads it whole', () => {
    expect(wakeIdsToReadOf(input({ moves: hardNight() }))).toContain(moveId());
    expect(wakeIdsToReadOf(input())).not.toContain(moveId());
  });
});

describe('ruling 2: the plan\'s own stock only', () => {
  it('a counted peer\'s hard night wakes nothing, and the peer is never asked for', () => {
    const moves = movesRead([quietDoc({ night: NIGHT, symbol: 'AAA' }), hard(NIGHT, 'BBB')], { market: marketDoc({ night: NIGHT }) });
    const r = decide({ moves });
    expect(r.writes).toEqual([]);
    expect(r.summary.moves.stocks).toEqual({ asked: 1, stored: 1, notStored: 0 });
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, quiet: 1 });
  });
  it('two plans on one stock: both wake, each with its own wake, and the stock is asked once', () => {
    const p2 = { ...PLAN, planId: 'p2', userId: 'u2', rev: 1 };
    const r = decide({ plans: [PLAN, p2], admission: { u1: 'owner', u2: 'invited' }, moves: hardNight() });
    expect(r.writes.map((w) => w.wakeId)).toEqual([moveId(), moveId(NIGHT, 'p2')]);
    expect(r.summary.moves).toMatchObject({ plans: { of: 2, woken: 2, up: 2 }, stocks: { asked: 1, stored: 1, notStored: 0 } });
    expect(r.summary.wokenBy.unusual_move).toBe(2);
  });
});

describe('ruling 4: one plan and one night is one check; a move on a night that already wakes the plan adds its reason, never a check', () => {
  const due = { ...PLAN, nextCheck: { date: NIGHT, rule: 'interval' } };
  it('the check date falls due on a hard night: one answer for the plan, two reasons, and no more plans woken than without the move', () => {
    const without = decide({ plans: [due], moves: movesRead([quietDoc({ night: NIGHT, symbol: 'AAA' })], { market: marketDoc({ night: NIGHT }) }) });
    const r = decide({ plans: [due], moves: hardNight() });
    expect(without.plans.map((a) => [a.outcome, a.reasons])).toEqual([['woken', ['check_date']]]);
    expect(r.plans).toHaveLength(1);
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date', 'unusual_move'] });
    expect(r.plans[0].wakeIds).toHaveLength(2);
    expect([without.summary.plans.woken, r.summary.plans.woken]).toEqual([1, 1]);
    expect(r.summary.wokenBy).toEqual({ check_date: 1, earnings_own: 0, earnings_peer: 0, request: 0, unusual_move: 1 });
    // two documents, one for each reason key (R-10): the check answers both
    expect(r.writes.map((w) => [w.op, w.doc.reason, w.doc.state]).sort()).toEqual([['create', 'check_date', 'open'], ['create', 'unusual_move', 'open']]);
  });
  it('a report of the stock on a hard night: the earnings wake and the move, one answer', () => {
    const r = decide({ earnings: { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } }, moves: hardNight() });
    expect(r.plans.map((a) => [a.outcome, a.reasons])).toEqual([['woken', ['earnings_own', 'unusual_move']]]);
    expect(r.summary.plans.woken).toBe(1);
  });
  it('a wake still open from an earlier night: the move joins it, and the answer says since when', () => {
    const before = applied([], decide({ night: '2026-12-14', plans: [{ ...PLAN, nextCheck: { date: '2026-12-14', rule: 'interval' } }] }));
    expect(before.map((w) => [w.reason, w.state])).toEqual([['check_date', 'open']]);
    const r = decide({ plans: [{ ...PLAN, nextCheck: { date: '2026-12-14', rule: 'interval' } }], wakes: before, moves: hardNight() });
    expect(r.plans).toHaveLength(1);
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date', 'unusual_move'], since: '2026-12-14' });
    expect(r.writes.map((w) => [w.op, w.doc?.reason])).toEqual([['create', 'unusual_move']]);
  });
  it('a second run of the night writes nothing new and answers the same, its counts too (rule 8)', () => {
    const first = decide({ moves: hardNight() });
    const again = decide({ nowIso: '2026-12-16T12:45:00.000Z', wakes: applied([], first), moves: hardNight() });
    expect(again.writes).toEqual([]);
    expect(again.plans).toEqual(first.plans);
    expect(again.summary.moves).toEqual(first.summary.moves);
    expect(again.summary.wokenBy).toEqual(first.summary.wokenBy);
  });
});

describe('ruling 5: not known is no wake, counted with its reason', () => {
  const cases = notKnownCases(NIGHT);
  it.each(Object.keys(cases))('%s', (reason) => {
    const { symbol, doc, beyond } = cases[reason];
    const plan = { ...PLAN, choice: { symbol, option: 'follow' } };
    const moves = movesRead(doc ? [doc] : [], { market: marketDoc({ night: NIGHT }), missing: doc ? [] : [symbol] });
    const r = decide({ plans: [plan], earnings: { state: 'complete', bySymbol: { [symbol]: read(), BBB: read() } }, moves });
    expect(r.writes).toEqual([]);
    expect(r.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due' });
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { [reason]: 1 }, withheld: beyond === true ? { [reason]: 1 } : {} });
    expect(r.summary.wokenBy.unusual_move).toBe(0);
    expect(r.summary.moves.stocks).toEqual({ asked: 1, stored: reason === 'facts_not_stored' ? 0 : 1, notStored: reason === 'facts_not_stored' ? 1 : 0 });
  });
  it('facts_not_read: the night\'s read failed, so no move is known, the market\'s neither', () => {
    for (const moves of [{ read: false }, { read: true }, { read: 'yes', facts: {} }, {}]) {
      const r = decide({ moves });
      expect(r.writes).toEqual([]);
      expect(r.summary.moves).toEqual({
        read: false, plans: { ...QUIET_COUNTS, notKnown: { facts_not_read: 1 } }, afterOwnReport: 0, stocks: { asked: 1, stored: 0, notStored: 0 },
        market: { known: false, reason: 'facts_not_read' },
      });
    }
  });
  it('a run whose read failed still counts the move wake an earlier run of the night stored: woken, not "not known" (the review, MV-6)', () => {
    const first = decide({ moves: hardNight() });
    const again = decide({ nowIso: '2026-12-16T12:45:00.000Z', wakes: applied([], first), moves: { read: false } });
    expect(again.writes).toEqual([]);
    expect(again.plans).toEqual(first.plans);
    expect(again.summary.wokenBy.unusual_move).toBe(1);
    expect(again.summary.moves).toEqual({ read: false, plans: { ...QUIET_COUNTS, woken: 1, up: 1 }, afterOwnReport: 0, stocks: { asked: 1, stored: 0, notStored: 0 }, market: { known: false, reason: 'facts_not_read' } });
    expect(again.consulted).toContain(moveId());
    // a move down is counted down, from the stored wake's own move; and a wake its check has closed is still the night's
    const down = applied([], decide({ moves: movesRead([downDoc({ night: NIGHT, symbol: 'AAA' })], { market: marketDoc({ night: NIGHT }) }) }));
    expect(decide({ wakes: down, moves: { read: false } }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, down: 1 });
    expect(decide({ wakes: down.map((x) => close(x, NIGHT)), moves: { read: false } }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, down: 1 });
    // with no such wake stored the failed read is "not known" as before, and the id it looked for is named to the caller
    const none = decide({ moves: { read: false } });
    expect(none.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { facts_not_read: 1 } });
    expect(none.consulted).toContain(moveId());
    // another night's move wake is not this night's: still "not known"
    const other = decide({ night: '2026-12-16', nowIso: '2026-12-17T11:45:00.000Z', wakes: applied([], first).map((x) => close(x, NIGHT)), moves: { read: false } });
    expect(other.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { facts_not_read: 1 } });
  });
  it('a document at the move wake\'s id that is not the plan\'s standing wake is never counted as woken: a failed read stays "not known", and a move beyond the line makes no wake over it (the review, MV-12)', () => {
    // what the run hands in for a stored document it could not use: the place is taken, and it is nobody's wake
    const taken = { wakeId: moveId(), planId: 'unreadable', state: null };
    const failed = decide({ wakes: [taken], moves: { read: false } });
    expect(failed.writes).toEqual([]);
    expect(failed.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due' });
    expect(failed.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { facts_not_read: 1 } });
    // the move read, known and beyond the line: nothing is made over the document, the plan is not woken, and it is counted
    const known = decide({ wakes: [taken], moves: hardNight() });
    expect(known.writes).toEqual([]);
    expect(known.plans[0]).toMatchObject({ outcome: 'not_woken', code: 'not_due' });
    expect(known.summary.wokenBy.unusual_move).toBe(0);
    expect(known.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { wake_unusable: 1 }, withheld: { wake_unusable: 1 } });
    // the plan's own move wake in a state that does not stand (withdrawn, or one this code does not know): the same
    const own = applied([], decide({ moves: hardNight() }))[0];
    for (const state of ['withdrawn', 'paused']) {
      const stored = [{ ...own, state }];
      const again = decide({ wakes: stored, moves: hardNight() });
      expect(again.writes.filter((w) => w.op === 'create'), state).toEqual([]);
      expect(again.summary.moves.plans, state).toEqual({ ...QUIET_COUNTS, notKnown: { wake_unusable: 1 }, withheld: { wake_unusable: 1 } });
      expect(decide({ wakes: stored, moves: { read: false } }).summary.moves.plans, state).toEqual({ ...QUIET_COUNTS, notKnown: { facts_not_read: 1 } });
    }
    // and a document at the id that names another plan is not this plan's wake, whatever its state
    expect(decide({ wakes: [{ ...own, planId: 'p9' }], moves: hardNight() }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { wake_unusable: 1 }, withheld: { wake_unusable: 1 } });
    expect(decide({ wakes: [{ ...own, planId: 'p9' }], moves: { read: false } }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { facts_not_read: 1 } });
    // the controls: with nothing stored the wake is made, and the plan's own wake counts while it is open or closed
    expect(decide({ moves: hardNight() }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, up: 1 });
    expect(decide({ wakes: [own], moves: hardNight() }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, up: 1 });
    expect(decide({ wakes: [close(own, NIGHT)], moves: hardNight() }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, up: 1 });
  });
  it('the wake an earlier run stored, counted by a run whose read failed: the echo after a report is counted again, and a stored wake with no readable move is neither up nor down', () => {
    const next = '2026-12-16';
    const earnings = { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } };
    const before = applied([], decide({ earnings })).map((w) => (w.state === 'open' ? close(w, NIGHT) : w));
    const first = decide({ night: next, nowIso: '2026-12-17T11:45:00.000Z', earnings, wakes: before, moves: hardNight(next) });
    expect(first.summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, up: 1 });
    expect(first.summary.moves.afterOwnReport).toBe(1);
    const again = decide({ night: next, nowIso: '2026-12-17T12:45:00.000Z', earnings, wakes: applied(before, first), moves: { read: false } });
    expect(again.writes).toEqual([]);
    expect(again.summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1, up: 1 });
    expect(again.summary.moves.afterOwnReport).toBe(1);
    // a stored move wake whose own move cannot be read: woken, and neither up nor down
    const bare = applied([], decide({ moves: hardNight() })).map((w) => ({ ...w, facts: { ...w.facts, move: null } }));
    expect(decide({ wakes: bare, moves: { read: false } }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, woken: 1 });
  });
  it('a known limit, pinned (the review, MV-17): a later run whose stored fact now says quiet or not known counts by its own read; the wake the earlier run made stands, and still wakes the plan', () => {
    const stored = applied([], decide({ moves: hardNight() }));
    const later = (doc) => decide({ nowIso: '2026-12-16T12:45:00.000Z', wakes: stored, moves: movesRead([doc], { market: marketDoc({ night: NIGHT }) }) });
    const quiet = later(quietDoc({ night: NIGHT, symbol: 'AAA' }));
    expect(quiet.writes).toEqual([]);
    expect(quiet.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
    expect(quiet.summary.wokenBy.unusual_move).toBe(1);
    expect(quiet.summary.moves.plans).toEqual({ ...QUIET_COUNTS, quiet: 1 });
    const unknown = later(stockDoc({ night: NIGHT, symbol: 'AAA', restated: [...RESTATED] }));
    expect(unknown.writes).toEqual([]);
    expect(unknown.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
    expect(unknown.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { split_restated: 1 }, withheld: { split_restated: 1 } });
  });
  it('every code of the list was counted by a row above', () => {
    expect([...Object.keys(cases), 'facts_not_read', 'wake_unusable'].sort()).toEqual([...MOVE_NOT_KNOWN_CODES].sort());
  });
  it('a stock the read did not ask for is "not stored", never another stock\'s answer: a name on Object\'s own shelf included', () => {
    for (const symbol of ['ZZZ', 'constructor', '__proto__', 'toString']) {
      const r = decide({ plans: [{ ...PLAN, choice: { symbol, option: 'follow' } }], earnings: { state: 'complete', bySymbol: {} }, moves: hardNight() });
      expect(r.writes, symbol).toEqual([]);
      expect(r.summary.moves.plans.notKnown, symbol).toEqual({ facts_not_stored: 1 });
    }
  });
  it('a quiet night across a stored split is not known, and nothing is withheld: only a move the stored fact calls beyond is', () => {
    const r = decide({ moves: movesRead([quietDoc({ night: NIGHT, symbol: 'AAA', restated: [...RESTATED] })], { market: marketDoc({ night: NIGHT }) }) });
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, notKnown: { split_restated: 1 } });
  });
  it('the market\'s move not known: the plan is woken all the same, the wake says why, and the night counts it', () => {
    const r = decide({ moves: movesRead([hard()], { market: null }) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
    expect(r.writes[0].doc.facts.move.market).toEqual({ known: false, symbol: 'SPY', move: null, reason: 'facts_not_stored' });
    expect(r.summary.moves.market).toEqual({ known: false, reason: 'facts_not_stored' });
  });
  it('the counts add up: every plan the move was asked for is woken, quiet, not known or held back for when it was made', () => {
    const plans = [
      PLAN, { ...PLAN, planId: 'p2', choice: { symbol: 'QQA', option: 'follow' } }, { ...PLAN, planId: 'p3', choice: { symbol: 'QQB', option: 'follow' } },
      { ...PLAN, planId: 'p4', choice: { symbol: 'QQC', option: 'follow' } }, { ...PLAN, planId: 'p5', createdAt: '2026-12-16T09:00:00.000Z' },
    ];
    const moves = movesRead([hard(), quietDoc({ night: NIGHT, symbol: 'QQA' }), stockDoc({ night: NIGHT, symbol: 'QQB', restated: [...RESTATED] })], { market: marketDoc({ night: NIGHT }), missing: ['QQC'] });
    const { plans: p, stocks } = decide({ plans, earnings: { state: 'complete', bySymbol: {} }, moves }).summary.moves;
    expect(p).toEqual({ followed: 5, of: 5, woken: 1, up: 1, down: 0, quiet: 1, notKnown: { split_restated: 1, facts_not_stored: 1 }, withheld: { split_restated: 1 }, beforePlan: { move_before_plan: 1 } });
    expect(p.woken + p.quiet + Object.values(p.notKnown).reduce((a, b) => a + b, 0) + Object.values(p.beforePlan).reduce((a, b) => a + b, 0)).toBe(p.of);
    expect(stocks).toEqual({ asked: 4, stored: 3, notStored: 1 });
  });
});

describe('who gets no wake: an owner not admitted, a plan that cannot be judged, a plan that ended', () => {
  it('an owner no longer admitted: nothing at all is written, and the plan is not among those the move was asked for', () => {
    for (const admission of [{ u1: null }, {}, { u1: 'guest' }]) {
      const r = decide({ admission, moves: hardNight() });
      expect(r.writes).toEqual([]);
      expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'not_woken', code: 'not_admitted', nextPossible: '2026-12-22' }]);
      expect(r.summary.moves).toMatchObject({ plans: { ...QUIET_COUNTS, of: 0 }, stocks: { asked: 0, stored: 0, notStored: 0 } });
      expect(r.consulted).toEqual([]);
    }
  });
  it.each([
    ['check_date_unreadable', { nextCheck: { date: 'soon' } }],
    ['check_date_outside_calendar', { nextCheck: { date: '2031-01-06' } }],
    ['peers_unreadable', { research: { fields: { peers: 'none' } } }],
    ['plan_status_unreadable', { status: 'paused' }],
  ])('a plan that cannot be judged (%s): written once as not judged, and never a move wake', (code, patch) => {
    const r = decide({ plans: [{ ...PLAN, ...patch }], moves: hardNight() });
    expect(r.plans[0]).toMatchObject({ outcome: 'not_judged', code });
    expect(r.writes.map((w) => [w.op, w.doc.reason, w.doc.state])).toEqual([['create', 'not_judged', 'not_judged']]);
    expect(r.summary.moves.plans.of).toBe(0);
  });
  it('a plan whose check was answered and its date not moved (check_date_not_moved): not judged, and a hard night makes no move wake for it', () => {
    const due = { ...PLAN, nextCheck: { date: NIGHT, rule: 'interval' } };
    // the night of the check date: the check wake; the stand-in for the check closes it and leaves the date where it was
    const first = decide({ plans: [due], moves: movesRead([quietDoc({ night: NIGHT, symbol: 'AAA' })]) });
    expect(first.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date'] });
    const wakes = applied([], first).map((x) => (x.state === 'open' ? close(x, NIGHT) : x));
    const r = decide({ night: '2026-12-16', nowIso: '2026-12-17T11:45:00.000Z', plans: [due], wakes, moves: hardNight('2026-12-16') });
    expect(r.plans[0]).toMatchObject({ outcome: 'not_judged', code: 'check_date_not_moved' });
    expect(r.writes.filter((x) => x.op === 'create').map((x) => x.doc.reason)).toEqual(['not_judged']);
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, of: 0 });
    expect(r.summary.moves.stocks).toEqual({ asked: 0, stored: 0, notStored: 0 });
    expect(r.summary.wokenBy.unusual_move).toBe(0);
  });
  it('a plan that ended: no move wake, and its open move wake is withdrawn with the others', () => {
    const open = applied([], decide({ moves: hardNight() }));
    const r = decide({ night: '2026-12-16', nowIso: '2026-12-17T11:45:00.000Z', plans: [{ ...PLAN, status: 'ended', rev: 4 }], wakes: open, moves: hardNight('2026-12-16') });
    expect(r.plans).toEqual([{ planId: 'p1', userId: 'u1', outcome: 'ended' }]);
    expect(r.writes).toHaveLength(1);
    expect(r.writes[0]).toMatchObject({ op: 'update', wakeId: moveId(), from: 'open', patch: { state: 'withdrawn', withdrawn: { night: '2026-12-16', why: 'plan_ended' } } });
    expect(r.summary.moves.plans.of).toBe(0);
  });
  it('D-10\'s rule, for a move: a plan made on a later session than the night is not woken by that night\'s move; one made on the night\'s own day, after the close included, is', () => {
    expect(MOVE_BEFORE_PLAN_CODES).toEqual(['move_before_plan', 'plan_made_unreadable']);
    // made at 4:00 AM Eastern on the 16th, before the run: the 15th's move was on the tape when the plan was made
    const after = decide({ plans: [{ ...PLAN, createdAt: '2026-12-16T09:00:00.000Z' }], moves: hardNight() });
    expect(after.writes).toEqual([]);
    expect(after.summary.moves.plans).toEqual({ ...QUIET_COUNTS, beforePlan: { move_before_plan: 1 } });
    // made on the 15th after the close (9 PM Eastern): the session it was made is the night's own
    const sameDay = decide({ plans: [{ ...PLAN, createdAt: '2026-12-16T02:00:00.000Z' }], moves: hardNight() });
    expect(sameDay.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
    const unreadable = decide({ plans: [{ ...PLAN, createdAt: 'last month' }], moves: hardNight() });
    expect(unreadable.writes).toEqual([]);
    expect(unreadable.summary.moves.plans).toEqual({ ...QUIET_COUNTS, beforePlan: { plan_made_unreadable: 1 } });
    // a quiet night is quiet whenever the plan was made: the plan's date is asked only for a wake
    expect(decide({ plans: [{ ...PLAN, createdAt: 'last month' }], moves: movesRead([quietDoc({ night: NIGHT, symbol: 'AAA' })]) }).summary.moves.plans).toEqual({ ...QUIET_COUNTS, quiet: 1 });
  });
});

describe('the go\'s decision C: no extra rule for nights in a row. Three hard nights make three wakes', () => {
  const NIGHTS = ['2026-12-15', '2026-12-16', '2026-12-17'];
  const runAt = (night) => `${new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10)}T11:45:00.000Z`;
  it('answered each morning (the check closes the wake): three nights, three wakes, three checks', () => {
    let wakes = [];
    const woken = [];
    for (const night of NIGHTS) {
      const r = decide({ night, nowIso: runAt(night), wakes, moves: hardNight(night) });
      expect(r.writes.map((w) => [w.op, w.wakeId])).toEqual([['create', moveId(night)]]);
      expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'], wakeIds: [moveId(night)], since: night });
      woken.push(night);
      wakes = applied(wakes, r).map((w) => (w.state === 'open' ? close(w, night) : w));
    }
    expect(woken).toEqual(NIGHTS);
    expect(wakes.filter((w) => w.reason === 'unusual_move').map((w) => [w.key.date, w.state])).toEqual(NIGHTS.map((n) => [n, 'closed']));
    expect(new Set(wakes.map((w) => w.wakeId)).size).toBe(3);
  });
  it('not answered: three wakes stand open, one a night, and the plan\'s one answer names them all', () => {
    let wakes = [];
    for (const night of NIGHTS) wakes = applied(wakes, decide({ night, nowIso: runAt(night), wakes, moves: hardNight(night) }));
    expect(wakes.map((w) => [w.reason, w.key.date, w.state])).toEqual(NIGHTS.map((n) => ['unusual_move', n, 'open']));
    const last = decide({ night: '2026-12-17', nowIso: '2026-12-18T12:45:00.000Z', wakes, moves: hardNight('2026-12-17') });
    expect(last.writes).toEqual([]);
    expect(last.plans).toHaveLength(1);
    expect(last.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'], since: '2026-12-15' });
    expect(last.plans[0].wakeIds).toHaveLength(3);
    expect(last.summary.openWakes).toBe(3);
  });
  it('a quiet night between two hard ones: two wakes, and the quiet night writes nothing', () => {
    let wakes = [];
    const made = [];
    for (const [night, doc] of [['2026-12-15', hard('2026-12-15')], ['2026-12-16', quietDoc({ night: '2026-12-16', symbol: 'AAA' })], ['2026-12-17', downDoc({ night: '2026-12-17', symbol: 'AAA' })]]) {
      const r = decide({ night, nowIso: runAt(night), wakes, moves: movesRead([doc], { market: marketDoc({ night }) }) });
      made.push(r.writes.length);
      wakes = applied(wakes, r).map((w) => (w.state === 'open' ? close(w, night) : w));
    }
    expect(made).toEqual([1, 0, 1]);
  });
});

describe('the go\'s decision E: how many plans are followed, and how many of them a move woke', () => {
  it('every followed plan is counted, whoever owns it and whether or not it can be judged; the plans a move was asked for are counted beside them (the review, MV-9)', () => {
    const plans = [
      PLAN,
      { ...PLAN, planId: 'p2', userId: 'u9' }, // followed; its owner is not admitted
      { ...PLAN, planId: 'p3', nextCheck: { date: 'soon', rule: 'interval' } }, // followed; cannot be judged
      { ...PLAN, planId: 'p4', status: 'ended' }, // not followed
      { ...PLAN, planId: 'p5', status: 'paused' }, // a status the rules do not know: not counted as followed
    ];
    const r = decide({ plans, moves: hardNight() });
    expect(r.summary.moves.plans).toEqual({ ...QUIET_COUNTS, followed: 3, of: 1, woken: 1, up: 1 });
    expect(r.summary.plans).toMatchObject({ read: 5, ended: 1, notWoken: { not_admitted: 1 }, notJudged: { check_date_unreadable: 1, plan_status_unreadable: 1 } });
    // and with the switch off the night holds none of it
    expect(Object.hasOwn(decide({ plans }).summary, 'moves')).toBe(false);
  });
});

describe('the go\'s decision D: the echo after a report wakes, and is counted', () => {
  const NEXT = '2026-12-16';
  const at = '2026-12-17T11:45:00.000Z';
  it('the stock reported on the session before the night: the move wakes the plan, and the night counts one', () => {
    const earnings = { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } };
    // night of the report: the earnings wake; the stand-in for the check answers it the next morning
    const first = decide({ earnings });
    expect(first.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['earnings_own'] });
    const wakes = applied([], first).map((w) => (w.state === 'open' ? close(w, NIGHT) : w));
    const r = decide({ night: NEXT, nowIso: at, earnings, wakes, moves: hardNight(NEXT) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'], since: NEXT });
    expect(r.summary.moves).toMatchObject({ plans: { of: 1, woken: 1 }, afterOwnReport: 1 });
  });
  it('counted from the stored earnings wake too, when the night\'s own read of the calendar failed', () => {
    const earnings = { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } };
    const wakes = applied([], decide({ earnings })).map((w) => (w.state === 'open' ? close(w, NIGHT) : w));
    const r = decide({ night: NEXT, nowIso: at, earnings: { state: 'failed', bySymbol: {} }, wakes, moves: hardNight(NEXT) });
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'] });
    expect(r.summary.moves.afterOwnReport).toBe(1);
  });
  it('not counted from a stored earnings wake that was withdrawn: its report did not come on that session', () => {
    const earnings = { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } };
    const stored = applied([], decide({ earnings }));
    expect(stored.map((x) => [x.reason, x.state])).toEqual([['earnings_own', 'open']]);
    const withdrawn = stored.map((x) => ({ ...x, state: 'withdrawn', withdrawn: { night: NIGHT, why: 'date_moved' } }));
    const failed = { state: 'failed', bySymbol: {} };
    expect(decide({ night: NEXT, nowIso: at, earnings: failed, wakes: withdrawn, moves: hardNight(NEXT) }).summary.moves).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 0 });
    // the control: the same wake, answered and closed, does count
    expect(decide({ night: NEXT, nowIso: at, earnings: failed, wakes: stored.map((x) => close(x, NIGHT)), moves: hardNight(NEXT) }).summary.moves).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 1 });
  });
  it('not counted: a peer\'s report, a report two sessions back, a report on the night itself, and no report at all', () => {
    const count = (bySymbol, night = NEXT) => decide({ night, nowIso: at, earnings: { state: 'complete', bySymbol }, moves: hardNight(night) }).summary.moves;
    expect(count({ AAA: read(), BBB: read(rep(NIGHT)) })).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 0 });
    expect(count({ AAA: read(rep('2026-12-14')), BBB: read() })).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 0 });
    expect(count({ AAA: read(rep(NEXT)), BBB: read() })).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 0 });
    expect(count({ AAA: read(), BBB: read() })).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 0 });
    // a report dated on a closed day falls due on the next session: Sunday 13 Dec is due Monday 14 Dec, the session before the night
    expect(count({ AAA: read(rep('2026-12-13')), BBB: read() }, NIGHT)).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 1 });
    expect(count({ AAA: read(rep('2026-12-12')), BBB: read() }, NIGHT)).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 1 });
    expect(count({ AAA: read(rep('2026-12-11')), BBB: read() }, NIGHT)).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 0 });
    // and a quiet night after a report is no move wake, so there is nothing to count
    const quiet = decide({ night: NEXT, nowIso: at, earnings: { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } }, moves: movesRead([quietDoc({ night: NEXT, symbol: 'AAA' })]) });
    expect(quiet.summary.moves).toMatchObject({ plans: { woken: 0, quiet: 1 }, afterOwnReport: 0 });
  });
  it('counted from the calendar\'s date alone, when the report made no wake: a report dated on a closed day, from before the plan was made (D-10)', () => {
    // the plan was made on the night\'s own day; the report is dated Sunday 13 Dec, due Monday 14 Dec, before the plan existed
    const made = { ...PLAN, createdAt: '2026-12-15T15:00:00.000Z' };
    const count = (date) => decide({ plans: [made], earnings: { state: 'complete', bySymbol: { AAA: read(rep(date)), BBB: read() } }, moves: hardNight() });
    const sunday = count('2026-12-13');
    expect(sunday.writes.map((w) => [w.op, w.doc?.reason])).toEqual([['create', 'unusual_move']]);
    expect(sunday.summary.moves).toMatchObject({ plans: { woken: 1 }, afterOwnReport: 1 });
    // the controls: a report dated on that Monday itself counts the same way; one dated the Friday before does not
    expect(count('2026-12-14').writes.map((w) => [w.op, w.doc?.reason])).toEqual([['create', 'unusual_move']]);
    expect(count('2026-12-14').summary.moves.afterOwnReport).toBe(1);
    expect(count('2026-12-11').summary.moves.afterOwnReport).toBe(0);
  });
});

describe('a document that is not there yet, and the night after', () => {
  it('the first run finds no document: no wake, counted `facts_not_stored`; the second run finds it and makes the wake', () => {
    const first = decide({ moves: movesRead([], { market: null, missing: ['AAA'] }) });
    expect(first.writes).toEqual([]);
    expect(first.summary.moves).toMatchObject({ plans: { notKnown: { facts_not_stored: 1 } }, stocks: { asked: 1, stored: 0, notStored: 1 }, market: { known: false, reason: 'facts_not_stored' } });
    const second = decide({ nowIso: '2026-12-16T12:45:00.000Z', wakes: applied([], first), moves: hardNight() });
    expect(second.writes.map((w) => [w.op, w.wakeId])).toEqual([['create', moveId()]]);
    expect(second.writes[0].doc.createdAt).toBe('2026-12-16T12:45:00.000Z');
  });
  it('never made up on a later night: the next night decides on its own document only, and a document of the night before under it is refused', () => {
    const next = '2026-12-16';
    const quietNext = decide({ night: next, nowIso: '2026-12-17T11:45:00.000Z', moves: movesRead([quietDoc({ night: next, symbol: 'AAA' })], { market: marketDoc({ night: next }) }) });
    expect(quietNext.writes).toEqual([]);
    expect(quietNext.consulted).not.toContain(moveId(NIGHT));
    const stale = decide({ night: next, nowIso: '2026-12-17T11:45:00.000Z', moves: movesRead([hard(NIGHT)], { market: marketDoc({ night: next }) }) });
    expect(stale.writes).toEqual([]);
    expect(stale.summary.moves.plans.notKnown).toEqual({ fact_unreadable: 1 });
  });
});

describe('rule version 2 beside what is stored', () => {
  it('a wake stored under rule version 1 stays as it is: version 2 reads it, answers with it, and rewrites nothing of it', () => {
    const v1 = applied([], decideNight(input({ plans: [{ ...PLAN, nextCheck: { date: NIGHT, rule: 'interval' } }], ruleVersion: 'plan-wake/1' })));
    expect(v1.map((w) => [w.reason, w.state, w.ruleVersion])).toEqual([['check_date', 'open', 'plan-wake/1']]);
    const r = decide({ plans: [{ ...PLAN, nextCheck: { date: NIGHT, rule: 'interval' } }], wakes: v1, moves: hardNight() });
    expect(r.writes.map((w) => [w.op, w.doc?.reason])).toEqual([['create', 'unusual_move']]);
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['check_date', 'unusual_move'] });
    expect(r.plans[0].wakeIds).toContain(v1[0].wakeId);
  });
  it('a stored move wake with the switch off again: it stays readable, is still owed its check, and no new one is made', () => {
    const open = applied([], decide({ moves: hardNight() }));
    const r = decide({ night: '2026-12-16', nowIso: '2026-12-17T11:45:00.000Z', wakes: open });
    expect(r.writes).toEqual([]);
    expect(r.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'], since: NIGHT });
    expect(Object.hasOwn(r.summary, 'moves')).toBe(false);
    // the plan is counted under the reason it is owed its check for (the review, MV-7): the one place a night decided
    // with the switch off names a move, and only after the switch was once on
    expect(r.summary.wokenBy).toEqual({ check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0, unusual_move: 1 });
  });
  it('a move\'s check answers a report too (R-7, whatever the reason): a report read late, after a move wake opened on or after its session, is not woken again', () => {
    // the 15th: the plan is woken for a move. The 16th: the calendar now shows the stock reported on the 15th.
    const open = applied([], decide({ moves: hardNight() }));
    const late = decide({ night: '2026-12-16', nowIso: '2026-12-17T11:45:00.000Z', wakes: open, earnings: { state: 'complete', bySymbol: { AAA: read(rep(NIGHT)), BBB: read() } }, moves: movesRead([quietDoc({ night: '2026-12-16', symbol: 'AAA' })]) });
    expect(late.writes.filter((w) => w.op === 'create')).toEqual([]);
    expect(late.plans[0]).toMatchObject({ outcome: 'woken', reasons: ['unusual_move'], since: NIGHT });
  });
  it('a stored move wake is left alone by every other rule: nights pass, dates are read, and nothing is written to it', () => {
    let wakes = applied([], decide({ moves: hardNight() }));
    for (const night of ['2026-12-16', '2026-12-17', '2026-12-18']) {
      const r = decide({ night, nowIso: `${night}T23:45:00.000Z`, wakes, earnings: { state: 'complete', bySymbol: { AAA: read(rep('2026-12-21')), BBB: read(rep('2026-12-22')) } }, moves: movesRead([quietDoc({ night, symbol: 'AAA' })]) });
      expect(r.writes.filter((w) => w.wakeId === moveId())).toEqual([]);
      wakes = applied(wakes, r);
    }
    expect(wakes.find((w) => w.wakeId === moveId())).toMatchObject({ state: 'open', datesRead: null, withdrawn: null });
  });
  it('the decision changes nothing it is handed: the input is frozen, and its writes are wake documents only', () => {
    const r = decide({ moves: hardNight() });
    expect(r.writes.every((w) => w.op === 'create' && w.doc.schema === 'fantasytrades.planWake/1')).toBe(true);
    expect(JSON.stringify(r.writes).includes('"choice"')).toBe(false);
  });
});
