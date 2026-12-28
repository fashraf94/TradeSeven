// scripts/experiments/archetype-sentence-sitting/pack.mjs
//
// Beta task 6.1, session 2: THE PACK. One JSON file, outside the repository, ONE FAMILY A PACK. The runner reads `cases`
// and `stamps.versions` and nothing else of it. Pure: bytes in, lines and packets out. No file is opened here.
//
// A CASE holds these keys and no other:
//   caseId   one small letter and three figures, `a001`. No two alike. It is never printed to the screen: a case is
//            named there by its place in the file
//   times    how many times the case is called: a whole number from 1 to 9. The runner follows it and holds no split
//   family   `tf1` or `dv1`, and the same in every case of the file
//   row      the stored scan row of that stock, family and night, whole. Its night is the exam window's last night or
//            earlier
//   cover    for `dv1`: `{ funds, unknown }`. For `tf1`: null, or left out
//   plan     `{ followedDay, nextCheckDate }` and no other key
// An unknown key inside `stamps` is allowed. An unknown key in a case is not.
//
// AT THE LOAD, before any paid call, each case's packet is built once, free, by the sentence's own builder. A case that
// gets no packet is named by its place and a code. One such case, and nothing is spent.

import { createHash } from 'node:crypto';
import { EXAMINED_FAMILIES, ISO_DAY, hasText, isObject } from '../../../api/_utils/archetypeSentence/model.js';
import { packetOf } from '../../../api/_utils/archetypeSentence/packet.js';
import { EXAM_LAST_NIGHT } from './pins.mjs';

export const sha256Of = (bytes) => createHash('sha256').update(bytes).digest('hex');

export const CASE_KEYS = Object.freeze(['caseId', 'times', 'family', 'row', 'cover', 'plan']);
export const CASE_ID = /^[a-z]\d{3}$/;
export const TIMES_MAX = 9;
/** Why a case does not load: the loader's own codes. The packet builder's stand beside them (model.js REFUSALS). */
export const LOAD_REFUSALS = Object.freeze({
  notACase: 'case_is_no_object',
  key: 'case_holds_another_key',
  caseId: 'case_id_not_in_form',
  twice: 'case_id_twice',
  times: 'times_not_1_to_9',
  family: 'second_family',
  night: 'night_after_the_exam_window',
  practiceNight: 'night_inside_the_exam_window',
  versions: 'versions_not_the_stamps',
});

/**
 * The file's bytes against a pack's pin. A pin with a null in it is no pin: the pack is not pinned yet.
 * @returns {{ ok: true } | { ok: false, refused: 'not_pinned'|'bytes'|'sha256', found: object }}
 */
export function pinCheckOf(bytes, expected) {
  if (!isObject(expected) || !Number.isSafeInteger(expected.bytes) || !hasText(expected.sha256) || !Number.isSafeInteger(expected.calls)) return { ok: false, refused: 'not_pinned', found: {} };
  if (!(bytes instanceof Uint8Array) || bytes.length !== expected.bytes) return { ok: false, refused: 'bytes', found: { bytes: bytes instanceof Uint8Array ? bytes.length : null } };
  const hash = sha256Of(bytes);
  return hash === expected.sha256 ? { ok: true } : { ok: false, refused: 'sha256', found: { bytes: bytes.length, sha256: hash } };
}

/**
 * The two things the runner reads of a pack's file: `cases` and `stamps.versions`. Every other field is never looked at.
 * @returns {{ ok: true, cases: unknown[], stampVersions: object } | { ok: false, refused: 'json'|'cases'|'stamps' }}
 */
export function docOf(bytes) {
  let doc;
  try { doc = JSON.parse(Buffer.from(bytes).toString('utf8')); } catch { return { ok: false, refused: 'json' }; }
  if (!isObject(doc) || !Array.isArray(doc.cases) || doc.cases.length === 0) return { ok: false, refused: 'cases' };
  if (!isObject(doc.stamps) || !isObject(doc.stamps.versions) || Object.keys(doc.stamps.versions).length === 0) return { ok: false, refused: 'stamps' };
  return { ok: true, cases: doc.cases, stampVersions: doc.stamps.versions };
}

/** A value as one text whatever the order of its keys: what two sets of versions are compared by (the scan's is a map of maps). */
export const canonical = (v) => (Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : isObject(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}` : JSON.stringify(v) ?? 'undefined');
/** Two sets of versions, alike: the same keys with the same values at every depth, in any order. */
export const sameVersions = (a, b) => isObject(a) && isObject(b) && canonical(a) === canonical(b);
const placeOf = (k) => String(k + 1).padStart(3, '0');

/**
 * Every case, loaded: its packet built once by the sentence's own builder. Nothing is called and nothing is spent.
 * @param {unknown[]} cases
 * @param {object} [o]
 *   stampVersions  the pack's `stamps.versions`, or null where there are none (practice makes its own cases): every
 *                  case's own versions, as the builder hands them back, must be these
 *   window         `exam`: a case's night is the exam window's last night or earlier. `practice`: it is after it
 *   placeFrom      how many cases stand before these in the run: the first place is one more
 * @returns {{ lines: string[], loaded: object[], refused: { place: string, code: string }[], family: string|null }}
 *   `lines`   one line a case, by its place and never its id: `load 007  ok` or `load 007  REFUSED: <code>`
 *   `loaded`  for each case that loaded: `{ place, caseId, times, family, code, answer, packet, versions }`
 */
export function loadOf(cases, { stampVersions = null, window = 'exam', placeFrom = 0, lastNight = EXAM_LAST_NIGHT } = {}) {
  if (window !== 'exam' && window !== 'practice') throw new TypeError('archetype-sentence-sitting: a load is of the exam or of practice');
  const lines = [];
  const loaded = [];
  const refused = [];
  const seen = new Set();
  // the pack's family is the first case's: every other case must be of it
  const family = cases.map((c) => (isObject(c) ? c.family : null)).find((f) => EXAMINED_FAMILIES.includes(f)) ?? null;
  cases.forEach((c, k) => {
    const place = placeOf(placeFrom + k);
    const no = (code) => { refused.push({ place, code }); lines.push(`load ${place}  REFUSED: ${code}`); };
    if (!isObject(c)) return no(LOAD_REFUSALS.notACase);
    if (!Object.keys(c).every((key) => CASE_KEYS.includes(key))) return no(LOAD_REFUSALS.key);
    if (typeof c.caseId !== 'string' || !CASE_ID.test(c.caseId)) return no(LOAD_REFUSALS.caseId);
    if (seen.has(c.caseId)) return no(LOAD_REFUSALS.twice);
    seen.add(c.caseId);
    if (!Number.isSafeInteger(c.times) || c.times < 1 || c.times > TIMES_MAX) return no(LOAD_REFUSALS.times);
    const built = packetOf({ family: c.family, row: c.row, cover: c.cover ?? null, plan: c.plan });
    if (!built.ok) return no(built.refused);
    if (c.family !== family) return no(LOAD_REFUSALS.family);
    if (!ISO_DAY.test(c.row.session)) return no(LOAD_REFUSALS.night);
    if (window === 'exam' && c.row.session > lastNight) return no(LOAD_REFUSALS.night);
    if (window === 'practice' && c.row.session <= lastNight) return no(LOAD_REFUSALS.practiceNight);
    if (stampVersions !== null && !sameVersions(built.versions, stampVersions)) return no(LOAD_REFUSALS.versions);
    loaded.push(Object.freeze({ place, caseId: c.caseId, times: c.times, family: c.family, code: built.packet.read.code, answer: built.packet.read.answer, packet: built.packet, versions: built.versions }));
    lines.push(`load ${place}  ok`);
    return undefined;
  });
  return { lines, loaded, refused, family };
}

const bump = (o, k, cases, calls) => { o[k] = { cases: (o[k]?.cases ?? 0) + cases, calls: (o[k]?.calls ?? 0) + calls }; };
/** The loaded cases as counts: how many cases and calls in all, by line code, by code's answer, and by how many times a case is called. */
export function summaryOf(loaded) {
  const byCode = {};
  const byAnswer = {};
  const byTimes = {};
  for (const c of loaded) { bump(byCode, c.code, 1, c.times); bump(byAnswer, c.answer, 1, c.times); bump(byTimes, String(c.times), 1, c.times); }
  return { cases: loaded.length, calls: loaded.reduce((s, c) => s + c.times, 0), byCode, byAnswer, byTimes };
}

/** The versions the loaded cases were built on, when they are all alike: the builder's own answer. Null when there is none or they differ. */
export function versionsOfLoaded(loaded) {
  if (loaded.length === 0) return null;
  const first = loaded[0].versions;
  return loaded.every((c) => sameVersions(c.versions, first)) ? first : null;
}

/**
 * A CASE'S FIRST CALL is the one whose repeat number is 1: its id ends in .1 (Astra's numbers, 27 Dec 2026). P2 is read
 * on first calls only; every other call of the case is a repeat, and serves the wording count alone.
 */
export const isFirstCall = (call) => call.repeat === 1;

/** Every call a list of loaded cases asks for, in the file's order: a case's repeats one after the other. The id is `a017.3`. */
export function callsOf(loaded) {
  return loaded.flatMap((c) => Array.from({ length: c.times }, (_, k) => Object.freeze({ call: `${c.caseId}.${k + 1}`, caseId: c.caseId, repeat: k + 1, place: c.place, family: c.family, code: c.code, packet: c.packet, versions: c.versions })));
}
