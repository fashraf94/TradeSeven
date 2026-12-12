// scripts/peer-map/build-peer-map.mjs
//
// THE PEER MAP, first version (beta task 1.4, the build prompt of 12 Dec 2026) — ITS GENERATOR. It reads the hand-checked
// connections file committed beside it (pinned by SHA-256 below) and writes api/_utils/sharedResearch/peerMapData.js:
// every link of the file, kept and marked, and for each link with a listed company at both ends the passage that names
// the other company and the relation from each side (or none). Or it checks the module on disk against what it would
// write.
//
//   node scripts/peer-map/build-peer-map.mjs --check    compare; exit 1 on any difference
//   node scripts/peer-map/build-peer-map.mjs --write    write the module
//
// Any other argument prints the usage line and stops. No network, no model, no clock: the module carries the file's own
// dates (revision, revised_on, as_of), never the day it was built, so a rebuild is byte for byte the same.
//
// HOW THE FILE IS READ (rule 6: strictly and forgivingly).
//   - A quote comes only from `source_passage` and the `evidence` passages, never from `supporting_claims`.
//   - A passage counts only when its own `quote_status` is `exact_quote_verified`; no other passage is ever stored.
//   - A field this script does not know is ignored, never a reason to refuse the file. A file whose structure is broken
//     (no list of connections, a link with no id, two links with one id) is refused: nothing could be kept and marked.
//   - Invisible format characters (Unicode Cf: U+200B and the like) are stripped from every text kept, before the name
//     test and before display. Nothing else changes: U+00A0, line breaks and quote marks stay as the file has them.
//
// A PAIR. Both ends are listed companies (bare tickers: the file's id rule), and a counting passage names the OTHER
// company by the form's own strict name test (form.js namesStockOf, with displayNameOf's name for it): source_passage
// first, then the evidence passages in file order. The first that names it is stored, with its own address, public date
// and quote_status. The founder's ruling of 12 Dec 2026 (decision 2): when the listed name fails, the same test is tried
// with a name the company was listed under before (FORMER_NAMES, here only), and the link is marked with the name that
// matched (`namedAs`). The shared name lists (everydayNames.js) are not touched: the form's live checks read them.
//
// THE RELATION, from each side: the peer's relation to the chosen stock (formPrompt.js: each peer "a supplier, customer or
// competitor of the chosen stock"), decided by the two roles alone (RELATION_BY_ROLES). Any other pair of roles decides
// none, and the link makes no peer: two suppliers, a context partner (the file: it "implies no sale"), and — the founder's
// ruling of 12 Dec 2026, decision 1 — an operator, which the file does not show as a buyer.
//
// A LINK THAT IS NOT A PAIR is kept, with `why`: one_end (no listed company at one end: an ORG: id or none), id_not_ticker
// (a listed end whose id is not its bare ticker), same_company, named_unverified (the other company is named only in a
// passage whose quote is not verified: that passage is never stored), other_not_named (no passage names the other).
// A one-ended link whose other end is a listed company (its id its bare ticker) keeps the passage that names it too
// (`named`), by the same test, and still makes no pair; one whose other end is an ORG: id keeps none, because no helper
// of the form's names a company off every list; one with no other company has none to name.
//
// Names come only through the form's helpers (displayNameOf, namesStockOf); this file imports no list of its own.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { displayNameOf, isCalendarDay, namesStockOf } from '../../api/_utils/sharedResearch/form.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');

/** The source, committed beside this script, and its SHA-256 (the founder's attachment of 12 Dec 2026). */
export const SOURCE_FILE = 'scripts/peer-map/connections_rev1.1_DEC10_2026.json';
export const SOURCE_SHA256 = '67dbca5b8ea6f97c364fac062e7e747f4322be60d02b2edbb9aafd509967b98f';
/** The module it writes. */
export const MODULE_FILE = 'api/_utils/sharedResearch/peerMapData.js';
export const USAGE = 'Usage: node scripts/peer-map/build-peer-map.mjs --check | --write';

/** The one quote_status that lets a passage count, and be shown. */
export const VERIFIED = 'exact_quote_verified';
/** The name `source_passage` is stored under (an evidence passage is stored under its own passage_id). */
export const SOURCE_PASSAGE = 'source_passage';
/** Names a company was listed under before, tried when its listed name fails (decision 2 of 12 Dec 2026). */
export const FORMER_NAMES = Object.freeze({
  // McCormick's 10-K names its customer as "Wal-Mart Stores, Inc.", Walmart's name before its 2018 rename
  WMT: Object.freeze(['Wal-Mart Stores, Inc.']),
});
/**
 * The two roles of a link, as `role>other_role` → [the other company's relation when the link's company is chosen, the
 * link's company's relation when the other is chosen]. supplier>buyer is the pair the file's two-ended rows use (Phase
 * 0's table, ruled 12 Dec 2026); buyer>supplier is the same link written from its other end; competitor>competitor gives
 * each the form's third relation (no row of rev 1.1 has it). No other pair of roles decides a relation: two suppliers,
 * a context partner, and an operator (decision 1).
 */
export const RELATION_BY_ROLES = Object.freeze({
  'supplier>buyer': Object.freeze(['customer', 'supplier']),
  'buyer>supplier': Object.freeze(['supplier', 'customer']),
  'competitor>competitor': Object.freeze(['competitor', 'competitor']),
});

/** Every invisible format character (Unicode Cf) removed; nothing else changed. */
export const strippedOf = (s) => (typeof s === 'string' ? s.replace(/\p{Cf}/gu, '') : null);
const textOf = (v) => (typeof v === 'string' ? strippedOf(v) : null);
const idOf = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const shaOf = (text) => createHash('sha256').update(text).digest('hex');

/** A link's passages in the order they are tried: source_passage, then the evidence passages in file order. */
function passagesOf(row) {
  const out = [{ passage: SOURCE_PASSAGE, text: textOf(row.source_passage), url: idOf(row.source_url), publishedDate: idOf(row.first_public_date), quoteStatus: idOf(row.quote_status) }];
  for (const e of Array.isArray(row.evidence) ? row.evidence : []) {
    if (!e || typeof e !== 'object') continue;
    out.push({ passage: idOf(e.passage_id), text: textOf(e.passage), url: idOf(e.source_url), publishedDate: idOf(e.source_public_date), quoteStatus: idOf(e.quote_status) });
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

/** One link of the file, kept and marked. */
function linkOf(row) {
  const ticker = idOf(row.ticker);
  const otherTicker = idOf(row.other_company_ticker);
  const company = { id: idOf(row.company_id), ticker };
  const otherId = idOf(row.other_company_id);
  const other = otherId || otherTicker ? { id: otherId, ticker: otherTicker } : null;
  const role = idOf(row.role);
  const otherRole = idOf(row.other_role);
  const base = {
    linkId: row.link_id,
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

/**
 * The map from the file's parsed contents: { meta, links }. Pure, apart from the form's name data that namesStockOf reads.
 * Refuses only a file whose structure is broken.
 */
export function peerMapOf(source) {
  if (!source || typeof source !== 'object' || !Array.isArray(source.connections)) throw new Error('peer map: the file has no list of connections');
  const seen = new Set();
  const links = source.connections.map((row, i) => {
    if (!row || typeof row !== 'object' || typeof row.link_id !== 'string' || !row.link_id.trim()) throw new Error(`peer map: connection ${i} has no link_id`);
    if (seen.has(row.link_id)) throw new Error(`peer map: two connections share the link_id ${row.link_id}`);
    seen.add(row.link_id);
    return linkOf(row);
  });
  const pairRows = links.filter((l) => l.pair);
  const pairKey = (l) => [l.company.ticker, l.other.ticker].sort().join('|');
  const withRelation = pairRows.filter((l) => Object.values(l.whenChosen).some((r) => r !== null));
  return {
    meta: {
      revision: idOf(source.revision),
      revisedOn: idOf(source.revised_on),
      asOf: idOf(source.as_of),
      counts: {
        links: links.length,
        twoEnded: links.filter((l) => l.twoEnded).length,
        pairRows: pairRows.length,
        pairs: new Set(pairRows.map(pairKey)).size,
        pairsWithRelation: new Set(withRelation.map(pairKey)).size,
      },
    },
    links,
  };
}

/** Whitespace a reader cannot see in a string literal, written as an escape (the value is unchanged). */
const visible = (json) => json.replace(/[\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/g, (c) => `\\u${c.codePointAt(0).toString(16).padStart(4, '0')}`);

/** The module's text: the canonical form, LF, one trailing line feed. */
export function renderPeerMapModule({ meta, links }, { sourceSha256 = SOURCE_SHA256 } = {}) {
  const c = meta.counts;
  return [
    '// api/_utils/sharedResearch/peerMapData.js',
    '//',
    '// GENERATED: generated by scripts/peer-map/build-peer-map.mjs; do not edit by hand.',
    '//',
    '// The peer map, first version (beta task 1.4): every link of the hand-checked connections file, kept and marked. A link',
    '// with a listed company at both ends is a pair when a verified passage names the other company (the passage is stored,',
    '// with its address, public date and quote_status); `whenChosen` gives, for each end chosen, the other\'s relation to it,',
    '// or null when the roles decide none. Read only through peerMap.js.',
    '//',
    `// Source: ${SOURCE_FILE}`,
    `// SHA-256: ${sourceSha256}`,
    `// Revision ${meta.revision}, revised ${meta.revisedOn}, as of ${meta.asOf}`,
    `// Links: ${c.links}; with a listed company at both ends: ${c.twoEnded}; pair rows: ${c.pairRows}; pairs: ${c.pairs}; pairs with a relation: ${c.pairsWithRelation}`,
    '',
    'const deepFrozen = (v) => {',
    '  if (v && typeof v === \'object\') { for (const k of Object.keys(v)) deepFrozen(v[k]); Object.freeze(v); }',
    '  return v;',
    '};',
    '',
    `export const PEER_MAP_META = deepFrozen(${visible(JSON.stringify({ sourceFile: SOURCE_FILE, sourceSha256, ...meta }, null, 2))});`,
    '',
    `export const PEER_MAP_LINKS = deepFrozen(${visible(JSON.stringify(links, null, 2))});`,
    '',
  ].join('\n');
}

/** The source's text, refused unless its SHA-256 is the pinned one. */
export function readSource(read = (p) => readFileSync(p)) {
  const bytes = read(path.join(REPO, SOURCE_FILE));
  const sha = shaOf(bytes);
  if (sha !== SOURCE_SHA256) throw new Error(`peer map: ${SOURCE_FILE} has SHA-256 ${sha}, not the pinned ${SOURCE_SHA256}`);
  return Buffer.from(bytes).toString('utf8');
}

/** The module text this script writes, from the pinned source. */
export const buildPeerMapModule = (read) => renderPeerMapModule(peerMapOf(JSON.parse(readSource(read))));

const DISK = Object.freeze({
  read: (file) => readFileSync(file),
  write: (file, text) => writeFileSync(file, text, 'utf8'),
  log: (line) => console.log(line),
  error: (line) => console.error(line),
});

/**
 * Run the command: `--check` (0 when the module on disk is what this script writes, 1 otherwise) or `--write` (0).
 * Anything else: the usage line, and 2. A source whose hash is not the pinned one: 1, and nothing written.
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
