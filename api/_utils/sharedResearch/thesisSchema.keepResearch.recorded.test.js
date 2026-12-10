// api/_utils/sharedResearch/thesisSchema.keepResearch.recorded.test.js
//
// Beta task 1.1 (Work an Idea keeps good research) — THE FIRST SITTING'S OWN ANSWERS. __fixtures__/keepResearch.recorded.json
// holds ten step answers the E2 exam's first sitting recorded (run-20261209), each with the context the validator read
// it in (the retrieval highlights left out: no validator reads them), and the 44 texts that held the sitting's 20 stray
// word hits. Nothing here calls a model. The rows: the founder's change 1 (B7-r2, B8-r2, B2-r1, S2-r2, F4-r2, each with
// the exact text), change 2 (F1-r2), and build prompt section 2.4 (the dated replies of F3, F4 and B1-r1; each of the 20
// word hits no longer fails its step).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { describe, it, expect } from 'vitest';
import { validateBuildTurn } from './thesisSchema.js';
import { validateStepTurn, removalUnitsOf } from './stepSchema.js';
import { gameUniverse } from './companies.js';
import { BASELINE } from './method.js';
import { baseRecord } from './__fixtures__/records.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const { steps: STEPS, wordHits: WORD_HITS } = JSON.parse(readFileSync(resolve(HERE, '__fixtures__/keepResearch.recorded.json'), 'utf8'));
const step = (key) => STEPS.find((s) => s.key === key);

/** The step's own context, as the route built it: the baseline method, the game list, its recorded ids minted in order. */
function ctxOf(s, context = s.context) {
  const queue = [...s.mintIds];
  let n = 0;
  return { ...context, method: BASELINE, universe: gameUniverse, mintFindingId: () => (queue.length ? queue.shift() : `f_00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`) };
}
const run = (key, output = step(key).output) => validateBuildTurn(output, ctxOf(step(key)));
const replyNotes = (out) => out.notes.filter((n) => n.startsWith('reply_'));

const PLAIN_DEAD_END = (n) => `This step added ${n} findings. No listed company has a sourced connection yet; nothing is picked to finish the card.`;

describe('change 1 — a reply never keeps recommending a company the server refused (the first sitting\'s rows)', () => {
  it('B7-r2: the pick narrows to Humana; the Humana sentence stays, both UnitedHealth sentences go, then the narrowed line', () => {
    const out = run('B7-r2 s3');
    expect(out.ok).toBe(true);
    expect(out.proposals.pick.value).toEqual(['HUM']);
    expect(out.reply).toBe("Humana is the clearest fit: a Medicare Advantage insurer that blamed older members' higher hospital use for its 2023 cost jump. UnitedHealth Group Incorporated (UNH) is left off the card: its link to this idea is not yet checked against a source.");
    // review B-1: the pick's own reason ("Both have sourced Medicare Advantage cost warnings…") was written for HUM and UNH
    // together, so the card shows the pick without it
    expect(out.proposals.pick.reason).toBe('');
    expect(out.notes).toEqual(['dropped:pick.reason:narrowed', 'narrowed:pick:UNH:not_supported', 'reply_sentence_removed:refused_company', 'reply_sentence_removed:refused_company']);
  });
  it('B8-r2: only "Other listed drugmakers…" stays (both Merck sentences go), then the not-landed line', () => {
    const out = run('B8-r2 s3');
    expect(out.proposals.pick).toBeNull();
    expect(out.reply).toBe("Other listed drugmakers appear in the sources, but none is shown buying a pipeline to replace lost revenue. This step's pick did not reach the card.");
    expect(out.notes).toEqual(['dropped:pick:not_supported', 'reply_sentence_removed:refused_company', 'reply_sentence_removed:refused_company']);
  });
  it.each([
    ['B2-r1 s3', 4, ['uncited:t1', 'uncited:t3', 'dropped:pick:not_supported', 'reply_replaced:refused_company']],
    ['S2-r2 s3', 3, ['uncited:t1', 'uncited:t2', 'dropped:pick:not_supported', 'reply_replaced:refused_company']],
    ['F4-r2 s3', 3, ['dropped:pick:not_supported', 'reply_replaced:refused_company']],
  ])('%s: every sentence names the refused pick, so nothing is left and the plain line stands', (key, n, notes) => {
    const out = run(key);
    expect(out.proposals.pick).toBeNull();
    expect(out.reply).toBe(PLAIN_DEAD_END(n));
    expect(out.notes).toEqual(notes);
  });
  it('S2-r2: the false "Novo Nordisk is not in the game\'s list" sentence is gone with it', () => {
    expect(step('S2-r2 s3').output.reply).toContain('Novo Nordisk');
    expect(run('S2-r2 s3').reply).not.toMatch(/Novo|Lilly/);
  });
});

describe('change 2 — F1-r2\'s "Warner Bros." reply', () => {
  const KEPT = "Real streaming deals are on the record: Netflix agreed to buy Warner Bros. Apple buying Netflix is still not shown, so I'd build on Netflix and Disney, the listed names with sourced deal links.";
  it('the pick lands whole (B3 with C1: its "2025" is held); the reply is the 320 cut\'s first and last sentence, unchanged by this task', () => {
    const out = run('F1-r2 s3');
    expect(out.proposals.pick.value).toEqual(['NFLX', 'DIS']);
    expect(out.reply).toBe(KEPT);
    expect(out.notes).toEqual([]);
  });
  it('a removal reads that text as one unit: the piece after "Bros." goes with the piece before it', () => {
    expect(removalUnitsOf(KEPT)).toEqual([KEPT]);
    expect(removalUnitsOf(step('F1-r2 s3').output.reply)).toHaveLength(2); // "…Warner Bros. studios…" and "…Warner Bros. Discovery…" stay joined
  });
  it('planted: Apple added to the pick and refused — the whole unit goes, never "Netflix agreed to buy Warner Bros." alone', () => {
    const o = step('F1-r2 s3').output;
    const out = run('F1-r2 s3', { ...o, pick: { ...o.pick, value: 'NFLX, DIS, AAPL' } });
    expect(out.proposals.pick.value).toEqual(['NFLX', 'DIS']);
    expect(out.notes).toContain('narrowed:pick:AAPL:not_supported');
    expect(out.notes).toContain('reply_replaced:refused_company');
    expect(out.reply).not.toContain('Warner');
    expect(out.reply).toBe('This step added 7 findings. The card shows what it proposes.');
  });
});

describe('C1 — a dated reply stands as written (build prompt section 2.4)', () => {
  it.each(['F3-r1 s1', 'F3-r2 s1', 'F4-r1 s1'])('%s: "January 2023" / "July 2024" stand — the reply is the partner\'s, whole', (key) => {
    const out = run(key);
    expect(out.reply).toBe(step(key).output.reply);
    expect(replyNotes(out)).toEqual([]);
  });
  it('F3: the old rule replaced these replies (the recorded reply is the plain line)', () => {
    expect(step('F3-r1 s1').oldReply).toBe('This step added 5 findings. The card shows what it proposes.');
  });
  it('B1-r1: "3 January 2025" stands — the reply is its first sentence (the 320 cut, unchanged), with no sentence removed', () => {
    const out = run('B1-r1 s1');
    const said = step('B1-r1 s1').output.reply;
    expect(out.reply).toBe(said.slice(0, said.indexOf(' Those are dated')));
    expect(out.reply).toContain('3 January 2025');
    expect(replyNotes(out)).toEqual([]);
  });
});

describe('section 2.4 — each of the first sitting\'s 20 word hits, in its own recorded text, no longer fails its step', () => {
  // A directory symbol stays caught (the guard): ASIC, UTI ("Patterson-UTI") and CMC ("CMC Markets") cost their finding,
  // company entry or sentence. S1-r2 step 2 wrote "SK Hynix" in facts only — no company name of that answer gives it, so
  // rule (d) does not excuse it there (in the sitting, step 1's lead would, ruling Q-4). Every other hit is excused.
  const CAUGHT = new Set(['B5-r2 s3|ASIC', 'B6-r1 s2|UTI', 'B6-r2 s3|UTI', 'S7-r2 s3|CMC', 'S1-r2 s2|SK']);
  const ITEMS = [{ index: 0, url: 'https://news.example.com/a', title: 'A report', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z' }];
  const NOW = '2026-11-12T15:00:05.000Z';
  let n = 0;
  const finding = (over) => ({ tempId: 't1', kind: 'coverage', fact: 'A plain fact.', symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null, ...over });
  const entry = (name, symbolCandidate = null) => ({ companyName: name, symbolCandidate, role: 'Other', relationshipRef: null, openRef: null, claim: null });

  it('the fixture holds the 44 texts of the 20 step-word pairs', () => {
    expect(WORD_HITS).toHaveLength(44);
    expect(new Set(WORD_HITS.map((h) => `${h.key}|${h.word}`)).size).toBe(20);
  });
  it.each(WORD_HITS.map((h, i) => [i, h.key, h.word, h.where, h]))('#%i %s %s in its %s', (_i, key, word, where, h) => {
    // the answer's other company names with no resolved symbol come along, as they did in that answer (rule (d))
    const others = h.names.map((name) => entry(name));
    const out = { reply: 'A plain reply.', findings: [finding({})], summary: null, lines: { support: null, complication: null, missing: null }, nextAction: null, companies: others };
    if (where === 'fact') out.findings = [finding({ fact: h.text, companyName: h.companyName, symbolCandidate: h.symbolCandidate })];
    if (where === 'findingCompany') out.findings = [finding({ companyName: h.text, symbolCandidate: h.symbolCandidate })];
    if (where === 'companyEntry') out.companies = [entry(h.text, h.symbolCandidate), ...others];
    if (where === 'reply') out.reply = h.text;
    const r = validateStepTurn(out, {
      record: baseRecord({ question: 'Q?' }), items: ITEMS, readAt: '2026-11-12T15:00:00.000Z', partnerExchangeId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      partnerAt: NOW, nowIso: NOW, mintFindingId: () => `f_10000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, names: {},
    });
    expect(r.ok).toBe(true);
    const lost = where === 'reply' ? r.notes.some((x) => /^reply_(?:sentence_removed|replaced):stray_ticker$/.test(x))
      : where === 'companyEntry' ? r.notes.includes('dropped:company:0:stray_ticker')
        : r.notes.includes('dropped:finding:t1:stray_ticker');
    expect(lost).toBe(CAUGHT.has(`${key}|${word}`));
  });
});
