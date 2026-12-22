// api/_utils/setupScan/series.js
//
// Beta task 5.2, session 3 — A FAMILY'S SERIES OF NIGHTS: the names and ids of what is stored, and the few rules about the
// nights themselves (which morning a run is, when a night counts as computed late, how long one has waited). Pure: no
// database, no clock. Nothing about setups is decided here: that is night.js's.
//
// THE FOUR COLLECTIONS, written by store.js alone and denied to every client in firestore.rules. None holds player data.
//   setupScanRows    {night}_{symbol}_{family}   one row a stock a night, as row.js made it, never rewritten
//   setupScanCases   the id of its row           one case a setup; its fill check and its ending added once each
//   setupScanNights  {night}_{family}            one summary a night: counts only
//   setupScanState   {family}                    the series: floor, last finished night, waiting since, versions
//
// THE FAMILY IS THE LAST PART OF EVERY ID (session 1's shapes carry it nowhere else), so a family's name holds no
// underscore.

/** The shape of the two documents session 3 adds (a night's summary, a series' state). The rows' and cases' is SCHEMA_VERSION. */
export const SERIES_SCHEMA_VERSION = 1;

/** From this many mornings of waiting for the same night, the job logs it as stuck. */
export const STUCK_MORNINGS = 3;

export const rowIdOf = (night, symbol, family) => `${night}_${symbol}_${family}`;
export const nightIdOf = (night, family) => `${night}_${family}`;
/** The family a row's, a case's or a night's id belongs to. */
export const familyOf = (id) => id.slice(id.lastIndexOf('_') + 1);

const DAY_MS = 86_400_000;
/** The day (UTC) a run happens on, as YYYY-MM-DD. Both of a morning's scheduled runs are on one. */
export const morningOf = (at) => new Date(at).toISOString().slice(0, 10);

/**
 * Is a night computed at `at` a later reconstruction? The job runs Tuesday to Saturday, so the first scheduled morning
 * after any session is the next calendar day; a holiday changes nothing, the job runs on it too. Any later day is late.
 */
export function reconstructionOf(night, at) {
  const first = new Date(Date.parse(`${night}T12:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  return morningOf(at) > first;
}

/**
 * The series' waiting record after a run found `night` waiting at `at`: since when, and on how many mornings. Two runs of
 * one morning count once; another night starts a new record.
 * @param {{ night: string, since: string, mornings: number, lastMorning: string }|null} before
 */
export function waitingAfter(before, { night, at }) {
  const morning = morningOf(at);
  if (before?.night !== night) return { night, since: at, mornings: 1, lastMorning: morning };
  return { ...before, mornings: before.mornings + (before.lastMorning === morning ? 0 : 1), lastMorning: morning };
}
