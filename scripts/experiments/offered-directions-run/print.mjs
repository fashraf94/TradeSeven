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
//                         a committed record may carry
//
// "BROUGHT BACK", as this page counts it: the companies the area step proposed (its candidates, and the ones it named
// that wait for a link), each counted once, that are on the game's list. Names kept only as context (buyers, partners,
// competitors) are shown in the owner's print and counted apart. Both other counts are printed beside it, so the bar can
// be read another way without a second run.

/** A form's companies, in the order the form holds them: candidates, then the ones waiting for a link, then context. */
export function namesOf(stored) {
  const row = (where, c, code) => ({ where, symbol: typeof c?.symbol === 'string' ? c.symbol : null, name: typeof c?.name === 'string' ? c.name : null, role: c?.role ?? null, code });
  return [
    ...(stored?.candidates ?? []).map((c) => row('candidate', c, c?.linkFound ?? 'kept')),
    ...(stored?.pending ?? []).map((c) => row('waiting_for_link', c, c?.reason ?? 'waiting')),
    ...(stored?.context ?? []).map((c) => row('context', c, c?.detail ? `${c.reason}:${c.detail}` : (c?.reason ?? 'context'))),
  ];
}

const RAN_WHOLE = new Set(['after_area_step', 'area_step_failed', 'not_read_as_a_direction']);

/** One form's facts: what ran, how it was read, and its counts. `gameHas(symbol)`: is it on the game's list? */
export function factsOf(record, gameHas) {
  const names = namesOf(record.stored);
  const onGame = (rows) => new Set(rows.filter((r) => r.symbol && gameHas(r.symbol)).map((r) => r.symbol)).size;
  const readRan = Boolean(record.read) && record.read.status === 200 && !record.read.notSent;
  const areaRan = record.stop === 'after_area_step' || record.stop === 'area_step_failed';
  const proposed = names.filter((r) => r.where !== 'context');
  return {
    id: record.id, run: record.run, stop: record.stop, ranWhole: RAN_WHOLE.has(record.stop),
    readRan, readAs: readRan ? (record.read.route?.kind ?? null) : null, direction: readRan ? record.read.route?.kind === 'direction' : null,
    areaRan, areaFailed: record.stop === 'area_step_failed',
    candidates: names.filter((r) => r.where === 'candidate').length, waiting: names.filter((r) => r.where === 'waiting_for_link').length, context: names.filter((r) => r.where === 'context').length,
    gameProposed: areaRan ? onGame(proposed) : null, gameKept: areaRan ? onGame(names.filter((r) => r.where === 'candidate')) : null, gameAll: areaRan ? onGame(names) : null,
    list: record.open?.list ?? record.stored?.list ?? null, marketAsks: record.marketAsks ?? 0, chargedUsd: record.chargedUsd ?? 0,
    modelCalls: (record.sends ?? []).filter((s) => s.sent).length, searches: (record.searches ?? []).filter((s) => s.sent).length,
  };
}

/** The texts the first paragraph names, by catalogue id, each with the runs it failed in. */
export function flaggedOf(facts, entries) {
  const by = (pick) => entries.map((e) => ({ id: e.id, runs: facts.filter((f) => f.id === e.id && pick(f)).map((f) => f.run).sort((a, b) => a - b) })).filter((x) => x.runs.length > 0);
  return {
    notDirection: by((f) => f.readRan && f.direction === false),
    fewerThanTwo: by((f) => f.areaRan && f.gameProposed < 2),
    didNotRun: entries.map((e) => ({ id: e.id, runs: facts.filter((f) => f.id === e.id && !f.ranWhole).map((f) => `${f.run} (${f.stop})`) })).filter((x) => x.runs.length > 0),
  };
}

const list = (rows, runsOf = (r) => r.runs.join(' and ')) => rows.map((r) => `\`${r.id}\` (run ${runsOf(r)})`).join(', ');

/** The report's first paragraph. `dry`: a dry run's answers are made up, and the paragraph says so. */
export function firstParagraphOf(facts, entries, { dry = false, planned = entries.length * 2 } = {}) {
  const flagged = flaggedOf(facts, entries);
  const whole = facts.filter((f) => f.ranWhole).length;
  const parts = [];
  if (dry) parts.push('THIS WAS A DRY RUN: every answer below is made up, no request left the machine, and nothing about any text is learned from it.');
  parts.push(`${whole} of ${planned} forms ran whole.`);
  parts.push(flagged.notDirection.length ? `Not read as a direction: ${list(flagged.notDirection)}.` : 'Every text whose read ran was read as a direction.');
  parts.push(flagged.fewerThanTwo.length ? `Brought back fewer than two of the game's companies: ${list(flagged.fewerThanTwo)}.` : 'Every text whose area step ran brought back at least two of the game\'s companies.');
  parts.push(flagged.didNotRun.length ? `Did not run whole: ${list(flagged.didNotRun, (r) => r.runs.join('; run '))}.` : 'No text was left out.');
  return parts.join(' ');
}

const usd = (n) => `$${(Number(n) || 0).toFixed(4)}`;
const cell = (v) => String(v ?? '—').replace(/\|/g, '/').replace(/\s+/g, ' ').trim() || '—';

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
    `Spend: ${usd(meta.ledger.spentMicros / 1e6)} of a cap of ${usd(meta.ledger.capUsd)} (model ${usd(meta.ledger.modelMicros / 1e6)} over ${meta.ledger.calls} calls; search ${usd(meta.ledger.searchMicros / 1e6)} over ${meta.ledger.searches} searches).${meta.halt ? ` The run halted: ${meta.halt}.` : ''}`,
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
      // `said`: the model's own reading; the route is what the form's code made of it (`overrode`: why they differ)
      out.push(`- Route: ${f.readRan ? `**${f.readAs ?? 'none recorded'}**` : 'the read did not run'}${route?.said ? ` (the model said ${cell(route.said)}${route.overrode ? `; code overrode it: ${cell(route.overrode)}` : ''})` : ''}${route?.area ? `; area words: "${cell(route.area)}"` : ''}${route?.line ? `; the model's line on its read: "${cell(route.line)}"` : ''}`);
      if (f.areaRan) out.push(`- Area step: ${f.areaFailed ? 'recorded as failed' : 'ran'}; form now ${cell(r.stored?.state)}, next ${cell(r.stored?.next)}. Companies on the game's list: ${f.gameProposed} proposed (${f.gameKept} kept as candidates), ${f.gameAll} counting context.`);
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

/** The counts page: counts and catalogue ids only. No company, no symbol, no model sentence. */
export function countsPageOf(facts, entries, meta) {
  const flagged = flaggedOf(facts, entries);
  const n = (pick) => facts.filter(pick).length;
  const ids = (rows) => (rows.length ? rows.map((r) => `\`${r.id}\` (run ${Array.isArray(r.runs) ? r.runs.join(', ') : r.runs})`).join(', ') : 'none');
  const out = [
    '# Offered directions, the run stop: counts',
    '',
    `Mode: ${meta.dry ? 'dry (made-up answers, no request left the machine)' : 'real'}. Run: ${meta.name}. Catalogue version ${meta.catalogueVersion}.`,
    '',
    '| What | Count |',
    '|---|---|',
    `| Forms planned | ${meta.planned} |`,
    `| Forms that ran whole | ${n((f) => f.ranWhole)} |`,
    `| Reads that ran | ${n((f) => f.readRan)} |`,
    `| Read as a direction | ${n((f) => f.direction === true)} |`,
    `| Read as something else | ${n((f) => f.direction === false)} |`,
    `| Area steps that ran | ${n((f) => f.areaRan)} |`,
    `| Area steps recorded as failed | ${n((f) => f.areaFailed)} |`,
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
    `| Spend, total | ${usd(meta.ledger.spentMicros / 1e6)} |`,
    `| Cap | ${usd(meta.ledger.capUsd)} |`,
    '',
    `Halt: ${meta.halt ?? 'none'}.`,
    '',
    `Texts not read as a direction, by catalogue id: ${ids(flagged.notDirection)}.`,
    '',
    `Texts that brought back fewer than two of the game's companies, by catalogue id: ${ids(flagged.fewerThanTwo)}.`,
    '',
    `Texts that did not run whole, by catalogue id: ${ids(flagged.didNotRun)}.`,
    '',
  ];
  return `${out.join('\n')}\n`;
}
