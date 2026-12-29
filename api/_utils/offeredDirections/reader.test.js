// api/_utils/offeredDirections/reader.test.js
//
// Pilot build S2 — THE ONE FUNCTION, switched on for these rows only, on the in-memory database with every read counted:
//   rule 8   a night already built costs one document read
//   ruling 6 (22 Dec)  facts not in: rotation only, the answer names what was missing, nothing stored
//   ruling 7 (22 Dec)  the stored night is created once; two requests at once leave one document and give the same three
//   rule 7   nothing about a player is stored
//   rule 9   "not computed" is never shown as "nothing found"
// No request leaves the process: fetch is refused for every row.
//
// The door (source.js) is the real one. One row asks for a market day the nightly prices hold no night for, which the
// calendar cannot give today (its first market day is the first night kept): for the day that row names, and no other,
// the door's sessionsBack answers "none".

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LISTED_BY_SECTOR } from './basis.js';
import { rotationLaneOf, rotationOnlyIds, shownEarlyIds } from './chooser.js';
import { ROTATION_ORDER, isHeld, offeredEntryOf, offeredTextOf } from './catalogue.js';
import { CATALOGUE } from './lines.js';
import { HELD_IDS, OFFERED_DIRECTIONS_VERSION, OFFERED_NIGHTS_COLLECTION, ROTATION_LANES } from './model.js';
import { offeredDirectionsFor } from './reader.js';
import { COLLECTIONS, MARKET_FUNDS, SECTOR_FUNDS, sessionsBack } from './source.js';
import { MORNING_AFTER, NIGHT, NIGHT_BEFORE, TWO_NIGHTS_BEFORE, closeAt, factDoc, factPath, keptNightPath, nightPath, pricesPath, stocksOf, worldOf } from './__fixtures__/world.js';

const door = vi.hoisted(() => ({ noNightFor: null }));
vi.mock('./mode.js', () => ({ OFFERED_DIRECTIONS_MODE: 'on', isOn: (m) => m === 'on', offeredDirectionsIsOn: () => true }));
vi.mock('./source.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, sessionsBack: (session, n) => (session === door.noNightFor ? [] : real.sessionsBack(session, n)) };
});

const now = MORNING_AFTER;
const ask = (w, more = {}) => offeredDirectionsFor({ db: w.db, now, ...more });
/** A time at which `night` is the latest market night whose prices are final: the morning of the day after it. */
const morningAfter = (night) => new Date(Date.parse(`${night}T15:00:00Z`) + 86_400_000);
const sectorsOf = (answer) => answer.offered.map((o) => offeredEntryOf(o.id).sectors[0]);
/** A world where Energy moved furthest from the market and Financials has the highest share of marked stocks. */
const usual = (over = {}) => worldOf({ market: 1.1, moves: { XLE: 6.4, XLK: 2.2, XLU: -1.3 }, marks: { XLF: 9, XLV: 6 }, ...over });
/** A night as it is stored, with these three ids and no line. */
const storedNight = (night, ids) => ({
  schemaVersion: 1, version: OFFERED_DIRECTIONS_VERSION, night, createdAt: '2026-12-22T15:00:00.000Z', missing: [],
  offered: ids.map((id, i) => ({ slot: i + 1, id, whyCode: null, blanks: null })),
});
/** The night's facts land: its own document says complete. */
const factsLand = (w) => w.fake.put(keptNightPath(NIGHT), { status: 'complete', splits: { held: false, by: 'ratio_check', scan: { indicated: [], unknown: [] } }, facts: { status: 'complete' } });

let fetched;
beforeEach(() => {
  fetched = [];
  vi.stubGlobal('fetch', (...args) => { fetched.push(args); throw new Error('a request left the process'); });
});
afterEach(() => {
  expect(fetched).toEqual([]);
  vi.unstubAllGlobals();
  door.noNightFor = null;
});

describe('the first request after the facts are in', () => {
  it('chooses the three, with slot one\'s and slot two\'s lines, and names what is not built', async () => {
    const answer = await ask(usual());
    expect(answer).toEqual({
      night: NIGHT,
      state: 'chosen',
      offered: [
        { id: expect.any(String), text: expect.any(String), whyCode: 'sector_move', why: 'The Energy sector fund moved +6.4% over the 20 market days to Tuesday, December 22. The market fund moved +1.1%.' },
        { id: expect.any(String), text: expect.any(String), whyCode: 'unusual_moves', why: `9 of the ${LISTED_BY_SECTOR.XLF} Financials stocks we follow made an unusually large move on Tuesday, December 22.` },
        { id: expect.any(String), text: expect.any(String), whyCode: null, why: null },
      ],
      areas: [],
      missing: ['areas'],
      version: OFFERED_DIRECTIONS_VERSION,
    });
    expect(sectorsOf(answer).slice(0, 2)).toEqual(['XLE', 'XLF']);
    expect(new Set(sectorsOf(answer)).size).toBe(3);
    for (const o of answer.offered) expect(o.text).toBe(offeredTextOf(o.id));
  });

  it('stores the night once: the ids, the numbers each line is filled from, the facts chosen on and the versions', async () => {
    const w = usual();
    const answer = await ask(w);
    expect(w.fake.writes.map((x) => [x.kind, x.path])).toEqual([['create', nightPath(NIGHT)]]);
    const doc = w.fake.get(nightPath(NIGHT));
    expect(Object.keys(doc).sort()).toEqual(['basis', 'createdAt', 'madeWith', 'missing', 'night', 'offered', 'schemaVersion', 'version']);
    expect(doc).toMatchObject({ schemaVersion: 1, version: OFFERED_DIRECTIONS_VERSION, night: NIGHT, createdAt: now.toISOString(), missing: [] });
    expect(doc.offered).toEqual([
      { slot: 1, id: answer.offered[0].id, whyCode: 'sector_move', blanks: { sectorId: 'XLE', sectorTenths: 64, marketTenths: 11 } },
      { slot: 2, id: answer.offered[1].id, whyCode: 'unusual_moves', blanks: { sectorId: 'XLF', count: 9, listed: LISTED_BY_SECTOR.XLF } },
      { slot: 3, id: answer.offered[2].id, whyCode: null, blanks: null },
    ]);
    expect(doc.basis.sectorMoves.market).toEqual({ symbol: 'SPY', tenths: 11 });
    expect(doc.basis.sectorMoves.sectors).toContainEqual({ symbol: 'XLU', tenths: -13 });
    expect(doc.basis.marks).toMatchObject({ marked: 15, counted: 15, notTrusted: 0, bySector: { XLF: 9, XLV: 6, XLE: 0 } });
    expect(doc.basis.nightBefore).toBe(NIGHT_BEFORE);
    expect(Object.keys(doc.madeWith).sort()).toEqual(['catalogue', 'lines', 'list', 'notTrusted']);
  });

  it('reads the 21 nights and their split files, the 12 funds\' prices, the marked stocks and the two nights before: no stock\'s prices, and no other stock\'s facts', async () => {
    const w = usual();
    // facts that must not be read: a stock not marked, one whose fact could not be computed, and the market fund's own
    w.fake.put(factPath(NIGHT, stocksOf('XLK', 1)[0]), factDoc(NIGHT, stocksOf('XLK', 1)[0], { beyond: false }));
    w.fake.put(factPath(NIGHT, stocksOf('XLK', 2)[1]), factDoc(NIGHT, stocksOf('XLK', 2)[1], { ok: false, reason: 'too_few_sessions', beyond: undefined }));
    await ask(w);
    expect(w.fake.reads).toEqual({
      [OFFERED_NIGHTS_COLLECTION]: 3, // tonight's, the night before's and the one before that
      [COLLECTIONS.nights]: 1 + 21,
      [COLLECTIONS.splitFiles]: 21,
      [COLLECTIONS.bars]: 12,
      [COLLECTIONS.facts]: 15,
    });
  });

  it('the night before stored or not, the one before it is read: what the night before showed early is worked out from it', async () => {
    const w = usual();
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, rotationOnlyIds(NIGHT_BEFORE)));
    await ask(w);
    expect(w.fake.reads[OFFERED_NIGHTS_COLLECTION]).toBe(3);
  });

  it('the marked stocks are asked for by the night and the mark, and only the fields the count reads', async () => {
    const w = usual();
    // another night's marked stocks are in the same store, and are not tonight's
    for (const s of stocksOf('XLB', 30)) w.fake.put(factPath(NIGHT_BEFORE, s), factDoc(NIGHT_BEFORE, s));
    await ask(w);
    expect(w.fake.queries).toEqual([{
      collection: COLLECTIONS.facts,
      filters: [['session', NIGHT], ['facts.unusualMove.beyond', true]],
      fields: ['schemaVersion', 'session', 'symbol', 'facts.unusualMove.ok', 'facts.unusualMove.beyond', 'facts.unusualMove.window'],
    }]);
    expect(w.fake.get(nightPath(NIGHT)).basis.marks).toMatchObject({ marked: 15, counted: 15, bySector: { XLB: 0 } });
  });

  it('slot one\'s move is from the close 20 market days before the night to the night\'s close: not 19 days, and not one day', async () => {
    const w = usual();
    const prices = w.fake.get(pricesPath('SPY', '2026'));
    // every day its own close: 100 twenty market days back, 104 the day after that, 108 the day before the night, 110 on it
    w.sessions.forEach((s, i) => { prices.bars[s].close = { 0: 110, 1: 108, 19: 104, 20: 100 }[i] ?? 90 + i / 100; });
    w.fake.put(pricesPath('SPY', '2026'), prices);
    const answer = await ask(w);
    expect(w.fake.get(nightPath(NIGHT)).basis.sectorMoves.market).toEqual({ symbol: 'SPY', tenths: 100 });
    expect(answer.offered[0].why).toBe('The Utilities sector fund moved −1.3% over the 20 market days to Tuesday, December 22. The market fund moved +10.0%.');
  });

  it('the same stored facts give the same three, whenever and however often it is asked', async () => {
    const first = await ask(usual());
    const again = await offeredDirectionsFor({ db: usual().db, now: new Date('2026-12-23T19:45:10Z') });
    expect(again).toEqual(first);
  });
});

describe('rule 8: a night already built', () => {
  it('costs one document read, writes nothing, and gives the stored three', async () => {
    const w = usual();
    const first = await ask(w);
    const before = w.fake.readTotal();
    const second = await ask(w);
    expect(second).toEqual(first);
    expect(w.fake.readTotal() - before).toBe(1);
    expect(w.fake.writes).toHaveLength(1);
  });

  it('answers from what is stored, not from facts that changed after it', async () => {
    const w = usual();
    const first = await ask(w);
    // a later rerun of the nightly facts marks a whole other sector: the stored night stands
    for (const s of stocksOf('XLB', 40)) w.fake.put(factPath(NIGHT, s), factDoc(NIGHT, s));
    expect(await ask(w)).toEqual(first);
  });

  it('a stored night this code cannot read is said so: rotation only, no line, nothing written over it, and two documents read', async () => {
    const whole = storedNight(NIGHT, rotationOnlyIds(NIGHT_BEFORE));
    // the control: whole, it is read
    const control = usual();
    control.fake.put(nightPath(NIGHT), whole);
    expect(await ask(control)).toMatchObject({ state: 'chosen', missing: ['areas'] });
    // one thing wrong with it at a time: another shape version, another rule version, no versions, not a document
    for (const stored of [{ ...whole, schemaVersion: 2 }, { ...whole, version: 'offered-directions/0' }, { ...whole, schemaVersion: undefined }, { ...whole, version: undefined }, 'x']) {
      const w = usual();
      w.fake.put(nightPath(NIGHT), stored);
      const answer = await ask(w);
      expect(answer).toMatchObject({ night: NIGHT, state: 'stored_not_understood', missing: ['areas', 'stored_night'] });
      expect(answer.offered.map((o) => [o.id, o.why, o.whyCode])).toEqual(rotationOnlyIds(NIGHT).map((id) => [id, null, null]));
      expect(w.fake.writes).toEqual([]);
      // the night's own document and the stored night before: rule 8's two
      expect(w.fake.reads).toEqual({ [OFFERED_NIGHTS_COLLECTION]: 2 });
    }
  });

  it('a stored night this code cannot read shows nothing the night before stored: its rotation steps past it, as it did before its facts were in', async () => {
    const places = rotationOnlyIds(NIGHT);
    // last night stored the entry at tonight's third place (a sector slot can take any entry)
    const lastNight = [places[2], ...rotationOnlyIds(NIGHT_BEFORE).slice(0, 2)];
    const w = usual();
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, lastNight));
    w.fake.put(nightPath(NIGHT), { ...storedNight(NIGHT, places), version: 'offered-directions/0' });
    const answer = await ask(w);
    expect(answer.state).toBe('stored_not_understood');
    const shown = answer.offered.map((o) => o.id);
    expect(shown).toEqual(shownEarlyIds(NIGHT, lastNight));
    expect(shown).toHaveLength(3);
    expect(shown.filter((id) => lastNight.includes(id))).toEqual([]);
    // the control: the plain places hold the entry last night stored
    expect(places.filter((id) => lastNight.includes(id))).toEqual([places[2]]);
    expect(w.fake.writes).toEqual([]);
  });

  it('a stored id the catalogue no longer holds, or a line whose number is gone, makes the whole night not understood', async () => {
    const w = usual();
    await ask(w);
    const doc = w.fake.get(nightPath(NIGHT));
    for (const broken of [
      { ...doc, offered: [{ ...doc.offered[0], id: 'not-in-the-catalogue' }, doc.offered[1], doc.offered[2]] },
      { ...doc, offered: [{ ...doc.offered[0], blanks: { sectorId: 'XLE', marketTenths: 11 } }, doc.offered[1], doc.offered[2]] },
      { ...doc, offered: [doc.offered[0], doc.offered[0], doc.offered[2]] },
      { ...doc, offered: doc.offered.slice(0, 2) },
      { ...doc, night: NIGHT_BEFORE },
      // a reason code that is no line's; a "missing" that is not a list of codes
      { ...doc, offered: [{ ...doc.offered[0], whyCode: 'rotation' }, doc.offered[1], doc.offered[2]] },
      { ...doc, offered: [doc.offered[0], { ...doc.offered[1], whyCode: 'sector_move' }, doc.offered[2]] },
      { ...doc, missing: [5] },
      { ...doc, missing: 'none' },
    ]) {
      w.fake.put(nightPath(NIGHT), broken);
      expect((await ask(w)).state).toBe('stored_not_understood');
    }
    // the control: put back as it was stored, it is read again
    w.fake.put(nightPath(NIGHT), doc);
    expect((await ask(w)).state).toBe('chosen');
  });
});

describe('the facts are not in yet', () => {
  it.each([
    ['the night\'s prices are not all kept', { nightStatus: 'partial' }, 'night_not_complete'],
    ['the night\'s facts are not computed', { factsStatus: null }, 'facts_not_computed'],
    ['the night\'s facts are still waiting', { factsStatus: 'waiting' }, 'facts_not_computed'],
  ])('%s: rotation only, no line, the answer names it, and nothing is stored', async (_what, over, code) => {
    const w = usual(over);
    const answer = await ask(w);
    expect(answer).toMatchObject({ night: NIGHT, state: 'facts_not_in', areas: [], missing: ['areas', code] });
    expect(answer.offered.map((o) => [o.id, o.why, o.whyCode])).toEqual(rotationOnlyIds(NIGHT).map((id) => [id, null, null]));
    expect(w.fake.writes).toEqual([]);
    expect(w.fake.has(nightPath(NIGHT))).toBe(false);
    // tonight's stored three (none), the night's own document, and the stored night of the night before (none): three
    // reads. The night before that is not read: what tonight shows early steps past nothing older
    expect(w.fake.reads).toEqual({ [OFFERED_NIGHTS_COLLECTION]: 2, [COLLECTIONS.nights]: 1 });
  });

  it('there is no document for the night at all: the same', async () => {
    const w = usual();
    w.fake.put(keptNightPath(NIGHT), { status: 'failed' });
    expect(await ask(w)).toMatchObject({ state: 'facts_not_in', missing: ['areas', 'night_not_complete'] });
  });

  it('once the facts land the next request builds and stores the chosen three: the offers change once', async () => {
    const w = usual({ factsStatus: null });
    const early = await ask(w);
    factsLand(w);
    const later = await ask(w);
    expect([early.state, later.state]).toEqual(['facts_not_in', 'chosen']);
    expect(later.offered.map((o) => o.whyCode)).toEqual(['sector_move', 'unusual_moves', null]);
    expect(await ask(w)).toEqual(later);
    expect(w.fake.writes).toHaveLength(1);
  });
});

describe('two requests at once', () => {
  it('the one that loses the create reads what the first stored and answers from it: one document, the same three', async () => {
    const first = usual();
    const stored = await ask(first).then(() => first.fake.get(nightPath(NIGHT)));
    // a second request that read other facts (as if they changed in between) finds the night created under it
    const w = worldOf({ market: 0.4, moves: { XLB: -7.7 }, marks: { XLC: 12 } });
    w.fake.beforeCreate = (path) => w.fake.put(path, stored);
    const answer = await ask(w);
    expect(answer.offered.map((o) => o.id)).toEqual(stored.offered.map((o) => o.id));
    expect(answer.offered[0].why).toContain('Energy');
    expect(w.fake.get(nightPath(NIGHT))).toEqual(stored);
    expect(w.fake.writes).toEqual([]);
    expect(w.fake.paths(OFFERED_NIGHTS_COLLECTION)).toEqual([nightPath(NIGHT)]);
  });

  it('the one that loses the create and finds a document it cannot read says so, with the rotation stepped past what the night before stored', async () => {
    const places = rotationOnlyIds(NIGHT);
    // last night stored the entry at tonight's third place
    const lastNight = [places[2], ...rotationOnlyIds(NIGHT_BEFORE).slice(0, 2)];
    const w = usual();
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, lastNight));
    // the night is created under this request by another version of the rule
    w.fake.beforeCreate = (path) => w.fake.put(path, { ...storedNight(NIGHT, places), version: 'offered-directions/0' });
    const answer = await ask(w);
    expect(answer).toMatchObject({ night: NIGHT, state: 'stored_not_understood', missing: ['areas', 'stored_night'] });
    expect(answer.offered.map((o) => [o.id, o.why])).toEqual(shownEarlyIds(NIGHT, lastNight).map((id) => [id, null]));
    expect(answer.offered.map((o) => o.id)).not.toContain(places[2]);
    // the control: the plain places hold it
    expect(places).toContain(places[2]);
    expect(shownEarlyIds(NIGHT, [])).toEqual(places);
    expect(w.fake.writes).toEqual([]);
  });

  it('really at once, on one database: both give the same three and one create is applied', async () => {
    const w = usual();
    const [a, b] = await Promise.all([ask(w), ask(w)]);
    expect(a).toEqual(b);
    expect(w.fake.writes).toHaveLength(1);
  });

  it('any other failure of the write is thrown on, and nothing is said to be chosen', async () => {
    const w = usual();
    w.fake.failCreate = Object.assign(new Error('14 UNAVAILABLE'), { code: 14 });
    await expect(ask(w)).rejects.toThrow('UNAVAILABLE');
    expect(w.fake.has(nightPath(NIGHT))).toBe(false);
  });
});

describe('rule 7: nothing about a player is stored', () => {
  it('whoever asks, and whatever else is handed in, the stored night is the same and names nobody', async () => {
    const plain = usual();
    await ask(plain);
    const w = usual();
    await offeredDirectionsFor({ db: w.db, now, uid: 'player-1', player: { uid: 'player-1', email: 'p1@example.test' }, session: { uid: 'player-1' }, archetype: 'contrarian' });
    const doc = w.fake.get(nightPath(NIGHT));
    expect(doc).toEqual(plain.fake.get(nightPath(NIGHT)));
    expect(JSON.stringify(doc)).not.toMatch(/player-1|example\.test|contrarian|uid|email/i);
  });

  it('the stored night holds these kinds of thing and no other: catalogue ids, sector and fund symbols, counts, moves, dates, versions', async () => {
    const w = usual();
    await ask(w);
    const leaves = [];
    const walk = (v, path) => (v !== null && typeof v === 'object' ? Object.entries(v).forEach(([k, x]) => walk(x, `${path}.${k}`)) : leaves.push([path.replace(/\.\d+(?=\.|$)/g, '[]'), v]));
    walk(w.fake.get(nightPath(NIGHT)), 'doc');
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const SECTOR = /^XL[A-Z]{1,2}$/;
    const anId = { test: (v) => offeredEntryOf(v) !== null };
    // every piece of text the document holds, by where it sits, and what it may be there
    const TEXT = {
      'doc.version': /^offered-directions\/1$/, 'doc.night': DAY, 'doc.createdAt': /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/,
      'doc.offered[].id': anId, 'doc.offered[].whyCode': /^(?:sector_move|unusual_moves)$/, 'doc.offered[].blanks.sectorId': SECTOR,
      'doc.basis.sectorMoves.market.symbol': /^SPY$/, 'doc.basis.sectorMoves.sectors[].symbol': SECTOR,
      'doc.basis.nightBefore': DAY, 'doc.basis.offeredBefore[]': anId,
      'doc.madeWith.catalogue': /^[0-9a-f]{12}$/, 'doc.madeWith.list': /^[0-9a-f]{12}$/, 'doc.madeWith.lines': /^offered-lines\/1$/, 'doc.madeWith.notTrusted': /^not-trusted\/1$/,
    };
    const texts = leaves.filter(([, v]) => typeof v === 'string');
    expect(texts.filter(([p, v]) => !Object.hasOwn(TEXT, p) || !TEXT[p].test(v))).toEqual([]);
    expect([...new Set(texts.map(([p]) => p))].sort()).toEqual(Object.keys(TEXT).sort());
    // and nothing else but whole numbers and the "no line" of slot three
    expect(leaves.filter(([, v]) => typeof v !== 'string' && v !== null && !Number.isInteger(v))).toEqual([]);
  });
});

describe('the night', () => {
  it('is the latest market day whose prices are final at `now`; naming that same night changes nothing', async () => {
    expect((await ask(usual())).night).toBe(NIGHT);
    // before midnight in New York on the 22nd the latest final night is still the 21st
    const lateOnThe22nd = new Date('2026-12-23T04:30:00Z');
    const early = await offeredDirectionsFor({ db: usual().db, now: lateOnThe22nd });
    expect(early.night).toBe(NIGHT_BEFORE);
    const w = worldOf({ night: NIGHT_BEFORE, market: 0.5, moves: { XLV: 3 } });
    const named = await offeredDirectionsFor({ db: w.db, now: lateOnThe22nd, night: NIGHT_BEFORE });
    expect(named).toMatchObject({ night: NIGHT_BEFORE, state: 'chosen' });
    expect(named.offered[0].why).toBe('The Healthcare sector fund moved +3.0% over the 20 market days to Monday, December 21. The market fund moved +0.5%.');
    expect(w.fake.writes.map((x) => x.path)).toEqual([nightPath(NIGHT_BEFORE)]);
    expect(await offeredDirectionsFor({ db: w.db, now: lateOnThe22nd })).toEqual(named);
  });

  it('a night named after it passed is read and never chosen: with nothing stored it shows what it showed, says so, and stores nothing, though its facts are in', async () => {
    // the 21st's facts are in, and it is asked for by name on the morning after the 22nd
    const w = worldOf({ night: NIGHT_BEFORE, market: 0.5, moves: { XLV: 3 } });
    const twoBack = [rotationOnlyIds(NIGHT_BEFORE)[1], ...rotationOnlyIds(TWO_NIGHTS_BEFORE).slice(0, 2)];
    w.fake.put(nightPath(TWO_NIGHTS_BEFORE), storedNight(TWO_NIGHTS_BEFORE, twoBack));
    const passed = await ask(w, { night: NIGHT_BEFORE });
    expect(passed).toEqual({
      night: NIGHT_BEFORE,
      state: 'not_chosen',
      offered: shownEarlyIds(NIGHT_BEFORE, twoBack).map((id) => ({ id, text: offeredTextOf(id), why: null, whyCode: null })),
      areas: [],
      missing: ['areas', 'night_passed'],
      version: OFFERED_DIRECTIONS_VERSION,
    });
    expect(passed.offered).toHaveLength(3);
    expect(passed.offered.map((o) => o.id).filter((id) => twoBack.includes(id))).toEqual([]);
    expect(w.fake.writes).toEqual([]);
    // its own stored night and the one before: the night's facts are not even looked at
    expect(w.fake.reads).toEqual({ [OFFERED_NIGHTS_COLLECTION]: 2 });
    // the control: asked while it is the night `now` names, the same world is chosen and stored
    const control = worldOf({ night: NIGHT_BEFORE, market: 0.5, moves: { XLV: 3 } });
    expect(await offeredDirectionsFor({ db: control.db, now: new Date('2026-12-23T04:30:00Z'), night: NIGHT_BEFORE })).toMatchObject({ night: NIGHT_BEFORE, state: 'chosen' });
    expect(control.fake.writes).toHaveLength(1);
  });

  it('a night named after it passed, with its three stored: the stored three, in one read', async () => {
    const w = usual();
    const ids = rotationOnlyIds(TWO_NIGHTS_BEFORE);
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, ids));
    const answer = await ask(w, { night: NIGHT_BEFORE });
    expect(answer).toMatchObject({ night: NIGHT_BEFORE, state: 'chosen', missing: ['areas'] });
    expect(answer.offered.map((o) => o.id)).toEqual(ids);
    expect(w.fake.readTotal()).toBe(1);
    expect(w.fake.writes).toEqual([]);
  });

  it('a night named whose prices are not final yet at `now` is no night: nothing is offered, the answer says so, and the database is not asked', async () => {
    // the 23rd is a market day, and on its own morning its prices are not in: the latest final night is the 22nd
    for (const night of ['2026-12-23', '2026-12-24', '2027-03-01']) {
      const w = usual();
      expect(await ask(w, { night })).toEqual({ night: null, state: 'no_night', offered: [], areas: [], missing: ['areas', 'night_not_reached'], version: OFFERED_DIRECTIONS_VERSION });
      expect(w.fake.readTotal()).toBe(0);
    }
    // the control: once the 23rd's prices are final it is the night, by name or not
    const later = new Date('2026-12-24T15:00:00Z');
    expect((await offeredDirectionsFor({ db: worldOf({ night: '2026-12-23' }).db, now: later, night: '2026-12-23' })).night).toBe('2026-12-23');
  });

  it('a time the calendar holds no market night for is no night, whatever night is named', async () => {
    const w = usual();
    const beyond = new Date('2031-06-02T15:00:00Z');
    for (const more of [{}, { night: NIGHT }]) {
      expect(await offeredDirectionsFor({ db: w.db, now: beyond, ...more })).toEqual({ night: null, state: 'no_night', offered: [], areas: [], missing: ['areas', 'calendar'], version: OFFERED_DIRECTIONS_VERSION });
    }
    expect(w.fake.readTotal()).toBe(0);
  });

  it('a night stored late cannot change what the night after it showed: the reviewer\'s case, on the reader', async () => {
    // Friday the 18th is never stored. On the morning after Monday the 21st, before its facts are in, the screen shows
    // Monday's three.
    const w = usual();
    const mondayMorning = morningAfter(NIGHT_BEFORE);
    const keptMonday = w.fake.get(keptNightPath(NIGHT_BEFORE));
    w.fake.put(keptNightPath(NIGHT_BEFORE), { ...keptMonday, facts: { status: 'waiting' } });
    const mondayShowed = await offeredDirectionsFor({ db: w.db, now: mondayMorning });
    expect(mondayShowed).toMatchObject({ night: NIGHT_BEFORE, state: 'facts_not_in' });
    // then somebody asks for Friday by name: its facts are in, and it is NOT chosen and stored now
    const friday = await offeredDirectionsFor({ db: w.db, now: mondayMorning, night: TWO_NIGHTS_BEFORE });
    expect(friday).toMatchObject({ night: TWO_NIGHTS_BEFORE, state: 'not_chosen', missing: ['areas', 'night_passed'] });
    expect(w.fake.writes).toEqual([]);
    expect(w.fake.get(nightPath(TWO_NIGHTS_BEFORE))).toBeUndefined();
    // so Monday's early three are the same when asked again
    expect(await offeredDirectionsFor({ db: w.db, now: mondayMorning })).toEqual(mondayShowed);
    // and Tuesday the 22nd, with its facts in, bars exactly what Monday showed
    w.fake.put(keptNightPath(NIGHT_BEFORE), keptMonday);
    const tuesday = await ask(w);
    expect(tuesday).toMatchObject({ night: NIGHT, state: 'chosen' });
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual(mondayShowed.offered.map((o) => o.id));
    expect(tuesday.offered.map((o) => o.id).filter((id) => mondayShowed.offered.some((o) => o.id === id))).toEqual([]);
  });

  it.each([['a holiday', '2026-12-25'], ['a Saturday', '2026-12-19'], ['before the nightly prices begin', '2025-12-31'], ['not a day', '2026-13-40'], ['not text', 20261222]])('%s is no night: nothing is offered, the answer says so, and the database is not asked', async (_what, night) => {
    const w = usual();
    expect(await ask(w, { night })).toEqual({ night: null, state: 'no_night', offered: [], areas: [], missing: ['areas', 'calendar'], version: OFFERED_DIRECTIONS_VERSION });
    expect(w.fake.readTotal()).toBe(0);
  });

  it('a market day the nightly prices hold no night for is no night either', async () => {
    const w = usual();
    door.noNightFor = NIGHT;
    expect(await ask(w, { night: NIGHT })).toEqual({ night: null, state: 'no_night', offered: [], areas: [], missing: ['areas', 'calendar'], version: OFFERED_DIRECTIONS_VERSION });
    expect(w.fake.readTotal()).toBe(0);
  });

  it('the first night the nightly prices hold: there is no night before, none is read, and nothing is barred', async () => {
    const [second, first] = sessionsBack(NIGHT, 100_000).slice(-2);
    expect(sessionsBack(first, 3)).toEqual([first]);
    const w = worldOf({ night: first });
    const answer = await offeredDirectionsFor({ db: w.db, now: morningAfter(first) });
    // one day of prices is no 20-day move, and no stock is marked: all three are the rotation's, and the answer says why
    expect(answer).toMatchObject({ night: first, state: 'chosen', missing: ['areas', 'market_move', 'unusual_moves_below_floor'] });
    expect(answer.offered.map((o) => [o.id, o.why])).toEqual(rotationOnlyIds(first).map((id) => [id, null]));
    expect(w.fake.reads[OFFERED_NIGHTS_COLLECTION]).toBe(1);
    expect(w.fake.get(nightPath(first)).basis).toMatchObject({ nightBefore: null, offeredBefore: [] });
    // the second night: one night before it, and none before that
    const next = worldOf({ night: second });
    expect(await offeredDirectionsFor({ db: next.db, now: morningAfter(second) })).toMatchObject({ night: second, state: 'chosen' });
    expect(next.fake.reads[OFFERED_NIGHTS_COLLECTION]).toBe(2);
    expect(next.fake.get(nightPath(second)).basis).toMatchObject({ nightBefore: first, offeredBefore: rotationOnlyIds(first) });
  });

  it('`now` must be a time: this folder reads no clock of its own', async () => {
    for (const bad of [undefined, null, '2026-12-23', 1766500000000, new Date('nonsense')]) await expect(offeredDirectionsFor({ db: usual().db, now: bad })).rejects.toThrow(TypeError);
  });
});

describe('the night before', () => {
  it('an entry offered the market night before is not offered again', async () => {
    const plain = await ask(usual());
    const w = usual();
    // the night before stored exactly tonight's would-be three
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, plain.offered.map((o) => o.id)));
    const answer = await ask(w);
    expect(answer.offered.map((o) => o.id).filter((id) => plain.offered.some((o) => o.id === id))).toEqual([]);
    // the sectors still lead: only the entry inside each changes
    expect(sectorsOf(answer).slice(0, 2)).toEqual(['XLE', 'XLF']);
    // what the night before stored, then what it showed early (its rotation's three), each once
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual([...new Set([...plain.offered.map((o) => o.id), ...rotationOnlyIds(NIGHT_BEFORE)])]);
  });

  it('the night before offered two sets, the three it showed early and the three it stored: none of either is offered again', async () => {
    // one of the three the night before showed early, and its sector
    const early = rotationOnlyIds(NIGHT_BEFORE);
    const shownEarly = early[0];
    const sector = offeredEntryOf(shownEarly).sectors[0];
    // the night before then stored that sector's other entries (and, where the sector has only two others, one more)
    const others = CATALOGUE.filter((e) => e.sectors.includes(sector) && e.id !== shownEarly).map((e) => e.id);
    const filler = CATALOGUE.filter((e) => !e.sectors.includes(sector) && !early.includes(e.id)).map((e) => e.id);
    const stored = [...others, ...filler].slice(0, 3);
    expect(stored.filter((id) => early.includes(id))).toEqual([]);
    // tonight that sector moved furthest from the market: its only entry not stored the night before was shown early
    const w = usual({ moves: { XLU: -1.3, XLE: 6.4, [sector]: 9.9 } });
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, stored));
    const answer = await ask(w);
    expect(answer.state).toBe('chosen');
    expect(answer.offered.map((o) => o.id).filter((id) => early.includes(id) || stored.includes(id))).toEqual([]);
    // so the sector has no entry left tonight, and the next furthest sector leads
    expect(answer.offered[0].whyCode).toBe('sector_move');
    expect(sectorsOf(answer)[0]).not.toBe(sector);
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual([...stored, ...early]);
  });

  it('a stored night before that this code cannot read: the catalogue ids it still holds are barred, with what that night showed early, and nothing is guessed', async () => {
    // two nights back stored the entry at last night's own place, so what last night showed early stepped past it
    const places = rotationOnlyIds(NIGHT_BEFORE);
    const twoBack = [places[2], ...rotationOnlyIds(TWO_NIGHTS_BEFORE).slice(0, 2)];
    const early = shownEarlyIds(NIGHT_BEFORE, twoBack);
    expect(early).not.toContain(places[2]);
    // last night's stored night was made under another version of the rule: it showed its three while that version ran.
    // It holds two entries that are tonight's own places, an id the catalogue does not hold, one entry twice, and two
    // things that are no entry
    const tonightPlaces = rotationOnlyIds(NIGHT);
    const held = [tonightPlaces[0], tonightPlaces[2]];
    const notRead = { ...storedNight(NIGHT_BEFORE, places), version: 'offered-directions/0', offered: [{ id: held[0] }, { id: 'not-in-the-catalogue' }, { id: held[1] }, { id: held[1] }, 'x', null] };
    // a night where no sector stands apart and no stock is marked: all three are the rotation's
    const quiet = () => {
      const w = worldOf({});
      w.fake.put(nightPath(TWO_NIGHTS_BEFORE), storedNight(TWO_NIGHTS_BEFORE, twoBack));
      return w;
    };
    const w = quiet();
    w.fake.put(nightPath(NIGHT_BEFORE), notRead);
    const answer = await ask(w);
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual([...held, ...early]);
    expect(answer.offered).toHaveLength(3);
    expect(answer.offered.map((o) => o.id).filter((id) => held.includes(id) || early.includes(id))).toEqual([]);
    // the control: with no stored night before, tonight's three are its own places, the two it held among them
    const control = await ask(quiet());
    expect(control.offered.map((o) => o.id)).toEqual(tonightPlaces);
    // before the facts are in, too: tonight's rotation steps past what that document holds
    const waiting = worldOf({ factsStatus: 'waiting' });
    waiting.fake.put(nightPath(NIGHT_BEFORE), notRead);
    const shownEarly = await ask(waiting);
    expect(shownEarly.state).toBe('facts_not_in');
    expect(shownEarly.offered.map((o) => o.id)).toEqual(shownEarlyIds(NIGHT, held));
    expect(shownEarly.offered.map((o) => o.id).filter((id) => held.includes(id))).toEqual([]);
    // a document that is no document at all holds nothing: nothing is barred for it but what that night showed early
    const junk = quiet();
    junk.fake.put(nightPath(NIGHT_BEFORE), 'x');
    await ask(junk);
    expect(junk.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual(early);
  });

  it('before the facts are in, too: the rotation steps past what the night before stored', async () => {
    const w = usual({ factsStatus: null });
    const tonight = rotationOnlyIds(NIGHT);
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, tonight));
    const answer = await ask(w);
    expect(answer).toMatchObject({ state: 'facts_not_in' });
    expect(answer.offered).toHaveLength(3);
    expect(answer.offered.map((o) => o.id).filter((id) => tonight.includes(id))).toEqual([]);
    // each slot stepped to the next entry of tonight's lane that is on offer, and so to no place of tomorrow's. WHY THE VALUE CHANGED
    // (28 Dec 2026, the mount): streaming-video is held, and it is four places on from slot two's; that slot steps past it, eight on
    const next = (place) => { const on = (place + ROTATION_LANES) % ROTATION_ORDER.length; return isHeld(ROTATION_ORDER[on]) ? next(on) : on; };
    const places = tonight.map((id) => ROTATION_ORDER.indexOf(id));
    expect(answer.offered.map((o) => ROTATION_ORDER.indexOf(o.id))).toEqual(places.map(next));
    expect(places.map((place) => next(place) - place)).toEqual([ROTATION_LANES, 2 * ROTATION_LANES, ROTATION_LANES]);
    expect(answer.offered.map((o) => o.id)).toEqual(shownEarlyIds(NIGHT, tonight));
  });

  it('a night before that stored nothing, after another that stored nothing: its rotation three', async () => {
    const w = usual();
    await ask(w);
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual(rotationOnlyIds(NIGHT_BEFORE));
  });

  it('a night before that stored nothing counts as the three it showed before its facts came in: stepped along its lane past what the night before IT stored', async () => {
    // two nights back stored the entry at last night's own place in the rotation, so what last night showed stepped past it
    const places = rotationOnlyIds(NIGHT_BEFORE);
    const twoBack = [places[2], ...rotationOnlyIds(TWO_NIGHTS_BEFORE).slice(0, 2)];
    const shown = shownEarlyIds(NIGHT_BEFORE, twoBack);
    const stepped = shown.filter((id) => !places.includes(id));
    expect(stepped).toHaveLength(1);
    // the entry it stepped to is the next of last night's lane, four places on: no place of tonight's
    expect(ROTATION_ORDER.indexOf(stepped[0])).toBe((ROTATION_ORDER.indexOf(places[2]) + ROTATION_LANES) % ROTATION_ORDER.length);
    expect(rotationOnlyIds(NIGHT)).not.toContain(stepped[0]);

    const w = usual({ factsStatus: null });
    w.fake.put(nightPath(TWO_NIGHTS_BEFORE), storedNight(TWO_NIGHTS_BEFORE, twoBack));
    const early = await ask(w);
    // tonight's early three are its own places: last night stored nothing, and what it showed early is in another lane
    expect(early.offered.map((o) => o.id)).toEqual(rotationOnlyIds(NIGHT));
    expect(early.offered.map((o) => o.id).filter((id) => shown.includes(id))).toEqual([]);
    factsLand(w);
    const later = await ask(w);
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual(shown);
    expect(later.offered.map((o) => o.id).filter((id) => shown.includes(id))).toEqual([]);
  });

  it('asked on three nights running, and nobody asked the two before once their facts were in: each night shows nothing the night before showed, and what tonight bars is exactly what last night showed', async () => {
    const threeBack = sessionsBack(NIGHT, 4)[3];
    const w = usual();
    // three nights back stored the entry at slot one's own place of two nights back, so that night's slot one steps
    const planted = [rotationOnlyIds(TWO_NIGHTS_BEFORE)[0], ...rotationOnlyIds(threeBack).slice(1)];
    w.fake.put(nightPath(threeBack), storedNight(threeBack, planted));
    /** A night asked for while its facts are not in: what the screen showed, by the reader itself. */
    const askEarly = async (night) => {
      const kept = w.fake.get(keptNightPath(night));
      w.fake.put(keptNightPath(night), { ...kept, facts: { status: 'waiting' } });
      const answer = await offeredDirectionsFor({ db: w.db, now: morningAfter(night) });
      w.fake.put(keptNightPath(night), kept);
      expect(answer).toMatchObject({ night, state: 'facts_not_in' });
      return answer.offered.map((o) => o.id);
    };
    const twoBackShowed = await askEarly(TWO_NIGHTS_BEFORE);
    const lastNightShowed = await askEarly(NIGHT_BEFORE);
    expect(w.fake.writes).toEqual([]);
    expect(twoBackShowed).toHaveLength(3);
    expect(twoBackShowed).not.toContain(planted[0]);
    expect(twoBackShowed.filter((id) => planted.includes(id))).toEqual([]);
    expect(lastNightShowed).toHaveLength(3);
    expect(lastNightShowed.filter((id) => twoBackShowed.includes(id))).toEqual([]);
    // tonight, with its facts in
    const tonight = await ask(w);
    expect(tonight.state).toBe('chosen');
    expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual(lastNightShowed);
    expect(tonight.offered.map((o) => o.id).filter((id) => lastNightShowed.includes(id))).toEqual([]);
  });

  it('what last night showed early is told from what the night before IT stored: the entry its slot one stepped to is barred tonight, though it is no place of last night\'s rotation', async () => {
    const threeBack = sessionsBack(NIGHT, 4)[3];
    const places = rotationOnlyIds(NIGHT_BEFORE);
    // two nights back stored the entry at last night's slot-one place, so last night's slot one stepped along its lane
    const storedTwoBack = [places[0], ...rotationOnlyIds(TWO_NIGHTS_BEFORE).slice(1)];
    const lastNightShowed = shownEarlyIds(NIGHT_BEFORE, storedTwoBack);
    const steppedTo = lastNightShowed[0];
    expect(places).not.toContain(steppedTo);
    const sector = offeredEntryOf(steppedTo).sectors[0];
    // once its facts were in, last night stored that sector's other entries (and, where it has only two others, one more)
    const others = CATALOGUE.filter((e) => e.sectors.includes(sector) && e.id !== steppedTo).map((e) => e.id);
    const filler = CATALOGUE.filter((e) => !e.sectors.includes(sector) && !lastNightShowed.includes(e.id)).map((e) => e.id);
    const storedLastNight = [...others, ...filler].slice(0, 3);
    expect(storedLastNight.filter((id) => lastNightShowed.includes(id))).toEqual([]);
    // tonight that sector moved furthest from the market
    const world = ({ twoBack, threeBackToo = false }) => {
      const w = usual({ moves: { XLU: -1.3, XLE: 6.4, [sector]: 9.9 } });
      w.fake.put(nightPath(TWO_NIGHTS_BEFORE), storedNight(TWO_NIGHTS_BEFORE, twoBack));
      w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, storedLastNight));
      if (threeBackToo) w.fake.put(nightPath(threeBack), storedNight(threeBack, [places[1], places[2], steppedTo]));
      return w;
    };
    // a night stored three back changes nothing: it is never read
    for (const threeBackToo of [false, true]) {
      const w = world({ twoBack: storedTwoBack, threeBackToo });
      const answer = await ask(w);
      expect(answer.state).toBe('chosen');
      expect(answer.offered.map((o) => o.id).filter((id) => lastNightShowed.includes(id) || storedLastNight.includes(id))).toEqual([]);
      // so the sector has no entry left tonight, and the next furthest sector leads
      expect(answer.offered[0].whyCode).toBe('sector_move');
      expect(sectorsOf(answer)[0]).not.toBe(sector);
      expect(w.fake.get(nightPath(NIGHT)).basis.offeredBefore).toEqual([...storedLastNight, ...lastNightShowed]);
      // tonight's, the night before's and the one before that
      expect(w.fake.reads[OFFERED_NIGHTS_COLLECTION]).toBe(3);
    }
    // the control: had two nights back stored its own places, last night's slot one would not have stepped, and the
    // entry it stepped to would lead tonight
    const free = world({ twoBack: rotationOnlyIds(TWO_NIGHTS_BEFORE) });
    expect((await ask(free)).offered[0]).toMatchObject({ id: steppedTo, whyCode: 'sector_move' });
  });

  it('two market nights running never stand in the same lane of the rotation: every market day the calendar holds', () => {
    // the calendar's last market day, found from the far end; then every market day back to its first
    const days = [];
    for (let t = Date.UTC(2040, 11, 31); days.length === 0 && t > Date.UTC(2026, 0, 1); t -= 86_400_000) {
      try {
        days.push(...sessionsBack(new Date(t).toISOString().slice(0, 10), 100_000));
      } catch {
        // not a market day the calendar holds
      }
    }
    expect(days.length).toBeGreaterThan(400);
    expect(days).toContain(NIGHT);
    expect(days.at(-1)).toBe(sessionsBack(NIGHT, 100_000).at(-1));
    expect(days.filter((day, i) => i + 1 < days.length && rotationLaneOf(day) === rotationLaneOf(days[i + 1]))).toEqual([]);
    // the control: three weekdays shut running would put two market nights in one lane
    expect(rotationLaneOf('2026-12-22')).toBe(rotationLaneOf('2026-12-16'));
  });
});

// The mount (the go of 28 Dec 2026, section 3): "A stored night that holds a held id counts as \"not understood\"".
describe('a stored night that holds an entry held since', () => {
  const [HELD] = HELD_IDS;
  it('it is not understood: the held entry is not shown, the rotation\'s three are, with no line, and nothing is written over it', async () => {
    const others = rotationOnlyIds(NIGHT_BEFORE).slice(0, 2);
    // whichever of the three it is, and with a line of its own
    const lined = { whyCode: 'unusual_moves', blanks: { sectorId: 'XLC', count: 9, listed: 109 } };
    for (const slot of [0, 1, 2]) {
      const ids = [...others.slice(0, slot), HELD, ...others.slice(slot)];
      const stored = storedNight(NIGHT, ids);
      Object.assign(stored.offered[slot], slot === 1 ? lined : {});
      const w = usual();
      w.fake.put(nightPath(NIGHT), stored);
      const answer = await ask(w);
      expect(answer, String(slot)).toMatchObject({ night: NIGHT, state: 'stored_not_understood', missing: ['areas', 'stored_night'] });
      expect(answer.offered.map((o) => [o.id, o.why])).toEqual(rotationOnlyIds(NIGHT).map((id) => [id, null]));
      expect(w.fake.writes).toEqual([]);
    }
    // the control: the same night without it is read whole
    const w = usual();
    w.fake.put(nightPath(NIGHT), storedNight(NIGHT, [...others, rotationOnlyIds(NIGHT_BEFORE)[2]]));
    expect((await ask(w)).state).toBe('chosen');
  });
  it('the night after still steps past the other two it showed, and offers no held entry', async () => {
    const [a, b] = rotationOnlyIds(NIGHT);
    const w = usual({ factsStatus: null });
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, [a, HELD, b]));
    const shown = (await ask(w)).offered.map((o) => o.id);
    expect(shown).toHaveLength(3);
    expect(shown.filter((id) => [a, b, HELD].includes(id))).toEqual([]);
  });
  it('its sector leads and has the highest share, and the night before showed its other two: another sector leads, and that is what is stored', async () => {
    const [one, two] = ROTATION_ORDER.filter((id) => id !== HELD && offeredEntryOf(id).sectors.includes('XLC'));
    const w = worldOf({ market: 1.1, moves: { XLC: 9.4, XLE: 6.4 }, marks: { XLC: 30, XLF: 9 } });
    w.fake.put(nightPath(NIGHT_BEFORE), storedNight(NIGHT_BEFORE, [one, two, rotationOnlyIds(NIGHT_BEFORE).find((id) => ![one, two, HELD].includes(id))]));
    const answer = await ask(w);
    // were the held entry on offer it would be its sector's one left, and lead
    expect([answer.state, ...sectorsOf(answer).slice(0, 2)]).toEqual(['chosen', 'XLE', 'XLF']);
    expect(answer.offered.map((o) => o.id)).not.toContain(HELD);
    expect(w.fake.get(nightPath(NIGHT)).offered.map((o) => o.id)).toEqual(answer.offered.map((o) => o.id));
  });
});

describe('rule 9: what could not be computed is named, never shown as nothing found', () => {
  it('the market fund has a day missing: slot one takes its place in the rotation with no line, and the night is still stored', async () => {
    const w = usual();
    const prices = w.fake.get(pricesPath('SPY', '2026'));
    delete prices.bars[w.sessions[7]];
    w.fake.put(pricesPath('SPY', '2026'), prices);
    const answer = await ask(w);
    expect(answer).toMatchObject({ state: 'chosen', missing: ['areas', 'market_move'] });
    expect(answer.offered.map((o) => o.whyCode)).toEqual([null, 'unusual_moves', null]);
    expect(w.fake.get(nightPath(NIGHT)).basis.sectorMoves.market).toEqual({ symbol: 'SPY', reason: 'gap_in_window' });
  });

  it('one sector fund has a split nobody answered: that sector is left out and the next furthest leads', async () => {
    const w = usual();
    const kept = w.fake.get(keptNightPath(w.sessions[3]));
    w.fake.put(keptNightPath(w.sessions[3]), { ...kept, splits: { held: false, by: 'ratio_check', scan: { indicated: [], unknown: ['XLE'] } } });
    const answer = await ask(w);
    expect(answer.offered[0].why).toBe('The Utilities sector fund moved −1.3% over the 20 market days to Tuesday, December 22. The market fund moved +1.1%.');
    expect(w.fake.get(nightPath(NIGHT)).basis.sectorMoves.sectors).toContainEqual({ symbol: 'XLE', reason: 'splits_unknown' });
    // and the answer says a sector fund's move was not known: the one that leads is the furthest of those that were
    expect(answer.missing).toEqual(['areas', 'sector_moves_some_not_known']);
  });

  it('a sector fund with a close of zero, or none, on either end of its 20 days has no move: it is left out, by name', async () => {
    const w = usual();
    const [energy, tech] = [w.fake.get(pricesPath('XLE', '2026')), w.fake.get(pricesPath('XLK', '2026'))];
    energy.bars[w.sessions[20]].close = 0;
    tech.bars[NIGHT].close = null;
    w.fake.put(pricesPath('XLE', '2026'), energy);
    w.fake.put(pricesPath('XLK', '2026'), tech);
    const answer = await ask(w);
    const kept = w.fake.get(nightPath(NIGHT)).basis.sectorMoves.sectors;
    expect(kept).toContainEqual({ symbol: 'XLE', reason: 'no_close' });
    expect(kept).toContainEqual({ symbol: 'XLK', reason: 'no_close' });
    expect(answer.missing).toEqual(['areas', 'sector_moves_some_not_known']);
    expect(answer.offered[0].why).toContain('The Utilities sector fund moved −1.3%');
  });

  it('no sector fund\'s move is known, though the market fund\'s is: slot one has no line, and the answer says the moves were not known, not that none stood apart', async () => {
    const w = usual();
    for (const fund of SECTOR_FUNDS) {
      const prices = w.fake.get(pricesPath(fund, '2026'));
      delete prices.bars[w.sessions[5]];
      w.fake.put(pricesPath(fund, '2026'), prices);
    }
    const answer = await ask(w);
    expect(answer).toMatchObject({ state: 'chosen', missing: ['areas', 'sector_moves'] });
    expect(answer.offered.map((o) => o.whyCode)).toEqual([null, 'unusual_moves', null]);
    const kept = w.fake.get(nightPath(NIGHT)).basis.sectorMoves;
    expect(kept.market).toEqual({ symbol: 'SPY', tenths: 11 });
    expect(kept.sectors.map((s) => s.reason)).toEqual(Array(11).fill('gap_in_window'));
  });

  it('a marked stock\'s document in a shape this code does not know: the count is not known, slot two has no line', async () => {
    const w = usual();
    w.fake.put(factPath(NIGHT, stocksOf('XLF', 1)[0]), factDoc(NIGHT, stocksOf('XLF', 1)[0], {}, { schemaVersion: 2 }));
    const answer = await ask(w);
    expect(answer).toMatchObject({ state: 'chosen', missing: ['areas', 'unusual_moves_unreadable'] });
    expect(answer.offered.map((o) => o.whyCode)).toEqual(['sector_move', null, null]);
  });

  it('no sector reaches five marked stocks: slot two has no line and the answer says why', async () => {
    const answer = await ask(usual({ marks: { XLF: 4, XLU: 4 } }));
    expect(answer).toMatchObject({ state: 'chosen', missing: ['areas', 'unusual_moves_below_floor'] });
    expect(answer.offered.map((o) => o.whyCode)).toEqual(['sector_move', null, null]);
  });

  it('a fund\'s own fact is not a stock\'s: the market funds marked that night are not counted', async () => {
    const w = usual({ marks: { XLF: 9 } });
    for (const fund of MARKET_FUNDS) w.fake.put(factPath(NIGHT, fund), factDoc(NIGHT, fund, {}, { kind: 'market_fund' }));
    await ask(w);
    expect(w.fake.get(nightPath(NIGHT)).basis.marks).toMatchObject({ marked: 9 + MARKET_FUNDS.length, counted: 9, notListedStocks: MARKET_FUNDS.length });
  });

  it('the control: a close written as a price is, and the shown tenth it gives', () => {
    expect([closeAt(6.4), closeAt(-1.3), closeAt(1.1)]).toEqual([106.4, 98.7, 101.1]);
  });
});
