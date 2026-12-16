// scripts/peer-map/build-peer-map.test.js
//
// The peer map — THE RECORD AND ITS BUILD.
//
// Beta task 1.4 (build prompt §3.1, §3.4), for the connections file: the build is repeatable and pinned by hash; all 39
// links are kept and marked; the nine links with a listed company at both ends give the accepted pairs and relations (the
// founder's rulings of 12 Dec 2026: an operator row makes no peer; the former name "Wal-Mart Stores, Inc." in the build
// script only); a passage that does not name the other company makes no pair; a passage that is not exact_quote_verified
// is never stored, and supporting_claims are never read; unknown fields are ignored; invisible format characters are
// stripped and nothing else changes.
//
// Beta task 1.7 (build prompt §3.1, §3.4), for the Knowledge Base's customer links and the approved alias file: every
// file pinned by its own hash, each refused alone; the two sources in one record, in the build's order, each link marked
// with its source, a link id shared by two sources refused; all 38 rows kept and marked; each of the 14 pair rows gives
// the accepted pair, relations and sentence (the founder's answers of 13 Dec 2026: 5a the words, 5b the listed names in
// the record, 5c "named in the filing as" on all four alias rows); a quote not `exact` never stored, and the first file's
// word never accepted for this one's; an alias row named only through its approved alias (rule 7); a channel row a peer
// from the seller's side only, either sign; the unnamed and government rows make no peer; unknown fields ignored.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import {
  SOURCES, ALIASES, MODULE_FILE, USAGE, VERIFIED, EXACT, FORMER_NAMES, RELATION_BY_ROLES, CHANNEL_KINDS, CHANNEL_FLAG, connectionsMapOf, marketLinksMapOf,
  aliasesOf, peerMapOf, renderPeerMapModule, buildPeerMapModule, readSources, strippedOf, main,
} from './build-peer-map.mjs';
import { PEER_MAP_META, PEER_MAP_LINKS } from '../../api/_utils/sharedResearch/peerMapData.js';
import { displayNameOf, namesStockOf } from '../../api/_utils/sharedResearch/form.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [CONN, KB] = SOURCES;
const bytesOf = (file) => readFileSync(path.join(REPO, file));
const source = () => JSON.parse(bytesOf(CONN.file).toString('utf8'));
const kbSource = () => JSON.parse(bytesOf(KB.file).toString('utf8'));
const APPROVED = aliasesOf(bytesOf(ALIASES.file).toString('utf8'));
const kbMapOf = (src, aliases = APPROVED) => marketLinksMapOf(src, { id: KB.id, aliases });
const linkById = (links, id) => links.find((l) => l.linkId === id);
const rowById = (src, id) => src.connections.find((r) => r.link_id === id);
const kbRow = (src, id) => src.rows.find((r) => r.link_id === id);
const CONN_LINKS = PEER_MAP_LINKS.filter((l) => l.source === CONN.id);
const KB_LINKS = PEER_MAP_LINKS.filter((l) => l.source === KB.id);
const ZWSP = String.fromCodePoint(0x200b);
const NBSP = String.fromCodePoint(0xa0);
const silentIo = (over = {}) => {
  const log = [];
  return { log, io: { read: (f) => readFileSync(f), write: () => { throw new Error('test: nothing may be written'); }, log: (l) => log.push(l), error: (l) => log.push(`E:${l}`), ...over } };
};

describe('the build: repeatable, every file pinned by its own hash', () => {
  it.each([
    [CONN.file, CONN.sha256, 173318],
    [KB.file, KB.sha256, 56526],
    [ALIASES.file, ALIASES.sha256, 222],
  ])('%s is the founder\'s file, byte for byte', (file, sha, size) => {
    const bytes = bytesOf(file);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(sha);
    expect(bytes.length).toBe(size);
  });
  it('the pins are the founder\'s: the connections file of 14 Dec (revision 1.3), the customer links and the aliases of 13 Dec; the record names each', () => {
    expect(SOURCES.map((s) => [s.id, s.file, s.sha256, s.reader])).toEqual([
      ['connections', 'scripts/peer-map/connections_rev1.3_2026-12-14.json', '185687c7807b8e587c47cb6bb9ce111f5f0f231bdd69c64077af50bdf5530e85', 'connections'],
      ['kb-major-customers', 'scripts/peer-map/major_customers_25_audited_rev1.1.json', 'd06ce0e2ae3c1b90eef6efdf7b0e0fa3a1dfc2a8e46b4065c0e722f0baaea689', 'fantasytrades.market-links/0.1'],
    ]);
    expect(ALIASES).toEqual({ file: 'scripts/peer-map/aliases_approved_2026-12-12.csv', sha256: '6ec5afb13a38acc1f5f3b64e0def98e327dc53a813fae543ef13fda67b4ed4dc' });
    expect(PEER_MAP_META.sources.map((s) => [s.id, s.file, s.sha256, s.reader, s.quoteWord])).toEqual(SOURCES.map((s, i) => [s.id, s.file, s.sha256, s.reader, ['exact_quote_verified', 'exact'][i]]));
    expect(PEER_MAP_META.aliases).toEqual({ ...ALIASES, approved: 5 });
  });
  it('two builds are the same bytes, and the committed module is what the script writes (--check)', () => {
    const a = buildPeerMapModule();
    expect(buildPeerMapModule()).toBe(a);
    expect(Buffer.from(a, 'utf8').equals(bytesOf(MODULE_FILE))).toBe(true);
    const { io, log } = silentIo();
    expect(main(['--check'], io)).toBe(0);
    expect(log).toEqual([`${MODULE_FILE} matches.`]);
  });
  it.each([[CONN.file, CONN.sha256], [KB.file, KB.sha256], [ALIASES.file, ALIASES.sha256]])('%s alone with another hash: refused, exit 1, nothing written, that file and its pin named', (file, sha) => {
    const { io, log } = silentIo({ read: (f) => (path.resolve(f) === path.resolve(path.join(REPO, file)) ? Buffer.concat([readFileSync(f), Buffer.from(' ')]) : readFileSync(f)) });
    expect(main(['--write'], io)).toBe(1);
    expect(main(['--check'], io)).toBe(1);
    expect(log).toHaveLength(2);
    expect(log.every((l) => l.startsWith(`E:peer map: ${file} has SHA-256 `) && l.endsWith(`not the pinned ${sha}`))).toBe(true);
  });
  it('a module that differs by one byte fails --check', () => {
    const { io, log } = silentIo({ read: (f) => (f.endsWith('peerMapData.js') ? Buffer.concat([readFileSync(f), Buffer.from('\n')]) : readFileSync(f)) });
    expect(main(['--check'], io)).toBe(1);
    expect(log).toEqual([`E:${MODULE_FILE} differs from what the script writes: run --write`]);
  });
  it.each([[[]], [['--both']], [['--check', '--write']]])('%j: the usage line, exit 2', (argv) => {
    const { io, log } = silentIo();
    expect(main(argv, io)).toBe(2);
    expect(log).toEqual([`E:${USAGE}`]);
  });
  it('the module carries each file\'s own dates, never the day it was built', () => {
    expect(PEER_MAP_META.sources[0]).toMatchObject({ revision: '1.3', revisedOn: '2026-12-14', asOf: '2026-11-20' });
    expect(PEER_MAP_META.sources[1]).toMatchObject({ schema: 'fantasytrades.market-links/0.1', revision: '1.1', asOf: '2026-12-11', gateVersion: 'kb-gate/5 (2026-12-12)' });
    expect(readFileSync(path.join(REPO, MODULE_FILE), 'utf8')).not.toMatch(/Generated:|20\d\d-\d\d-\d\dT/);
  });
  it('the record\'s counts: 77 links, 21 pairs, 17 with a relation, 11 from each side', () => {
    expect(PEER_MAP_META.counts).toEqual({ links: 77, twoEnded: 23, pairRows: 23, pairs: 21, pairsWithRelation: 17, pairsWithRelationEachSide: 11 });
    expect(PEER_MAP_META.sources.map((s) => s.counts)).toEqual([
      { links: 39, twoEnded: 9, pairRows: 9, pairs: 8, pairsWithRelation: 4, pairsWithRelationEachSide: 4 },
      { links: 38, twoEnded: 14, pairRows: 14, pairs: 14, pairsWithRelation: 14, pairsWithRelationEachSide: 8 },
    ]);
  });
});

describe('two sources in one record', () => {
  it('every link of every source, in the build\'s order (the connections file first) and each file\'s own order, each marked with its source', () => {
    expect(PEER_MAP_LINKS.map((l) => l.linkId)).toEqual([...source().connections.map((r) => r.link_id), ...kbSource().rows.map((r) => r.link_id)]);
    expect(PEER_MAP_LINKS.map((l) => l.source)).toEqual([...Array(39).fill('connections'), ...Array(38).fill('kb-major-customers')]);
  });
  it('a link id two sources share is refused, naming both: a newer file kept beside the one it replaces stops the build', () => {
    const { sources, aliases } = readSources();
    const twice = [...sources, { ...sources[1], id: 'kb-major-customers-again' }];
    expect(() => peerMapOf(twice, { aliases })).toThrow(`peer map: kb-major-customers and kb-major-customers-again share the link_id ${kbSource().rows[0].link_id}`);
    const kb = { ...sources[1], json: { ...sources[1].json, rows: [{ ...sources[1].json.rows[0], link_id: source().connections[0].link_id }] } };
    expect(() => peerMapOf([sources[0], kb], { aliases })).toThrow(`peer map: connections and kb-major-customers share the link_id ${source().connections[0].link_id}`);
  });
  it('a source of no known kind is refused', () => {
    const { sources, aliases } = readSources();
    expect(() => peerMapOf([{ ...sources[0], reader: 'toString' }], { aliases })).toThrow('peer map: connections is of no known kind (toString)');
    expect(() => peerMapOf([{ ...sources[1], reader: 'fantasytrades.market-links/0.2' }], { aliases })).toThrow('is of no known kind');
  });
  it('another file of a kind already read is one more line in the list: its links join the record, marked with its own id', () => {
    const { sources, aliases } = readSources();
    const json = { ...sources[1].json, rows: sources[1].json.rows.map((r) => ({ ...r, link_id: `${r.link_id}#b` })) };
    const map = peerMapOf([...sources, { ...sources[1], id: 'kb-batch-b', json }], { aliases });
    expect(map.links).toHaveLength(77 + 38);
    expect(map.links.slice(77).every((l) => l.source === 'kb-batch-b')).toBe(true);
    expect(map.meta.sources.map((s) => s.id)).toEqual(['connections', 'kb-major-customers', 'kb-batch-b']);
  });
});

// ── the connections file (task 1.4) ─────────────────────────────────────────

describe('all 39 links of the connections file, kept and marked', () => {
  it('every link of the file, in its order, each marked', () => {
    const src = source();
    expect(CONN_LINKS.map((l) => l.linkId)).toEqual(src.connections.map((r) => r.link_id));
    const why = {};
    for (const l of CONN_LINKS) why[l.why ?? 'pair'] = (why[l.why ?? 'pair'] ?? 0) + 1;
    expect(why).toEqual({ one_end: 30, pair: 9 });
  });
  it('a link with an ORG: end or none keeps both ends as the file gives them, and makes no pair', () => {
    const src = source();
    for (const l of CONN_LINKS.filter((x) => x.why === 'one_end')) {
      const row = rowById(src, l.linkId);
      expect(l.company).toEqual({ id: row.company_id, ticker: row.ticker });
      expect(l.other).toEqual(row.other_company_id || row.other_company_ticker ? { id: row.other_company_id || null, ticker: row.other_company_ticker || null } : null);
      expect(l).toMatchObject({ pair: false, whenChosen: null, role: row.role ?? null, otherRole: row.other_role ?? null, linkType: row.link_type, expiresOn: row.expires_on });
    }
  });
  it('a one-ended link keeps the passage that names its other end when that end is a listed company; an ORG: other end or none keeps none', () => {
    const named = CONN_LINKS.filter((x) => x.why === 'one_end' && x.named);
    expect(named.map((l) => [l.linkId, l.other.ticker, l.named.passage, l.named.publishedDate, l.named.quoteStatus])).toEqual([
      ['retail/ORG:TREEHOUSE/retail-ths-wmt', 'WMT', 'source_passage', '2025-02-14', VERIFIED],
    ]);
    expect(named[0].named.quote).toMatch(/our largest customer, Walmart Inc\. and its affiliates/);
    const orgOther = CONN_LINKS.filter((x) => x.why === 'one_end' && x.other && !x.other.ticker);
    expect(orgOther.map((l) => [l.other.id, l.named])).toEqual([['ORG:COOLIT', null], ['ORG:US-SIGNAL', null], ['ORG:AEP-OHIO', null], ['ORG:TREEHOUSE', null]]);
    expect(CONN_LINKS.filter((x) => x.why === 'one_end' && !x.other).every((l) => l.named === null)).toBe(true);
    // the reader still never returns it: it is not a pair
    expect(CONN_LINKS.filter((x) => x.named && !x.pair)).toHaveLength(1);
  });
  it('a one-ended link whose listed other end no verified passage names keeps none', () => {
    const src = source();
    const row = rowById(src, 'retail/ORG:TREEHOUSE/retail-ths-wmt');
    row.source_passage = 'Our largest customer accounted for about 24% of net sales.';
    for (const e of row.evidence ?? []) e.passage = row.source_passage;
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'one_end', named: null });
  });
  it('the record is frozen', () => {
    expect(Object.isFrozen(PEER_MAP_LINKS)).toBe(true);
    expect(Object.isFrozen(PEER_MAP_LINKS[0].company)).toBe(true);
    expect(Object.isFrozen(PEER_MAP_META.counts)).toBe(true);
    expect(Object.isFrozen(PEER_MAP_META.sources[1])).toBe(true);
    expect(Object.isFrozen(KB_LINKS[0].skepticFlags)).toBe(true);
  });
});

describe('the nine links with a listed company at both ends (decisions 1 and 2 of 12 Dec 2026)', () => {
  // [link id, company, other, roles, link type, the passage that names the other, its date, namedAs, whenChosen]
  const NINE = [
    ['AI-INFRA/HPE/tomahawk-6-hpe-qfx5250-shipment', 'HPE', 'AVGO', 'supplier>supplier', 'design_win', 'asic', '2026-06-17', null, { HPE: null, AVGO: null }],
    ['ai-data-center-electricity/CEG/power-crane-ppa', 'CEG', 'MSFT', 'supplier>buyer', 'supply_contract', 'source_passage', '2024-09-20', null, { CEG: 'customer', MSFT: 'supplier' }],
    ['networking/GLW/glw-meta-supply-agreement', 'GLW', 'META', 'supplier>buyer', 'supply_contract', 'source_passage', '2026-01-27', null, { GLW: 'customer', META: 'supplier' }],
    ['networking/GLW/nvda-glw-optical-partnership', 'GLW', 'NVDA', 'supplier>context', 'commercial_partner', 'source_passage', '2026-05-06', null, { GLW: null, NVDA: null }],
    ['networking/AVGO/tomahawk-6-meta-icecube-design', 'AVGO', 'META', 'supplier>operator', 'design_win', 'source_passage', '2026-10-12', null, { AVGO: null, META: null }],
    ['networking/NVDA/tomahawk-6-meta-icecube-design', 'NVDA', 'META', 'supplier>operator', 'design_win', 'source_passage', '2026-10-12', null, { NVDA: null, META: null }],
    ['networking/META/tomahawk-6-meta-icecube-th6c-deployment', 'META', 'AVGO', 'operator>supplier', 'design_win', 'asic', '2026-11-11', null, { META: null, AVGO: null }],
    ['retail/GIS/retail-gis-wmt', 'GIS', 'WMT', 'supplier>buyer', 'major_customer', 'source_passage', '2026-07-01', null, { GIS: 'customer', WMT: 'supplier' }],
    ['retail/MKC/retail-mkc-wmt', 'MKC', 'WMT', 'supplier>buyer', 'major_customer', 'source_passage', '2026-01-22', 'Wal-Mart Stores, Inc.', { MKC: 'customer', WMT: 'supplier' }],
  ];
  it('exactly these nine', () => {
    expect(CONN_LINKS.filter((l) => l.twoEnded).map((l) => l.linkId)).toEqual(NINE.map((n) => n[0]));
  });
  it.each(NINE)('%s', (id, company, other, roles, linkType, passage, date, namedAs, whenChosen) => {
    const l = linkById(PEER_MAP_LINKS, id);
    const row = rowById(source(), id);
    expect(l).toMatchObject({ source: 'connections', company: { id: company, ticker: company }, other: { id: other, ticker: other }, linkType, pair: true, why: null, whenChosen });
    expect(`${l.role}>${l.otherRole}`).toBe(roles);
    expect(l.link).toBe(strippedOf(row.link));
    expect(l.expiresOn).toBe(row.expires_on);
    // the stored passage is the file's own, with its own address, date and status, and it names the other company
    const p = passage === 'source_passage'
      ? { text: row.source_passage, url: row.source_url, date: row.first_public_date, status: row.quote_status }
      : (({ passage: text, source_url: url, source_public_date: d, quote_status: status }) => ({ text, url, date: d, status }))(row.evidence.find((e) => e.passage_id === passage));
    expect(l.named).toEqual({ passage, quote: strippedOf(p.text), url: p.url, publishedDate: p.date, quoteStatus: VERIFIED, namedAs });
    expect(date).toBe(p.date);
    expect(namesStockOf(l.named.quote, { symbol: other, name: namedAs ?? displayNameOf(other) })).toBe(true);
    expect(l.relationWhy === null).toBe(Object.values(whenChosen).some((r) => r !== null));
  });
  it('the two Broadcom rows pass only on an evidence passage: their source_passage does not name Broadcom', () => {
    for (const id of NINE.filter((n) => n[5] !== 'source_passage').map((n) => n[0])) {
      expect(namesStockOf(strippedOf(rowById(source(), id).source_passage), { symbol: 'AVGO', name: displayNameOf('AVGO') })).toBe(false);
    }
  });
  it('the Wal-Mart former name: the listed name alone fails McCormick\'s quote; the former name finds it, and nothing where Walmart is not named', () => {
    const quote = rowById(source(), 'retail/MKC/retail-mkc-wmt').source_passage;
    expect(namesStockOf(quote, { symbol: 'WMT', name: displayNameOf('WMT') })).toBe(false);
    expect(FORMER_NAMES).toEqual({ WMT: ['Wal-Mart Stores, Inc.'] });
    expect(namesStockOf(quote, { symbol: 'WMT', name: 'Wal-Mart Stores, Inc.' })).toBe(true);
    expect(namesStockOf('Sales to one of our Consumer segment customers accounted for 12% of consolidated sales.', { symbol: 'WMT', name: 'Wal-Mart Stores, Inc.' })).toBe(false);
    // the former name is tried only for its own company: on another ticker the same words name nothing
    expect(namesStockOf(quote, { symbol: 'KR', name: displayNameOf('KR') })).toBe(false);
  });
  it('the roles decide a relation only for supplier and buyer (either way round) and for two competitors; an operator is not a buyer (decision 1)', () => {
    expect(Object.keys(RELATION_BY_ROLES)).toEqual(['supplier>buyer', 'buyer>supplier', 'competitor>competitor']);
    const src = source();
    const row = rowById(src, 'networking/AVGO/tomahawk-6-meta-icecube-design');
    row.other_role = 'buyer';
    expect(linkById(connectionsMapOf(src).links, row.link_id).whenChosen).toEqual({ AVGO: 'customer', META: 'supplier' });
    row.role = 'competitor';
    row.other_role = 'competitor';
    expect(linkById(connectionsMapOf(src).links, row.link_id).whenChosen).toEqual({ AVGO: 'competitor', META: 'competitor' });
  });
});

describe('reading the connections file strictly and forgivingly (rule 6)', () => {
  it('a row whose passages do not name the other company makes no pair', () => {
    const src = source();
    const row = rowById(src, 'retail/GIS/retail-gis-wmt');
    row.source_passage = 'Our largest customer accounted for about 21% of consolidated net sales.';
    for (const e of row.evidence) e.passage = 'Our largest customer accounted for about 21% of consolidated net sales.';
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'other_not_named', named: null, whenChosen: null });
  });
  // no_exact_quote: the word a row of revision 1.2 briefly carried (the build prompt of 14 Dec 2026, point 4)
  it.each([
    ['exact_quote_as_labeled_in_edition', 'paraphrase'],
    ['no_exact_quote', 'no_exact_quote'],
  ])('a passage that is not exact_quote_verified is never stored: the next verified one is, or none (source_passage %j, evidence %j)', (sourceWord, evidenceWord) => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    row.quote_status = sourceWord;
    const one = linkById(connectionsMapOf(src).links, row.link_id);
    expect(one.named.passage).toBe(row.evidence.find((e) => e.quote_status === VERIFIED && /Microsoft/.test(e.passage)).passage_id);
    expect(one.named.quoteStatus).toBe(VERIFIED);
    for (const e of row.evidence) e.quote_status = evidenceWord;
    // named, but only in quotes that are not verified: no pair, nothing stored, and the mark says which
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'named_unverified', named: null });
  });
  it('the customer-link file\'s word is never this file\'s: a passage marked `exact` does not count here', () => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    row.quote_status = EXACT;
    for (const e of row.evidence) e.quote_status = EXACT;
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'named_unverified', named: null });
  });
  it('the former name is Walmart\'s alone: a row whose passages name only "Wal-Mart Stores, Inc." does not name Microsoft', () => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    row.source_passage = 'Wal-Mart Stores, Inc. signed a power agreement with Constellation.';
    for (const e of row.evidence) e.passage = row.source_passage;
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'other_not_named', named: null });
  });
  it('a row whose two ends are one company makes no pair, though its passage names it', () => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    Object.assign(row, { other_company_ticker: 'CEG', other_company_id: 'CEG' });
    expect(row.source_passage).toMatch(/Constellation/);
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ twoEnded: true, pair: false, why: 'same_company', named: null, whenChosen: null });
  });
  it('supporting_claims are never read, even when only they name the other company', () => {
    const src = source();
    const row = rowById(src, 'retail/GIS/retail-gis-wmt');
    const naming = 'Walmart Inc. and its affiliates accounted for 21% of consolidated net sales.';
    row.source_passage = 'Our largest customer accounted for 21% of consolidated net sales.';
    for (const e of row.evidence) e.passage = row.source_passage;
    row.supporting_claims = [{ claim_id: 'x', sources: [{ passage_id: 'p', source_url: 'https://example.com', source_public_date: '2026-01-01', quote_status: VERIFIED, passage: naming }] }];
    expect(linkById(connectionsMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'other_not_named' });
  });
  it('unknown fields, at the top, on a link and on a passage, are ignored: the same map', () => {
    const plain = connectionsMapOf(source());
    const src = source();
    src.new_top_field = { anything: [1, 2] };
    for (const row of src.connections) {
      row.new_link_field = 'ignored';
      for (const e of row.evidence ?? []) e.new_passage_field = 42;
    }
    expect(connectionsMapOf(src)).toEqual(plain);
  });
  it('a broken structure is refused: no list of connections, a link with no id, two links with one id', () => {
    expect(() => connectionsMapOf({})).toThrow('no list of connections');
    const noId = source();
    delete noId.connections[3].link_id;
    expect(() => connectionsMapOf(noId)).toThrow('connection 3 has no link_id');
    const twice = source();
    twice.connections[5].link_id = twice.connections[4].link_id;
    expect(() => connectionsMapOf(twice)).toThrow(`two connections share the link_id ${twice.connections[4].link_id}`);
  });
  it.each([['2027-02-30'], ['2027-13-01'], ['2027-02-32'], ['2027-00-10'], ['next spring'], [20270108], [null]])('a link whose expires_on is %j is kept, with none: never a reason to refuse the file', (bad) => {
    const src = source();
    rowById(src, 'retail/GIS/retail-gis-wmt').expires_on = bad;
    expect(linkById(connectionsMapOf(src).links, 'retail/GIS/retail-gis-wmt')).toMatchObject({ pair: true, expiresOn: null });
    expect(connectionsMapOf(src).links).toHaveLength(39);
  });
  it('a listed end whose id is not its bare ticker makes no pair', () => {
    const src = source();
    rowById(src, 'retail/GIS/retail-gis-wmt').other_company_id = 'ORG:walmart';
    expect(linkById(connectionsMapOf(src).links, 'retail/GIS/retail-gis-wmt')).toMatchObject({ pair: false, why: 'id_not_ticker' });
  });
});

describe('invisible format characters: stripped, nothing else changed', () => {
  const META_AVGO = 'networking/META/tomahawk-6-meta-icecube-th6c-deployment';
  it('the source holds U+200B in the META to Broadcom row; the record holds none, anywhere', () => {
    const row = rowById(source(), META_AVGO);
    expect(row.source_passage.includes(ZWSP)).toBe(true);
    expect(row.evidence.find((e) => e.passage_id === 'asic').passage.includes(ZWSP)).toBe(true);
    expect(JSON.stringify(PEER_MAP_LINKS)).not.toMatch(/\p{Cf}/u);
    const l = linkById(PEER_MAP_LINKS, META_AVGO);
    expect(l.named.quote).toBe(row.evidence.find((e) => e.passage_id === 'asic').passage.split(ZWSP).join(''));
  });
  it('the stripped text matches where the raw text would not have: the name test reads the stripped text', () => {
    const src = source();
    const row = rowById(src, 'retail/GIS/retail-gis-wmt');
    row.source_passage = row.source_passage.split('Walmart').join(`Wal${ZWSP}mart`);
    for (const e of row.evidence) e.passage = row.source_passage;
    expect(namesStockOf(row.source_passage, { symbol: 'WMT', name: displayNameOf('WMT') })).toBe(false);
    const l = linkById(connectionsMapOf(src).links, row.link_id);
    expect(l.pair).toBe(true);
    expect(l.named.quote).not.toContain(ZWSP);
  });
  it('U+00A0, line breaks and quote marks stay as the file has them', () => {
    const ceg = linkById(PEER_MAP_LINKS, 'ai-data-center-electricity/CEG/power-crane-ppa');
    const row = rowById(source(), ceg.linkId);
    expect(ceg.named.quote).toBe(row.source_passage);
    expect(ceg.named.quote.includes(NBSP)).toBe(true);
    expect(strippedOf(`a${NBSP}b\n${ZWSP}c’d`)).toBe(`a${NBSP}b\nc’d`);
  });
  it('a customer link\'s passage is stripped the same way, and its alias is matched on the stripped text', () => {
    const src = kbSource();
    const row = kbRow(src, 'VRTX/major_customer/accredo-health-group-inc/FY2025');
    row.source_passage = row.source_passage.replace('Accredo', `Acc${ZWSP}redo`);
    const l = linkById(kbMapOf(src).links, row.link_id);
    expect(l).toMatchObject({ pair: true, why: null });
    expect(l.named.quote).toBe(strippedOf(row.source_passage));
    expect(l.quote.quote).not.toContain(ZWSP);
  });
});

// ── the Knowledge Base's customer links (task 1.7) ──────────────────────────

const VRTX_CI = 'VRTX/major_customer/accredo-health-group-inc/FY2025';
const TTWO_GOOGL = 'TTWO/major_customer/google/FY2026';
const CCI_VZ = 'CCI/major_customer/verizon-wireless/FY2025';
const GIS_WMT_KB = 'GIS/major_customer/walmart/FY2026';

/**
 * The 14 pair rows as the founder accepted them on 13 Dec 2026: [link id, seller, customer, whenChosen, namedAs, the
 * sentence (5a's words, with the listed names: 5b), the public date].
 */
const FOURTEEN = [
  ['QCOM/major_customer/apple/FY2026', 'QCOM', 'AAPL', { QCOM: 'customer', AAPL: 'supplier' }, null, 'Qualcomm Incorporated got 10% or more of its total revenue from Apple Inc. in fiscal year 2026.', '2026-11-04'],
  ['CRWV/major_customer/microsoft/FY2025', 'CRWV', 'MSFT', { CRWV: 'customer', MSFT: 'supplier' }, null, 'CoreWeave, Inc. Class A Common Stock got about 67% of its total revenue from Microsoft Corporation in 2025.', '2026-03-02'],
  ['TTWO/major_customer/apple/FY2026', 'TTWO', 'AAPL', { TTWO: 'customer', AAPL: null }, null, 'Take-Two Interactive Software Inc got more than 10% of its total revenue from Apple Inc. in fiscal year 2026.', '2026-05-22'],
  ['TTWO/major_customer/sony/FY2026', 'TTWO', 'SONY', { TTWO: 'customer', SONY: null }, null, 'Take-Two Interactive Software Inc got more than 10% of its total revenue from Sony Group Corp in fiscal year 2026.', '2026-05-22'],
  [TTWO_GOOGL, 'TTWO', 'GOOGL', { TTWO: 'customer', GOOGL: null }, 'Google', 'Take-Two Interactive Software Inc got more than 10% of its total revenue from Alphabet Inc Class A (named in the filing as Google) in fiscal year 2026.', '2026-05-22'],
  ['TTWO/major_customer/microsoft/FY2026', 'TTWO', 'MSFT', { TTWO: 'customer', MSFT: null }, null, 'Take-Two Interactive Software Inc got more than 10% of its total revenue from Microsoft Corporation in fiscal year 2026.', '2026-05-22'],
  ['VRTX/major_customer/mckesson-corporation/FY2025', 'VRTX', 'MCK', { VRTX: 'customer', MCK: null }, null, 'Vertex Pharmaceuticals Inc got 22% of its product revenue from McKesson Corporation in 2025.', '2026-02-13'],
  [VRTX_CI, 'VRTX', 'CI', { VRTX: 'customer', CI: null }, 'Accredo Health Group, Inc.', 'Vertex Pharmaceuticals Inc got 12% of its product revenue from The Cigna Group (named in the filing as Accredo Health Group, Inc.) in 2025.', '2026-02-13'],
  [GIS_WMT_KB, 'GIS', 'WMT', { GIS: 'customer', WMT: 'supplier' }, null, 'General Mills Inc got 22% of its total revenue from Walmart Inc. in fiscal 2026.', '2026-07-01'],
  ['PG/major_customer/walmart-inc/FY2026', 'PG', 'WMT', { PG: 'customer', WMT: 'supplier' }, null, 'Procter & Gamble Company got about 16% of its total revenue from Walmart Inc. in fiscal year 2026.', '2026-08-04'],
  ['UPS/major_customer/amazon-com-inc/FY2025', 'UPS', 'AMZN', { UPS: 'customer', AMZN: 'supplier' }, null, 'United Parcel Service Inc got about 10.6% of its total revenue from Amazon.com Inc in 2025.', '2026-02-17'],
  ['CCI/major_customer/t-mobile/FY2025', 'CCI', 'TMUS', { CCI: 'customer', TMUS: 'supplier' }, 'T-Mobile', 'Crown Castle got 40% of its total revenue from T-Mobile US Inc (named in the filing as T-Mobile) in 2025.', '2026-02-23'],
  ['CCI/major_customer/at-t/FY2025', 'CCI', 'T', { CCI: 'customer', T: 'supplier' }, null, 'Crown Castle got 27% of its total revenue from AT&T Inc. in 2025.', '2026-02-23'],
  [CCI_VZ, 'CCI', 'VZ', { CCI: 'customer', VZ: 'supplier' }, 'Verizon Wireless', 'Crown Castle got 22% of its total revenue from Verizon Communications Inc (named in the filing as Verizon Wireless) in 2025.', '2026-02-23'],
];

describe('all 38 rows of the customer-links file, kept and marked', () => {
  it('every row, in the file\'s order, each marked: 14 pairs, 16 with no listed customer, 8 that disclose no major customer', () => {
    expect(KB_LINKS.map((l) => l.linkId)).toEqual(kbSource().rows.map((r) => r.link_id));
    const why = {};
    for (const l of KB_LINKS) why[l.why ?? 'pair'] = (why[l.why ?? 'pair'] ?? 0) + 1;
    expect(why).toEqual({ pair: 14, one_end: 16, not_major_customer: 8 });
  });
  it('each row keeps both companies as the file names them, payee and payer, its kind, flags, figure, ticker basis, part_of and expiry', () => {
    const src = kbSource();
    for (const l of KB_LINKS) {
      const row = kbRow(src, l.linkId);
      expect(l).toMatchObject({
        company: { ticker: row.ticker, name: row.company_name },
        other: { ticker: row.other_company_ticker ?? null, name: row.other_company },
        payee: row.payee, payer: row.payer, linkType: row.link_type, customerNamed: row.customer_named, customerKind: row.customer_kind,
        skepticFlags: row.skeptic_flags, tickerBasis: row.ticker_basis ?? null, partOf: row.part_of ?? null, expiresOn: row.expires_on,
      });
      expect(l.figure).toEqual(row.figure ? { value: row.figure.value, unit: row.figure.unit, qualifier: row.figure.qualifier, base: row.figure.base, period: row.figure.period, asWritten: row.figure.as_written } : null);
    }
  });
  it('part_of is kept where a row has it: the Department of War row points to Lockheed\'s U.S. Government row', () => {
    expect(KB_LINKS.filter((l) => l.partOf).map((l) => [l.linkId, l.partOf])).toEqual([['LMT/major_customer/department-of-war/FY2025', 'LMT/major_customer/the-u-s-government/FY2025']]);
  });
  it('a row\'s passage is kept only when its quote_status is exact: 34 kept; the four marked no_clause_found keep none', () => {
    const src = kbSource();
    expect(KB_LINKS.filter((l) => l.quote).length).toBe(34);
    expect(KB_LINKS.filter((l) => !l.quote).map((l) => [l.linkId, kbRow(src, l.linkId).quote_status])).toEqual([
      ['AAPL/no_major_customer_disclosed/none/FY2026', 'no_clause_found'], ['CAT/no_major_customer_disclosed/none/FY2026', 'no_clause_found'],
      ['CEG/no_major_customer_disclosed/none/FY2026', 'no_clause_found'], ['TSLA/no_major_customer_disclosed/none/FY2026', 'no_clause_found'],
    ]);
    for (const l of KB_LINKS.filter((x) => x.quote)) {
      const row = kbRow(src, l.linkId);
      expect(l.quote).toEqual({ passage: 'source_passage', quote: strippedOf(row.source_passage), url: row.source_url, publishedDate: row.first_public_date, quoteStatus: 'exact' });
    }
  });
  it('the unnamed customers, the governments, a private company and an alias to no listed company make no peer', () => {
    const noCustomer = KB_LINKS.filter((l) => l.why === 'one_end');
    expect(noCustomer.map((l) => l.other.name)).toEqual([
      'one direct customer', 'another direct customer', 'Samsung', 'four customers', 'four customers', 'four customers', 'four customers', 'Customer A', 'Customer B', 'Customer C',
      'one semiconductor solutions customer', 'McLane Company, Inc.', 'the U.S. Government', 'Department of War', 'the U.S. government', 'one client',
    ]);
    for (const l of noCustomer) expect(l).toMatchObject({ pair: false, twoEnded: false, named: null, whenChosen: null, link: null, other: { ticker: null } });
    expect(KB_LINKS.filter((l) => l.why === 'not_major_customer').every((l) => l.linkType === 'no_major_customer_disclosed' && !l.pair && l.whenChosen === null)).toBe(true);
  });
});

describe('the 14 pair rows: the accepted pair, relations and sentence', () => {
  it('exactly these fourteen', () => {
    expect(KB_LINKS.filter((l) => l.pair).map((l) => l.linkId)).toEqual(FOURTEEN.map((f) => f[0]));
  });
  it.each(FOURTEEN)('%s', (id, seller, customer, whenChosen, namedAs, sentence, date) => {
    const l = linkById(PEER_MAP_LINKS, id);
    const row = kbRow(kbSource(), id);
    expect(l).toMatchObject({ source: 'kb-major-customers', company: { ticker: seller }, other: { ticker: customer }, payee: seller, payer: customer, twoEnded: true, pair: true, why: null, whenChosen });
    expect(l.link).toBe(sentence);
    expect(l.named).toEqual({ passage: 'source_passage', quote: strippedOf(row.source_passage), url: row.source_url, publishedDate: date, quoteStatus: 'exact', namedAs });
    expect(l.relationWhy === null).toBe(Object.values(whenChosen).every((r) => r !== null));
  });
  it('the sentence is the seller\'s: never "of" the customer, never "its revenue", a floor never an exact figure (read from the built record, review KE-7)', () => {
    const built = FOURTEEN.map(([id]) => linkById(PEER_MAP_LINKS, id));
    for (const l of built) {
      expect(l.link).toMatch(/ of its (total|product) revenue from /);
      expect(l.link).not.toMatch(/\d% of (?!its )/);
      expect(l.link.startsWith(displayNameOf(l.company.ticker))).toBe(true);
      const { qualifier, base } = l.figure;
      if (qualifier === 'at_least') expect(l.link).toMatch(/ \d+% or more of /);
      if (qualifier === 'more_than') expect(l.link).toMatch(/ more than \d+% of /);
      if (qualifier === 'exact' || qualifier === 'approximately') expect(l.link).not.toMatch(/or more|more than/);
      if (base === 'product_revenue') expect(l.link).toContain(' of its product revenue ');
    }
    expect(built.filter((l) => /or more|more than/.test(l.link))).toHaveLength(5);
    expect(built.filter((l) => l.linkId.startsWith('VRTX/')).every((l) => l.link.includes('of its product revenue'))).toBe(true);
  });
  it('each row\'s qualifier is pinned as written, and the sentence the fixture writes out follows it (review RE-1: a record wrong but consistent with itself)', () => {
    // in FOURTEEN's order, each written out from the file, never read back from the record
    const QUALIFIERS = ['at_least', 'approximately', 'more_than', 'more_than', 'more_than', 'more_than', 'exact', 'exact', 'exact', 'approximately', 'approximately', 'exact', 'exact', 'exact'];
    expect(QUALIFIERS).toHaveLength(FOURTEEN.length);
    FOURTEEN.forEach(([id, , , , , sentence], i) => {
      const l = linkById(PEER_MAP_LINKS, id);
      expect([id, l.figure.qualifier, l.link]).toEqual([id, QUALIFIERS[i], sentence]);
      if (QUALIFIERS[i] === 'at_least') expect(sentence).toMatch(/ \d+% or more of its /);
      if (QUALIFIERS[i] === 'more_than') expect(sentence).toMatch(/ more than \d+% of its /);
      if (QUALIFIERS[i] === 'approximately') expect(sentence).toMatch(/ about \d+(\.\d+)?% of its /);
      if (QUALIFIERS[i] === 'exact') expect(sentence).toMatch(/ got \d+% of its /);
    });
  });
  it('the 13 strict rows and the alias rows: only Vertex to Cigna fails the strict test, so it rests on its approved alias alone (the built namedAs, review KE-8)', () => {
    for (const [id, , customer] of FOURTEEN) {
      const { named } = linkById(PEER_MAP_LINKS, id);
      const strict = namesStockOf(named.quote, { symbol: customer, name: displayNameOf(customer) });
      expect([id, strict]).toEqual([id, id !== VRTX_CI]);
      expect([id, Boolean(named.namedAs)]).toEqual([id, /^alias: /.test(kbRow(kbSource(), id).ticker_basis)]);
    }
    // Vertex to Cigna: without its alias the build makes no pair of it
    expect(linkById(kbMapOf(kbSource(), APPROVED.filter((a) => a.mapsTo !== 'CI')).links, VRTX_CI)).toMatchObject({ pair: false, why: 'alias_not_approved' });
  });
});

describe('seller\'s side only: a channel the seller sells through, either sign', () => {
  const sideOf = (src, id) => linkById(kbMapOf(src).links, id);
  it('Take-Two\'s four (platform and the flag) and Vertex\'s two (the flag only) give a peer from the seller\'s side alone', () => {
    expect(KB_LINKS.filter((l) => l.pair && l.sellerSideOnly).map((l) => [l.company.ticker, l.other.ticker, l.customerKind, l.skepticFlags.includes(CHANNEL_FLAG)])).toEqual([
      ['TTWO', 'AAPL', 'platform', true], ['TTWO', 'SONY', 'platform', true], ['TTWO', 'GOOGL', 'platform', true], ['TTWO', 'MSFT', 'platform', true],
      ['VRTX', 'MCK', 'not_stated', true], ['VRTX', 'CI', 'not_stated', true],
    ]);
    expect(CHANNEL_KINDS).toEqual(['platform', 'distributor']);
  });
  it('each sign alone is enough: the flag without the kind; the kind without the flag; distributor as platform', () => {
    const src = kbSource();
    const ttwo = kbRow(src, 'TTWO/major_customer/apple/FY2026');
    ttwo.skeptic_flags = [];
    expect(sideOf(src, ttwo.link_id).whenChosen).toEqual({ TTWO: 'customer', AAPL: null });
    ttwo.customer_kind = 'direct';
    expect(sideOf(src, ttwo.link_id).whenChosen).toEqual({ TTWO: 'customer', AAPL: 'supplier' });
    const pg = kbRow(src, 'PG/major_customer/walmart-inc/FY2026');
    pg.customer_kind = 'distributor';
    expect(sideOf(src, pg.link_id)).toMatchObject({ sellerSideOnly: true, whenChosen: { PG: 'customer', WMT: null } });
    const vrtx = kbRow(src, 'VRTX/major_customer/mckesson-corporation/FY2025');
    vrtx.skeptic_flags = ['receivables_confusion'];
    expect(sideOf(src, vrtx.link_id)).toMatchObject({ sellerSideOnly: false, whenChosen: { VRTX: 'customer', MCK: 'supplier' }, relationWhy: null });
  });
});

describe('an alias names a customer only through the approved file (rule 7)', () => {
  const without = (alias) => APPROVED.filter((a) => a.alias !== alias);
  it('the approved file: five aliases, the quoted one with its comma whole', () => {
    expect(APPROVED).toEqual([
      { alias: 'Samsung', mapsTo: 'ORG:Samsung' }, { alias: 'Google', mapsTo: 'GOOGL' }, { alias: 'Accredo Health Group, Inc.', mapsTo: 'CI' },
      { alias: 'T-Mobile', mapsTo: 'TMUS' }, { alias: 'Verizon Wireless', mapsTo: 'VZ' },
    ]);
  });
  it.each([['Google', TTWO_GOOGL], ['Accredo Health Group, Inc.', VRTX_CI], ['T-Mobile', 'CCI/major_customer/t-mobile/FY2025'], ['Verizon Wireless', CCI_VZ]])('%s left out of the file: its row makes no pair, even where the strict test passes', (alias, id) => {
    const l = linkById(kbMapOf(kbSource(), without(alias)).links, id);
    expect(l).toMatchObject({ pair: false, why: 'alias_not_approved', named: null, whenChosen: null, link: null });
  });
  it('Google is named by the strict test too, and still needs its alias: the alias row never falls back to the strict test', () => {
    const quote = linkById(PEER_MAP_LINKS, TTWO_GOOGL).named.quote;
    expect(namesStockOf(quote, { symbol: 'GOOGL', name: displayNameOf('GOOGL') })).toBe(true);
    expect(linkById(kbMapOf(kbSource(), without('Google')).links, TTWO_GOOGL).pair).toBe(false);
  });
  it('an alias approved for another company makes no pair', () => {
    const elsewhere = APPROVED.map((a) => (a.alias === 'Verizon Wireless' ? { ...a, mapsTo: 'T' } : a));
    expect(linkById(kbMapOf(kbSource(), elsewhere).links, CCI_VZ)).toMatchObject({ pair: false, why: 'alias_not_approved' });
  });
  it('the exact alias, never one like it: another case, or a part of it, makes no pair', () => {
    const lower = APPROVED.map((a) => (a.alias === 'Accredo Health Group, Inc.' ? { ...a, alias: 'accredo health group, inc.' } : a));
    expect(linkById(kbMapOf(kbSource(), lower).links, VRTX_CI)).toMatchObject({ pair: false, why: 'alias_not_approved' });
    const src = kbSource();
    kbRow(src, VRTX_CI).ticker_basis = 'alias: Accredo';
    expect(linkById(kbMapOf(src, [...APPROVED, { alias: 'Accredo', mapsTo: 'CI' }]).links, VRTX_CI)).toMatchObject({ pair: true, named: { namedAs: 'Accredo' } });
    expect(linkById(kbMapOf(src).links, VRTX_CI)).toMatchObject({ pair: false, why: 'alias_not_approved' });
  });
  it('an approved alias not written in the passage makes no pair; its exact characters must be there', () => {
    const src = kbSource();
    const row = kbRow(src, VRTX_CI);
    row.source_passage = row.source_passage.replace('Accredo Health Group, Inc.', 'Accredo Health Group Inc.');
    expect(linkById(kbMapOf(src).links, VRTX_CI)).toMatchObject({ pair: false, why: 'alias_not_in_passage', named: null });
  });
  it('the alias in another case in the passage is not its exact characters: no pair (review KE-2)', () => {
    for (const written of ['accredo health group, inc.', 'ACCREDO HEALTH GROUP, INC.']) {
      const src = kbSource();
      const row = kbRow(src, VRTX_CI);
      row.source_passage = row.source_passage.replace('Accredo Health Group, Inc.', written);
      expect(row.source_passage).toContain(written);
      expect(linkById(kbMapOf(src).links, VRTX_CI)).toMatchObject({ pair: false, why: 'alias_not_in_passage', named: null });
    }
  });
  it('a row that does not say it is named through an alias is named by the strict test alone, never through the file', () => {
    const src = kbSource();
    const row = kbRow(src, VRTX_CI);
    row.ticker_basis = 'name_match';
    expect(linkById(kbMapOf(src).links, VRTX_CI)).toMatchObject({ pair: false, why: 'other_not_named' });
    const qcom = kbRow(src, 'QCOM/major_customer/apple/FY2026');
    qcom.source_passage = 'Our largest customer accounted for 10% or more of revenues.';
    expect(linkById(kbMapOf(src, [...APPROVED, { alias: 'largest customer', mapsTo: 'AAPL' }]).links, qcom.link_id)).toMatchObject({ pair: false, why: 'other_not_named' });
  });
  it('the connections file\'s former name is its own: a customer row naming only "Wal-Mart Stores, Inc." does not name Walmart', () => {
    const src = kbSource();
    const row = kbRow(src, GIS_WMT_KB);
    row.source_passage = 'Wal-Mart Stores, Inc. accounted for 22% of net sales.';
    expect(linkById(kbMapOf(src).links, GIS_WMT_KB)).toMatchObject({ pair: false, why: 'other_not_named' });
  });
});

describe('reading the customer-links file strictly and forgivingly (rule 6)', () => {
  it.each([['exact_ws'], ['exact_quote_verified'], ['no_clause_found'], ['Exact'], [null]])('a pair row whose quote_status is %j makes no pair and keeps no passage', (status) => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').quote_status = status;
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: false, why: 'quote_not_exact', quote: null, named: null, link: null });
  });
  it('a row whose payee and payer do not say the row\'s company sold to the other makes no pair', () => {
    const src = kbSource();
    Object.assign(kbRow(src, 'PG/major_customer/walmart-inc/FY2026'), { payee: 'WMT', payer: 'PG' });
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: false, why: 'not_seller_and_customer' });
  });
  it.each([
    ['the payee right, the payer another company', { payee: 'PG', payer: 'KR' }],
    ['the payer right, the payee another company', { payee: 'KR', payer: 'WMT' }],
  ])('each half alone: %s makes no pair (review KE-3)', (_, roles) => {
    const src = kbSource();
    Object.assign(kbRow(src, 'PG/major_customer/walmart-inc/FY2026'), roles);
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: false, why: 'not_seller_and_customer' });
  });
  it('an org: id in lower case is not a listed company either (review KE-12)', () => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').other_company_ticker = 'org:Walmart';
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: false, why: 'one_end' });
  });
  it('an ORG: id where a ticker would be is not a listed company; one company at both ends is no pair; another link type is no pair', () => {
    const src = kbSource();
    Object.assign(kbRow(src, 'QCOM/major_customer/samsung/FY2026'), { other_company_ticker: 'ORG:Samsung', payer: 'ORG:Samsung' });
    expect(linkById(kbMapOf(src).links, 'QCOM/major_customer/samsung/FY2026')).toMatchObject({ pair: false, why: 'one_end', other: { ticker: 'ORG:Samsung' } });
    Object.assign(kbRow(src, 'UPS/major_customer/amazon-com-inc/FY2025'), { other_company_ticker: 'UPS', payer: 'UPS' });
    expect(linkById(kbMapOf(src).links, 'UPS/major_customer/amazon-com-inc/FY2025')).toMatchObject({ pair: false, why: 'same_company' });
    kbRow(src, 'CCI/major_customer/at-t/FY2025').link_type = 'supplier';
    expect(linkById(kbMapOf(src).links, 'CCI/major_customer/at-t/FY2025')).toMatchObject({ pair: false, why: 'not_major_customer' });
  });
  it('unknown fields, at the top, on a row and in its figure, are ignored: the same map', () => {
    const plain = kbMapOf(kbSource());
    const src = kbSource();
    src.new_top_field = { anything: [1, 2] };
    for (const row of src.rows) {
      row.new_row_field = 'ignored';
      if (row.figure) row.figure.new_figure_field = 42;
    }
    expect(kbMapOf(src)).toEqual(plain);
    const { sources, aliases } = readSources();
    const withExtra = sources.map((s, i) => (i === 1 ? { ...s, json: src } : s));
    expect(renderPeerMapModule(peerMapOf(withExtra, { aliases }))).toBe(buildPeerMapModule());
  });
  it('a broken structure is refused: no list of rows, a row with no id, two rows with one id, another schema', () => {
    expect(() => kbMapOf({ schema: 'fantasytrades.market-links/0.1' })).toThrow('peer map: kb-major-customers has no list of rows');
    const noId = kbSource();
    delete noId.rows[2].link_id;
    expect(() => kbMapOf(noId)).toThrow('kb-major-customers row 2 has no link_id');
    const twice = kbSource();
    twice.rows[5].link_id = twice.rows[4].link_id;
    expect(() => kbMapOf(twice)).toThrow(`two kb-major-customers rows share the link_id ${twice.rows[4].link_id}`);
    for (const schema of ['fantasytrades.market-links/0.2', undefined]) {
      const other = kbSource();
      other.schema = schema;
      expect(() => kbMapOf(other)).toThrow('not fantasytrades.market-links/0.1');
    }
  });
  it.each([['2027-02-30'], ['soon'], [null]])('a row whose expires_on is %j is kept, with none', (bad) => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').expires_on = bad;
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: true, expiresOn: null });
  });
  it('a figure field of the wrong type is kept as none, and the sentence then prints no number', () => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').figure.value = '16';
    const l = linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026');
    expect(l.figure.value).toBe(null);
    expect(l.link).toBe('Procter & Gamble Company named Walmart Inc. as a major customer in fiscal year 2026.');
  });
});

describe('the approved alias file, read strictly', () => {
  it('columns by their header; another column is ignored; CRLF reads as LF', () => {
    expect(aliasesOf('note,alias,maps_to\r\nx,"Big, Co",BIG\r\n')).toEqual([{ alias: 'Big, Co', mapsTo: 'BIG' }]);
    expect(aliasesOf('alias,maps_to\n"He said ""hi""",HI\n')).toEqual([{ alias: 'He said "hi"', mapsTo: 'HI' }]);
    expect(aliasesOf('alias,maps_to\nA,AA\nA,AA\n')).toEqual([{ alias: 'A', mapsTo: 'AA' }]);
  });
  it.each([
    ['no alias column', 'name,maps_to\nA,AA\n', 'no alias and maps_to columns'],
    ['an empty file', '', 'no alias and maps_to columns'],
    ['a row with too few fields', 'alias,maps_to\nA\n', 'row 1 has 1 fields, not 2'],
    ['a row with too many fields', 'alias,maps_to\nA,AA,x\n', 'row 1 has 3 fields, not 2'],
    ['a quoted field never closed', 'alias,maps_to\n"A,AA\n', 'never closed'],
    ['a quote mark inside a field', 'alias,maps_to\nA"b,AA\n', 'quote mark inside a field'],
    ['text after a quoted field', 'alias,maps_to\n"A"b,AA\n', 'text after a quoted field'],
    ['an empty alias', 'alias,maps_to\n,AA\n', 'empty alias or target'],
    ['an empty target', 'alias,maps_to\nA, \n', 'empty alias or target'],
    ['one alias for two companies', 'alias,maps_to\nA,AA\nA,BB\n', 'approves "A" for both AA and BB'],
  ])('refused: %s', (_, text, message) => {
    expect(() => aliasesOf(text)).toThrow(message);
  });
});

// ── the review's edge cases (task 1.7 review: KA-1, KA-2, KA-3, KA-6, KB-5) ─────────────────────────────────────────

describe('an alias row, however its basis is written (review KA-1)', () => {
  const noGoogle = APPROVED.filter((a) => a.alias !== 'Google');
  it.each([['Alias: Google'], ['alias:Google'], ['ALIAS :  Google'], [`${ZWSP}alias: Google${ZWSP}`], ['  alias: Google  ']])('%j is the alias Google: approved, a pair named through it; left out of the file, no pair', (basis) => {
    const src = kbSource();
    kbRow(src, TTWO_GOOGL).ticker_basis = basis;
    expect(linkById(kbMapOf(src).links, TTWO_GOOGL)).toMatchObject({ pair: true, named: { namedAs: 'Google' } });
    expect(linkById(kbMapOf(src, noGoogle).links, TTWO_GOOGL)).toMatchObject({ pair: false, why: 'alias_not_approved', named: null });
  });
  it.each([['alias Google'], ['name_match; alias: Google'], ['via alias'], ['Alias'], ['aliased: Google'], ['alias:']])('%j mentions an alias but names none: alias_not_approved, never the strict test (which Google passes)', (basis) => {
    const src = kbSource();
    kbRow(src, TTWO_GOOGL).ticker_basis = basis;
    expect(linkById(kbMapOf(src).links, TTWO_GOOGL)).toMatchObject({ pair: false, why: 'alias_not_approved', named: null, link: null });
  });
  it.each([[['alias: Google']], [{ alias: 'Google' }], [7], [true]])('a ticker_basis %j that is not text may name an alias it cannot read: alias_not_approved, never the strict test (review RA, KA-1)', (basis) => {
    const src = kbSource();
    kbRow(src, TTWO_GOOGL).ticker_basis = basis;
    expect(linkById(kbMapOf(src).links, TTWO_GOOGL)).toMatchObject({ pair: false, why: 'alias_not_approved', named: null, link: null });
  });
  it('the control: a basis with no alias in it is read by the strict test, which Google passes', () => {
    const src = kbSource();
    kbRow(src, TTWO_GOOGL).ticker_basis = 'name_match';
    expect(linkById(kbMapOf(src).links, TTWO_GOOGL)).toMatchObject({ pair: true, named: { namedAs: null } });
  });
});

describe('a channel sign, however it is written (review KA-2)', () => {
  const PG = 'PG/major_customer/walmart-inc/FY2026';
  const pgWith = (field, value) => {
    const src = kbSource();
    if (value === undefined) delete kbRow(src, PG)[field];
    else kbRow(src, PG)[field] = value;
    return linkById(kbMapOf(src).links, PG);
  };
  it.each([
    ['customer_kind', 'Platform'], ['customer_kind', ' distributor '], ['customer_kind', `platform${ZWSP}`],
    ['skeptic_flags', ['Distributor_Not_End_Customer']], ['skeptic_flags', [' distributor_not_end_customer ']], ['skeptic_flags', [`${ZWSP}distributor_not_end_customer`]],
  ])('%s %j: a channel, so a peer from the seller\'s side only', (field, value) => {
    expect(pgWith(field, value)).toMatchObject({ sellerSideOnly: true, whenChosen: { PG: 'customer', WMT: null }, relationWhy: 'It names a channel the seller sells through, not an end buyer, so it makes a peer from the seller\'s side only.' });
  });
  it.each([['distributor_not_end_customer'], [{ distributor_not_end_customer: true }], [7], [true]])('skeptic flags %j are not a list and cannot be read: a peer from the seller\'s side only, and its reason says why', (flags) => {
    expect(pgWith('skeptic_flags', flags)).toMatchObject({ sellerSideOnly: true, skepticFlags: [], whenChosen: { PG: 'customer', WMT: null }, relationWhy: 'Its skeptic flags cannot be read, so it makes a peer from the seller\'s side only.' });
  });
  it.each([[[['distributor_not_end_customer']]], [[{ flag: 'distributor_not_end_customer' }]], [['receivables_confusion', 7]], [['receivables_confusion', null]]])('skeptic flags %j hold an entry that is not text and cannot be read: a peer from the seller\'s side only (review RA, KA-2)', (flags) => {
    expect(pgWith('skeptic_flags', flags)).toMatchObject({ sellerSideOnly: true, whenChosen: { PG: 'customer', WMT: null }, relationWhy: 'Its skeptic flags cannot be read, so it makes a peer from the seller\'s side only.' });
  });
  it.each([[['platform']], [{ kind: 'platform' }], [7], [true]])('a customer_kind %j that is not text cannot be read: a peer from the seller\'s side only, and its reason says why (review RA, KA-2)', (kind) => {
    expect(pgWith('customer_kind', kind)).toMatchObject({ sellerSideOnly: true, customerKind: null, whenChosen: { PG: 'customer', WMT: null }, relationWhy: 'Its customer kind cannot be read, so it makes a peer from the seller\'s side only.' });
  });
  it.each([[null], [undefined]])('a customer_kind %j is no channel sign (the control)', (kind) => {
    expect(pgWith('customer_kind', kind)).toMatchObject({ sellerSideOnly: false, whenChosen: { PG: 'customer', WMT: 'supplier' }, relationWhy: null });
  });
  it.each([[null], [undefined], [[]], [['receivables_confusion']]])('skeptic flags %j hold no channel sign: the relation both ways (the control)', (flags) => {
    expect(pgWith('skeptic_flags', flags)).toMatchObject({ sellerSideOnly: false, whenChosen: { PG: 'customer', WMT: 'supplier' }, relationWhy: null });
  });
});

describe('the alias file\'s edges (review KA-3)', () => {
  const ONE = [{ alias: 'Google', mapsTo: 'GOOGL' }];
  it.each([
    // String.prototype.trim removes U+FEFF too, so this case fails only if both the strip and the trim go (review KE2)
    ['a byte-order mark', '\uFEFFalias,maps_to\nGoogle,GOOGL\n'],
    ['the header in another case', 'Alias,MAPS_TO\nGoogle,GOOGL\n'],
    ['spaces around each field', ' alias , maps_to \n Google , GOOGL \n'],
    ['blank lines and a record of blank fields', 'alias,maps_to\n\nGoogle,GOOGL\n,\n\n'],
    ['an invisible character in a field', `alias,maps_to\n"Google${ZWSP}",GOOGL\n`],
  ])('%s: not part of the file\'s words', (_, text) => {
    expect(aliasesOf(text)).toEqual(ONE);
  });
  it('a byte-order mark or an invisible character just before a quoted field is not part of the file either (review RA, KA-3)', () => {
    expect(aliasesOf('\uFEFF"alias","maps_to"\n"Google",GOOGL\n')).toEqual(ONE);
    expect(aliasesOf(`alias,maps_to\n${ZWSP}"Google",GOOGL\n`)).toEqual(ONE);
  });
  it('a record whose alias is blank but another field is not is still refused', () => {
    expect(() => aliasesOf('alias,maps_to,note\n ,GOOGL,x\n')).toThrow('empty alias or target');
  });
});

describe('ids and the quote word, read strictly (review KA-6)', () => {
  it('a link_id with spaces around it is refused; two that differ only in case are one id, refused', () => {
    const padded = kbSource();
    padded.rows[3].link_id = ` ${padded.rows[3].link_id}`;
    expect(() => kbMapOf(padded)).toThrow('kb-major-customers row 3 has spaces around its link_id');
    const cased = kbSource();
    cased.rows[5].link_id = cased.rows[4].link_id.toUpperCase();
    expect(() => kbMapOf(cased)).toThrow(`two kb-major-customers rows share the link_id ${cased.rows[5].link_id}`);
    const conn = source();
    conn.connections[2].link_id = `${conn.connections[2].link_id} `;
    expect(() => connectionsMapOf(conn)).toThrow('connection 2 has spaces around its link_id');
  });
  it('a link_id with an invisible character in it is refused, so two ids that read the same can never both be kept (review RA, KA-6)', () => {
    const end = kbSource();
    end.rows[5].link_id = `${end.rows[4].link_id}${ZWSP}`;
    expect(() => kbMapOf(end)).toThrow(`kb-major-customers row 5 has an invisible character in its link_id`);
    const inside = kbSource();
    inside.rows[2].link_id = inside.rows[2].link_id.replace('/', `/${ZWSP}`);
    expect(() => kbMapOf(inside)).toThrow('kb-major-customers row 2 has an invisible character in its link_id');
    const conn = source();
    conn.connections[1].link_id = `${conn.connections[1].link_id}${ZWSP}`;
    expect(() => connectionsMapOf(conn)).toThrow('connection 1 has an invisible character in its link_id');
    // a newer copy kept beside rev 1.1 with every id marked by an invisible character stops the build too
    const { sources, aliases } = readSources();
    const copy = { ...sources[1], id: 'kb-major-customers-again', json: { ...sources[1].json, rows: sources[1].json.rows.map((r) => ({ ...r, link_id: `${r.link_id}${ZWSP}` })) } };
    expect(() => peerMapOf([...sources, copy], { aliases })).toThrow('has an invisible character in its link_id');
  });
  it('a ticker, a payee or a payer with an invisible character in it is read without it: the pair, its sentence and its sides as the file means them (review RA, KA-7)', () => {
    const src = kbSource();
    Object.assign(kbRow(src, CCI_VZ), { ticker: `CCI${ZWSP}`, payee: `CCI${ZWSP}`, other_company_ticker: `VZ${ZWSP}`, payer: `${ZWSP}VZ` });
    const l = linkById(kbMapOf(src).links, CCI_VZ);
    expect(l).toMatchObject({ pair: true, company: { ticker: 'CCI' }, other: { ticker: 'VZ' }, payee: 'CCI', payer: 'VZ', whenChosen: { CCI: 'customer', VZ: 'supplier' } });
    expect(l.link).toBe(linkById(PEER_MAP_LINKS, CCI_VZ).link);
  });
  it('across the two files, an id that differs only in case is refused', () => {
    const { sources, aliases } = readSources();
    const kb = { ...sources[1], json: { ...sources[1].json, rows: [{ ...sources[1].json.rows[0], link_id: source().connections[0].link_id.toUpperCase() }] } };
    expect(() => peerMapOf([sources[0], kb], { aliases })).toThrow('peer map: connections and kb-major-customers share the link_id');
  });
  it.each([[' exact'], ['exact '], ['Exact'], ['EXACT'], ['exact_quote_verified']])('quote_status %j is not the file\'s word: no passage kept, no pair', (status) => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').quote_status = status;
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: false, why: 'quote_not_exact', quote: null, named: null, link: null });
  });
  it('an invisible character in the word is stripped, as everywhere in the file: the passage is kept', () => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').quote_status = `exact${ZWSP}`;
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: true, quote: { quoteStatus: 'exact' } });
  });
});

describe('a date is kept only when it is a calendar day (review KB-5)', () => {
  it.each([['2026-02-30'], ['soon'], ['2026-8-4'], [20260804], [null], ['2026-08-04T00:00:00Z']])('a customer link\'s first_public_date %j is kept as none; the row is still a pair', (bad) => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').first_public_date = bad;
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: true, quote: { publishedDate: null }, named: { publishedDate: null } });
  });
  it('a connections passage\'s date the same, on the source passage and on an evidence passage', () => {
    const src = source();
    for (const row of src.connections) {
      row.first_public_date = 'soon';
      for (const e of Array.isArray(row.evidence) ? row.evidence : []) e.source_public_date = '2026-13-01';
    }
    const named = connectionsMapOf(src).links.filter((l) => l.pair).map((l) => l.named);
    // pairs named by the source passage and pairs named by an evidence passage, every date none
    expect(named.some((n) => n.passage === 'source_passage')).toBe(true);
    expect(named.some((n) => n.passage !== 'source_passage')).toBe(true);
    expect(named.map((n) => n.publishedDate).every((d) => d === null)).toBe(true);
    // the control: as the file has them, every pair's date is a day
    expect(CONN_LINKS.filter((l) => l.pair).every((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.named.publishedDate))).toBe(true);
  });
  it('a calendar day with spaces around it is kept, trimmed, in both files (review RB-3)', () => {
    const src = kbSource();
    kbRow(src, 'PG/major_customer/walmart-inc/FY2026').first_public_date = ' 2026-08-04 ';
    expect(linkById(kbMapOf(src).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ pair: true, quote: { publishedDate: '2026-08-04' } });
    const conn = source();
    const id = CONN_LINKS.find((l) => l.pair && l.named.passage === 'source_passage').linkId;
    const row = conn.connections.find((r) => r.link_id === id);
    const day = row.first_public_date;
    row.first_public_date = `  ${day}\t`;
    expect(linkById(connectionsMapOf(conn).links, id).named.publishedDate).toBe(day);
  });
  it('the control: a calendar day is kept as written', () => {
    expect(linkById(kbMapOf(kbSource()).links, 'PG/major_customer/walmart-inc/FY2026')).toMatchObject({ quote: { publishedDate: '2026-08-04' } });
  });
});
