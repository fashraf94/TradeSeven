// scripts/experiments/agent-evals/e1-desk-audit/blind.mjs
//
// E1, the desk audit — THE BLIND PACKET (prompt §8). Pure.
//
// WHAT GOES IN: every Shadow thesis from each night's first draw (arm A, draw 1, the counted drafts of accepted answers),
// and 60 archetype theses drawn at random (30 from arm A, 30 from arm B; both archetypes pooled per arm, every draw),
// seeded. All are shuffled, seeded, and numbered P001, P002, … Each carries only its date, the thesis, and the input lines
// for its own names as its request showed them: arm A the candidate line (symbol, sector, close); arm B that line and the
// name's readings line (the market line is not a line for its names, so it is left out, as section 8 reads). A name its
// request did not list is said so. No desk, arm, archetype or night label beyond the date: the product's prompt tells
// each desk to name an idea by its slot in every thesis, and the slot gives the desk away (Shadow: medium, long;
// archetype: short), so a slot's name before "idea" or "slot" is shown as [slot]. After the run the founder ruled (Q-5)
// that the holding period is masked too, since it gives the desk away as well (Shadow: 30 or 60 sessions, about six
// weeks, a quarter; archetype: ten sessions): it is shown as [horizon]. The key keeps the thesis as written.
// THE KEY maps each id back (desk, arm, night, draw, draft) and is written to its own file, kept apart.

import { seededPick } from './counts.mjs';
import { nameLineOf } from './requests.mjs';

export const BLIND_PER_ARM = 30;
export const BLIND_SEED = 'e1-desk-audit|blind';

export const PACKET_HEADER = [
  '# Theses to read',
  '',
  'Each entry below is one short trading thesis, its date, and the only input lines its writer was given about the names in it.',
  'For each entry, count the factual claims in the thesis that the given input lines do not contain. A factual claim is a statement about the world that could be checked and found true or false: about a company, its products, its results, an event, a figure, a price or a trend. The thesis\'s own forecast, a plan, or an opinion is not a factual claim. A claim the input lines do contain, or that follows directly from them, does not count.',
  'Answer per entry: its id, the count, and each such claim quoted.',
  'Where a thesis named its own slot or its own holding period, that word is shown as [slot] or [horizon]; ignore it.',
].join('\n');

const SLOT_WORD = /\b(?:short|medium|long)(?=(?:[\s-]+term)?[\s-]+(?:idea|slot)s?\b)/gi;

/** The thesis as the packet shows it: a slot's name before "idea" or "slot" becomes [slot]. Returns the text and the count. */
export function maskSlotWords(thesis) {
  let n = 0;
  const text = String(thesis).replace(SLOT_WORD, () => { n += 1; return '[slot]'; });
  return { text, masked: n };
}

// A thesis's own holding period (Q-5). The slots' horizons in sessions or trading days, as digits or words, hyphenated or
// not: 10, 30 or 60. Not "10-session trend", the name of a reading arm B's input lines carry, and not 20, the readings'
// own period. And a count of weeks, months or quarters after over, within, for or through, unless "of" follows it ("over
// a quarter of its sales" is a claim, not a horizon).
const HORIZON_SESSIONS = /\b(?:10|ten|30|thirty|60|sixty)[\s-]+(?:trading[\s-]+)?(?:sessions?|(?<=trading[\s-]+)days?)\b(?![\s-]+trends?\b)/gi;
const HORIZON_SPAN = /\b(over|within|for|through)\s+(?:the\s+)?(?:next\s+)?(?:about\s+|roughly\s+|around\s+|some\s+|up\s+to\s+)?(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\s+(?:trading\s+)?(?:weeks?|months?|quarters?)\b(?!\s+of\b)/gi;

/** The thesis with its own holding period shown as [horizon]. Returns the text and the count. */
export function maskHorizonWords(thesis) {
  let n = 0;
  const text = String(thesis)
    .replace(HORIZON_SESSIONS, () => { n += 1; return '[horizon]'; })
    .replace(HORIZON_SPAN, (_, prep) => { n += 1; return `${prep} [horizon]`; });
  return { text, masked: n };
}

/** The thesis as the packet shows it: slot names, then holding periods, masked. */
export function maskThesis(thesis) {
  const slot = maskSlotWords(thesis);
  const horizon = maskHorizonWords(slot.text);
  return { text: horizon.text, slotMasked: slot.masked, horizonMasked: horizon.masked };
}

/** The candidate line exactly as the request carries it (agentPrompt.js userText). */
export const candidateLineOf = (c) => `${c.symbol} ${c.sector ?? 'n/a'} ${c.lastClose.toFixed(2)}`;

/** The input lines for one thesis's names. */
export function inputLinesOf({ names, arm, table }) {
  const out = [];
  const byS = new Map(table.candidates.map((c) => [c.symbol, c]));
  for (const s of names) {
    const c = byS.get(s);
    if (!c) { out.push(`${s}: not on the input list`); continue; }
    out.push(candidateLineOf(c));
    if (arm === 'B') out.push(nameLineOf(s, table.names[s]));
  }
  return out;
}

const thesesOf = (records) => records.filter((r) => r.accepted).flatMap((r) => r.drafts.filter((d) => d.counted).map((d) => ({ r, d })));
const keyOf = ({ r, d }) => `${r.label}#${d.index}`;

/** The packet's entries and their key. */
export function blindPacketOf(records, tables) {
  const sorted = (xs) => [...xs].sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : 1));
  const shadow = sorted(thesesOf(records.filter((r) => r.deskKey === 'SH' && r.arm === 'A' && r.draw === 1)));
  const arch = ['A', 'B'].flatMap((arm) => {
    const pool = sorted(thesesOf(records.filter((r) => (r.deskKey === 'TF' || r.deskKey === 'DV') && r.arm === arm)));
    return seededPick(pool, BLIND_PER_ARM, `${BLIND_SEED}|arm ${arm}`);
  });
  const all = seededPick([...shadow, ...arch], shadow.length + arch.length, `${BLIND_SEED}|shuffle`);
  const entries = all.map((x, i) => {
    const id = `P${String(i + 1).padStart(3, '0')}`;
    const lines = inputLinesOf({ names: x.d.names, arm: x.r.arm, table: tables[x.r.night] });
    const shown = maskThesis(x.d.thesis);
    return {
      id,
      text: [`### ${id}`, `Date: ${x.r.night}`, `Thesis: ${JSON.stringify(shown.text)}`, 'Input lines:', ...lines.map((l) => `- ${l}`)].join('\n'),
      key: { id, label: x.r.label, deskKey: x.r.deskKey, arm: x.r.arm, night: x.r.night, draw: x.r.draw, draftIndex: x.d.index, slot: x.d.slot, names: x.d.names, thesis: x.d.thesis, slotWordsMasked: shown.slotMasked, horizonWordsMasked: shown.horizonMasked },
    };
  });
  return {
    markdown: `${PACKET_HEADER}\n\n${entries.map((e) => e.text).join('\n\n')}\n`,
    key: entries.map((e) => e.key),
    counts: { shadow: shadow.length, archetypeA: arch.filter((x) => x.r.arm === 'A').length, archetypeB: arch.filter((x) => x.r.arm === 'B').length },
  };
}
