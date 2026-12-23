// src/components/CommandCenter/plansFixtures.test.js
//
// The Plans tab's fixtures stand in for the server, so what they borrow from it is held to it: the notice's words are the server's own
// (with a made-up contact in place of the one the founder has still to give).

import { describe, expect, it } from 'vitest';
import { FIXTURE_CONTACT, NOTICE_DUE } from './__fixtures__/plansFixtures';
import { NOTICE_BUTTON, NOTICE_TITLE, NOTICE_VERSION, noticeParagraphsOf } from '../../../api/_utils/invitedPlayers/notice.js';

describe('the Plans tab: words that are the server\'s stay the server\'s', () => {
  it('the notice in the fixtures is the server\'s, word for word', () => {
    expect(NOTICE_DUE).toEqual({ version: NOTICE_VERSION, accepted: false, ready: true, title: NOTICE_TITLE, paragraphs: noticeParagraphsOf(FIXTURE_CONTACT), button: NOTICE_BUTTON });
  });
});
