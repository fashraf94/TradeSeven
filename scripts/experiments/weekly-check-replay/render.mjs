// scripts/experiments/weekly-check-replay/render.mjs
//
// The weekly check, replayed — THE COUNTS AND THE READABLE FILE, from a run folder's inputs.json, exchanges.json and
// calls.json. Writes counts.json (counts and bars only) and WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md (everything, for the
// founder: local and git-ignored). No network.
//
// USAGE: node scripts/experiments/weekly-check-replay/render.mjs --run <name>

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countsOf, scoreOf } from './counts.mjs';
import { evidenceWords, siteOf } from './replay.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
export const FILE = 'WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md';

const cell = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
const num = (p) => (p === null || p === undefined ? '–' : p.toFixed(4).replace(/0+$/, '').replace(/\.$/, '.0'));
const signed = (d) => (d === null || d === undefined ? '–' : `${d > 0 ? '+' : ''}${num(d)}`);
const CALL_WORDS = { against: 'Against', for: 'For', nothing: 'Nothing', cant_tell: "Can't tell" };
const WHY_WORDS = { no_event: 'no event was written', search_failed: 'the search failed', refused_by_cap: 'refused by the cap', refused_by_id_scan: 'refused by the id scan', transport_error: 'the call failed', no_tool_use: 'no answer through the tool', call_not_one_of_four: 'an answer outside the four calls', not_read: 'not read' };

/** The run folder's files → countsOf's input. */
export function inputOf(runDir) {
  const inputs = JSON.parse(readFileSync(path.join(runDir, 'inputs.json'), 'utf8'));
  const ex = JSON.parse(readFileSync(path.join(runDir, 'exchanges.json'), 'utf8'));
  const calls = JSON.parse(readFileSync(path.join(runDir, 'calls.json'), 'utf8'));
  const searches = Object.fromEntries(Object.entries(ex.searches).map(([k, v]) => [k, v?.rec ?? null]));
  return {
    inputs, ex, calls,
    args: { ideas: inputs.ideas, weeks: inputs.weeks, events: calls.events, searches, controls: (ex.controls ?? []).map((c) => c?.rec ?? null), readings: calls.readings, repeats: calls.repeats, repeatKeys: inputs.repeatKeys },
  };
}

function sourceCell(reading) {
  const c = reading?.check?.cited;
  if (!c) return '–';
  return cell(`${c.title || '(no title)'} · ${c.site || siteOf(c.url)} · ${c.publishedDate ? c.publishedDate.slice(0, 10) : 'no date'} · ${c.url}`);
}

function ideaSection(L, idea, inputs, calls, rows) {
  const ev = calls.events[idea.id];
  const names = idea.symbols.map((s, i) => (idea.companies[i] !== s ? `${s} (${idea.companies[i]})` : s)).join(', ');
  const head = idea.group === 'A' ? `${idea.id} · ${idea.slot ?? 'no slot'} slot · ${names}` : `${idea.id} · direction ${idea.direction} · ${names}`;
  L.push(`### ${head}`, '');
  if (idea.group === 'B') {
    const d = inputs.directions.find((x) => x.n === idea.direction);
    if (d) L.push(`- **The direction:** ${cell(d.text)}`);
  }
  L.push(`- **The thesis:** ${cell(idea.thesis)}`);
  if (idea.group === 'A') L.push(`- **Entered:** ${idea.entryDate ?? 'no date'}${idea.entered ? '' : ' (admitted, not yet bought)'}`);
  if (idea.changeMind) L.push(`- **The plan's own "would change our mind" line:** ${cell(idea.changeMind)}`);
  if (ev?.input) {
    const failed = Object.entries(ev.check.checks).filter(([, ok]) => !ok).map(([k]) => k.replace(/_/g, ' '));
    L.push(`- **The event the desk chose:** ${cell(ev.input.event)} *(actor: ${cell(ev.input.actor)})*${failed.length ? ` — failed the check: ${failed.join(', ')}` : ''}`);
    L.push(`- **As a question:** ${cell(ev.input.question)}`);
  } else {
    // Review fix F11 (after the run): an answer without the tool reads as such, not as "answered".
    const why = ev?.outcome === 'answered' ? 'no_tool_use' : ev?.outcome;
    L.push(`- **No event was written** (${WHY_WORDS[why] ?? why ?? 'not sent'}): nothing was searched for this idea.`);
  }
  L.push('', '| Week | Score | Change | The desk\'s call | What the player would be told | Source |', '|---|---|---|---|---|---|');
  for (const w of inputs.weeks) {
    const x = rows.find((r) => r.ideaId === idea.id && r.week === w.week);
    const reading = calls.readings[`${idea.id}-W${w.week}`];
    const wk = `${w.week}: ${w.firstDay} – ${w.lastDay}${x.held ? '' : ' — **before this idea was held**'}`;
    const call = x.call ? CALL_WORDS[x.call] : `no reading (${WHY_WORDS[x.why] ?? x.why})`;
    const line = reading?.input?.line ? cell(reading.input.line) : '–';
    const ev2 = x.evidence ? ` (${evidenceWords(x.evidence)})` : '';
    L.push(`| ${cell(wk)} | ${num(x.p)}${ev2} | ${signed(x.change)}${x.rise ? ' ▲' : ''} | ${call} | ${line} | ${sourceCell(reading)} |`);
  }
  L.push('', 'Worth telling? yes / no / some of it', '', '');
}

export function render(runDir) {
  const { inputs, ex, calls, args } = inputOf(runDir);
  const out = countsOf(args);
  writeFileSync(path.join(runDir, 'counts.json'), `${JSON.stringify({ runName: inputs.runName, fake: inputs.fake, startIso: inputs.startIso, exa: ex.exa, model: calls.model, counts: out.counts, bars: out.bars, reads: inputs.reads }, null, 1)}\n`);

  const L = [];
  L.push('# What you would have been told: the weekly check, replayed over four past weeks', '');
  L.push(`Run \`${inputs.runName}\`${inputs.fake ? ' — **DRY RUN: every answer here is canned, not real**' : ''}. Weeks end at ${inputs.startIso.slice(0, 16).replace('T', ' ')} UTC.`, '');
  L.push('## How to read this', '');
  L.push('For each idea, the desk wrote **one event** that would count against it: something a named company, regulator or group of customers would do, that the news would report. Then, for each of the last four weeks, one news search looked for that event inside that week only, and the desk read the top five results and made a call:');
  L.push('', '- **Against**: something happened that week that counts against the idea.', '- **For**: something happened that supports it.', '- **Nothing**: nothing in the results bears on it.', "- **Can't tell**: something bears on it, but the desk could not tell which way.", '');
  L.push('**The score** is the search\'s own 0-to-1 judgement that the event happened that week, with the kind of evidence it judged the results to rest on in brackets. **The change** is the score\'s move from the week before; ▲ marks a rise of 0.2 or more. The plan is to read the change, not the level.');
  L.push('', '**What the player would be told** is the desk\'s own sentence. **The source** is the result it rested the call on: title, site, date and link. A week marked "before this idea was held" ended before the idea was entered: in the product, nothing would have been said that week.');
  L.push('', 'The past weeks were searched today, so a story published late about an earlier week can show up here though it would not have been there at the time. Nobody has checked these calls against the truth: under each idea, mark whether what the player would have been told was worth telling.', '');

  const rows = out.detail;
  const books = inputs.books.map((b) => b.label);
  L.push('## The held ideas', '');
  if (inputs.ideas.filter((i) => i.group === 'A').length === 0) L.push('No open book holds an open idea.', '');
  for (const b of books) {
    const mine = inputs.ideas.filter((i) => i.group === 'A' && i.book === b);
    L.push(`## ${b[0].toUpperCase()}${b.slice(1)} — ${mine.length} open idea${mine.length === 1 ? '' : 's'}`, '');
    for (const idea of mine) ideaSection(L, idea, inputs, calls, rows);
  }
  L.push('## The ten paper plans (round 2, arm B, the picked plan of each direction, first run)', '');
  for (const idea of inputs.ideas.filter((i) => i.group === 'B')) ideaSection(L, idea, inputs, calls, rows);
  if (inputs.missingPlans.length) L.push(`No picked plan for direction(s) ${inputs.missingPlans.join(', ')}.`, '');

  L.push('## The ten controls (certainly false; week 4)', '', '| Company | The question | Score |', '|---|---|---|');
  for (const c of ex.controls ?? []) {
    const s = scoreOf(c?.rec);
    L.push(`| ${cell(c?.company?.name)} | ${cell(c?.body?.decisions?.questions?.happened?.instructions)} | ${s.p === null ? s.kind.replace(/_/g, ' ') : num(s.p)} |`);
  }
  L.push('', `In the Exa trial, ten questions certain to be false scored between ${out.counts.controls.trial[0]} and ${out.counts.controls.trial[1]}.`, '');
  writeFileSync(path.join(runDir, FILE), `${L.join('\n')}\n`);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const run = process.argv.includes('--run') ? process.argv[process.argv.indexOf('--run') + 1] : null;
  if (!run) { console.error('usage: render.mjs --run <name>'); process.exit(1); }
  const dir = path.join(PROJECT_ROOT, 'scripts', 'output', 'weekly-check-replay', run);
  const out = render(dir);
  console.log(JSON.stringify(out.bars, null, 1));
  console.log(path.join(dir, FILE));
}
