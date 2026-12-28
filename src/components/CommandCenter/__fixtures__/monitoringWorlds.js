// src/components/CommandCenter/__fixtures__/monitoringWorlds.js
//
// Monitoring in tabs — THE EXAMPLES AS THE SCREENS HOLD THEM. monitoringAnswers.json keeps what the server sends an invited player; here each one
// goes through the service's own reading (services/directionPlansService.js), so a model or a part is never tested on an answer the service
// would not hand on. The test file stands in for the network (utils/fetchWithAuth) and passes its stand-in as `net`.

import { answers as ANSWERS, worlds as WORLDS } from './monitoringAnswers.json';
import { etMarketDate } from '../hub/activityDates';

const reply = (body) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => structuredClone(body) });

/**
 * @param {object} service        services/directionPlansService.js
 * @param {{ next: any }} net     the stand-in: its `next` is the response the next request gets
 * @returns {Promise<{ worlds: object, answers: object }>}  by name: `{ now, today, row, panel, replay, code }` and `{ panel, done }`
 */
export async function readWorlds(service, net) {
  const [worlds, answers] = [{}, {}];
  for (const [name, { now, row, panel, replay }] of Object.entries(WORLDS)) {
    net.next = reply({ panel });
    const read = await service.readPlanPanel({ planId: panel.planId });
    net.next = reply(replay ?? { patternReplay: null, code: 'off' });
    const kept = replay ? await service.readPatternReplay({ planId: panel.planId }) : { replay: null, code: null };
    worlds[name] = { now, today: etMarketDate(Date.parse(now)), row: service.plansViewOf({ rows: [row] }).rows[0], panel: read.panel, replay: kept.replay, code: kept.code };
  }
  for (const [name, { panel, done }] of Object.entries(ANSWERS)) {
    net.next = reply({ panel, done });
    const read = await service.answerPlanPanel({ op: done.op, planId: panel.planId, updateId: 'upd', mark: done.mark, rev: 2, requestId: 'press' });
    answers[name] = { panel: read.panel, done: read.done };
  }
  return { worlds, answers };
}
