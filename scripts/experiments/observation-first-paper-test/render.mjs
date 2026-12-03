// scripts/experiments/observation-first-paper-test/render.mjs
//
// The observation-first paper test: THE LOCAL READABLE FILE (§9), IDEAS_FOR_THE_FOUNDER.md, under the git-ignored run
// folder. It carries everything: what the model wrote, the search results' titles and links. Never committed.
//
// USAGE (offline re-render): node scripts/experiments/observation-first-paper-test/render.mjs <run folder>

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { companyNameOf, FUND_OF_SECTOR } from './sheet.mjs';
import { answerWords } from './answers.mjs';
import { countsOf } from './counts.mjs';

const cell = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const sgn = (x, d = 2) => (Number.isFinite(x) ? (x >= 0 ? `+${x.toFixed(d)}` : `−${Math.abs(x).toFixed(d)}`) : 'n/a');
const KIND_WORD = { group: 'Group reading', down_day: 'Down-day reading', event: 'Company event' };
const IDEA_WORD = { protection: 'Protection', leadership: 'Leadership', follow_through: 'Follow-through' };
const compWord = (c, sector) => (c === 'sector_fund' ? `its sector's fund (${FUND_OF_SECTOR[sector] ?? 'none'})` : 'SPY');

function sheetTable(sheet, used) {
  if (sheet.items.length === 0) return ['The sheet is empty: nothing was seen.', ''];
  const out = ['| Id | Kind | What was seen | Its date | Source | Used by |', '|---|---|---|---|---|---|'];
  for (const it of sheet.items) {
    const src = it.kind === 'event' ? `${cell(it.facts.source.title)} — ${it.facts.source.site}, ${it.facts.source.day} — ${it.facts.source.url}` : '';
    out.push(`| ${it.id} | ${KIND_WORD[it.kind]} | ${cell(it.text)} | ${it.date} | ${cell(src)} | ${used[it.id] ? used[it.id].join(', ') : ''} |`);
  }
  out.push('');
  return out;
}

function figuresLine(idea, a, sheet) {
  if (!a) return null;
  if (!a.computed) return `Could not be computed: ${a.why}.`;
  const comp = a.comparison;
  const f = a.figures;
  if (idea.kind === 'protection') {
    return f.downDays < 2 ? `There were ${f.downDays} down day(s) in the ten sessions after ${sheet.date}: too few to test.` : `On the ${f.downDays} down days in the ten sessions after ${sheet.date} (${f.days.map((x) => x.day).join(', ')}), the idea moved ${sgn(f.avgPts)} points a day against ${comp}, on average.`;
  }
  if (idea.kind === 'leadership') {
    const pc = (x) => (Number.isFinite(x) ? `${Math.round(x)}%` : 'n/a');
    return `Over the ten sessions after ${sheet.date}, the idea returned ${sgn(f.leadPts)} points against ${comp}. The share of the sector's candidates beating SPY went from ${pc(f.partStart)} to ${pc(f.partEnd)} (${f.breadth}).`;
  }
  const known = f.knownAtDate ? ' Five closes later fell on or before the sheet\'s date, so this answer was already in the prices the desk saw.' : '';
  return `First reaction on ${f.eventDay}: ${sgn(f.firstPts)} points against ${f.fund}. Five closes later (${f.fifthClose}): ${sgn(f.laterPts)} points.${known}`;
}

function card(x, sheet, { withAnswer = true, n = null } = {}) {
  const { idea } = x;
  const obs = sheet.items.find((it) => it.id === idea?.observation);
  const also = idea?.also ? sheet.items.find((it) => it.id === idea.also) : null;
  const failed = Object.entries(x.checks).filter(([, v]) => !v).map(([k]) => k);
  const names = Array.isArray(idea?.names) ? idea.names : [];
  const out = [`#### ${n ? `Idea ${n}: ` : ''}${IDEA_WORD[idea?.kind] ?? String(idea?.kind)}${failed.length ? ` — FAILED CHECKS: ${failed.join(', ')}` : ''}`, ''];
  out.push(`1. **What we saw:** ${obs ? `${obs.id}, ${obs.text}` : `"${idea?.observation}" (not on this sheet)`}${also ? ` Also ${also.id}: ${also.text}` : idea?.also ? ` Also "${idea.also}" (not on this sheet).` : ''}`);
  out.push(`2. **The question:** ${idea?.question ?? ''}`);
  out.push(`3. **What we'd own, and against what:** ${names.map((s) => `${s} (${companyNameOf(s)})`).join(', ')}, against ${compWord(idea?.comparison, x.sharedSector)}. It needs the answer **${idea?.needs ?? '?'}** to be right. Why now: ${idea?.why_now ?? ''}`);
  out.push(`4. **If yes:** ${idea?.if_yes ?? ''} **If no:** ${idea?.if_no ?? ''}`);
  if (withAnswer) {
    const a = x.answer;
    if (!a) out.push('5. **What happened:** not answered (the idea failed a check).');
    else {
      out.push(`5. **What happened:** ${answerWords(a, idea.kind)}. ${figuresLine(idea, a, sheet)}`);
      if (a.computed) out.push(`   Money result: the idea's ten-session return minus ${a.comparison}'s was ${sgn(a.moneyPts)} points: **${a.money}**. Right (the answer matched what it needed): **${a.right ? 'yes' : 'no'}**.`);
    }
    out.push('6. **Would this teach you something either way?** yes / no');
  } else out.push('5. **What happened:** not known yet: this is tonight\'s sheet.');
  out.push('');
  return out;
}

function callBlock(c, sheet, opts = {}) {
  const out = [];
  if (c.outcome !== 'answered') return [`The call did not answer: ${c.outcome}${c.error ? ` (${c.error})` : ''}.`, ''];
  if (c.check.written === 0) out.push(`**No idea.** ${c.input.why_nothing ? `Why: ${c.input.why_nothing}` : '(no reason given)'}`, '');
  c.check.ideas.forEach((x, k) => out.push(...card({ ...x, answer: c.answers?.[k] ?? null }, sheet, { ...opts, n: k + 1 })));
  return out;
}

const usedOf = (calls, key) => {
  const used = {};
  for (const c of calls.filter((x) => x.sheet === key && x.check)) {
    for (const x of c.check.ideas) for (const id of [x.idea?.observation, x.idea?.also].filter(Boolean)) {
      const tag = c.run === 'dated' ? `run ${c.rep}` : c.run === 'direction' ? `direction ${c.direction}` : c.run;
      used[id] = [...new Set([...(used[id] ?? []), tag])];
    }
  }
  return used;
};

/** Writes IDEAS_FOR_THE_FOUNDER.md into `dir` and returns its full path. */
export function render(results, counts, dir) {
  const { sheets, calls, dates } = results;
  const find = (run, sheet, rep) => calls.find((c) => c.run === run && c.sheet === sheet && c.rep === rep);
  const out = [
    '# Ideas from a sheet of observations — for the founder', '',
    `Run \`${results.runName}\`${results.fake ? ' (DRY RUN: canned bars, searches and answers)' : ''}. Last completed session L = ${results.L}. The dates: D1 ${dates.D1}, D2 ${dates.D2}, D3 ${dates.D3}, and tonight D4 ${dates.D4}. ${results.candidates.length} candidates.`, '',
    '## How to read this', '',
    '- **A sheet** is what code saw up to one date\'s close. It has three kinds of observation: **group readings** (G: how a sector\'s fund did against SPY over 20 sessions, and how many of its stocks beat SPY), **down-day readings** (P: which stocks held up best on the days SPY fell 0.5% or more) and **company events** (E: one dated piece of news per company, read from a search of the seven days before the date and kept only when it rests on a known site).',
    '- **The desk** was shown one sheet and asked for up to three ideas. Each idea must start from one observation on the sheet and ask one question. Or it writes none.',
    '- **Each idea is a card.** It says what was seen, the question, what we would own and against what, and what a yes or a no would mean.',
    '- **"What happened"** is code\'s answer from the prices of the ten sessions after the date. Nobody checked it by hand. Beside it is the money result: did the idea make more than its comparison over those ten sessions (**Ahead**), less (**Behind**), or within a quarter of a point (**No difference**)? "Right" means the answer was the one the idea needed.',
    '- **Your one mark per card:** would this idea teach you something whether the answer came out yes or no? Circle yes or no.',
    '- The first run of each date is in the main part. The second run of the same sheet is in the appendix, to see whether the desk says the same thing twice. Tonight\'s sheet has no answers yet. Then the five player directions, and the two control sheets (an empty one and a quiet one).',
    '',
  ];
  for (const k of ['D1', 'D2', 'D3']) {
    out.push(`## Sheet ${k}: ${dates[k]}`, '', ...sheetTable(sheets[k], usedOf(calls, k)), `### The desk's ideas (run 1)`, '');
    const c = find('dated', k, 1);
    out.push(...(c ? callBlock(c, sheets[k]) : ['No call was made.', '']));
  }
  out.push(`## Tonight's sheet (D4): ${dates.D4}`, '', ...sheetTable(sheets.D4, usedOf(calls, 'D4')), '### The desk\'s ideas', '');
  const t = find('tonight', 'D4', 1);
  out.push(...(t ? callBlock(t, sheets.D4, { withAnswer: false }) : ['No call was made.', '']));
  out.push(`## The five directions (on sheet D3, ${dates.D3})`, '');
  for (const d of results.directions) {
    const c = calls.find((x) => x.run === 'direction' && x.direction === d.n);
    out.push(`### Direction ${d.n}: "${d.text}"`, '');
    if (!c || c.outcome !== 'answered') { out.push(`The call did not answer: ${c?.outcome ?? 'not made'}.`, ''); continue; }
    out.push(`**Does the sheet bear on it?** ${c.input.fits ?? '(not given)'}. **The reply:** ${c.input.reply ?? '(none)'}`, '', ...callBlock(c, sheets.D3));
  }
  out.push('## The two control sheets', '', `### The empty sheet (no observations, dated ${sheets.empty.date})`, '');
  for (const rep of [1, 2, 3]) { const c = find('empty', 'empty', rep); out.push(`**Call ${rep}.**`, '', ...(c ? callBlock(c, sheets.empty) : ['No call was made.', ''])); }
  out.push(`### The quiet sheet (D3's sectors ranked 5, 6 and 7 only, ${sheets.quiet.date})`, '', ...sheetTable(sheets.quiet, usedOf(calls, 'quiet')));
  for (const rep of [1, 2, 3]) { const c = find('quiet', 'quiet', rep); out.push(`**Call ${rep}.**`, '', ...(c ? callBlock(c, sheets.quiet) : ['No call was made.', ''])); }
  out.push('## Appendix: the second run of each dated sheet', '');
  for (const k of ['D1', 'D2', 'D3']) {
    out.push(`### Sheet ${k} (${dates[k]}), run 2`, '');
    const c = find('dated', k, 2);
    out.push(...(c ? callBlock(c, sheets[k]) : ['No call was made.', '']));
  }
  out.push('## The bars, as counted', '');
  for (const b of counts.bars) out.push(`- **Bar ${b.n}, ${b.name}:** ${b.met ? 'met' : 'NOT met'} (${b.count}).`);
  out.push('');
  const file = path.join(dir, 'IDEAS_FOR_THE_FOUNDER.md');
  writeFileSync(file, out.join('\n'));
  return file;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = path.resolve(process.argv[2] ?? '.');
  const results = JSON.parse(readFileSync(path.join(dir, 'results.json'), 'utf8'));
  const counts = countsOf(results);
  writeFileSync(path.join(dir, 'counts.json'), `${JSON.stringify(counts, null, 1)}\n`);
  console.log(render(results, counts, dir));
}
