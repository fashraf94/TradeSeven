// src/components/CommandCenter/hub/connectionsCopy.js
//
// Connections — EVERY WORD ITS SCREENS SAY, in one table: the founder's fifteen lines, approved as written on Dec 30, 2026, without the first, the
// tab's own name, which stands with the hub's other names (hub/hubCopy.js CONNECTIONS_TAB_NAME), because the row of sections is drawn before this
// loads; and the names of the first screen's groups.
//   - `kinds` names those groups. The founder approved the first four on Jan 1, 2027. "Everyday life" is NOT APPROVED, and its group never shows until
//     it is (connectionsModel.js KINDS `isApproved`). On a phone an arrow is called by the group it leads to, here as under the map.
//   - `spoken` is for a screen reader alone, and its two are NOT APPROVED yet: the name of the way above the map, and what a tick says.
//   - A count, a place's name and the companies' names are handed in and never written here. A place's name begins with a small letter inside a sentence.
//   - The places' names, their texts for the direction box, the sentences, their sources and the companies' short lines are the data file's.
// Pinned to the letter by hub/connectionsCopy.test.js.

/** A place's name inside a sentence: "11 things are tied to chips." */
const inside = (name) => `${name.charAt(0).toLowerCase()}${name.slice(1)}`;

export const CONNECTIONS_COPY = /* @__PURE__ */ Object.freeze({
  start: Object.freeze({ title: 'Pick a place to start', lead: 'See what is tied to it, one step at a time.' }),
  kinds: Object.freeze({ computers: 'Computers', chipmaking: 'Making chips', power: 'Power and building', materials: 'Raw materials', everyday: 'Everyday life' }),
  allPlaces: 'All places',
  /** Over each group of the map, and over a stop's name in the box. */
  groups: Object.freeze({ needs: 'What this needs', boughtBy: 'Who buys this', goesWith: 'What goes with this' }),
  tied: (n, name) => (n === 1 ? `One thing is tied to ${inside(name)}. Tap it to see how.` : `${n} things are tied to ${inside(name)}. Tap one to see how.`),
  companies: Object.freeze({
    smaller: 'Smaller companies first',
    bigNames: (names) => `Big names: ${names.join(', ')}`,
    onlyBig: 'Only big names here',
  }),
  around: (n) => `See the ${n} things around it`,
  direction: 'Make it my direction',
  back: (name) => `Back to ${inside(name)}`,
  spoken: Object.freeze({ way: 'Your walk so far', seen: 'seen' }),
});
