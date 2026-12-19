// api/_utils/ideaPlans/model.js
//
// THE PLAN FILE (beta task 2.1, session 1; the founder's rulings R1 to R10 of 16 Dec 2026). A plan is one player's. It is
// made when the player chooses to follow a finished research form: one plan per form, its id the form session's id. This
// module is the record and its builder, and nothing else. It is pure: the caller hands in the time, and nothing here
// reads a clock, a store, the network or a model. Session 2 (the store, the `plan` action, the database rules) writes
// what this returns; no route reaches it yet.
//
// The record, schema `fantasytrades.plan/1`, at ideaPlans/{planId} (ruling R3):
//   identity      schema, planId (the form session's id), userId (the signed-in player's, from the request, never the
//                 body), rev (1, then one more per write), createdAt, updatedAt, source { sessionId, researchWorkId }.
//                 Every finding id in the research resolves on that research record. The player's opening words ARE
//                 kept: the research below is formViewOf(form), whose `input.text` holds them (beta task 2.4, F1).
//                 The player's own step words stay on the session and are not copied.
//   status        'following', or 'ended' after a stop; `ended` is null, or { at, by, reason } once it ends
//   the choice    { symbol, name, by, fromContext, option: 'follow', at }: the form's chosen stock, and the player's option
//                 (`follow` is the only option in this task)
//   the research  formViewOf(form), copied once and never changed (rule 7): later research goes into `known` and `story`
//   known         what we know about this stock: sourced, dated entries (seededKnownOf)
//   nextCheck     { date, rule, what, earningsSymbol }, copied up from the form so plans that are due can be found
//                 without opening the research
//   health        { state: 'not_checked', at: null, reason: null }: no health check runs in this task
//   story         dated lines from the fixed lines (words.js), at most PLAN_STORY_MAX kept (ruling R2)
//   wordsVersion  the fixed lines' version
//   reserved      written as null, by name (rule 9): reviewDate; marketFacts and marketFactsAt (5.3); storyType and
//                 horizon; marks (3.4); setup and sizing (stage 6); bookIdeaId (stage 7)
// No field of the plan's own holds money, a price target or a score. The frozen research is the form as the player saw
// it, so a price wrong-if keeps its last close and level there, and the form keeps its cost.
//
// The player's counter, ideaPlanIndex/{uid}, is session 2's (ruling R3); only its name is here.

import { formViewOf, labelOf, isCalendarDay, searchedUrlsOf, publishedDayOf } from '../sharedResearch/form.js';
import { etDateOf } from '../sharedResearch/session.js';
import { currentFindingsOf } from '../researchRecords/model.js';
import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import {
  PLAN_WORDS_VERSION, planDateWordsOf, startedLineOf, stoppedLineOf,
  PLAN_NOT_FINISHED_LINE, PLAN_NO_CHOICE_LINE, planLimitLineOf, PLAN_STALE_LINE, PLAN_NOT_FOUND_LINE,
} from './words.js';

export const PLAN_SCHEMA_ID = 'fantasytrades.plan/1';
/** The plan's collection and the player's counter (ruling R3: `plans` already names a part of the Film Room's tape). */
export const IDEA_PLANS_COLLECTION = 'ideaPlans';
export const IDEA_PLAN_INDEX_COLLECTION = 'ideaPlanIndex';
/** The most plans one player follows at one time (build prompt; Phase 0 Q6). */
export const PLAN_FOLLOW_MAX = 5;
/** The most story lines kept: the first, and the newest after it (ruling R2). */
export const PLAN_STORY_MAX = 20;
export const PLAN_STATUSES = Object.freeze(['following', 'ended']);
export const PLAN_OPTIONS = Object.freeze(['follow']);
/** The story lines this task writes, by code. */
export const PLAN_STORY_CODES = Object.freeze(['started', 'stopped']);
/** The fields a later task fills, written as null by name (rule 9). */
export const PLAN_RESERVED_FIELDS = Object.freeze(['reviewDate', 'marketFacts', 'marketFactsAt', 'storyType', 'horizon', 'marks', 'setup', 'sizing', 'bookIdeaId']);

/** The refusals, by code, each with its fixed line (session 2 hands these to copy.js). */
export const PLAN_REFUSAL_LINES = Object.freeze({
  plan_no_choice: PLAN_NO_CHOICE_LINE,
  plan_not_finished: PLAN_NOT_FINISHED_LINE,
  plan_limit: planLimitLineOf(PLAN_FOLLOW_MAX),
  plan_stale: PLAN_STALE_LINE,
  plan_not_found: PLAN_NOT_FOUND_LINE,
});

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;

/**
 * Why a form cannot be followed, or null when it can. `plan_no_choice`: no chosen stock. `plan_not_finished`: a chosen
 * stock, but the form did not end complete (or ended with no next check date, which a complete form always has). The
 * choice is read first, so a form waiting at its choice gets the more exact line (Phase 0 Q7).
 */
export function planRefusalOf(form) {
  if (!hasText(form?.choice?.symbol)) return 'plan_no_choice';
  if (form.state !== 'complete' || form.next !== 'done' || !isCalendarDay(form.fields?.nextCheck?.date)) return 'plan_not_finished';
  return null;
}

/**
 * What we know about this stock when the plan starts (build prompt 3.2; ruling R1), in the form's order:
 *   - the form's fact, with its link and published date;
 *   - each peer-map peer, with the map's sentence (its exact quote kept beside it), link and date;
 *   - each research peer whose finding is on the research record (its current findings, as the form's match reads them)
 *     with a link and a date. The link is the finding's; the date is read as the form reads a source's date
 *     (form.js searchedUrlsOf and publishedDayOf, over this session's searches).
 * No entry without a link or a published date. A peer the map and this session's research both sourced is one entry,
 * the map's; the form keeps the research's line beside it, in the frozen research.
 */
export function seededKnownOf({ form, session, record, nowIso }) {
  const known = [];
  const fact = form.fields.fact;
  if (fact?.state === 'filled' && hasText(fact.text) && hasText(fact.url) && isCalendarDay(fact.publishedDate)) {
    known.push({ kind: 'fact', symbol: form.choice.symbol, text: fact.text, source: { from: 'form', url: fact.url, publishedDate: fact.publishedDate, findingId: fact.findingId ?? null }, addedAt: nowIso });
  }
  const urls = searchedUrlsOf(session, []);
  const onRecord = new Map(currentFindingsOf(record).map((f) => [f.findingId, f]));
  for (const p of Array.isArray(form.fields.peers?.items) ? form.fields.peers.items : []) {
    if (p?.from === 'map') {
      const text = hasText(p.link) ? p.link : hasText(p.quote) ? p.quote : null;
      if (!text || !hasText(p.url) || !isCalendarDay(p.publishedDate)) continue;
      known.push({ kind: 'peer', symbol: p.symbol, relation: p.relation ?? null, text, quote: hasText(p.quote) ? p.quote : null, source: { from: 'map', url: p.url, publishedDate: p.publishedDate, linkId: p.linkId ?? null }, addedAt: nowIso });
      continue;
    }
    // a research peer (a form saved before the peer map marks none: its peers are all the research's)
    const f = hasText(p?.findingId) ? onRecord.get(p.findingId) : null;
    const url = f?.source?.url;
    const publishedDate = f ? publishedDayOf(f, urls) : null;
    if (!hasText(p?.why) || !hasText(url) || !publishedDate) continue;
    known.push({ kind: 'peer', symbol: p.symbol, relation: p.relation ?? null, text: p.why, source: { from: 'form', url, publishedDate, findingId: p.findingId }, addedAt: nowIso });
  }
  return known;
}

/** The story with one more line: at most PLAN_STORY_MAX kept, the first line always (the day following began) and the newest after it (ruling R2). */
export function storyWith(story, line) {
  const all = [...(Array.isArray(story) ? story : []), line];
  return all.length <= PLAN_STORY_MAX ? all : [all[0], ...all.slice(all.length - (PLAN_STORY_MAX - 1))];
}

/**
 * The plan a player's choice to follow makes: from the finished form, its session and its research record, at
 * `nowIso` (the save's server time). `userId` is the signed-in player's, which the route takes from the request.
 * @returns {{ ok: true, plan: object } | { ok: false, code: 'plan_no_choice' | 'plan_not_finished' }}
 * It throws on what no route sends it (the store reads the player's own session first): a session that is not a form,
 * another player's session, a research record that is not the session's, or a time that is not one.
 */
export function planOf({ session, record, userId, nowIso }) {
  if (!hasText(userId)) throw new TypeError('planOf needs the signed-in player\'s id');
  const day = typeof nowIso === 'string' ? etDateOf(nowIso) : null;
  if (!day) throw new TypeError('planOf needs the save\'s time (ISO)');
  if (session?.shape !== FORM_SHAPE || !session.form || typeof session.form !== 'object') throw new TypeError('planOf needs a form session');
  if (session.userId !== userId) throw new TypeError('planOf: the session is not this player\'s');
  if (!hasText(session.sessionId) || !hasText(session.researchWorkId)) throw new TypeError('planOf needs the session\'s id and its research record\'s id');
  if (record?.researchWorkId !== session.researchWorkId || record.userId !== userId) throw new TypeError('planOf needs the session\'s own research record');
  const form = session.form;
  const code = planRefusalOf(form);
  if (code) return { ok: false, code };
  const { choice } = form;
  const nc = form.fields.nextCheck;
  const plan = {
    schema: PLAN_SCHEMA_ID,
    planId: session.sessionId,
    userId,
    rev: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
    source: { sessionId: session.sessionId, researchWorkId: session.researchWorkId },
    status: 'following',
    ended: null,
    choice: { symbol: choice.symbol, name: hasText(choice.name) ? choice.name : null, by: choice.by ?? null, fromContext: choice.fromContext === true, option: 'follow', at: nowIso },
    research: structuredClone(formViewOf(form)),
    known: seededKnownOf({ form, session, record, nowIso }),
    nextCheck: { date: nc.date, rule: nc.rule ?? null, what: nc.what ?? null, earningsSymbol: nc.earningsSymbol ?? null },
    health: { state: 'not_checked', at: null, reason: null },
    story: [{ at: nowIso, day, code: 'started', text: startedLineOf({ label: labelOf(choice), nextCheckWords: planDateWordsOf(nc.date, day) }) }],
    wordsVersion: PLAN_WORDS_VERSION,
    reviewDate: null,
    marketFacts: null,
    marketFactsAt: null,
    storyType: null,
    horizon: null,
    marks: null,
    setup: null,
    sizing: null,
    bookIdeaId: null,
  };
  return { ok: true, plan };
}

/**
 * The plan after the player stops following it (session 2's stop writes it): ended by the player, one story line, the
 * revision one more. A plan that has already ended is returned as it is, the same object (ruling R7): a stop never
 * changes an ended plan, and nothing sets it following again.
 */
export function stoppedPlanOf(plan, { nowIso }) {
  if (plan?.status !== 'following') return plan;
  const day = typeof nowIso === 'string' ? etDateOf(nowIso) : null;
  if (!day) throw new TypeError('stoppedPlanOf needs the stop\'s time (ISO)');
  const line = { at: nowIso, day, code: 'stopped', text: stoppedLineOf({ label: labelOf(plan.choice) }) };
  return { ...plan, status: 'ended', ended: { at: nowIso, by: 'player', reason: 'player_stopped' }, rev: plan.rev + 1, updatedAt: nowIso, story: storyWith(plan.story, line) };
}
