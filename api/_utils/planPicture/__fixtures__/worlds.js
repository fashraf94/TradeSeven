// api/_utils/planPicture/__fixtures__/worlds.js
//
// TEST SUPPORT for the plan page's picture (pilot build S3): one stored world for every state, step and reason, each a
// database's documents by path as the jobs that write them keep them. Never imported by a production path.
//
// NO DOCUMENT'S ANSWER IS WRITTEN BY HAND. The row is the setup scan's own builder's, the split check is the nightly prices'
// own fact over the same bars, the cases are the scan's own, and the plan and its form are the research form's and the plan
// model's own functions. The bars are the archetype read's fixtures' arithmetic (archetypeRead/__fixtures__/rows.js has
// each code's numbers by hand), 130 sessions long where those are 90: a picture looks back 109, its split check 122.
//
// THIS FILE IS THE FOLDER'S ONE TEST DOOR to the scan, the nightly prices and the archetype's rows. S is Monday 21 Dec 2026.

import { S, cheapDipBars, ct1Row, dipBars, dv1Row, makeScanDb, put, riseBars, sectorFundOf, tf1Row } from '../../archetypeRead/__fixtures__/rows.js';
import { FAMILIES } from '../../archetypeRead/families.js';
import { readArchetypeRead } from '../../archetypeRead/reader.js';
import { unusualMoveOf } from '../../dailyBars/facts.js';
import { formDocs, formOf } from '../../ideaPlans/__fixtures__/planForms.js';
import { planOf } from '../../ideaPlans/model.js';
import { caseOf, withEnding, withFillCheck } from '../../setupScan/case.js';
import { CT1 } from '../../setupScan/ct1.js';
import { DV1 } from '../../setupScan/dv1.js';
import { fundBars, turnBars } from '../../setupScan/__fixtures__/dv1World.js';
import { rowOf } from '../../setupScan/row.js';
import { COMPUTED_AT, barsAfter, breakoutBars, historyFrom, indicatedFor, keptBars, nightsTo, pullbackBars, sessionsAfter } from '../../setupScan/__fixtures__/scanBars.js';
import { yearlyDocs } from '../../setupScan/__fixtures__/scanWorld.js';

export { FAMILIES, S, historyFrom, indicatedFor, keptBars, makeScanDb, nightsTo, pullbackBars, put, sectorFundOf, sessionsAfter, turnBars, fundBars, tf1Row, unusualMoveOf };

/** The sessions a fixture stock has, unless a world says fewer. */
export const HELD_SESSIONS = 130;
const N = { n: HELD_SESSIONS };
export const PLAYER = 'player-1';
const PLAN_AT = '2026-12-14T20:00:00.000Z';

const on = (bar) => ({ ...N, patch: (b) => { Object.assign(b[0], bar); } });
const cheap = (closeAt, over) => keptBars(S, { ...N, closeAt, range: 0.5, patch: (b) => { for (const bar of b) bar.high = Number((bar.close + over).toFixed(2)); } });
const turn = (more = {}) => turnBars(S, { ...N, ...more });
const touchAndClose = (bar) => keptBars(S, { ...N, patch: (b) => { b[2].low = 97.51; Object.assign(b[0], bar); } });
const AHEAD = fundBars(S, N);
const BEHIND = fundBars(S, { ...N, today: 48.9, then: 47 });
const XLK_PLAIN = keptBars(S, { ...N, closeAt: (i) => 50 + 0.1 * i, range: 0.4 });

const tf = (bars, more = {}) => ({ family: 'tf1', symbol: 'AAPL', bars, fund: XLK_PLAIN, ...more });
const dv = (symbol, bars, fund = AHEAD, more = {}) => ({ family: 'dv1', symbol, bars, fund, ...more });

const ct = (symbol, bars, more = {}) => ({ family: 'ct1', symbol, bars, fund: XLK_PLAIN, ...more });
const dip = (today = {}) => dipBars(S, { ...N, today });

/** What differs by family: the archetype whose pattern it is, the scan's rules, and the world a found case of it is made from. */
const FAMILY = Object.freeze({
  tf1: { archetype: 'momentum_chaser', rules: {}, found: 'T1' }, dv1: { archetype: 'diversifier', rules: { rules: DV1 }, found: 'D1' }, ct1: { archetype: 'contrarian', rules: { rules: CT1 }, found: 'R1' },
});

/** 5.1's stored split, two for one. */
export const SPLITS = Object.freeze({ twoForOne: (date) => ({ date, ratio: 2, split: '2.000000/1.000000' }) });
/** A day of the drawn window that is older than both patterns' own windows (60 and 51 sessions), and its oldest. */
export const OLD_DAY = '2026-08-12';
/** Bars as they were kept before a stored split: every one older than its day times the ratio. */
export const keptBefore = (bars, split) => bars.map((b) => (b.date < split.date
  ? { ...b, ...Object.fromEntries(['open', 'high', 'low', 'close'].map((k) => [k, Number((b[k] * split.ratio).toFixed(4))])), volume: b.volume / split.ratio } : b));

const OLD_SPLIT = SPLITS.twoForOne(OLD_DAY);

/** What each world is made of. A name is the archetype read's code for it, with a letter where one code has two worlds. */
export const MADE_OF = Object.freeze({
  // the Trend Follower's
  T1: tf(pullbackBars(S, N)),
  T2: tf(touchAndClose({ open: 101, close: 102, high: 102.4, low: 100.6 })),
  T2b: tf(touchAndClose({ open: 101, close: 102, high: 102.4, low: 100.6, volume: 2_000_000 })),
  T3: tf(breakoutBars(S, N)),
  T4: tf(keptBars(S, N)),
  T5: tf(breakoutBars(S, on({ volume: 1_400_000 }))),
  T6: tf(breakoutBars(S, on({ close: 106, high: 106.4 }))),
  T6p: tf(pullbackBars(S, on({ open: 101, close: 105, high: 105.4, low: 100.6 }))),
  // both patterns hold and the close is above the limit: Pullback and Resume plays (the addition's ruling 4)
  T6b: tf(touchAndClose({ open: 101, close: 106, high: 106.4, low: 100.6, volume: 2_000_000 })),
  T7: tf(keptBars(S, { ...N, closeAt: () => 100 })),
  T8: tf(keptBars(S, { ...N, closeAt: (i) => 100 + 0.3 * i })),
  T9: tf(cheap((i) => 3 - 0.01 * i, 10)),
  // the Diversifier's
  D1: dv('CSCO', turn()),
  D2: dv('CSCO', turn({ high: null })),
  D4: dv('CSCO', turn({ today: 94.9 })),
  // the same waiting, with yesterday's close above its average: the first step does not hold
  D4a: dv('CSCO', turn({ today: 94.9, patch: (b) => { Object.assign(b[1], { close: 96.2, high: 97.7 }); } })),
  D5: dv('BAC', turn({ today: 94.9 }), BEHIND),
  D6: dv('MSFT', keptBars(S, N)),
  D7: dv('GS', turn(), BEHIND),
  D8: dv('CSCO', cheap((i) => (i === 0 ? 2.6 : 2 + 0.02 * i), 3)),
  // the Contrarian's
  R1: ct('CSCO', dip()),
  R2: ct('IBM', riseBars(S, N)),
  R9: ct('CSCO', cheapDipBars(HELD_SESSIONS)),
  B1: ct('ORCL', dip({ low: 49.9 })),
  B2: ct('MSFT', dip({ close: 49.7 })),
  B3: ct('BAC', dip({ volume: 1_100_000 })),
  // no volume a rule can use on the night: not judged, and the candles are still drawn
  R1volume: ct('GS', dip({ volume: 0 })),

  // an exact split older than the pattern's window: a found setup, and candles restated across it
  T1split: tf(keptBefore(pullbackBars(S, N), OLD_SPLIT), { splits: [OLD_SPLIT] }),
  D1split: dv('CSCO', keptBefore(turn(), OLD_SPLIT), AHEAD, { splits: [OLD_SPLIT] }),
  R1split: ct('CSCO', keptBefore(dip(), OLD_SPLIT), { splits: [OLD_SPLIT] }),
  // an exact split inside the pattern's window: the scan does not judge the stock, and the candles are still drawn
  splitInside: tf(keptBefore(pullbackBars(S, N), SPLITS.twoForOne('2026-12-08')), { splits: [SPLITS.twoForOne('2026-12-08')] }),
  // and one of two sessions ago, so the lowest of the last three lows would be counted across it
  splitInLows: tf(keptBefore(pullbackBars(S, N), SPLITS.twoForOne('2026-12-18')), { splits: [SPLITS.twoForOne('2026-12-18')] }),
  // a split of the sector fund alone, which the Trend Follower's row never reads
  fundSplit: tf(pullbackBars(S, N), { fund: keptBefore(XLK_PLAIN, SPLITS.twoForOne('2026-12-08')), fundSplits: [SPLITS.twoForOne('2026-12-08')] }),
  // and of a Diversifier's, which its row does read: the scan does not judge the stock
  D1fundSplit: dv('CSCO', turn(), keptBefore(AHEAD, SPLITS.twoForOne('2026-12-08')), { fundSplits: [SPLITS.twoForOne('2026-12-08')] }),
  // the fund has no bar for one of the twenty days
  fundGap: tf(pullbackBars(S, N), { fund: XLK_PLAIN.filter((b) => b.date !== '2026-12-02') }),

  // no picture, each reason
  short: tf(pullbackBars(S, { n: 100 })),
  splitCheckShort: tf(pullbackBars(S, { n: 115 })),
  gap: tf(pullbackBars(S, N).filter((b) => b.date !== '2026-12-02')),
  oldGap: tf(pullbackBars(S, N).filter((b) => b.date !== OLD_DAY)),
  listed: tf(pullbackBars(S, N), { symbol: 'CBSH' }),
  unverified: tf(pullbackBars(S, N), { nights: nightsTo(S, { '2026-12-08': indicatedFor('AAPL') }) }),
  oldUnverified: tf(pullbackBars(S, N), { nights: nightsTo(S, { [OLD_DAY]: indicatedFor('AAPL') }) }),
  unknown: tf(pullbackBars(S, N), { nights: nightsTo(S, { [OLD_DAY]: null }) }),
  zero: tf(pullbackBars(S, { ...N, patch: (b) => { b[8].high = 0; } })),
});

const familyOfRow = (row) => row.id.slice(row.id.lastIndexOf('_') + 1);
/** A world's documents as MADE_OF gives them, worked out once: no test changes one. */
const KEPT = new Map();
/** Every document of one world: the prices, the split checks, the scan's state and row, and the player's agent. */
export function docsOf(made, more = null) {
  if (more !== null && Object.keys(more).length > 0) return built(made, more);
  if (!KEPT.has(made)) KEPT.set(made, built(made, {}));
  return KEPT.get(made);
}
function built({ family, symbol, bars, splits = [], fund, fundSplits = [], night = S, nights = nightsTo(night) }, { archetype = FAMILY[family].archetype, row = null }) {
  const fundSymbol = sectorFundOf(symbol);
  const onNight = { tf1: () => tf1Row(symbol, bars, { splits, nights }), dv1: () => dv1Row(symbol, bars, fund, { splits, fundSplits, nights }), ct1: () => ct1Row(symbol, bars, { splits, nights }) };
  const made = row ?? (night !== S ? rowOf({ session: night, symbol, history: historyFrom(symbol, bars, splits), nights, computedAt: COMPUTED_AT, reconstruction: true }) : onNight[family]());
  const factsOf = (s, history) => [`dailyRiskFacts/${night}_${s}`, { session: night, symbol: s, facts: { unusualMove: unusualMoveOf(history, night, nights) } }];
  return {
    ...yearlyDocs(symbol, bars, splits, night), ...yearlyDocs(fundSymbol, fund, fundSplits, night),
    ...Object.fromEntries([factsOf(symbol, historyFrom(symbol, bars, splits)), factsOf(fundSymbol, historyFrom(fundSymbol, fund, fundSplits))]),
    [`setupScanState/${familyOfRow(made)}`]: { family: familyOfRow(made), floor: S, lastFinished: night, lastFinishedAt: '2026-12-22T11:36:00.000Z' },
    [`setupScanRows/${made.id}`]: made,
    'agents/agent-1': { ownerId: PLAYER, archetype, name: 'Ace' },
  };
}
export const rowPathOf = (docs) => Object.keys(docs).find((p) => p.startsWith('setupScanRows/'));

// ── the plan and the form, by their own functions ───────────────────────────

/** A form's documents by their own maker, made once for each form: nearly all the time a world took. Every use is a copy. */
const FORMS = new Map();
function formMade(a) {
  const key = JSON.stringify([a.sessionId, a.userId, a.kind]);
  if (!FORMS.has(key)) FORMS.set(key, formDocs(a));
  return structuredClone(FORMS.get(key));
}
/** A finished form session on `symbol`; `fields` replaces some of its fields. */
export function sessionOn(symbol, { userId = PLAYER, sessionId = 'plan-1', fields = {}, kind = 'complete' } = {}) {
  const session = Object.values(formMade({ sessionId, userId, kind })).find((d) => d.sessionId === sessionId && d.form !== undefined);
  if (session.form.choice) session.form.choice.symbol = symbol;
  Object.assign(session.form.fields, structuredClone(fields));
  return session;
}
/** The plan the player's choice to follow that form makes (ideaPlans/model.js planOf). */
export function planOn(symbol, { userId = PLAYER, sessionId = 'plan-1', fields = {} } = {}) {
  const made = formMade({ sessionId, userId, kind: 'complete' });
  const record = Object.values(made).find((d) => Array.isArray(d.findings) || d.form === undefined);
  const session = sessionOn(symbol, { userId, sessionId, fields });
  const { ok, plan } = planOf({ session, record, userId, nowIso: PLAN_AT });
  if (!ok) throw new Error('worlds.js: the fixture form is not finished');
  return plan;
}

/** A price wrong-if as the form stores it once its close is read (sharedResearch/form.js settleFormStep). */
export const priceWrongIf = ({ level = 92.37, closeDate = '2026-12-11', direction = 'falls', close = 100.4, percent = 8 } = {}) => ({
  state: 'filled', reason: null, text: 'The price falls 8% from the last close.', check: 'price', findingIds: [], awaitingClose: false, value: { percent, direction, close, closeDate, level },
});
export const dateWrongIf = (date = '2027-01-15') => ({ state: 'filled', reason: null, text: 'No order is named by then.', check: 'date', findingIds: [], awaitingClose: false, value: { date } });

/** The database and the plan of a named world. `docs` adds or replaces documents. */
export function worldOf(name, { docs = {}, plan = {}, ...more } = {}) {
  const made = MADE_OF[name];
  const held = { ...docsOf(made, more), ...docs };
  return { made, docs: held, db: makeScanDb(held), plan: planOn(made.symbol, plan), session: sessionOn(made.symbol, plan) };
}

/** Another followed plan of a player's, and the Diversifier's row of its stock. */
export const otherPlan = (planId, symbol, { userId = PLAYER, status = 'following' } = {}) => ({ [`ideaPlans/${planId}`]: { ...planOn(symbol, { userId, sessionId: planId }), status } });
export function otherRow(symbol, name = 'D6') {
  const { bars, fund } = MADE_OF[name];
  const row = dv1Row(symbol, bars, fund);
  return { [`setupScanRows/${row.id}`]: row };
}

/** A case of the scan on a stock, found on `on`: waiting for its fill check, filled, or ended (setupScan/case.js). */
export function caseDoc(name, { stage = 'waiting', symbol = MADE_OF[name].symbol } = {}) {
  const row = docsOf(MADE_OF[name])[rowPathOf(docsOf(MADE_OF[name]))];
  let kase = { ...caseOf({ row: { ...row, symbol }, prior: null }) };
  if (stage !== 'waiting') kase = withFillCheck(kase, { result: 'passed', session: kase.entrySession });
  if (stage === 'ended') kase = withEnding(kase, { kind: 'stop', session: sessionsAfter(S, 3)[2] });
  return kase;
}
/** The same case as if it had been found on an earlier night: its dates moved, nothing else. */
export function caseFoundOn(signalSession, stage, { family = 'tf1', symbol = 'AAPL' } = {}) {
  const kase = caseDoc(FAMILY[family].found, { stage, symbol });
  const [entry] = sessionsAfter(signalSession, 1);
  const id = `${signalSession}_${symbol}_${family}`;
  return { [`setupScanCases/${id}`]: { ...kase, id, signalSession, group: signalSession, entrySession: entry, fillCheck: kase.fillCheck && { ...kase.fillCheck, session: entry } } };
}

// ── two nights: a plan followed on one and read on a later one (monitoring in tabs, the server half, Part E) ──

/** A time whose last seen close is S's: that evening. */
export const EVENING_OF_S = '2026-12-21T22:00:00.000Z';
/** The company's stored report dates, as the nightly job keeps them (companyReports/model.js). */
export const reportDates = (symbol, days, night = S) => ({
  [`companyReportDates/${symbol}`]: {
    schema: 'fantasytrades.companyReportDates/1', symbol, night, readAt: '2026-12-22T11:40:00.000Z', from: '2026-12-14', through: '2027-03-23', reports: days.map((date) => ({ date, timing: null, period: null })),
  },
});

/**
 * A named world some sessions later: the bars after S, and what the jobs had stored by the last of them. S's own documents
 * are left as they were stored that night, and the later night's row and split check are made from every bar and split.
 * @param {string} name   a world of MADE_OF
 * @param {object} a
 * @param {Array} a.later         the stock's bars after S, one for each session in order (scanBars.js barsAfter): `[open, close]`, or null for none
 * @param {object[]} [a.splits]   stored splits after S. The bars before each stay as they were kept
 * @param {object} [a.answers]    session → that night's split answer in place of "none" (nightsTo)
 * @param {object} [a.docs]       documents added or replaced
 * @param {object} [a.plan]       fields of the plan, over the one followed on the evening of S
 */
export function laterWorld(name, { later, splits = [], answers = {}, docs = {}, plan = {}, ...more }) {
  const made = MADE_OF[name];
  const { family, symbol } = made;
  const night = later.length === 0 ? S : sessionsAfter(S, later.length).at(-1);
  const [bars, all] = [[...barsAfter(S, later), ...made.bars], [...(made.splits ?? []), ...splits]];
  const fundSymbol = sectorFundOf(symbol);
  const fund = [...barsAfter(S, later.map(() => [50.1, 50.1])), ...made.fund];
  const nights = nightsTo(night, answers);
  const history = historyFrom(symbol, bars, all);
  const rowBy = (rules) => rowOf({ session: night, symbol, history, fundHistory: historyFrom(fundSymbol, fund, made.fundSplits ?? []), nights, computedAt: COMPUTED_AT, reconstruction: true, ...rules });
  const rows = night === S ? [] : [rowBy(FAMILY[family].rules), ...(family === 'tf1' ? [] : [rowBy({})])];
  // the momentum scan runs for every stock, whichever family the plan's archetype reads
  const besideOnS = family !== 'tf1' ? [rowOf({ session: S, symbol, history: historyFrom(symbol, made.bars, made.splits ?? []), nights: nightsTo(S), computedAt: COMPUTED_AT, reconstruction: true })] : [];
  const stateOf = (f) => ({ [`setupScanState/${f}`]: { family: f, floor: S, lastFinished: night, lastFinishedAt: `${night}T23:59:00.000Z` } });
  const held = {
    ...docsOf(made, more),
    ...yearlyDocs(symbol, bars, all, night), ...yearlyDocs(fundSymbol, fund, made.fundSplits ?? [], night),
    ...(night === S ? {} : { [`dailyRiskFacts/${night}_${symbol}`]: { session: night, symbol, facts: { unusualMove: unusualMoveOf(history, night, nights) } } }),
    ...Object.fromEntries([...nights].filter(([, doc]) => doc !== null).map(([n, doc]) => [`dailyBarNights/${n}`, doc])), // the nights' split answers, which the update panel's price line reads
    ...stateOf('tf1'), ...stateOf(family),
    ...Object.fromEntries([...rows, ...besideOnS].map((row) => [`setupScanRows/${row.id}`, row])),
    ...docs,
  };
  return { made, night, docs: held, db: makeScanDb(held), plan: { ...planOn(symbol), createdAt: EVENING_OF_S, ...plan }, session: sessionOn(symbol) };
}

/** The archetype read's own answer for a world's plan: the read and the rows it rests on. */
export const answerOfWorld = ({ db, plan }) => readArchetypeRead(db, { uid: PLAYER, plan: { ...plan, research: null } });
/** The read alone, for the pure rows. */
export const readOfWorld = async (world) => (await answerOfWorld(world)).read;
export { formOf };
