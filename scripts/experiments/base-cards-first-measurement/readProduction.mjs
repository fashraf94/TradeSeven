// scripts/experiments/base-cards-first-measurement/readProduction.mjs
//
// The two base cards, first measurement — THE PRODUCTION READ (prompt rule 4). READ-ONLY BY CONSTRUCTION: every read
// goes through the directions paper test's proxy (directions-paper-test/lib.mjs readOnlyDb), which carries no write
// method and returns wrapped snapshots without `.ref`. Only run.mjs creates the database handle; this module receives
// the proxy. Every path read is tallied by pattern and listed in the report.
//
// What it reads, each field-masked where the proxy allows:
//   setupEvidence (query, select)                the stored setup records: key, capture time, and the entry's verdict,
//                                                patterns, facts, the three dated lows and the rule set. Filtered here
//                                                to the window's nights, the night's stocks and the CURRENT rule set.
//   mandateUniverseSnapshots/{night}_close       the drafting close's priced list (agentSources.js candidatesOf)
//   practiceFieldBooks/_registry                 the live books (openBooks)
//   mandates/{book}                              its archetype (archetypeCodeId), owner and creation time
//   mandates/{book}/epochs (query, select)       each epoch's archetype (a book that changed archetype is reported)
//   mandates/{book}/dailyRows (query, select)    the nights the book closed, and the ideas open at each close
//   mandates/{book}/ideas (query, select)        each idea's entry (session, slot) and its names
//   mandates/{book}/ideas/{id}/rows (query)      the per-session rows (quantities and marks at each close, the idea's
//                                                own ledger only) and the inception row (each leg's executed price)
//
// NO ACCOUNT ID, BOOK ID OR IDEA ID LEAVES THIS MODULE: books become "the founder's book", "book 2", "book 3" (the
// others in order of creation); ideas become ordinals. The caller scans every written file for each id read.
//
// setupEvidenceImportGuard.test.js lists this file by exact name (it reads the store's collection).

import { describeRuleSet } from '../../../api/_utils/setupEvaluator/thresholds.js';
import { candidatesOf } from '../../../api/_utils/practiceField/agentSources.js';

const RECORD_COLLECTION = 'setupEvidence';
export const RECORD_FIELDS = Object.freeze([
  'key', 'status', 'capturedAt', 'entry.verdict', 'entry.reason', 'entry.patternsSatisfied', 'entry.factsUsed',
  'entry.evidence.pullbackLows', 'entry.asOf', 'entry.refusal', 'entry.ruleSet',
]);
export const TREND_FOLLOWER_ID = 'momentum_chaser';
export const DIVERSIFIER_ID = 'diversifier';

const sameRuleSet = (a, b) => Boolean(a && b) && a.setupVersion === b.setupVersion && a.thresholdsHash === b.thresholdsHash && a.semanticsId === b.semanticsId;
const isoOf = (v) => {
  if (typeof v === 'string') return Number.isFinite(Date.parse(v)) ? new Date(Date.parse(v)).toISOString() : null;
  if (v && typeof v.toDate === 'function') return v.toDate().toISOString();
  if (v instanceof Date) return v.toISOString();
  return null;
};
const ET_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
const etDateOfIso = (iso) => (iso ? ET_DATE.format(new Date(iso)) : null);

/** The stored setup records for the window, by night and symbol (current rule set only). */
export async function readSetupRecords(ro, { nights, symbols }) {
  const nightSet = new Set(nights);
  const symbolSet = new Set(symbols);
  const ruleSet = describeRuleSet();
  const snap = await ro.collection(RECORD_COLLECTION).select(...RECORD_FIELDS).get();
  const out = {};
  const counts = { read: snap.size, otherRuleSet: 0, outsideWindow: 0, outsideList: 0, kept: 0 };
  for (const d of snap.docs) {
    const r = d.data();
    const session = r?.key?.session;
    const symbol = r?.key?.symbol;
    if (!nightSet.has(session)) { counts.outsideWindow += 1; continue; }
    if (!sameRuleSet(r?.key?.ruleSet, ruleSet)) { counts.otherRuleSet += 1; continue; }
    if (!symbolSet.has(symbol)) { counts.outsideList += 1; continue; }
    (out[session] ||= {})[symbol] = { entry: r.entry ?? null, capturedAt: isoOf(r.capturedAt), status: r.status ?? null };
    counts.kept += 1;
  }
  return { records: out, counts, ruleSet };
}

/** The drafting close's priced list per night: stored when the snapshot carries the universe, else absent. */
export async function readStoredLists(ro, { nights }) {
  const lists = {};
  const meta = {};
  for (const night of nights) {
    const s = await ro.collection('mandateUniverseSnapshots').doc(`${night}_close`).get();
    if (!s.exists) { meta[night] = 'no_snapshot'; continue; }
    const doc = s.data();
    if (doc?.candidateUniverseOmitted === true) { meta[night] = 'not_a_drafting_close'; continue; }
    const list = candidatesOf(doc, new Set(), { session: night }).map((c) => c.symbol);
    if (list.length === 0) { meta[night] = 'empty'; continue; }
    lists[night] = list;
    meta[night] = 'stored';
  }
  return { lists, meta };
}

/**
 * The live books: label, archetype, the nights each existed with its holdings at each close, and its real fills.
 * `founderUid` labels the founder's book. Ids stay in memory: the returned value carries labels only, and `ids`
 * (returned beside it) lists every id read, for the caller's leak scan.
 */
export async function readBooks(ro, { nights, founderUid }) {
  const ids = [];
  const reg = await ro.collection('practiceFieldBooks').doc('_registry').get();
  const open = reg.exists ? (reg.data()?.openBooks || {}) : {};
  const raw = [];
  for (const [bookId, uid] of Object.entries(open)) {
    ids.push(bookId, uid);
    const b = await ro.collection('mandates').doc(bookId).get();
    if (!b.exists) continue;
    const book = b.data();
    const epochs = await ro.collection('mandates').doc(bookId).collection('epochs').select('archetypeCodeId').get();
    raw.push({ bookId, uid, book, epochArchetypes: epochs.docs.map((e) => e.data()?.archetypeCodeId ?? null), createdIso: isoOf(book?.createdAt) });
  }
  // The founder's book first, then the others oldest first (stable across runs, unlike the weekly check's order).
  raw.sort((a, b) => (b.uid === founderUid) - (a.uid === founderUid) || String(a.createdIso).localeCompare(String(b.createdIso)));
  const founders = raw.filter((r) => r.uid === founderUid).length;
  let other = 1;
  let f = 0;
  const books = [];
  const nightSet = new Set(nights);
  for (const r of raw) {
    const mine = r.uid === founderUid;
    if (mine) f += 1; else other += 1;
    const label = mine ? (founders === 1 ? "the founder's book" : `the founder's book ${f}`) : `book ${other}`;
    const bookRef = ro.collection('mandates').doc(r.bookId);
    const dailyRows = await bookRef.collection('dailyRows').select('openIdeaIds', 'date', 'positionCount').get();
    const ideasSnap = await bookRef.collection('ideas').select('status', 'entry', 'contract.names', 'contract.slot', 'admittedAt').get();
    const ideas = {};
    let ordinal = 0;
    for (const d of ideasSnap.docs) {
      ids.push(d.id);
      ordinal += 1;
      const rows = await bookRef.collection('ideas').doc(d.id).collection('rows').get();
      const byDate = {};
      let inception = null;
      for (const row of rows.docs) {
        const v = row.data();
        if (row.id === 'inception') inception = v;
        else if (v?.rowKind === 'valuation' && typeof v.date === 'string') byDate[v.date] = { quantities: v.quantities || {}, marks: v.marks || {} };
      }
      const data = d.data();
      ideas[d.id] = { ordinal, status: data?.status ?? null, entry: data?.entry ?? null, names: data?.contract?.names || [], slot: data?.contract?.slot ?? null, admittedAt: isoOf(data?.admittedAt), rows: byDate, inception };
    }
    const createdEt = etDateOfIso(r.createdIso);
    const closed = {};
    for (const d of dailyRows.docs) closed[d.id] = d.data()?.openIdeaIds || [];

    // Holdings at each night's close: each open, filled idea's own row for that night (quantities × marks), the
    // idea's own legs only. An idea admitted but not filled is pending (its names are taken, not held).
    const holdingsByNight = {};
    for (const night of nights) {
      if (!createdEt || night < createdEt) continue;
      const openIds = closed[night];
      if (!openIds) { holdingsByNight[night] = null; continue; } // the book existed but no close row: unknown
      const held = {};
      const pending = [];
      let unknown = false;
      for (const id of openIds) {
        const idea = ideas[id];
        if (!idea) { unknown = true; break; }
        const filled = idea.entry && typeof idea.entry.sessionDate === 'string' && idea.entry.sessionDate <= night;
        if (!filled) { pending.push(...idea.names); continue; }
        const row = idea.rows[night];
        if (!row) { unknown = true; break; }
        for (const [sym, q] of Object.entries(row.quantities)) {
          if (!(Number.isFinite(q) && q > 0)) continue;
          const m = row.marks?.[sym]?.mark;
          if (!(Number.isFinite(m) && m > 0)) { unknown = true; break; }
          held[sym] = (held[sym] || 0) + q * m;
        }
        if (unknown) break;
      }
      holdingsByNight[night] = unknown ? null : { values: held, pending: [...new Set(pending)] };
    }

    // The real fills (prompt §5): each filled idea's inception legs (the idea's own), with the session and the window.
    const fills = [];
    for (const idea of Object.values(ideas)) {
      if (!idea.entry || !idea.inception) continue;
      for (const leg of idea.inception?.legs?.idea || []) {
        fills.push({
          idea: idea.ordinal, symbol: leg.symbol ?? null, session: idea.entry.sessionDate ?? idea.inception.sessionDate ?? null,
          slot: idea.entry.slot ?? null, executedPrice: leg.executedPrice ?? null, mark: leg.mark ?? null, markVendorTimeIso: leg.markVendorTimeIso ?? null,
        });
      }
    }
    books.push({
      label, archetype: r.book?.archetypeCodeId ?? null, epochArchetypes: r.epochArchetypes, createdEt,
      nightsInWindow: Object.keys(holdingsByNight).filter((n) => nightSet.has(n)).length,
      holdingsByNight, fills, ideaCount: ordinal,
    });
  }
  return { books, ids };
}
