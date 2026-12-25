// api/_utils/setupScan/reader.js
//
// Beta task 5.2, session 3 — THE READ DOOR for the tasks that come after (the fact sheet, the archetype's read, the
// screens): what is stored about a family's nights, one stock's row on the latest finished one, and its cases. Every
// function takes the database and a family ('tf1'), reads by id or on one field, and changes nothing. Server-only.
//
// ONLY A FINISHED NIGHT IS SHOWN. A night still being written, or waiting for prices, is not there yet: its rows are not
// answered, its cases are left out, and what it has already added to an older case (a fill check, an ending) is not shown
// until it is finished. So every answer stands as of the night it names, and "not computed yet" and "computed, nothing
// found" are never the same answer.
//
//   readSeries        the series' state, or null before any night is finished or was found waiting
//   readNight         one night's summary (finished or waiting), or null
//   readLatestNight   { night, finishedAt } of the latest finished night, or null when none is finished
//   readRow           { state: 'computed', night, row }, or { state: 'not_computed_yet', night, row: null }. `night` is null
//                     when no night is finished; when it is named, that night is finished and holds no row for the stock,
//                     which was not on the list that night
//   readRowOfNight    the same for one named night, `night` the one asked for: `computed` with that night's row; else
//                     `not_computed_yet`, for a night no row is held of and for one that is not finished (monitoring in
//                     tabs, the server half: the night a plan came in, and another family's row of the same night)
//   readCases         { night, open, notFollowed, finished }, each oldest first. `open` holds the cases waiting for their
//                     fill check too (case.js stateOf tells the two apart); `finished` those with an ending

import { stateOf } from './case.js';
import { familyOf, nightIdOf, rowIdOf } from './series.js';
import { endedOn } from './summary.js';

const dataOf = (snap) => (snap.exists ? snap.data() : null);

/** The series' state: `{ family, floor, lastFinished, lastFinishedAt, waiting, versions, updatedAt }`, or null. */
export async function readSeries(db, family) {
  return dataOf(await db.collection('setupScanState').doc(family).get());
}

/** One night's summary (summary.js), or null. */
export async function readNight(db, family, night) {
  return dataOf(await db.collection('setupScanNights').doc(nightIdOf(night, family)).get());
}

/** The latest finished night of a family, or null. */
export async function readLatestNight(db, family) {
  const series = await readSeries(db, family);
  return series?.lastFinished ? { night: series.lastFinished, finishedAt: series.lastFinishedAt } : null;
}

/** A stock's row on the latest finished night, or that it is not computed yet. */
export async function readRow(db, family, symbol) {
  const latest = await readLatestNight(db, family);
  const row = latest && dataOf(await db.collection('setupScanRows').doc(rowIdOf(latest.night, symbol, family)).get());
  return { state: row ? 'computed' : 'not_computed_yet', night: latest?.night ?? null, row: row ?? null };
}

/** A stock's row on one named night, never one after the latest finished night. */
export async function readRowOfNight(db, family, symbol, night) {
  const latest = await readLatestNight(db, family);
  const row = latest !== null && night <= latest.night ? dataOf(await db.collection('setupScanRows').doc(rowIdOf(night, symbol, family)).get()) : null;
  return { state: row ? 'computed' : 'not_computed_yet', night, row };
}

/** A case as it stood on a finished night, without what a later night has added to it. */
function asOf(night, kase) {
  if (kase.fillCheck !== null && kase.fillCheck.session > night) return { ...kase, followed: null, notFollowedWhy: null, fillCheck: null, ending: null };
  return kase.ending !== null && endedOn(kase.ending) > night ? { ...kase, ending: null } : kase;
}

/** A stock's cases found through the latest finished night, by where they stood on it. */
export async function readCases(db, family, symbol) {
  const latest = await readLatestNight(db, family);
  const out = { night: latest?.night ?? null, open: [], notFollowed: [], finished: [] };
  if (latest === null) return out;
  const snap = await db.collection('setupScanCases').where('symbol', '==', symbol).get();
  const mine = snap.docs.filter((d) => familyOf(d.id) === family).map((d) => d.data()).filter((c) => c.signalSession <= latest.night).map((c) => asOf(latest.night, c));
  const place = { awaiting_fill_check: out.open, open: out.open, not_followed: out.notFollowed, ended: out.finished };
  for (const c of mine.sort((a, b) => (a.signalSession < b.signalSession ? -1 : 1))) place[stateOf(c)].push(c);
  return out;
}
