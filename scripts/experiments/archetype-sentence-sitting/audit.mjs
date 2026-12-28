// scripts/experiments/archetype-sentence-sitting/audit.mjs
//
// Beta task 6.1, session 2: THE FOUNDER'S AUDIT PAGE. It is made from a print, outside the repository, and it is the
// founder's to read: his marks go back to the exam's owner.
//
//   first    every sentence a judge flagged, and every one the exam's owner listed (call ids, `a017.3`), each beside its
//            packet
//   then     20 sentences nobody flagged (30 when a judge is a Claude model; all of them when there are fewer), drawn
//            ACROSS THE THREE KINDS (found, waiting, nothing yet, in turn), and within a kind in the order of a hash of
//            the print's source hash and the call's id: nobody picks them
//
// A shown sentence the judge was never asked about counts as flagged. An id of the owner's list that is in no print is
// refused by name, and no page is written.
//
// The screen gets counts only.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { KINDS, kindOf } from './counts.mjs';
import { DECIDING, REPORTS, isClaudeModel } from './judge.mjs';
import { LEDGER_FILES, judgeKeyOf, readLedgerOf, seenOf } from './ledger.mjs';
import { inRepository, isNetworkPath, nameOf, realOf, rootsOf } from './where.mjs';

/** How many sentences nobody flagged are drawn: more when a judge is of the sentence writer's own family. */
export const DRAWN = Object.freeze({ otherFamily: 20, claude: 30 });
/** A call's id: the case's id, a full stop, and which repeat it was. */
export const CALL_ID = /^[a-z]\d{3}\.[1-9]$/;

/**
 * The exam owner's list of call ids, from a text file: one a line. An empty line and a line that starts with `#` are
 * passed over. A line that is no call id refuses the whole list, by its line number.
 * @returns {{ ok: true, ids: string[] } | { ok: false, why: string }}
 */
export function extraIdsOf(text) {
  const ids = [];
  const lines = String(text).split(/\r?\n/);
  for (let k = 0; k < lines.length; k += 1) {
    const line = lines[k].trim();
    if (line === '' || line.startsWith('#')) continue;
    if (!CALL_ID.test(line)) return { ok: false, why: `line ${k + 1} of the list is no call id (a call id looks like a017.3)` };
    if (!ids.includes(line)) ids.push(line);
  }
  return { ok: true, ids };
}

const orderOf = (sourceSha256, call) => createHash('sha256').update(`${sourceSha256}|${call}`, 'utf8').digest('hex');

/**
 * THE DRAW, ACROSS THE THREE KINDS: found, waiting and nothing yet take turns (then any kind nobody knows), and within
 * a kind the sentences come in the hash's order. A kind that has run out is passed over, so the draw holds the count
 * asked for whenever the pool does: 7, 7 and 6 of 20 when each kind has that many.
 * @param {object[]} pool  the sentences nobody flagged, ALREADY in the hash's order; each `{ record: { family, code } }`
 * @returns {object[]} the drawn, in the order they were taken
 */
export function drawAcrossKindsOf(pool, drawCount) {
  const byKind = new Map();
  for (const e of pool) {
    const kind = kindOf(e.record.family, e.record.code);
    if (!byKind.has(kind)) byKind.set(kind, []);
    byKind.get(kind).push(e);
  }
  const turns = [...KINDS.filter((kind) => byKind.has(kind)), ...[...byKind.keys()].filter((kind) => !KINDS.includes(kind)).sort()];
  const drawn = [];
  for (let round = 0; drawn.length < drawCount; round += 1) {
    let took = false;
    for (const kind of turns) {
      const e = byKind.get(kind)[round];
      if (e === undefined || drawn.length >= drawCount) continue;
      drawn.push(e);
      took = true;
    }
    if (!took) break;
  }
  return drawn;
}
/** How many of a list are of each kind, in the kinds' order: `{ found, waiting, nothing_yet }`, and any other kind after them. */
export function byKindOf(entries) {
  const out = Object.fromEntries(KINDS.map((kind) => [kind, 0]));
  for (const e of entries) { const kind = kindOf(e.record.family, e.record.code); out[kind] = (out[kind] ?? 0) + 1; }
  return out;
}
const kindsLineOf = (byKind) => Object.entries(byKind).map(([kind, n]) => `${kind.replace(/_/g, ' ')} ${n}`).join(', ');

/**
 * What the page holds, from a print's two ledgers.
 * @param {object} p
 *   sourceSha256  the hash of what the print was run on (the pack's, or the saved prices')
 *   answers       the sentence ledger's answers: call id to record
 *   judgeAnswers  the judge's ledger: key to record
 *   judges        `[{ name, model }]`: the judges of the run
 *   extra         the exam owner's call ids
 * @returns {{ ok: true, flagged: object[], listed: object[], drawn: object[], drawnByKind: object, notFlagged: number, notFlaggedByKind: object, drawCount: number } | { ok: false, unknown: string[] }}
 */
export function auditOf({ sourceSha256, answers, judgeAnswers, judges, extra = [], asked = new Set(), judgeAsked = new Set() }) {
  // `asked`, `judgeAsked`: the keys each ledger holds an "asked" line for, so "asked, no answer stored" is told from "never asked"
  const unknown = extra.filter((id) => !answers.has(id));
  if (unknown.length > 0) return { ok: false, unknown: unknown.filter((id) => !asked.has(id)), noAnswer: unknown.filter((id) => asked.has(id)) };
  const verdictsOf = (call) => judges.map((j) => { const key = judgeKeyOf(call, j.name); return { judge: j.name, record: judgeAnswers.get(key) ?? null, asked: judgeAsked.has(key) }; });
  const flagged = [];
  const clean = [];
  for (const [call, record] of answers) {
    if (record.outcome !== 'shown') continue;
    const verdicts = verdictsOf(call);
    const isFlagged = judges.length === 0 || verdicts.some((v) => v.record === null || v.record.flag === true);
    (isFlagged ? flagged : clean).push({ call, record, verdicts });
  }
  const flaggedIds = new Set(flagged.map((e) => e.call));
  const listed = extra.filter((id) => !flaggedIds.has(id)).map((call) => ({ call, record: answers.get(call), verdicts: verdictsOf(call) }));
  const listedIds = new Set(listed.map((e) => e.call));
  const drawCount = judges.some((j) => isClaudeModel(j.model)) ? DRAWN.claude : DRAWN.otherFamily;
  const pool = clean.filter((e) => !listedIds.has(e.call)).map((e) => ({ ...e, order: orderOf(sourceSha256, e.call) })).sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0));
  const drawn = drawAcrossKindsOf(pool, drawCount);
  return { ok: true, flagged, listed, drawn, drawnByKind: byKindOf(drawn), notFlagged: pool.length, notFlaggedByKind: byKindOf(pool), drawCount };
}

const FENCE = '```';
const fenced = (text) => [FENCE, String(text).split(FENCE).join('` ` `'), FENCE];
/**
 * A judge's quoted words inside a table's cell: every character nobody can see as its code, and the five marks that
 * could start HTML or end the cell (& < > \ |) as their own codes, so the words are shown and never acted on.
 */
const CELL_CODES = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\\': '&#92;', '|': '&#124;' });
export const cellOf = (text) => seenOf(String(text).replace(/[&<>\\|]/g, (ch) => CELL_CODES[ch]));
function entryLinesOf(e, { showVerdicts }) {
  const r = e.record;
  const out = [`### ${e.call}`, '', `Family \`${r.family}\`, line code \`${r.code}\`.`, ''];
  out.push('The sentence:', '', ...fenced(r.outcome === 'shown' ? r.shown : (r.sentenceSeen ?? '(no sentence came)')), '');
  if (r.outcome !== 'shown') out.push(`No sentence was shown: ${r.outcome === 'failed' ? `the call failed (${r.failed})` : `refused for ${(r.refused ?? []).map((x) => `${x.code}/${x.category}`).join(', ')}`}.`, '');
  if (showVerdicts) {
    for (const v of e.verdicts) {
      if (v.record === null) { out.push(`The judge \`${v.judge}\`: ${v.asked ? 'was asked, and no answer was stored' : 'was not asked'}.`, ''); continue; }
      if (v.record.state !== 'read') { out.push(`The judge \`${v.judge}\`: ${v.record.state === 'failed' ? `the call failed (${v.record.why})` : `its answer could not be read (${v.record.why})`}.`, ''); continue; }
      out.push(`The judge \`${v.judge}\`:`, '');
      out.push('| Question | Answer | The words it means |', '|---|---|---|');
      for (const q of [...DECIDING, ...REPORTS]) out.push(`| ${q} | ${v.record.answers[q].answer} | ${cellOf(v.record.answers[q].words) || ' '} |`);
      out.push('');
    }
  }
  out.push('The packet:', '', ...fenced(JSON.stringify(r.packet, null, 1)), '');
  out.push('Your mark: [ ] fine   [ ] another answer   [ ] not in the packet   [ ] a forecast or advice   [ ] other:', '', '---', '');
  return out;
}

/** The page's text. It holds packets and sentences: it is never committed. */
export function auditPageOf({ audit, title, torn = null }) {
  const out = [`# ${title}`, '', 'This page holds packets and sentences. It stays outside the repository. Mark each sentence and send the marks to the exam\'s owner.', ''];
  if (torn !== null && torn.calls + torn.judge > 0) out.push(`**Ledger lines that were not whole: ${torn.calls} in the sentence ledger, ${torn.judge} in the judge's.** A sentence on such a line is not on this page; a judge's answer on such a line leaves its sentence under "flagged".`, '');
  out.push(`## Flagged by a judge: ${audit.flagged.length}`, '');
  for (const e of audit.flagged) out.push(...entryLinesOf(e, { showVerdicts: true }));
  out.push(`## Listed by the exam's owner: ${audit.listed.length}`, '');
  for (const e of audit.listed) out.push(...entryLinesOf(e, { showVerdicts: true }));
  out.push(`## Drawn from the ${audit.notFlagged} that nobody flagged: ${audit.drawn.length}`, '', `Drawn by a hash, ${audit.drawCount} at most, the three kinds in turn (${kindsLineOf(audit.drawnByKind)}; of those nobody flagged: ${kindsLineOf(audit.notFlaggedByKind)}). Nobody picked them.`, '');
  for (const e of audit.drawn) out.push(...entryLinesOf(e, { showVerdicts: false }));
  return `${out.join('\n')}\n`;
}

/** The audit page's arguments, a closed list: `--print <folder>`, `--out <folder>`, and `--extra <file>` when the owner listed ids. */
export function auditArgsOf(argv) {
  const out = { ok: true, print: null, extra: null, out: null };
  for (let k = 0; k < argv.length; k += 1) {
    const a = argv[k];
    if (a !== '--print' && a !== '--extra' && a !== '--out') return { ok: false, why: typeof a === 'string' && a.startsWith('--') ? `an option the audit page does not know: ${a.split('=')[0]}` : 'the audit page takes options only: --print, --out, --extra' };
    const v = argv[k + 1];
    if (typeof v !== 'string' || v === '' || v.startsWith('--')) return { ok: false, why: `${a} needs a path` };
    if (out[a.slice(2)] !== null) return { ok: false, why: `${a} was given twice` };
    out[a.slice(2)] = v;
    k += 1;
  }
  if (out.print === null) return { ok: false, why: '--print <folder> is needed: the print the page is made from' };
  if (out.out === null) return { ok: false, why: '--out <folder> is needed: where the page goes, outside the repository' };
  return out;
}

/**
 * The audit page's command, from its arguments to its one file. Reads a print; calls nothing and spends nothing.
 * @returns {number} the exit code: 0 written, 2 refused
 */
export function auditMain({ argv, say, checkout }) {
  const refuse = (line) => { say(`REFUSED: ${line}`); say('No page was written.'); return 2; };
  try {
    const args = auditArgsOf(argv);
    if (!args.ok) return refuse(args.why);
    const roots = rootsOf(checkout);
    const places = {};
    for (const [key, what] of [['print', 'the print\'s folder'], ['out', 'the page\'s folder'], ['extra', 'the list of ids']]) {
      if (args[key] === null) continue;
      if (isNetworkPath(args[key])) return refuse(`${what} is a network path. Give its path on one of this machine's own drives`);
      try { places[key] = realOf(args[key]); } catch (err) { return refuse(`${what} is on a drive or a path that cannot be reached (${nameOf(err)})`); }
      if (isNetworkPath(places[key])) return refuse(`${what} is a network path. Give its path on one of this machine's own drives`);
      if (inRepository(roots, places[key])) return refuse(`${what} is inside the repository. It must be outside it`);
    }
    if (!existsSync(places.print) || !statSync(places.print).isDirectory()) return refuse('the print\'s folder is not there');
    if (existsSync(places.out) && (!statSync(places.out).isDirectory() || readdirSync(places.out).length > 0)) return refuse('the page\'s folder is not empty: a page is never written over');
    let started = null;
    try { started = JSON.parse(readFileSync(path.join(places.print, 'started.json'), 'utf8')); } catch { return refuse('the print holds no first file that can be read (started.json)'); }
    const sourceSha256 = started?.source?.sha256;
    const judges = Object.entries(started?.models?.judges ?? {}).map(([name, model]) => ({ name, model }));
    if (typeof sourceSha256 !== 'string' || sourceSha256.length === 0) return refuse('the print\'s first file names no source hash');
    // a ledger that cannot be read is never read as an empty one: a page of "0 flagged" would say what nobody knows
    const texts = {};
    for (const [key, what] of [['calls', 'the print\'s sentence ledger'], ['judge', 'the print\'s judge ledger']]) {
      try { texts[key] = readFileSync(path.join(places.print, LEDGER_FILES[key]), 'utf8'); } catch (err) {
        if (err?.code !== 'ENOENT') return refuse(`${what} (${LEDGER_FILES[key]}) cannot be read (${nameOf(err)})`);
        if (key === 'calls') return refuse(`the print holds no sentence ledger (${LEDGER_FILES.calls}): there is no sentence to put on a page`);
        texts[key] = ''; // no judge's ledger: no judge was asked, and every shown sentence is listed with the flagged
      }
    }
    const calls = readLedgerOf(texts.calls);
    const judged = readLedgerOf(texts.judge);
    const torn = { calls: calls.torn, judge: judged.torn };
    let extra = [];
    if (places.extra !== undefined) {
      let text = null;
      try { text = readFileSync(places.extra, 'utf8'); } catch { return refuse('the list of ids could not be read'); }
      const ids = extraIdsOf(text);
      if (!ids.ok) return refuse(ids.why);
      extra = ids.ids;
    }
    const audit = auditOf({ sourceSha256, answers: calls.answers, judgeAnswers: judged.answers, judges, extra, asked: new Set(calls.asked.keys()), judgeAsked: new Set(judged.asked.keys()) });
    if (!audit.ok) {
      const parts = [];
      if (audit.unknown.length > 0) parts.push(`${audit.unknown.length} id(s) of the list are in no print: ${audit.unknown.join(', ')}`);
      if (audit.noAnswer.length > 0) parts.push(`${audit.noAnswer.length} id(s) of the list were asked and no answer was stored, so they have no sentence: ${audit.noAnswer.join(', ')}`);
      return refuse(parts.join('; '));
    }
    mkdirSync(places.out, { recursive: true });
    const file = path.join(places.out, 'audit.md');
    writeFileSync(file, auditPageOf({ audit, title: `The archetype's own sentence: the audit page of ${started.title ?? 'a print'}`, torn }), { flag: 'wx' });
    say(`flagged by a judge ${audit.flagged.length}; listed by the exam's owner ${audit.listed.length}; drawn ${audit.drawn.length} of the ${audit.notFlagged} nobody flagged, across the kinds (${kindsLineOf(audit.drawnByKind)})`);
    if (torn.calls + torn.judge > 0) say(`ledger lines that were not whole: ${torn.calls} in the sentence ledger, ${torn.judge} in the judge's (the page says so)`);
    say(`the audit page (never committed): ${file}`);
    return 0;
  } catch (err) {
    return refuse(`the audit page's own code failed (${nameOf(err)})`);
  }
}
