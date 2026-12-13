// scripts/peer-map/build-peer-map.test.js
//
// The peer map, first version (beta task 1.4) — THE RECORD AND ITS BUILD (build prompt §3.1, §3.4): the build is repeatable
// and pinned by hash; all 39 links are kept and marked; the nine links with a listed company at both ends give the
// accepted pairs and relations (the founder's rulings of 12 Dec 2026: an operator row makes no peer; the former name
// "Wal-Mart Stores, Inc." in the build script only); a passage that does not name the other company makes no pair; a
// passage that is not exact_quote_verified is never stored, and supporting_claims are never read; unknown fields are
// ignored; invisible format characters are stripped and nothing else changes.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import {
  SOURCE_FILE, SOURCE_SHA256, MODULE_FILE, USAGE, VERIFIED, FORMER_NAMES, RELATION_BY_ROLES, peerMapOf, renderPeerMapModule, buildPeerMapModule,
  strippedOf, main,
} from './build-peer-map.mjs';
import { PEER_MAP_META, PEER_MAP_LINKS } from '../../api/_utils/sharedResearch/peerMapData.js';
import { displayNameOf, namesStockOf } from '../../api/_utils/sharedResearch/form.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE_BYTES = readFileSync(path.join(REPO, SOURCE_FILE));
const source = () => JSON.parse(SOURCE_BYTES.toString('utf8'));
const linkById = (links, id) => links.find((l) => l.linkId === id);
const rowById = (src, id) => src.connections.find((r) => r.link_id === id);
const ZWSP = String.fromCodePoint(0x200b);
const NBSP = String.fromCodePoint(0xa0);
const silentIo = (over = {}) => {
  const log = [];
  return { log, io: { read: (f) => readFileSync(f), write: () => { throw new Error('test: nothing may be written'); }, log: (l) => log.push(l), error: (l) => log.push(`E:${l}`), ...over } };
};

describe('the build: repeatable, pinned by hash', () => {
  it('the committed source is the founder\'s file, byte for byte', () => {
    expect(createHash('sha256').update(SOURCE_BYTES).digest('hex')).toBe(SOURCE_SHA256);
    expect(SOURCE_BYTES.length).toBe(164646);
    expect(PEER_MAP_META.sourceSha256).toBe(SOURCE_SHA256);
  });
  it('two builds are the same bytes, and the committed module is what the script writes (--check)', () => {
    const a = buildPeerMapModule();
    expect(buildPeerMapModule()).toBe(a);
    expect(Buffer.from(a, 'utf8').equals(readFileSync(path.join(REPO, MODULE_FILE)))).toBe(true);
    const { io, log } = silentIo();
    expect(main(['--check'], io)).toBe(0);
    expect(log).toEqual([`${MODULE_FILE} matches.`]);
  });
  it('a source with another hash is refused: exit 1, nothing written, the hash named', () => {
    const { io, log } = silentIo({ read: (f) => (f.endsWith('.json') ? Buffer.concat([SOURCE_BYTES, Buffer.from(' ')]) : readFileSync(f)) });
    expect(main(['--write'], io)).toBe(1);
    expect(main(['--check'], io)).toBe(1);
    expect(log.every((l) => l.startsWith('E:peer map:') && l.includes(`not the pinned ${SOURCE_SHA256}`))).toBe(true);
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
  it('the module carries the file\'s own dates, never the day it was built', () => {
    expect(PEER_MAP_META).toMatchObject({ sourceFile: SOURCE_FILE, revision: '1.1', revisedOn: '2026-12-10', asOf: '2026-11-20' });
    expect(readFileSync(path.join(REPO, MODULE_FILE), 'utf8')).not.toMatch(/Generated:|20\d\d-\d\d-\d\dT/);
  });
});

describe('all 39 links, kept and marked', () => {
  it('every link of the file, in its order, each marked', () => {
    const src = source();
    expect(PEER_MAP_LINKS.map((l) => l.linkId)).toEqual(src.connections.map((r) => r.link_id));
    expect(PEER_MAP_META.counts).toEqual({ links: 39, twoEnded: 9, pairRows: 9, pairs: 8, pairsWithRelation: 4 });
    const why = {};
    for (const l of PEER_MAP_LINKS) why[l.why ?? 'pair'] = (why[l.why ?? 'pair'] ?? 0) + 1;
    expect(why).toEqual({ one_end: 30, pair: 9 });
  });
  it('a link with an ORG: end or none keeps both ends as the file gives them, and makes no pair', () => {
    const src = source();
    for (const l of PEER_MAP_LINKS.filter((x) => x.why === 'one_end')) {
      const row = rowById(src, l.linkId);
      expect(l.company).toEqual({ id: row.company_id, ticker: row.ticker });
      expect(l.other).toEqual(row.other_company_id || row.other_company_ticker ? { id: row.other_company_id || null, ticker: row.other_company_ticker || null } : null);
      expect(l).toMatchObject({ pair: false, whenChosen: null, role: row.role ?? null, otherRole: row.other_role ?? null, linkType: row.link_type, expiresOn: row.expires_on });
    }
  });
  it('a one-ended link keeps the passage that names its other end when that end is a listed company; an ORG: other end or none keeps none', () => {
    const named = PEER_MAP_LINKS.filter((x) => x.why === 'one_end' && x.named);
    expect(named.map((l) => [l.linkId, l.other.ticker, l.named.passage, l.named.publishedDate, l.named.quoteStatus])).toEqual([
      ['retail/ORG:TREEHOUSE/retail-ths-wmt', 'WMT', 'source_passage', '2025-02-14', VERIFIED],
    ]);
    expect(named[0].named.quote).toMatch(/our largest customer, Walmart Inc\. and its affiliates/);
    const orgOther = PEER_MAP_LINKS.filter((x) => x.why === 'one_end' && x.other && !x.other.ticker);
    expect(orgOther.map((l) => [l.other.id, l.named])).toEqual([['ORG:COOLIT', null], ['ORG:US-SIGNAL', null], ['ORG:AEP-OHIO', null], ['ORG:TREEHOUSE', null]]);
    expect(PEER_MAP_LINKS.filter((x) => x.why === 'one_end' && !x.other).every((l) => l.named === null)).toBe(true);
    // the reader still never returns it: it is not a pair
    expect(PEER_MAP_LINKS.filter((x) => x.named && !x.pair)).toHaveLength(1);
  });
  it('a one-ended link whose listed other end no verified passage names keeps none', () => {
    const src = source();
    const row = rowById(src, 'retail/ORG:TREEHOUSE/retail-ths-wmt');
    row.source_passage = 'Our largest customer accounted for about 24% of net sales.';
    for (const e of row.evidence ?? []) e.passage = row.source_passage;
    expect(linkById(peerMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'one_end', named: null });
  });
  it('the record is frozen', () => {
    expect(Object.isFrozen(PEER_MAP_LINKS)).toBe(true);
    expect(Object.isFrozen(PEER_MAP_LINKS[0].company)).toBe(true);
    expect(Object.isFrozen(PEER_MAP_META.counts)).toBe(true);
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
    expect(PEER_MAP_LINKS.filter((l) => l.twoEnded).map((l) => l.linkId)).toEqual(NINE.map((n) => n[0]));
  });
  it.each(NINE)('%s', (id, company, other, roles, linkType, passage, date, namedAs, whenChosen) => {
    const l = linkById(PEER_MAP_LINKS, id);
    const row = rowById(source(), id);
    expect(l).toMatchObject({ company: { id: company, ticker: company }, other: { id: other, ticker: other }, linkType, pair: true, why: null, whenChosen });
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
    expect(linkById(peerMapOf(src).links, row.link_id).whenChosen).toEqual({ AVGO: 'customer', META: 'supplier' });
    row.role = 'competitor';
    row.other_role = 'competitor';
    expect(linkById(peerMapOf(src).links, row.link_id).whenChosen).toEqual({ AVGO: 'competitor', META: 'competitor' });
  });
});

describe('reading the file strictly and forgivingly (rule 6)', () => {
  it('a row whose passages do not name the other company makes no pair', () => {
    const src = source();
    const row = rowById(src, 'retail/GIS/retail-gis-wmt');
    row.source_passage = 'Our largest customer accounted for about 21% of consolidated net sales.';
    for (const e of row.evidence) e.passage = 'Our largest customer accounted for about 21% of consolidated net sales.';
    expect(linkById(peerMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'other_not_named', named: null, whenChosen: null });
  });
  it('a passage that is not exact_quote_verified is never stored: the next verified one is, or none', () => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    row.quote_status = 'exact_quote_as_labeled_in_edition';
    const one = linkById(peerMapOf(src).links, row.link_id);
    expect(one.named.passage).toBe(row.evidence.find((e) => e.quote_status === VERIFIED && /Microsoft/.test(e.passage)).passage_id);
    expect(one.named.quoteStatus).toBe(VERIFIED);
    for (const e of row.evidence) e.quote_status = 'paraphrase';
    // named, but only in quotes that are not verified: no pair, nothing stored, and the mark says which
    expect(linkById(peerMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'named_unverified', named: null });
  });
  it('the former name is Walmart\'s alone: a row whose passages name only "Wal-Mart Stores, Inc." does not name Microsoft', () => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    row.source_passage = 'Wal-Mart Stores, Inc. signed a power agreement with Constellation.';
    for (const e of row.evidence) e.passage = row.source_passage;
    expect(linkById(peerMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'other_not_named', named: null });
  });
  it('a row whose two ends are one company makes no pair, though its passage names it', () => {
    const src = source();
    const row = rowById(src, 'ai-data-center-electricity/CEG/power-crane-ppa');
    Object.assign(row, { other_company_ticker: 'CEG', other_company_id: 'CEG' });
    expect(row.source_passage).toMatch(/Constellation/);
    expect(linkById(peerMapOf(src).links, row.link_id)).toMatchObject({ twoEnded: true, pair: false, why: 'same_company', named: null, whenChosen: null });
  });
  it('supporting_claims are never read, even when only they name the other company', () => {
    const src = source();
    const row = rowById(src, 'retail/GIS/retail-gis-wmt');
    const naming = 'Walmart Inc. and its affiliates accounted for 21% of consolidated net sales.';
    row.source_passage = 'Our largest customer accounted for 21% of consolidated net sales.';
    for (const e of row.evidence) e.passage = row.source_passage;
    row.supporting_claims = [{ claim_id: 'x', sources: [{ passage_id: 'p', source_url: 'https://example.com', source_public_date: '2026-01-01', quote_status: VERIFIED, passage: naming }] }];
    expect(linkById(peerMapOf(src).links, row.link_id)).toMatchObject({ pair: false, why: 'other_not_named' });
  });
  it('unknown fields, at the top, on a link and on a passage, are ignored: the same map', () => {
    const plain = peerMapOf(source());
    const src = source();
    src.new_top_field = { anything: [1, 2] };
    for (const row of src.connections) {
      row.new_link_field = 'ignored';
      for (const e of row.evidence ?? []) e.new_passage_field = 42;
    }
    expect(peerMapOf(src)).toEqual(plain);
    expect(renderPeerMapModule(peerMapOf(src))).toBe(renderPeerMapModule(plain));
  });
  it('a broken structure is refused: no list of connections, a link with no id, two links with one id', () => {
    expect(() => peerMapOf({})).toThrow('no list of connections');
    const noId = source();
    delete noId.connections[3].link_id;
    expect(() => peerMapOf(noId)).toThrow('connection 3 has no link_id');
    const twice = source();
    twice.connections[5].link_id = twice.connections[4].link_id;
    expect(() => peerMapOf(twice)).toThrow(`two connections share the link_id ${twice.connections[4].link_id}`);
  });
  it.each([['2027-02-30'], ['2027-13-01'], ['2027-02-32'], ['2027-00-10'], ['next spring'], [20270108], [null]])('a link whose expires_on is %j is kept, with none: never a reason to refuse the file', (bad) => {
    const src = source();
    rowById(src, 'retail/GIS/retail-gis-wmt').expires_on = bad;
    expect(linkById(peerMapOf(src).links, 'retail/GIS/retail-gis-wmt')).toMatchObject({ pair: true, expiresOn: null });
    expect(peerMapOf(src).links).toHaveLength(39);
  });
  it('a listed end whose id is not its bare ticker makes no pair', () => {
    const src = source();
    rowById(src, 'retail/GIS/retail-gis-wmt').other_company_id = 'ORG:walmart';
    expect(linkById(peerMapOf(src).links, 'retail/GIS/retail-gis-wmt')).toMatchObject({ pair: false, why: 'id_not_ticker' });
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
    const l = linkById(peerMapOf(src).links, row.link_id);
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
});
