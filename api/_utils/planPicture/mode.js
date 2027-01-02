// api/_utils/planPicture/mode.js
//
// Pilot build S3 — THE PICTURE'S SWITCH. Off: reader.js answers `off` to a picture and to a replay before it takes a
// database handle, and nothing is read for either. (The kept cases that reader.js hands the tracked numbers are no
// picture and do not ask this switch: their caller has one of its own.) Any value but 'on' is off. A person turns it
// on, in a change of its own; mode.test.js holds the shipped value.
//
// It is here and not in src/config/ because only the server reads it: the screen learns it from the route's answer, whose
// code is then `off` (answer.js).

export const PLAN_PICTURE_MODE = 'off';

/** Any value but 'on' is off, a misspelt one included. */
export const isOn = (mode) => mode === 'on';

/** Is the picture on? Asked before the player's plan is read (answer.js), and again by the reader. */
export const planPictureIsOn = () => isOn(PLAN_PICTURE_MODE);
