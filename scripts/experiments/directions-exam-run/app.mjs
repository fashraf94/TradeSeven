// scripts/experiments/directions-exam-run/app.mjs
//
// The directions-3 exam's run — THE APP'S OWN PIECES, loaded in one place. Called by the entry and by the harness's rows
// AFTER the process's environment is cleared and the stand-ins are declared (each run file declares its own): the route's
// handler, the app's reads of a run and of a form, and the app's own checks the print asks (the strict name test, the
// evidence's counts, a source's own date). Nothing is written again here: a page never says what the app would not.

import { existsSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { switchesNotHeld, wordingFlagsGiven } from './mocks.mjs';
import { seedDocsOf } from './run.mjs';
import { WORDING_FLAGS_FILE, wordingStateOf } from './wording.mjs';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** What the run needs of the app. Throws when a switch the sitting needs is not held on in this process. */
export async function loadApp({ repoRoot = REPO_ROOT } = {}) {
  const flags = await import('../../../src/config/sharedResearchFlags.js');
  const notHeld = switchesNotHeld(flags);
  if (notHeld.length > 0) throw new Error(`directions exam: this process does not hold ${notHeld.join(' and ')} on; nothing was sent`);
  const { default: handler } = await import('../../../api/forge/shared-research.js');
  const { resetUidRateLimits } = await import('../../../api/_utils/sharedResearch/gate.js');
  const { etDateOf } = await import('../../../api/_utils/sharedResearch/session.js');
  const { readInvestigation } = await import('../../../api/_utils/sharedResearch/store.js');
  const { companiesNamedBy, displayNameOf, namesStockOf, publishedDayOf, searchedUrlsOf } = await import('../../../api/_utils/sharedResearch/form.js');
  const { MODEL_PRICES } = await import('../../../api/_utils/sharedResearch/modelTurn.js');
  const { gameUniverse } = await import('../../../api/_utils/sharedResearch/companies.js');
  const { GAME_COMPANY_NAMES } = await import('../../../api/_utils/sharedResearch/gameCompanyNames.js');
  const { RESEARCH_SESSION_UNIVERSE, isResearchSession } = await import('../../../api/_utils/sharedResearch/sessionUniverse.js');
  const { readRun } = await import('../../../api/_utils/directionPlans/store.js');
  const { runStandingOf } = await import('../../../api/_utils/directionPlans/run.js');
  const { evidenceOf } = await import('../../../api/_utils/directionPlans/evidence.js');
  const { makeRaceFirestore } = await import('../../../api/_utils/directionPlans/__fixtures__/raceFirestore.js');
  const { IDEA_EVENTS_COLLECTION } = await import('../../../api/_utils/ideaEvents/model.js');
  const { FORM_AREA_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_WORDS_VERSION } = await import('../../../src/constants/sharedResearch.js');

  // asked once the route is loaded: the plain wording's switch as the app itself got it (mocks.mjs), or null where the app
  // never asked for it. The file on main and a switch the app does not read is "not recognised"
  const wording = wordingStateOf({ fileExists: existsSync(path.join(repoRoot, WORDING_FLAGS_FILE)), flags: wordingFlagsGiven() });

  const makeStore = () => {
    const env = makeRaceFirestore(seedDocsOf(GAME_COMPANY_NAMES));
    // the app's own account of each step of one form, in order: what its checks took out is kept there and nowhere else
    const eventsOf = (sessionId) => [...env.store].filter(([p, d]) => p.startsWith(`${IDEA_EVENTS_COLLECTION}/`) && d?.sessionId === sessionId).map(([, d]) => d)
      .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0) || (a.rank ?? 0) - (b.rank ?? 0));
    return { db: env.db, eventsOf };
  };
  return {
    drive: { handler, resetUidRateLimits, makeStore, readRun, runStandingOf, readInvestigation, isResearchSession, idOf: randomUUID },
    tools: {
      listOf: (s) => (typeof s !== 'string' ? 'none' : gameUniverse.has(s) ? 'game' : RESEARCH_SESSION_UNIVERSE.has(s) ? 'research' : 'none'),
      nameOf: (s) => displayNameOf(s, GAME_COMPANY_NAMES), companiesNamedIn: (text) => companiesNamedBy(text, { universe: RESEARCH_SESSION_UNIVERSE, names: GAME_COMPANY_NAMES }),
      namesStockOf, searchedUrlsOf, publishedDayOf, evidenceOf, dayOf: etDateOf,
    },
    prices: MODEL_PRICES,
    versions: { read: FORM_READ_WORDS_VERSION, area: FORM_AREA_WORDS_VERSION, form: FORM_WORDS_VERSION },
    wording,
    switches: { form: flags.SHARED_RESEARCH_FORM_MODE, list: flags.SHARED_RESEARCH_UNIVERSE_MODE },
  };
}
