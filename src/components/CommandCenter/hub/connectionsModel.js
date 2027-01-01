// src/components/CommandCenter/hub/connectionsModel.js
//
// Connections — WHAT A PLACE HAS AROUND IT, AND THE PLAYER'S WALK, pure (the plan thread's pages of Dec 30, 2026 and Jan 1, 2027). `places` is the
// data file's list, in its own order; a walk is `{ way, open, group, seen }`.
//   - A PLACE'S ROWS are the rows on its own map, over its three groups together. ONE function gives them (`rowsOf`), and everything that counts
//     or draws counts through it: which places a player can start from, "11 things are tied to chips", "See the 6 things around it", the map.
//   - A PLACE WITH NO ROW SHOWS NOWHERE: it is no place to start from, and no stop on another place's map. Nor does one whose rows all lead to such
//     places: its own map would be empty.
//   - "ALL PLACES" holds the places with three rows or more. One with fewer is still a stop, and shows what it has.
//   - THE WALK is the way so far, its last place the one in the middle; the stop that is open; the group a phone shows; and the places that have
//     been in the middle, which carry a tick. A place already on the way is gone back to, and the later ones fall away. "All places" ends the way
//     and keeps the ticks. Nothing of it is stored or sent: the tab is handed the ref that holds it.
// Reads only its arguments. No clock, no I/O.

import { formatHubMarketDate } from './activityDates';

/** The day of a source's page, with its year: "May 6, 2026". */
export const pageDayOf = (day) => `${formatHubMarketDate(day).slice(4)}, ${day.slice(0, 4)}`;

/** A place's three groups, by the file's own names for them, in the order a phone goes through them. */
export const GROUPS = /* @__PURE__ */ Object.freeze(['needs', 'boughtBy', 'goesWith']);

/** How many rows a place has on its own map, at least, to be shown under "All places". */
export const ROWS_TO_START = 3;

/** With fewer things than this around it, a stop is not walked to: the one thing there is where the player came from. */
export const THINGS_TO_WALK = 2;

export const placeOf = (places, id) => places.find((place) => place.id === id) ?? null;

/** The places that show, by their ids: each has a row that leads to another of them. */
function shownIn(places) {
  let shown = new Set(places.map((place) => place.id));
  for (;;) {
    const still = places.filter((place) => shown.has(place.id) && GROUPS.some((group) => place[group].some((row) => shown.has(row.to))));
    if (still.length === shown.size) return shown;
    shown = new Set(still.map((place) => place.id));
  }
}

/** A place's rows, in the file's order, each with its group. One that leads to a place that shows nowhere is left out. */
export function rowsOf(places, id) {
  const place = placeOf(places, id);
  if (place === null) return [];
  const shown = shownIn(places);
  return GROUPS.flatMap((group) => place[group].filter((row) => shown.has(row.to)).map((row) => ({ ...row, group })));
}

/** The places a player can start from, in the file's order. */
export const startsOf = (places) => places.filter((place) => rowsOf(places, place.id).length >= ROWS_TO_START);

/** The groups that have a row, in their order. */
export const groupsIn = (rows) => GROUPS.filter((group) => rows.some((row) => row.group === group));

// ── the walk ────────────────────────────────────────────────────────────────

/** Nothing picked yet. */
export const AT_FIRST = /* @__PURE__ */ Object.freeze({ way: [], open: null, group: null, seen: [] });

/** The place in the middle, or null with nothing picked. */
export const middleOf = (walk) => walk.way.at(-1) ?? null;

/** To a place: a new one is added to the way, one already on it is gone back to. */
export function walkTo(walk, id) {
  const at = walk.way.indexOf(id);
  return {
    way: at < 0 ? [...walk.way, id] : walk.way.slice(0, at + 1),
    open: null,
    group: null,
    seen: walk.seen.includes(id) ? walk.seen : [...walk.seen, id],
  };
}

/** A stop pressed: it opens; the one that is open closes. Its group is the one a phone shows once it is closed. */
export const press = (walk, row) => ({ ...walk, open: walk.open === row.to ? null : row.to, group: row.group });

export const close = (walk) => ({ ...walk, open: null });

/** The group a phone goes on to. */
export const turnTo = (walk, group) => ({ ...walk, group });

/** "All places": the way ends, the ticks stay. */
export const endWay = (walk) => ({ ...AT_FIRST, seen: walk.seen });

/** The stop that is open, as its row, or null. */
export const openRowOf = (walk, rows) => rows.find((row) => row.to === walk.open) ?? null;

/** The group a phone shows: the one asked for while it has a row, else the first that has one. Null for a place with none. */
export function shownGroupOf(walk, rows) {
  const groups = groupsIn(rows);
  return groups.includes(walk.group) ? walk.group : groups[0] ?? null;
}
