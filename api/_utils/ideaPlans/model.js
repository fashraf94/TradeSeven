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
//   status        'following', or 'ended' after a stop; `ended` is null, or { at, by, reason } once it ends. A plan its price
//                 test ended also has `ended.day`: THE DAY OF THE CLOSE THAT ENDED IT, which is not the day of `at` (the
//                 check runs the next morning). Absent where the check handed over no day, and on every other plan: a
//                 reader then takes the Eastern day of `at`
//   the choice    { symbol, name, by, fromContext, option: 'follow', at }: the form's chosen stock, and the player's option
//                 (`follow` is the only option in this task)
//   archetype     the code id of the archetype the research was opened with, as the server stamped it on the form's own session
//                 from the player's agent; null where the session has none, absent on a plan made before 25 Dec 2026. The
//                 pattern's replay reads it (a player may have changed theirs since). It is not sent with the plan
//                 (directionPlans/pageCheckDay.js pagePlanOf)
//   atFollow      what the plan keeps from the moment it is followed (the plan thread's page of 31 Dec 2026, part 2),
//                 beside the moment itself (`choice.at`) and the archetype above: { family, sectorFund, until }.
//                   family      the pattern family of that archetype (a code of ours), or null: no archetype, or one
//                               with no pattern
//                   sectorFund  { fund, listVersion }: the stock's sector fund and the version of the nightly prices'
//                               list it was looked up in; `fund` is null for a stock that list gives none
//                   until       { day, from }: the "Follow until" day and where it comes from, read from the form's
//                               stored row as the board reads it; null for a form that keeps no row
//                 Each fact is null when it is not known, never guessed; the whole field is null when the rule that
//                 makes it failed (a follow never fails because of it). Absent on a plan made before this build: no
//                 older plan is filled in. The rule is the caller's (the route hands the update panel's own), so this
//                 file loads nothing more. Nothing in the app reads the field yet: the player's copy of their
//                 data shows it (playerExport/model.js), and it is not sent with the plan either
//   the research  formViewOf(form), copied once and never changed (rule 7): later research goes into `known` and `story`
//   known         what we know about this stock: sourced, dated entries (seededKnownOf)
//   nextCheck     { date, rule, what, earningsSymbol }, copied up from the form so plans that are due can be found
//                 without opening the research
//   health        { state: 'not_checked', at: null, reason: null } until a first nightly check (beta task 3.2). A check
//                 leaves { state: holding|strained|broken, at: the night's close, reason, strainedChecks, calmChecks },
//                 `nextCheck.setOn` (the night the next check was set for) and `lastCheck` { night, checkId, at, result }
//                 (checkedPlanOf, below). A plan ended by code has `ended.by: 'code'` and health `broken` (ruling 14)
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
import { plainQuestionsOn, plainTestsOn } from '../plainLines/gate.js';
import { followedCopyOf } from '../plainLines/view.js';
import {
  PLAN_WORDS_VERSION, startedCheckWordsOf, startedLineOf, stoppedLineOf,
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
/** The story lines a plan can hold, by code. `ended_by_code` is the nightly check's (beta task 3.2, ruling 18). */
export const PLAN_STORY_CODES = Object.freeze(['started', 'stopped', 'ended_by_code']);
/**
 * The plan's health, by word (beta task 3.2; the plan thread's rulings 14 and 18 of 22 Dec 2026): `not_checked` until a
 * first check, then what the nightly check leaves. planChecks/model.js holds the same list (a test holds the two equal).
 */
export const PLAN_HEALTH_STATES = Object.freeze(['not_checked', 'holding', 'strained', 'broken']);
/**
 * The results a nightly check can leave on a plan (`lastCheck.result`). planChecks/model.js holds the same list (a test
 * holds the two equal): a check's result is one of these codes, never free text.
 */
export const PLAN_CHECK_RESULTS = Object.freeze(['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']);
/** Who can end a plan: the player (a stop), or code (the nightly check, on the price wrong-if code tested; ruling 14). */
export const PLAN_ENDED_BY = Object.freeze(['player', 'code']);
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
 * What the plan keeps from the moment it is followed, as the caller's rule answers it: a plain record, or null.
 * A FOLLOW NEVER FAILS BECAUSE OF IT: a rule that throws, or answers no plain record (a list, a word, a promise: a rule
 * that reads is not waited for), leaves null. The answer is kept as a copy made through JSON, which drops a value that
 * is none (`undefined`, a function) and makes a number that is none null. That copy is NO check that the store can
 * write the answer: a rule could still answer a record the store refuses (an empty key, a record too deep). That the
 * write is safe rests on the caller's rule: the one there is (planUpdates/reader.js atFollowOf) answers three fixed keys
 * whose leaves are words or null, and its own rows hold that (the review of 31 Dec 2026, finding R1-1).
 */
function keptAtFollowOf(rule, plan, session) {
  try {
    const answer = rule(plan, session);
    const isPlainRecord = answer !== null && typeof answer === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(answer));
    return isPlainRecord ? JSON.parse(JSON.stringify(answer)) : null;
  } catch {
    return null;
  }
}

/**
 * The plan a player's choice to follow makes: from the finished form, its session and its research record, at
 * `nowIso` (the save's server time). `userId` is the signed-in player's, which the route takes from the request.
 * @returns {{ ok: true, plan: object } | { ok: false, code: 'plan_no_choice' | 'plan_not_finished' }}
 * It throws on what no route sends it (the store reads the player's own session first): a session that is not a form,
 * another player's session, a research record that is not the session's, or a time that is not one.
 * `atFollow` (the plan thread's page of 31 Dec 2026, part 2): the caller's rule for what the plan keeps from this moment,
 * `(plan, session) => facts`, called once with the plan made here and the form's session. Handed, the plan holds
 * `atFollow` (keptAtFollowOf, above). Not handed, the plan holds no such field and is exactly as before.
 */
export function planOf({ session, record, userId, nowIso, atFollow = null }) {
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
  // plain plan ideas, Part B (dark): the two plain lines that may be shown, with the hashes of the stored lines they
  // were written from, copied when the plan is followed (plainLines/view.js followedCopyOf); with the switch at
  // 'question', the question alone, and the plan keeps today's test. The switch off, or no line to show: the plan holds
  // no such field and is exactly as before. The research copy below is untouched either way.
  const plainLines = plainQuestionsOn() ? followedCopyOf(session.plainLines, form, { tests: plainTestsOn() }) : null;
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
    archetype: hasText(session.attribution?.archetypeCodeId) ? session.attribution.archetypeCodeId : null,
    research: structuredClone(formViewOf(form)),
    known: seededKnownOf({ form, session, record, nowIso }),
    nextCheck: { date: nc.date, rule: nc.rule ?? null, what: nc.what ?? null, earningsSymbol: nc.earningsSymbol ?? null },
    health: { state: 'not_checked', at: null, reason: null },
    story: [{ at: nowIso, day, code: 'started', text: startedLineOf({ label: labelOf(choice), nextCheckWords: startedCheckWordsOf(nc.date, day) }) }],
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
    ...(plainLines ? { plainLines } : {}),
  };
  return { ok: true, plan: typeof atFollow === 'function' ? { ...plan, atFollow: keptAtFollowOf(atFollow, plan, session) } : plan };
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

const countOf = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);

/**
 * The plan after one nightly check (beta task 3.2, session 2; the plan thread's rulings 14, 18 and the fact sheet's
 * carry of 22 Dec 2026). Pure: planChecks/store.js writes what this returns, inside the check's one transaction. Every
 * check raises the revision by one. A plan that has already ended is returned as it is, the same object: a check never
 * changes an ended plan.
 *
 *   health      { state, reason, strainedChecks, calmChecks } as the check decided it. Stored with `at`: THE NIGHT'S CLOSE
 *               (not the check's own time, which is the next morning), so the day the health was set for is the night.
 *               A check whose result is a gap leaves the health as it was; for a plan never checked before that is still
 *               `not_checked`, now with the gap's reason and the night (its `lastCheck` says a check ran).
 *   nextCheck   { date, rule, earningsSymbol } when the check moved the date, else null (the date stays as it is: a plan
 *               ended by code, or a date the calendar could not give). Stored with `setOn`: the night it was set for.
 *               `what` (the form's own line) is kept.
 *   known       { add, drop }: the entry the check adds to "what we know", and the oldest `monitor` entry that leaves
 *               when one more would pass the most kept; each null when there is none.
 *   lastCheck   written here: { night, checkId, at, result }, so the next check finds what this one left, and the fact
 *               sheet can say what research found since.
 *   ends        null, or the check's own `{ by: 'code', reason, storyLine }`: THE ONE WAY CODE ENDS A PLAN (ruling 14).
 *               The plan's status becomes 'ended', `ended` is `{ at, by: 'code', reason }`, and the story gains the line
 *               "Ended by its wrong-if on {date}." It throws for any other maker: nothing but code ends a plan here.
 *               `day`, the day of the close that ended it, is kept with it when it is a calendar day (the plan thread's
 *               ruling 5 of 25 Dec 2026); the close, the level and the side stay on the check's own record.
 */
export function checkedPlanOf(plan, { nowIso, night, nightCloseIso, checkId, result, health, nextCheck = null, known = null, ends = null }) {
  if (plan?.status !== 'following') return plan;
  const day = typeof nowIso === 'string' ? etDateOf(nowIso) : null;
  if (!day) throw new TypeError('checkedPlanOf needs the check\'s time (ISO)');
  if (!isCalendarDay(night) || etDateOf(nightCloseIso) !== night) throw new TypeError('checkedPlanOf needs the night and its close');
  if (!hasText(checkId) || !PLAN_CHECK_RESULTS.includes(result)) throw new TypeError('checkedPlanOf needs the check\'s id and its result, by code');
  if (!PLAN_HEALTH_STATES.includes(health?.state)) throw new TypeError('checkedPlanOf: a check leaves a plan holding, strained or broken, or as it was');
  // a first check that could not finish its reading learned nothing of the plan: it stays not checked, with the reason.
  // No check puts a plan that has a health back to not checked.
  if (health.state === 'not_checked' && (plan.health?.state ?? 'not_checked') !== 'not_checked') throw new TypeError('checkedPlanOf: a check never puts a plan back to not checked');
  if (ends !== null && (ends?.by !== 'code' || !hasText(ends.reason) || !hasText(ends.storyLine))) throw new TypeError('checkedPlanOf: only code ends a plan, with its reason and its story line');
  if ((ends !== null) !== (health.state === 'broken')) throw new TypeError('checkedPlanOf: a plan is broken when code ends it, and only then');
  if (nextCheck !== null && !isCalendarDay(nextCheck?.date)) throw new TypeError('checkedPlanOf: a moved check date is a calendar day');
  let kept = Array.isArray(plan.known) ? plan.known : [];
  if (known?.drop) {
    const at = kept.findIndex((k) => k?.source?.from === 'monitor' && k.source.url === known.drop.source?.url && k.addedAt === known.drop.addedAt);
    if (at >= 0) kept = [...kept.slice(0, at), ...kept.slice(at + 1)];
  }
  if (known?.add) kept = [...kept, known.add];
  const after = {
    ...plan,
    rev: plan.rev + 1,
    updatedAt: nowIso,
    health: { state: health.state, at: nightCloseIso, reason: hasText(health.reason) ? health.reason : null, strainedChecks: countOf(health.strainedChecks), calmChecks: countOf(health.calmChecks) },
    known: kept,
    lastCheck: { night, checkId, at: nowIso, result },
  };
  if (nextCheck !== null) {
    after.nextCheck = { date: nextCheck.date, rule: nextCheck.rule ?? null, what: plan.nextCheck?.what ?? null, earningsSymbol: nextCheck.earningsSymbol ?? null, setOn: night };
  }
  if (ends !== null) {
    after.status = 'ended';
    after.ended = { at: nowIso, by: 'code', reason: ends.reason, ...(isCalendarDay(ends.day) ? { day: ends.day } : {}) };
    after.story = storyWith(plan.story, { at: nowIso, day, code: 'ended_by_code', text: ends.storyLine });
  }
  return after;
}
