// api/_utils/sharedResearch/sessionUniverse.js
//
// Research universe Build 3b (Work an idea accepts research companies), build prompt section 5.2: ONE PLACE DECIDES A
// SESSION'S UNIVERSE. Pure: it reads the switch and the founder list at call time (never at module scope), and no
// store, clock or network.
//
//   - The switch (section 5.1): SHARED_RESEARCH_UNIVERSE_MODE 'off' | 'founder' | 'on', read by universeModeNow(); any
//     other value, a missing export or a read that throws is 'off'. At 'founder' only a uid on the founder list
//     (MANDATE_FOUNDER_UIDS, readPracticeFieldFounderList — the zero-import reader the idea book's founder door uses)
//     gets the research list (RU-22).
//   - The stamp: read ONCE, at open (universeStampFor), written on the session as `universe: 'research'` on a research
//     session only. A session with no stamp is a game-list session, so a game-list session's stored record gains no
//     field. The stamp never changes: an investigation opened on the game list stays on it.
//   - universeOf(session): the universe every helper of section 2 point 2 is handed — the game's (gameUniverse,
//     unchanged) or the research session's, below.
//
// The research session's universe has the shape of gameUniverse ({ has, retired }: the research list, RU-2) and adds
// what only a research session does. Each helper reads these optionally, so the game universe, which has none of them,
// behaves exactly as before:
//   research         true (the step and builder prompts gain the one rule of section 5.3; stepPrompt.js)
//   strictCase       a company name is read as a ticker only when written in capitals (section 5.7)
//   lookupName       a company named in words with no symbol: the one directory company (or everyday name) whose core
//                    name it is, else null — never a guess (section 5.6)
//   sameCompany      isSameCompany's research rules: the symbol only in capitals, a listed everyday name (section
//                    5.5, RU-20), a research-only company only by its whole core name (lens 2: never a part of it)
//   eligibilityOf    identity comes from the research list; eligibility is still the game's: 'eligible' for one of the
//                    228, 'research' for a research-only company, 'outside' otherwise (section 5.8)

import { SHARED_RESEARCH_UNIVERSE_MODE, SHARED_RESEARCH_UNIVERSE_MODES } from '../../../src/config/sharedResearchFlags.js';
import { readPracticeFieldFounderList } from '../practiceField/playerList.js';
import { researchUniverse as researchList, isResearchStock, researchNameOf } from '../researchUniverse.js';
import { RESEARCH_DIRECTORY } from '../researchDirectory.js';
import { gameUniverse, coreNameOf } from './companies.js';
import { EVERYDAY_NAMES } from './everydayNames.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { SHARE_CLASS_NAMES } from './shareClassNames.js';

const OFF = 'off';
/** The stamp a research session carries (`session.universe`). A game-list session carries none. */
export const RESEARCH_STAMP = 'research';

// ── the switch and the stamp ──────────────────────────────────────────────────────────────────────────────────────

/** The switch as the server reads it NOW: one of the walked states, else 'off'. Never throws. */
export function universeModeNow() {
  try {
    const mode = SHARED_RESEARCH_UNIVERSE_MODE;
    return Array.isArray(SHARED_RESEARCH_UNIVERSE_MODES) && SHARED_RESEARCH_UNIVERSE_MODES.includes(mode) ? mode : OFF;
  } catch {
    return OFF;
  }
}

/** Does a NEW investigation opened now by this uid open on the research list? Read at call time. Never throws. */
export function researchListFor(uid) {
  try {
    if (typeof uid !== 'string' || uid.length === 0) return false;
    const mode = universeModeNow();
    if (mode === 'on') return true;
    if (mode === 'founder') return readPracticeFieldFounderList().includes(uid);
    return false;
  } catch {
    return false;
  }
}

/** The stamp to write on a new session at open: 'research', or null (no field is written). */
export const universeStampFor = (uid) => (researchListFor(uid) ? RESEARCH_STAMP : null);

/** Is this stored session a research session (stamped at open)? */
export const isResearchSession = (session) => session?.universe === RESEARCH_STAMP;

// ── the name lookup (section 5.6) and the everyday names (section 5.5) ────────────────────────────────────────────────

/**
 * Share-type and company-form tails the directory's names carry that coreNameOf does not drop ("Ambev SA ADR",
 * "Arm Holdings plc American Depositary Shares", "Accelevation Holdings Corp. Class A Ordinary Shares").
 */
const SHARE_TAIL = /[\s,]+(?:class\s+[a-c](?:\s+(?:ordinary|common)\s+(?:shares?|stock))?|american\s+depositary\s+(?:shares?|receipts?)|depositary\s+(?:shares?|receipts?)|new\s+york\s+registry\s+shares|ad[rs]|ordinary\s+shares?|common\s+(?:shares?|stock)|s\.?a\.?b\.?\s+de\s+c\.?v\.?|l\.?p\.?|llc|corp\.?)$/i;

/**
 * A company name as the lookup compares it: its core (coreNameOf) with share-type tails dropped, NFKC, lower case,
 * apostrophes dropped ("Moody's" and "Moodys" are one name), other punctuation as spaces ("Corning Incorporated" →
 * "corning"; "Ambev SA ADR" → "ambev"; "J&J" → "j&j"). Empty for no name.
 */
export function lookupKeyOf(name) {
  let s = String(name ?? '').normalize('NFKC').trim();
  for (let i = 0; i < 8; i++) {
    const next = coreNameOf(s.replace(SHARE_TAIL, '').trim());
    if (next === s) break;
    s = next;
  }
  return s.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{N}&]+/gu, ' ').trim();
}

let INDEX = null;
/**
 * Built once, on first use:
 *   exact    key → the symbols it names: every directory company's core name, and every everyday name — the names that
 *            can give a symbol;
 *   others   key → the symbols of every OTHER company that key could mean: a game company whose key it is, and every
 *            directory or game company whose key begins with it ("viking" begins "viking therapeutics"; "vertex"
 *            begins "vertex pharmaceuticals", a game company). Such a key never gives one company (review L2-1).
 */
function lookupIndex() {
  if (INDEX) return INDEX;
  const exact = new Map();
  const others = new Map();
  const add = (map, key, symbol) => {
    if (!key) return;
    const hits = map.get(key) ?? new Set();
    hits.add(symbol);
    map.set(key, hits);
  };
  /** Every leading run of words of a key, shorter than the key ("a b c" → "a", "a b"). */
  const leading = (key) => { const w = key.split(' '); return w.slice(1).map((_, i) => w.slice(0, i + 1).join(' ')); };
  for (const [symbol, [name]] of Object.entries(RESEARCH_DIRECTORY)) {
    const key = lookupKeyOf(name);
    add(exact, key, symbol);
    for (const k of leading(key)) add(others, k, symbol);
  }
  for (const [name, symbol] of EVERYDAY_NAMES) add(exact, lookupKeyOf(name), symbol);
  for (const [symbol, name] of Object.entries(GAME_COMPANY_NAMES)) {
    const key = lookupKeyOf(name);
    add(others, key, symbol);
    for (const k of leading(key)) add(others, k, symbol);
  }
  INDEX = { exact, others };
  return INDEX;
}

/** Every company a written name could mean: those whose name it is, and those it is the leading words of. */
function candidatesOf(name) {
  const key = lookupKeyOf(name);
  if (!key) return { exact: new Set(), all: new Set() };
  const { exact, others } = lookupIndex();
  const e = exact.get(key) ?? new Set();
  return { exact: e, all: new Set([...e, ...(others.get(key) ?? [])]) };
}

/**
 * A company named in words: the symbol whose directory core name — or listed everyday name — it is, when EXACTLY ONE
 * company could be meant, and that symbol is on the research list and not retired; null for none, or for more than one
 * (never a guess). "Could be meant" counts every company whose name it is and every company whose name begins with it,
 * the 228 included (gameCompanyNames.js): "Viking" is Viking Holdings' whole name and Viking Therapeutics' first
 * word, so it is neither; "Vertex" is Vertex Inc's name and Vertex Pharmaceuticals' (a game company) first word. A
 * game company is never found by its name here (only through an everyday name): its symbol is on the partner's list.
 */
export function lookupName(name) {
  const { exact, all } = candidatesOf(name);
  if (exact.size !== 1 || all.size !== 1) return null;
  const [symbol] = exact;
  return researchList.has(symbol) && !researchList.retired(symbol) ? symbol : null;
}

let GAME_INDEX = null;
/** Built once, on first use: each game company's key and every leading run of its words → the game symbols. */
function gameIndex() {
  if (GAME_INDEX) return GAME_INDEX;
  const keys = new Map();
  const add = (key, symbol) => {
    if (!key) return;
    const hits = keys.get(key) ?? new Set();
    hits.add(symbol);
    keys.set(key, hits);
  };
  for (const [symbol, name] of Object.entries(GAME_COMPANY_NAMES)) {
    const key = lookupKeyOf(name);
    add(key, symbol);
    const w = key.split(' ');
    // a name's leading words, never fewer than three letters ("ge" begins both GE companies; a fragment is not a name)
    for (let i = 1; i < w.length; i++) {
      const lead = w.slice(0, i).join(' ');
      if (lead.length >= 3) add(lead, symbol);
    }
  }
  for (const [name, symbol] of EVERYDAY_NAMES) if (Object.hasOwn(GAME_COMPANY_NAMES, symbol)) add(lookupKeyOf(name), symbol);
  GAME_INDEX = keys;
  return keys;
}

let RUNS = null;
/**
 * Built once, on first use (the research form's review, round 2 — R2-6, R2-7): every run of whole words of every
 * listed name, as lookupKeyOf reads it, → the symbols whose name holds that run anywhere. `game`: the 228 game
 * companies' names only; `all`: those and every directory name ("edison" → ED and EIX on the game list; "air" →
 * APD, and Delta Air Lines in the directory). A run one company alone holds can name it; a run several hold names none.
 */
function runIndex() {
  if (RUNS) return RUNS;
  const game = new Map();
  const all = new Map();
  const add = (map, name, symbol) => {
    const w = lookupKeyOf(name).split(' ').filter(Boolean);
    for (let i = 0; i < w.length; i++) {
      for (let j = i + 1; j <= w.length; j++) {
        const key = w.slice(i, j).join(' ');
        const hits = map.get(key) ?? new Set();
        hits.add(symbol);
        map.set(key, hits);
      }
    }
  };
  for (const [symbol, name] of Object.entries(GAME_COMPANY_NAMES)) {
    add(game, name, symbol);
    add(all, name, symbol);
  }
  for (const [symbol, [name]] of Object.entries(RESEARCH_DIRECTORY)) add(all, name, symbol);
  RUNS = { game, all };
  return RUNS;
}
/** The symbols whose listed name holds this run of words anywhere: the game list's names, or with `all` the directory's too. */
const holdersOf = (key, { all = false } = {}) => runIndex()[all ? 'all' : 'game'].get(key) ?? new Set();

/**
 * The runs of whole words of a company's name, as lookupKeyOf reads it, that this company alone holds among every
 * listed name, game and directory: "schwab" (Charles Schwab), "novo nordisk", "rocket lab" — never "markets", "home" or
 * "semiconductor", which other names hold too. The form's strict name test reads these (form.js namesStockOf).
 */
export function soleRunsOf(name, symbol) {
  const w = lookupKeyOf(name).split(' ').filter(Boolean);
  const out = [];
  for (let i = 0; i < w.length; i++) {
    for (let j = i + 1; j <= w.length; j++) {
      const key = w.slice(i, j).join(' ');
      const hits = holdersOf(key, { all: true });
      if (hits.size === 1 && hits.has(symbol)) out.push(key);
    }
  }
  return out;
}

/**
 * Beta task 1.2 (the research form, fault 1), the form path only: a company named in words, on the GAME list, by the
 * same rule as lookupName — the one game company whose name (gameCompanyNames.js) it is, or whose name begins with it,
 * or whose listed everyday name it is ("Chipotle" begins Chipotle Mexican Grill; "Home Depot" is The Home Depot's core
 * name), when EXACTLY ONE company could be meant and it is not retired; else null, never a guess ("Constellation" is
 * Constellation Energy's and Constellation Brands' first word; "Alphabet" is two share classes, GOOG and GOOGL). A word
 * from the middle of a name finds none ("Software" is not Take-Two Interactive Software, "Motors" not General Motors —
 * review A9), but it does make a name mean more than one company: "Edison" is Edison International's first word and
 * Consolidated Edison's last, so it is neither (review R2-7); a whole name or an everyday name is never made two that way
 * ("Southern Company" is Southern's, though Norfolk Southern holds the word). A whole name or an everyday name counts at
 * any length ("3M" is 3M Company's); a fragment of fewer than three letters at the front of a name counts for none. `research`: on a
 * research session every directory company the name could mean counts too — lookupName's own set, and every directory
 * name that holds it anywhere ("Apple": Apple Hospitality REIT; "Air": Delta Air Lines) — so it gives no game company.
 * (lookupName itself gives a symbol only for a whole name or an everyday name; this lookup also takes a name's leading
 * words, so that "Chipotle" is Chipotle Mexican Grill's.)
 */
export function lookupGameName(name, { research = false } = {}) {
  const key = lookupKeyOf(name);
  if (!key) return null;
  const hits = gameIndex().get(key);
  if (!hits || hits.size !== 1) return null;
  const [symbol] = hits;
  if (!gameUniverse.has(symbol) || gameUniverse.retired(symbol)) return null;
  // a name's leading words another listed name holds anywhere could mean either; a whole name or an everyday name is
  // its own ("Southern Company" is Southern's, though Norfolk Southern holds the word)
  const whole = lookupKeyOf(GAME_COMPANY_NAMES[symbol]) === key || isEverydayNameOf(name, symbol);
  if (!whole && [...holdersOf(key, { all: research })].some((s) => s !== symbol)) return null;
  if (research && [...candidatesOf(name).all].some((s) => s !== symbol)) return null;
  return symbol;
}

const EVERYDAY_BY_SYMBOL = new Map();
for (const [name, symbol] of EVERYDAY_NAMES) EVERYDAY_BY_SYMBOL.set(symbol, [...(EVERYDAY_BY_SYMBOL.get(symbol) ?? []), lookupKeyOf(name)]);
/** Is `companyName` a listed everyday name for `symbol` ("Google" for GOOGL)? */
export function isEverydayNameOf(companyName, symbol) {
  const key = lookupKeyOf(companyName);
  return key !== '' && (EVERYDAY_BY_SYMBOL.get(symbol) ?? []).includes(key);
}

/**
 * The everyday names written as one word in capitals that are no symbol ("TSMC"): on a research session the stray
 * ticker scan lets them stand, so a listed everyday name never fails a step (review L2-3).
 */
const EVERYDAY_CAPITAL_WORDS = new Set(EVERYDAY_NAMES.map(([name]) => name).filter((n) => /^[A-Z]{2,5}$/.test(n) && !researchList.has(n)));
export const allowsWord = (word) => EVERYDAY_CAPITAL_WORDS.has(word);

/**
 * A research-only company is never identified by its symbol alone (review L2-2, L2-4): a fact about it must name it
 * in words (companyName), by its whole core name or a listed everyday name. "BYD", "CSL", "CMS" are other companies'
 * everyday names before they are Boyd Gaming's, Carlisle's and CMS Energy's symbols.
 */
export const needsName = (symbol) => isResearchStock(symbol);

/**
 * isSameCompany on a research session (companies.js asks this first). True or false when it decides; null hands the
 * question back to the game list's word rule (one of the 228 named in words, as on a game session):
 *   - a listed everyday name for the symbol ("Google" for GOOGL; RU-20);
 *   - a research-only company only by its WHOLE core name ("Corning" or "Corning Inc" for Corning Incorporated), never a
 *     part of it ("Apple" is not Apple Hospitality REIT), never its symbol alone ("BYD" is not Boyd Gaming — review
 *     L2-2), and never a name another company could be meant by ("Viking" names Viking Holdings and is Viking
 *     Therapeutics' first word — L2-1): the directory's 2,241 names are full of common words;
 *   - one of the 228 by its symbol written in capitals ("NVDA"), unless that word is another company's name ("HP" is HP
 *     Inc's name and Helmerich & Payne's symbol); otherwise the word rule.
 */
export function sameCompany(companyName, { symbol, name }) {
  const c = String(companyName ?? '').trim();
  if (typeof symbol !== 'string' || !c) return false;
  if (isEverydayNameOf(c, symbol)) return true;
  if (isResearchStock(symbol)) {
    const key = lookupKeyOf(c);
    const names = [name, researchNameOf(symbol)].filter((x) => typeof x === 'string' && x.trim());
    if (key === '' || !names.some((x) => lookupKeyOf(x) === key)) return false;
    const { all } = candidatesOf(c);
    return [...all].every((s) => s === symbol);
  }
  if (c.replace(/\./g, '-') === symbol) {
    const byName = lookupName(c);
    return byName === null || byName === symbol;
  }
  return null;
}

// ── beta task 1.6: a full listed name, company forms alike, one name of several share classes ───────────────────────

/** Company-form words a full listed name reads alike (3.2): "Packaging Corporation of America" is "Packaging Corp of America". */
const COMPANY_FORMS = Object.freeze({ corporation: 'corp', incorporated: 'inc', company: 'co', limited: 'ltd' });
/** A text's words with each company-form word as its short form; every other word, and the case, as written. */
export const formsAlikeOf = (text) => String(text ?? '').replace(/\p{L}+/gu, (w) => COMPANY_FORMS[w.toLowerCase()] ?? w);

/**
 * A listed name as the full-name lookup compares it (beta task 1.6, 3.2): the WHOLE name, nothing dropped but a leading
 * "the" — no core, no share tail — NFKC, lower case, apostrophes dropped, other punctuation as spaces, each company-form
 * word as its short form. "The Coca-Cola Company" → "coca cola co"; "Packaging Corporation of America" and "Packaging
 * Corp of America" → "packaging corp of america". With `formsAlike: false` the company-form words stay as written
 * ("packaging corporation of america"). Empty for no name.
 */
export function fullNameKeyOf(name, { formsAlike = true } = {}) {
  const lower = String(name ?? '').normalize('NFKC').toLowerCase().replace(/['\u2018\u2019]/g, '');
  const s = formsAlike ? formsAlikeOf(lower) : lower;
  return s.replace(/[^\p{L}\p{N}&]+/gu, ' ').trim().replace(/^the\s+/, '');
}

let FULL = null;
/**
 * Built once, on first use. `byKey`: every listed name's full key (game and directory) → the symbols whose full name it
 * is. `classless`: for the game list and for every list, the symbols whose full name another listed company's full
 * name carries on with only a share class ("A", "Class C", "Series A"): "Zillow Group Inc" (ZG) beside "Zillow Group Inc
 * Class C" (Z). Which class such a name means is the share-class table's to say, never the full-name lookup's.
 * `plain`: each symbol → its listed names' full keys with the company-form words as written.
 */
function fullNameIndex() {
  if (FULL) return FULL;
  const byKey = new Map();
  const plain = new Map();
  const rows = [];
  const add = (name, symbol) => {
    const key = fullNameKeyOf(name);
    if (!key) return;
    const hits = byKey.get(key) ?? new Set();
    hits.add(symbol);
    byKey.set(key, hits);
    rows.push({ symbol, key });
    const own = plain.get(symbol) ?? new Set();
    own.add(fullNameKeyOf(name, { formsAlike: false }));
    plain.set(symbol, own);
  };
  for (const [symbol, name] of Object.entries(GAME_COMPANY_NAMES)) add(name, symbol);
  for (const [symbol, [name]] of Object.entries(RESEARCH_DIRECTORY)) add(name, symbol);
  const isGame = (s) => Object.hasOwn(GAME_COMPANY_NAMES, s);
  const classless = { game: new Set(), all: new Set() };
  for (const { symbol, key } of rows) {
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
      for (const mark of [letter, `class ${letter}`, `series ${letter}`]) {
        for (const other of byKey.get(`${key} ${mark}`) ?? []) {
          if (other === symbol) continue;
          classless.all.add(symbol);
          if (isGame(symbol) && isGame(other)) classless.game.add(symbol);
        }
      }
    }
  }
  FULL = { byKey, classless, plain };
  return FULL;
}

/**
 * Beta task 1.6, 3.2: A FULL LISTED NAME IS ITS OWN COMPANY, ON EVERY LIST, its company-form words read alike — the one
 * company whose whole listed name it is ("Apple Inc." is AAPL on a research session too, where "Apple" alone is also
 * Apple Hospitality REIT's first word; "Packaging Corporation of America" is PKG). On a game-list session only the 228's
 * names count, as the game list's own lookup reads them; on a research session the directory's too. None for: two
 * companies with one full name; a name of one word, too often another listed name's first word ("Vertex" is Vertex
 * Inc's full name and Vertex Pharmaceuticals' first word); a share-class group's shared name written without its class
 * ("Zillow Group Inc": the share-class table's to say). With `formsAlike: false`, also none unless the name is written
 * with its company-form words as listed ("Packaging Corp of America", not "Packaging Corporation of America"): the
 * form's reading on a game-list session. Read by the form only (form.js symbolByModelName), where its other lookups give
 * no company.
 */
export function lookupFullName(name, { research = false, formsAlike = true } = {}) {
  const key = fullNameKeyOf(name);
  if (!key.includes(' ')) return null;
  const { byKey, classless, plain } = fullNameIndex();
  const hits = [...(byKey.get(key) ?? [])].filter((s) => research || Object.hasOwn(GAME_COMPANY_NAMES, s));
  if (hits.length !== 1) return null;
  const [symbol] = hits;
  if (classless[research ? 'all' : 'game'].has(symbol)) return null;
  if (!formsAlike && !plain.get(symbol)?.has(fullNameKeyOf(name, { formsAlike: false }))) return null;
  const list = research ? researchList : gameUniverse;
  return list.has(symbol) && !list.retired(symbol) ? symbol : null;
}

/**
 * Beta task 1.6, ruling C7: a name the MODEL wrote with no symbol that is the one name of a company's share classes →
 * the class shareClassNames.js names (the ordinary, most traded share: "McCormick" → MKC), when every company the name
 * could mean is one of that group's classes; else null. A group the table does not hold stays refused. None for a name
 * that writes a class ("Alphabet Class C", "Brown-Forman Class A"): such a name means that one class, and which symbol
 * that is, only a listed name says (lookupFullName). Read by the form only (form.js symbolByModelName), where its other
 * lookups give no company. Never for the player's sentence, which names every class of the group (form.js
 * companiesNamedBy).
 */
export function lookupShareClassName(name, { research = false } = {}) {
  if (/\bclass\s+[a-z]\b/i.test(String(name ?? ''))) return null;
  const key = lookupKeyOf(name);
  const row = key ? SHARE_CLASS_NAMES.find(([k]) => k === key) : undefined;
  if (!row) return null;
  const [, symbol, classes] = row;
  const could = research ? candidatesOf(name).all : (gameIndex().get(key) ?? new Set());
  if (could.size === 0 || [...could].some((s) => !classes.includes(s))) return null;
  const list = research ? researchList : gameUniverse;
  return list.has(symbol) && !list.retired(symbol) ? symbol : null;
}

/**
 * The listed companies one of whose name's runs of words, as lookupKeyOf reads the name, is this word (beta task 1.6,
 * 3.1): "packaging" → PKG. The game list's names; with `research`, the directory's too. form.js companiesNamedBy reads it
 * to narrow the companies worth reading in a sentence.
 */
export const symbolsHoldingWord = (word, { research = false } = {}) => holdersOf(word, { all: research });

// ── eligibility (section 5.8) ─────────────────────────────────────────────────────────────────────────────────────

/** 'eligible' for one of the 228 (not retired); 'research' for a research-only company; 'outside' otherwise. */
export function eligibilityOf(symbol) {
  if (gameUniverse.has(symbol) && !gameUniverse.retired(symbol)) return 'eligible';
  if (isResearchStock(symbol) && !researchList.retired(symbol)) return 'research';
  return 'outside';
}

/** The research-only symbols among these (a saved idea's line, RU-18), worked out each time from the symbols. */
export const researchOnlyOf = (symbols) => (Array.isArray(symbols) ? symbols : []).filter((s) => eligibilityOf(s) === 'research');

// ── the universes ───────────────────────────────────────────────────────────────────────────────────────────────

/** A research session's universe (see the header). Frozen. */
export const RESEARCH_SESSION_UNIVERSE = Object.freeze({
  has: researchList.has,
  retired: researchList.retired,
  research: true,
  strictCase: true,
  lookupName,
  sameCompany,
  needsName,
  allowsWord,
  eligibilityOf,
});

/** The universe a session's helpers are handed: the research session's, or the game's exactly as before. */
export const universeOf = (session) => (isResearchSession(session) ? RESEARCH_SESSION_UNIVERSE : gameUniverse);
