// src/components/CommandCenter/plansFixtures.test.js
//
// The Plans tab's fixtures stand in for the server, so what they borrow from it is held to it: the notice's words are the server's own
// (with a made-up contact in place of the one the founder has still to give).

import { describe, expect, it } from 'vitest';
import { FIXTURE_CONTACT, NOTICE_DUE, PLANS_ANSWERS } from './__fixtures__/plansFixtures';
import { RUN_FOUND_ONE, RUN_FOUND_SEVERAL } from '../../../api/_utils/directionPlans/lines.js';
import { namedViewOf } from '../../../api/_utils/directionPlans/named.js';
import { NOTICE_BUTTON, NOTICE_TITLE, NOTICE_VERSION, noticeParagraphsOf } from '../../../api/_utils/invitedPlayers/notice.js';

describe('the Plans tab: words that are the server\'s stay the server\'s', () => {
  it('the notice in the fixtures is the server\'s, word for word', () => {
    expect(NOTICE_DUE).toEqual({ version: NOTICE_VERSION, accepted: false, ready: true, title: NOTICE_TITLE, paragraphs: noticeParagraphsOf(FIXTURE_CONTACT), button: NOTICE_BUTTON });
  });
  it('the companies a run found, with what a tap on each writes, and the line over them are the server\'s', () => {
    for (const [{ run }, line] of [[PLANS_ANSWERS.runFound, RUN_FOUND_SEVERAL], [PLANS_ANSWERS.runFoundOne, RUN_FOUND_ONE]]) {
      expect(run.named).toEqual(namedViewOf({ named: run.named.map(({ symbol, name }) => ({ symbol, name })) }, 'uid-A'));
      expect(run.message).toBe(line);
    }
  });
});
