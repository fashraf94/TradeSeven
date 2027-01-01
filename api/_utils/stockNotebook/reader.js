// api/_utils/stockNotebook/reader.js
//
// THE NOTEBOOK'S READER: what one player's own records say about one stock, as the notebook its screens draw (what a notebook is, field by field, is
// at the top of src/components/Research/Notebook/notebookModel.js). A note is made here, each time, from the record it came from, so nothing is
// stored twice and nothing goes stale.
//
//   the record                                            the note it becomes
//   "what we know" of a plan, and of research that was    The company: one note for each fact and each related company, with its source. One that two
//   not followed                                          plans know is one note, and its story says that it came back
//   a fact a nightly check found                          The company, with the words it rests on. The plan keeps the last twelve; the update that
//                                                         brought one keeps its words, so one the plan let go is still here
//   a plan                                                Our plays: one note, from the day it was followed to a month after it ended. Its story holds
//                                                         what the checks found, what the player answered, and its reports
//   the player's own words, and measured habits           as the notebook itself keeps them (`kept`)
//
// A check with nothing new, or one that could not read, tells nothing about the stock and is not in a story. A record that cannot be read is left
// out, never guessed at.
//
// Pure: no store, no clock, no network. The caller reads the records, each through its own owner-checked reader, and hands in the app's own rules for
// a plan's days and prices (`rules`), so that a plan comes to the same here as on its own page (BUILD_RULES §9).

import { createHash } from 'node:crypto';
import { publicationNameOf } from '../evidence/publicationNames.js';
import { planDateWordsOf } from '../ideaPlans/words.js';
import { etDateOf } from '../sharedResearch/session.js';
import { WORDS } from './words.js';

/** "A month later", in market days. */
export const MONTH = 20;

const hasText = (v) => typeof v === 'string' && v.trim().length > 0;
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const listOf = (v) => (Array.isArray(v) ? v : []);
const inOrder = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : Date.parse(a.at) - Date.parse(b.at));
const firstOf = (times) => times.filter((at) => etDateOf(at)).sort((a, b) => Date.parse(a) - Date.parse(b))[0];

/* ---- the company ---- */

/** An entry of "what we know" that can be shown: its words, and a source with an address and a day. */
const canShow = (entry) => hasText(entry?.text) && URL.canParse(entry.source?.url ?? '') && isDay(entry.source.publishedDate);

/** The entry an update brought, for one the plan let go to make room: the update keeps its words where they were the model's own. */
const entryOf = ({ symbol, line, items }) => ({ kind: 'fact', symbol, text: line?.by === 'model' ? line.text : null, quote: items?.[0]?.quote, source: { url: items?.[0]?.url, publishedDate: items?.[0]?.publishedDate } });

/** Everything that was found, oldest first: [{ entry, at, day, planId, check }]. `check` is the update that brought it; null for what the research found. */
function findsOf({ plans, updates, research }) {
  const found = [];
  const add = (entry, at, { planId = null, check = null } = {}) => {
    const day = check?.night ?? etDateOf(at);
    if (canShow(entry) && day) found.push({ entry, at, day, planId, check });
  };
  for (const { at, known } of research) for (const entry of listOf(known)) add(entry, at);
  for (const { planId, createdAt, research: form, known } of plans) {
    const brought = updates.filter((update) => update.planId === planId && update.knownAdded);
    for (const entry of listOf(known)) {
      if (entry?.source?.from !== 'monitor') { add(entry, firstOf([form?.updatedAt, createdAt]), { planId }); continue; }
      const check = brought.find((update) => update.checkId === entry.source.checkId) ?? {};
      add(entry, check.at ?? entry.addedAt, { planId, check });
    }
    // One the plan still has comes to the same note.
    for (const update of brought) add(entryOf(update), update.at, { planId, check: update });
  }
  return found.sort(inOrder);
}

/** The same thing, whichever plan knows it: a link of the peer map by its own id, anything else by its source and its words. */
function idOf({ kind, symbol, text, source: { linkId, url } }) {
  const key = JSON.stringify(linkId ? ['link', linkId] : [kind, symbol, url, text]);
  return `found-${createHash('sha256').update(key).digest('hex').slice(0, 16)}`;
}

/** One note of the company, from every time the same thing was found. */
function companyNote([first, ...again], agents) {
  const { entry, at, day, check } = first;
  const { text, quote, source } = entry;
  const bearing = check && WORDS.bearing[check.result];
  // A related company whose link has no sentence is known by its source's words alone.
  const line = quote === text ? WORDS.quoted(text) : text;
  return {
    id: idOf(entry), shelf: 'company', day, by: 'research', byName: agents?.research ?? null, source: check ? 'check' : 'research', planId: null,
    line, short: line, state: 'found',
    proof: hasText(quote) && quote !== text ? { kind: 'quote', text: WORDS.quoted(quote), by: null } : null,
    tally: entry.kind === 'peer' ? entry.symbol : null,
    foot: { label: WORDS.source, text: publicationNameOf(new URL(source.url).hostname), day: source.publishedDate },
    how: null, more: [], earlier: [],
    story: [
      { day, text: [WORDS.found[check ? 'check' : 'research'], bearing].filter(Boolean).join(' '), cameBack: false, night: Boolean(check) },
      // Only a plan that began later brings a thing back: not research nobody followed, and not another plan's check.
      ...again.filter((one) => one.planId && !one.check).map((one) => ({ day: one.day, text: WORDS.cameBack, cameBack: true, night: false })),
    ],
    foundAt: at,
  };
}

/* ---- our plays ---- */

/**
 * A plan's days and prices. It came in at the last close the follow had seen, as the price on its own page counts (`rules.startDayOf`), and left at the
 * close that ended it, or at the last one the player had seen. `tenths`: what it came to, or how far it has come; null where no close came between.
 */
function spanOf(plan, { prices: { dates, closes }, rules }) {
  const closeOn = (day) => closes[dates.indexOf(day)] ?? null;
  const running = plan.status === 'following';
  const start = rules.startDayOf(plan);
  const end = running ? dates.at(-1) : plan.ended?.day ?? rules.startDayOf({ createdAt: plan.ended?.at });
  const [entry, last] = [closeOn(start), closeOn(end)];
  const tenths = entry !== null && last !== null && end > start ? rules.tenthsOf(entry, last) : null;
  const to = running ? null : rules.endedDayOf(plan);
  const left = to ? dates.findLastIndex((day) => day <= to) : -1;
  const later = left < 0 ? null : dates[left + MONTH] ?? null;
  return {
    plan, running, tenths, later, from: etDateOf(plan.createdAt), to, entry, exit: running ? null : last,
    laterTenths: later && last !== null ? rules.tenthsOf(last, closeOn(later)) : null,
  };
}

/** What a check says of the stock: something it found, a move with no cause, or a plan that holds again. */
const tells = ({ result, line }) => hasText(line?.text) && (['read_through', 'strained'].includes(result) || (result === 'quiet' && /^(quiet_moved|back_to_holding)/.test(line.code ?? '')));

/** One plan, whole: how it stands or how it ended, its price, and what happened to it. */
function planNote({ plan, running, tenths, later, laterTenths, from, to, entry, exit }, { updates, events, reports, today }) {
  const { fields, input } = plan.research ?? {};
  const over = WORDS.over[plan.ended?.by === 'code' ? plan.ended.reason : 'player'] ?? WORDS.over.code;
  const ending = WORDS.ending(over, tenths);
  const own = updates.filter((update) => update.planId === plan.planId);
  const answers = events.filter(({ kind, detail, summary }) => kind === 'update_answered' && detail?.answer !== 'stop' && hasText(summary) && own.some((update) => update.updateId === detail?.updateId));
  // A report on the day the player followed it, or stopped, may have come before they did or after, so it is not told. Code ends a plan at night.
  const reported = reports.filter((day) => day > from && (running ? day <= today : day < to || (day === to && plan.ended.by === 'code'))).sort();
  // Code says itself why it ended one.
  const end = own.find((update) => update.planEnded)?.line?.text ?? listOf(plan.story).find((line) => line?.code === 'ended_by_code')?.text ?? ending;
  const story = [
    input?.read === 'sentence' && hasText(input.text) && { day: from, at: plan.createdAt, text: WORDS.began(input.text.trim()) },
    { day: from, at: plan.createdAt, text: WORDS.started },
    ...reported.map((day) => ({ day, at: `${day}T12:00:00.000Z`, text: WORDS.report })),
    ...own.filter(tells).map((update) => ({ day: update.night, at: update.at, text: update.line.text, night: true })),
    ...answers.map(({ at, summary }) => ({ day: etDateOf(at), at, text: summary })),
    !running && { day: to, at: plan.ended.at, text: end },
    laterTenths !== null && { day: later, at: plan.ended.at, text: WORDS.later(laterTenths) },
  ].filter((line) => line && line.day);
  const isFollowed = { state: 'following', line: `${WORDS.following}.`, short: WORDS.following };
  return {
    id: `plan-${plan.planId}`, shelf: 'plays', day: from, by: 'player', byName: null, source: 'plan', planId: plan.planId,
    ...(running ? { ...isFollowed, line: [isFollowed.line, tenths !== null && WORDS.soFar(tenths)].filter(Boolean).join(' ') }
      : { state: 'played', line: [ending, laterTenths !== null && WORDS.later(laterTenths)].filter(Boolean).join(' '), short: over }),
    proof: entry === null || (!running && exit === null) ? null : { kind: 'plan', planId: plan.planId, report: reported.at(-1) ?? null, later },
    tally: null,
    foot: hasText(fields?.question?.text) ? { label: WORDS.question, text: fields.question.text, day: null } : null,
    how: [hasText(fields?.fact?.text) && WORDS.reason(fields.fact.text), hasText(fields?.wrongIf?.text) && WORDS.wrongIf(fields.wrongIf.text)].filter(Boolean).join(' ') || null,
    more: [],
    // What it came to is not known before it came to it: each day reads as that day did.
    earlier: running ? [{ until: today, ...isFollowed }] : [{ until: to, ...isFollowed }, ...(laterTenths === null ? [] : [{ until: later, line: ending }])],
    story: story.sort(inOrder).map(({ day, text, night = false }) => ({ day, text, cameBack: false, night })),
    // The player did the rest themselves.
    foundAt: plan.ended?.by === 'code' ? plan.ended.at : null,
  };
}

/** The player's own words, as the notebook keeps them. Beside the plan they were written about there is its price. */
function ownNote({ id, at, text, planId = null }, plans) {
  const line = WORDS.quoted(text);
  const day = etDateOf(at);
  const plan = plans.find((one) => one.id === planId && one.entry !== null && (!one.to || one.exit !== null));
  return {
    id, shelf: 'plays', day, by: 'player', byName: null, source: 'own', planId, line, short: line, state: 'own',
    proof: plan ? { kind: 'plan', planId, report: null, later: null } : null,
    tally: null, foot: null, how: null, more: [], earlier: [], story: [{ day, text: WORDS.wrote, cameBack: false, night: false }], foundAt: null,
  };
}

/* ---- still unknown ---- */

/** What nobody has found yet, shelf by shelf: what the newest running plan asks; on an empty shelf, the first thing there is to find. */
function unknownOf({ notes, spans, name, today, acts, checksOn }) {
  const empty = (shelf) => !notes.some((note) => note.shelf === shelf);
  const { research, nextCheck } = spans.findLast(({ running }) => running)?.plan ?? {};
  const question = research?.fields?.question?.text;
  const due = checksOn && isDay(nextCheck?.date) && nextCheck.date >= today && WORDS.nextCheck(planDateWordsOf(nextCheck.date, today));
  const act = (kind) => (acts.includes(kind) ? kind : null);
  return {
    company: hasText(question) ? { question, how: [WORDS.planAsks, due].filter(Boolean).join(' '), act: null }
      : empty('company') ? { question: WORDS.sells(name), how: WORDS.sellsHow[act('dig') ?? 'none'], act: act('dig') } : null,
    habits: empty('habits') && act('chart') ? { question: WORDS.averages, how: WORDS.averagesHow, act: 'chart' } : null,
    plays: empty('plays') ? { question: WORDS.plays, how: WORDS.playsHow, act: null } : null,
  };
}

/* ---- the whole notebook ---- */

/**
 * @param {object} p
 * @param {string} p.userId          the signed-in player. A record of anyone else is left out
 * @param {string} p.symbol          the stock, and
 * @param {string} p.name            its name as the app shows it
 * @param {string} p.today           the day it is, US Eastern
 * @param {{ research: string, archetype: string } | null} [p.agents]   the names the player gave them
 * @param {{ dates: string[], closes: number[] }} p.prices   its closes, oldest first, all on today's shares (a split taken out, a dividend not), from half a
 *                                   year before the notebook began where there are any
 * @param {object[]} [p.plans]       the player's plans, as stored (ideaPlans)
 * @param {object[]} [p.updates]     what the nightly checks said of them, as stored (ideaUpdates)
 * @param {object[]} [p.events]      those plans' history, as a player may read it (ideaEvents/model.js playerViewOf)
 * @param {{ sessionId: string, at: string, known: object[] }[]} [p.research]   research on it that was not followed: when it was done, and what
 *                                   ideaPlans/model.js seededKnownOf makes of it
 * @param {string[]} [p.reports]     the days it has reported, in any order, and none that is still to come
 * @param {object} [p.kept]          what the notebook itself keeps, and no other record does: { since, seenAt, takes: { [note]: 'trust' | 'doubt' },
 *                                   own: [{ id, at, text, planId }], habits: [Note] }
 * @param {object} p.rules           planUpdates' own startDayOf, endedDayOf and tenthsOf: the folder lets its route alone load them
 * @param {string[]} [p.acts]        which of 'dig' and 'chart' the page can open
 * @param {boolean} [p.checksOn]     whether the nightly checks run. No day is promised while they do not
 */
export function notebookOf({
  userId, symbol, name, today, agents = null, prices, plans = [], updates = [], events = [], research = [], reports = [], kept = {}, rules, acts = [], checksOn = false,
}) {
  if (!hasText(userId) || !hasText(symbol)) throw new TypeError('notebookOf needs the signed-in player\'s id and the stock');
  if (!isDay(today)) throw new TypeError('notebookOf needs the day it is (YYYY-MM-DD, US Eastern)');
  for (const rule of ['startDayOf', 'endedDayOf', 'tenthsOf']) if (typeof rules?.[rule] !== 'function') throw new TypeError(`notebookOf needs the app's own ${rule}`);
  const n = prices.dates.filter((day) => day <= today).length;
  const shown = { dates: prices.dates.slice(0, n), closes: prices.closes.slice(0, n) };
  const spans = plans.filter((plan) => plan?.userId === userId && plan.choice?.symbol === symbol)
    .map((plan) => spanOf(plan, { prices: shown, rules }))
    .filter(({ running, from, to }) => from && (running || to))
    .sort((a, b) => Date.parse(a.plan.createdAt) - Date.parse(b.plan.createdAt));
  const ids = new Set(spans.map(({ plan }) => plan.planId));
  const ours = updates.filter((update) => update?.userId === userId);
  const held = spans.map(({ plan, from, to, entry, exit, running, tenths }) => ({ id: plan.planId, followed: true, from, to, entry, exit, movePct: running || tenths === null ? null : tenths / 10 }));

  const found = new Map();
  for (const one of findsOf({ plans: spans.map(({ plan }) => plan), updates: ours, research: research.filter(({ sessionId }) => !ids.has(sessionId)) })) {
    const id = idOf(one.entry);
    found.set(id, [...(found.get(id) ?? []), one]);
  }
  const notes = [
    ...[...found.values()].map((times) => companyNote(times, agents)),
    ...spans.map((span) => planNote(span, { updates: ours, events, reports, today })),
    ...listOf(kept.own).filter(({ at, text }) => hasText(text) && etDateOf(at)).map((own) => ownNote(own, held)),
    ...listOf(kept.habits),
  ].map(({ foundAt = null, ...note }) => ({ ...note, take: kept.takes?.[note.id] ?? null, isNew: note.isNew ?? Boolean(kept.seenAt && foundAt && Date.parse(foundAt) > Date.parse(kept.seenAt)) }))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));

  return {
    symbol, name, today, agents, prices: shown, plans: held, notes,
    // The day it began: of the first look, or of what was there before it.
    since: [kept.since, today, ...notes.map((note) => note.day)].filter(isDay).sort()[0],
    unknown: unknownOf({ notes, spans, name, today, acts, checksOn }),
  };
}
