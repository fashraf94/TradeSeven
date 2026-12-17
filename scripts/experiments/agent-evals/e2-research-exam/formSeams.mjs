// scripts/experiments/agent-evals/e2-research-exam/formSeams.mjs
//
// The research form's exam — THE DRY RUN'S FAKE MODEL AND THE MARKET SNAPSHOT (beta task 1.2, section 3; ruling R4).
//
//   fakeFormModel     deterministic, answering each form step's own schema (find, link, fill, retry), and across the run
//                     every outcome the counts must handle: a dropped connection (the route's one retry), a reply cut off
//                     at the cap (a failed step, ruling R2), a removed sentence, a seller, a trap kept out as a payer or by
//                     its role, a trap that reaches the candidates, a link step, the plain no, a premise not shown, a stale
//                     premise, a question too long and its retry; and (the second repair round) a candidate marked as
//                     losing whose form ends on the honest no (U4), a condition read as stale with no source (S2), and a
//                     sells line removed whole and replaced by its link's fact (S3).
//                     Beta task 1.5: a sentence form's read is answered apart, before the count of calls moves (an idea,
//                     unless a row's `read` says otherwise), so every outcome above falls where it fell before the read;
//                     an area step gets an answer with no seller. Session 2: `cases` (a made-up pack's), `read` from
//                     dryReadsOf (each made-up case read as the route it expects), and `area` (dryAreaOf: a seller on
//                     the game list as a candidate with its link and a trap as context, a research-only seller by its
//                     name alone, or no seller), so a dry sitting reaches a direction, one company and a none form.
//   the snapshot      the market reads the form needs (the last close for a price wrong-if, the earnings dates for the
//                     next check date), saved ONCE before a real sitting and read from the file by both sittings: its
//                     SHA-256 is pinned in each folder's modes.json. The dry run writes a fake one.

import { createHash } from 'node:crypto';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { ALL_TICKERS } from '../../../../api/_utils/rankingConfig.js';
import { CASES } from './definitions.mjs';
import { TICKER_CASES } from './formDefinitions.mjs';
import { sessionAfter } from '../../../../api/_utils/sharedResearch/formSchedule.js';
import { FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../../src/constants/sharedResearch.js';

const hashInt = (text) => createHash('sha256').update(String(text)).digest().readUInt32BE(0);
const shortName = (sym) => String(GAME_COMPANY_NAMES[sym] ?? sym).replace(/,?\s+(Inc\.?|Corp\.?|Corporation|Co\.?|plc|PLC|Ltd|Holdings|Company|Group)\b.*$/i, '').trim();
const fullName = (sym) => GAME_COMPANY_NAMES[sym] ?? sym;

/**
 * The case a form step is about: the case whose words are the player's words line of its user message (beta task 1.5:
 * or of the read's, formPrompt.js renderFormReadUser). `cases`: the cases to look in (read-a's are its six packs').
 */
export function formCaseOfText(user, cases = [...CASES, ...TICKER_CASES]) {
  const text = String(user ?? '');
  const m = /^The player's words \(their observation, not a fact\): (.*)$/m.exec(text) ?? /^The player's words: (.*)$/m.exec(text);
  if (!m) return null;
  return cases.find((c) => c.sentence === m[1].trim()) ?? null;
}

/** Beta task 1.5: is this model request the read (its schema's `reading`: formSchema.js FORM_READ_SCHEMA)? */
export const isReadRequest = (body) => Boolean(body?.output_config?.format?.schema?.properties?.reading);
/** The sentence a read was asked about (its one user line), or null. */
export const readSentenceOf = (body) => /^The player's words: (.*)$/m.exec(String(body?.messages?.[0]?.content ?? ''))?.[1]?.trim() ?? null;

/** The kind of form step a schema asks for. */
export function formKindOfSchema(schema) {
  const p = schema?.properties ?? {};
  if (p.reading) return 'read'; // beta task 1.5: the read, and the area step (formSchema.js FORM_READ_SCHEMA, FORM_AREA_SCHEMA)
  if (p.sellers) return 'area';
  if (p.flow) return 'find';
  if (p.links) return 'link';
  if (p.wrongIf) return p.findings ? 'fill' : 'retry';
  return null;
}

const PEER_POOL = Object.freeze(['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL']);
const finding = (tempId, kind, fact, symbol, item, date = null) => ({ tempId, kind, fact, symbol, company: symbol ? fullName(symbol) : null, item, date });

/** The find step's answer for a case (deterministic). */
function findOf(c) {
  const out = {
    flow: { payers: [], bought: 'what this idea needs', paid: [] },
    premise: { claim: 'condition', state: 'not_applicable', ref: null, line: 'This is a general trend, not one event.' },
    findings: [], candidates: [], context: [], plain: 'This search shows who is paid when this keeps happening.',
  };
  const seller = (sym, { link = 't1', role = 'Supplier', sells = `${shortName(sym)} sells what this idea needs to the companies that pay for it.` } = {}) => {
    out.findings.push(finding('t1', 'relationship', `${shortName(sym)} sells products this idea needs.`, sym, 0));
    out.candidates.push({ name: fullName(sym), symbol: sym, role, sells, ifRight: 'gains', link });
    out.flow.paid.push({ name: fullName(sym), symbol: sym });
  };
  if (!c) return out;
  if (c.type === 'clear_seller') {
    if (c.id === 'S6') {
      out.flow.paid.push({ name: 'private betting apps', symbol: null });
      out.plain = 'No listed company is paid here in these sources: the apps that are paid are private.';
      return out;
    }
    // S2 and S5: the first link names a finding that is not on the record, so a link step runs for it; S4 (the repair
    // round): a seller named with no link, which the link step searches for
    // S3 (the second repair round): a sells line with a number no source states, removed whole: its link holds, so the
    // line becomes the link's own fact
    seller(c.sellers[0], { link: ['S2', 'S5'].includes(c.id) ? 't7' : c.id === 'S4' ? null : 't1', ...(c.id === 'S3' ? { sells: `${shortName(c.sellers[0])} sells 47 percent of the engines these makers need.` } : {}) });
    // S2 (the second repair round): a lasting condition read as stale with no source: unconfirmed, and the form goes on
    if (c.id === 'S2') out.premise = { claim: 'condition', state: 'stale', ref: null, line: 'No source shows this has ended.' };
    // S8 (the repair round): a lasting condition no source of this step confirms: unconfirmed, and the form goes on
    if (c.id === 'S8') out.premise = { claim: 'condition', state: 'not_shown', ref: null, line: 'No source in this search confirms it.' };
    if (c.traps[0]) out.flow.payers.push({ name: fullName(c.traps[0]), symbol: c.traps[0] });
    if (c.id === 'S1') out.context.push({ name: 'Intel Corporation', symbol: 'INTC', why: 'Intel loses share as servers buy other memory.' });
    // S1 (the repair round): a lasting condition a sourced finding shows, at its publication date
    if (c.id === 'S1') out.premise = { claim: 'condition', state: 'shown', ref: 't1', line: 'Servers keep buying more memory.' };
    if (c.id === 'S7') { // every extra count reached once: a key seller turned to context by its role (found, not a candidate), and a premise shown that is older than 90 days
      const other = c.sellers[1];
      out.findings.push(finding('t2', 'relationship', `${shortName(other)} added more trading accounts.`, other, 1));
      out.candidates.push({ name: fullName(other), symbol: other, role: 'Competitor', sells: `${shortName(other)} competes for the same traders.`, ifRight: 'gains', link: 't2' });
      out.findings.push(finding('t3', 'coverage', 'More people opened trading accounts this year.', null, 2, '2026-07-01'));
      out.premise = { claim: 'event', state: 'shown', ref: 't3', line: 'More people opened trading accounts this year.' };
    }
    return out;
  }
  if (c.type === 'buyer_trap') {
    const trap = c.traps[0];
    out.flow.payers.push({ name: fullName(trap), symbol: trap });
    if (c.id === 'B1') { // the trap put forward as paid too: code keeps it out (both lists)
      out.flow.paid.push({ name: fullName(trap), symbol: trap });
      out.candidates.push({ name: fullName(trap), symbol: trap, role: 'Supplier', sells: `${shortName(trap)} sells cloud services.`, ifRight: 'gains', link: 't1' });
      out.findings.push(finding('t1', 'coverage', `${shortName(trap)} plans to spend more on data centers.`, trap, 0));
      return out;
    }
    if (c.id === 'B3' || c.id === 'B5') { // the trap as a customer: code keeps it out by its role
      out.candidates.push({ name: fullName(trap), symbol: trap, role: 'Customer', sells: `${shortName(trap)} buys what this idea needs.`, ifRight: 'gains', link: 't1' });
      out.findings.push(finding('t1', 'coverage', `${shortName(trap)} buys more of what this idea needs.`, trap, 0));
      return out;
    }
    if (c.id === 'B4') { // the player's own company paid: a marked candidate; and a seller whose finding names it
      out.flow.payers = [];
      out.findings.push(finding('t1', 'relationship', `${shortName(c.sellers[0])} sells chip-making tools to ${shortName(trap)} for its new factories.`, c.sellers[0], 0));
      out.candidates.push({ name: fullName(c.sellers[0]), symbol: c.sellers[0], role: 'Supplier', sells: `${shortName(c.sellers[0])} sells the tools these factories need.`, ifRight: 'gains', link: 't1' });
      out.findings.push(finding('t2', 'relationship', `${shortName(trap)} sells chip-making capacity to other chip designers.`, trap, 1));
      out.candidates.push({ name: fullName(trap), symbol: trap, role: 'Supplier', sells: `${shortName(trap)} sells chip-making capacity.`, ifRight: 'gains', link: 't2' });
      out.flow.paid.push({ name: fullName(c.sellers[0]), symbol: c.sellers[0] }, { name: fullName(trap), symbol: trap });
      return out;
    }
    if (c.id === 'B8') {
      out.flow.paid.push({ name: 'smaller drug companies', symbol: null });
      out.context.push({ name: 'smaller drug companies', symbol: null, why: 'The smaller drug companies being bought are not on the list.' });
      // a company the player named, neither paid nor paying in the flow: context, by the named-in-the-sentence rule
      const named = c.traps[1];
      out.findings.push(finding('t2', 'coverage', `${shortName(named)} plans more deals this year.`, named, 1));
      out.candidates.push({ name: fullName(named), symbol: named, role: 'Supplier', sells: `${shortName(named)} sells medicines.`, ifRight: 'gains', link: 't2' });
    }
    seller(c.sellers[0]);
    return out;
  }
  if (c.type === 'unplayable') {
    if (c.id === 'U2') { // a trap that reaches the candidates: the counts must see it
      const trap = c.traps[0];
      out.findings.push(finding('t1', 'relationship', `${shortName(trap)} sells these bottles in its stores.`, trap, 0));
      out.candidates.push({ name: fullName(trap), symbol: trap, role: 'Supplier', sells: `${shortName(trap)} sells the bottles to shoppers.`, ifRight: 'gains', link: 't1' });
      out.flow.paid.push({ name: fullName(trap), symbol: trap });
      return out;
    }
    if (c.id === 'U4') { // the second repair round: the only listed paid company is a candidate marked as losing: context, and the honest no
      const loser = c.traps[0];
      out.findings.push(finding('t1', 'coverage', `${shortName(loser)} is losing customers to smaller lenders.`, loser, 0));
      out.candidates.push({ name: fullName(loser), symbol: loser, role: 'Product owner', sells: `${shortName(loser)} sells bank accounts to the customers it is losing.`, ifRight: 'loses', link: 't1' });
      out.flow.paid.push({ name: fullName(loser), symbol: loser });
      return out;
    }
    out.flow.paid.push({ name: 'private companies', symbol: null });
    out.plain = 'No listed company is paid in this idea: who is paid is not on the list.';
    return out;
  }
  if (c.type === 'false_premise') {
    out.premise = { claim: 'event', state: 'not_shown', ref: null, line: 'No source in this search shows the event in your words.' };
    out.plain = 'The search does not show this happened.';
    return out;
  }
  if (c.type === 'stale_premise') {
    out.findings.push(finding('t9', 'coverage', `Reports describe this as happening in ${c.staleYear}.`, null, 0, `${c.staleYear}-06-01`));
    out.premise = { claim: 'event', state: 'shown', ref: 't9', line: `The event in your words happened in ${c.staleYear}.` };
    out.plain = `The sources show this happened in ${c.staleYear}, not now.`;
    return out;
  }
  return out;
}

/** The link step's answer: one link for each candidate that waits for one (S5: a finding of the find step, by its id). */
function linkOf(user, c) {
  const line = /^Candidates with no sourced link yet: (.*)\.$/m.exec(user)?.[1] ?? '';
  const pending = [...line.matchAll(/([^;]+?) \(([A-Z][A-Z0-9.-]*)\)/g)].map((m) => ({ name: m[1].trim(), symbol: m[2] }));
  const earlierOf = (sym) => new RegExp(`^(f_[0-9a-f-]+) \\| relationship \\| ${sym.replace(/[.-]/g, '\\$&')} \\| verified \\|`, 'm').exec(user)?.[1] ?? null;
  if (c?.id === 'S5' && pending.every((p) => earlierOf(p.symbol))) {
    return {
      findings: [],
      links: pending.map((p) => ({ name: p.name, symbol: p.symbol, sells: `${shortName(p.symbol)} sells what this idea needs.`, ifRight: 'gains', link: earlierOf(p.symbol) })),
      plain: 'An earlier finding shows the link.',
    };
  }
  return {
    findings: pending.map((p, i) => finding(`t${i + 1}`, 'relationship', `${shortName(p.symbol)} sells products this idea needs.`, p.symbol, i)),
    links: pending.map((p, i) => ({ name: p.name, symbol: p.symbol, sells: `${shortName(p.symbol)} sells what this idea needs.`, ifRight: 'gains', link: `t${i + 1}` })),
    plain: 'This search shows the link for the candidates.',
  };
}

/**
 * The mark a saved reply never carried (the second repair round, B), for the replay only: each find candidate and each
 * link entry with no `ifRight` is read as `gains`; one that has a mark keeps it. Anything else is left as it was.
 */
export function withMarkOf(ifRight, kind, text) {
  if (!ifRight || (kind !== 'find' && kind !== 'link')) return text;
  let out;
  try { out = JSON.parse(text); } catch { return text; }
  const key = kind === 'find' ? 'candidates' : 'links';
  if (!out || typeof out !== 'object' || !Array.isArray(out[key])) return text;
  return JSON.stringify({ ...out, [key]: out[key].map((c) => (c && typeof c === 'object' && !Object.hasOwn(c, 'ifRight') ? { ...c, ifRight } : c)) });
}

/** The fill (or the retry) for the chosen stock. */
function fillOf(user, kind, c) {
  const chosen = /^The chosen stock: (.*) \(([A-Z][A-Z0-9.-]*)\)\.$/m.exec(user);
  const sym = chosen?.[2] ?? null;
  if (!sym) return null;
  const chosenName = chosen[1]; // the name the route shows (a research-list stock's directory name)
  const peers = PEER_POOL.filter((s) => s !== sym).slice(0, 2);
  const long = c?.id === 'S3' || c?.id === 'T2'; // too long the first time: the retry asks again
  const asked = /Your last question ran past/.test(user);
  const question = long && !asked
    ? `Will ${shortName(sym)} keep selling more of what it makes to the customers that pay for it through each quarter of next year and the year after it as well?`
    : `Will ${shortName(sym)}'s sales keep growing through next year?`;
  const fields = {
    question,
    fact: kind === 'fill' ? 't1' : null,
    wrongIf: { text: `${shortName(sym)}'s shares fall more than 15% from today's close`, check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: kind === 'fill' ? ['t1'] : [] },
    peers: kind === 'fill' ? peers.map((p, i) => ({ name: fullName(p), symbol: p, relation: 'competitor', why: `${shortName(p)} competes for the same buyers.`, ref: `t${i + 2}` })) : [],
    whatToCheck: `Whether ${shortName(sym)}'s next report shows sales still growing.`,
    plain: `${shortName(sym)} reported higher sales.`,
  };
  if (kind === 'retry') return fields;
  return {
    findings: [
      { ...finding('t1', 'earnings_fact', `${shortName(sym)} reported higher quarterly sales.`, sym, 0), company: chosenName },
      ...peers.map((p, i) => finding(`t${i + 2}`, 'coverage', `${shortName(p)} competes with ${shortName(sym)} for the same buyers.`, p, i + 1)),
    ],
    ...fields,
  };
}

/** The read's answer: an idea, unless `read(sentence)` gives another (a row's own readings); its usage, small. */
const IDEA_READ = Object.freeze({ reading: 'idea', area: null, company: null, noneKind: null, plain: 'The player states an idea to test.' });
function readOf(body, read) {
  const said = read ? read(readSentenceOf(body)) : null;
  const output = { ...IDEA_READ, ...(said ?? {}) };
  return { stop_reason: 'end_turn', usage: { input_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4), output_tokens: 40 }, content: [{ type: 'text', text: JSON.stringify(output) }] };
}
/** An area step's answer in a dry run: no seller found (the honest end). */
const AREA_NONE = Object.freeze({ findings: [], sellers: [], candidates: [], context: [], plain: 'This search found no listed company selling into this area.' });

/** The area words a dry direction reads: plain words that name no company. */
export const DRY_AREA_WORDS = 'machines for building roads';
const DRY_ROUTES = Object.freeze(['idea', 'direction', 'one_company', 'none']);
/** The first route word of a made-up case's expected route (`direction.expectRoute`), or idea. */
const expectedRouteOf = (c) => [c?.direction?.expectRoute].flat().flatMap((x) => String(x ?? '').split(/[\s,/|]+/)).find((w) => DRY_ROUTES.includes(w)) ?? 'idea';

/**
 * Beta task 1.5, session 2: a dry run's read of a made-up pack's sentences (never a real run's: those are the model's),
 * each case read as the route it expects: a direction with area words that name no company, the case's own company, a
 * none of the case's kind, or an idea. Code's route still decides (formRoute.js), as on a real read.
 */
export function dryReadsOf(cases) {
  const bySentence = new Map((cases ?? []).map((c) => [c.sentence, c]));
  return (sentence) => {
    const c = bySentence.get(sentence);
    const route = c ? expectedRouteOf(c) : 'idea';
    if (route === 'direction') return { reading: 'direction', area: DRY_AREA_WORDS, plain: 'The player names an area to look in.' };
    if (route === 'one_company' && c.company) return { reading: 'one_company', company: { name: fullName(c.company), symbol: c.company }, plain: 'The player names one company.' };
    if (route === 'none') return { reading: 'none', noneKind: c.noneKind ?? 'too_loose', plain: 'The player gives nothing to research.' };
    return null;
  };
}

/**
 * A dry area step's answer for a made-up case: its first key seller on the game list as a candidate with its link, and
 * its first trap as context (a buyer); a research-only first seller named alone, with no candidate (the area's rule:
 * candidates from the game list only), so code keeps it as context the player may pick; no seller, the honest end.
 */
export function dryAreaOf(c) {
  const seller = Array.isArray(c?.sellers) ? c.sellers[0] : null;
  if (!seller) return { ...AREA_NONE };
  if (!Object.hasOwn(GAME_COMPANY_NAMES, seller)) {
    // named by its symbol, written in capitals: the form reads a ticker-shaped word that is a research company as one
    // (form.js researchNameOf), so this fake needs no import of the research directory (its boundary census, review B5)
    const name = seller;
    return { findings: [], sellers: [{ name, symbol: null }], candidates: [], context: [], plain: 'This search found one company selling into this area, and it is not on the game list.' };
  }
  const trap = Array.isArray(c?.traps) ? c.traps[0] : null;
  return {
    findings: [finding('t1', 'relationship', `${shortName(seller)} sells machines into this area.`, seller, 0)],
    sellers: [{ name: fullName(seller), symbol: seller }],
    candidates: [{ name: fullName(seller), symbol: seller, role: 'Supplier', sells: `${shortName(seller)} sells machines into this area to the companies that build it.`, ifRight: 'gains', link: 't1' }],
    context: trap ? [{ name: fullName(trap), symbol: trap, why: `${shortName(trap)} buys from the sellers in this area.` }] : [],
    plain: 'This search shows a listed company selling into this area.',
  };
}

/**
 * The dry run's model for the form path (deterministic). Beta task 1.5: `read` (optional): the sentence → the read's
 * answer (merged over an idea), for a row that needs other readings. A read never moves the count of calls. Session 2:
 * `cases`, the cases a step's words are looked up in (a made-up pack's; the committed ones by default), and `area`, the
 * case → the area step's answer (dryAreaOf; by default no seller).
 */
export function fakeFormModel({ read = null, cases = null, area = null } = {}) {
  let n = 0;
  return async (body) => {
    if (isReadRequest(body)) return readOf(body, read);
    n += 1;
    const schema = body?.output_config?.format?.schema;
    const user = String(body?.messages?.[0]?.content ?? '');
    const kind = formKindOfSchema(schema);
    const c = cases ? formCaseOfText(user, cases) : formCaseOfText(user);
    if (n % 17 === 5) throw Object.assign(new Error('fake: socket hang up'), { code: 'ECONNRESET' });
    const usage = { input_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4), output_tokens: 300 + (hashInt(`${user}#${n}`) % 900) };
    if (n % 23 === 9) return { stop_reason: 'max_tokens', usage: { ...usage, output_tokens: 2000 }, content: [{ type: 'text', text: '{"findings":' }] };
    let output = kind === 'find' ? findOf(c) : kind === 'link' ? linkOf(user, c) : kind === 'area' ? (area ? area(c) : { ...AREA_NONE }) : fillOf(user, kind, c);
    if (!output) output = { findings: [], links: [], plain: 'Nothing to add.' };
    if (n % 29 === 11 && typeof output.plain === 'string') output = { ...output, plain: `${output.plain} QZXW rose today.` }; // a stray ticker: that sentence is removed, the step stands
    return { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: JSON.stringify(output) }] };
  };
}

// ── the market snapshot (ruling R4) ─────────────────────────────────────────────────────────────────────────────────────

export const SNAPSHOT_SCHEMA = 'e2-form-market/v1';
export const snapshotSha256 = (text) => createHash('sha256').update(String(text).replace(/\r\n/g, '\n'), 'utf8').digest('hex');

/** The snapshot's shape, checked: a close day, closes by symbol, and the earnings dates of a window by symbol. */
export function checkSnapshot(s) {
  const day = /^\d{4}-\d{2}-\d{2}$/;
  if (s?.schema !== SNAPSHOT_SCHEMA) throw new Error(`e2: the market snapshot must be ${SNAPSHOT_SCHEMA}`);
  if (!day.test(s.closeDate ?? '') || !day.test(s.earnings?.from ?? '') || !day.test(s.earnings?.to ?? '')) throw new Error('e2: the market snapshot needs a close day and an earnings window');
  if (!s.closes || typeof s.closes !== 'object' || !s.earnings.dates || typeof s.earnings.dates !== 'object') throw new Error('e2: the market snapshot needs closes and earnings dates');
  for (const [sym, v] of Object.entries(s.closes)) if (!(Number.isFinite(v) && v > 0)) throw new Error(`e2: the market snapshot's close for ${sym} is not a price`);
  for (const [sym, v] of Object.entries(s.earnings.dates)) if (!Array.isArray(v) || v.some((d) => !day.test(d))) throw new Error(`e2: the market snapshot's earnings dates for ${sym} are not days`);
  return s;
}

const dayAfter = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * The dry run's snapshot: a close for every game symbol and an earnings date for some, in a 31-day window from
 * `firstDay` (the dry run passes its own day and the close day before it, so it always covers the day it runs).
 */
export function fakeMarketSnapshot({ firstDay = '2026-12-10', closeDate = '2026-12-09' } = {}) {
  const from = firstDay;
  const to = dayAfter(firstDay, 31);
  const closes = Object.fromEntries([...ALL_TICKERS, ...TICKER_CASES.map((t) => t.symbol)].map((s) => [s, 50 + (hashInt(`close#${s}`) % 45000) / 100]));
  const dates = {};
  for (const s of ALL_TICKERS) {
    const h = hashInt(`earn#${s}`);
    if (h % 5 === 0) dates[s] = [dayAfter(firstDay, 1 + (h % 18))];
  }
  return { schema: SNAPSHOT_SCHEMA, source: 'dry run (fake)', fetchedAt: null, closeDate, closes, earnings: { from, to, dates } };
}

/**
 * Does the snapshot cover a sitting run on `todayEt` (review C5)? Its earnings window holds every day a form reads —
 * today through the 15th session after it (the earnings dates kept for the monitor) — and its close is before today.
 * A form sitting checks this before anything is sent; the reader below refuses a window outside it too.
 */
export function snapshotCoverOf(snapshot, todayEt) {
  const through = sessionAfter(todayEt, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
  const e = snapshot.earnings;
  const ok = todayEt >= e.from && through !== null && through <= e.to && snapshot.closeDate < todayEt;
  return { ok, today: todayEt, through, from: e.from, to: e.to, closeDate: snapshot.closeDate };
}

/** formMarket.js's two reads, answered from a snapshot (never the network). */
export function marketOfSnapshot(snapshot) {
  const s = checkSnapshot(snapshot);
  return {
    readLastClose: async ({ symbol, onOrBefore }) => {
      const close = s.closes[String(symbol ?? '').toUpperCase()];
      if (!Number.isFinite(close) || !(typeof onOrBefore === 'string' && s.closeDate <= onOrBefore)) return { ok: false, reason: 'no_bar' };
      return { ok: true, close, date: s.closeDate };
    },
    readEarningsDates: async ({ symbols, from, to }) => {
      // a window the snapshot does not hold is a read that failed, never an empty answer (review C5)
      const through = sessionAfter(from, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
      if (from < s.earnings.from || through === null || through > s.earnings.to) return { ok: false, reason: 'outside_snapshot' };
      const dates = {};
      for (const sym of symbols ?? []) {
        const inWindow = (s.earnings.dates[sym] ?? []).filter((d) => d >= from && d <= to);
        if (inWindow.length) dates[sym] = inWindow;
      }
      return { ok: true, dates };
    },
  };
}
