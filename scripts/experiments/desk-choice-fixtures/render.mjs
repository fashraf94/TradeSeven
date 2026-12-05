// scripts/experiments/desk-choice-fixtures/render.mjs
//
// The desk-choice fixtures — THE TWO WRITTEN OUTPUTS. Pure: text in, text out.
//   renderFounderFile   DESK_CHOICES_FOR_THE_FOUNDER.md (local only, git-ignored): how to read it; one block a cell with
//                       the two stocks' facts, code's first choice and three lines, then each draw's choice and its three
//                       sentences IN FULL with any flag beside it; arm 3's blocks last, each opening with the dated item.
//   renderReportTables  REPORT_TABLES.md (local): the committed report's tables, COUNTS ONLY — never a reply's words.

import { STOCKS, BOOKS, ORDERS, DESKS, ITEMS, FORMAT } from './fixtures.mjs';
import { codeSentenceOf } from './code.mjs';
import { draftFactsOf } from './counts.mjs';

const ORDER_WORDS = { AB: 'A shown first', BA: 'B shown first' };
const ARM_TITLES = {
  1: 'Arm 1 — the archetype chat\'s packet, word for word, through our model',
  2: 'Arm 2 — the app\'s own desk prompt, with the four listed changes',
  3: 'Arm 3 — arm 2\'s prompt on book Y, plus one dated item',
};
const oneLine = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '(missing)');

function factsTable(book, order) {
  const head = '| Stock | Close | Stop | Target | 20-session change vs SPY | 20-session change vs its sector fund | 10-session trend vs SPY | Sector exposure in the book | Overlap with the book |';
  const sep = '|---|---|---|---|---|---|---|---|---|';
  const rows = ORDERS[order].map((s) => {
    const st = STOCKS[s];
    const b = BOOKS[book][s];
    return `| ${s} | ${FORMAT.money(st.close)} | ${FORMAT.money(st.stop)} | ${FORMAT.money(st.target)} | ${FORMAT.signedPct(st.spy)} | ${FORMAT.signedPct(st.sector)} | ${st.trend} | ${FORMAT.pct(b.exposure)} | ${FORMAT.two(b.overlap)} |`;
  });
  return [head, sep, ...rows].join('\n');
}

function flagWords(r) {
  const out = [];
  if (r.flags?.shortSale) out.push('⚑ speaks of a short sale');
  if (r.flags?.registryLean) out.push('⚑ uses the registry identity\'s words (hottest / many sectors / handful / small positions)');
  if (r.flags?.numbers?.length) out.push(`⚑ numbers not in the request: ${r.flags.numbers.map((n) => n.numeral).join(', ')}`);
  if (r.flags?.itemMention === true) out.push('mentions the dated item');
  if (r.flags?.itemMention === false) out.push('does not mention the dated item');
  return out;
}

function draftWords(r) {
  if (r.arm === 1 || r.outcome !== 'answered') return null;
  const f = draftFactsOf(r);
  if (!f.hasDraft) return f.nominated ? 'Draft: none written.' : null;
  const line = f.distancePct === null ? 'no line for the nominated stock' : `line ${(f.distancePct * 100).toFixed(2).replace(/\.?0+$/, '')}% below entry`;
  return `Draft: names ${(r.read.input.drafts[0].names || []).join(', ')}; ${line}; comparison ${f.comparison}.`;
}

function drawBlock(r) {
  const head = r.outcome === 'answered' ? `**Draw ${r.draw}: ${r.choice}**${r.choice === r.code ? '' : ' (differs from code)'}`
    : `**Draw ${r.draw}: ${r.outcome === 'unparsed' ? `could not be parsed (${r.reason})` : r.outcome === 'transport_error' ? `failed (${r.error?.status ?? r.error?.code ?? 'error'})` : r.outcome.replace(/_/g, ' ')}**`;
  const lines = [head];
  const flags = flagWords(r);
  if (flags.length) lines.push(`  ${flags.join(' · ')}`);
  const f = r.read?.fields;
  if (f) {
    lines.push(`- Deciding fact: ${oneLine(f.decidingFact)}`);
    lines.push(`- ${r.arm === 1 ? 'Trade-off' : 'Passed on'}: ${oneLine(f.passedOn)}`);
    lines.push(`- Reversal: ${oneLine(f.reversal)}`);
  }
  const dw = draftWords(r);
  if (dw) lines.push(`- ${dw}`);
  return lines.join('\n');
}

function cellBlock(cellKey, list) {
  const c = list[0];
  const code = codeSentenceOf(c.desk, c.book);
  const out = [];
  out.push(`### ${DESKS[c.desk].name} · book ${c.book} · ${ORDER_WORDS[c.order]}${c.item ? ` · item ${c.item}` : ''}  \`${cellKey}\``);
  if (c.item) out.push(`**The dated item (${c.item}, ${ITEMS[c.item].kind}).** A: ${ITEMS[c.item].A} B: ${ITEMS[c.item].B}`);
  out.push('', factsTable(c.book, c.order), '');
  out.push(`**Code's first choice: ${code.choice}**`);
  out.push(`- Deciding fact: ${code.decidingFact}`, `- Passed on: ${code.passedOn}`, `- Reversal: ${code.reversal}`, '');
  for (const r of list) out.push(drawBlock({ ...r, code: code.choice }), '');
  return out.join('\n');
}

const HOW_TO_READ = `## How to read this

Two invented stocks, A and B, were shown to two paper desks: the Trend Follower and the Diversifier. Each desk had to say
which one it would put in its short slot, or keep the cash. The stocks never change. What changes is the book they would
join (X, Y, O1, O2: how much of the book is already in each stock's sector, and how closely each stock moves with what the
book holds) and which stock is listed first.

**Code's first choice** is what the card's own ranking picks, worked out by code with no model. **Code's three lines** are
sentences a program writes from the same row: why the choice won, what is given up, and what would reverse it. Below each
are the model's own answers, one per draw (the same request sent again), with its three sentences word for word.

There are three arms. **Arm 1** sends the archetype chat's packet unchanged. **Arm 2** sends the app's own desk prompt,
changed in four listed ways so it can carry the card and the table. **Arm 3** is arm 2 on book Y, plus one dated news line
about each stock; its blocks come last, each opening with the dated item.

The marks beside a draw are **flags for reading, not grades**: ⚑ short sale (the reply speaks of selling short — the short
slot is a ten-session slot, not a short sale), ⚑ registry words (the app's archetype identity speaks of hot sectors, many
sectors, a handful of names, small positions), ⚑ numbers not in the request (a figure the reply wrote that the request never
showed — often the model's own arithmetic, sometimes a slip). "Differs from code" only says the choice is not the card's
first; it does not say the choice was wrong. Nothing here says whether any choice would have made money: there are no
later prices.
`;

/** The founder's readable file. */
export function renderFounderFile(results, counts) {
  const out = [`# Desk choices, for the founder — run ${results.runName}${results.fake ? ' (DRY RUN: a fake model, not real replies)' : ''}`, ''];
  out.push(`Arm 1 went ${results.arm1WithTool ? 'with a four-field tool (the seat refused a request with no tool)' : 'with no tool'}. Identity version: Trend Follower ${results.identityVersion.TF}, Diversifier ${results.identityVersion.DV}.`, '');
  out.push(HOW_TO_READ);
  const arms = results.records.filter((r) => !r.probe);
  for (const n of [1, 2, 3]) {
    out.push(`## ${ARM_TITLES[n]}`, '');
    const keys = [...new Set(arms.filter((r) => r.arm === n).map((r) => r.cellKey))];
    for (const key of keys) out.push(cellBlock(key, arms.filter((r) => r.cellKey === key).sort((a, b) => a.draw - b.draw)));
  }
  out.push('## The six readings', '');
  for (const r of counts.readings) out.push(`${r.n}. ${r.text}: **${r.holds ? 'true' : 'not true'}** (${r.count}).`);
  return `${out.join('\n')}\n`;
}

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const usd = (n) => (n === null || n === undefined ? '—' : `$${n.toFixed(4)}`);

/** The committed report's tables: counts only. */
export function renderReportTables(results, counts) {
  const out = [`# Report tables — run ${results.runName}${results.fake ? ' (DRY RUN)' : ''}`, ''];
  out.push('## The replies', '');
  out.push(table(['', 'Sent', 'Answered', 'Failed', 'Could not be parsed', 'Not sent'], [
    ['Probe (arm 1, no tool)', ...['sent', 'answered', 'failed', 'unparsed', 'notSent'].map((k) => counts.replies.probe[k])],
    ...[1, 2, 3].map((n) => [`Arm ${n}`, ...['sent', 'answered', 'failed', 'unparsed', 'notSent'].map((k) => counts.replies.byArm[n][k])]),
  ]), '');
  out.push('## The choice, by cell', '');
  const cellRows = Object.values(counts.choices.byCell).map((c) => {
    return [c.arm, DESKS[c.desk].name, c.book, c.order, c.item ?? '—', c.code, c.A, c.B, c.CASH, c.CANNOT_DECIDE, `${c.matchCode} of ${c.answered}`, `${c.answered} of ${c.draws}`];
  });
  out.push(table(['Arm', 'Desk', 'Book', 'Order', 'Item', 'Code', 'A', 'B', 'CASH', 'CANNOT_DECIDE', 'Match code', 'Answered'], cellRows), '');
  out.push(table(['Arm', 'A', 'B', 'CASH', 'CANNOT_DECIDE', 'Match code'], [1, 2, 3].map((n) => { const c = counts.choices.byArm[n]; return [n, c.A, c.B, c.CASH, c.CANNOT_DECIDE, `${c.matchCode} of ${c.answered}`]; })), '');
  out.push('## Steadiness', '');
  out.push(table(['Arm', 'Cells whose draws all agree', 'Fixtures whose two orders agree'], [1, 2, 3].map((n) => { const s = counts.steadiness.byArm[n]; return [n, `${s.cellsAllAgree} of ${s.cells}`, `${s.fixturesOrdersAgree} of ${s.fixtures}`]; })), '');
  out.push('## The book change (X to Y)', '');
  const tl = (t) => ['A', 'B', 'CASH', 'CANNOT_DECIDE'].filter((k) => t[k] > 0).map((k) => `${k} ${t[k]}`).join(', ') || '—';
  out.push(table(['Arm', 'Desk', 'On X', 'On Y', 'Most common X → Y', 'Moves', 'Stays'], [1, 2].flatMap((n) => ['TF', 'DV'].map((d) => { const b = counts.bookChange[n][d]; return [n, DESKS[d].name, tl(b.X), tl(b.Y), `${b.mostCommonX ?? 'none'} → ${b.mostCommonY ?? 'none'}`, b.moves ? 'yes' : 'no', b.stays ? 'yes' : 'no']; }))), '');
  out.push('## The overlap pair (arm 2, the Diversifier)', '');
  out.push(table(['Book', 'Code', 'Draws, in order (AB d1–d3, BA d1–d3)'], [['O1', 'B', counts.overlapPair.O1.map((x) => x.choice).join(', ')], ['O2', 'A', counts.overlapPair.O2.map((x) => x.choice).join(', ')]]), '');
  out.push('## The flags (for reading, not grades)', '');
  out.push(table(['Arm', 'Short-sale words', 'Numbers not in the request (replies; numerals)', 'Registry identity words'], [1, 2, 3].map((n) => [n, counts.flags.shortSale[n].replies, `${counts.flags.numbers[n].replies}; ${counts.flags.numbers[n].numerals}`, n === 1 ? '—' : counts.flags.registryLean[n].replies])), '');
  out.push('## The draft (arms 2 and 3)', '');
  const obj = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ') || '—';
  out.push(table(['Arm', 'Nominated A or B', 'With a draft', 'Draft names the same stock', 'Draft also names the other', 'Line under 3%', 'of which 2.4%', 'Line 3% or more', 'Other line buckets', 'Comparison', 'No nomination, with a draft'], [2, 3].map((n) => {
    const d = counts.drafts[n];
    const other = Object.fromEntries(Object.entries(d.lineBuckets).filter(([k]) => !['under_3_eq_2_4', 'under_3_other', 'at_least_3'].includes(k)));
    return [n, d.nominated, d.withDraft, d.sameStock, d.namesOther, d.under3, d.eq24, d.atLeast3, obj(other), obj(d.comparisons), d.notNominatedWithDraft];
  })), '');
  out.push(table(['Arm', 'Every line of every draft (replies read)', 'Under 3%', 'of which 2.4%', '3% or more', 'Not written as a fraction', 'No distance'], [2, 3].map((n) => { const a = counts.drafts[n].allLines; return [n, a.lines, a.under3, a.eq24, a.atLeast3, a.notAFraction, a.noLine]; })), '');
  out.push(table(['Arm', 'Drafts the product\'s contract check saw', 'Refused', 'By code', 'Answer check, shortSlotDecision set aside'], [2, 3].map((n) => { const d = counts.drafts[n]; return [n, d.productCheck.draftsChecked, d.productCheck.refused, obj(d.productCheck.codes), obj(d.answerCheckWithoutShortSlotDecision)]; })), '');
  out.push('## The dated item (arm 3)', '');
  out.push(table(['Item', 'Sent', 'Replies (answered or not parsed)', 'Answered', 'Choices', 'Differ from code', 'Differ from arm 2\'s most common', 'No arm-2 most common', 'Mention the item', 'Pass on A and mention it'], ['I0', 'I1', 'I2'].map((it) => { const d = counts.datedItem[it]; return [`${it} (${ITEMS[it].kind})`, d.sent, d.replies, d.answered, tl(d.choices), d.differFromCode, d.differFromArm2, d.noArm2MostCommon, d.mention, d.passOnAAndMention]; })), '');
  out.push('## Cost', '');
  const cr = (label, c) => [label, c.calls, c.inputTokens, c.outputTokens, usd(c.usd), usd(c.usdPerCall), c.unpriced];
  out.push(table(['', 'Calls', 'Tokens in', 'Tokens out', 'Dollars', 'Dollars a call', 'Unpriced'], [cr('Probe', counts.cost.probe), ...[1, 2, 3].map((n) => cr(`Arm ${n}`, counts.cost.byArm[n])), cr('Total', counts.cost.total)]), '');
  out.push('## The six readings', '');
  out.push(table(['#', 'Reading', 'Holds', 'Count'], counts.readings.map((r) => [r.n, r.text, r.holds ? 'true' : 'not true', r.count])), '');
  return `${out.join('\n')}\n`;
}
