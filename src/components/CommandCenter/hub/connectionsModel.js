// src/components/CommandCenter/hub/connectionsModel.js
//
// Connections — WHAT A PLACE HAS AROUND IT, THE GROUPS OF THE FIRST SCREEN, AND THE PLAYER'S WALK, pure (the plan thread's pages of Dec 30, 2026 and
// Jan 1, 2027). `places` is the data file's list, in its own order; a walk is `{ way, open, group, seen, kind }`.
//   - A PLACE'S ROWS are the rows on its own map, over its three groups together. ONE function gives them (`rowsOf`), and everything that counts
//     or draws counts through it: which places a player can start from, "11 things are tied to chips", "See the 6 things around it", the map.
//   - A PLACE WITH NO ROW SHOWS NOWHERE: it is no place to start from, and no stop on another place's map. Nor does one whose rows all lead to such
//     places: its own map would be empty.
//   - A PLACE TO START FROM has three rows or more. One with fewer is still a stop, and shows what it has.
//   - THE FIRST SCREEN shows those places by groups, one group at a time (`KINDS`). Which place is in which group, and in what order, is the founder's
//     page; which of them show is the file's rows' to say (`kindsOf`). A group whose name is not approved never shows.
//   - THE WALK is the way so far, its last place the one in the middle; the stop that is open; the group of stops a phone shows; the places that have
//     been in the middle, which carry a tick; and the group of the first screen that was open when it began (`kind`). A place already on the way is
//     gone back to, and the later ones fall away. "All places" ends the way, keeps the ticks and opens that group again. Nothing of it is stored or
//     sent: the tab is handed the ref that holds it.
// Reads only its arguments. No clock, no I/O.

import { formatHubMarketDate } from './activityDates';

/** The day of a source's page, with its year: "May 6, 2026". */
export const pageDayOf = (day) => `${formatHubMarketDate(day).slice(4)}, ${day.slice(0, 4)}`;

/** A place's three groups, by the file's own names for them, in the order a phone goes through them. */
export const GROUPS = /* @__PURE__ */ Object.freeze(['needs', 'boughtBy', 'goesWith']);

/** How many rows a place has on its own map, at least, to be one to start from. */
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

// ── the first screen's groups ───────────────────────────────────────────────

/**
 * The groups, in the order they show, each with its places in theirs (the page the founder approved on Jan 1, 2027). Every place of the file is in
 * exactly one. `isApproved`: the founder has said yes to the group's name (connectionsCopy.js `kinds`), and that yes alone sets it. Without it the
 * group never shows, whatever the file holds.
 */
export const KINDS = /* @__PURE__ */ Object.freeze([
  Object.freeze({ id: 'computers', isApproved: true, places: Object.freeze(['chips', 'memory', 'data-centers', 'phones', 'fast-links', 'cooling', 'business-software']) }),
  Object.freeze({ id: 'chipmaking', isApproved: true, places: Object.freeze(['chip-factories', 'chip-making-machines', 'machine-parts', 'testing-and-packaging', 'design-software', 'factory-robots']) }),
  Object.freeze({ id: 'power', isApproved: true, places: Object.freeze(['power-plants', 'power-lines', 'grid-equipment', 'building-crews', 'heavy-machines']) }),
  Object.freeze({ id: 'materials', isApproved: true, places: Object.freeze(['copper', 'natural-gas', 'water', 'materials-and-gases', 'nuclear-fuel', 'pipelines']) }),
  Object.freeze({ id: 'everyday', isApproved: false, places: Object.freeze(['cars', 'homes', 'hospitals', 'home-internet']) }),
]);

/** How many places a group shows, at most. */
export const MOST_OF_A_KIND = 6;

/** The groups that show, each `{ id, places }`, its places those a player can start from. One that has none does not show. */
export function kindsOf(places, kinds = KINDS) {
  const starts = startsOf(places);
  return kinds
    .filter(({ isApproved }) => isApproved === true)
    .map(({ id, places: ids }) => ({ id, places: ids.map((its) => placeOf(starts, its)).filter((place) => place !== null).slice(0, MOST_OF_A_KIND) }))
    .filter((kind) => kind.places.length > 0);
}

// ── the walk ────────────────────────────────────────────────────────────────

/** Nothing picked yet. */
export const AT_FIRST = /* @__PURE__ */ Object.freeze({ way: [], open: null, group: null, seen: [], kind: null });

/** The place in the middle, or null with nothing picked. */
export const middleOf = (walk) => walk.way.at(-1) ?? null;

/** To a place: a new one is added to the way, one already on it is gone back to. */
export function walkTo(walk, id) {
  const at = walk.way.indexOf(id);
  return {
    ...walk,
    way: at < 0 ? [...walk.way, id] : walk.way.slice(0, at + 1),
    open: null,
    group: null,
    seen: walk.seen.includes(id) ? walk.seen : [...walk.seen, id],
  };
}

/** A stop pressed: it opens; the one that is open closes. Its group is the one a phone shows once it is closed. */
export const press = (walk, row) => ({ ...walk, open: walk.open === row.to ? null : row.to, group: row.group });

export const close = (walk) => ({ ...walk, open: null });

/** The group of stops a phone goes on to. */
export const turnTo = (walk, group) => ({ ...walk, group });

/** Another group of the first screen. */
export const toKind = (walk, kind) => ({ ...walk, kind });

/** "All places": the way ends; the ticks stay, and so does the group that was open when it began. */
export const endWay = (walk) => ({ ...AT_FIRST, seen: walk.seen, kind: walk.kind });

/** The stop that is open, as its row, or null. */
export const openRowOf = (walk, rows) => rows.find((row) => row.to === walk.open) ?? null;

/** The group of stops a phone shows: the one asked for while it has a row, else the first that has one. Null for a place with none. */
export function shownGroupOf(walk, rows) {
  const groups = groupsIn(rows);
  return groups.includes(walk.group) ? walk.group : groups[0] ?? null;
}

/** The group the first screen shows, of those that show (`kindsOf`): the one asked for, else the first. Null where there is none at all. */
export const shownKindOf = (walk, kinds) => kinds.find(({ id }) => id === walk.kind) ?? kinds[0] ?? null;
