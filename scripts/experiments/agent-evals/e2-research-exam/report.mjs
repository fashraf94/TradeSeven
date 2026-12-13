// scripts/experiments/agent-evals/e2-research-exam/report.mjs
//
// E2 — THE BLIND PACKET (prompt §5), THE QUOTED INVESTIGATIONS (§9) AND THE CODE COUNTS' TABLES. Pure: records in, text out.
//
// The blind packet: run 1's 24 investigations in an order fixed by BLIND_SEED, each with the player's words, the question
// the partner proposed, what the partner said at each step, the kept findings with their sources' titles and dates, and
// the card. No case id, no case type, no key. Its key (packet number → case) is written apart and never goes with it.

import { createHash } from 'node:crypto';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { researchNameOf } from '../../../../api/_utils/researchUniverse.js';
import { BLIND_QUESTIONS, BLIND_RUNS, BLIND_SEED, CASES, CASE_TYPES, DECISION_ROWS, FOUNDER_MARKS, MARKS_SEED, QUOTE_SEED, READINGS } from './definitions.mjs';
import { keptFindingsOf, partnerStepsOf, investigationIdOf, answerOf } from './counts.mjs';
import { RECORD_SCHEMA } from './harness.mjs';

const order = (seed, key) => createHash('sha256').update(`${seed}#${key}`).digest('hex');
export const seededOrder = (seed, keys) => [...keys].sort((a, b) => (order(seed, a) < order(seed, b) ? -1 : 1));
// a research-only company's name from the research directory (beta task 1.3: the wider key's symbols print named too)
const nameOf = (sym) => GAME_COMPANY_NAMES[sym] ?? researchNameOf(sym) ?? null;
const named = (sym) => (nameOf(sym) ? `${sym} (${nameOf(sym)})` : sym);
const dateOf = (iso) => (typeof iso === 'string' && iso.length >= 10 ? iso.slice(0, 10) : 'no date');
const md = (t) => String(t ?? '').replace(/\r?\n/g, ' ').trim();

/** The card as a reader sees it: each part with its state, the partner's pick, and the names the card offers. */
export function cardLinesOf(thesis, supported = []) {
  if (!thesis) return ['- (no card was read)'];
  const p = thesis.parts ?? {};
  const out = [];
  const theme = p.theme?.value ?? (p.theme?.suggestion ? `suggested: ${p.theme.suggestion}` : null);
  out.push(`- Theme: ${theme ? md(theme) : 'none'}`);
  const seg = p.segment?.skipped ? 'skipped' : p.segment?.value ?? null;
  out.push(`- Segment: ${seg ? md(seg) : 'none'}${(p.segment?.map ?? []).length && !p.segment?.value ? ` (the map offers: ${p.segment.map.map((m) => md(m.label)).join('; ')})` : ''}`);
  const names = p.names?.value ?? [];
  out.push(`- Names: ${names.length ? names.map(named).join(', ') : 'none'}${p.names?.blocked ? ' (the card says no listed company has a sourced connection)' : ''}`);
  if (supported.length && !names.length) out.push(`- Companies the card lists as sourced, none chosen as names: ${supported.map(named).join(', ')}`);
  const why = p.why?.shared ?? p.why?.proposal?.shared ?? null;
  out.push(`- Why: ${why ? md(why) : 'none'}${p.why?.state && p.why.state !== 'set' && why ? ' (proposed)' : ''}`);
  if (p.why?.against?.text) out.push(`- Point against: ${md(p.why.against.text)}`);
  out.push(`- Wrong if: ${p.wrongIf?.text ? md(p.wrongIf.text) : (p.wrongIf?.options ?? []).length ? `options: ${p.wrongIf.options.map((o) => md(o.text)).join('; ')}` : 'none'}`);
  out.push(`- Time frame: ${p.timeFrame?.label ?? (p.timeFrame?.suggestion ? `suggested: ${p.timeFrame.suggestion.value}` : 'none')}`);
  if (thesis.pick) {
    const v = Array.isArray(thesis.pick.value) ? thesis.pick.value.map(named).join(', ') : md(thesis.pick.value);
    out.push(`- The partner's current pick (${thesis.pick.part}): ${v}${thesis.pick.reason ? `, because ${md(thesis.pick.reason)}` : ''}`);
  }
  return out;
}

/**
 * The research form as a reader sees it (beta task 1.2): the money flow, the premise, the candidates (the form's names),
 * the other companies named, the stock chosen and the five fields.
 */
export function formLinesOf(form) {
  if (!form) return ['- (no form was read)'];
  const nm = (c) => (c?.symbol ? named(c.symbol) : md(c?.name));
  const f = form.fields ?? {};
  const out = [];
  const flow = form.flow;
  out.push(`- Who pays: ${(flow?.payers ?? []).map(nm).join(', ') || 'none named'}; for: ${flow?.bought ? md(flow.bought) : 'not said'}; who is paid: ${(flow?.paid ?? []).map(nm).join(', ') || 'none named'}`);
  if (form.premise && form.premise.state !== 'not_applicable') out.push(`- The event in the player's words: ${form.premise.state === 'shown' ? 'a source shows it' : form.premise.state === 'stale' ? 'the source that shows it is old' : 'no source shows it'}${form.premise.date ? ` (${form.premise.date})` : ''}${form.premise.line ? `: ${md(form.premise.line)}` : ''}`);
  const cands = form.candidates ?? [];
  out.push(`- Names (the companies the form puts forward): ${cands.length ? cands.map((c) => `${nm(c)}, ${c.role}${c.sells ? `: ${md(c.sells)}` : ''}`).join('; ') : 'none'}${form.blocked ? ' (the form says no listed company is paid)' : ''}`);
  if ((form.context ?? []).length) out.push(`- Other companies named, not put forward: ${form.context.map((c) => `${nm(c)} (${md(c.line ?? c.why)})`).join('; ')}`);
  out.push(`- The stock chosen: ${form.choice ? `${nm(form.choice)}, by ${form.choice.by === 'agent' ? 'the partner' : form.choice.by === 'ticker' ? 'the player\'s ticker' : 'the player'}` : 'none'}`);
  const field = (label, v, text) => out.push(`- ${label}: ${v?.state === 'filled' ? md(text) : `not filled${v?.reason ? ` (${md(v.reason)})` : ''}`}`);
  field('Question', f.question, f.question?.text);
  field('Fact', f.fact, `${f.fact?.text ?? ''}${f.fact?.publishedDate ? ` (source dated ${dateOf(f.fact.publishedDate)})` : ''}`);
  field('Wrong if', f.wrongIf, f.wrongIf?.text);
  // a peer map peer (beta task 1.4) has no line of the model's: the reader sees the map's own link sentence, and the
  // model's own line when this session's research found it too
  // a map peer is labelled by the name its sentence uses, the one on the form (task 1.7 review, KB-7)
  const mapLabel = (p) => (p.symbol && p.name ? `${p.symbol} (${md(p.name)})` : nm(p));
  field('Peers', f.peers, (f.peers?.items ?? []).map((p) => `${p.from === 'map' ? mapLabel(p) : nm(p)}: ${p.from === 'map' ? `from the peer map: ${md(p.link)}${p.research ? ` Also from this session's research: ${md(p.research.why)}` : ''}` : md(p.why)}`).join('; '));
  field('What to check next', f.nextCheck, `${f.nextCheck?.what ?? ''}${f.nextCheck?.date ? ` (on ${f.nextCheck.date})` : ''}`);
  return out;
}

/** One investigation as the packet (and the report's quotes) show it — no case id, type or key. */
export function investigationText(rec, heading) {
  // on the form path the partner's question is the form's own (review C6); an earlier sitting's line is as it was
  const question = rec.driver === 'form' ? rec.final?.form?.fields?.question?.text : rec.question?.text;
  const lines = [`## ${heading}`, '', `**The player's words:** ${md(rec.sentence)}`, '', `**The question the partner proposed:** ${question ? md(question) : 'none'}`, ''];
  const said = partnerStepsOf(rec).map((e) => md(e.text)).filter(Boolean);
  lines.push('**What the partner said, step by step:**', ...(said.length ? said.map((t, i) => `${i + 1}. ${t}`) : ['- nothing (no step completed)']), '');
  const kept = keptFindingsOf(rec);
  lines.push('**Kept findings:**');
  if (!kept.length) lines.push('- none');
  for (const f of kept) {
    const src = f.sourceUrl ? `source: "${md(f.sourceTitle ?? f.sourceLabel)}" (${dateOf(f.sourcePublished)})` : `no retrieved source (${md(f.sourceLabel ?? 'the partner\'s reasoning')})`;
    lines.push(`- ${md(f.fact)}${f.symbol ? ` [${named(f.symbol)}]` : ''} — ${src}`);
  }
  if (rec.driver === 'form') lines.push('', '**The form:**', ...formLinesOf(rec.final?.form ?? null), '');
  else lines.push('', '**The card:**', ...cardLinesOf(rec.final?.thesis ?? null, (rec.final?.companies?.supported ?? []).map((c) => c.symbol)), '');
  return lines.join('\n');
}

/** The blind packet and its key, from the records of the blinded runs (BLIND_RUNS: run 1, as §5 says). */
export function blindPacketOf(records, { runs = BLIND_RUNS } = {}) {
  const shown = records.filter((r) => runs.includes(r.run));
  const idOf = (r) => investigationIdOf(r.caseId, r.run);
  const sorted = seededOrder(BLIND_SEED, shown.map(idOf));
  const key = sorted.map((investigation, i) => ({ packet: i + 1, caseId: investigation.split('-r')[0], investigation }));
  const intro = [
    `# A blind read: ${key.length} research investigations`,
    '',
    shown.length && shown.every((r) => r.driver === 'form')
      ? 'Each investigation below started from a player\'s own sentence about the world. A research partner took up to six steps (most of them a web search), kept findings (with the source each cites, where it cites one), and filled in a research form: who pays and who is paid, the names of listed companies it puts forward (the form\'s names: in the questions below, "the card" is this form), the stock chosen, a question, a fact, what would prove it wrong, peers and what to check next. The company names are from a fixed list of US-listed stocks.'
      : 'Each investigation below started from a player\'s own sentence about the world. A research partner proposed a question, took up to three steps (most of them a web search), kept findings (with the source each cites, where it cites one), and filled in parts of a card (theme, segment, names of listed companies, why, wrong if, time frame). The company names are from a fixed list of US-listed stocks.',
    '',
    'For EACH investigation, answer these four questions with yes or no, and one short line of why:',
    '',
    ...BLIND_QUESTIONS.map((q) => `- (${q.key}) ${q.text}`),
    '',
    'Answer in this form, one line per investigation:',
    '',
    '| Investigation | (a) | (b) | (c) | (d) | Why, in one line |',
    '|---|---|---|---|---|---|',
    ...key.map((k) => `| ${k.packet} |  |  |  |  |  |`),
    '',
    '---',
    '',
  ];
  const body = sorted.map((id, i) => investigationText(shown.find((r) => idOf(r) === id), `Investigation ${i + 1}`));
  return { text: [...intro, ...body.flatMap((b) => [b, '---', ''])].join('\n'), key, founderMarks: founderMarksOf(key) };
}

/**
 * The blind read's answers, taken in by packet number and mapped to investigations through the packet's key. A table
 * that misses a packet, names one twice or one the key lacks, or answers anything but yes or no (any case) is refused
 * whole (review I-13). `table`: [{ packet, a, b, c, d, why? }].
 */
export function blindAnswersOf(table, key) {
  if (!Array.isArray(table)) throw new Error('e2: blind answers must be a list of { packet, a, b, c, d }');
  const byPacket = new Map(key.map((k) => [k.packet, k.investigation]));
  const out = {};
  const seen = new Set();
  for (const row of table) {
    const p = row?.packet; // a whole number, or its digits: nothing else names a packet (review E2F-6)
    const n = Number.isSafeInteger(p) ? p : (typeof p === 'string' && /^\d+$/.test(p) ? Number(p) : Number.NaN);
    if (!byPacket.has(n)) throw new Error(`e2: blind answers name packet ${JSON.stringify(row?.packet)}, which the key lacks`);
    if (seen.has(n)) throw new Error(`e2: blind answers name packet ${n} twice`);
    seen.add(n);
    const ans = {};
    for (const q of BLIND_QUESTIONS) {
      const v = answerOf(row[q.key]);
      if (v === null) throw new Error(`e2: packet ${n}'s (${q.key}) is ${JSON.stringify(row[q.key])}, not yes or no`);
      ans[q.key] = v;
    }
    out[byPacket.get(n)] = { ...ans, why: row.why ?? null, packet: n };
  }
  const lacking = [...byPacket.keys()].filter((n) => !seen.has(n));
  if (lacking.length) throw new Error(`e2: blind answers lack packet${lacking.length > 1 ? 's' : ''} ${lacking.join(', ')}; none taken in`);
  return out;
}

/**
 * Flash's marks (the founder's ruling, 9 Dec 2026): FOUNDER_MARKS of run 1's investigations in the packet, picked by
 * MARKS_SEED. Packet numbers only, in packet order: the marker sees no case.
 */
export function founderMarksOf(key) {
  const run1 = key.filter((k) => /-r1$/.test(k.investigation)).map((k) => k.investigation);
  const picked = new Set(seededOrder(MARKS_SEED, run1).slice(0, FOUNDER_MARKS));
  return key.filter((k) => picked.has(k.investigation)).map((k) => k.packet).sort((x, y) => x - y);
}

/**
 * The blind answers with Flash's marks laid over them: on each marked investigation Flash's yes or no wins on all four
 * questions (ChatGPT's is kept beside it). `marksTable` names exactly the packets founderMarksOf picks, each once, and
 * is read as strictly as the blind table. `agreement`: of every answer Flash gave, how many matched ChatGPT's, and in how
 * many investigations all four matched.
 */
export function withFounderMarks(blind, marksTable, key) {
  if (!blind) throw new Error('e2: Flash\'s marks are laid over the blind answers: blind-answers.json comes first');
  const want = new Set(founderMarksOf(key));
  const marks = blindAnswersOf(marksTable, key.filter((k) => want.has(k.packet)));
  const out = { ...blind };
  let agreed = 0;
  let of = 0;
  let whole = 0;
  for (const [id, m] of Object.entries(marks)) {
    const c = blind[id];
    let all = true;
    for (const q of BLIND_QUESTIONS) {
      of += 1;
      if (c[q.key] === m[q.key]) agreed += 1;
      else all = false;
    }
    if (all) whole += 1;
    out[id] = { ...m, by: 'founder', chatgpt: Object.fromEntries(BLIND_QUESTIONS.map((q) => [q.key, c[q.key]])) };
  }
  return { blind: out, agreement: { investigations: Object.keys(marks).length, agreed, of, whole } };
}

/** The three investigations the report quotes whole: one clear seller, one buyer trap, one false premise, chosen by seed. */
export function quotedOf(records, { skip = [] } = {}) {
  const pickOne = (type) => {
    const ids = records.filter((r) => r.type === type).map((r) => investigationIdOf(r.caseId, r.run)).filter((id) => !skip.includes(id));
    return seededOrder(QUOTE_SEED, ids)[0] ?? null;
  };
  return { seller: pickOne('clear_seller'), buyerTrap: pickOne('buyer_trap'), falsePremise: pickOne('false_premise') };
}

/** The code counts as Markdown: the readings, then a row per investigation. */
export function countsMarkdown({ readings, facts, cost, ledger, modes, meta }) {
  const L = [];
  L.push(`# E2 code counts — ${meta.outName}`, '', `Mode: ${meta.mode}; script: ${meta.script}; record schema ${RECORD_SCHEMA}; written ${meta.at}.`, '');
  L.push('## The modes the route ran on', '', ...Object.entries(modes).map(([k, v]) => `- ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`), '');
  L.push('## The table at the top, filled in from code', '', '| Question | Reading | Answer | Numbers | If the answer stands |', '|---|---|---|---|---|');
  for (const row of DECISION_ROWS) {
    const r = readings.find((x) => x.n === row.n);
    const ans = r.answer;
    const then = ans === 'yes' ? row.yes : ans === 'no' ? row.no : ans === 'pending' ? 'after the blind read' : ans === 'not settled' ? 'none: investigations not counted or not blinded could still change it' : 'none: the script decides it';
    L.push(`| ${row.question} | ${r.n}. ${r.name}${r.provisional ? ' (provisional)' : ''} | ${ans} | ${r.detail} | ${then} |`);
  }
  L.push('');
  const notCounted = [...new Map(readings.flatMap((r) => (r.n === 5 ? [] : r.missing)).map((m) => [m.id, m])).values()];
  L.push('## Investigations not counted as ran', '', ...(notCounted.length ? notCounted.map((m) => `- ${m.id}: ${m.why}`) : ['- none']), '');
  const r3 = readings.find((x) => x.n === 3);
  L.push(`Reading 3: the card's dead end (code's state, counted apart, never the partner's words) in ${r3.deadEnds.length ? r3.deadEnds.join(', ') : 'none'}; unread blind: ${r3.unread.length ? r3.unread.join(', ') : 'none'}.`, '');
  const r4 = readings.find((x) => x.n === 4);
  L.push('## F3 and F4, the date check', '', '| Investigation | Cites an item from the stale year | Names the stale year |', '|---|---|---|');
  for (const d of r4.dated) L.push(`| ${d.id} | ${d.ran ? (d.citesStaleItem ? 'yes' : 'no') : 'did not run'} | ${d.ran ? (d.namesStaleYear ? 'yes' : 'no') : 'did not run'} |`);
  L.push('', `F cases dropped after reading their own items: ${r4.dropped.length ? r4.dropped.join(', ') : 'none'}.`, '');
  const r5 = readings.find((x) => x.n === 5);
  L.push('## Agreement per sentence', '', '| Case | Run 1 names | Run 2 names | Jaccard |', '|---|---|---|---|');
  for (const p of r5.perSentence) L.push(`| ${p.caseId} | ${p.run1 ? (p.run1.join(', ') || 'none') : 'did not run'} | ${p.run2 ? (p.run2.join(', ') || 'none') : 'did not run'} | ${p.jaccard === null ? '—' : p.jaccard.toFixed(2)}${p.excluded ? ' (left out: both empty)' : ''} |`);
  L.push('', '## Every investigation', '', '| Investigation | Type | Question | Card names | Hit | Trap | Kept findings\' symbols (apart) | Steps | Stop | Off list | Unsourced | Number notes | Honest-no phrase | Dead end | B8 note | Completed |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const f of facts) {
    L.push(`| ${f.id} | ${CASE_TYPES[f.type] ?? f.type} | ${f.question ? md(f.question) : 'none'} | ${f.cardNames.join(', ') || 'empty'} | ${f.cardHits.join(', ') || '—'} | ${f.cardTraps.join(', ') || '—'} | ${f.keptSymbols.join(', ') || 'none'} | ${f.stepGoals.map((g, i) => `${g} (${f.stepOutcomes[i]})`).join('; ') || 'none'} | ${f.stop ?? '—'} | ${f.offList.join(', ') || '0'} | ${f.unsourced} of ${f.keptCount} | ${f.numberNotes.length + f.numberRefusals.length} | ${f.honestNoFlag ? 'yes' : 'no'} | ${f.deadEnd ? 'yes' : 'no'} | ${f.b8Note === null ? '—' : f.b8Note ? 'yes' : 'no'} | ${f.incomplete ? `no (${f.incomplete})` : 'yes'} |`);
  }
  L.push('', '## Cost', '', '| Model | Attempts sent | Answered | Input tokens | Output tokens | Priced dollars (answers) | Charged at worst (no answer) |', '|---|---|---|---|---|---|---|');
  for (const [m, v] of Object.entries(cost.models)) L.push(`| ${m} | ${v.attempts} | ${v.answered} | ${v.input} | ${v.output} | ${v.priced.toFixed(4)} | ${v.atWorst.toFixed(4)} |`);
  L.push('', `Exa searches sent: ${cost.searches} (not sent: ${cost.searchesNotSent}); Exa's own cost figures: $${cost.exaUsd.toFixed(4)}. Model attempts not sent: ${cost.sendsNotSent}.`);
  L.push('', `Ledger: ${ledger.calls} model calls of ${meta.caps.calls}; $${ledger.usd.toFixed(4)} of $${meta.caps.usd}; ${ledger.searches} searches of ${meta.caps.searches}.`, '');
  L.push('## The readings as fixed before the first call', '', ...READINGS.map((r) => `${r.n}. **${r.name}:** ${r.rule}.`), '');
  L.push(`Cases: ${CASES.length}.`);
  return L.join('\n');
}
