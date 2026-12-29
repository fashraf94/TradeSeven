// api/_utils/archetypeSentence/source.js
//
// Beta task 6.1, session 1 — THE ONE DOOR TO WHAT THIS FOLDER'S PURE FILES USE from outside it (the way the read's and the
// picture's source.js are), so each other task's import guard names this one file for them. All of it is called as it is:
// nothing is copied and nothing there is changed.
//
// Only constants and pure functions pass through: no reader that takes a database, no store, no run, no model's
// transport. NOTHING OF THE FACT SHEET AND NOTHING OF THE PLAN CHECK passes (the plan thread's change of 27 Dec 2026:
// packet /2 holds the read and the plan's own dates, and no sheet value can reach its builder).

// the archetype's read (task 6.5): the families it has a mapping for, the read of one stored row, its answers, its fixed
// lines with each placeholder's format, its rules for reading one number off a row (a price, and volume's two), and its
// own formats for a price and a day
export { FAMILIES as READ_FAMILIES, VOLUME_FLOOR, reading, volumeMultiple } from '../archetypeRead/families.js';
export { ANSWERS } from '../archetypeRead/model.js';
export { PLACEHOLDER_FORMATS, READ_LINES } from '../archetypeRead/lines.js';
export { filled, readOf, valueOf } from '../archetypeRead/read.js';
export { dayText, priceText, unitsOf } from '../archetypeRead/format.js';

// the plan page's picture (pilot build S3): its three formats the read does not write. A move with a sign, a distance as a
// percent of a price, and the target's distance over the stop's. The page's own functions, so a number here is
// written exactly as the page writes it
export { percentText, ratioOf, sizeText } from '../planPicture/format.js';

// the calendar of record: is a date a market session. Pure data; no clock is asked
export { getSessionForDate } from '../../../src/utils/marketCalendar.js';
