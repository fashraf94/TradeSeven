// scripts/experiments/trade-sizing-count/render.mjs
//
// Beta task 6.2, session 2, the offline count: THE TABLES, as Markdown, from a finished count. Pure: text from numbers.
// Reasons are the rule's own codes: no words for a player are written here.

import { COST_CASE_NAMES, OPTIONS } from './count.mjs';

const HEAD = Object.freeze({ cost_unknown: 'Cost unknown', no_cost: 'No cost', widest_cost: 'Widest cost' });
const n = (v) => (v ?? 0).toLocaleString('en-US');
const row = (cells) => `| ${cells.join(' | ')} |`;

/**
 * One family and option: the three cost cases side by side, the setups that are Follow it only under their first
 * reason, and what the rule states beside an answer without refusing it.
 */
export function tableOf(sizings, option, which = 'all') {
  const of = (name) => sizings[name][option][which];
  const lines = [...new Set(COST_CASE_NAMES.flatMap((name) => Object.keys(of(name).first)))].sort();
  const limits = [...new Set(COST_CASE_NAMES.flatMap((name) => Object.keys(of(name).binding)))].sort();
  const stated = [...new Set(COST_CASE_NAMES.flatMap((name) => Object.keys(of(name).stated)))].sort();
  const out = [
    row(['', ...COST_CASE_NAMES.map((name) => HEAD[name])]),
    row(['---', ...COST_CASE_NAMES.map(() => '---:')]),
    row(['Setups', ...COST_CASE_NAMES.map((name) => n(of(name).setups))]),
    row(['**Sized**', ...COST_CASE_NAMES.map((name) => `**${n(of(name).sized)}**`)]),
    row(['**Follow it only**', ...COST_CASE_NAMES.map((name) => `**${n(of(name).followOnly)}**`)]),
    ...lines.map((line) => row([`first reason: \`${line}\``, ...COST_CASE_NAMES.map((name) => n(of(name).first[line]))])),
    row(['carries `cost_unknown`, first or not', ...COST_CASE_NAMES.map((name) => n(of(name).any.cost_unknown))]),
    ...limits.map((limit) => row([`sized, held by \`${limit}\``, ...COST_CASE_NAMES.map((name) => n(of(name).binding[limit]))])),
    ...stated.map((code) => row([`states \`${code}\`, sized or not (never a refusal)`, ...COST_CASE_NAMES.map((name) => n(of(name).stated[code]))])),
  ];
  return out.join('\n');
}

/** The whole report: what was counted, from what, what each count takes as given, and one table for each family and option. */
export function reportOf(result) {
  const { source, tally, planned, costCases } = result;
  const bps = (name) => costCases[name].tier ? `${(costCases[name].tier.slippageBps + costCases[name].tier.spreadProxyBps) / 100}% a side` : 'not known';
  const out = [
    '# The offline count: stored setups, sized or Follow it only',
    '',
    `Rule \`${result.rule}\`, count \`${result.version}\`. From \`${source.file}\` (${n(source.bytes)} bytes, SHA-256 \`${source.sha256}\`), nights through ${source.lastNight}.`,
    `${n(tally.stocks)} stocks. Counts only. No outcome is read: no bar dated after a setup's signal night, and no file of an earlier run.`,
    '',
    '## What every count here takes as given',
    '',
    '- **The moment** is the choice, the night before the entry: the rule\'s answer on the price paid as planned from the signal night\'s close. The check at the 9:00 AM Central fill is not counted. The next morning\'s price, the opening half hour\'s volume and what is known by then can still cut or refuse every setup counted as sized here.',
    `- **The book** is empty: $${n(result.book.equityUsd)}, valued on each setup's own signal night. It holds no position and no other plan, so no limit is strained by anything already held.`,
    '- **The plan** is taken as "not checked yet", which passes. A plan found strained or broken takes no money.',
    '- **The report date** is taken as not known. The rule states `report_date_unknown` beside every such answer and sizing is allowed. A report known to fall inside the hold is Follow it only.',
    `- **The cost.** ${COST_CASE_NAMES.map((name) => `${HEAD[name]}: ${bps(name)}`).join('. ')}.`,
    '- **Why the cost is unknown.** A stock\'s cost tier is read from its company size, and the saved file holds none. In the product an unknown cost is Follow it only, so the first column sizes nothing. It is the product\'s answer for a stock whose cost it does not know, not for one whose size it knows.',
    '- **The other two columns** put the cost at nothing and at the book\'s widest tier, on both sides. Neither makes a stock eligible in the product.',
    '- **The product\'s answer need not lie between them.** A setup can be refused with no cost (its stop too close), pass at a tier between the two, and be refused at the widest (its target nearer than its stop).',
    '- **So within its column "Sized" is the most that could be sized.** Everything a real book, a checked plan, a known report date or the next morning\'s fill could refuse is left out.',
    '- **The nights** are every night the scan\'s plan does not wait for. The earliest of them have too few sessions behind them to keep a setup, and are counted as nights all the same.',
    '',
  ];
  // the families in the scan's own order, as the run wrote them
  for (const [name, j] of Object.entries(planned)) {
    const family = tally.families[name];
    out.push(`## Family \`${name}\``, '');
    out.push(`${n(family.setups)} setups over ${n(j.nights)} nights (${j.first} to ${j.last}); ${n(family.independent)} are independent cases.`);
    out.push(`The scan's own answers on the signal close: the close check passed for ${n(family.closeCheck.passed)}, failed for ${n(family.closeCheck.failed)}, no levels for ${n(family.closeCheck.noLevels)}; the stop inside the band for ${n(family.scanBand.inside)}, too close for ${n(family.scanBand.below)}, too far for ${n(family.scanBand.above)}.`, '');
    for (const option of OPTIONS) {
      out.push(`### \`${name}\`, the ${option} option, every setup`, '', tableOf(family.sizings, option, 'all'), '');
      out.push(`### \`${name}\`, the ${option} option, independent cases only`, '', tableOf(family.sizings, option, 'independent'), '');
    }
  }
  return `${out.join('\n')}\n`;
}
