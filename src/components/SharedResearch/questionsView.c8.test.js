// Shared Research — B7b's report rulings, pure (Amendment C §C8, W-1 to W-10; the founder's rulings of Nov 30, 2026 on
// the B7b report's Q-1 to Q-10). Each ruling's words and rules, read off the server's own answers
// (__fixtures__/questionsAnswers.json, composed with the switch on) where one holds the case, else the minimal input the
// function reads. The frame's draws are in SharedResearchSheetBody.questionsC8.jsdom.test.jsx.

import { describe, expect, it } from 'vitest';
import { SR_COPY } from './sharedResearchCopy';
import { findingsById } from './sharedResearchView';
import {
  QUESTION_IDS, addedLineOf, answerLineOf, claimCheckLabelOf, costLinesOf, emptyLineOf, movedOnFrom, openQuestionOf, questionOf,
  researchMarkOf, wordingMarkOf,
} from './questionsView';
import QA from './__fixtures__/questionsAnswers.json';

const Q = SR_COPY.questions;
const body = (k) => QA[k].body;
const ctxOf = (k) => ({ thesis: body(k).thesis, byId: findingsById(body(k).record), companies: body(k).companies, agentName: 'Atlas' });
const GETS = Object.keys(QA).filter((k) => Array.isArray(QA[k]?.body?.thesis?.questions));

describe('W-1: the claim check on own words', () => {
  it('on own words the claim check\'s research button reads "Check what you wrote against a source"; a story keeps today\'s label', () => {
    expect(Q.checkWords).toBe('Check what you wrote against a source');
    const own = body('ownGetProposed');
    const check = own.thesis.choices.research.find((g) => g.goal === 'verify_source');
    expect(own.session.entry.kind).toBe('observation');
    expect(claimCheckLabelOf(check, own.session)).toBe(Q.checkWords);
    const story = body('storyGetOpen');
    expect(claimCheckLabelOf(story.thesis.choices.research.find((g) => g.goal === 'verify_source'), story.session)).toBeNull();
    // only the claim check: every other step keeps today's label on own words too
    for (const g of own.thesis.choices.research.filter((x) => x.goal !== 'verify_source')) expect(claimCheckLabelOf(g, own.session), g.goal).toBeNull();
  });
});

describe('W-2: "Open" only for an open question', () => {
  it('a row with nothing to show: "Open" when the server\'s state is open, "Not set yet" when partly', () => {
    expect(Q.notSetYet).toBe('Not set yet');
    expect(emptyLineOf({ id: 'who', state: 'open' })).toBe('Open');
    expect(emptyLineOf({ id: 'who', state: 'partly' })).toBe('Not set yet');
    expect(emptyLineOf({ id: 'who', state: 'answered' })).toBe(Q.states.answered);
  });
  it('on every answer the server composed: a row reads "Open" only when its state is open', () => {
    let partlyEmpty = 0;
    for (const k of GETS) {
      for (const q of body(k).thesis.questions) {
        const shown = answerLineOf(q, ctxOf(k)) ?? emptyLineOf(q);
        if (shown === Q.open) expect(q.state, `${k} ${q.id}`).toBe('open');
        if (q.state === 'partly' && answerLineOf(q, ctxOf(k)) === null) { partlyEmpty += 1; expect(shown, `${k} ${q.id}`).toBe('Not set yet'); }
      }
    }
    expect(partlyEmpty).toBeGreaterThan(0); // the case is on the fixtures (a map waiting, a stale segment, a why to confirm…)
  });
  it('every cost line that said "Question {n} is open." says "Question {n} isn\'t answered yet." — the rest of each line unchanged', () => {
    const WAS = {
      not_checked: 'Question 1 is open. You can save this thesis, but its starting claim was never checked.',
      segment_or_names: 'Question 2 is open. A thesis needs its companies.',
      names: 'Question 2 is open. A thesis needs its companies.',
      reasons: 'Question 3 is open. A thesis needs its reason.',
      wrong_if: 'Question 4 is open. A thesis needs a result that would prove it wrong.',
      time_frame: 'Question 5 is open. A thesis needs a time frame.',
    };
    for (const [code, was] of Object.entries(WAS)) {
      expect(Q.costBy[code](), code).toBe(was.replace(/^Question (\d) is open\./, 'Question $1 isn’t answered yet.'));
    }
    const all = Object.keys(Q.costBy).map((code) => Q.costBy[code]('Atlas', 1));
    expect(all.filter((s) => /is open\b/.test(s))).toEqual([]);
  });
});

describe('W-3, W-4: the confirm and the point against, as the readiness check says them', () => {
  it('confirm_why: "Confirm {agent}\'s reason before saving."', () => {
    expect(costLinesOf({ id: 'why', state: 'partly', missing: [{ code: 'confirm_why' }] }, 'Atlas').map((c) => c.text)).toEqual(['Confirm Atlas’s reason before saving.']);
    expect(costLinesOf(questionOf(body('ownGetWhy').thesis, 'why'), 'Atlas').map((c) => c.code)).toEqual(['confirm_why']);
  });
  it('point_against: "No point against yet. You can save, but the thesis shows no case against itself."', () => {
    const lines = costLinesOf(questionOf(body('storyGetReady').thesis, 'breaks'), 'Atlas');
    expect(lines.map((c) => c.text)).toEqual(['No point against yet. You can save, but the thesis shows no case against itself.']);
  });
});

describe('W-5: "Added:" for a step that added nothing Source-backed', () => {
  it('findings added, none Source-backed, nothing landed: "Nothing Source-backed this step."', () => {
    expect(Q.nothingSourceBacked).toBe('Nothing Source-backed this step.');
    const r = body('noAgainst').session.exchanges.filter((x) => x.report).at(-1).report;
    expect(r).toMatchObject({ added: { findings: 1, sourceBacked: 0, leadFindingId: null }, landed: [] });
    expect(addedLineOf(r, findingsById(body('noAgainst').record), 'Atlas')).toBe('Nothing Source-backed this step.');
  });
  it('no findings added and nothing landed: "Nothing new this step." — and only then', () => {
    const r = body('ownCheckNone').session.exchanges.filter((x) => x.report).at(-1).report;
    expect(r).toMatchObject({ added: { findings: 0 }, landed: [] });
    expect(addedLineOf(r, findingsById(body('ownCheckNone').record), 'Atlas')).toBe('Nothing new this step.');
    expect(addedLineOf({ question: 'why', added: { findings: 2, sourceBacked: 0, leadFindingId: null }, landed: [] }, new Map(), 'Atlas')).toBe('Nothing Source-backed this step.');
    // something landed: its phrase, as before
    expect(addedLineOf({ question: 'know', added: { findings: 1, sourceBacked: 0, leadFindingId: null }, landed: [{ code: 'pick', part: 'timeFrame' }] }, new Map(), 'Atlas')).toBe('Atlas’s pick for the time frame');
  });
});

describe('W-6: the research company\'s marker follows the names only', () => {
  it('a research company the server supports but the player has not chosen: no marker; once it is a name: the marker', () => {
    const names = body('ownGetNames');
    expect(names.thesis.parts.names.value ?? []).toEqual([]);
    expect(names.companies.supported.map((c) => c.eligibility)).toContain('research');
    expect(researchMarkOf(names.thesis, names.companies)).toBe(false);
    expect(researchMarkOf(body('ownGetNamed').thesis, body('ownGetNamed').companies)).toBe(true);
    const mixed = { supported: [{ symbol: 'NVDA', eligibility: 'eligible' }, { symbol: 'VSSA', eligibility: 'research' }] };
    expect(researchMarkOf({ parts: { names: { value: ['NVDA'] } } }, mixed)).toBe(false);
    expect(researchMarkOf({ parts: { names: { value: ['NVDA', 'VSSA'] } } }, mixed)).toBe(true);
  });
});

describe('W-7: the agent\'s wording', () => {
  it('"{agent}\'s wording" while session.question.by is partner_proposed; gone once the player wrote it; none on a story', () => {
    expect(body('ownGetProposed').session.question.by).toBe('partner_proposed');
    expect(wordingMarkOf(body('ownGetProposed').session, 'Atlas')).toBe('Atlas’s wording');
    expect(QA.ownEdited.body.session.question.by).toBe('player_wrote');
    expect(wordingMarkOf(QA.ownEdited.body.session, 'Atlas')).toBeNull();
    expect(wordingMarkOf(body('ownGetOpen').session, 'Atlas')).toBeNull(); // no question stored yet
    expect(wordingMarkOf(body('storyGetOpen').session, 'Atlas')).toBeNull();
  });
});

describe('W-9: a tapped row gives way when its question turns answered', () => {
  it('spent when a step or a choice turns its question answered; kept when it was tapped already answered, or is still not answered', () => {
    expect(openQuestionOf('who', { id: 'real', atNext: 'who', seen: 'partly' }, 'answered')).toBe('who');
    expect(openQuestionOf('who', { id: 'real', atNext: 'who', seen: 'open' }, 'answered')).toBe('who');
    expect(openQuestionOf('who', { id: 'real', atNext: 'who', seen: 'partly' }, 'partly')).toBe('real');
    expect(openQuestionOf('breaks', { id: 'why', atNext: 'breaks', seen: 'answered' }, 'answered')).toBe('why');
    expect(openQuestionOf('who', { id: null, atNext: 'who', seen: null }, null)).toBeNull(); // a closed row stays closed
    // K-6 as before: a changed nextQuestion spends the tap
    expect(openQuestionOf('why', { id: 'real', atNext: 'who', seen: 'partly' }, 'partly')).toBe('why');
  });
  it('on the walk: question 1, tapped while partly, is answered by the claim check — the frame opens nextQuestion and says why', () => {
    const before = body('ownGetCheckNone').thesis;
    const after = body('ownGetCheckFound').thesis;
    expect(questionOf(before, 'real').state).toBe('partly');
    expect(questionOf(after, 'real').state).toBe('answered');
    expect(openQuestionOf(after.nextQuestion, { id: 'real', atNext: before.nextQuestion, seen: 'partly' }, 'answered')).toBe('who');
    expect(movedOnFrom({ openId: 'real', state: 'partly' }, 'who', after)).toBe('real');
    expect(Q.movedOn(1)).toBe('Question 1 is answered, so this one opened next.');
  });
  it('the line only when the open question was answered and another opened', () => {
    const t = body('ownGetNamed').thesis; // who answered, next why
    expect(movedOnFrom({ openId: 'who', state: 'partly' }, 'why', t)).toBe('who');
    expect(movedOnFrom({ openId: 'who', state: 'answered' }, 'why', t)).toBeNull(); // it was answered already: a tap moved
    expect(movedOnFrom({ openId: 'who', state: 'partly' }, 'who', t)).toBeNull(); // nothing moved
    expect(movedOnFrom({ openId: 'why', state: 'open' }, 'who', t)).toBeNull(); // why is not answered: a tap moved
    expect(movedOnFrom({ openId: 'who', state: 'partly' }, null, t)).toBeNull(); // nothing opened
    expect(movedOnFrom(null, 'why', t)).toBeNull(); // the first draw
  });
});

describe('the rulings\' words', () => {
  it('each new string is the ruling\'s, word for word (the typographic apostrophe, as every line of the block)', () => {
    expect([Q.checkWords, Q.notSetYet, Q.nothingSourceBacked, Q.partnerWording('Atlas'), Q.movedOn(4), Q.moreQuestion]).toEqual([
      'Check what you wrote against a source', 'Not set yet', 'Nothing Source-backed this step.', 'Atlas’s wording',
      'Question 4 is answered, so this one opened next.', 'More',
    ]);
    expect(QUESTION_IDS).toHaveLength(5);
  });
});
