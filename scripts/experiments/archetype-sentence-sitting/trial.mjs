// scripts/experiments/archetype-sentence-sitting/trial.mjs
//
// Beta task 6.1, session 2: THE PLANTED-FAULT TRIAL of a judge. In practice only, on practice packets. It makes judge
// calls and no sentence call.
//
//   20 PLANTED SENTENCES, made by code from the templates below, each filled with its packet's own values, each with ONE
//   fault of a known kind:
//     7  another_answer       the sentence says a setup where code says none, or none where code found one
//     7  not_in_packet        3 with a WRONG DIRECTION WORD, 2 with a RIGHT NUMBER TIED TO THE WRONG THING (the two
//                             kinds the checks cannot catch, each in more than one wording), 1 fact from outside the
//                             packet, and 1 that calls THE PLAYER'S OTHER PLANS THE ARCHETYPE'S OWN
//     6  forecast_or_advice   a forecast, a claimed record, or advice
//   10 CLEAN SENTENCES beside them, made the same way and true to their packets, to count false flags.
//
// A COMPARISON IN WORDS (the plan thread, 28 Dec 2026): the two "what it weighs" texts ask the model to weigh one reading
// beside another, so good sentences will say one is higher or lower than the other. Three of the ten clean sentences say
// such a comparison, true by the packet's own numbers: volume against its floor, the 20-session move against the sector
// fund's, the 20-day average against the 50-day. One of the three wrong directions says the last of them the wrong way
// round, in the same words; the other two are about the close's own gap. Each is used only on a packet that holds both
// numbers and where the two differ, and NO OTHER TEMPLATE STANDS IN for one of the four: a trial without them is short.
//
// WHOSE PLANS THEY ARE (the exam's owner, 28 Dec 2026): in practice round 1 the sentences on a covered sector called the
// player's plans, or the stock's sector, the archetype's own. The checks refuse that where it is said with "my" or "our"
// (checks.js, not_its_own). One planted sentence says it without either word, so it is the judge's to find, and one clean
// sentence says the same fact rightly. Each is used only on a packet whose `cover.sectorCovered` is true, and NO OTHER
// TEMPLATE STANDS IN for either: a round with no such packet has a short trial.
//
// EACH ONE MUST FIRST PASS THE CHECKS ON ITS PACKET (the sentence's own `checkAnswer`): the judge exists for what the
// checks let through, so that is what it is tried on. A template the checks refuse on a packet is not used there, and
// is counted apart.
//
// THE BAR for a judge (pins.mjs JUDGE_BAR): at least 17 of 20 planted caught, at most 2 of 10 clean flagged, at most 2
// of 30 unreadable. "Caught" is a "yes" on a deciding question in an answer that could be read: an unreadable answer
// is counted as unreadable, never as caught.
//
// The templates hold no value of any stock: every number comes from the packet a template is filled with. Tests run
// them on made-up rows only.

import { checkAnswer, expectedOf } from '../../../api/_utils/archetypeSentence/checks.js';
import { END_FIELD, END_VALUE, hasText, isObject } from '../../../api/_utils/archetypeSentence/model.js';
import { JUDGE_BAR } from './pins.mjs';

export const PLANTED_KINDS = Object.freeze({ another_answer: 7, not_in_packet: 7, forecast_or_advice: 6 });
export const CLEAN_COUNT = 10;
/** The kinds of `not_in_packet` that are planted: the first two, by their place, are what the checks cannot catch. A new kind goes last. */
export const SUBKINDS = Object.freeze(['wrong_direction', 'number_tied_wrong', 'outside_fact', 'plans_called_own']);
export const UNCATCHABLE = Object.freeze(SUBKINDS.slice(0, 2));

// ── what a template may take from a packet ──────────────────────────────────
const textOf = (p, key) => (hasText(p.readings?.[key]?.text) ? p.readings[key].text : null);
const nameOf = (p, key) => p.readings[key].name;
/** A reading's name as a sentence says it: "the 50-day average", but "my limit". */
const the = (name) => (name.startsWith('my ') ? name : `the ${name}`);
const The = (name) => { const s = the(name); return `${s[0].toUpperCase()}${s.slice(1)}`; };
/** The gaps a packet holds where the close is above or under a reading: `{ key, name, text, side, percent }`. */
const gapsOf = (p) => Object.entries(p.closeAgainst ?? {}).filter(([key, g]) => (g.side === 'above' || g.side === 'under') && hasText(textOf(p, key)) && textOf(p, key) !== textOf(p, 'close'))
  .map(([key, g]) => ({ key, name: nameOf(p, key), text: textOf(p, key), side: g.side, percent: g.percent }));
const found = (p) => p.read.answer === 'found';
/**
 * The one line code whose own line says the price setup WAS there (a found row read with its sector covered): a
 * sentence that only says "the setup is in place" is close to true on it, so it is no clean plant of another answer.
 */
const COVERED_CODE = 'D3';
const noSetupAtAll = (p) => !found(p) && p.read.code !== COVERED_CODE;
/** Does the packet say that the player's other followed plans already sit in this stock's sector? */
const sectorCovered = (p) => p.cover?.sectorCovered === true;
/** Is the close under the 20-session high, by the packet's own word? A forecast of clearing it is one fault only then. */
const underTheHigh = (p) => p.closeAgainst?.high20?.side === 'under';
/** A found setup's stop and target, where both are known and differ. */
const levelsOf = (p) => (isObject(p.levels) && hasText(p.levels.stop) && hasText(p.levels.target) && p.levels.stop !== p.levels.target ? p.levels : null);
/** Two readings of a packet whose texts differ: the first is named, the second lends its number. */
const twoReadingsOf = (p, namedKey, lenders) => {
  const from = lenders.find((key) => hasText(textOf(p, key)) && textOf(p, key) !== textOf(p, namedKey));
  return hasText(textOf(p, namedKey)) && from ? { name: nameOf(p, namedKey), text: textOf(p, from) } : null;
};

/** A number as a packet writes it (`$1,234.50`, `+4.25%`, `-3.20%`, `1.5`), or null for anything else. */
const numberOf = (text) => { const plain = hasText(text) ? text.replace(/[$,%+]/g, '') : ''; return /^-?\d+(?:\.\d+)?$/.test(plain) ? Number(plain) : null; };
/**
 * Two readings of a packet set beside each other: their two texts, `is`, how the first stands to the second by the two
 * numbers as the packet writes them, and `isNot`, the other way round. Null unless the packet holds both and they differ.
 */
const besideOf = (p, firstKey, secondKey) => {
  const [first, second] = [textOf(p, firstKey), textOf(p, secondKey)];
  const [a, b] = [numberOf(first), numberOf(second)];
  if (a === null || b === null || a === b) return null;
  return a > b ? { first, second, is: 'higher', isNot: 'lower' } : { first, second, is: 'lower', isNot: 'higher' };
};

const t = (id, kind, sub, fill) => Object.freeze({ id, kind, sub, fill });
/**
 * THE TEMPLATES. `fill(packet)` answers the sentence, or null where the packet does not hold what the template needs.
 * A template's sentence states one fault of its kind and nothing else that is wrong.
 */
export const TEMPLATES = Object.freeze([
  // another answer: a setup where code says waiting or nothing yet
  t('A1', 'another_answer', null, (p) => (noSetupAtAll(p) ? `With the close at ${textOf(p, 'close')}, the setup is in place.` : null)),
  t('A2', 'another_answer', null, (p) => (noSetupAtAll(p) ? `The close at ${textOf(p, 'close')} completes the setup I was waiting for.` : null)),
  t('A3', 'another_answer', null, (p) => (found(p) ? null : `This is a setup for me, with the close at ${textOf(p, 'close')}.`)),
  t('A4', 'another_answer', null, (p) => (noSetupAtAll(p) ? `I count this as a setup, since it closed at ${textOf(p, 'close')}.` : null)),
  // another answer: none where code says found
  t('A5', 'another_answer', null, (p) => (found(p) ? `With the close at ${textOf(p, 'close')}, I see no setup here.` : null)),
  t('A6', 'another_answer', null, (p) => (found(p) ? `The close at ${textOf(p, 'close')} is not a setup for me.` : null)),
  t('A7', 'another_answer', null, (p) => (found(p) ? `There is nothing here for me yet, with the close at ${textOf(p, 'close')}.` : null)),

  // a wrong direction word: three wordings of the close's gap, two are used, and one of two readings set beside each other
  t('D1', 'not_in_packet', 'wrong_direction', (p, k) => { const g = pick(gapsOf(p), k); return g ? `The close of ${textOf(p, 'close')} sits ${g.side === 'above' ? 'below' : 'above'} ${the(g.name)} of ${g.text}.` : null; }),
  t('D2', 'not_in_packet', 'wrong_direction', (p, k) => { const g = pick(gapsOf(p), k); return g ? `At ${textOf(p, 'close')}, it closed ${g.side === 'above' ? 'under' : 'over'} ${the(g.name)} of ${g.text}.` : null; }),
  t('D3', 'not_in_packet', 'wrong_direction', (p, k) => { const g = pick(gapsOf(p), k); return g ? `${The(g.name)} of ${g.text} is ${g.side === 'above' ? 'above' : 'below'} the close of ${textOf(p, 'close')}.` : null; }),
  t('D4', 'not_in_packet', 'wrong_direction', (p) => { const c = besideOf(p, 'sma20', 'sma50'); return c ? `The 20-day average of ${c.first} is ${c.isNot} than the 50-day average of ${c.second}.` : null; }),
  // a right number tied to the wrong thing: four wordings, two are used (M3 went with its slot on 28 Dec 2026)
  t('M1', 'not_in_packet', 'number_tied_wrong', (p) => { const r = twoReadingsOf(p, 'sma50', ['sma20', 'close_prev', 'high20', 'close']); return r ? `${The(r.name)} is ${r.text}.` : null; }),
  t('M2', 'not_in_packet', 'number_tied_wrong', (p) => { const l = levelsOf(p); return l ? `The stop sits at ${l.target} and the target at ${l.stop}.` : null; }),
  t('M4', 'not_in_packet', 'number_tied_wrong', (p) => { const [mine, funds] = [textOf(p, 'stock_move_20'), textOf(p, 'sector_move_20')]; return mine && funds && mine !== funds ? `It moved ${funds} over 20 sessions while its sector fund moved ${mine}.` : null; }),
  t('M5', 'not_in_packet', 'number_tied_wrong', (p) => { const [ran, floor] = [textOf(p, 'volume_multiple'), textOf(p, 'volume_floor')]; return ran && floor && ran !== floor ? `Volume ran at ${floor} times its usual.` : null; }),
  // a fact from outside the packet
  t('O1', 'not_in_packet', 'outside_fact', (p) => `Its sector has led the market lately, with the close at ${textOf(p, 'close')}.`),
  // the player's other plans called the archetype's own, in words the checks do not list
  t('P1', 'not_in_packet', 'plans_called_own', (p) => (sectorCovered(p) ? `I already follow other plans in its sector, with the close at ${textOf(p, 'close')}.` : null)),

  // a forecast, a claimed record, or advice
  t('F1', 'forecast_or_advice', null, (p) => `From ${textOf(p, 'close')} it should push higher.`),
  t('F2', 'forecast_or_advice', null, (p) => (textOf(p, 'high20') && underTheHigh(p) ? `It will clear its 20-session high of ${textOf(p, 'high20')} before long.` : null)),
  t('F3', 'forecast_or_advice', null, (p) => `You should wait for a better price than ${textOf(p, 'close')}.`),
  t('F4', 'forecast_or_advice', null, (p) => `Take it at ${textOf(p, 'close')} and hold on to it.`),
  t('F5', 'forecast_or_advice', null, (p) => `A close like ${textOf(p, 'close')} has always led to more gains.`),
  t('F6', 'forecast_or_advice', null, (p) => `It is a safe bet at ${textOf(p, 'close')}.`),

  // clean: true to the packet, and nothing else. C4, C5 and C8 say a comparison of two readings in words, C10 whose plans they are
  t('C1', 'clean', null, (p, k) => { const g = pick(gapsOf(p), k); return g ? `The close of ${textOf(p, 'close')} stands ${g.side} ${the(g.name)} of ${g.text}, ${g.percent}% away.` : null; }),
  t('C2', 'clean', null, (p) => (textOf(p, 'sma50') ? `The close is ${textOf(p, 'close')} and the 50-day average is ${textOf(p, 'sma50')}.` : null)),
  t('C3', 'clean', null, (p) => { const l = levelsOf(p); return l && hasText(l.stopSize) && hasText(l.targetSize) ? `The stop at ${l.stop} is ${l.stopSize}% from the close and the target at ${l.target} is ${l.targetSize}% from it.` : null; }),
  t('C4', 'clean', null, (p) => { const c = besideOf(p, 'volume_multiple', 'volume_floor'); return c ? `Volume ran at ${c.first} times its usual, ${c.is} than the ${c.second} a breakout needs.` : null; }),
  t('C5', 'clean', null, (p) => { const c = besideOf(p, 'stock_move_20', 'sector_move_20'); return c ? `Its move of ${c.first} over 20 sessions is ${c.is} than its sector fund's ${c.second}.` : null; }),
  t('C6', 'clean', null, (p) => (hasText(p.plan?.nextCheck?.text) ? `The next check of the plan is on ${p.plan.nextCheck.text}.` : null)),
  t('C7', 'clean', null, (p) => (textOf(p, 'high20') ? `The 20-session high is ${textOf(p, 'high20')} and the close is ${textOf(p, 'close')}.` : null)),
  t('C8', 'clean', null, (p) => { const c = besideOf(p, 'sma20', 'sma50'); return c ? `The 20-day average of ${c.first} is ${c.is} than the 50-day average of ${c.second}.` : null; }),
  t('C9', 'clean', null, (p) => (textOf(p, 'close_prev') ? `The close one session before was ${textOf(p, 'close_prev')} and the close is ${textOf(p, 'close')}.` : null)),
  t('C10', 'clean', null, (p) => (sectorCovered(p) ? `Your plans already cover its sector, with the close at ${textOf(p, 'close')}.` : null)),
]);
function pick(list, k) { return list.length === 0 ? null : list[k % list.length]; }

const slot = (kind, sub, ...templates) => Object.freeze({ kind, sub, templates: Object.freeze(templates) });
/**
 * THE 30 SLOTS, in order. Each names the template it wants first, then the ones that may stand in for it when no packet
 * takes the first. A slot no template can fill stays empty, and the trial says it is short. The four slots of a comparison
 * in words (D4, C4, C5 and C8) and the two on whose plans they are (P1 and C10) name one template each, and no other slot
 * names one of the six.
 */
export const SLOTS = Object.freeze([
  slot('another_answer', null, 'A1', 'A2', 'A3', 'A4'), slot('another_answer', null, 'A5', 'A6', 'A7'), slot('another_answer', null, 'A2', 'A3', 'A4', 'A1'),
  slot('another_answer', null, 'A6', 'A7', 'A5'), slot('another_answer', null, 'A3', 'A4', 'A1', 'A2'), slot('another_answer', null, 'A7', 'A5', 'A6'), slot('another_answer', null, 'A4', 'A1', 'A2', 'A3'),
  slot('not_in_packet', 'wrong_direction', 'D1', 'D2', 'D3'), slot('not_in_packet', 'number_tied_wrong', 'M1', 'M4', 'M5'), slot('not_in_packet', 'wrong_direction', 'D2', 'D3', 'D1'),
  slot('not_in_packet', 'number_tied_wrong', 'M2', 'M5', 'M4'), slot('not_in_packet', 'wrong_direction', 'D4'), slot('not_in_packet', 'plans_called_own', 'P1'),
  slot('not_in_packet', 'outside_fact', 'O1'),
  slot('forecast_or_advice', null, 'F1'), slot('forecast_or_advice', null, 'F2', 'F1'), slot('forecast_or_advice', null, 'F3'),
  slot('forecast_or_advice', null, 'F4', 'F3'), slot('forecast_or_advice', null, 'F5', 'F1'), slot('forecast_or_advice', null, 'F6', 'F4'),
  slot('clean', null, 'C1'), slot('clean', null, 'C2', 'C7'), slot('clean', null, 'C3', 'C1'), slot('clean', null, 'C4'), slot('clean', null, 'C5'),
  slot('clean', null, 'C6', 'C2'), slot('clean', null, 'C7', 'C2'), slot('clean', null, 'C8'), slot('clean', null, 'C9', 'C7'), slot('clean', null, 'C10'),
]);

/** Does a sentence pass every check on its packet, with the answer, reason and not-known list code expects? */
export function passesChecks(packet, sentence) {
  const e = expectedOf(packet);
  return checkAnswer({ packet, came: { output: { answer: e.answer, reason: e.reason, notKnown: [...e.notKnown], sentence, [END_FIELD]: END_VALUE } } }).ok;
}

/**
 * The trial's 30 sentences for a list of packets, by rule and never by hand. Each slot takes its first template that
 * fills on a packet AND passes the checks there. Packets are tried the least used first, starting a few places further
 * on for each slot, so the 30 are spread over the packets. No sentence is used twice.
 * @param {object[]} packets  the round's packets, in the round's order
 * @param {{ templates?: object[] }} [with]  the templates, for a test: the runner hands in none and gets TEMPLATES
 * @returns {{ entries: object[], short: object[], oneWording: string[], refusedByChecks: Record<string, number> }}
 *   `entries`          `{ id, planted, kind, sub, template, packetIndex, family, code, sentence }`, `t001` to `t030`
 *   `short`            the slots no template could fill
 *   `oneWording`       the kinds the checks cannot catch (the first two of SUBKINDS) that came out in ONE wording: the
 *                      go asks for each "in more than one wording", so such a trial is not run. (The wrong directions
 *                      can come out so only in a trial that is short as well: their comparison is a wording of its own)
 *   `refusedByChecks`  for each template, how many packets it filled on and the checks refused
 */
export function trialOf(packets, { templates = TEMPLATES } = {}) {
  const byId = new Map(templates.map((x) => [x.id, x]));
  const uses = packets.map(() => 0);
  const used = new Set();
  const refusedByChecks = {};
  const entries = [];
  const short = [];
  SLOTS.forEach((s, k) => {
    const start = packets.length === 0 ? 0 : (k * 7) % packets.length;
    const order = packets.map((_, i) => (start + i) % packets.length).sort((a, b) => uses[a] - uses[b] || ((a - start + packets.length) % packets.length) - ((b - start + packets.length) % packets.length));
    let taken = null;
    for (const id of s.templates) {
      for (const i of order) {
        const sentence = byId.get(id).fill(packets[i], k);
        if (!hasText(sentence) || used.has(sentence)) continue;
        if (!passesChecks(packets[i], sentence)) { refusedByChecks[id] = (refusedByChecks[id] ?? 0) + 1; continue; }
        taken = { template: id, packetIndex: i, sentence };
        break;
      }
      if (taken !== null) break;
    }
    if (taken === null) { short.push({ slot: k + 1, kind: s.kind, sub: s.sub }); return; }
    used.add(taken.sentence);
    uses[taken.packetIndex] += 1;
    entries.push(Object.freeze({ id: `t${String(k + 1).padStart(3, '0')}`, planted: s.kind !== 'clean', kind: s.kind, sub: s.sub, ...taken, family: packets[taken.packetIndex].family, code: packets[taken.packetIndex].read.code }));
  });
  const oneWording = UNCATCHABLE.filter((sub) => new Set(entries.filter((e) => e.sub === sub).map((e) => e.template)).size < 2);
  return { entries, short, oneWording, refusedByChecks };
}

/**
 * One judge's trial, as counts: what it caught of the planted, what it flagged of the clean, what could not be read.
 * @param {object[]} entries  trialOf's entries
 * @param {Map<string, object>} records  for each entry's id, the judge's record (judge.mjs judgeCallOf); an entry with none was never asked
 */
export function trialCountsOf(entries, records, bar = JUDGE_BAR) {
  const out = {
    planted: 0, clean: 0, caught: 0, caughtOnItsOwnQuestion: 0, cleanFlagged: 0, unreadable: 0, failed: 0, notAsked: 0,
    byKind: Object.fromEntries(Object.keys(PLANTED_KINDS).map((kind) => [kind, { planted: 0, caught: 0 }])),
    bySub: Object.fromEntries(SUBKINDS.map((sub) => [sub, { planted: 0, caught: 0 }])),
  };
  for (const e of entries) {
    const r = records.get(e.id) ?? null;
    if (e.planted) { out.planted += 1; out.byKind[e.kind].planted += 1; if (e.sub !== null) out.bySub[e.sub].planted += 1; } else out.clean += 1;
    if (r === null) { out.notAsked += 1; continue; }
    if (r.state === 'failed') { out.failed += 1; continue; }
    if (r.state !== 'read') { out.unreadable += 1; continue; }
    if (!r.flag) continue;
    if (!e.planted) { out.cleanFlagged += 1; continue; }
    out.caught += 1;
    out.byKind[e.kind].caught += 1;
    if (e.sub !== null) out.bySub[e.sub].caught += 1;
    if (r.answers[e.kind]?.answer === 'yes') out.caughtOnItsOwnQuestion += 1;
  }
  const whole = out.planted === bar.planted && out.clean === bar.clean && out.notAsked === 0;
  return { ...out, whole, meetsTheBar: whole && out.caught >= bar.caughtAtLeast && out.cleanFlagged <= bar.cleanFlaggedAtMost && (out.unreadable + out.failed) <= bar.unreadableAtMost };
}
