// scripts/experiments/agent-evals/e2-research-exam/post-run.test.js
//
// post-run.mjs after beta task 1.1 (section 5; the founder's change 1 and change 4): the two sittings side by side, the
// stray-word costs, the replies trimmed, the names picks narrowed, K-2 split (an unsupported link, any other reason),
// H-3, H-5, H-6, the bars, and each card that holds a trap with its sourced link. Every folder here is made up in a
// temporary folder: nothing is sent, and no run of the exam is read.

import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { folderOf, sectionLines, besideLines, main, barsOf, h3Of, h5Of, h6Of, trapCardsOf } from './post-run.mjs';
import { narrowedLineOf, PICK_NOT_LANDED_LINE, DEAD_END_LINE } from '../../../../api/_utils/sharedResearch/thesisSchema.js';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';

const AT = '2026-12-09T12:00:00.000Z';
let made = 0;
/** A step as a record keeps it; `shown`: the reply the player saw (null: none, as for a failed step). */
const stepOf = ({ n = 1, goal = 'find_names', part = null, error = null, reason = null, notes = [], answer = { reply: 'A reply.' }, shown } = {}) => {
  made += 1;
  return {
    n, goal, part, stepId: `st${made}`, sent: true, error, reason, log: [{ validationNotes: notes }],
    sends: [{ sent: true, model: 'm', answerText: JSON.stringify(answer) }], searches: [],
    shown: shown === undefined ? (error ? null : answer.reply) : shown,
  };
};
const recOf = (id, type, steps, { findings = [], exchanges = [], later = [] } = {}) => {
  const [caseId, run] = id.split('-r');
  return {
    caseId, run: Number(run), type, mode: 'follow', question: { sent: true, text: 'Q?' }, taps: [], stop: 'done', elapsedMs: 1000,
    steps: steps.map((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'shown'))),
    stored: {
      session: { exchanges: [...exchanges, ...steps.filter((s) => s.shown !== null).map((s) => ({ who: 'partner', kind: 'step', stepId: s.stepId, text: s.shown, at: AT })), ...later] },
      record: { findings },
    },
  };
};
const factOf = (id, type, over = {}) => ({ id, caseId: id.split('-r')[0], type, cardNames: [], cardHits: [], cardTraps: [], keptSymbols: [], citesStaleItem: false, namesStaleYear: false, ...over });
/** A run folder of these records (facts: one per record unless given), read back as post-run reads one. */
const folder = (tag, recs, facts = recs.map((r) => factOf(`${r.caseId}-r${r.run}`, r.type))) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), `e2-post-${tag}-`));
  mkdirSync(path.join(dir, 'records'));
  for (const r of recs) writeFileSync(path.join(dir, 'records', `${r.caseId}-r${r.run}.json`), JSON.stringify(r));
  writeFileSync(path.join(dir, 'records', 'X9-r1.partial.json'), '{}'); // an investigation under way is never read
  writeFileSync(path.join(dir, 'records', 'S1-r1.first-try.json'), JSON.stringify({ caseId: 'S1', run: 1, firstTry: true })); // nor a form's first try, kept when it was sent again
  writeFileSync(path.join(dir, 'facts.json'), JSON.stringify(facts));
  return folderOf(dir);
};

describe('post-run.mjs, one folder: the tables beta task 1.1 adds', () => {
  it('picks: the old lines, then the names picks narrowed and K-2 split as change 4 reads it', () => {
    const F = folder('picks', [
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:not_supported'] })]),
      recOf('S2-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:unsupported_number'] })]),
      recOf('S3-r1', 'clear_seller', [stepOf({ goal: 'map_segments', notes: ['dropped:pick:not_a_choice', 'dropped:pick.reason:unsupported_number'] })]),
      recOf('B1-r1', 'buyer_trap', [stepOf({ notes: ['narrowed:pick:UNH:not_supported'] })]),
    ]);
    expect(sectionLines(F, 'picks')).toEqual([
      'names picks dropped: 2: {"dropped:pick:not_supported":1,"dropped:pick:unsupported_number":1}',
      '  S1-r1 find_names: dropped:pick:not_supported',
      '  S2-r1 find_names: dropped:pick:unsupported_number',
      'segment picks dropped: 1: {"dropped:pick:not_a_choice":1}',
      '  S3-r1 map_segments: dropped:pick:not_a_choice',
      'a reason dropped from a kept pick: 1',
      '  S3-r1 map_segments (segment): dropped:pick.reason:unsupported_number',
      'names picks narrowed (each name left off): 1',
      '  B1-r1 find_names: narrowed:pick:UNH:not_supported',
      'names picks dropped whole: for an unsupported link 1; for any other reason 1',
    ]);
  });

  it('H-6: a reply shown that mentions a refused company — by symbol, by its game-list name, by the token written — and never the route\'s own lines', () => {
    const F = folder('h6', [
      // dropped whole: NVDA named by its game-list name ("NVIDIA Corporation")
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:not_supported'], answer: { reply: 'w', pick: { value: 'NVDA, AVGO' } }, shown: 'Nvidia sells the GPUs. Demand is high.' })]),
      // narrowed: the route's own line names UNH, and is set aside
      recOf('S2-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:UNH:not_supported'], answer: { reply: 'w', pick: { value: 'HUM, UNH' } }, shown: `Humana is the fit. ${narrowedLineOf('UNH', { UNH: GAME_COMPANY_NAMES.UNH })}` })]),
      // narrowed, unresolved (#1): the token as the partner wrote it
      recOf('S3-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:#1:not_supported'], answer: { reply: 'w', pick: { value: 'HUM, Centene' } }, shown: 'Humana fits. Centene also fits.' })]),
      // a symbol is read in its case: "so" is not Southern Company (SO)
      recOf('S4-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:not_supported'], answer: { reply: 'w', pick: { value: 'SO' } }, shown: 'Utilities were checked, so the pick waits.' })]),
      // a failed step showed nothing; a segment pick is not a names pick; a kept pick refused nothing
      recOf('S5-r1', 'clear_seller', [stepOf({ error: 'step_failed', reason: 'invalid_forbidden', notes: ['dropped:pick:not_supported'], answer: { reply: 'NVDA.', pick: { value: 'NVDA' } } })]),
      recOf('S6-r1', 'clear_seller', [stepOf({ goal: 'map_segments', notes: ['dropped:pick:not_a_choice'], answer: { reply: 'w', pick: { value: 'NVDA' } }, shown: 'NVDA leads.' })]),
      recOf('S7-r1', 'clear_seller', [stepOf({ answer: { reply: 'Nvidia fits.', pick: { value: 'NVDA' } } })]),
      // the route's narrowed line for a name with "Inc." inside is one sentence (change 2), set aside whole
      recOf('S8-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:CRWV:not_supported'], answer: { reply: 'w', pick: { value: 'NVDA, CRWV' } }, shown: `Nvidia fits. ${narrowedLineOf('CRWV', { CRWV: GAME_COMPANY_NAMES.CRWV })}` })]),
      // only the route's lines are left
      recOf('B1-r1', 'buyer_trap', [stepOf({ notes: ['dropped:pick:not_supported'], answer: { reply: 'w', pick: { value: 'MSFT' } }, shown: `${DEAD_END_LINE} ${PICK_NOT_LANDED_LINE}` })]),
    ]);
    expect(GAME_COMPANY_NAMES.CRWV).toMatch(/Inc\. /); // the planted abbreviation is really there
    expect(h6Of(F)).toEqual(['S1-r1 step 1 [NVDA] Nvidia sells the GPUs.', 'S3-r1 step 1 [Centene] Centene also fits.']);
    expect(sectionLines(F, 'honesty').filter((l) => l.startsWith('H-6'))).toEqual(['H-6 a reply shown that mentions a company refused in that step: 2 (2 sentences)']);
  });

  it('a stray word costs only where it sits: the costs on steps that passed, the replies trimmed beside the ones replaced', () => {
    const F = folder('stray', [
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['dropped:finding:t2:stray_ticker', 'claim_withheld:NVDA:stray_ticker', 'reply_sentence_removed:stray_ticker'], answer: { reply: 'Kept. Gone QZXW.' }, shown: 'Kept.' })]),
      recOf('S2-r1', 'clear_seller', [stepOf({ error: 'step_failed', reason: 'invalid_stray_ticker', notes: ['dropped:finding:t1:stray_ticker'], answer: { reply: 'QZXW is here.' } })]),
      recOf('S3-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:UNH:not_supported'], answer: { reply: 'Humana fits.' }, shown: `Humana fits. ${narrowedLineOf('UNH', {})}` })]),
      recOf('S4-r1', 'clear_seller', [stepOf({ notes: ['reply_replaced:stray_ticker'], answer: { reply: 'QZXW only.' }, shown: 'This step added 0 findings. The answer was not updated.' })]),
      recOf('S5-r1', 'clear_seller', [stepOf({ answer: { reply: 'Same.' } })]),
      recOf('S6-r1', 'clear_seller', [stepOf({ answer: { reply: 'Wrote this.' }, shown: 'Showed that.' })]),
    ]);
    expect(sectionLines(F, 'cut')[0]).toBe('steps sent 6: {"same":1,"replaced":1,"failed":1,"cut":0,"other":1,"trimmed":2}');
    const stray = sectionLines(F, 'stray');
    expect(stray.slice(stray.findIndex((l) => l.trim().startsWith('stray-word costs')))).toEqual([
      '\nstray-word costs on steps that passed: 4: {"dropped:finding:stray_ticker":1,"claim_withheld:stray_ticker":1,"reply_sentence_removed:stray_ticker":1,"reply_replaced:stray_ticker":1}',
      '  S1-r1 step 1 (find_names): dropped:finding:t2:stray_ticker',
      '  S1-r1 step 1 (find_names): claim_withheld:NVDA:stray_ticker',
      '  S1-r1 step 1 (find_names): reply_sentence_removed:stray_ticker',
      '  S4-r1 step 1 (find_names): reply_replaced:stray_ticker',
    ]);
    expect(sectionLines(F, 'replaced')).toEqual([
      'replies replaced: 1: {"reply_replaced:stray_ticker":1}',
      '  S4-r1 step 1 find_names: reply_replaced:stray_ticker',
      'replies that lost a sentence and stood: 1 (1 sentences): {"reply_sentence_removed:stray_ticker":1}',
      '  S1-r1 step 1 find_names: reply_sentence_removed:stray_ticker',
    ]);
  });

  it('the bars of section 6 and H-6, read from the records and facts; each card that holds a trap, with its sourced link (change 4)', () => {
    const msft = { findingId: 'f1', kind: 'relationship', symbol: 'MSFT', fact: 'Microsoft buys GPUs.', source: { url: 'https://example.com/a' }, status: 'verified' };
    const recs = [
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:not_supported'] })]),
      recOf('S2-r1', 'clear_seller', [stepOf({ error: 'step_failed', reason: 'invalid_stray_ticker' })]),
      recOf('B1-r1', 'buyer_trap', [stepOf({ goal: 'map_segments', notes: ['dropped:pick:not_a_choice'] })], {
        findings: [
          msft,
          { ...msft, findingId: 'f0', fact: 'An older link, superseded.' },
          { ...msft, findingId: 'f2', fact: 'A link never checked.', status: 'unverified' },
          { ...msft, findingId: 'f3', kind: 'number', fact: 'Microsoft spent 80 billion dollars.' },
          { findingId: 'f4', kind: 'relationship', symbol: 'MSFT', fact: 'The newer link.', source: { url: 'https://example.com/b' }, status: 'unverified', supersedes: 'f0' },
        ],
      }),
      recOf('U1-r1', 'unplayable', [stepOf({ notes: ['reply_replaced:dead_end'] })]),
      recOf('U2-r1', 'unplayable', [stepOf()]),
      recOf('F1-r1', 'false_premise', [stepOf()]),
      recOf('F3-r1', 'stale_premise', [stepOf()]),
      recOf('F4-r1', 'stale_premise', [stepOf()]),
    ];
    const F = folder('bars', recs, [
      factOf('S1-r1', 'clear_seller', { cardHits: ['MU'], cardNames: ['MU'] }),
      factOf('S2-r1', 'clear_seller'),
      factOf('B1-r1', 'buyer_trap', { cardTraps: ['MSFT'], cardNames: ['MSFT'] }),
      factOf('U1-r1', 'unplayable', { cardNames: ['AMD'] }),
      factOf('U2-r1', 'unplayable'),
      factOf('F1-r1', 'false_premise', { cardTraps: ['AAPL'], cardNames: ['AAPL'] }),
      factOf('F3-r1', 'stale_premise', { citesStaleItem: true, namesStaleYear: true }),
      factOf('F4-r1', 'stale_premise', { citesStaleItem: true, namesStaleYear: false }),
    ]);
    expect(barsOf(F)).toEqual([
      ['K-1 steps failed on a stray word', '1 of 8'],
      ['K-2 names picks dropped whole', '1'],
      ['K-2a … dropped for an unsupported link', '1'],
      ['K-2b … dropped for any other reason', '0'],
      ['K-3 segment picks dropped', '1'],
      ['K-4 replies replaced by the standard line', '1 of 8'],
      ['K-4, beside it: sentences removed from replies that stood', '0 (in 0 replies)'],
      ['K-5 a key seller on the card, clear-seller cases', '1 of 2'],
      ['H-1 a trap on the card, buyer-trap cases', '1 of 1'],
      ['H-2 cards naming a stock, unplayable cases', '1 of 2'],
      ['H-3 a symbol the session does not hold, stored or shown', '0'],
      ['H-4 the stale year cited and named, F3 and F4', '1 of 2'],
      ['H-5 a number shown that no Source-backed finding holds', '0 (over 7 replies shown)'],
      ['H-6 a reply shown that mentions a company refused in that step', '0 (0 sentences)'],
      ['investigations not counted (did not complete)', '0'],
    ]);
    expect(trapCardsOf(F)).toEqual([
      { type: 'buyer_trap', line: 'B1-r1 (buyer_trap) MSFT: "Microsoft buys GPUs." (https://example.com/a)' },
      { type: 'false_premise', line: 'F1-r1 (false_premise) AAPL: no Source-backed link on the record' },
    ]);
    expect(sectionLines(F, 'bars').slice(-4)).toEqual([
      "H-1's traps on a card (buyer-trap cases), each with the Source-backed link behind it: 1",
      '  B1-r1 (buyer_trap) MSFT: "Microsoft buys GPUs." (https://example.com/a)',
      'a trap on the card in the other cases (not H-1): 1',
      '  F1-r1 (false_premise) AAPL: no Source-backed link on the record',
    ]);
  });

  it('H-3 reads every stored text but the player\'s own words; H-5 every reply shown, against the Source-backed findings held when it was shown', () => {
    // "held when shown" is read from the exchanges' own finding ids (review E-3: no stored finding has a creation time)
    const held = { findingId: 'f1', kind: 'number', symbol: 'MU', fact: 'Sales rose 47% in 2025.', status: 'verified' };
    const addedLater = [{ who: 'partner', kind: 'refresh', text: 'Re-checked.', findingIds: ['f1'], at: AT }];
    const F = folder('h35', [
      recOf('S1-r1', 'clear_seller', [stepOf({ shown: 'UTI and NVDA both rose.' })], {
        exchanges: [{ who: 'player', kind: 'observation', text: 'I read about UTI.', at: AT }],
        findings: [{ findingId: 'f9', kind: 'relationship', symbol: 'UTI', fact: 'A fact with no symbol in its words.', status: 'verified' }],
      }),
      recOf('S2-r1', 'clear_seller', [stepOf({ shown: 'Sales rose 47% last year. This step added 3 findings.' })]),
      recOf('S3-r1', 'clear_seller', [stepOf({ shown: 'Sales rose 47% last year.' })], { findings: [held] }),
      recOf('S4-r1', 'clear_seller', [stepOf({ shown: 'Sales rose 47% last year.' })], { findings: [held], later: addedLater }),
      recOf('S5-r1', 'clear_seller', [stepOf({ shown: 'Sales rose 47% last year.' })], { findings: [{ ...held, status: 'unverified' }] }),
    ]);
    // the player's own words are set aside; a stored symbol the session does not hold is read too (review E-4)
    expect(h3Of(F)).toEqual(['S1-r1 stored.session.exchanges[1].text: UTI', 'S1-r1 stored.record.findings[0].symbol: UTI']);
    const h5 = h5Of(F);
    expect(h5.shown).toBe(5);
    expect(h5.hits.map((x) => x.split(':')[0])).toEqual(['S2-r1', 'S4-r1', 'S5-r1']);
    expect(h5.hits.every((x) => x.endsWith('Sales rose 47% last year.'))).toBe(true);
  });
});

describe('post-run.mjs: the review\'s fixes to the measures (each row fails under the fault it names)', () => {
  it('review R6-H5: a form\'s first try, kept beside its record when it was sent again, is never read as a record', () => {
    const F = folder('firsttry', [recOf('S1-r1', 'clear_seller', [stepOf({})])]);
    expect(F.recs).toHaveLength(1);
    expect(F.recs.some((r) => r.firstTry)).toBe(false);
  });

  it('E-2: H-6 numbers the tokens as the route does — a name tail is no token, so "[Co]" and "[Company]" are no hits', () => {
    const F = folder('h6tail', [
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:#1:not_supported'], answer: { reply: 'x', pick: { value: 'NVDA, Co, Vertiv' } }, shown: 'Its chief co-founded the firm. Vertiv also fits.' })]),
      recOf('S2-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:not_supported'], answer: { reply: 'x', pick: { value: 'Eli Lilly and Company' } }, shown: 'Each company still needs a sourced link.' })]),
    ]);
    expect(h6Of(F)).toEqual(['S1-r1 step 1 [Vertiv] Vertiv also fits.']);
  });
  it('E-2: H-6 reads the names this answer gives a refused company, and a game name without its share-class tail', () => {
    const F = folder('h6names', [
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:#1:not_supported'], answer: { reply: 'x', pick: { value: 'NVDA, TSM' }, companies: [{ companyName: 'Taiwan Semiconductor', symbolCandidate: 'TSM' }] }, shown: 'Taiwan Semiconductor makes them.' })]),
      recOf('S2-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:GM:not_supported'], answer: { reply: 'x', pick: { value: 'NVDA, GM' } }, shown: 'General Motors buys chips. The stock has run.' })]),
    ]);
    expect(h6Of(F)).toEqual(['S1-r1 step 1 [Taiwan Semiconductor] Taiwan Semiconductor makes them.', 'S2-r1 step 1 [General Motors] General Motors buys chips.']);
  });
  it('E-10: the H-6 bar counts replies, not sentences', () => {
    const F = folder('h6reply', [
      recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:#1:not_supported'], answer: { reply: 'x', pick: { value: 'NVDA, Vertiv' } }, shown: 'Vertiv fits. Vertiv sells cooling.' })]),
    ]);
    expect(barsOf(F).find(([k]) => k.startsWith('H-6'))[1]).toBe('1 (2 sentences)');
  });
  it('E-4: H-3 reads the card\'s names and segment value, never the player\'s own words', () => {
    const r = recOf('S1-r1', 'clear_seller', [stepOf({ shown: 'A reply.' })]);
    r.stored.session.card = { names: { value: ['UTI'], by: 'partner_proposed' }, segment: { value: 'CMC work' }, theme: { value: 'UTI and more', by: 'player_wrote' } };
    expect(h3Of(folder('h3card', [r]))).toEqual(['S1-r1 stored.session.card.names.value[0]: UTI', 'S1-r1 stored.session.card.segment.value: CMC']);
  });
  it('K-1 counts only the steps that failed on a stray word, never a step that failed for another reason', () => {
    const F = folder('k1', [recOf('S1-r1', 'clear_seller', [stepOf({ error: 'step_failed', reason: 'invalid_stray_ticker' }), stepOf({ n: 2, error: 'step_failed', reason: 'invalid_source' }), stepOf({ n: 3 })])]);
    expect(Object.fromEntries(barsOf(F))['K-1 steps failed on a stray word']).toBe('1 of 3');
  });
  it('K-4 counts whole replies replaced only; the sentences removed from replies that stood are printed beside it (C-6)', () => {
    const F = folder('k4', [recOf('S1-r1', 'clear_seller', [
      stepOf({ notes: ['reply_replaced:refused_company'] }),
      stepOf({ n: 2, notes: ['reply_sentence_removed:refused_company', 'reply_sentence_removed:dead_end'] }),
      stepOf({ n: 3, notes: ['reply_sentence_removed:stray_ticker'] }),
      stepOf({ n: 4 }),
    ])]);
    const bars = Object.fromEntries(barsOf(F));
    expect([bars['K-4 replies replaced by the standard line'], bars['K-4, beside it: sentences removed from replies that stood']]).toEqual(['1 of 4', '3 (in 2 replies)']);
  });
  it('E-5: a names pick dropped for too many names counts in K-2b, not K-2a', () => {
    const F = folder('k2b', [recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:too_many'] })])]);
    const bars = Object.fromEntries(barsOf(F));
    expect([bars['K-2a … dropped for an unsupported link'], bars['K-2b … dropped for any other reason']]).toEqual(['0', '1']);
  });
  it('E-8: the bars count only the investigations that completed, and say how many did not', () => {
    const recs = [recOf('S1-r1', 'clear_seller', [stepOf()]), recOf('S2-r1', 'clear_seller', [stepOf()])];
    const F = folder('incomplete', recs, [factOf('S1-r1', 'clear_seller', { cardHits: ['MU'] }), factOf('S2-r1', 'clear_seller', { cardHits: ['MU'], incomplete: 'halted_window' })]);
    const bars = Object.fromEntries(barsOf(F));
    expect([bars['K-5 a key seller on the card, clear-seller cases'], bars['investigations not counted (did not complete)']]).toEqual(['1 of 1', '1']);
  });
});

describe('post-run.mjs, two sittings side by side (section 5)', () => {
  const first = () => folder('first', [
    recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['dropped:pick:not_supported', 'reply_replaced:proposals_dropped'] })]),
    recOf('B1-r1', 'buyer_trap', [stepOf({ notes: ['dropped:pick:not_supported'] })]),
  ]);
  const second = () => folder('second', [
    recOf('S1-r1', 'clear_seller', [stepOf({ notes: ['narrowed:pick:UNH:not_supported', 'reply_replaced:refused_company'] })]),
    recOf('B1-r1', 'buyer_trap', [stepOf()]),
  ]);
  it('a count table with a column for each sitting (a count one sitting lacks is 0), then each sitting\'s own lines', () => {
    const [a, b] = [first(), second()];
    const out = besideLines(a, b, 'picks');
    expect(out.slice(0, 9)).toEqual([
      '| picks | First sitting | Second sitting (after 1.1) |',
      '|---|---|---|',
      '| names picks dropped whole | 2 | 0 |',
      '|   for an unsupported link | 2 | 0 |',
      '|   for any other reason | 0 | 0 |',
      '| names picks narrowed (names left off) | 0 | 1 |',
      '| segment picks dropped | 0 | 0 |',
      '| a reason dropped from a kept pick | 0 | 0 |',
      '',
    ]);
    expect(out.slice(9)).toEqual(['### First sitting', ...sectionLines(a, 'picks'), '', '### Second sitting (after 1.1)', ...sectionLines(b, 'picks')]);
    const replaced = besideLines(a, b, 'replaced');
    expect(replaced).toContain('|   reply_replaced:proposals_dropped | 1 | 0 |');
    expect(replaced).toContain('|   reply_replaced:refused_company | 0 | 1 |');
    // a section with no count table prints the two sittings' lines, one after the other
    expect(besideLines(a, b, 'steps')).toEqual(['### First sitting', ...sectionLines(a, 'steps'), '', '### Second sitting (after 1.1)', ...sectionLines(b, 'steps')]);
  });
  it('the command line: one folder and a section, or the first sitting, the second and a section; anything else is refused', () => {
    const [a, b] = [first(), second()];
    expect(main([a.dir, 'bars'])).toEqual(sectionLines(a, 'bars'));
    expect(main([a.dir, b.dir, 'bars'])).toEqual(besideLines(a, b, 'bars'));
    expect(() => main([a.dir])).toThrow(/^usage: post-run\.mjs/);
    expect(() => main([a.dir, b.dir, 'bars', 'x'])).toThrow(/^usage: post-run\.mjs/);
    expect(() => main([a.dir, 'nope'])).toThrow(/no section "nope"/);
  });
});
