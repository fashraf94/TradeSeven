// api/_utils/invitedPlayers/notice.test.js
//
// Beta task 2.4 (ruling R6 of 17 Dec 2026; the go of 18 Dec 2026, "The notice's contact"): the notice's words, word for
// word as the founder approved them (read here from the rulings saved in docs/audits/20261217_PHASE0_INVITED_PLAYERS.md),
// its one named contact, still the placeholder, and what that holds back: the notice is not shown and cannot be
// accepted. The real noticeContact.js, never mocked here. The route's rows (acceptance, the check, the record, on the
// strict database) are in api/forge/shared-research.invitedPlayers.route.test.js.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  NOTICE_VERSION, NOTICE_TITLE, NOTICE_BUTTON, NOTICE_CONTACT, NOTICE_CONTACT_PLACEHOLDER, PLAYER_NOTICES_COLLECTION,
  noticeParagraphsOf, noticeReady, noticeAcceptedBy, readNotice, assertNoticeAccepted, acceptNotice,
} from './notice.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RULINGS = path.resolve(HERE, '..', '..', '..', 'docs', 'audits', '20261217_PHASE0_INVITED_PLAYERS.md');

/** The notice as ruling R6 quotes it: the quoted block after "**R6. " in the rulings, its lines without the quote marks. */
function approvedNotice() {
  const doc = readFileSync(RULINGS, 'utf8').replace(/\r\n/g, '\n');
  const rulings = doc.slice(doc.indexOf('## The rulings of 17 Dec 2026'));
  const at = rulings.indexOf('- **R6. The notice, version 1, word for word**');
  expect(at).toBeGreaterThan(0);
  const r6 = rulings.slice(at);
  const lines = r6.split('\n');
  const start = lines.findIndex((l) => /^\s*> \*\*Before you start\*\*$/.test(l));
  const block = [];
  for (const l of lines.slice(start)) {
    if (!/^\s*>/.test(l)) break;
    block.push(l.replace(/^\s*>\s?/, ''));
  }
  return block.filter((l) => l.length > 0);
}

/** A database that throws when touched. */
const UNTOUCHABLE = new Proxy({}, { get(_, key) { throw new Error(`test: the database was touched (${String(key)})`); } });

describe('the words (ruling R6), word for word', () => {
  it('the title, the five paragraphs with the contact as it stands, and the button, as the ruling quotes them', () => {
    const approved = approvedNotice();
    expect(approved).toHaveLength(7);
    expect([`**${NOTICE_TITLE}**`, ...noticeParagraphsOf(), `**[ ${NOTICE_BUTTON} ]**`]).toEqual(approved);
  });
  it('the buy-or-sell clause is cut and the two providers are named', () => {
    const text = noticeParagraphsOf('x@example.test').join(' ');
    expect(text).not.toMatch(/buy or sell/i);
    expect(text).toContain('(Anthropic)');
    expect(text).toContain('(Exa)');
  });
  it('the contact is one named constant, and a given contact replaces the placeholder in its one sentence only', () => {
    const words = noticeParagraphsOf('removals@example.test');
    expect(words.filter((p) => p.includes('removals@example.test'))).toEqual(['To have what we keep deleted, write to removals@example.test. We will delete it and tell you when it is done.']);
    expect(words.join(' ')).not.toContain('[');
  });
  it('version 1, its record\'s collection', () => {
    expect(NOTICE_VERSION).toBe(1);
    expect(PLAYER_NOTICES_COLLECTION).toBe('playerNotices');
  });
});

describe('the notice must not be shown while its contact is the placeholder (the go of 18 Dec 2026)', () => {
  it('the contact is still the placeholder: no contact was given with the go (filling it in is the first go-live step)', () => {
    expect(NOTICE_CONTACT_PLACEHOLDER).toBe("[the founder's contact]");
    expect(NOTICE_CONTACT).toBe(NOTICE_CONTACT_PLACEHOLDER);
  });
  it('so the notice is not ready to be shown', () => {
    expect(noticeReady()).toBe(false);
    expect(noticeParagraphsOf().at(-1)).toContain(NOTICE_CONTACT_PLACEHOLDER);
  });
  it('and it cannot be accepted: 403 notice_needed, the database never touched', async () => {
    const err = await acceptNotice(UNTOUCHABLE, { uid: 'u2', version: NOTICE_VERSION, nowIso: '2026-12-18T15:00:00.000Z' }).catch((e) => e);
    expect(err).toMatchObject({ sharedResearch: true, status: 403, code: 'notice_needed', extra: { notice: { version: NOTICE_VERSION, accepted: false } } });
  });
  it.each([
    ['the placeholder', NOTICE_CONTACT_PLACEHOLDER, false],
    ['empty', '', false],
    ['spaces', '   ', false],
    ['another bracketed placeholder', '[a contact]', false],
    ['not a string', null, false],
    ['an address', 'removals@example.test', true],
  ])('ready for a contact that is %s: %s', (_, contact, ready) => {
    expect(noticeReady(contact)).toBe(ready);
  });
});

describe('the check', () => {
  const db = (record) => ({ collection: (name) => ({ doc: (id) => ({ get: async () => ({ exists: record !== null && name === 'playerNotices' && id === 'u2', data: () => record }) }) }) });
  it.each([
    ['no record', null, false],
    ['this player, the current version', { userId: 'u2', version: 1, acceptedAt: 'x' }, true],
    ['this player, an older version', { userId: 'u2', version: 0, acceptedAt: 'x' }, false],
    ['this player, the version as text', { userId: 'u2', version: '1', acceptedAt: 'x' }, false],
    ['another player\'s id in it', { userId: 'u3', version: 1, acceptedAt: 'x' }, false],
  ])('%s: accepted %s', async (_, record, accepted) => {
    expect(noticeAcceptedBy(record, 'u2')).toBe(accepted);
    expect(await readNotice(db(record), { uid: 'u2' })).toEqual({ version: 1, accepted });
    const checked = await assertNoticeAccepted(db(record), { uid: 'u2' }).catch((e) => e);
    if (accepted) expect(checked).toEqual({ version: 1, accepted: true });
    else expect(checked).toMatchObject({ status: 403, code: 'notice_needed', extra: { notice: { version: 1, accepted: false } } });
  });
});
