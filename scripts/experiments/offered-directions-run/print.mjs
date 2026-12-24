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
//                         a committed record may carry. For each text and run: the route, and how many of the game's
//                         companies came back
//
// A FORM RAN WHOLE when its read gave a reading and, for a direction, its area step ran. A read that gave no reading (a
// timeout, a refusal, a reply cut off) and an area step whose call failed are failed calls: such a form DID NOT RUN
// WHOLE, is named with its reason, and is never counted as "not a direction" or as "fewer than two".
//
// "BROUGHT BACK", as these pages count it: the companies the area step proposed (its candidates, and the ones it named
// that wait for a link), each counted once, that are on the game's list. Names kept only as context (buyers, partners,
// competitors) are shown in the owner's print and counted apart. All three counts are on the counts page for every
// form, so the bar can be read another way without a second run.

/** A form's companies, in the order the form holds them: candidates, then the ones waiting for a link, then context. */
export function namesOf(stored) {
  const row = (where, c, code) => ({ where, symbol: typeof c?.symbol === 'string' ? c.symbol : null, name: typeof c?.name === 'string' ? c.name : null, role: c?.role ?? null, code });
  return [
    ...(stored?.candidates ?? []).map((c) => row('candidate', c, c?.linkFound ?? 'kept')),
    ...(stored?.pending ?? []).map((c) => row('waiting_for_link', c, c?.reason ?? 'waiting')),
    ...(stored?.context ?? []).map((c) => row('context', c, c?.detail ? `${c.reason}:${c.detail}` : (c?.reason ?? 'context'))),
  ];
}

const RAN_WHOLE = new Set(['after_area_step', 'not_read_as_a_direction']);

/** One form's facts: what ran, how it was read, and its counts. `gameHas(symbol)`: is it on the game's list? */
export function factsOf(record, gameHas) {
  const names = namesOf(record.stored);
  const onGame = (rows) => new Set(rows.filter((r) => r.symbol && gameHas(r.symbol)).map((r) => r.symbol)).size;
  const route = record.read?.route ?? null;
  // the read ran when its call was sent, the route answered, and the model's reply was a reading
  const readRan = Boolean(record.read) && record.read.status === 200 && !record.read.notSent && Boolean(route) && !route.failed && route.overrode !== 'read_failed';
  const areaRan = record.stop === 'after_area_step';
  const proposed = names.filter((r) => r.where !== 'context');
  return {
    id: record.id, run: record.run, stop: record.stop, ranWhole: RAN_WHOLE.has(record.stop),
    readRan, readAs: readRan ? (route.kind ?? null) : null, direction: readRan ? route.kind === 'direction' : null,
    areaRan, areaFailed: String(record.stop).startsWith('area_step_failed'),
    candidates: names.filter((r) => r.where === 'candidate').length, waiting: names.filter((r) => r.where === 'waiting_for_link').length, context: names.filter((r) => r.where === 'context').length,
    gameProposed: areaRan ? onGame(proposed) : null, gameKept: areaRan ? onGame(names.filter((r) => r.where === 'candidate')) : null, gameAll: areaRan ? onGame(names) : null,
    list: record.open?.list ?? record.stored?.list ?? null, marketAsks: record.marketAsks ?? 0, chargedUsd: record.chargedUsd ?? 0,
    modelCalls: (record.sends ?? []).filter((s) => s.sent).length, searches: (record.searches ?? []).filter((s) => s.sent).length,
  };
}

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
    'For each form: the route the read gave, then each company in the order the form holds it. "on the game\'s list" is the game\'s 228. A reason code is the form\'s own: how a candidate\'s link was found, why a name waits for a link, or why a name is context only.',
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
      if (f.areaRan) out.push(`- Area step: ran; form now ${cell(r.stored?.state)}, next ${cell(r.stored?.next)}. Companies on the game's list: ${f.gameProposed} proposed (${f.gameKept} kept as candidates), ${f.gameAll} counting context.`);
      else if (f.areaFailed) out.push(`- Area step: its call failed (${cell(r.area?.failedWhy)}). Nothing is counted for it.`);
      const names = namesOf(r.stored);
      if (names.length) {
        out.push('', '| # | Company | Symbol | On the game\'s list | Held as | Role | Reason code |', '|---|---|---|---|---|---|---|');
        names.forEach((n, i) => out.push(`| ${i + 1} | ${cell(n.name)} | ${cell(n.symbol)} | ${n.symbol && gameHas(n.symbol) ? 'yes' : 'no'} | ${n.where} | ${cell(n.role)} | ${cell(n.code)} |`));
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
    '## Each text, each run',
    '',
    'The route is what the form made of the read. The three counts are companies on the game\'s list: proposed (candidates and names waiting for a link, each once: the bar), kept as candidates, and proposed or context together. A dash: that step did not run.',
    '',
    '| Catalogue id | Run | Where the form ended | Route | Proposed | Kept | With context |',
    '|---|---|---|---|---|---|---|',
  ];
  for (const e of entries) {
    for (const run of runs) {
      const f = facts.find((x) => x.id === e.id && x.run === run) ?? null;
      // a form whose record was written and could not be read back did start: the table says so
      const notRead = (meta.unread ?? []).some((u) => u.id === e.id && u.run === run);
      out.push(`| \`${e.id}\` | ${run} | ${notRead ? 'record_not_read' : code(f?.stop)} | ${f?.readRan ? code(f.readAs) : '—'} | ${num(f?.gameProposed)} | ${num(f?.gameKept)} | ${num(f?.gameAll)} |`);
    }
  }
  out.push('');
  return `${out.join('\n')}\n`;
}
