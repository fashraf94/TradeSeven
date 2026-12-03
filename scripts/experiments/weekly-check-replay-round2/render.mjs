// scripts/experiments/weekly-check-replay-round2/render.mjs
//
// The weekly check, round 2 — THE COUNTS AND THE READABLE FILE, from a run folder's inputs.json, exchanges.json and
// calls.json. Writes counts.json (counts and bars only) and WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md (everything, for the
// founder: local and git-ignored). No network.
//
// USAGE: node scripts/experiments/weekly-check-replay-round2/render.mjs --run <name>

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countsOf, ANSWER_KEY, aboutKey } from './counts.mjs';
import { namesOf, checkReading, checkWatch, KIND_WORDS, THE_IDEA } from './round2.mjs';
import { parsedOf } from '../exa-decisions-trial/counts.mjs';
import { siteOf } from '../weekly-check-replay/replay.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
export const FILE = 'WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md';
export const LOOKED_AT = 3;

const cell = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
const day = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : 'no date');
const BEARING_WORDS = { against: 'Against the idea', for: 'For the idea', watch: 'Watch' };
const WHY_WORDS = { no_results: 'the searches found nothing to show', refused_by_cap: 'refused by the cap', refused_by_id_scan: 'refused by the id scan', transport_error: 'the call failed', no_tool_use: 'no answer through the tool', not_a_reading: 'an answer in the wrong shape', not_read: 'not read' };

/**
 * The run folder's files → countsOf's input. Every check is computed again here from what was recorded (the tool's
 * input, the numbered list shown, the idea and the week), never read from the run's own copy, so the counts always
 * follow the committed rules.
 */
export function inputOf(runDir) {
  const inputs = JSON.parse(readFileSync(path.join(runDir, 'inputs.json'), 'utf8'));
  const ex = JSON.parse(readFileSync(path.join(runDir, 'exchanges.json'), 'utf8'));
  const calls = JSON.parse(readFileSync(path.join(runDir, 'calls.json'), 'utf8'));
  const ideaOf = Object.fromEntries(inputs.ideas.map((i) => [i.id, i]));
  const weekOf = Object.fromEntries(inputs.weeks.map((w) => [w.week, w]));
  const recheck = (list) => Object.fromEntries(Object.entries(list ?? {}).map(([key, rec]) => {
    const idea = ideaOf[key.slice(0, key.lastIndexOf('-W'))];
    const w = weekOf[Number(key.slice(key.lastIndexOf('-W') + 2))];
    return [key, rec?.input && idea && w ? { ...rec, check: checkReading(rec.input, idea, Array.isArray(rec.shown) ? rec.shown : [], w) } : { ...rec, check: null }];
  }));
  calls.readings = recheck(calls.readings);
  calls.repeats = recheck(calls.repeats);
  calls.watches = Object.fromEntries(Object.entries(calls.watches ?? {}).map(([id, rec]) => [id, rec?.input && ideaOf[id] ? { ...rec, check: checkWatch(rec.input, ideaOf[id]) } : { ...rec, check: null }]));
  return { inputs, ex, calls, args: { ideas: inputs.ideas, weeks: inputs.weeks, watches: calls.watches, searches: ex.searches, readings: calls.readings, repeats: calls.repeats, repeatKeys: inputs.repeatKeys } };
}

const sourceText = (c) => (c ? `${cell(c.title) || '(no title)'} · ${c.site || siteOf(c.url) || '(no site)'} · ${day(c.publishedDate)} · ${c.url || '(no link)'}` : '(not one of the results shown)');

function weekBlock(L, idea, w, calls, row) {
  const key = `${idea.id}-W${w.week}`;
  const rec = calls.readings[key];
  L.push(`#### Week ${w.week}: ${w.firstDay} to ${w.lastDay}${row.held ? '' : ' — before this idea was held'}`, '');
  const items = rec?.outcome === 'answered' && Array.isArray(rec?.input?.items) ? rec.input.items : null;
  if (items === null) {
    L.push(`No reading (${WHY_WORDS[row.why] ?? row.why ?? 'not read'}).`, '');
  } else {
    if (rec.input.nothing === true && items.length > 0) L.push('*(The desk said "nothing" and still gave items; they are shown.)*', '');
    if (rec.input.nothing === false && items.length === 0) L.push('*(The desk said it had something, and gave no item.)*', '');
    items.forEach((it, k) => {
      const c = rec.check?.cited?.[k] ?? null;
      L.push(`${k + 1}. **${BEARING_WORDS[it?.bearing] ?? cell(it?.bearing)}** · about ${it?.about === THE_IDEA ? 'the idea as a whole' : cell(it?.about)} · rests on ${KIND_WORDS[it?.kind] ?? cell(it?.kind)}`);
      L.push(`   - **What happened:** ${cell(it?.line)}`);
      L.push(`   - **Why it bears on the idea:** ${cell(it?.why)}`);
      // Post-run display fix (after run-20261203): a number the desk wrote as text ("2") is shown with the result it
      // names, flagged; the counts still treat it as not shown.
      const src = typeof it?.source === 'string' ? it.source.trim() : '';
      const asText = c === null && /^\d+$/.test(src) ? (rec.shown ?? []).find((t) => t.n === Number(src)) ?? null : null;
      L.push(`   - **Source:** ${asText ? `${sourceText(asText)} *(the desk wrote its number as text, so the counts treat it as not shown)*` : sourceText(c)}`);
    });
    if (items.length > 0) L.push('');
    const cu = rec.input.comingUp;
    if (cu && typeof cu === 'object') {
      const c = (rec.shown ?? []).find((t) => t.n === cu.source) ?? null;
      L.push(`**Coming up:** ${cell(cu.company)} · ${cell(cu.what)} · ${cell(cu.date)}${rec.check?.comingUp?.pass ? '' : ' *(fails its check: not a date after this week)*'} · source: ${sourceText(c)}`, '');
    }
    if (items.length === 0) {
      L.push('**Nothing worth telling.** The desk looked at:', '');
      const groups = [...namesOf(idea).map((n) => ({ group: 'company', about: n })), { group: 'idea', about: THE_IDEA }];
      for (const g of groups) {
        const mine = (rec.shown ?? []).filter((t) => t.group === g.group && t.about === g.about).slice(0, LOOKED_AT);
        const label = g.group === 'company' ? g.about : 'The idea as a whole';
        if (mine.length === 0) { L.push(`- *${label}:* nothing new shown`); continue; }
        L.push(`- *${label}:*`);
        for (const t of mine) L.push(`  - ${cell(t.title) || '(no title)'} · ${t.site || '(no site)'} · ${day(t.publishedDate)}`);
      }
      L.push('');
    }
  }
}

function ideaSection(L, idea, inputs, calls, out) {
  const watch = calls.watches[idea.id];
  const names = idea.symbols.map((s, i) => (namesOf(idea)[i] !== s ? `${s} (${namesOf(idea)[i]})` : s)).join(', ');
  L.push(`### ${idea.id} · ${idea.slot ?? 'no'} slot · ${names}`, '');
  L.push(`- **The thesis:** ${cell(idea.thesis)}`);
  L.push(`- **Entered:** ${idea.entryDate ?? 'no date'}${idea.entered ? '' : ' (admitted, not yet bought)'}`);
  if (watch?.input && watch.check) {
    const failed = Object.entries(watch.check.checks).filter(([, ok]) => !ok).map(([k]) => k.replace(/_/g, ' '));
    L.push(`- **What would change our mind (the desk's line):** ${cell(watch.input.mind)}`);
    L.push(`- **The idea's own search (the desk's theme):** ${cell(watch.input.theme)}${failed.length ? ` — failed the check: ${failed.join(', ')}` : ''}`);
  } else {
    L.push(`- **No mind line or theme** (${WHY_WORDS[watch?.outcome === 'answered' ? 'no_tool_use' : watch?.outcome] ?? 'not sent'}): the companies were still searched; there was no search for the idea as a whole.`);
  }
  L.push('');
  for (const w of inputs.weeks) weekBlock(L, idea, w, calls, out.detail.find((r) => r.ideaId === idea.id && r.week === w.week));
  L.push('**Worth telling? yes / no / some of it**', '', '', '**Too much, too little, or about right?**', '', '');
}

export function render(runDir) {
  const { inputs, ex, calls, args } = inputOf(runDir);
  const out = countsOf(args);
  writeFileSync(path.join(runDir, 'counts.json'), `${JSON.stringify({ runName: inputs.runName, fake: inputs.fake, startIso: inputs.startIso, exa: ex.exa, model: calls.model, counts: out.counts, bars: out.bars, reads: inputs.reads }, null, 1)}\n`);

  const L = [];
  L.push('# What you would have been told: the weekly check, round 2', '');
  L.push(`Run \`${inputs.runName}\`${inputs.fake ? ' — **DRY RUN: every answer here is canned, not real**' : ''}. Weeks end at ${inputs.startIso.slice(0, 16).replace('T', ' ')} UTC.`, '');
  L.push('## How to read this', '');
  L.push('This round asks a different question from round 1. Each week, for each idea, a news search looked at **what happened to each company in the idea**, and one more search looked at the idea as a whole. The desk then read the top five results of each search and picked **at most two things worth telling the player**, saying why each bears on the idea.');
  L.push('', 'For each idea you see its names, its thesis, and the desk\'s own line on **what would change our mind**. Then, week by week:', '');
  L.push('- **Each thing told** has a bearing: *against the idea*, *for the idea*, or *watch* (it bears on the idea but the direction is not clear yet). It says who it is about, what kind of source it rests on (a company\'s own statement, a reported fact, an analyst\'s view, or a rumour), what happened, why it bears on the idea, and the source itself: title, site, date and link.');
  L.push('- **Coming up** is something dated after that week that a result named, such as a results date.');
  L.push('- **A week with nothing worth telling** lists up to three results per company that the desk looked at, so you can check the silence.');
  L.push('- A week marked **"before this idea was held"** ended before the idea was entered: in the product nothing would have been said that week.', '');
  L.push('The past weeks were searched today, so a story published late about an earlier week can show up here though it would not have been there at the time. The desk was told that a recap of an earlier week is not news, that an analyst\'s view or a rumour can only be *watch*, and that share-price chatter, price targets and "should you buy" pieces are never worth telling.', '');
  L.push('Nobody has checked what the desk told against the truth. **Under each idea there are two lines to mark:** whether what the player would have been told was worth telling, and whether it was too much, too little or about right. The answer key at the end lists four events that certainly happened, and whether each was shown to the desk and told.', '');

  const byBook = inputs.books.map((b) => b.label);
  if (inputs.ideas.length === 0) L.push('No open book holds an open idea.', '');
  for (const b of byBook) {
    const mine = inputs.ideas.filter((i) => i.book === b);
    L.push(`## ${b[0].toUpperCase()}${b.slice(1)} — ${mine.length} open idea${mine.length === 1 ? '' : 's'}`, '');
    for (const idea of mine) ideaSection(L, idea, inputs, calls, out);
  }
  if (inputs.left > 0) L.push(`*${inputs.left} more open idea(s) were left out: the prompt takes the first 12.*`, '');

  L.push('## The answer key', '');
  L.push('Four events that certainly happened (K1 to K4), and two that rest only on the desk\'s own sentences in round 1 and were not checked (U1, U2). For each idea holding that company: **shown** means a result about it was given to the desk in the week holding its date or the week after; **told** means one of the things told rests on such a result. "About it" is a word screen on the title and extract, and the result must be dated on or after the event\'s day.', '');
  L.push('| Event | What happened | Weeks looked at | Idea | Shown | Told | Held then? |', '|---|---|---|---|---|---|---|');
  for (const p of out.counts.answerKey.pairs) {
    const ev = ANSWER_KEY.find((e) => e.id === p.event);
    L.push(`| ${p.event}${p.inBar ? '' : ' (unchecked)'} | ${cell(ev.company)}, ${ev.from === ev.to ? ev.from : `${ev.from} to ${ev.to}`}: ${cell(ev.what)} | ${p.weeks.join(', ')} | ${p.ideaId} | ${p.shown ? `yes (week ${p.shownWeeks.join(', ')})` : 'no'} | ${p.told ? `yes (week ${p.toldWeeks.join(', ')})` : 'no'} | ${p.heldInWeeks.length ? `week ${p.heldInWeeks.join(', ')}` : 'no'} |`);
  }
  if (out.counts.answerKey.pairs.length === 0) L.push('| – | No held idea holds one of these companies | | | | | |');
  L.push('');
  L.push('### Every result the screen counted as "about it"', '');
  for (const p of out.counts.answerKey.pairs) {
    const ev = ANSWER_KEY.find((e) => e.id === p.event);
    const hits = p.weeks.flatMap((wk) => (calls.readings[`${p.ideaId}-W${wk}`]?.shown ?? []).filter((t) => aboutKey(ev, t)).map((t) => ({ wk, t })));
    L.push(`- **${p.event} · ${p.ideaId}:** ${hits.length === 0 ? 'none' : ''}`);
    for (const { wk, t } of hits) L.push(`  - week ${wk}, result ${t.n}: ${cell(t.title) || '(no title)'} · ${t.site} · ${day(t.publishedDate)} · ${t.url}`);
  }
  L.push('');
  const failedSearches = Object.values(ex.searches).filter((s) => !parsedOf(s.rec).ok).length;
  if (failedSearches) L.push(`*${failedSearches} search(es) failed; their results are missing from the weeks above.*`, '');
  writeFileSync(path.join(runDir, FILE), `${L.join('\n')}\n`);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const run = process.argv.includes('--run') ? process.argv[process.argv.indexOf('--run') + 1] : null;
  if (!run) { console.error('usage: render.mjs --run <name>'); process.exit(1); }
  const dir = path.join(PROJECT_ROOT, 'scripts', 'output', 'weekly-check-replay-round2', run);
  const out = render(dir);
  console.log(JSON.stringify(out.bars, null, 1));
  console.log(path.join(dir, FILE));
}
