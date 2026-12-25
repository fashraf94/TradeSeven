// scripts/experiments/offered-directions-run/print.mjs
//
// Offered directions (pilot build S2), the run stop — THE PAGES, from the forms' records. Pure: no file is read or
// written here.
//
//   the first paragraph   names every text that was not read as a direction, or that brought back fewer than two of the
//                         game's companies, in either run; and every text that did not run whole
//   the owner's print     for the exam's owner: each form's route, and each company in order with its role and its
//                         reason code. It holds company names and the model's own lines, so it is written OUTSIDE the
//                         repository and shown in the chat report only, never committed
//   the counts page       counts and catalogue ids only: no company's name or symbol, no model sentence. The one page
//                         a committed record may carry. For each text and run: the route, how many of the game's
//                         companies came back, and what the link step did with the names that waited
//
// A FORM RAN WHOLE when its read gave a reading and, for a direction, its area step ran and, where names waited for a
// link, its link step ran too. A read that gave no reading (a timeout, a refusal, a reply cut off), an area step whose
// call failed and a link step whose call failed are failed calls: such a form DID NOT RUN WHOLE and is named with its
// reason. A form whose read or area step failed is never counted as "not a direction" or as "fewer than two". A form
// whose area step ran and whose LINK step then failed or was not sent keeps its area step's counts: it is named as
// not whole AND, where its area step proposed fewer than two of the game's companies, as "fewer than two" (the bar
// reads the area step, which ran).
//
// "BROUGHT BACK", as these pages count it: the companies the area step proposed (its candidates, and the ones it named
// that wait for a link), each counted once, that are on the game's list. Names kept only as context (buyers, partners,
// competitors) are shown in the owner's print and counted apart. All three counts are on the counts page for every
// form, so the bar can be read another way without a second run. THEY ARE READ FROM THE FORM AS ITS AREA STEP LEFT IT,
// with or without a link step after it: the bar means what it meant in the first run.
//
// THE LINK STEP (the plan thread's page of 24 Dec 2026, section 4) is counted apart: how many ran, how many names waited
// before it and after it, what each name that waited became (a candidate, still waiting, context with its reason code,
// or left out when the form's context was full), and how many candidates each form kept after its last step.

/** A form's companies, in the order the form holds them: candidates, then the ones waiting for a link, then context. */
export function namesOf(stored) {
  const row = (where, c, code) => ({ where, symbol: typeof c?.symbol === 'string' ? c.symbol : null, name: typeof c?.name === 'string' ? c.name : null, role: c?.role ?? null, code });
  return [
    ...(stored?.candidates ?? []).map((c) => row('candidate', c, c?.linkFound ?? 'kept')),
    ...(stored?.pending ?? []).map((c) => row('waiting_for_link', c, c?.reason ?? 'waiting')),
    ...(stored?.context ?? []).map((c) => row('context', c, c?.detail ? `${c.reason}:${c.detail}` : (c?.reason ?? 'context'))),
  ];
}

const RAN_WHOLE = new Set(['after_area_step', 'after_link_step', 'not_read_as_a_direction']);

/** The form as its area step left it: the record's own snapshot when a link step was driven after it, else the form stored. */
export const afterAreaOf = (record) => record?.afterArea ?? record?.stored ?? null;

/** One form's facts: what ran, how it was read, and its counts. `gameHas(symbol)`: is it on the game's list? */
export function factsOf(record, gameHas) {
  // the form as its area step left it (what the bar has always read), and as its last step left it (the same form when
  // no link step was driven)
  const names = namesOf(afterAreaOf(record));
  const last = namesOf(record.stored);
  const onGame = (rows) => new Set(rows.filter((r) => r.symbol && gameHas(r.symbol)).map((r) => r.symbol)).size;
  const route = record.read?.route ?? null;
  // the read ran when its call was sent, the route answered, and the model's reply was a reading
  const readRan = Boolean(record.read) && record.read.status === 200 && !record.read.notSent && Boolean(route) && !route.failed && route.overrode !== 'read_failed';
  // the area step ran: the driver says so, and a record written before it said so ended there
  const areaRan = record.area?.ran === true || record.stop === 'after_area_step';
  const proposed = names.filter((r) => r.where !== 'context');
  const held = (rows, where) => rows.filter((r) => r.where === where);
  // the link step was asked for when the route's own next step after the area step was `link`
  const link = record.link ?? null;
  const became = (what) => (Array.isArray(link?.became) ? link.became : []).filter((b) => b?.became === what).length;
  return {
    id: record.id, run: record.run, stop: record.stop, ranWhole: RAN_WHOLE.has(record.stop),
    readRan, readAs: readRan ? (route.kind ?? null) : null, direction: readRan ? route.kind === 'direction' : null,
    areaRan, areaFailed: String(record.stop).startsWith('area_step_failed'),
    candidates: held(names, 'candidate').length, waiting: held(names, 'waiting_for_link').length, context: held(names, 'context').length,
    gameProposed: areaRan ? onGame(proposed) : null, gameKept: areaRan ? onGame(held(names, 'candidate')) : null, gameAll: areaRan ? onGame(names) : null,
    linkAsked: Boolean(link), linkRan: record.stop === 'after_link_step', linkFailed: String(record.stop).startsWith('link_step_failed'),
    waitedBefore: areaRan ? held(names, 'waiting_for_link').length : null, waitedAfter: areaRan ? held(last, 'waiting_for_link').length : null,
    becameCandidate: became('candidate'), becameContext: became('context'), stillWaiting: became('still_waiting'), leftOut: became('left_out'),
    keptLast: areaRan ? held(last, 'candidate').length : null, gameKeptLast: areaRan ? onGame(held(last, 'candidate')) : null,
    list: record.open?.list ?? record.stored?.list ?? null, marketAsks: record.marketAsks ?? 0, chargedUsd: record.chargedUsd ?? 0,
    modelCalls: (record.sends ?? []).filter((s) => s.sent).length, searches: (record.searches ?? []).filter((s) => s.sent).length,
  };
}

/** What the link steps did, over the forms that asked for one: numbers only. Null when no form asked for one. */
export function linkTallyOf(facts) {
  const asked = facts.filter((f) => f.linkAsked);
  if (asked.length === 0) return null;
  const sum = (k) => asked.reduce((a, f) => a + (f[k] ?? 0), 0);
  return {
    asked: asked.length, ran: asked.filter((f) => f.linkRan).length, failed: asked.filter((f) => f.linkFailed).length,
    waited: sum('waitedBefore'), candidates: sum('becameCandidate'), context: sum('becameContext'), stillWaiting: sum('stillWaiting'), leftOut: sum('leftOut'),
  };
}
const s = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** "of 3 names that waited for a link: 1 became a candidate, 2 went to context, 0 still wait", from a tally or one form's facts. */
const becameLine = (t) => `of ${s(t.waited, 'name', 'names')} that waited for a link: ${t.candidates} became ${t.candidates === 1 ? 'a candidate' : 'candidates'}, ${t.context} went to context, ${t.stillWaiting} still ${t.stillWaiting === 1 ? 'waits' : 'wait'}${t.leftOut ? `, ${t.leftOut} ${t.leftOut === 1 ? 'was' : 'were'} left out (the form's context was full)` : ''}`;

/** A stop's or a route's name as a page may carry it: letters, digits and underscores (a code, never a sentence). */
const code = (v) => String(v ?? 'not_started').replace(/[^A-Za-z0-9_]+/g, '_').slice(0, 80);

/**
 * The texts the pages name, by catalogue id, each with the runs it is named for. `runs`: the runs that were planned.
 *   notDirection  the form ran whole and the read was not a direction
 *   fewerThanTwo  the area step ran and proposed fewer than two of the game's companies
 *   didNotRun     the form left a record that says it did not run whole, with where it stopped
 *   noRecord      a planned form that left no record at all: never started, or under way when the run stopped on an
 *                 error of its own
 *   unread        a form whose record was written and could not be read back for the pages (`unread`: each as
 *                 { id, run }): it ran, so it is not said to have left no record
 */
export function flaggedOf(facts, entries, runs = [1, 2], unread = []) {
  const by = (pick) => entries.map((e) => ({ id: e.id, runs: facts.filter((f) => f.id === e.id && pick(f)).map((f) => f.run).sort((a, b) => a - b) })).filter((x) => x.runs.length > 0);
  return {
    notDirection: by((f) => f.ranWhole && f.direction === false),
    fewerThanTwo: by((f) => f.areaRan && f.gameProposed < 2),
    didNotRun: entries.map((e) => ({ id: e.id, runs: facts.filter((f) => f.id === e.id && !f.ranWhole).map((f) => `${f.run} (${code(f.stop)})`) })).filter((x) => x.runs.length > 0),
    noRecord: entries.map((e) => ({ id: e.id, runs: runs.filter((run) => !facts.some((f) => f.id === e.id && f.run === run) && !unread.some((u) => u.id === e.id && u.run === run)) })).filter((x) => x.runs.length > 0),
    unread: entries.map((e) => ({ id: e.id, runs: unread.filter((u) => u.id === e.id).map((u) => u.run).sort((a, b) => a - b) })).filter((x) => x.runs.length > 0),
  };
}

const list = (rows, runsOf = (r) => r.runs.join(' and ')) => rows.map((r) => `\`${r.id}\` (run ${runsOf(r)})`).join(', ');

/** What a run asked for fewer runs than the run stop is made of says, on both pages; null when it was asked for them all. */
function runsNotAskedLine(runs, allRuns) {
  const left = allRuns.filter((r) => !runs.includes(r));
  return left.length ? `This run was asked for run ${runs.join(' and ')} only; run ${left.join(' and ')} was not asked for and was not run.` : null;
}

/**
 * The report's first paragraph. Every planned form is accounted for: it ran whole, it is named with where it stopped,
 * it is named as having left no record, or it is named as having left one the pages could not read.
 *   dry            a dry run's answers are made up, and the paragraph says so
 *   runs           the runs that were planned
 *   crashed        the run stopped on an error of its own (its words), and the paragraph says that first
 *   under          the form that was under way when it did: { id, run }
 *   catalogueSize  how many texts the catalogue holds; a run asked for fewer says so
 *   allRuns        the runs the run stop is made of; a run asked for fewer says which it was not asked for
 *   unread         the forms whose record could not be read back for the pages: [{ id, run }]
 */
export function firstParagraphOf(facts, entries, { dry = false, runs = [1, 2], allRuns = [1, 2], crashed = null, under = null, unread = [], catalogueSize = entries.length } = {}) {
  const flagged = flaggedOf(facts, entries, runs, unread);
  const planned = entries.length * runs.length;
  const whole = facts.filter((f) => f.ranWhole).length;
  const part = entries.length < catalogueSize;
  const fewerRuns = runsNotAskedLine(runs, allRuns);
  const parts = [];
  if (dry) parts.push('THIS WAS A DRY RUN: every answer below is made up, no request left the machine, and nothing about any text is learned from it.');
  if (crashed) parts.push(`THE RUN STOPPED ON AN ERROR OF ITS OWN (${crashed}): what follows covers only the forms that left a record before it.`);
  if (part) parts.push(`This run was asked for ${entries.length} of the catalogue's ${catalogueSize} texts; the others were not run.`);
  if (fewerRuns) parts.push(fewerRuns);
  parts.push(`${whole} of ${planned} forms ran whole.`);
  // a form whose record could not be read may have run its read and its area step: "every text" is then said only of
  // the records that could be read
  const ofRead = flagged.unread.length ? ', among the records that could be read,' : '';
  parts.push(flagged.notDirection.length ? `Not read as a direction: ${list(flagged.notDirection)}.` : `Every text whose read ran${ofRead} was read as a direction.`);
  parts.push(flagged.fewerThanTwo.length ? `Brought back fewer than two of the game's companies: ${list(flagged.fewerThanTwo)}.` : `Every text whose area step ran${ofRead} brought back at least two of the game's companies.`);
  // the link steps, in numbers, when any form's next step after the area step was a link step
  const links = linkTallyOf(facts);
  if (links) parts.push(`Link steps: ${links.ran} ran of the ${s(links.asked, 'form', 'forms')} with names waiting${links.failed ? ` (${links.failed} failed)` : ''}; ${becameLine(links)}.`);
  if (flagged.didNotRun.length) parts.push(`Did not run whole: ${list(flagged.didNotRun, (r) => r.runs.join('; run '))}.`);
  if (flagged.noRecord.length) parts.push(`Left no record (never started, or under way when the run stopped): ${list(flagged.noRecord)}.`);
  if (flagged.unread.length) parts.push(`Left a record the pages could not read, and may have been charged for: ${list(flagged.unread)}.`);
  if (under) parts.push(`Under way when the run stopped, and it may have been charged for: \`${under.id}\` (run ${under.run}).`);
  if (!flagged.didNotRun.length && !flagged.noRecord.length && !flagged.unread.length) parts.push(part || fewerRuns ? 'No text that was asked for was left out.' : 'No text was left out.');
  return parts.join(' ');
}

const usd = (n) => `$${(Number(n) || 0).toFixed(4)}`;
const cell = (v) => String(v ?? '—').replace(/\|/g, '/').replace(/\s+/g, ' ').trim() || '—';
const before = (ledger) => ledger.spentBeforeMicros ?? 0;

/**
 * The print for the exam's owner. Company names and the model's own lines: OUTSIDE the repository only.
 * @param {Array<object>} records  the forms' records, in the order they ran
 */
export function ownerPrintOf(records, entries, gameHas, meta) {
  const facts = records.map((r) => factsOf(r, gameHas));
  const out = [
    '# Offered directions, the run stop: the print for the exam\'s owner',
    '',
    '**Not for the repository.** This page holds company names and the model\'s own lines. It is kept outside the repository and shown in the chat report only.',
    '',
    firstParagraphOf(facts, entries, meta),
    '',
    `Run: ${meta.name}. Mode: ${meta.dry ? 'dry' : 'real'}. Started ${meta.startedAt}. Catalogue version ${meta.catalogueVersion}. The form's list for every form: ${[...new Set(facts.map((f) => f.list).filter(Boolean))].join(', ') || 'not opened'}.`,
    `Spend: this run ${usd(meta.ledger.spentMicros / 1e6)} (model ${usd(meta.ledger.modelMicros / 1e6)} over ${meta.ledger.calls} calls; search ${usd(meta.ledger.searchMicros / 1e6)} over ${meta.ledger.searches} searches); earlier real runs ${usd(before(meta.ledger) / 1e6)}; together ${usd((meta.ledger.spentMicros + before(meta.ledger)) / 1e6)} of a cap of ${usd(meta.ledger.capUsd)}.${meta.halt ? ` The run halted: ${meta.halt}.` : ''}`,
    '',
    'For each form: the route the read gave, then each company in the order the form held it AFTER ITS AREA STEP. "on the game\'s list" is the game\'s 228. A reason code is the form\'s own: how a candidate\'s link was found, why a name waits for a link, or why a name is context only. Where names waited and the link step was asked for, the last column says what each of them became after it: a candidate, still waiting, context with its reason code, or left out.',
    '',
  ];
  for (const e of entries) {
    out.push(`## \`${e.id}\`: ${e.text}`, '');
    for (const r of records.filter((x) => x.id === e.id)) {
      const f = factsOf(r, gameHas);
      out.push(`### Run ${r.run}: ${r.stop}`, '');
      const route = r.read?.route ?? null;
      const noReading = Boolean(route) && (Boolean(route.failed) || route.overrode === 'read_failed');
      // `said`: the model's own reading; the route is what the form's code made of it (`overrode`: why they differ)
      const head = f.readRan ? `**${f.readAs ?? 'none recorded'}**`
        : noReading ? `the read gave no reading (${cell(route.failed)}). The form was filed as "${cell(route.kind)}" by default, which is not a reading of the text`
          : 'the read did not run';
      const said = route?.said ? ` (the model said ${cell(route.said)}${route.overrode ? `; code overrode it: ${cell(route.overrode)}` : ''})` : '';
      const area = route?.area ? `; area words: "${cell(route.area)}"` : '';
      const line = route?.line ? `; the model's line on its read: "${cell(route.line)}"` : '';
      out.push(`- Route: ${head}${said}${area}${line}`);
      const atArea = afterAreaOf(r);
      if (f.areaRan) out.push(`- Area step: ran; form now ${cell(atArea?.state)}, next ${cell(atArea?.next)}. Companies on the game's list: ${f.gameProposed} proposed (${f.gameKept} kept as candidates), ${f.gameAll} counting context.`);
      else if (f.areaFailed) out.push(`- Area step: its call failed (${cell(r.area?.failedWhy)}). Nothing is counted for it.`);
      // the link step: what became of the names that waited, and what the form kept after its last step
      const mine = { waited: f.waitedBefore ?? 0, candidates: f.becameCandidate, context: f.becameContext, stillWaiting: f.stillWaiting, leftOut: f.leftOut };
      const atEnd = `Candidates kept after the last step: ${f.keptLast} (${f.gameKeptLast} on the game's list).`;
      if (f.linkRan) out.push(`- Link step: ran; form now ${cell(r.stored?.state)}, next ${cell(r.stored?.next)}; ${becameLine(mine)}. ${atEnd}`);
      else if (f.linkFailed) out.push(`- Link step: its call failed (${cell(r.link?.failedWhy)}); ${becameLine(mine)}. ${atEnd}`);
      else if (f.linkAsked) out.push(`- Link step: asked for, and it did not run whole (${cell(r.stop)}); ${becameLine(mine)}. ${atEnd}`);
      else if (f.areaRan) out.push(`- Link step: none. ${f.waitedBefore ? `${s(f.waitedBefore, 'name', 'names')} waited for a link and no link step was driven.` : 'Nothing waited for a link after the area step.'}`);
      const names = namesOf(atArea);
      // what a name that waited became, by its symbol (a name that waits always has one)
      const became = (n) => (Array.isArray(r.link?.became) ? r.link.became : []).find((b) => (b?.symbol && n.symbol ? b.symbol === n.symbol : b?.name === n.name)) ?? null;
      if (names.length) {
        out.push('', `| # | Company | Symbol | On the game's list | Held as | Role | Reason code |${f.linkAsked ? ' After the link step |' : ''}`, `|---|---|---|---|---|---|---|${f.linkAsked ? '---|' : ''}`);
        names.forEach((n, i) => {
          const b = f.linkAsked && n.where === 'waiting_for_link' ? became(n) : null;
          out.push(`| ${i + 1} | ${cell(n.name)} | ${cell(n.symbol)} | ${n.symbol && gameHas(n.symbol) ? 'yes' : 'no'} | ${n.where} | ${cell(n.role)} | ${cell(n.code)} |${f.linkAsked ? ` ${b ? `${cell(b.became)} (${cell(b.code)})` : '—'} |` : ''}`);
        });
      } else if (f.areaRan) out.push('- No company was named.');
      out.push('');
    }
  }
  return `${out.join('\n')}\n`;
}

const num = (v) => (v === null || v === undefined ? '—' : String(v));

/** The counts page: counts and catalogue ids only. No company, no symbol, no model sentence. */
export function countsPageOf(facts, entries, meta) {
  const runs = [...new Set([...(meta.runs ?? []), ...facts.map((f) => f.run)])].sort((a, b) => a - b);
  const flagged = flaggedOf(facts, entries, runs, meta.unread ?? []);
  const n = (pick) => facts.filter(pick).length;
  const total = (k) => facts.reduce((a, f) => a + (f[k] ?? 0), 0);
  const ids = (rows) => (rows.length ? rows.map((r) => `\`${r.id}\` (run ${Array.isArray(r.runs) ? r.runs.join(', ') : r.runs})`).join(', ') : 'none');
  const catalogueSize = meta.catalogueSize ?? entries.length;
  const fewerRuns = runsNotAskedLine(meta.runs ?? runs, meta.allRuns ?? [1, 2]);
  const out = [
    '# Offered directions, the run stop: counts',
    '',
    `Mode: ${meta.dry ? 'dry (made-up answers, no request left the machine)' : 'real'}. Run: ${meta.name}. Catalogue version ${meta.catalogueVersion}.`,
    ...(entries.length < catalogueSize ? ['', `This run was asked for ${entries.length} of the catalogue's ${catalogueSize} texts; the others were not run.`] : []),
    ...(fewerRuns ? ['', fewerRuns] : []),
    ...(meta.crashed ? ['', 'The run stopped on an error of its own: these counts cover only the forms that left a record before it.'] : []),
    '',
    '| What | Count |',
    '|---|---|',
    `| Forms planned | ${meta.planned} |`,
    `| Forms that ran whole | ${n((f) => f.ranWhole)} |`,
    `| Reads that gave a reading | ${n((f) => f.readRan)} |`,
    `| Read as a direction | ${n((f) => f.direction === true)} |`,
    `| Read as something else | ${n((f) => f.direction === false)} |`,
    `| Area steps that ran | ${n((f) => f.areaRan)} |`,
    `| Area steps whose call failed | ${n((f) => f.areaFailed)} |`,
    `| Area steps with two or more of the game's companies proposed | ${n((f) => f.areaRan && f.gameProposed >= 2)} |`,
    `| Area steps with fewer than two | ${n((f) => f.areaRan && f.gameProposed < 2)} |`,
    `| Area steps that left nothing waiting for a link | ${n((f) => f.areaRan && f.waitedBefore === 0)} |`,
    `| Link steps asked for (names waited after the area step) | ${n((f) => f.linkAsked)} |`,
    `| Link steps that ran | ${n((f) => f.linkRan)} |`,
    `| Link steps whose call failed | ${n((f) => f.linkFailed)} |`,
    `| Link steps that did not run whole for another reason | ${n((f) => f.linkAsked && !f.linkRan && !f.linkFailed)} |`,
    `| Names waiting for a link, before the link steps | ${total('waitedBefore')} |`,
    `| Names waiting for a link, after the last step | ${total('waitedAfter')} |`,
    `| Names that waited and became candidates | ${total('becameCandidate')} |`,
    `| Names that waited and went to context | ${total('becameContext')} |`,
    `| Names that waited and were left out (the form's context was full) | ${total('leftOut')} |`,
    `| Model calls sent | ${meta.ledger.calls} |`,
    `| Searches sent | ${meta.ledger.searches} |`,
    `| Calls not sent | ${meta.ledger.notSent.length} |`,
    `| Price reads asked for | ${facts.reduce((a, f) => a + f.marketAsks, 0)} |`,
    `| Requests the guard let through | ${meta.guard.allowed} |`,
    `| Requests the guard refused | ${meta.guard.refused.length} |`,
    `| Spend, model | ${usd(meta.ledger.modelMicros / 1e6)} |`,
    `| Spend, search | ${usd(meta.ledger.searchMicros / 1e6)} |`,
    `| Spend, this run | ${usd(meta.ledger.spentMicros / 1e6)} |`,
    `| Spend, earlier real runs | ${usd(before(meta.ledger) / 1e6)} |`,
    `| Cap, over every real run | ${usd(meta.ledger.capUsd)} |`,
    '',
    `Halt: ${meta.halt ?? 'none'}.`,
    '',
    `Texts not read as a direction, by catalogue id: ${ids(flagged.notDirection)}.`,
    '',
    `Texts that brought back fewer than two of the game's companies, by catalogue id: ${ids(flagged.fewerThanTwo)}.`,
    '',
    `Texts that did not run whole, by catalogue id: ${ids(flagged.didNotRun)}.`,
    '',
    `Texts with a planned form that left no record (never started, or under way when the run stopped), by catalogue id: ${ids(flagged.noRecord)}.`,
    '',
    `Texts with a form whose record the pages could not read, by catalogue id: ${ids(flagged.unread)}.`,
    ...(meta.under ? ['', `Under way when the run stopped, and it may have been charged for: \`${meta.under.id}\` (run ${meta.under.run}).`] : []),
    '',
    '## Candidates kept after the last step',
    '',
    'Forms whose area step ran, by how many candidates the form kept after its last step (the link step where one ran, else the area step). A form keeps at most three.',
    '',
    '| Candidates kept | Forms, counting every company on the form\'s list | Forms, counting the game\'s companies only |',
    '|---|---|---|',
    ...[0, 1, 2, 3].map((k) => `| ${k} | ${n((f) => f.areaRan && f.keptLast === k)} | ${n((f) => f.areaRan && f.gameKeptLast === k)} |`),
    '',
    '## Each text, each run',
    '',
    'The route is what the form made of the read. The three counts are companies on the game\'s list, AS THE AREA STEP LEFT THE FORM: proposed (candidates and names waiting for a link, each once: the bar), kept as candidates, and proposed or context together. Then the link step: how many names waited for a link (on any list), whether a link step ran (none: nothing waited), how many still wait after the last step, and how many of the game\'s companies the form kept as candidates at the end. A dash: that step did not run.',
    '',
    '| Catalogue id | Run | Where the form ended | Route | Proposed | Kept | With context | Waiting | Link step | Still waiting | Kept at the end |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  const linkCell = (f) => (!f || !f.areaRan ? '—' : f.linkRan ? 'ran' : f.linkFailed ? 'failed' : f.linkAsked ? 'not_whole' : 'none');
  for (const e of entries) {
    for (const run of runs) {
      const f = facts.find((x) => x.id === e.id && x.run === run) ?? null;
      // a form whose record was written and could not be read back did start: the table says so
      const notRead = (meta.unread ?? []).some((u) => u.id === e.id && u.run === run);
      out.push(`| \`${e.id}\` | ${run} | ${notRead ? 'record_not_read' : code(f?.stop)} | ${f?.readRan ? code(f.readAs) : '—'} | ${num(f?.gameProposed)} | ${num(f?.gameKept)} | ${num(f?.gameAll)} | ${num(f?.waitedBefore)} | ${linkCell(f)} | ${num(f?.waitedAfter)} | ${num(f?.gameKeptLast)} |`);
    }
  }
  out.push('');
  return `${out.join('\n')}\n`;
}
