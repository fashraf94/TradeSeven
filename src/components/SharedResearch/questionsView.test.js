// Shared Research B7b — WHAT THE FIVE QUESTIONS' FRAME SHOWS, pure (questionsView.js; build prompt K-5, K-6, K-8, K-9,
// K-11, K-14, K-17). Every table of the build prompt, row by row, read off the server's own answers
// (__fixtures__/questionsAnswers.json, composed with the switch on) where one holds the case, else the minimal input
// the function reads. The restated constants are pinned equal to the shared ones; the words are guarded.

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THESIS_QUESTIONS, PART_QUESTION, INVESTIGATION_QUESTION_MAX, QUESTION_MISSING, STEP_LANDED } from '../../constants/sharedResearch';
import { SR_COPY } from './sharedResearchCopy';
import { findingsById } from './sharedResearchView';
import {
  QUESTION_IDS, QUESTION_PARTS, QUESTION_TEXT_MAX, addedLineOf, answerLineOf, costLinesOf, hasQuestions, landedPhraseOf, lastReportOf, offersOf,
  openQuestionOf, purposeOf, questionOf, researchMarkOf, stillOpenOf, topQuestionOf,
} from './questionsView';
import QA from './__fixtures__/questionsAnswers.json';
import TA from './__fixtures__/thesisAnswers.json';
import { stripComments } from './__fixtures__/sourceText';

const Q = SR_COPY.questions;
const HERE = dirname(fileURLToPath(import.meta.url));
const body = (k) => QA[k].body;
const ctxOf = (k) => ({ thesis: body(k).thesis, byId: findingsById(body(k).record), companies: body(k).companies, agentName: 'Atlas' });
const line = (k, id) => answerLineOf(questionOf(body(k).thesis, id), ctxOf(k));

describe('the restated constants equal the shared ones (the hub-chunk precedent)', () => {
  it('QUESTION_IDS is THESIS_QUESTIONS; QUESTION_PARTS is PART_QUESTION read the other way; QUESTION_TEXT_MAX is INVESTIGATION_QUESTION_MAX', () => {
    expect(QUESTION_IDS).toEqual(THESIS_QUESTIONS);
    const inverted = Object.fromEntries(THESIS_QUESTIONS.map((id) => [id, Object.keys(PART_QUESTION).filter((p) => PART_QUESTION[p] === id)]));
    expect(QUESTION_PARTS).toEqual(inverted);
    expect(QUESTION_TEXT_MAX).toBe(INVESTIGATION_QUESTION_MAX);
  });
  it('every missing code and every landed code has its words (none falls through)', () => {
    for (const code of Object.values(QUESTION_MISSING).flat()) {
      expect(Object.keys(Q.stillOpenBy), code).toContain(code);
      expect(Object.keys(Q.costBy), code).toContain(code);
    }
    for (const code of STEP_LANDED) expect(Object.keys(Q.landed), code).toContain(code);
  });
});

describe('K-2: the frame is chosen by the answer', () => {
  it('an array of questions draws the frame; today\'s answers carry none', () => {
    expect(hasQuestions(body('ownGetOpen').thesis)).toBe(true);
    expect(hasQuestions(TA.walkGetConfirmWhy.body.thesis)).toBe(false);
    expect(hasQuestions({ questions: {} })).toBe(false);
    expect(hasQuestions(null)).toBe(false);
  });
  it('the client never reads the questions switch: no file here or in the service names it', () => {
    const files = [];
    const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|jsx)$/.test(e.name) && !/\.test\./.test(e.name)) files.push(p); } };
    walk(HERE);
    files.push(resolve(HERE, '../../services/sharedResearchService.js'));
    const readers = files.filter((p) => /SHARED_RESEARCH_QUESTIONS_MODE|sharedResearchQuestionsMode/.test(stripComments(readFileSync(p, 'utf8'))));
    expect(files.length).toBeGreaterThan(15);
    expect(readers).toEqual([]);
  });
});

describe('K-5: a row\'s answer line, from the card (the build prompt\'s table, every row)', () => {
  it.each([
    ['real · answered: the lead fact of check.lead', 'ownGetCheckFound', 'real', (k) => findingsById(body(k).record).get(questionOf(body(k).thesis, 'real').check.lead).fact],
    ['real · partly, no_source_found: "No original source found yet"', 'ownGetCheckNone', 'real', () => Q.noSource],
    ['real · open: nothing (the row says Open)', 'ownGetProposed', 'real', () => null],
    ['who · answered: each name as "{Name} ({SYM})", joined', 'ownGetNamed', 'who', () => 'Corning Incorporated (GLW)'],
    ['who · answered, two names', 'storyGetReady', 'who', () => 'NVIDIA Corporation (NVDA) and Advanced Micro Devices, Inc. (AMD)'],
    ['who · partly with the segment chosen: the segment', 'ownGetNames', 'who', () => 'Optical fiber and cable'],
    ['who · partly, a map waiting, no segment: nothing', 'ownGetMap', 'who', () => null],
    ['who · partly under a stale segment: nothing (a stale part is not "set"; review A15)', 'getStaleSegment', 'who', () => null],
    ['who · open: nothing', 'ownGetProposed', 'who', () => null],
    ['why · answered: why.shared', 'ownGetWhyConfirmed', 'why', (k) => body(k).thesis.parts.why.shared],
    ['why · partly, confirm_why: "{agent}\'s reason waits for you"', 'ownGetWhy', 'why', () => 'Atlas’s reason waits for you'],
    ['why · partly, reason_for: nothing', 'getIncompleteWhy', 'why', () => null],
    ['breaks · answered: the wrong-if text', 'ownGetWrongIf', 'breaks', (k) => body(k).thesis.parts.wrongIf.text],
    ['breaks · partly with the wrong-if set: its text', 'storyGetReady', 'breaks', (k) => body(k).thesis.parts.wrongIf.text],
    ['breaks · partly with no wrong-if: nothing', 'ownGetAgainst', 'breaks', () => null],
    ['know · answered: "Next quarterly results · {time frame}"', 'ownGetReady', 'know', () => 'Next quarterly results · Positional · about 30 sessions'],
    ['know · partly with the names set: "Next quarterly results"', 'ownGetNamed', 'know', () => 'Next quarterly results'],
    ['know · open with no names: nothing', 'ownGetProposed', 'know', () => null],
  ])('%s', (_label, k, id, want) => {
    expect(line(k, id)).toBe(want(k));
  });
});

describe('K-6: which question is open', () => {
  it('the server\'s nextQuestion — not the first question not answered', () => {
    const t = body('ownGetCheckNone').thesis;
    expect(t.questions[0]).toMatchObject({ id: 'real', state: 'partly' });
    expect(openQuestionOf(t.nextQuestion, null)).toBe('who');
  });
  it('a tapped row stays open while the nextQuestion it was tapped under stands; a changed nextQuestion spends it; null opens nothing', () => {
    expect(openQuestionOf('who', { id: 'know', atNext: 'who' })).toBe('know');
    expect(openQuestionOf('why', { id: 'know', atNext: 'who' })).toBe('why');
    expect(openQuestionOf('who', { id: null, atNext: 'who' })).toBeNull();
    expect(openQuestionOf(null, null)).toBeNull();
    expect(openQuestionOf(undefined, { id: 'real', atNext: null })).toBe('real');
  });
});

describe('K-8: a step\'s report', () => {
  const report = (k) => body(k).session.exchanges.filter((x) => x.report).at(-1).report;
  it('Added: the lead finding\'s fact and "· and {n} more" when more are Source-backed', () => {
    const r = report('ownCheckFound');
    const lead = findingsById(body('ownCheckFound').record).get(r.added.leadFindingId).fact;
    expect(addedLineOf(r, findingsById(body('ownCheckFound').record), 'Atlas')).toBe(`${lead} · and 1 more`);
  });
  it('Added with no lead: what landed, as phrases; with neither: "Nothing new this step."', () => {
    expect(addedLineOf(report('ownPickTimeFrame'), findingsById(body('ownPickTimeFrame').record), 'Atlas')).toBe('Atlas’s pick for the time frame');
    expect(addedLineOf(report('ownCheckNone'), findingsById(body('ownCheckNone').record), 'Atlas')).toBe(Q.nothingNew);
  });
  it('Added never draws a finding the report does not name — a step that added only an unsourced one', () => {
    const r = report('noAgainst');
    expect(r.added).toMatchObject({ findings: 1, sourceBacked: 0, leadFindingId: null });
    const added = addedLineOf(r, findingsById(body('noAgainst').record), 'Atlas');
    expect(added).toBe(Q.nothingSourceBacked); // C8 W-5 (was "Nothing new this step.")
    for (const f of body('noAgainst').record.findings) expect(added.includes(f.fact)).toBe(false);
  });
  it.each(STEP_LANDED.map((code) => [code]))('the landed phrase for %s', (code) => {
    const want = {
      theme_suggestion: 'A theme to use or replace', segment_map: 'Segments to choose from', why_proposal: 'A reason for you to confirm',
      why_proposal_incomplete: 'A reason, not yet sourced for every company', point_against: 'The point against', wrong_if_options: 'Ways it could be proved wrong',
      time_frame_suggestion: 'A time frame to consider', pick: 'Atlas’s pick for the segment',
    }[code];
    expect(landedPhraseOf({ code, part: 'segment' }, 'Atlas')).toBe(want);
  });
  it('the last report that served a question; none for one no step served', () => {
    expect(lastReportOf(body('ownGetMap').session, 'who').report.landed.map((l) => l.code)).toEqual(['segment_map', 'pick']);
    expect(lastReportOf(body('ownGetMap').session, 'breaks')).toBeNull();
    expect(lastReportOf(body('ownGetCheckFound').session, 'real').report.added.sourceBacked).toBe(2); // the second check, not the first
  });
});

describe('"Still open" and the cost, by missing code (the build prompt\'s second table, every row)', () => {
  const STILL = {
    not_checked: 'The starting claim, checked against a source', no_source_found: 'An original source for the starting claim',
    segment_or_names: 'Where the money goes, and which companies', names: 'The companies the thesis is built on', no_listed_company: 'No listed company has a sourced tie yet',
    segment_stale: 'A source behind the segment changed: choose it again or change it', reasons: 'The reason the companies would earn from it',
    reason_for: 'A sourced reason for AMD', confirm_why: 'Atlas’s reason is ready for you to confirm', point_against: 'The strongest point against',
    wrong_if: 'What would prove it wrong', time_frame: 'How long to give it',
  };
  // C8 W-2 ("isn’t answered yet" for "is open"), W-3 (confirm_why) and W-4 (point_against): the founder's Nov 30 rulings
  const COST = {
    not_checked: 'Question 1 isn’t answered yet. You can save this thesis, but its starting claim was never checked.',
    no_source_found: 'No original source was found for the starting claim. You can still save.',
    segment_or_names: 'Question 2 isn’t answered yet. A thesis needs its companies.', names: 'Question 2 isn’t answered yet. A thesis needs its companies.',
    no_listed_company: 'No listed company has a sourced tie yet, so there is nothing to save.',
    segment_stale: 'A source behind the segment changed. Choose it again before saving.', reasons: 'Question 3 isn’t answered yet. A thesis needs its reason.',
    reason_for: 'AMD still needs a sourced reason.', confirm_why: 'Confirm Atlas’s reason before saving.',
    point_against: 'No point against yet. You can save, but the thesis shows no case against itself.',
    wrong_if: 'Question 4 isn’t answered yet. A thesis needs a result that would prove it wrong.', time_frame: 'Question 5 isn’t answered yet. A thesis needs a time frame.',
  };
  const q = (code) => ({ id: Object.keys(QUESTION_MISSING).find((id) => QUESTION_MISSING[id].includes(code)), state: 'partly', missing: [code === 'reason_for' ? { code, symbols: ['AMD'] } : { code }] });
  it.each(Object.keys(STILL).map((c) => [c]))('%s', (code) => {
    expect(stillOpenOf(q(code), 'Atlas')).toBe(STILL[code]);
    expect(costLinesOf(q(code), 'Atlas').map((c) => c.text)).toEqual([COST[code]]);
  });
  it('an answered question: "Nothing on this question." and no cost; two names in reason_for "need"; each line once', () => {
    expect(stillOpenOf({ id: 'real', state: 'answered', missing: [] }, 'Atlas')).toBe(Q.nothingOnThis);
    expect(costLinesOf({ id: 'real', state: 'answered', missing: [] }, 'Atlas')).toEqual([]);
    expect(costLinesOf({ id: 'why', state: 'partly', missing: [{ code: 'reason_for', symbols: ['NVDA', 'AMD'] }] }, 'Atlas')[0].text).toBe('NVDA and AMD still need a sourced reason.');
    expect(costLinesOf({ id: 'who', state: 'open', missing: [{ code: 'segment_or_names' }, { code: 'names' }] }, 'Atlas')).toHaveLength(1);
    expect(costLinesOf({ id: 'breaks', state: 'open', missing: [{ code: 'point_against' }, { code: 'wrong_if' }] }, 'Atlas').map((c) => c.tone)).toEqual(['gold', 'copper']);
  });
  it('on the server\'s own answers: a story ready without a point against names its cost; an all-answered card none', () => {
    const t = body('storyGetReady').thesis;
    expect(QUESTION_IDS.flatMap((id) => costLinesOf(questionOf(t, id), 'Atlas')).map((c) => c.code)).toEqual(['point_against']);
    expect(QUESTION_IDS.flatMap((id) => costLinesOf(questionOf(body('ownGetReady').thesis, id), 'Atlas'))).toEqual([]);
  });
});

describe('K-9: the purpose line, by goal, from the card — never the model\'s words', () => {
  const purpose = (k, goal, part = null) => {
    const g = body(k).thesis.choices.research.find((x) => x.goal === goal && (x.part ?? null) === part);
    expect(g, `${k} ${goal} ${part}`).toBeTruthy();
    return purposeOf(g, { thesis: body(k).thesis, session: body(k).session });
  };
  it.each([
    ['verify_source, own words', 'ownGetProposed', 'verify_source', null, 'Question 1 · Is it real?', Q.purpose.verify_words],
    ['verify_source, a story', 'storyGetOpen', 'verify_source', null, 'Question 1 · Is it real?', Q.purpose.verify_story],
    ['map_segments, no theme set: the idea', 'ownGetProposed', 'map_segments', null, 'Question 2 · Who earns from it?', 'I’ll break the idea into the parts that earn from it, so you can choose where to look.'],
    ['find_names: the segment', 'ownGetNames', 'find_names', null, 'Question 2 · Who earns from it?', 'I’ll look for listed companies with a sourced tie to Optical fiber and cable.'],
    ['build_why: the names', 'ownGetNamed', 'build_why', null, 'Question 3 · Why would it pay off?', 'I’ll look for the reason GLW would earn from this, with a source for each.'],
    ['find_against: the names', 'ownGetWhyConfirmed', 'find_against', null, 'Question 4 · What could break it?', 'I’ll look for the strongest evidence against GLW, so the thesis says up front what would prove it wrong.'],
    ['strengthen: the part in plain words', 'ownGetNamed', 'strengthen', 'names', 'Question 2 · Who earns from it?', 'I’ll look for more evidence on the companies, for or against what’s set.'],
    ['pick: the part in plain words', 'ownGetAgainst', 'pick', 'wrongIf', 'Question 4 · What could break it?', 'No search. I’ll say which way it could be proved wrong I’d choose, and why, from what we’ve found.'],
  ])('%s', (_label, k, goal, part, head, want) => {
    const p = purpose(k, goal, part);
    expect(p).toEqual({ head, line: want });
    for (const x of body(k).session.exchanges) if (x.text) expect(p.line).not.toBe(x.text);
  });
  it('map_segments and find_names name the theme once one is set', () => {
    const thesis = { parts: { theme: { state: 'set', value: 'Fiber for AI data centers' }, segment: { state: 'unset' }, names: { value: [] } } };
    expect(purposeOf({ goal: 'map_segments', question: 'who' }, { thesis, session: null }).line).toBe('I’ll break Fiber for AI data centers into the parts that earn from it, so you can choose where to look.');
    expect(purposeOf({ goal: 'find_names', question: 'who' }, { thesis, session: null }).line).toBe('I’ll look for listed companies with a sourced tie to Fiber for AI data centers.');
    expect(purposeOf({ goal: 'direction', question: null }, { thesis, session: null })).toBeNull();
  });
});

describe('K-7, K-11: a question\'s offers; the research company\'s marker', () => {
  it('offers are exactly the research choices whose question is the id (direction never), and the free choices of its parts', () => {
    for (const k of ['ownGetProposed', 'ownGetMap', 'ownGetNamed', 'ownGetWhy', 'ownGetAgainst', 'storyGetReady']) {
      const t = body(k).thesis;
      for (const id of QUESTION_IDS) {
        const o = offersOf(t, id);
        expect(o.research, `${k} ${id}`).toEqual(t.choices.research.filter((g) => g.question === id));
        for (const c of o.values) expect(QUESTION_PARTS[id].includes(c.reason === 'drop_unsourced' ? 'why' : c.part), `${k} ${id} ${c.part}`).toBe(true);
      }
    }
    expect(offersOf(body('ownGetAgainst').thesis, 'breaks').text).toMatchObject({ op: 'set', part: 'wrongIf', input: 'text' });
  });
  it('the marker: a research company among the card\'s names (C8 W-6: never a supported one not chosen); none on a game-list story', () => {
    expect(researchMarkOf(body('ownGetNames').thesis, body('ownGetNames').companies)).toBe(false);
    expect(researchMarkOf(body('ownGetNamed').thesis, body('ownGetNamed').companies)).toBe(true);
    expect(researchMarkOf(body('storyGetReady').thesis, body('storyGetReady').companies)).toBe(false);
  });
});

describe('K-3: the top', () => {
  it('own words: the stored question, else the player\'s words; a story: the record\'s question', () => {
    expect(topQuestionOf(body('ownGetProposed').session, body('ownGetProposed').record)).toEqual({ text: body('ownGetProposed').session.question.text, ownWords: true, stored: true });
    expect(topQuestionOf(body('ownGetOpen').session, body('ownGetOpen').record)).toEqual({ text: QA.ids.own.observation, ownWords: true, stored: false });
    expect(topQuestionOf(body('storyGetOpen').session, body('storyGetOpen').record)).toEqual({ text: QA.ids.story.question, ownWords: false, stored: false });
  });
});

describe('K-17: the five questions\' words', () => {
  const strings = (node, out = []) => {
    if (typeof node === 'string') out.push(node);
    else if (typeof node === 'function') for (const a of [['the agent', 'segment'], [1, 1], ['ARG', 2]]) { try { strings(node(...a), out); } catch { /* wrong type */ } }
    else if (node && typeof node === 'object') Object.values(node).forEach((v) => strings(v, out));
    return out;
  };
  const ALL = strings(Q);
  // the build prompt's K-17 list, "Shadow", N-15's "measured against", a price, and no agent's name written in
  const BANNED = [/\bvalidated\b/i, /\bproven\b/i, /\bsupported\b/i, /\bwinner\b/i, /\bbest\b/i, /\bexit\b/i, /\$/, /\bprice\b/i, /Shadow/, /measured against/i, /\bAtlas\b/];
  it('every new string avoids the words the build prompt bans, "Shadow", "measured against" and any price', () => {
    expect(ALL.length).toBeGreaterThan(80);
    expect(ALL.flatMap((s) => BANNED.filter((re) => re.test(s)).map((re) => `${re.source}: ${s}`))).toEqual([]);
  });
  it('the list bites (a planted line each)', () => {
    for (const s of ['The thesis is validated', 'It is proven', 'A supported name', 'The winner', 'The best pick', 'Plan your exit', 'At $40', 'Below this price', 'Shadow says', 'Measured against the S&P 500', 'Atlas suggests']) {
      expect(BANNED.some((re) => re.test(s)), s).toBe(true);
    }
  });
  it('the agent is always the argument: with the fallback, no name is written', () => {
    expect(Q.reasonWaits(SR_COPY.agentFallback)).toBe('Your agent’s reason waits for you');
    expect(Q.landed.pick(SR_COPY.agentFallback, 'segment')).toBe('Your agent’s pick for the segment');
    expect(Q.costBy.confirm_why(SR_COPY.agentFallback)).toBe('Confirm your agent’s reason before saving.'); // C8 W-3
    expect(Q.partnerWording(SR_COPY.agentFallback)).toBe('Your agent’s wording'); // C8 W-7
  });
});
