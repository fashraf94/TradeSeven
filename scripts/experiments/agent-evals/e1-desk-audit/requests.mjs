// scripts/experiments/agent-evals/e1-desk-audit/requests.mjs
//
// E1, the desk audit — EVERY REQUEST (prompt §3, §4). Pure: a request is a function of its night's table and its desk.
//
// ARM A, EXACTLY AS LIVE. The app's own builder, agentPrompt.js assembleAgentRequest, called unchanged:
//   identity    shadowIdentity() for the Shadow desk; archetypeIdentityOf at the identity version a book opened today
//               would carry (ideaBook.js buildIdeaBookGateConfig, the product's own setter) for momentum_chaser (the
//               Trend Follower) and diversifier
//   session     the night; snapshotKey `{night}_close`
//   book        invented, all cash: $100,000 marked equity and unreserved cash, all three slots empty, no open idea, no
//               other desk's idea, no prior note, saved theses null; the Shadow desk drafts for medium and long, the
//               archetype desk for short
//   candidates  the night's list (table.mjs: agentSources.js candidatesOf on the saved raw closes)
// The builder's own ceiling applies; a refusal or ANY trim stops the run (never trimmed here).
//
// ARM B, THE SAME REQUEST WITH CODE'S READINGS: the arm-A request for the same night and desk, and exactly two changes.
//   B1  the archetype line "You have no chart evidence yet. Make no chart reads: …" (found exactly once) becomes B1_TEXT.
//   B2  appended to the message, after the candidates: B2_HEADING, one market line, one line per candidate in the
//       candidate list's order (by symbol, never ranked).
// undoArmB removes both and must give the arm-A request back byte for byte (a test does it for every arm-B request).
// An arm-B request over the 40,000-byte ceiling (measured as the builder measures: UTF-8 bytes of the JSON of system,
// messages and tools) stops the run; nothing is ever trimmed.

import { createHash } from 'node:crypto';
import { assembleAgentRequest, archetypeIdentityOf, shadowIdentity } from '../../../../api/_utils/practiceField/agentPrompt.js';
import { buildIdeaBookGateConfig } from '../../../../api/_utils/practiceField/ideaBook.js';
import { AGENT_INPUT_BYTES_CEILING } from '../../../../api/_utils/practiceField/agentConfig.js';

/** The three desks. `codeId` is the archetype's registry id; `slots` the empty slots it drafts for. */
export const DESK_KEYS = Object.freeze(['SH', 'TF', 'DV']);
export const DESKS_E1 = Object.freeze({
  SH: Object.freeze({ key: 'SH', desk: 'shadow', codeId: null, name: 'the Shadow desk', slots: Object.freeze(['medium', 'long']) }),
  TF: Object.freeze({ key: 'TF', desk: 'archetype', codeId: 'momentum_chaser', name: 'the Trend Follower', slots: Object.freeze(['short']) }),
  DV: Object.freeze({ key: 'DV', desk: 'archetype', codeId: 'diversifier', name: 'the Diversifier', slots: Object.freeze(['short']) }),
});
export const ARMS = Object.freeze({ A: Object.freeze(['SH', 'TF', 'DV']), B: Object.freeze(['TF', 'DV']) });

export const snapshotKeyOf = (night) => `${night}_close`;

/** The invented, all-cash book. */
export const BOOK = Object.freeze({
  portfolio: Object.freeze({ totalValue: 100_000 }),
  treasury: Object.freeze({ unreservedCash: 100_000 }),
  slots: Object.freeze({ short: null, medium: null, long: null }),
});

/** The identity version a book opened today carries for an archetype (ideaBook.js, the registry's own setter). */
export function identityVersionOf(codeId) {
  return buildIdeaBookGateConfig(codeId).archetypeIdentityVersion;
}

export function identityOfDesk(deskKey) {
  const d = DESKS_E1[deskKey];
  if (d.desk === 'shadow') return shadowIdentity();
  const id = archetypeIdentityOf({ archetypeCodeId: d.codeId, archetypeIdentityVersion: identityVersionOf(d.codeId) });
  if (!id) throw new Error(`identityOfDesk: the registry has no identity for ${d.codeId}`);
  return id;
}

/** The request's input bytes, as the builder measures them. */
export const requestBytesOf = (content) => Buffer.byteLength(JSON.stringify({ system: content.system, messages: content.messages, tools: content.tools }), 'utf8');
export const sha256Of = (content) => createHash('sha256').update(JSON.stringify(content), 'utf8').digest('hex');

/** Arm A: the builder's request for a night's table and a desk, unmodified. */
export function armARequest(table, deskKey) {
  const d = DESKS_E1[deskKey];
  const out = assembleAgentRequest({
    desk: d.desk,
    identity: identityOfDesk(deskKey),
    session: table.night,
    snapshotKey: snapshotKeyOf(table.night),
    book: BOOK,
    deskIdeas: [],
    otherIdeas: [],
    emptySlots: [...d.slots],
    priorNotes: [],
    candidates: table.candidates.map((c) => ({ ...c })),
    theses: null,
  });
  if (!out.ok) throw new Error(`armARequest ${table.night} ${deskKey}: the builder refused (${out.code}, ${out.bytes} bytes)`);
  if (Object.values(out.manifest.trimmed).some((n) => n > 0)) throw new Error(`armARequest ${table.night} ${deskKey}: the builder trimmed an input`);
  return out;
}

// ── Arm B ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const B1_ANCHOR = 'You have no chart evidence yet. Make no chart reads:';
export const B1_TEXT = 'Tonight you have code\'s measured readings for every candidate, in the message under "Code\'s readings". They are measurements, not advice. Use them as given and make no chart reads of your own beyond them.';
export const B2_HEADING = '## Code\'s readings for tonight (daily bars up to tonight\'s close)';

const count = (hay, needle) => hay.split(needle).length - 1;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const signed1 = (v) => (isNum(v) ? `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(1)}` : 'n/a');
const yesNo = (v) => (v === true ? 'yes' : v === false ? 'no' : 'n/a');
// The prompt's own words (section 4: "valid pullback-and-resume, valid breakout, none, or gap"). Stage 1's `gap` means no setup
// reading that night (a missing, refused, stale or unknown record), not a price gap: a WAIT question asks whether to print
// "no reading" instead.
export const SETUP_WORDS = Object.freeze({ pullback_resume: 'valid pullback-and-resume', breakout: 'valid breakout', none: 'none', gap: 'gap' });

/** The market line. */
export function marketLineOf(market) {
  const spy = market.spyAbove50 === null ? 'SPY against its 50-day average n/a' : `SPY ${market.spyAbove50 ? 'above' : 'below'} its 50-day average`;
  const rising = market.spy50Rising === null ? 'the 50-day average\'s direction n/a' : `the 50-day average ${market.spy50Rising ? 'rising' : 'not rising'}`;
  const funds = market.funds.map((f) => `${f.fund} (${f.sector ?? 'n/a'}) ${isNum(f.change20) ? `${signed1(f.change20)}%` : 'n/a'}`).join(', ');
  return `Market: ${spy}; ${rising}. Sector funds' 20-session change: ${funds}.`;
}

/** One candidate's line. */
export function nameLineOf(symbol, r) {
  return `${symbol}: uptrend ${yesNo(r.uptrend)}; setup ${SETUP_WORDS[r.setup] ?? 'n/a'}; extended ${yesNo(r.extended)}; `
    + `20-session strength vs SPY ${signed1(r.rsSpy)} pts, vs sector fund ${signed1(r.rsFund)} pts; `
    + `its 10-session trend ${r.rsTrend ?? 'n/a'}; volume ${isNum(r.volRatio) ? `${r.volRatio.toFixed(2)}x` : 'n/a'} 20-day avg; `
    + `daily move ${isNum(r.atrPct) ? `${r.atrPct.toFixed(1)}%` : 'n/a'} (ATR14)`;
}

/** B2's block: the heading, the market line, one line per candidate in the list's order. */
export function readingsBlockOf(table) {
  return [B2_HEADING, marketLineOf(table.market), ...table.candidates.map((c) => nameLineOf(c.symbol, table.names[c.symbol]))].join('\n');
}

/** Apply B1 and B2 to an arm-A content. Returns the new content and the two changes (for undoArmB). */
export function applyArmB(content, block) {
  const out = structuredClone(content);
  if (out.system.length !== 1 || out.messages.length !== 1) throw new Error('applyArmB: the builder\'s shape changed');
  const sys = out.system[0].text;
  if (count(sys, B1_ANCHOR) !== 1) throw new Error(`applyArmB: B1's line found ${count(sys, B1_ANCHOR)} times`);
  const lines = sys.split('\n');
  const at = lines.findIndex((l) => l.startsWith(B1_ANCHOR));
  if (at < 0) throw new Error('applyArmB: B1\'s line does not start a line');
  const from = lines[at];
  lines[at] = B1_TEXT;
  out.system[0].text = lines.join('\n');
  const tail = `\n\n${block}`;
  out.messages[0].content = `${out.messages[0].content}${tail}`;
  return { content: out, mods: [{ id: 'B1', from, to: B1_TEXT }, { id: 'B2', to: tail }] };
}

/** Undo applyArmB. */
export function undoArmB(content, mods) {
  const out = structuredClone(content);
  for (const m of [...mods].reverse()) {
    if (m.id === 'B2') {
      if (!out.messages[0].content.endsWith(m.to)) throw new Error('undoArmB: B2 is not at the message\'s end');
      out.messages[0].content = out.messages[0].content.slice(0, -m.to.length);
    } else if (m.id === 'B1') {
      if (count(out.system[0].text, m.to) !== 1) throw new Error('undoArmB: B1 not found once');
      out.system[0].text = out.system[0].text.replace(m.to, () => m.from);
    } else throw new Error(`undoArmB: unknown change ${m.id}`);
  }
  return out;
}

/** Arm B's request: the arm-A request with B1 and B2; over the ceiling it stops. */
export function armBRequest(table, deskKey, { ceilingBytes = AGENT_INPUT_BYTES_CEILING } = {}) {
  if (DESKS_E1[deskKey].desk !== 'archetype') throw new Error(`armBRequest: ${deskKey} is not an archetype desk`);
  const a = armARequest(table, deskKey);
  const b = applyArmB(a.content, readingsBlockOf(table));
  const bytes = requestBytesOf(b.content);
  if (bytes > ceilingBytes) throw new Error(`armBRequest ${table.night} ${deskKey}: ${bytes} bytes, over the ${ceilingBytes}-byte ceiling`);
  return { content: b.content, mods: b.mods, armA: a.content, bytes };
}

export const requestKeyOf = (night, deskKey, arm) => `${night}.${deskKey}.${arm}`;
export const callLabelOf = (requestKey, draw) => `${requestKey}.d${draw}`;
export const DRAWS = 3;

/** Every request for the nights' tables: arm A (3 desks), then arm B (2 archetypes). Keyed by request key. */
export function buildRequests(tables) {
  const out = {};
  for (const arm of ['A', 'B']) {
    for (const t of tables) {
      for (const deskKey of ARMS[arm]) {
        const key = requestKeyOf(t.night, deskKey, arm);
        if (arm === 'A') {
          const a = armARequest(t, deskKey);
          out[key] = { key, night: t.night, stretch: t.stretch, deskKey, arm, content: a.content, mods: [], bytes: requestBytesOf(a.content) };
        } else {
          const b = armBRequest(t, deskKey);
          // Section 4: undoing B1 and B2 gives the arm-A request back, byte for byte, on every arm-B request built.
          const twin = out[requestKeyOf(t.night, deskKey, 'A')];
          if (!twin || JSON.stringify(undoArmB(b.content, b.mods)) !== JSON.stringify(twin.content)) throw new Error(`buildRequests ${key}: undoing B1 and B2 does not give the arm-A request back`);
          out[key] = { key, night: t.night, stretch: t.stretch, deskKey, arm, content: b.content, mods: b.mods, bytes: b.bytes };
        }
      }
    }
  }
  return out;
}

/**
 * The nights in sending order: the stretches taken in turn (first night of each, then the second of each, ...), each
 * stretch in date order. Should the dollar cap bind, the calls it keeps back fall on both stretches alike.
 */
export function sendingOrderOf(requests) {
  const byStretch = new Map();
  for (const r of Object.values(requests)) {
    if (!byStretch.has(r.stretch)) byStretch.set(r.stretch, new Set());
    byStretch.get(r.stretch).add(r.night);
  }
  const lists = [...byStretch.keys()].sort().map((s) => [...byStretch.get(s)].sort());
  const out = [];
  for (let i = 0; i < Math.max(0, ...lists.map((l) => l.length)); i += 1) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

/** The calls: every request three times, arm A first, then arm B; within an arm, nights in sending order. */
export function callsOf(requests) {
  const out = [];
  const order = sendingOrderOf(requests);
  for (const arm of ['A', 'B']) {
    for (const night of order) {
      for (const r of Object.values(requests).filter((x) => x.arm === arm && x.night === night)) {
        for (let draw = 1; draw <= DRAWS; draw += 1) out.push({ label: callLabelOf(r.key, draw), requestKey: r.key, night: r.night, stretch: r.stretch, deskKey: r.deskKey, arm, draw });
      }
    }
  }
  return out;
}

/** The committed manifest: one SHA-256 per call (600), keyed by call label. Draws of one request share its hash. */
export function manifestOf(requests) {
  return Object.fromEntries(callsOf(requests).map((c) => [c.label, sha256Of(requests[c.requestKey].content)]));
}

/** The text a request carries, for the number check: the system text, the message and the tool's JSON. */
export function requestTextOf(content) {
  return [...content.system.map((b) => b.text), ...content.messages.map((m) => m.content), JSON.stringify(content.tools ?? [])].join('\n');
}
