// api/_utils/invitedPlayers/list.js
//
// Beta task 2.4, invited players and privacy (ruling R1 of 17 Dec 2026): THE INVITED LIST. A server-only environment
// variable, INVITED_PLAYER_UIDS, that the founder fills by hand (a comma-separated list of account ids). It admits a
// player to the research form, the plan and the notice, and to nothing else: no other module reads it (pinned by
// list.test.js), so it switches on no cockpit feature, no idea record, no older research step and no game job.
//
// Read at call time, never cached: a change takes effect on the next deployment that reads it, as the cockpit's list
// does (callRecords/allowlist.js). FAIL-CLOSED: unset, empty, or malformed admits nobody. Malformed means any entry that
// is not an account id's shape (letters, digits, '_' and '-', 1 to 128 of them): then the WHOLE list admits nobody, so
// a mistyped list can never admit the wrong player. Parsed by the cockpit list's own parser (imported, not copied).
// Pure apart from the environment read; never throws. No client module may import it (list.test.js).

import { parseCockpitAllowlist } from '../callRecords/allowlist.js';

/** The environment variable that holds the invited players' account ids. Named here only; its value is never logged. */
export const INVITED_PLAYERS_ENV = 'INVITED_PLAYER_UIDS';

/** An account id's shape, as the list accepts it. */
const UID_SHAPE = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * Parse an invited list's value. Pure. Not a string, empty, or any entry not an account id's shape: nobody.
 * @param {unknown} raw
 * @returns {readonly string[]} frozen, in written order
 */
export function parseInvitedPlayers(raw) {
  const ids = parseCockpitAllowlist(raw);
  if (ids.length === 0 || !ids.every((id) => UID_SHAPE.test(id))) return Object.freeze([]);
  return ids;
}

/** The invited players, read from the environment NOW. Never throws: an unreadable environment admits nobody. */
export function readInvitedPlayers() {
  try {
    return parseInvitedPlayers(typeof process !== 'undefined' ? process.env?.[INVITED_PLAYERS_ENV] : undefined);
  } catch {
    return Object.freeze([]);
  }
}

/** Is this account on the invited list NOW? A uid that is not a non-empty string never is. Never throws. */
export function isInvitedPlayer(uid) {
  try {
    if (typeof uid !== 'string' || uid.length === 0) return false;
    return readInvitedPlayers().includes(uid);
  } catch {
    return false;
  }
}
