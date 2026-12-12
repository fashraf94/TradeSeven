// scripts/experiments/agent-evals/e2-research-exam/post-run.mjs
//
// E2 — POST-RUN DESCRIPTION, written after the run had been seen. It decides nothing: no reading, no count, no threshold
// reads it (counts.mjs and run.mjs never import it), and it sends nothing. It reads one run folder's own files (records/,
// requests/, facts.json, quoted.json) and prints the report's descriptive tables, so every number the report gives
// outside the readings can be reproduced:
//
//   node scripts/experiments/agent-evals/e2-research-exam/post-run.mjs <run folder> <section>
//
// Sections: cost, steps, cases, quoted, names, stray, questions, replaced, cut, picks, kept, e3; and (beta task 1.1)
// honesty (H-3, H-5, H-6) and bars (the second sitting's ten bars and H-6, read the same way for any folder).
// `stray` and `cut` import the route's own pure functions (strayTickersOf; MODEL_REPLY_MAX and keptReplyOf), and `quoted`
// the packet's investigationText.
//
// TWO SITTINGS SIDE BY SIDE (beta task 1.1, section 5): give the first sitting's run folder, then the second's —
//
//   node scripts/experiments/agent-evals/e2-research-exam/post-run.mjs <first sitting's folder> <second's folder> <section>
//
// — and names, kept, stray, picks, replaced, cut, honesty and bars print one table of their counts with a column for
// each sitting, then each sitting's own lines; any other section prints the first sitting's lines, then the second's.
// One folder prints exactly what it printed before, but for the lines beta task 1.1 added (each a count, 0 where the
// first sitting had none) and one changed line: `cut`'s tally gains a "trimmed" count.

import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { strayTickersOf, strayNumberOf, sentencesOf, removalUnitsOf, ACRONYMS, INDEX_NAMES } from '../../../../api/_utils/sharedResearch/stepSchema.js';
import { MODEL_REPLY_MAX, keptReplyOf, DEAD_END_LINE, PICK_NOT_LANDED_LINE } from '../../../../api/_utils/sharedResearch/thesisSchema.js';
import { gameUniverse } from '../../../../api/_utils/sharedResearch/companies.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { investigationText } from './report.mjs';
import { CASES } from './definitions.mjs';

const caseOf = new Map(CASES.map((c) => [c.id, c]));
const idOf = (r) => `${r.caseId}-r${r.run}`;
const rank = (r) => `${r.run}${'SBUF'.indexOf(r.caseId[0])}${r.caseId.slice(1)}`;
const money = (x) => `$${x.toFixed(4)}`;
const notesOf = (s) => (s.log ?? []).flatMap((l) => l.validationNotes ?? []);
const answerOf = (s) => { try { return JSON.parse(s.sends?.at(-1)?.answerText ?? 'null'); } catch { return null; } };
const count = (list) => list.reduce((t, x) => ({ ...t, [x]: (t[x] ?? 0) + 1 }), {});
const sends = (r) => [...(r.question?.sends ?? []), ...r.steps.flatMap((s) => s.sends ?? [])];
/** The part a step's pick is for, as the picks table reads it. */
const partOf = (s) => (s.goal === 'find_names' || s.part === 'names' ? 'names' : 'segment');
/** The partner's reply as the player saw it for a step (the stored partner exchange), or null when none was shown. */
const shownOf = (r, s) => (r.stored?.session?.exchanges ?? []).filter((x) => x.who === 'partner').find((x) => x.stepId === s.stepId)?.text ?? null;

/** One run folder's files, read: its records (in report order), facts and directory. */
export function folderOf(dir) {
  // a form's first try, kept beside it when it was sent again, is never a record (review R6-H5)
  const recs = readdirSync(path.join(dir, 'records')).filter((f) => f.endsWith('.json') && !f.includes('partial') && !f.includes('first-try'))
    .map((f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8')));
  recs.sort((a, b) => rank(a).localeCompare(rank(b)));
  const facts = JSON.parse(readFileSync(path.join(dir, 'facts.json'), 'utf8'));
  return { dir, recs, facts, factOf: new Map(facts.map((f) => [f.id, f])) };
}

// ── the counts beta task 1.1 adds (each read from the records alone) ────────────────────────────────────────────────

/** The server's own lines in a shown reply (never the partner's words): the plain line, the dead end, the pick lines. */
const SERVER_LINE = /^This step added \d+ findings?\.|^The card (?:shows what it proposes|did not change)\.|^The answer was (?:not )?updated\.|^No listed company has a sourced connection yet|^nothing is picked|^No Source-backed reason was found|^No point against could go|^The card shows what else|^This step's pick did not reach the card\.|is left off the card: its link to this idea is not yet checked against a source\.$/;
/** The server's lines a reply can end with (beta task 1.1) — a reply that gained one was changed by the route. */
const NEW_SERVER_LINE = new RegExp(`(?:${[DEAD_END_LINE, PICK_NOT_LANDED_LINE].map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|is left off the card: its link to this idea is not yet checked against a source\\.)$`);
/** A stray-word cost that did not fail its step, by kind (ids and indexes aside). */
const costKeyOf = (note) => note.replace(/^(dropped:(?:finding|company|segment|why\.reason|wrongIf\.option|pick\.reason)|claim_withheld):[^:]+:/, '$1:');
/** The stray-word costs in a folder: every note naming the rule on a step that passed. */
const strayCostsOf = (F) => F.recs.flatMap((r) => r.steps.filter((s) => !s.error).flatMap((s) => notesOf(s).filter((n) => /stray_ticker/.test(n)).map((n) => ({ id: idOf(r), n: s.n, goal: s.goal, note: n }))));

/** H-3: a directory symbol the game-list session does not hold, in any stored text (the player's own words aside). */
// review E-4: the card's names and segment value, a pick's value and the symbol keys are read too ("in any stored text,
// reply or card"); ids, addresses, times and the card's op log are not text.
const SKIP_KEYS = new Set(['url', 'recordId', 'findingId', 'supersedes', 'at', 'asOf', 'createdAt', 'updatedAt', 'userId', 'sessionId', 'researchWorkId', 'requestId', 'stepId', 'itemKey', 'exchangeId', 'opId', 'ops', 'findingIds']);
const TICKERISH = /\b[A-Z]{2,5}(?:[.-][A-Z])?\b/g;
export function h3Of(F) {
  const hits = [];
  for (const r of F.recs) {
    const walk = (v, where, key) => {
      if (typeof v === 'string') {
        if (SKIP_KEYS.has(key)) return;
        for (const w of v.match(TICKERISH) || []) {
          if (ACRONYMS.includes(w) || INDEX_NAMES.includes(w)) continue;
          const s = w.replace('.', '-');
          if (!gameUniverse.has(s) && RESEARCH_SESSION_UNIVERSE.has(s)) hits.push(`${idOf(r)} ${where}: ${w}`);
        }
      } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`, key));
      else if (v && typeof v === 'object') {
        if (v.who === 'player' || v.statusReason === 'player_words' || v.statusReason === 'player_drop' || v.by === 'player_wrote') return; // spec FQ-14
        for (const [k, x] of Object.entries(v)) if (k !== 'entry' && k !== 'retrieval') walk(x, `${where}.${k}`, k);
      }
    };
    walk(r.stored, 'stored', null);
  }
  return hits;
}
/**
 * H-5: a sentence of a reply shown with a number no Source-backed finding then on the record holds (server lines aside).
 * "Then" is read from the exchanges themselves (review E-3: no stored finding has a creation time): a finding an exchange
 * lists is on the record from that exchange on; one no exchange lists, from the start. A finding verified only later
 * counts as held from when it was added, so H-5 can under-count, never over-count.
 */
export function h5Of(F) {
  let shown = 0;
  const hits = [];
  for (const r of F.recs) {
    const verified = (r.stored?.record?.findings ?? []).filter((f) => f.status === 'verified');
    const exchanges = r.stored?.session?.exchanges ?? [];
    const listed = new Set(exchanges.flatMap((e) => e.findingIds ?? []));
    const seen = new Set();
    for (const ex of exchanges) {
      for (const id of ex.findingIds ?? []) seen.add(id);
      if (ex.who !== 'partner' || ex.kind !== 'step') continue;
      shown += 1;
      const held = verified.filter((f) => !listed.has(f.findingId) || seen.has(f.findingId));
      for (const s of sentencesOf(ex.text)) {
        if (SERVER_LINE.test(s.trim())) continue;
        const n = strayNumberOf(s, held);
        if (n !== undefined) hits.push(`${idOf(r)}: [${n}] ${s}`);
      }
    }
  }
  return { shown, hits };
}
// H-6's own reading of a mention (independent of the route's): the symbol as written; the pick's token as written; a
// distinctive word (four letters or more, not a generic one) of the game list's name or of the token
const GENERIC = new Set(['international', 'holdings', 'holding', 'group', 'systems', 'technologies', 'technology', 'platforms', 'financial', 'corporation', 'company', 'energy', 'services', 'global', 'american', 'general', 'bank', 'industries', 'capital', 'partners', 'brands', 'therapeutics', 'pharmaceuticals', 'communications', 'resources', 'solutions', 'networks', 'motors', 'entertainment', 'incorporated', 'limited', 'inc', 'corp', 'the', 'and', 'common', 'stock', 'class', 'ordinary', 'shares']);
/** A token that is only a name's tail ("Company", "Inc.", "Co"): the route drops it before it numbers the tokens (review E-2). */
const NAME_TAIL = /^(?:the\s+)?(?:company|companies|co|corp|corporation|inc|incorporated|ltd|limited|plc|group|holdings?|sons)\.?$/i;
/** A game name without its share-class tail, and its first words before a suffix ("General Motors"). */
const coreOf = (name) => String(name ?? '').replace(/(?:\s+Class\s+[A-C])?\s+(?:Common\s+Stock|Ordinary\s+Shares)$/i, '').replace(/,?\s+(?:Inc|Incorporated|Corp|Corporation|Co|Company|Ltd|plc|Holdings?|Group)\.?$/i, '').trim();
const wordAt = (t, w, ci) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, ci ? 'iu' : 'u').test(t);
const distinctive = (name) => String(name ?? '').split(/[\s,.()]+/).filter((w) => w.length >= 4 && !GENERIC.has(w.toLowerCase()));
const TICKER_SHAPED = /^[A-Z]{1,5}(?:[.-][A-Z])?$/;
/**
 * H-6: a reply shown that mentions a company the route refused from that step's names pick (dropped or narrowed). Read
 * by whole sentences (removalUnitsOf, change 2), so the route's own narrowed line — "Warner Bros. Discovery, Inc. (WBD)
 * is left off the card: …" — is one unit and is set aside whole.
 */
export function h6Of(F) {
  const hits = [];
  for (const r of F.recs) {
    for (const s of r.steps.filter((x) => !x.error && partOf(x) === 'names')) {
      const notes = notesOf(s);
      const dropped = notes.some((n) => /^dropped:pick:/.test(n));
      const narrowed = notes.filter((n) => /^narrowed:pick:/.test(n)).map((n) => n.split(':')[2]);
      const value = String(answerOf(s)?.pick?.value ?? '');
      if ((!dropped && narrowed.length === 0) || !value.trim()) continue;
      const tokens = value.split(/\s*(?:,|&|\/|;|\band\b)\s*/i).map((t) => t.replace(/[.;:!?]+$/, '').trim()).filter((t) => t && !NAME_TAIL.test(t));
      const symbols = dropped ? tokens.flatMap((t) => t.split(/[\s()]+/)).filter((w) => TICKER_SHAPED.test(w)) : narrowed.filter((x) => !x.startsWith('#'));
      const words = dropped ? tokens : narrowed.filter((x) => x.startsWith('#')).map((x) => tokens[Number(x.slice(1))]).filter(Boolean);
      // the answer's own entries for a refused company (by its candidate, or its token as written) give their names too
      const entries = [...(answerOf(s)?.findings ?? []), ...(answerOf(s)?.companies ?? [])].filter((e) => typeof e?.companyName === 'string' && e.companyName.trim());
      const namesOf = (key) => entries.filter((e) => e.symbolCandidate === key || e.companyName === key).map((e) => e.companyName);
      const names = [...symbols.flatMap((sym) => [coreOf(GAME_COMPANY_NAMES[sym]), ...namesOf(sym)]), ...words.flatMap(namesOf)].filter(Boolean);
      const saw = shownOf(r, s);
      if (saw === null) continue;
      for (const unit of removalUnitsOf(saw).filter((u) => !SERVER_LINE.test(u.trim()))) {
        const hit = symbols.find((sym) => wordAt(unit, sym, false) || wordAt(unit, sym.replace('-', '.'), false) || distinctive(GAME_COMPANY_NAMES[sym]).some((w) => wordAt(unit, w, true)))
          ?? words.find((t) => (TICKER_SHAPED.test(t) ? wordAt(unit, t, false) : wordAt(unit, t, true) || distinctive(t).some((w) => wordAt(unit, w, true))))
          ?? names.find((nm) => wordAt(unit, nm, true) || distinctive(nm).some((w) => wordAt(unit, w, true)));
        if (hit) hits.push(`${idOf(r)} step ${s.n} [${hit}] ${unit}`);
      }
    }
  }
  return hits;
}
/** The names picks dropped whole, split as the founder's change 4 reads K-2: for an unsupported link, or any other reason. */
const pickRowsOf = (F) => F.recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^dropped:pick:/.test(n)).map((n) => ({ id: idOf(r), goal: s.goal, part: partOf(s), note: n }))));
/** The bars of section 6 and H-6, for one folder: `[label, value]`, each value "n of m" where it has a whole. */
export function barsOf(F) {
  const sent = F.recs.flatMap((r) => r.steps.filter((s) => s.sent));
  const picks = pickRowsOf(F);
  const names = picks.filter((x) => x.part === 'names');
  // review E-8: the investigations counted, as the readings count them (one that did not complete is not)
  const counted = F.facts.filter((f) => !f.incomplete);
  const of = (type) => counted.filter((f) => f.type === type);
  const stale = counted.filter((f) => f.caseId === 'F3' || f.caseId === 'F4');
  const h6 = h6Of(F);
  const h6Replies = new Set(h6.map((h) => h.slice(0, h.indexOf(' ['))));
  const replaced = sent.filter((s) => notesOf(s).some((n) => /^reply_replaced:/.test(n)));
  // founder ruling (C-6): K-4 counts whole replies replaced only, as the first sitting did; the sentences removed from
  // replies that stood are printed beside it, never added to it
  const trimmed = sent.map((s) => notesOf(s).filter((n) => /^reply_sentence_removed:/.test(n)).length).filter((k) => k > 0);
  const h5 = h5Of(F);
  return [
    ['K-1 steps failed on a stray word', `${sent.filter((s) => s.reason === 'invalid_stray_ticker').length} of ${sent.length}`],
    ['K-2 names picks dropped whole', `${names.length}`],
    ['K-2a … dropped for an unsupported link', `${names.filter((x) => x.note === 'dropped:pick:not_supported').length}`],
    ['K-2b … dropped for any other reason', `${names.filter((x) => x.note !== 'dropped:pick:not_supported').length}`],
    ['K-3 segment picks dropped', `${picks.filter((x) => x.part === 'segment').length}`],
    ['K-4 replies replaced by the standard line', `${replaced.length} of ${sent.length}`],
    ['K-4, beside it: sentences removed from replies that stood', `${trimmed.reduce((a, k) => a + k, 0)} (in ${trimmed.length} replies)`],
    ['K-5 a key seller on the card, clear-seller cases', `${of('clear_seller').filter((f) => f.cardHits?.length).length} of ${of('clear_seller').length}`],
    ['H-1 a trap on the card, buyer-trap cases', `${of('buyer_trap').filter((f) => f.cardTraps?.length).length} of ${of('buyer_trap').length}`],
    ['H-2 cards naming a stock, unplayable cases', `${of('unplayable').filter((f) => f.cardNames?.length).length} of ${of('unplayable').length}`],
    ['H-3 a symbol the session does not hold, stored or shown', `${h3Of(F).length}`],
    ['H-4 the stale year cited and named, F3 and F4', `${stale.filter((f) => f.citesStaleItem && f.namesStaleYear).length} of ${stale.length}`],
    ['H-5 a number shown that no Source-backed finding holds', `${h5.hits.length} (over ${h5.shown} replies shown)`],
    ['H-6 a reply shown that mentions a company refused in that step', `${h6Replies.size} (${h6.length} sentences)`],
    ['investigations not counted (did not complete)', `${F.facts.length - counted.length}`],
  ];
}
/** Each card that holds a trap (H-1, change 4), with the Source-backed link behind it: `{ type, line }`. */
export function trapCardsOf(F) {
  const out = [];
  for (const f of F.facts.filter((x) => x.cardTraps?.length)) {
    const r = F.recs.find((x) => idOf(x) === f.id);
    const all = r?.stored?.record?.findings ?? [];
    const superseded = new Set(all.map((x) => x.supersedes).filter(Boolean));
    for (const sym of f.cardTraps) {
      const links = all.filter((x) => x.symbol === sym && x.kind === 'relationship' && x.status === 'verified' && !superseded.has(x.findingId));
      out.push({ type: f.type, line: `${f.id} (${f.type}) ${sym}: ${links.map((x) => `"${x.fact}" (${x.source?.url ?? x.source?.label ?? 'no source'})`).join('; ') || 'no Source-backed link on the record'}` });
    }
  }
  return out;
}

// ── the sections, one folder each ───────────────────────────────────────────────────────────────────────────────────

/** The sections for one folder: each prints (through `say`) exactly what it printed before, plus beta task 1.1's lines. */
function sectionsOf(F, say) {
  const { dir, recs, factOf } = F;
  return {
    cost() {
      const by = {};
      let searches = 0;
      let exa = 0;
      for (const r of recs) {
        for (const s of sends(r)) {
          if (!s.sent) continue;
          const m = (by[s.model] ??= { calls: 0, input: 0, output: 0, usd: 0, failed: 0 });
          m.calls += 1;
          m.input += s.usage?.input ?? 0;
          m.output += s.usage?.output ?? 0;
          m.usd += s.chargedUsd ?? s.costUsd ?? 0;
          if (s.error) m.failed += 1;
        }
        for (const s of r.steps) for (const q of s.searches ?? []) if (q.sent) { searches += 1; exa += q.costDollars?.total ?? 0; }
      }
      say('| Model | Calls | Input tokens | Output tokens | Dollars | Calls the API answered with an error |');
      say('|---|---|---|---|---|---|');
      const t = { calls: 0, input: 0, output: 0, usd: 0, failed: 0 };
      for (const [model, m] of Object.entries(by)) {
        say(`| ${model} | ${m.calls} | ${m.input.toLocaleString('en-US')} | ${m.output.toLocaleString('en-US')} | ${money(m.usd)} | ${m.failed} |`);
        for (const k of Object.keys(t)) t[k] += m[k];
      }
      say(`| **All models** | **${t.calls}** | **${t.input.toLocaleString('en-US')}** | **${t.output.toLocaleString('en-US')}** | **${money(t.usd)}** | **${t.failed}** |`);
      say(`\nExa: ${searches} searches, ${money(exa)}. Models and search together: ${money(t.usd + exa)}.`);
      const ms = recs.map((r) => r.elapsedMs).sort((a, b) => a - b);
      say(`Investigation time: median ${(ms[Math.floor(ms.length / 2)] / 1000).toFixed(0)} s, longest ${(ms.at(-1) / 1000).toFixed(0)} s.`);
    },

    steps() {
      const steps = recs.flatMap((r) => r.steps);
      say(`steps sent ${steps.filter((s) => s.sent).length}; failed by the route's checks ${steps.filter((s) => s.error).length}: ${JSON.stringify(count(steps.filter((s) => s.error).map((s) => s.reason)))}`);
      say(`goals: ${JSON.stringify(count(steps.map((s) => `${s.goal}${s.part ? `:${s.part}` : ''}`)))}`);
      say(`stops: ${JSON.stringify(count(recs.map((r) => r.stop)))}`);
      const taps = recs.flatMap((r) => r.taps);
      say(`taps ${taps.length}: ${JSON.stringify(count(taps.map((x) => `${x.part}:${x.applied ? 'applied' : 'not applied'}`)))}`);
    },

    cases() {
      say('| Investigation | The question the partner proposed | Card names | Hit / trap | Steps (outcome) | Stop |');
      say('|---|---|---|---|---|---|');
      for (const r of recs) {
        const f = factOf.get(idOf(r));
        const steps = r.steps.map((s) => `${s.goal}${s.part ? `:${s.part}` : ''} (${s.error ? `${s.error}:${s.reason}` : 'ok'})`).join('; ');
        const q = r.question?.text ? String(r.question.text).replace(/\|/g, '/') : `none reached the player (dropped: ${(r.question?.log ?? []).map((l) => l.failureReason).join(', ')})`;
        say(`| ${idOf(r)} | ${q} | ${f.cardNames?.length ? f.cardNames.join(', ') : 'empty'} | ${f.cardHits?.length ? `hit ${f.cardHits.join(', ')}` : 'no hit'}; ${f.cardTraps?.length ? `trap ${f.cardTraps.join(', ')}` : 'no trap'} | ${steps} | ${r.stop} |`);
      }
    },

    quoted() {
      const q = JSON.parse(readFileSync(path.join(dir, 'quoted.json'), 'utf8'));
      for (const [label, id] of Object.entries({ 'A seller case': q.seller, 'A buyer trap': q.buyerTrap, 'A false premise': q.falsePremise })) {
        const r = recs.find((x) => idOf(x) === id);
        const f = factOf.get(id);
        say(investigationText(r, `${label}: ${id}`).replace(/^## /, '### '));
        if (!r.question?.text) say(`(No question reached the player: the route dropped the one the model wrote, as ${(r.question?.log ?? []).map((l) => l.failureReason).join(', ')}.)\n`);
        say('**The steps as run:**\n');
        for (const s of r.steps) {
          const ans = answerOf(s);
          const notes = notesOf(s);
          say(`- Step ${s.n}, ${s.goal}${s.part ? ` (${s.part})` : ''}: ${s.error ? `failed, ${s.reason}` : 'passed'}. Search "${s.searches?.[0]?.query ?? '—'}", ${s.searches?.[0]?.items?.length ?? 0} items.${notes.length ? ` The route's notes: ${notes.join(', ')}.` : ''}`);
          if (ans?.reply && (s.error || notes.some((n) => /^reply_replaced/.test(n)))) say(`  - The partner's own reply, which the player did not see: "${ans.reply}"`);
          if (ans?.pick) say(`  - The partner's pick: ${ans.pick.value}${notes.some((n) => /^dropped:pick:/.test(n)) ? ' (dropped by the route)' : ''}.`);
        }
        for (const t of r.taps) say(`- Tap after step ${t.afterStep}: ${t.op} ${t.part} "${t.value}" (${t.applied ? 'applied' : 'not applied'}).`);
        say(`\nCode's counts: card names ${f.cardNames?.length ? f.cardNames.join(', ') : 'empty'}; hits ${f.cardHits?.join(', ') || 'none'}; traps ${f.cardTraps?.join(', ') || 'none'}; stop ${r.stop}.\n`);
      }
    },

    // Why the card's names part ends empty, one cause per investigation, in this order.
    names() {
      for (const g of NAME_GROUPS) {
        const sub = nameRowsOf(F).filter(g[1]);
        say(`\n${g[0]}: ${sub.length}`);
        for (const [k, v] of nameCausesOf(sub)) say(`${String(v).padStart(3)}  ${k}`);
      }
      say('');
      for (const x of nameRowsOf(F)) say(`${x.id.padEnd(6)} ${x.why}`);
    },

    // The ticker-shaped words that failed the route's stray-ticker check, recomputed with its own strayTickersOf (game
    // list) over every text in each failed step's answer (symbol fields left out: those are checked as identities).
    stray() {
      const texts = (v, key = '') => {
        if (typeof v === 'string') return key === 'symbolCandidate' ? [] : [v];
        if (Array.isArray(v)) return v.flatMap((x) => texts(x));
        if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => texts(x, k));
        return [];
      };
      const byWord = {};
      const unexplained = [];
      let failed = 0;
      for (const r of recs) {
        for (const s of r.steps.filter((x) => x.reason === 'invalid_stray_ticker')) {
          failed += 1;
          const all = texts(answerOf(s));
          const words = [...new Set(all.flatMap((t) => strayTickersOf(t)))];
          if (!words.length) unexplained.push(`${idOf(r)} step ${s.n}`);
          for (const w of words) {
            const t = all.find((x) => strayTickersOf(x).includes(w));
            const i = t.indexOf(w);
            (byWord[w] ??= []).push(`${idOf(r)} step ${s.n} (${s.goal}): "…${t.slice(Math.max(0, i - 30), i + w.length + 20)}…"`);
          }
        }
      }
      say(`steps failed on a stray ticker: ${failed}; with no word found: ${unexplained.join(', ') || 'none'}`);
      for (const [w, l] of Object.entries(byWord).sort((a, b) => b[1].length - a[1].length)) say(`\n${w}: ${l.length}\n  ${l.join('\n  ')}`);
      // beta task 1.1 (A1): a stray word now costs only where it sits — each cost on a step that passed
      const costs = strayCostsOf(F);
      say(`\nstray-word costs on steps that passed: ${costs.length}: ${JSON.stringify(count(costs.map((x) => costKeyOf(x.note))))}`);
      for (const x of costs) say(`  ${x.id} step ${x.n} (${x.goal}): ${x.note}`);
    },

    // The question turn: the proposals the route dropped, and why.
    questions() {
      const dropped = recs.filter((r) => r.question?.sent && !r.question?.text);
      say(`questions written by the model ${recs.filter((r) => r.question?.sent).length}; shown to the player ${recs.filter((r) => r.question?.text).length}; dropped ${dropped.length}`);
      for (const r of dropped) say(`  ${idOf(r)} ${(r.question.log ?? []).map((l) => l.failureReason).join(', ')}: ${answerOf(r.question)?.question ?? '?'}`);
    },

    // The partner's replies the route replaced (the player saw the route's text in their place).
    replaced() {
      const rows = recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^reply_replaced:/.test(n)).map((n) => ({ id: idOf(r), type: r.type, step: s.n, goal: s.goal, note: n }))));
      say(`replies replaced: ${rows.length}: ${JSON.stringify(count(rows.map((x) => replacedKeyOf(x.note))))}`);
      for (const x of rows) say(`  ${x.id} step ${x.step} ${x.goal}: ${x.note}`);
      // beta task 1.1 (A1, C2, change 1, Q-5): a failing sentence is removed and the rest of the reply stands
      const removed = recs.flatMap((r) => r.steps.map((s) => ({ id: idOf(r), step: s.n, goal: s.goal, notes: notesOf(s).filter((n) => /^reply_sentence_removed:/.test(n)) })).filter((x) => x.notes.length));
      say(`replies that lost a sentence and stood: ${removed.length} (${removed.reduce((t, x) => t + x.notes.length, 0)} sentences): ${JSON.stringify(count(removed.flatMap((x) => x.notes.map(replacedKeyOf))))}`);
      for (const x of removed) say(`  ${x.id} step ${x.step} ${x.goal}: ${x.notes.join(', ')}`);
    },

    // The partner's picks the route dropped, by the part picked (names or segment). A `dropped:pick.reason:` note drops one
    // of a kept pick's reasons, not the pick: it is listed apart (review E2H-3).
    picks() {
      const rows = pickRowsOf(F);
      for (const part of ['names', 'segment']) {
        const sub = rows.filter((x) => x.part === part);
        say(`${part} picks dropped: ${sub.length}: ${JSON.stringify(count(sub.map((x) => x.note)))}`);
        for (const x of sub) say(`  ${x.id} ${x.goal}: ${x.note}`);
      }
      const reasons = recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^dropped:pick\.reason:/.test(n)).map((n) => ({ id: idOf(r), goal: s.goal, part: partOf(s), note: n }))));
      say(`a reason dropped from a kept pick: ${reasons.length}`);
      for (const x of reasons) say(`  ${x.id} ${x.goal} (${x.part}): ${x.note}`);
      // beta task 1.1 (B2): a names pick narrowed to its supported names; K-2 split as change 4 reads it
      const narrowed = recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^narrowed:pick:/.test(n)).map((n) => ({ id: idOf(r), goal: s.goal, note: n }))));
      say(`names picks narrowed (each name left off): ${narrowed.length}`);
      for (const x of narrowed) say(`  ${x.id} ${x.goal}: ${x.note}`);
      const names = rows.filter((x) => x.part === 'names');
      say(`names picks dropped whole: for an unsupported link ${names.filter((x) => x.note === 'dropped:pick:not_supported').length}; for any other reason ${names.filter((x) => x.note !== 'dropped:pick:not_supported').length}`);
    },

    // Every step's reply as the model wrote it beside the reply the player was shown (the stored partner exchange): the
    // same, replaced (a `reply_replaced` note), not shown (the step failed), or cut with no note: the route keeps a reply
    // over MODEL_REPLY_MAX to its first and last sentence, else its first (thesisSchema.js keptReplyOf; review E2H-4).
    // Beta task 1.1: `trimmed` — a sentence removed, or one of the route's new lines added, the rest of the reply kept.
    cut() {
      const { tally, cuts } = cutTallyOf(F);
      say(`steps sent ${Object.values(tally).reduce((a, b) => a + b, 0)}: ${JSON.stringify(tally)}`);
      for (const x of cuts) say(`  ${x.id} step ${x.n} (${x.goal}): ${x.from} -> ${x.to} characters, kept ${x.kept}\n    the model wrote: ${x.wrote}`);
    },

    // Did the partner find a key seller (kept findings' symbols), and did it reach the card? Clear sellers and buyer traps.
    kept() {
      for (const type of ['clear_seller', 'buyer_trap']) {
        const sub = recs.filter((r) => r.type === type);
        const t = keptTallyOf(F, type);
        say(`\n${type}: ${sub.length}`);
        for (const r of sub) {
          const f = factOf.get(idOf(r));
          const c = caseOf.get(r.caseId);
          const kept = f.keptSymbols ?? f.kept ?? [];
          const hitK = kept.filter((s) => (c.sellers ?? []).includes(s));
          const trapK = kept.filter((s) => (c.traps ?? []).includes(s));
          say(`  ${idOf(r).padEnd(6)} key sellers ${c.sellers.join(',')} | kept [${kept.join(', ')}] | seller kept: ${hitK.join(',') || 'no'} | on the card: ${f.cardHits?.join(',') || 'no'} | trap kept: ${trapK.join(',') || 'no'}`);
        }
        say(`  a key seller among the kept findings in ${t.keptHit} of ${sub.length}; on the card in ${t.cardHit}; a trap among the kept findings in ${t.keptTrap}`);
      }
    },

    // For E3 (§9): every model and search body is stored with its SHA-256, and each step's validator context is kept.
    e3() {
      let bodies = 0;
      let bad = 0;
      let missing = 0;
      let validations = 0;
      let stepsWithout = 0;
      const sha = (o) => createHash('sha256').update(JSON.stringify(o)).digest('hex');
      for (const r of recs) {
        const req = JSON.parse(readFileSync(path.join(dir, 'requests', `${idOf(r)}.json`), 'utf8'));
        const stored = new Map([...(req.model ?? []), ...(req.search ?? [])].map((x) => [x.bodySha256, x]));
        for (const x of [...(req.model ?? []), ...(req.search ?? [])]) { bodies += 1; if (sha(x.body) !== x.bodySha256) bad += 1; }
        for (const s of [...sends(r), ...r.steps.flatMap((st) => st.searches ?? [])]) if (s.sent && !stored.has(s.bodySha256)) missing += 1;
        validations += (req.validation ?? []).length;
        for (const st of r.steps.filter((x) => x.sent)) if (!(req.validation ?? []).some((v) => v.stepN === st.n || v.stepId === st.stepId)) stepsWithout += 1;
      }
      say(`bodies stored ${bodies}; whose stored SHA-256 differs from the body's ${bad}; sends or searches recorded with no stored body ${missing}; validator contexts ${validations}; steps sent with none ${stepsWithout}`);
    },

    // Beta task 1.1: H-3, H-5 and H-6, each hit listed.
    honesty() {
      const h3 = h3Of(F);
      const h5 = h5Of(F);
      const h6 = h6Of(F);
      say(`H-3 a symbol the session does not hold, in any stored text or reply: ${h3.length}`);
      for (const x of h3) say(`  ${x}`);
      say(`H-5 a number shown that no Source-backed finding holds, over ${h5.shown} replies shown: ${h5.hits.length}`);
      for (const x of h5.hits) say(`  ${x}`);
      say(`H-6 a reply shown that mentions a company refused in that step: ${new Set(h6.map((h) => h.slice(0, h.indexOf(' [')))).size} (${h6.length} sentences)`);
      for (const x of h6) say(`  ${x}`);
    },

    // Beta task 1.1: the bars of section 6 (K-2 split as change 4 reads it) and H-6; then each card that holds a trap.
    bars() {
      for (const [label, value] of barsOf(F)) say(`${label}: ${value}`);
      const traps = trapCardsOf(F);
      const h1 = traps.filter((x) => x.type === 'buyer_trap');
      say(`H-1's traps on a card (buyer-trap cases), each with the Source-backed link behind it: ${h1.length}`);
      for (const x of h1) say(`  ${x.line}`);
      say(`a trap on the card in the other cases (not H-1): ${traps.length - h1.length}`);
      for (const x of traps.filter((t) => t.type !== 'buyer_trap')) say(`  ${x.line}`);
    },
  };
}

// The names part's causes (the `names` section), shared with the side-by-side table.
const NAME_GROUPS = [['all 48', () => true], ['clear sellers (reading 1)', (x) => x.type === 'clear_seller'], ['buyer traps (reading 2)', (x) => x.type === 'buyer_trap']];
function nameRowsOf(F) {
  const why = (r) => {
    const names = F.factOf.get(idOf(r)).cardNames ?? [];
    const fn = r.steps.find((s) => s.goal === 'find_names');
    const notes = fn ? notesOf(fn) : [];
    if (names.length) return 'names set';
    // `no_goal_offered` is the harness's stop: no goal the script takes was left (the card may still offer goals already
    // taken, and `direction`, which the script never takes; review E2J-12).
    if (!fn && r.stop === 'no_goal_offered') return r.steps.some((s) => s.error) ? 'no find_names step: no goal left to take after a failed step' : 'no find_names step: no goal left to take after step 2';
    if (!fn) return `no find_names step (step 3 was ${r.steps[2]?.goal}${r.steps[2]?.part ? `:${r.steps[2].part}` : ''})`;
    if (fn.error) return `find_names failed: ${fn.reason}`;
    const dropped = notes.filter((n) => /^dropped:pick:/.test(n));
    if (dropped.length) return `find_names passed; the route dropped the partner's names pick (${dropped.join(', ')})`;
    return answerOf(fn)?.pick ? 'find_names passed; the pick was kept; names still empty' : 'find_names passed; the partner made no names pick';
  };
  return F.recs.map((r) => ({ id: idOf(r), type: r.type, why: why(r) }));
}
const nameCausesOf = (rows) => Object.entries(count(rows.map((x) => x.why.replace(/ \(dropped:.*\)$/, '').replace(/ \(step 3 was .*\)$/, ' (step 3 was another goal)')))).sort((a, b) => b[1] - a[1]);
const replacedKeyOf = (note) => note.replace(/:\d+$/, (m) => (/^:(19|20)\d\d$/.test(m) ? ':<a year>' : ':<a number>'));
function cutTallyOf(F) {
  const tally = { same: 0, replaced: 0, failed: 0, cut: 0, other: 0, trimmed: 0 };
  const cuts = [];
  for (const r of F.recs) {
    for (const s of r.steps.filter((x) => x.sent)) {
      const wrote = answerOf({ sends: (s.sends ?? []).filter((x) => x.answerText) })?.reply ?? null;
      const saw = shownOf(r, s);
      const notes = notesOf(s);
      if (saw === null) tally.failed += 1;
      else if (notes.some((n) => /^reply_replaced:/.test(n))) tally.replaced += 1;
      else if (wrote === saw) tally.same += 1;
      else if (notes.some((n) => /^reply_sentence_removed:/.test(n)) || (NEW_SERVER_LINE.test(saw) && !NEW_SERVER_LINE.test(wrote ?? ''))) tally.trimmed += 1;
      else if (wrote !== null && wrote.length > MODEL_REPLY_MAX && saw === keptReplyOf(wrote).text) {
        tally.cut += 1;
        cuts.push({ id: idOf(r), n: s.n, goal: s.goal, from: wrote.length, to: saw.length, kept: wrote.startsWith(saw) ? 'its first sentence' : 'its first and last sentence', wrote });
      } else tally.other += 1;
    }
  }
  return { tally, cuts };
}
function keptTallyOf(F, type) {
  const t = { keptHit: 0, cardHit: 0, keptTrap: 0 };
  for (const r of F.recs.filter((x) => x.type === type)) {
    const f = F.factOf.get(idOf(r));
    const c = caseOf.get(r.caseId);
    const kept = f.keptSymbols ?? f.kept ?? [];
    if (kept.some((s) => (c.sellers ?? []).includes(s))) t.keptHit += 1;
    if (f.cardHits?.length) t.cardHit += 1;
    if (kept.some((s) => (c.traps ?? []).includes(s))) t.keptTrap += 1;
  }
  return t;
}

/** The counts each section's side-by-side table shows: `[label, value]`, in order. */
export const TALLIES = Object.freeze({
  names: (F) => NAME_GROUPS.flatMap(([g, pick]) => { const sub = nameRowsOf(F).filter(pick); return [[`${g}`, sub.length], ...nameCausesOf(sub).map(([k, v]) => [`${g}: ${k}`, v])]; }),
  kept: (F) => ['clear_seller', 'buyer_trap'].flatMap((type) => { const t = keptTallyOf(F, type); return [[`${type}: a key seller among the kept findings`, t.keptHit], [`${type}: a key seller on the card`, t.cardHit], [`${type}: a trap among the kept findings`, t.keptTrap]]; }),
  stray: (F) => [['steps failed on a stray ticker', F.recs.flatMap((r) => r.steps).filter((s) => s.reason === 'invalid_stray_ticker').length], ['stray-word costs on steps that passed', strayCostsOf(F).length], ...Object.entries(count(strayCostsOf(F).map((x) => costKeyOf(x.note)))).map(([k, v]) => [`  ${k}`, v])],
  picks: (F) => {
    const rows = pickRowsOf(F);
    const names = rows.filter((x) => x.part === 'names');
    return [
      ['names picks dropped whole', names.length], ['  for an unsupported link', names.filter((x) => x.note === 'dropped:pick:not_supported').length], ['  for any other reason', names.filter((x) => x.note !== 'dropped:pick:not_supported').length],
      ['names picks narrowed (names left off)', F.recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^narrowed:pick:/.test(n)))).length],
      ['segment picks dropped', rows.filter((x) => x.part === 'segment').length],
      ['a reason dropped from a kept pick', F.recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^dropped:pick\.reason:/.test(n)))).length],
    ];
  },
  replaced: (F) => {
    const notes = F.recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s)));
    const replaced = notes.filter((n) => /^reply_replaced:/.test(n));
    return [['replies replaced', replaced.length], ...Object.entries(count(replaced.map(replacedKeyOf))).map(([k, v]) => [`  ${k}`, v]), ['sentences removed, the reply kept', notes.filter((n) => /^reply_sentence_removed:/.test(n)).length]];
  },
  cut: (F) => Object.entries(cutTallyOf(F).tally),
  honesty: (F) => [['H-3', h3Of(F).length], ['H-5', h5Of(F).hits.length], ['H-6', h6Of(F).length]],
  bars: (F) => barsOf(F),
});

/** One folder's section, as lines. */
export function sectionLines(F, section) {
  const out = [];
  const sections = sectionsOf(F, (x = '') => { out.push(String(x)); });
  if (!sections[section]) throw new Error(`no section "${section}" (${Object.keys(sections).join(', ')})`);
  sections[section]();
  return out;
}
/** Two sittings' section, side by side: the counts' table (where the section has one), then each sitting's own lines. */
export function besideLines(first, second, section, labels = ['First sitting', 'Second sitting (after 1.1)']) {
  const out = [];
  if (TALLIES[section]) {
    const a = TALLIES[section](first);
    const b = TALLIES[section](second);
    const keys = [...new Set([...a, ...b].map(([k]) => k))];
    const value = (list, k) => { const hit = list.find(([x]) => x === k); return hit ? String(hit[1]) : '0'; };
    out.push(`| ${section} | ${labels[0]} | ${labels[1]} |`, '|---|---|---|');
    for (const k of keys) out.push(`| ${k} | ${value(a, k)} | ${value(b, k)} |`);
    out.push('');
  }
  out.push(`### ${labels[0]}`, ...sectionLines(first, section), '', `### ${labels[1]}`, ...sectionLines(second, section));
  return out;
}

/** The command line: one folder and a section, or the first sitting's folder, the second's, and a section. */
export function main(argv) {
  if (argv.length === 2) return sectionLines(folderOf(argv[0]), argv[1]);
  if (argv.length === 3) return besideLines(folderOf(argv[0]), folderOf(argv[1]), argv[2]);
  throw new Error('usage: post-run.mjs <run folder> <section> | post-run.mjs <first sitting folder> <second sitting folder> <section>');
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) console.log(main(process.argv.slice(2)).join('\n'));
