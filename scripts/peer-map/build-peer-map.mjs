// scripts/peer-map/build-peer-map.mjs
//
// THE PEER MAP — ITS GENERATOR (beta task 1.4, the build prompt of 12 Dec 2026; beta task 1.7, the build prompt of 13 Dec
// 2026). It reads the source files committed beside it, each pinned by SHA-256 in SOURCES below, and the approved alias
// file (ALIASES, pinned the same way), and writes api/_utils/sharedResearch/peerMapData.js: every link of every source,
// kept and marked with its source, and for each pair the passage that names the other company and the relation from each
// side (or none). Or it checks the module on disk against what it would write.
//
//   node scripts/peer-map/build-peer-map.mjs --check    compare; exit 1 on any difference
//   node scripts/peer-map/build-peer-map.mjs --write    write the module
//
// Any other argument prints the usage line and stops. No network, no model, no clock: the module carries each file's own
// dates, never the day it was built, so a rebuild is byte for byte the same. `--check` compares the whole module, so it
// covers every source and the alias file: a changed byte in any of them fails its hash, a changed rule fails the compare.
//
// TWO KINDS OF SOURCE (SOURCES[].reader), each read by its own reader, in the list's order (the record keeps that order,
// which the reader's evidence choice reads: on a full tie the earlier source's link is shown — the founder's ruling (a)
// of 13 Dec 2026, the hand-checked file's link for General Mills and Walmart):
//   - `connections` — the hand-checked connections file (task 1.4), read as task 1.4 built it, with the id and date rules
//     of HOW A FILE IS READ below, which task 1.7 added for both kinds (connectionsMapOf below).
//   - `fantasytrades.market-links/0.1` — the Knowledge Base's audited customer links (task 1.7, marketLinksMapOf below).
// A newer file of either kind goes in by committing it beside this script, changing its SOURCES line (file and hash) and
// running --write; another file of a kind already read, by adding one line. Two sources that share a link_id are refused:
// a newer file kept beside the one it replaces stops the build instead of doubling its links.
//
// HOW A FILE IS READ (rule 6: strictly and forgivingly).
//   - A quote counts only under its own file's word for a quote checked character for character (mapLinkWords.js
//     QUOTE_WORDS: `exact_quote_verified` in the connections file, `exact` in a market-links file). The word is stored as
//     the file has it; one file's word is never accepted for the other's.
//   - A field this script does not know is ignored, never a reason to refuse the file. A file whose structure is broken
//     (no list of links, a link with no id, one with spaces or an invisible character in it, two links with one id,
//     compared without case, a market-links file whose `schema` is not its kind) is refused: nothing could be kept and
//     marked.
//   - A date is kept only when it is a calendar day (form.js isCalendarDay); any other is null, so it never orders a peer.
//   - Invisible format characters (Unicode Cf: U+200B and the like) are stripped from every text kept, before the name
//     test and before display. Nothing else changes: U+00A0, line breaks and quote marks stay as the file has them.
//
// THE CONNECTIONS FILE (task 1.4; the id and date rules above apply to it too). A pair: both ends are listed companies (bare tickers: the file's id rule),
// and a counting passage names the OTHER company by the form's own strict name test (form.js namesStockOf, with
// displayNameOf's name for it): source_passage first, then the evidence passages in file order, never supporting_claims.
// The founder's ruling of 12 Dec 2026 (decision 2): when the listed name fails, the same test is tried with a name the
// company was listed under before (FORMER_NAMES, here only), and the link is marked with the name that matched
// (`namedAs`). The relation, from each side, is decided by the two roles alone (RELATION_BY_ROLES); an operator is not a
// buyer (decision 1). A link that is not a pair is kept, with `why`: one_end, id_not_ticker, same_company,
// named_unverified, other_not_named.
//
// A MARKET-LINKS FILE (task 1.7). Its rows are a seller's major customers: the row's company is the seller (`payee`), the
// other is the customer (`payer`), and every figure is a share of the seller's revenue. A pair needs, in this order (the
// first that fails is the link's `why`):
//   1. `link_type` major_customer (else not_major_customer);
//   2. a listed company at both ends: a ticker, never an ORG: id (else one_end: an unnamed customer, a government, a
//      company on no list);
//   3. two companies (else same_company), the seller the payee and the customer the payer (else not_seller_and_customer);
//   4. `quote_status` exact, exactly (spaces around it are not the file's word), with a passage (else quote_not_exact;
//      the passage is then never stored);
//   5. a passage that names the customer. A row whose `ticker_basis` is `alias: <name>` (read after invisible characters
//      are stripped, without case; any basis that mentions an alias is an alias row, and one that does not parse is
//      alias_not_approved, never the strict test) names it only through that alias
//      (rule 7, the founder's answer 5c): the exact alias is in the approved alias file, maps to the row's
//      `other_company_ticker`, and its exact characters are in the passage once invisible characters are stripped (else
//      alias_not_approved or alias_not_in_passage); the link records it as `namedAs`, and the peer shows its listed name.
//      Any other row names it by the strict name test with the customer's listed name (else other_not_named). The
//      connections file's former names are its own: an alias comes only from the approved file.
// The relation: from the seller's side the customer is a `customer`; from the customer's side the seller is a
// `supplier` — except when the row names a channel the seller sells through, not an end buyer (`customer_kind` platform
// or distributor, or the skeptic flag distributor_not_end_customer, either sign, each read without case once invisible
// characters are stripped; a customer_kind that is not text, or skeptic flags that are not a list of text, cannot be
// read, so the row counts as a channel): then a peer from the seller's side only (`sellerSideOnly`). A ticker_basis that
// is not text is alias_not_approved. Every row keeps its figure, customer_kind, skeptic flags, ticker_basis, part_of, expires_on and, when
// its quote_status is exact, its passage (`quote`); a pair also keeps its naming passage (`named`) and its sentence
// (`link`), written by mapLinkWords.js customerSentenceOf with the listed names.
//
// Names come only through the form's helpers (displayNameOf, namesStockOf); this file imports no list of its own.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { displayNameOf, isCalendarDay, namesStockOf } from '../../api/_utils/sharedResearch/form.js';
import { CONNECTIONS, MARKET_LINKS, QUOTE_WORDS, customerSentenceOf } from '../../api/_utils/sharedResearch/mapLinkWords.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');

/**
 * The sources, in the order the record keeps them, each committed beside this script with its SHA-256 (the founder's
 * attachments of 12 and 13 Dec 2026). `reader`: the kind of file, which picks its reader and its quote word.
 */
export const SOURCES = Object.freeze([
  Object.freeze({ id: 'connections', file: 'scripts/peer-map/connections_rev1.3_2026-12-14.json', sha256: '185687c7807b8e587c47cb6bb9ce111f5f0f231bdd69c64077af50bdf5530e85', reader: CONNECTIONS }),
  Object.freeze({ id: 'kb-major-customers', file: 'scripts/peer-map/major_customers_25_audited_rev1.1.json', sha256: 'd06ce0e2ae3c1b90eef6efdf7b0e0fa3a1dfc2a8e46b4065c0e722f0baaea689', reader: MARKET_LINKS }),
]);
/** The approved alias file (rule 7: an alias comes only from it), pinned the same way. */
export const ALIASES = Object.freeze({ file: 'scripts/peer-map/aliases_approved_2026-12-12.csv', sha256: '6ec5afb13a38acc1f5f3b64e0def98e327dc53a813fae543ef13fda67b4ed4dc' });
/** The module it writes. */
export const MODULE_FILE = 'api/_utils/sharedResearch/peerMapData.js';
export const USAGE = 'Usage: node scripts/peer-map/build-peer-map.mjs --check | --write';

/** The connections file's one quote_status that lets a passage count, and be shown. */
export const VERIFIED = QUOTE_WORDS[CONNECTIONS];
/** A market-links file's one quote_status that lets its passage count, and be shown. */
export const EXACT = QUOTE_WORDS[MARKET_LINKS];
/** The name `source_passage` is stored under (an evidence passage is stored under its own passage_id). */
export const SOURCE_PASSAGE = 'source_passage';
/** Names a company was listed under before, tried when its listed name fails (decision 2 of 12 Dec 2026): the connections file's alone. */
export const FORMER_NAMES = Object.freeze({
  // McCormick's 10-K names its customer as "Wal-Mart Stores, Inc.", Walmart's name before its 2018 rename
  WMT: Object.freeze(['Wal-Mart Stores, Inc.']),
});
/**
 * The two roles of a connections link, as `role>other_role` → [the other company's relation when the link's company is
 * chosen, the link's company's relation when the other is chosen]. supplier>buyer is the pair the file's two-ended rows
 * use (Phase 0's table, ruled 12 Dec 2026); buyer>supplier is the same link written from its other end;
 * competitor>competitor gives each the form's third relation (no row of rev 1.3 has it). No other pair of roles decides a
 * relation: two suppliers, a context partner, and an operator (decision 1).
 */
export const RELATION_BY_ROLES = Object.freeze({
  'supplier>buyer': Object.freeze(['customer', 'supplier']),
  'buyer>supplier': Object.freeze(['supplier', 'customer']),
  'competitor>competitor': Object.freeze(['competitor', 'competitor']),
});
/** A market-links row's link type that can make a pair. */
export const MAJOR_CUSTOMER = 'major_customer';
/** A customer_kind that is a channel the seller sells through, not an end buyer (Phase 0, question 4). */
export const CHANNEL_KINDS = Object.freeze(['platform', 'distributor']);
/** The skeptic flag that says the same (either sign makes the row a peer from the seller's side only). */
export const CHANNEL_FLAG = 'distributor_not_end_customer';
/** Any ticker_basis that mentions an alias is an alias row (read without case, invisible characters stripped), so a
 * basis written another way fails closed: it never falls back to the strict name test. */
export const ALIAS_ROW = /alias/i;
/** An alias row's alias: the text after a leading "alias:", however spaced or cased; one that does not parse names none. */
export const ALIAS_OF = /^alias\s*:(.*)$/is;

/** Every invisible format character (Unicode Cf) removed; nothing else changed. */
export const strippedOf = (s) => (typeof s === 'string' ? s.replace(/\p{Cf}/gu, '') : null);
const textOf = (v) => (typeof v === 'string' ? strippedOf(v) : null);
const idOf = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
/** A code word: invisible characters stripped, spaces trimmed; null when empty. */
const wordOf = (v) => idOf(textOf(v));
/** The same code word, without case. */
const isWord = (v, word) => typeof v === 'string' && v.toLowerCase() === word;
/** A date, kept only when it is a calendar day once spaces around it are trimmed (review RB-3). */
const dayOf = (v) => {
  const d = wordOf(v);
  return isCalendarDay(d) ? d : null;
};
const shaOf = (text) => createHash('sha256').update(text).digest('hex');

// ── the connections file (task 1.4) ─────────────────────────────────────────

/** A link's passages in the order they are tried: source_passage, then the evidence passages in file order. */
function passagesOf(row) {
  const out = [{ passage: SOURCE_PASSAGE, text: textOf(row.source_passage), url: idOf(row.source_url), publishedDate: dayOf(row.first_public_date), quoteStatus: idOf(row.quote_status) }];
  for (const e of Array.isArray(row.evidence) ? row.evidence : []) {
    if (!e || typeof e !== 'object') continue;
    out.push({ passage: idOf(e.passage_id), text: textOf(e.passage), url: idOf(e.source_url), publishedDate: dayOf(e.source_public_date), quoteStatus: idOf(e.quote_status) });
  }
  return out.filter((p) => p.text);
}

/**
 * The first counting passage that names `symbol`, by its listed name and then a former one; or null. `counts`: which
 * passages count (only verified ones, unless the caller asks whether an unverified one names it, to mark the link).
 */
function namingPassageOf(row, symbol, counts = (p) => p.quoteStatus === VERIFIED) {
  const counting = passagesOf(row).filter(counts);
  for (const name of [displayNameOf(symbol), ...(FORMER_NAMES[symbol] ?? [])]) {
    const p = counting.find((x) => namesStockOf(x.text, { symbol, name }));
    if (p) return { passage: p.passage, quote: p.text, url: p.url, publishedDate: p.publishedDate, quoteStatus: p.quoteStatus, namedAs: name === displayNameOf(symbol) ? null : name };
  }
  return null;
}

/** One link of the connections file, kept and marked. */
function connectionOf(row, source) {
  const ticker = idOf(row.ticker);
  const otherTicker = idOf(row.other_company_ticker);
  const company = { id: idOf(row.company_id), ticker };
  const otherId = idOf(row.other_company_id);
  const other = otherId || otherTicker ? { id: otherId, ticker: otherTicker } : null;
  const role = idOf(row.role);
  const otherRole = idOf(row.other_role);
  const base = {
    linkId: row.link_id,
    source,
    company,
    other,
    role,
    otherRole,
    linkType: idOf(row.link_type),
    link: textOf(row.link),
    expiresOn: isCalendarDay(row.expires_on) ? row.expires_on : null,
  };
  const noPair = (why, named = null) => ({ ...base, twoEnded: Boolean(ticker && otherTicker), pair: false, why, named, whenChosen: null, relationWhy: null });
  // one listed end: the other company's passage is still kept when the other end is a listed company
  if (!ticker || !otherTicker) return noPair('one_end', otherTicker && other.id === otherTicker ? namingPassageOf(row, otherTicker) : null);
  // the file's id rule: a listed company's id is its bare ticker
  if (company.id !== ticker || other.id !== otherTicker) return noPair('id_not_ticker');
  if (ticker === otherTicker) return noPair('same_company');
  const named = namingPassageOf(row, otherTicker);
  if (!named) return noPair(namingPassageOf(row, otherTicker, () => true) ? 'named_unverified' : 'other_not_named');
  const decided = RELATION_BY_ROLES[`${role}>${otherRole}`] ?? null;
  return {
    ...base,
    twoEnded: true,
    pair: true,
    why: null,
    named,
    whenChosen: { [ticker]: decided ? decided[0] : null, [otherTicker]: decided ? decided[1] : null },
    relationWhy: decided ? null : `Its roles (${role ?? 'none'} and ${otherRole ?? 'none'}) decide no relation, so it makes no peer.`,
  };
}

/** Every row of a file's list, each with an id no other row of the file shares; refused when the structure is broken. */
function rowsOf(list, what) {
  const seen = new Set();
  return list.map((row, i) => {
    if (!row || typeof row !== 'object' || typeof row.link_id !== 'string' || !row.link_id.trim()) throw new Error(`peer map: ${what} ${i} has no link_id`);
    if (row.link_id !== row.link_id.trim()) throw new Error(`peer map: ${what} ${i} has spaces around its link_id ${JSON.stringify(row.link_id)}`);
    // an invisible character would make two ids that read the same differ (task 1.7 review RA, KA-6)
    if (strippedOf(row.link_id) !== row.link_id) throw new Error(`peer map: ${what} ${i} has an invisible character in its link_id ${JSON.stringify(row.link_id)}`);
    if (seen.has(row.link_id.toLowerCase())) throw new Error(`peer map: two ${what}s share the link_id ${row.link_id}`);
    seen.add(row.link_id.toLowerCase());
    return row;
  });
}

/**
 * The connections file's links and its own dates, from its parsed contents: { meta, links }. Pure, apart from the form's
 * name data that namesStockOf reads. Refuses only a file whose structure is broken.
 */
export function connectionsMapOf(source, { id = 'connections' } = {}) {
  if (!source || typeof source !== 'object' || !Array.isArray(source.connections)) throw new Error('peer map: the file has no list of connections');
  const links = rowsOf(source.connections, 'connection').map((row) => connectionOf(row, id));
  return { meta: { revision: idOf(source.revision), revisedOn: idOf(source.revised_on), asOf: idOf(source.as_of), counts: countsOf(links) }, links };
}

// ── a market-links file (task 1.7) ──────────────────────────────────────────

/** A listed company: a ticker (invisible characters stripped), never an ORG: id. */
const listedOf = (v) => {
  const t = wordOf(v);
  return t && !/^ORG:/i.test(t) ? t : null;
};

/** The row's figure, its known fields only (a field of the wrong type is null); null when there is none. */
function figureOf(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
  return {
    value: typeof f.value === 'number' && Number.isFinite(f.value) ? f.value : null,
    unit: idOf(f.unit),
    qualifier: idOf(f.qualifier),
    base: idOf(f.base),
    period: textOf(f.period),
    asWritten: textOf(f.as_written),
  };
}

/**
 * How an alias row names its customer: { namedAs } when the exact alias is approved, maps to the customer and is written
 * in the passage; { why } when it is not; undefined when the row is not an alias row.
 */
function aliasNamingOf(basis, customer, text, aliases) {
  if (!basis || !ALIAS_ROW.test(basis)) return undefined;
  const alias = ALIAS_OF.exec(basis)?.[1].trim() ?? '';
  const approved = alias ? aliases.find((a) => a.alias === alias) : null;
  if (!approved || approved.mapsTo !== customer) return { why: 'alias_not_approved' };
  if (!text.includes(alias)) return { why: 'alias_not_in_passage' };
  return { namedAs: alias };
}

/** One row of a market-links file, kept and marked. */
function marketLinkOf(row, source, aliases) {
  const seller = listedOf(row.ticker);
  const customer = listedOf(row.other_company_ticker);
  const otherTicker = wordOf(row.other_company_ticker);
  const otherName = textOf(row.other_company);
  const absent = (v) => v === undefined || v === null;
  // a channel sign that is there but cannot be read (a customer_kind that is not text; skeptic flags that are not a list
  // of text) counts as a channel: the row fails closed, to the seller's side only (task 1.7 review, KA-2 and RA)
  const kindRead = absent(row.customer_kind) || typeof row.customer_kind === 'string';
  const flagsRead = absent(row.skeptic_flags) || (Array.isArray(row.skeptic_flags) && row.skeptic_flags.every((f) => typeof f === 'string'));
  const customerKind = wordOf(row.customer_kind);
  const skepticFlags = Array.isArray(row.skeptic_flags) ? row.skeptic_flags.map(wordOf).filter(Boolean) : [];
  const figure = figureOf(row.figure);
  // a ticker_basis that is there but is not text may name an alias that cannot be read: it fails closed, never the strict test
  const basisRead = absent(row.ticker_basis) || typeof row.ticker_basis === 'string';
  const tickerBasis = wordOf(row.ticker_basis);
  const quoteStatus = textOf(row.quote_status);
  const text = textOf(row.source_passage);
  const quote = quoteStatus === EXACT && text ? { passage: SOURCE_PASSAGE, quote: text, url: idOf(row.source_url), publishedDate: dayOf(row.first_public_date), quoteStatus } : null;
  const sellerSideOnly = !kindRead || !flagsRead || CHANNEL_KINDS.some((k) => isWord(customerKind, k)) || skepticFlags.some((f) => isWord(f, CHANNEL_FLAG));
  const base = {
    linkId: row.link_id,
    source,
    company: { ticker: wordOf(row.ticker), name: textOf(row.company_name) },
    other: otherTicker || otherName ? { ticker: otherTicker, name: otherName } : null,
    payee: wordOf(row.payee),
    payer: wordOf(row.payer),
    linkType: idOf(row.link_type),
    customerNamed: typeof row.customer_named === 'boolean' ? row.customer_named : null,
    customerKind,
    skepticFlags,
    sellerSideOnly,
    figure,
    tickerBasis,
    partOf: idOf(row.part_of),
    expiresOn: isCalendarDay(row.expires_on) ? row.expires_on : null,
    quote,
  };
  const noPair = (why) => ({ ...base, link: null, twoEnded: Boolean(seller && customer), pair: false, why, named: null, whenChosen: null, relationWhy: null });
  if (base.linkType !== MAJOR_CUSTOMER) return noPair('not_major_customer');
  if (!seller || !customer) return noPair('one_end');
  if (seller === customer) return noPair('same_company');
  if (base.payee !== seller || base.payer !== customer) return noPair('not_seller_and_customer');
  if (!quote) return noPair('quote_not_exact');
  const viaAlias = basisRead ? aliasNamingOf(tickerBasis, customer, text, aliases) : { why: 'alias_not_approved' };
  if (viaAlias?.why) return noPair(viaAlias.why);
  if (!viaAlias && !namesStockOf(text, { symbol: customer, name: displayNameOf(customer) })) return noPair('other_not_named');
  const namedAs = viaAlias ? viaAlias.namedAs : null;
  return {
    ...base,
    link: customerSentenceOf({ figure, namedAs }, { seller: displayNameOf(seller), customer: displayNameOf(customer) }),
    twoEnded: true,
    pair: true,
    why: null,
    named: { ...quote, namedAs },
    whenChosen: { [seller]: 'customer', [customer]: sellerSideOnly ? null : 'supplier' },
    relationWhy: !sellerSideOnly ? null
      : !flagsRead ? 'Its skeptic flags cannot be read, so it makes a peer from the seller\'s side only.'
        : !kindRead ? 'Its customer kind cannot be read, so it makes a peer from the seller\'s side only.'
          : 'It names a channel the seller sells through, not an end buyer, so it makes a peer from the seller\'s side only.',
  };
}

/**
 * A market-links file's links and its own dates, from its parsed contents: { meta, links }. `aliases`: the approved
 * alias file, read (aliasesOf). Refuses only a file whose structure is broken: no list of rows, a row with no id, two
 * rows with one id, or a `schema` that is not this kind.
 */
export function marketLinksMapOf(source, { id = 'kb-major-customers', aliases = [] } = {}) {
  if (!source || typeof source !== 'object' || !Array.isArray(source.rows)) throw new Error(`peer map: ${id} has no list of rows`);
  if (source.schema !== MARKET_LINKS) throw new Error(`peer map: ${id} has the schema ${JSON.stringify(source.schema ?? null)}, not ${MARKET_LINKS}`);
  const links = rowsOf(source.rows, `${id} row`).map((row) => marketLinkOf(row, id, aliases));
  return { meta: { schema: MARKET_LINKS, revision: idOf(source.revision), asOf: idOf(source.as_of), gateVersion: idOf(source.gate_version), counts: countsOf(links) }, links };
}

// ── the approved alias file ─────────────────────────────────────────────────

/** A CSV text's records (RFC 4180: commas, double-quoted fields with "" inside, LF or CRLF); refused when a quote is broken. */
function csvRecordsOf(text) {
  const records = [];
  let record = [];
  let field = '';
  let quoted = false;
  let wasQuoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 1; } else if (c === '"') quoted = false; else field += c;
    } else if (c === '"') {
      if (field || wasQuoted) throw new Error(`peer map: ${ALIASES.file} has a quote mark inside a field`);
      quoted = true;
      wasQuoted = true;
    } else if (c === ',') { record.push(field); field = ''; wasQuoted = false; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
      wasQuoted = false;
    } else {
      if (wasQuoted) throw new Error(`peer map: ${ALIASES.file} has text after a quoted field`);
      field += c;
    }
  }
  if (quoted) throw new Error(`peer map: ${ALIASES.file} has a quoted field that is never closed`);
  if (field || wasQuoted || record.length) { record.push(field); records.push(record); }
  return records.filter((r) => !(r.length === 1 && r[0] === ''));
}

/**
 * The approved aliases, from the alias file's text: [{ alias, mapsTo }], in the file's order. Columns are read by their
 * header (`alias`, `maps_to`, without case; any other column is ignored). Each field is read with invisible characters
 * (a byte-order mark among them) stripped and spaces around it trimmed; a record of blank fields is skipped. Refused when
 * broken: no such header, a row with another number of fields, an empty alias or target, or one alias approved for two
 * targets.
 */
export function aliasesOf(text) {
  // a byte-order mark and invisible characters are not part of any field; spaces around a field are not either, and a
  // record of blank fields is skipped like an empty line
  const cell = (s) => strippedOf(s).trim();
  const [header, ...rows] = csvRecordsOf(strippedOf(String(text ?? ''))).map((r) => r.map(cell)).filter((r) => r.some(Boolean));
  const names = (header ?? []).map((h) => h.toLowerCase());
  const at = (name) => names.indexOf(name);
  if (at('alias') < 0 || at('maps_to') < 0) throw new Error(`peer map: ${ALIASES.file} has no alias and maps_to columns`);
  const out = [];
  rows.forEach((r, i) => {
    if (r.length !== header.length) throw new Error(`peer map: ${ALIASES.file} row ${i + 1} has ${r.length} fields, not ${header.length}`);
    const alias = r[at('alias')];
    const mapsTo = r[at('maps_to')];
    if (!alias || !mapsTo) throw new Error(`peer map: ${ALIASES.file} row ${i + 1} has an empty alias or target`);
    const held = out.find((a) => a.alias === alias);
    if (held && held.mapsTo !== mapsTo) throw new Error(`peer map: ${ALIASES.file} approves "${alias}" for both ${held.mapsTo} and ${mapsTo}`);
    if (!held) out.push({ alias, mapsTo });
  });
  return out;
}

// ── the map ─────────────────────────────────────────────────────────────────

/**
 * The counts of a list of links. A pair is two listed companies, however many links give it; `pairsWithRelation`: a
 * pair with a relation from at least one side; `pairsWithRelationEachSide`: from both sides.
 */
function countsOf(links) {
  const pairRows = links.filter((l) => l.pair);
  const pairKey = (l) => [l.company.ticker, l.other.ticker].sort().join('|');
  const sides = new Map();
  for (const l of pairRows) {
    const held = sides.get(pairKey(l)) ?? new Set();
    for (const [t, rel] of Object.entries(l.whenChosen)) if (rel !== null) held.add(t);
    sides.set(pairKey(l), held);
  }
  return {
    links: links.length,
    twoEnded: links.filter((l) => l.twoEnded).length,
    pairRows: pairRows.length,
    pairs: sides.size,
    pairsWithRelation: [...sides.values()].filter((s) => s.size >= 1).length,
    pairsWithRelationEachSide: [...sides.values()].filter((s) => s.size === 2).length,
  };
}

const READERS = Object.freeze({ [CONNECTIONS]: connectionsMapOf, [MARKET_LINKS]: marketLinksMapOf });

/**
 * The map from every source's parsed contents, in the list's order: { meta, links }. `sources`: [{ id, file, sha256,
 * reader, json }]; `aliases`: the approved aliases (aliasesOf). Refuses a source of no known kind, and two sources that
 * share a link_id.
 */
export function peerMapOf(sources, { aliases = [] } = {}) {
  const owner = new Map();
  const parts = sources.map((s) => {
    const read = Object.hasOwn(READERS, s.reader) ? READERS[s.reader] : null;
    if (!read) throw new Error(`peer map: ${s.id} is of no known kind (${s.reader})`);
    const part = read(s.json, { id: s.id, aliases });
    for (const l of part.links) {
      if (owner.has(l.linkId.toLowerCase())) throw new Error(`peer map: ${owner.get(l.linkId.toLowerCase())} and ${s.id} share the link_id ${l.linkId}`);
      owner.set(l.linkId.toLowerCase(), s.id);
    }
    return { s, part };
  });
  const links = parts.flatMap((p) => p.part.links);
  return {
    meta: {
      sources: parts.map(({ s, part }) => ({ id: s.id, file: s.file, sha256: s.sha256, reader: s.reader, quoteWord: QUOTE_WORDS[s.reader], ...part.meta })),
      aliases: { file: ALIASES.file, sha256: ALIASES.sha256, approved: aliases.length },
      counts: countsOf(links),
    },
    links,
  };
}

/** Whitespace a reader cannot see in a string literal, written as an escape (the value is unchanged). */
const visible = (json) => json.replace(/[\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/g, (c) => `\\u${c.codePointAt(0).toString(16).padStart(4, '0')}`);

/** The module's text: the canonical form, LF, one trailing line feed. */
export function renderPeerMapModule({ meta, links }) {
  const c = meta.counts;
  const dates = (s) => [s.schema ? `schema ${s.schema}` : null, `revision ${s.revision}`, s.revisedOn ? `revised ${s.revisedOn}` : null, `as of ${s.asOf}`].filter(Boolean).join(', ');
  return [
    '// api/_utils/sharedResearch/peerMapData.js',
    '//',
    '// GENERATED: generated by scripts/peer-map/build-peer-map.mjs; do not edit by hand.',
    '//',
    '// The peer map (beta tasks 1.4 and 1.7): every link of every source, kept and marked with its source. A pair is two',
    '// listed companies a passage checked character for character names (stored with its address, public date and its',
    '// own file\'s quote_status); `whenChosen` gives, for each end chosen, the other\'s relation to it, or null when the',
    '// link decides none from that side. Read only through peerMap.js.',
    '//',
    ...meta.sources.flatMap((s) => [`// Source ${s.id}: ${s.file}`, `//   SHA-256 ${s.sha256}; ${dates(s)}; links: ${s.counts.links}, pairs: ${s.counts.pairs}`]),
    `// Aliases: ${meta.aliases.file}`,
    `//   SHA-256 ${meta.aliases.sha256}; approved: ${meta.aliases.approved}`,
    `// Links: ${c.links}; with a listed company at both ends: ${c.twoEnded}; pair rows: ${c.pairRows}; pairs: ${c.pairs}; pairs with a relation: ${c.pairsWithRelation}, from each side: ${c.pairsWithRelationEachSide}`,
    '',
    'const deepFrozen = (v) => {',
    '  if (v && typeof v === \'object\') { for (const k of Object.keys(v)) deepFrozen(v[k]); Object.freeze(v); }',
    '  return v;',
    '};',
    '',
    `export const PEER_MAP_META = deepFrozen(${visible(JSON.stringify(meta, null, 2))});`,
    '',
    `export const PEER_MAP_LINKS = deepFrozen(${visible(JSON.stringify(links, null, 2))});`,
    '',
  ].join('\n');
}

/** A pinned file's bytes, refused unless its SHA-256 is the pinned one. */
function pinnedBytesOf(read, file, sha256) {
  const bytes = read(path.join(REPO, file));
  const sha = shaOf(bytes);
  if (sha !== sha256) throw new Error(`peer map: ${file} has SHA-256 ${sha}, not the pinned ${sha256}`);
  return Buffer.from(bytes).toString('utf8');
}

/** Every source, read and parsed, each refused unless its SHA-256 is the pinned one; and the approved aliases, the same. */
export function readSources(read = (p) => readFileSync(p)) {
  const sources = SOURCES.map((s) => {
    const text = pinnedBytesOf(read, s.file, s.sha256);
    let json;
    try { json = JSON.parse(text); } catch (err) { throw new Error(`peer map: ${s.file} is not JSON (${err.message})`); }
    return { ...s, json };
  });
  return { sources, aliases: aliasesOf(pinnedBytesOf(read, ALIASES.file, ALIASES.sha256)) };
}

/** The module text this script writes, from the pinned sources. */
export const buildPeerMapModule = (read) => {
  const { sources, aliases } = readSources(read);
  return renderPeerMapModule(peerMapOf(sources, { aliases }));
};

const DISK = Object.freeze({
  read: (file) => readFileSync(file),
  write: (file, text) => writeFileSync(file, text, 'utf8'),
  log: (line) => console.log(line),
  error: (line) => console.error(line),
});

/**
 * Run the command: `--check` (0 when the module on disk is what this script writes, 1 otherwise) or `--write` (0).
 * Anything else: the usage line, and 2. A file whose hash is not the pinned one: 1, and nothing written.
 */
export function main(argv, io = DISK) {
  if (argv.length !== 1 || (argv[0] !== '--check' && argv[0] !== '--write')) { io.error(USAGE); return 2; }
  let text;
  try {
    text = buildPeerMapModule(io.read);
  } catch (err) {
    io.error(String(err?.message ?? err));
    return 1;
  }
  const target = path.join(REPO, MODULE_FILE);
  if (argv[0] === '--write') {
    io.write(target, text);
    io.log(`Wrote ${MODULE_FILE}.`);
    return 0;
  }
  let bytes = null;
  try { bytes = io.read(target); } catch { bytes = null; }
  if (bytes === null || !Buffer.from(text, 'utf8').equals(Buffer.from(bytes))) {
    io.error(`${MODULE_FILE} differs from what the script writes: run --write`);
    return 1;
  }
  io.log(`${MODULE_FILE} matches.`);
  return 0;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  process.exitCode = main(process.argv.slice(2));
}
