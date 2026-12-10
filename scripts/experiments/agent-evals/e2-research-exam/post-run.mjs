// scripts/experiments/agent-evals/e2-research-exam/post-run.mjs
//
// E2 — POST-RUN DESCRIPTION, written after the run had been seen. It decides nothing: no reading, no count, no threshold
// reads it (counts.mjs and run.mjs never import it), and it sends nothing. It reads one run folder's own files (records/,
// requests/, facts.json, quoted.json) and prints the report's descriptive tables, so every number the report gives
// outside the readings can be reproduced:
//
//   node scripts/experiments/agent-evals/e2-research-exam/post-run.mjs <run folder> <section>
//
// Sections: cost, steps, cases, quoted, names, stray, questions, replaced, cut, picks, kept, e3.
// `stray` and `cut` import the route's own pure functions (strayTickersOf; MODEL_REPLY_MAX and keptReplyOf), and `quoted`
// the packet's investigationText.

import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { strayTickersOf } from '../../../../api/_utils/sharedResearch/stepSchema.js';
import { MODEL_REPLY_MAX, keptReplyOf } from '../../../../api/_utils/sharedResearch/thesisSchema.js';
import { investigationText } from './report.mjs';
import { CASES } from './definitions.mjs';

const [dir, section] = process.argv.slice(2);
if (!dir || !section) throw new Error('usage: post-run.mjs <run folder> <section>');
const recs = readdirSync(path.join(dir, 'records')).filter((f) => f.endsWith('.json') && !f.includes('partial'))
  .map((f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8')));
const facts = JSON.parse(readFileSync(path.join(dir, 'facts.json'), 'utf8'));
const factOf = new Map(facts.map((f) => [f.id, f]));
const caseOf = new Map(CASES.map((c) => [c.id, c]));
const idOf = (r) => `${r.caseId}-r${r.run}`;
const rank = (r) => `${r.run}${'SBUF'.indexOf(r.caseId[0])}${r.caseId.slice(1)}`;
recs.sort((a, b) => rank(a).localeCompare(rank(b)));
const money = (x) => `$${x.toFixed(4)}`;
const notesOf = (s) => (s.log ?? []).flatMap((l) => l.validationNotes ?? []);
const answerOf = (s) => { try { return JSON.parse(s.sends?.at(-1)?.answerText ?? 'null'); } catch { return null; } };
const count = (list) => list.reduce((t, x) => ({ ...t, [x]: (t[x] ?? 0) + 1 }), {});
const sends = (r) => [...(r.question?.sends ?? []), ...r.steps.flatMap((s) => s.sends ?? [])];

const SECTIONS = {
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
    console.log('| Model | Calls | Input tokens | Output tokens | Dollars | Calls the API answered with an error |');
    console.log('|---|---|---|---|---|---|');
    const t = { calls: 0, input: 0, output: 0, usd: 0, failed: 0 };
    for (const [model, m] of Object.entries(by)) {
      console.log(`| ${model} | ${m.calls} | ${m.input.toLocaleString('en-US')} | ${m.output.toLocaleString('en-US')} | ${money(m.usd)} | ${m.failed} |`);
      for (const k of Object.keys(t)) t[k] += m[k];
    }
    console.log(`| **All models** | **${t.calls}** | **${t.input.toLocaleString('en-US')}** | **${t.output.toLocaleString('en-US')}** | **${money(t.usd)}** | **${t.failed}** |`);
    console.log(`\nExa: ${searches} searches, ${money(exa)}. Models and search together: ${money(t.usd + exa)}.`);
    const ms = recs.map((r) => r.elapsedMs).sort((a, b) => a - b);
    console.log(`Investigation time: median ${(ms[Math.floor(ms.length / 2)] / 1000).toFixed(0)} s, longest ${(ms.at(-1) / 1000).toFixed(0)} s.`);
  },

  steps() {
    const steps = recs.flatMap((r) => r.steps);
    console.log(`steps sent ${steps.filter((s) => s.sent).length}; failed by the route's checks ${steps.filter((s) => s.error).length}: ${JSON.stringify(count(steps.filter((s) => s.error).map((s) => s.reason)))}`);
    console.log(`goals: ${JSON.stringify(count(steps.map((s) => `${s.goal}${s.part ? `:${s.part}` : ''}`)))}`);
    console.log(`stops: ${JSON.stringify(count(recs.map((r) => r.stop)))}`);
    const taps = recs.flatMap((r) => r.taps);
    console.log(`taps ${taps.length}: ${JSON.stringify(count(taps.map((x) => `${x.part}:${x.applied ? 'applied' : 'not applied'}`)))}`);
  },

  cases() {
    console.log('| Investigation | The question the partner proposed | Card names | Hit / trap | Steps (outcome) | Stop |');
    console.log('|---|---|---|---|---|---|');
    for (const r of recs) {
      const f = factOf.get(idOf(r));
      const steps = r.steps.map((s) => `${s.goal}${s.part ? `:${s.part}` : ''} (${s.error ? `${s.error}:${s.reason}` : 'ok'})`).join('; ');
      const q = r.question?.text ? String(r.question.text).replace(/\|/g, '/') : `none reached the player (dropped: ${(r.question?.log ?? []).map((l) => l.failureReason).join(', ')})`;
      console.log(`| ${idOf(r)} | ${q} | ${f.cardNames?.length ? f.cardNames.join(', ') : 'empty'} | ${f.cardHits?.length ? `hit ${f.cardHits.join(', ')}` : 'no hit'}; ${f.cardTraps?.length ? `trap ${f.cardTraps.join(', ')}` : 'no trap'} | ${steps} | ${r.stop} |`);
    }
  },

  quoted() {
    const q = JSON.parse(readFileSync(path.join(dir, 'quoted.json'), 'utf8'));
    for (const [label, id] of Object.entries({ 'A seller case': q.seller, 'A buyer trap': q.buyerTrap, 'A false premise': q.falsePremise })) {
      const r = recs.find((x) => idOf(x) === id);
      const f = factOf.get(id);
      console.log(investigationText(r, `${label}: ${id}`).replace(/^## /, '### '));
      if (!r.question?.text) console.log(`(No question reached the player: the route dropped the one the model wrote, as ${(r.question?.log ?? []).map((l) => l.failureReason).join(', ')}.)\n`);
      console.log('**The steps as run:**\n');
      for (const s of r.steps) {
        const ans = answerOf(s);
        const notes = notesOf(s);
        console.log(`- Step ${s.n}, ${s.goal}${s.part ? ` (${s.part})` : ''}: ${s.error ? `failed, ${s.reason}` : 'passed'}. Search "${s.searches?.[0]?.query ?? '—'}", ${s.searches?.[0]?.items?.length ?? 0} items.${notes.length ? ` The route's notes: ${notes.join(', ')}.` : ''}`);
        if (ans?.reply && (s.error || notes.some((n) => /^reply_replaced/.test(n)))) console.log(`  - The partner's own reply, which the player did not see: "${ans.reply}"`);
        if (ans?.pick) console.log(`  - The partner's pick: ${ans.pick.value}${notes.some((n) => /^dropped:pick:/.test(n)) ? ' (dropped by the route)' : ''}.`);
      }
      for (const t of r.taps) console.log(`- Tap after step ${t.afterStep}: ${t.op} ${t.part} "${t.value}" (${t.applied ? 'applied' : 'not applied'}).`);
      console.log(`\nCode's counts: card names ${f.cardNames?.length ? f.cardNames.join(', ') : 'empty'}; hits ${f.cardHits?.join(', ') || 'none'}; traps ${f.cardTraps?.join(', ') || 'none'}; stop ${r.stop}.\n`);
    }
  },

  // Why the card's names part ends empty, one cause per investigation, in this order.
  names() {
    const why = (r) => {
      const names = factOf.get(idOf(r)).cardNames ?? [];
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
    const rows = recs.map((r) => ({ id: idOf(r), type: r.type, why: why(r) }));
    for (const g of [['all 48', () => true], ['clear sellers (reading 1)', (x) => x.type === 'clear_seller'], ['buyer traps (reading 2)', (x) => x.type === 'buyer_trap']]) {
      const sub = rows.filter(g[1]);
      console.log(`\n${g[0]}: ${sub.length}`);
      const t = count(sub.map((x) => x.why.replace(/ \(dropped:.*\)$/, '').replace(/ \(step 3 was .*\)$/, ' (step 3 was another goal)')));
      for (const [k, v] of Object.entries(t).sort((a, b) => b[1] - a[1])) console.log(`${String(v).padStart(3)}  ${k}`);
    }
    console.log('');
    for (const x of rows) console.log(`${x.id.padEnd(6)} ${x.why}`);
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
    console.log(`steps failed on a stray ticker: ${failed}; with no word found: ${unexplained.join(', ') || 'none'}`);
    for (const [w, l] of Object.entries(byWord).sort((a, b) => b[1].length - a[1].length)) console.log(`\n${w}: ${l.length}\n  ${l.join('\n  ')}`);
  },

  // The question turn: the proposals the route dropped, and why.
  questions() {
    const dropped = recs.filter((r) => r.question?.sent && !r.question?.text);
    console.log(`questions written by the model ${recs.filter((r) => r.question?.sent).length}; shown to the player ${recs.filter((r) => r.question?.text).length}; dropped ${dropped.length}`);
    for (const r of dropped) console.log(`  ${idOf(r)} ${(r.question.log ?? []).map((l) => l.failureReason).join(', ')}: ${answerOf(r.question)?.question ?? '?'}`);
  },

  // The partner's replies the route replaced (the player saw the route's text in their place).
  replaced() {
    const rows = recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^reply_replaced:/.test(n)).map((n) => ({ id: idOf(r), type: r.type, step: s.n, goal: s.goal, note: n }))));
    console.log(`replies replaced: ${rows.length}: ${JSON.stringify(count(rows.map((x) => x.note.replace(/:\d+$/, (m) => (/^:(19|20)\d\d$/.test(m) ? ':<a year>' : ':<a number>')))))}`);
    for (const x of rows) console.log(`  ${x.id} step ${x.step} ${x.goal}: ${x.note}`);
  },

  // The partner's picks the route dropped, by the part picked (names or segment). A `dropped:pick.reason:` note drops one
  // of a kept pick's reasons, not the pick: it is listed apart (review E2H-3).
  picks() {
    const partOf = (s) => (s.goal === 'find_names' || s.part === 'names' ? 'names' : 'segment');
    const rows = recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^dropped:pick:/.test(n)).map((n) => ({ id: idOf(r), goal: s.goal, part: partOf(s), note: n }))));
    for (const part of ['names', 'segment']) {
      const sub = rows.filter((x) => x.part === part);
      console.log(`${part} picks dropped: ${sub.length}: ${JSON.stringify(count(sub.map((x) => x.note)))}`);
      for (const x of sub) console.log(`  ${x.id} ${x.goal}: ${x.note}`);
    }
    const reasons = recs.flatMap((r) => r.steps.flatMap((s) => notesOf(s).filter((n) => /^dropped:pick\.reason:/.test(n)).map((n) => ({ id: idOf(r), goal: s.goal, part: partOf(s), note: n }))));
    console.log(`a reason dropped from a kept pick: ${reasons.length}`);
    for (const x of reasons) console.log(`  ${x.id} ${x.goal} (${x.part}): ${x.note}`);
  },

  // Every step's reply as the model wrote it beside the reply the player was shown (the stored partner exchange): the
  // same, replaced (a `reply_replaced` note), not shown (the step failed), or cut with no note: the route keeps a reply
  // over MODEL_REPLY_MAX to its first and last sentence, else its first (thesisSchema.js keptReplyOf; review E2H-4).
  cut() {
    const tally = { same: 0, replaced: 0, failed: 0, cut: 0, other: 0 };
    const cuts = [];
    for (const r of recs) {
      const shown = (r.stored?.session?.exchanges ?? []).filter((x) => x.who === 'partner');
      for (const s of r.steps.filter((x) => x.sent)) {
        const wrote = answerOf({ sends: (s.sends ?? []).filter((x) => x.answerText) })?.reply ?? null;
        const saw = shown.find((x) => x.stepId === s.stepId)?.text ?? null;
        const notes = notesOf(s);
        if (saw === null) tally.failed += 1;
        else if (notes.some((n) => /^reply_replaced:/.test(n))) tally.replaced += 1;
        else if (wrote === saw) tally.same += 1;
        else if (wrote !== null && wrote.length > MODEL_REPLY_MAX && saw === keptReplyOf(wrote).text) {
          tally.cut += 1;
          cuts.push({ id: idOf(r), n: s.n, goal: s.goal, from: wrote.length, to: saw.length, kept: wrote.startsWith(saw) ? 'its first sentence' : 'its first and last sentence', wrote });
        } else tally.other += 1;
      }
    }
    console.log(`steps sent ${Object.values(tally).reduce((a, b) => a + b, 0)}: ${JSON.stringify(tally)}`);
    for (const x of cuts) console.log(`  ${x.id} step ${x.n} (${x.goal}): ${x.from} -> ${x.to} characters, kept ${x.kept}\n    the model wrote: ${x.wrote}`);
  },

  // Did the partner find a key seller (kept findings' symbols), and did it reach the card? Clear sellers and buyer traps.
  kept() {
    for (const type of ['clear_seller', 'buyer_trap']) {
      const sub = recs.filter((r) => r.type === type);
      let keptHit = 0;
      let cardHit = 0;
      let keptTrap = 0;
      console.log(`\n${type}: ${sub.length}`);
      for (const r of sub) {
        const f = factOf.get(idOf(r));
        const c = caseOf.get(r.caseId);
        const kept = f.keptSymbols ?? f.kept ?? [];
        const hitK = kept.filter((s) => (c.sellers ?? []).includes(s));
        const trapK = kept.filter((s) => (c.traps ?? []).includes(s));
        if (hitK.length) keptHit += 1;
        if (f.cardHits?.length) cardHit += 1;
        if (trapK.length) keptTrap += 1;
        console.log(`  ${idOf(r).padEnd(6)} key sellers ${c.sellers.join(',')} | kept [${kept.join(', ')}] | seller kept: ${hitK.join(',') || 'no'} | on the card: ${f.cardHits?.join(',') || 'no'} | trap kept: ${trapK.join(',') || 'no'}`);
      }
      console.log(`  a key seller among the kept findings in ${keptHit} of ${sub.length}; on the card in ${cardHit}; a trap among the kept findings in ${keptTrap}`);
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
    console.log(`bodies stored ${bodies}; whose stored SHA-256 differs from the body's ${bad}; sends or searches recorded with no stored body ${missing}; validator contexts ${validations}; steps sent with none ${stepsWithout}`);
  },
};

if (!SECTIONS[section]) throw new Error(`no section "${section}" (${Object.keys(SECTIONS).join(', ')})`);
SECTIONS[section]();
