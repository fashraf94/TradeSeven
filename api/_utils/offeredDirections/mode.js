// api/_utils/offeredDirections/mode.js
//
// Pilot build S2 — THE SWITCH for offered directions. Off: reader.js answers `off` before it looks at what it was
// handed, so no database is touched, nothing is read and nothing is written. Any value but 'on' is off. A person turns
// it on, in a change of its own; mode.test.js holds the shipped value.
//
// It is here and not in src/config/ because only the server reads it: the screen learns it from the route's answer.

export const OFFERED_DIRECTIONS_MODE = 'off';

/** Any value but 'on' is off, a misspelt one included. */
export const isOn = (mode) => mode === 'on';

/** Are offered directions on? The route asks this before it answers a start by an offer's id. */
export const offeredDirectionsIsOn = () => isOn(OFFERED_DIRECTIONS_MODE);
