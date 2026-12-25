// api/_utils/invitedPlayers/notice.test.js
//
// Beta task 2.4 (ruling R6 of 17 Dec 2026; the go of 18 Dec 2026, "The notice's contact"), and the notice's new words
// (version 2: the founder's approval of 24 Dec 2026, 3:02 PM CT; the build record
// docs/audits/20261224_NOTICE_V2_AND_PLAYER_COPY_BUILD.md): the notice's words, pinned here as text, word for word; its
// version; its one named contact, still the placeholder, and what that holds back: the notice is not shown and cannot
// be accepted. The real noticeContact.js, never mocked here. The route's rows (acceptance, the check, the record, on the
// strict database) are in api/forge/shared-research.invitedPlayers.route.test.js.

import { describe, it, expect } from 'vitest';
import {
  NOTICE_VERSION, NOTICE_TITLE, NOTICE_BUTTON, NOTICE_CONTACT, NOTICE_CONTACT_PLACEHOLDER, PLAYER_NOTICES_COLLECTION,
  noticeParagraphsOf, noticeReady, noticeAcceptedBy, readNotice, assertNoticeAccepted, acceptNotice, noticeViewOf,
} from './notice.js';

/** The approved words, version 2 (24 Dec 2026), as text. `{contact}` stands where the contact is written. */
const APPROVED_TITLE = 'Your work here is yours';
const APPROVED_BUTTON = 'Start';
const APPROVED_PARAGRAPHS = [
  'FantasyTrades is practice. No real money is used.',
  'What you make here is yours: the thoughts you type or drop in, the research your agent does for you, and the plans you follow. We save it so you can pick it up later, on any device. From a screenshot we save the words, not the picture.',
  'Want a copy? Ask and we send you a file of it, to use wherever you like. Want it gone? Ask and we delete it, and tell you when it is done. Either way, write to {contact}.',
  "To do the research, what you type or drop in goes to the company that runs your agent's AI model (Anthropic), and your words go to our search service (Exa).",
  'To make the agents better, the small team that builds FantasyTrades may read the research done here. In this pilot, nothing you write or find is shown to another player.',
];
const approvedWith = (contact) => APPROVED_PARAGRAPHS.map((p) => p.split('{contact}').join(contact));

/** A database that throws when touched. */
const UNTOUCHABLE = new Proxy({}, { get(_, key) { throw new Error(`test: the database was touched (${String(key)})`); } });

describe('the words (version 2, approved 24 Dec 2026), word for word', () => {
  it('the title and the button', () => {
    expect(NOTICE_TITLE).toBe(APPROVED_TITLE);
    expect(NOTICE_BUTTON).toBe(APPROVED_BUTTON);
  });
  it('the five paragraphs, each as approved, with the contact given', () => {
    expect(APPROVED_PARAGRAPHS).toHaveLength(5);
    expect([...noticeParagraphsOf('removals@example.test')]).toEqual(approvedWith('removals@example.test'));
    expect(Object.isFrozen(noticeParagraphsOf('removals@example.test'))).toBe(true);
  });
  it('and with the contact as it stands in the repository', () => {
    expect([...noticeParagraphsOf()]).toEqual(approvedWith(NOTICE_CONTACT));
  });
  it('the buy-or-sell clause stays cut and the two providers are named', () => {
    const text = noticeParagraphsOf('x@example.test').join(' ');
    expect(text).not.toMatch(/buy or sell/i);
    expect(text).toContain('(Anthropic)');
    expect(text).toContain('(Exa)');
  });
  it('the contact is one named constant: a given contact is written once, in the third paragraph and nowhere else', () => {
    const words = noticeParagraphsOf('removals@example.test');
    expect(words.map((p) => p.split('removals@example.test').length - 1)).toEqual([0, 0, 1, 0, 0]);
    expect(words[2]).toBe('Want a copy? Ask and we send you a file of it, to use wherever you like. Want it gone? Ask and we delete it, and tell you when it is done. Either way, write to removals@example.test.');
    expect(words.join(' ')).not.toContain('[');
  });
  it('version 2, its record\'s collection', () => {
    expect(NOTICE_VERSION).toBe(2);
    expect(PLAYER_NOTICES_COLLECTION).toBe('playerNotices');
  });
  it('no word of version 1 is left: its title, its button, and its sentences that were cut', () => {
    const all = [NOTICE_TITLE, NOTICE_BUTTON, ...noticeParagraphsOf('x@example.test')].join(' ');
    for (const old of ['Before you start', 'I understand', 'We keep what you type', 'To have what we keep deleted', 'can read them']) expect(all, old).not.toContain(old);
  });
});

describe('the notice must not be shown while its contact is the placeholder (the go of 18 Dec 2026)', () => {
  it('the contact is still the placeholder: no contact was given with the go (filling it in is the first go-live step)', () => {
    expect(NOTICE_CONTACT_PLACEHOLDER).toBe("[the founder's contact]");
    expect(NOTICE_CONTACT).toBe(NOTICE_CONTACT_PLACEHOLDER);
  });
  it('so the notice is not ready to be shown', () => {
    expect(noticeReady()).toBe(false);
    // the placeholder sits where the contact goes: the third paragraph (version 2)
    expect(noticeParagraphsOf().map((p) => p.includes(NOTICE_CONTACT_PLACEHOLDER))).toEqual([false, false, true, false, false]);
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

// Plans from a direction, session 2 (the screens' addition of 23 Dec 2026, point 3): "The note: `version`, `accepted`,
// `ready`, and `title`, `paragraphs` (a list of plain text) and `button` only when it is ready."
describe('the notice as the Plans tab\'s read carries it', () => {
  const CONTACT = 'removals@example.test';
  it('ready: the version, whether it was accepted, and the approved words', () => {
    expect(noticeViewOf({ version: 2, accepted: false }, CONTACT)).toEqual({
      version: 2, accepted: false, ready: true, title: 'Your work here is yours', paragraphs: approvedWith(CONTACT), button: 'Start',
    });
    expect(noticeViewOf({ version: 1, accepted: true }, CONTACT)).toMatchObject({ accepted: true, ready: true, title: NOTICE_TITLE, button: NOTICE_BUTTON });
    expect(noticeViewOf({ version: 1, accepted: false }, CONTACT).paragraphs).toHaveLength(5);
  });
  it('the paragraphs are a plain list of text, the caller\'s own copy', () => {
    const view = noticeViewOf({ version: 1, accepted: false }, CONTACT);
    expect(Array.isArray(view.paragraphs) && view.paragraphs.every((p) => typeof p === 'string')).toBe(true);
    expect(Object.isFrozen(view.paragraphs)).toBe(false);
    view.paragraphs.push('x');
    expect(noticeViewOf({ version: 1, accepted: false }, CONTACT).paragraphs).toHaveLength(5);
  });
  it.each([[NOTICE_CONTACT_PLACEHOLDER], [''], ['   '], ['write to [someone]'], [null], [42]])('not ready (the contact is %j): no title, no paragraph, no button, so the placeholder never reaches a screen', (contact) => {
    const view = noticeViewOf({ version: 1, accepted: false }, contact);
    expect(view).toEqual({ version: 1, accepted: false, ready: false });
    expect(JSON.stringify(view)).not.toContain('[');
  });
  it('the contact as it stands in the repository', () => {
    expect(noticeViewOf({ version: NOTICE_VERSION, accepted: false }).ready).toBe(noticeReady());
    expect(Object.hasOwn(noticeViewOf({ version: NOTICE_VERSION, accepted: false }), 'title')).toBe(noticeReady(NOTICE_CONTACT));
  });
  it('accepted is true only for true', () => {
    for (const v of [1, 'true', null, undefined, {}]) expect(noticeViewOf({ version: 1, accepted: v }, CONTACT).accepted).toBe(false);
  });
});

describe('the check', () => {
  const db = (record) => ({ collection: (name) => ({ doc: (id) => ({ get: async () => ({ exists: record !== null && name === 'playerNotices' && id === 'u2', data: () => record }) }) }) });
  it.each([
    ['no record', null, false],
    ['this player, the current version', { userId: 'u2', version: 2, acceptedAt: 'x' }, true],
    // an acceptance of version 1's words does not stand for version 2's: the player is asked again
    ['this player, version 1 (the words before 24 Dec 2026)', { userId: 'u2', version: 1, acceptedAt: 'x' }, false],
    ['this player, an older version still', { userId: 'u2', version: 0, acceptedAt: 'x' }, false],
    ['this player, a later version', { userId: 'u2', version: 3, acceptedAt: 'x' }, false],
    ['this player, the version as text', { userId: 'u2', version: '2', acceptedAt: 'x' }, false],
    ['another player\'s id in it', { userId: 'u3', version: 2, acceptedAt: 'x' }, false],
  ])('%s: accepted %s', async (_, record, accepted) => {
    expect(noticeAcceptedBy(record, 'u2')).toBe(accepted);
    expect(await readNotice(db(record), { uid: 'u2' })).toEqual({ version: 2, accepted });
    const checked = await assertNoticeAccepted(db(record), { uid: 'u2' }).catch((e) => e);
    if (accepted) expect(checked).toEqual({ version: 2, accepted: true });
    else expect(checked).toMatchObject({ status: 403, code: 'notice_needed', extra: { notice: { version: 2, accepted: false } } });
  });
});
