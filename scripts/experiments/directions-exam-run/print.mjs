// scripts/experiments/directions-exam-run/print.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE TWO PAGES, from the sittings' facts (facts.mjs). Pure functions: facts in, text out.
//
//   ownerPrintOf    the exam owner's print. It holds sentences, companies and the model's own lines AS THEY WERE WRITTEN,
//                   a line that repeats a case's sentence too (the owner's own answer). It is written outside the
//                   repository, is never committed, and is never read back by a chat
//   countsPageOf    the counts page, the only one a committed record may carry: case ids, whole numbers, dollars, and
//                   code words from the closed list below. NOTHING IS SCRUBBED INTO IT: a value reaches it only as a
//                   number or as a word of the list, and any other word is printed as "other". So a sentence, a
//                   company or a line a model wrote has no way in

const FIELD_WORDS = ['question', 'fact', 'wrongIf', 'peers', 'nextCheck', 'plain', 'candidates', 'context', 'premise', 'findings', 'whatToCheck', 'form'];
/** Every word the counts page may print from a record: the app's own codes and this harness's. A word not here is "other". */
export const KNOWN = Object.freeze(new Set([
  // the routes, and why code read a sentence as an idea
  'idea', 'direction', 'one_company', 'none', 'market_view', 'too_loose', 'not_research',
  'read_failed', 'unrecognised', 'event_word', 'figure', 'company_count', 'company_mismatch', 'names_company', 'area_words',
  // why no reading came back
  'aborted', 'no_call', 'read_threw', 'route_threw', 'model_refusal', 'output_cut_off', 'unparseable_output', 'model_error_network',
  'not_stored', ...Array.from({ length: 200 }, (_, i) => 400 + i).flatMap((n) => [`model_error_${n}`, `status_${n}`, `model_${n}`, `search_${n}`]),
  // where a case stopped (drive.mjs)
  'after_the_read', 'company_taken_from_the_words', 'candidates_stored', 'no_company_kept', 'company_kept_at_the_read', 'nothing_to_research', 'ended_with_no_company', 'the_run_is_over', 'the_form_is_over',
  'read_cut_off', 'cut_short', 'did_not_end', 'not_opened', 'not_on_the_wider_list',
  // how a run ended
  'all_finished', 'some_finished', 'nothing_verified', 'none_finished', 'no_company', 'not_researchable', 'first_look_failed', 'closed', 'no_plan', 'month', 'week', 'day', 'paused',
  // what became of a name
  'candidate', 'context', 'still_waiting', 'left_out', 'find_step', 'area_step', 'link_step',
  // a form's end
  'complete', 'incomplete', 'running', 'no_listed_company', 'no_listed_paid', 'filled', 'not_verified', 'open', 'empty', ...FIELD_WORDS,
  'read', 'find', 'area', 'link', 'fill', 'retry', 'search', 'wording', 'steps_failed', 'searches_spent',
  // a failed call or step
  'no_answer', 'answer_cut_short', 'answer_unreadable', 'refused_by_the_model', 'deadline', 'persist_failed', 'prompt_too_large', 'invalid_unparseable', 'invalid_unvalidated',
  // why a question or a sentence was refused
  'length', 'not_one_sentence', 'not_a_question', 'forbidden', 'builder_wording', 'names_a_price', 'forecast', 'stray_ticker', 'unsupported_number', 'player_words', 'names_a_date', 'points_back', 'too_long',
  // the evidence, the test's kind, the next check
  'thin', 'supported', 'well', 'price', 'date', 'news', 'earnings', 'first_check',
  // the plain wording (wording.mjs): who wrote a line, the row's case, the state it was read in
  'code', 'model', 'keeps_all', 'leaves_one_out', 'no_plain_line', 'not_on_this_build', 'not_recognised', 'held_on', 'not_held', 'no_block',
  // why a plain line was refused: the app's reason, then its category (`too_long`, `day` and `month` are above)
  'missing', 'no_event', 'shape', 'speaks_of_player', 'abbreviation', 'other_company', 'stale_time', 'number', 'trade_word',
  'said_none', 'only_when_due', 'one_of_two', 'not_only_the_stock', 'moving_stretch', 'today', 'part_in_words', 'deadline_without_day',
  'line_break', 'invisible', 'quote_mark', 'bracket', 'end_mark', 'colon', 'semicolon', 'mark', 'begins_with_mark', 'ends_with_mark', 'no_words', 'begins_with', 'no_question_mark', 'more_than_one_sentence', 'no_capital',
  'over_120', 'over_140', 'player', 'first_person', 'capitals', 'capital_and_figure', 'listed', 'capital_word', 'digit', 'written_out', 'weekday', 'list', 'honesty',
  // why a plain line never came: no plain test was wanted, no call was made, the call failed, the answer left it out, or code could not write the price line
  'question_alone', 'no_time', 'spend_refused', 'request_too_large', 'timeout', 'model_error', 'bad_answer', 'not_a_price_test', 'no_percent', 'no_direction', 'no_close_day', 'name_ends_in_s_mark',
  // why nothing more was sent
  'cap_usd', 'no_price', 'halted', 'no_case', 'guard_refused', 'guard_no_cap_check', 'ledger_not_saved', 'model_over_largest', 'search_over_largest', 'search_no_key', 'model_errors_in_a_row', 'search_errors_in_a_row',
  'day_changed',
  // the parts
  'first_look', 'whole_run', 'filled_form', 'no_part', 'all',
]));
/** A code as the counts page may print it: a known word, `-` for none, "other" for anything else. */
export const wordOf = (v) => (v === null || v === undefined ? '-' : KNOWN.has(v) ? v : 'other');
const countOf = (n) => (Number.isSafeInteger(n) && n >= 0 ? String(n) : '?');
const usd = (n) => (Number.isFinite(n) ? `$${n.toFixed(4)}` : '$?');
const idOf = (f) => (/^[FSWD][1-9][0-9]?$/.test(String(f.id)) && Number.isInteger(f.run) ? `${f.id}-r${f.run}` : '?');
/** Codes counted: "price x2, forecast". */
const tallyOf = (codes) => {
  const by = new Map();
  for (const c of codes) by.set(wordOf(c), (by.get(wordOf(c)) ?? 0) + 1);
  return [...by].map(([c, n]) => (n > 1 ? `${c} x${n}` : c)).join(', ') || '-';
};
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), ''];

// ── the counts page ─────────────────────────────────────────────────────────────────────────────────────────────────────

const partWords = Object.freeze({ first_look: 'First looks', read: 'Reads', whole_run: 'Whole runs', filled_form: 'Filled forms' });
const lineCode = (w, which) => {
  if (!w.known) return wordOf(w.why);
  const p = w[which];
  return p.refused !== null ? `refused: ${wordOf(p.refused.reason)} (${wordOf(p.refused.category)})` : p.shown !== null ? `shown (by ${wordOf(p.by)})${p.trimmed !== null ? ', a tail trimmed' : ''}` : p.written !== null ? 'written, not shown' : 'not written';
};

/**
 * @param {object[]} facts  facts.mjs factsOf's answers
 * @param {object} meta     run.mjs's account of the run: counts, codes, hashes and days only are read here
 */
export function countsPageOf(facts, meta) {
  const out = [
    '# The leave-out-1 check: the counts', '',
    meta.dry ? 'A DRY RUN on a made-up pack: made-up answers, no request, no money. Nothing here says anything about the app\'s reading.' : 'A real run.',
    'Case ids, counts and code words only. No sentence, no company and no line a model wrote is on this page.', '',
    ...(meta.underWay ? ['THE RUN HAD NOT ENDED when this page was written. It is written again after every sitting.', ''] : []),
    ...table(['', ''], [
      ['Sittings planned', countOf(meta.planned)], ['Sat', countOf(meta.sat)], ['Sat before, by an earlier real run', countOf(meta.satBefore)], ['Not sat', countOf(meta.notSat.length)],
      ['Stopped early', meta.halt ? wordOf(meta.halt) : 'no'], ['An error of the harness\'s own', meta.crashed ? 'yes' : 'no'],
      ['The pack\'s SHA-256', /^[0-9a-f]{64}$/.test(String(meta.pack.sha256)) ? meta.pack.sha256 : '?'],
      ['The market snapshot', meta.market ? `SHA-256 ${/^[0-9a-f]{64}$/.test(String(meta.market.sha256)) ? meta.market.sha256 : '?'}, of ${/^\d{4}-\d\d-\d\d$/.test(String(meta.market.day)) ? meta.market.day : '?'}` : 'none'],
      ['Words versions', `the read ${countOf(meta.versions.read)}, the area step ${countOf(meta.versions.area)}, the form ${countOf(meta.versions.form)}; the plain wording ${meta.versions.plain !== null ? countOf(meta.versions.plain) : meta.wording === 'held_on' ? 'none stored by any form' : wordOf(meta.wording)}`],
      ['The plain wording\'s switch', meta.wording === 'held_on' ? 'held on for this process' : wordOf(meta.wording)],
      ['Cap', `$${Number(meta.capUsd).toFixed(2)}`], ['Spent by earlier real runs', usd(meta.earlierUsd)], ['Spent by this run', usd(meta.totals.all?.usd ?? 0)],
    ]),
  ];
  if (meta.notSat.length > 0) out.push(`Not sat: ${meta.notSat.map(idOf).join(', ')}.`, '');
  if (meta.unread.length > 0) out.push(`Sat, and not in the tables below: ${meta.unread.map(idOf).join(', ')}. An error of the harness's own; what it spent is in the totals, and it is never sat again.`, '');
  const again = facts.filter((f) => f.firstTry);
  out.push(`Reads cut off at their deadline and sent once more: ${again.length}${again.length ? ` (${again.map((f) => `${idOf(f)}, ${wordOf(f.firstTry.readFailed)}`).join('; ')})` : ''}. Their first tries are not counted; their calls and their cost are.`, '');

  for (const [part, title] of Object.entries(partWords)) {
    const mine = facts.filter((f) => f.part === part);
    out.push(`## ${title}`, '');
    if (mine.length === 0) { out.push('None sat.', ''); continue; }
    out.push(...table(
      ['Sitting', 'Tries', 'Route', 'The model said', 'Code read it as an idea because', 'Named in the words', 'Stored as left out', 'Came back', 'Waited for a link', 'Became (candidate / context / still waiting / left out)', 'Kept', 'Stopped', 'First look\'s failed steps', 'Failed calls', 'Calls', 'Searches', 'Cost'],
      mine.map((f) => [
        idOf(f), f.firstTry ? '2' : '1', f.fromWords ? 'one company, taken from the words by code' : f.route ? wordOf(f.route.kind) : 'no read', f.readFailed ? `the read failed (${wordOf(f.readFailed)})` : f.fromWords ? 'not asked' : wordOf(f.route?.said), wordOf(f.route?.overrode), countOf(f.route?.named.length ?? 0), countOf(f.route?.asideFrom?.companies?.length ?? 0),
        countOf(f.proposed.length), countOf(f.waited), ['candidate', 'context', 'still_waiting', 'left_out'].map((k) => countOf(f.proposed.filter((p) => p.at === 'waiting_for_a_link' && p.became === k).length)).join(' / '),
        countOf(f.kept.length), wordOf(f.stop), f.firstLookFailedSteps.map((s) => `${wordOf(s.kind)}: ${wordOf(s.failed)}`).join(', ') || '-', tallyOf([...(f.firstTry?.failedTries ?? []), ...f.failedTries].map((t) => t.why)), countOf(f.callsBoth), countOf(f.searchesBoth), usd(f.usdBoth),
      ]),
    ));
    out.push('Failed calls, calls, searches and cost are both tries\' where a read was sent once more.', '');
    const failed = mine.filter((f) => f.readFailed);
    if (failed.length > 0) out.push(`The read failed: ${failed.map(idOf).join(', ')}. Listed, not graded on its bar: the app then takes the words as an idea.`, '');
  }

  const forms = facts.flatMap((f) => f.forms.map((x) => ({ f, x })));
  out.push('## Every filled form', '');
  if (forms.length === 0) out.push('None.', '');
  else {
    out.push(...table(
      ['Form', 'Ended', 'Open parts', 'Failed steps', 'Its own facts', 'First-look facts it still holds', 'Test', 'Questions refused', 'Sentences refused', 'Evidence', 'Sources / dated / 90 days / 30 days', 'Next check by', 'Close', 'Calls', 'Searches', 'Cost'],
      forms.map(({ f, x }) => [
        `${idOf(f)} form ${countOf(x.n)}`, wordOf(x.state), tallyOf(x.openFields.map((o) => o.field)), tallyOf(x.failedSteps.map((s) => s.failed)), countOf(x.own.length), countOf(x.holds.length), wordOf(x.wrongIf.check),
        tallyOf(x.refusedQuestions.map((r) => r.code)), tallyOf(x.refusedLines.map((r) => r.code)), wordOf(x.evidence?.level), ['sources', 'dated', 'within90', 'within30'].map((k) => countOf(x.evidence?.[k])).join(' / '),
        wordOf(x.nextCheck.rule), x.notInSnapshot ? 'not in the snapshot' : x.marketReads.some((m) => m.what === 'close') ? 'read' : 'not asked', countOf(x.calls), countOf(x.searches), usd(x.usd),
      ]),
    ));
    out.push(...table(
      ['Form', 'A call was made', 'The plain test', 'The plain question', 'The row\'s case'],
      forms.map(({ f, x }) => [`${idOf(f)} form ${countOf(x.n)}`, x.wording.known ? (x.wording.call.made ? 'yes' : `no: ${wordOf(x.wording.call.why)}`) : wordOf(x.wording.why), lineCode(x.wording, 'test'), lineCode(x.wording, 'question'), wordOf(x.wording.known ? x.wording.card?.is : x.wording.why)]),
    ));
    out.push(`Chosen companies the market snapshot does not hold: ${forms.filter(({ x }) => x.notInSnapshot).length} of ${forms.length}.`, '');
  }

  out.push('## Totals, from the ledger', '', ...table(['Part', 'Model calls', 'Searches', 'Cost', 'Calls tied to no form'], [...Object.keys(partWords), 'all'].map((k) => {
    const t = meta.totals[k] ?? { calls: 0, searches: 0, usd: 0, notTied: 0 };
    return [k === 'all' ? 'All' : partWords[k], countOf(t.calls), countOf(t.searches), usd(t.usd), countOf(t.notTied)];
  })));
  return `${out.join('\n')}\n`;
}

// ── the exam owner's print ──────────────────────────────────────────────────────────────────────────────────────────────

const said = (v) => (v === null || v === undefined || v === '' ? 'none' : `"${v}"`);
const co = (c) => (c ? `${c.name ?? '?'}${c.symbol ? ` (${c.symbol})` : ''}` : 'none');
const listWord = (l) => (l === 'game' ? 'game list' : l === 'research' ? 'research list' : 'on no list');
const dated = (date, from) => (date ? `${date}${from === 'worked_out' ? ' (worked out, not given by the source)' : ''}` : 'undated');

const factLines = (x, own) => {
  const about = x.company ? `stored under ${co(x.company)}`
    : `stored under no company${own ? `; the strict name test ${x.namesOwn ? 'finds' : 'does not find'} ${co(own)} in it` : ''}; other listed companies it names: ${x.namesOthers.map(co).join(', ') || 'none'}`;
  return [`- [${x.findingId}] ${said(x.text)}`, `  - source ${x.url ?? 'none'}; date ${dated(x.date, x.dateFrom)}; ${x.kind}, ${x.status}; ${about}`];
};

const plainLine = (label, w, which) => {
  if (!w.known) return `- ${label}: ${w.why === 'not_on_this_build' ? 'the plain wording is not on this build' : 'the plain wording\'s stored block was not recognised'}`;
  const p = w[which];
  // a line code wrote is stored with no "as written": those are the model's words, and it wrote none
  const written = p.by === 'code' && p.written === null ? '' : `as written ${said(p.written)}; tail trimmed: ${p.trimmed ?? 'no'}; `;
  return `- ${label}, by ${p.by ?? 'nobody'}: ${written}refused: ${p.refused ? `${p.refused.reason} (${p.refused.category ?? 'no category'})` : 'no'}; shown ${said(p.shown)}`;
};

/** Where the next check's day came from, and which report dates were not known: "no report before it" is said only when they all were. */
const nextFrom = (nc) => {
  const unknown = [...(nc.datesRead === 'failed' ? ['the report dates could not be read'] : []), ...(nc.datesMissing.length ? [`not in the market snapshot, so the report dates are not known: ${nc.datesMissing.join(', ')}`] : [])];
  const from = nc.dateFrom === 'worked_out' ? `worked out: the first check${unknown.length ? '' : ', no report before it'}` : nc.symbol ? `the report date of ${nc.symbol}` : null;
  const all = [from, ...unknown].filter(Boolean);
  return all.length ? ` (${all.join('; ')})` : '';
};

function formLines(x) {
  const w = x.wrongIf;
  const v = w.value ?? {};
  const valueOf = w.check === 'price' ? `level ${v.level ?? '?'} (worked out from the close ${v.close ?? '?'} of ${v.closeDate ?? '?'}, ${v.direction ?? '?'} ${v.percent ?? '?'}%)` : w.check === 'date' ? `day ${v.date ?? '?'}` : w.check === 'figure' ? `figure ${v.figure ?? '?'}` : 'no figure or day';
  const own = { symbol: x.symbol, name: x.name };
  return [
    `#### Form ${x.n}: ${co(own)}, ${listWord(x.list)}, chosen by ${x.chosenBy ?? '?'}`, '',
    `- End: ${x.state}${x.blocked ? `, blocked: ${x.blocked}` : ''}. The player's line: ${said(x.playerLine)}`,
    `- Steps: ${x.steps.join(', ') || 'none'}; failed steps: ${x.failedSteps.map((s) => `${s.kind} (${s.failed})`).join(', ') || 'none'}; searches that failed: ${x.searchFailed}`,
    `- Parts left open: ${x.openFields.map((o) => `${o.field} (${o.reason ?? o.state ?? '?'})`).join('; ') || 'none'}`,
    `- Evidence: ${x.evidence.level}${x.evidence.reasons?.length ? ` (${x.evidence.reasons.join(', ')})` : ''}; sources ${x.evidence.sources}, dated ${x.evidence.dated}, within 90 days ${x.evidence.within90}, within 30 days ${x.evidence.within30}; premise ${x.evidence.premise ?? '?'}; link ${x.evidence.link ?? '?'}; related companies ${x.evidence.peers}`,
    `- Calls: ${x.calls}, searches: ${x.searches}, cost ${usd(x.usd)} (this form's own; the first look is the case's)`, '',
    'The plan:', '',
    x.theFact ? `- The one fact it states: ${said(x.theFact.text)} [${x.theFact.findingId ?? 'no id'}], source ${x.theFact.url ?? 'none'}, date ${dated(x.theFact.date, x.theFact.dateFrom)}${x.theFact.state !== 'filled' ? `, ${x.theFact.state}` : ''}` : '- The one fact it states: none',
    `- Wrong if, as stored: ${said(w.text)}; kind ${w.check ?? 'none'}; ${valueOf}; ${w.state ?? '?'}${w.reason ? ` (${w.reason})` : ''}`,
    plainLine('The plain test', x.wording, 'test'),
    ...(x.wording.known && x.wording.test.by === 'code' && x.wording.test.shown !== null ? ['  - this price line was written by code'] : []),
    x.wording.known ? `- The row's case: ${x.wording.card ? `${x.wording.card.is} (as the app stored it)` : 'none'}; the call: ${x.wording.call.made ? 'made' : `not made (${x.wording.call.why ?? '?'})`}; words version ${x.wording.wordsVersion ?? '?'}` : '- The row\'s case: not known on this build',
    `- The question, as stored: ${said(x.question.text)}; ${x.question.state ?? '?'}${x.question.reason ? ` (${x.question.reason})` : ''}`,
    plainLine('The plain question', x.wording, 'question'),
    ...x.refusedQuestions.map((r) => `- A question refused at the ${r.step} step (${r.code}): ${said(r.text)}`),
    ...x.refusedLines.map((r) => `- A sentence refused at the ${r.step} step, ${r.field} (${r.code}): ${said(r.text)}`),
    `- The next check: ${x.nextCheck.date ?? 'no date'}${nextFrom(x.nextCheck)}; what: ${said(x.nextCheck.what)}${x.nextCheck.reason ? `; ${x.nextCheck.reason}` : ''}`,
    `- Related companies: ${x.peers.map((p) => `${co(p)}, ${p.relation ?? '?'}`).join('; ') || 'none'}`,
    ...x.removedNames.map((r) => `- A related company's name taken out at the ${r.step} step (${r.code ?? '-'}): ${co(r)}`),
    ...(x.notInSnapshot ? [`- ${co(own)} is not in the market snapshot`] : []), '',
    `First-look facts it still holds: ${x.holds.join(', ') || 'none'}`, '',
    'Its own new facts:', '', ...(x.own.length ? x.own.flatMap((f) => factLines(f, own)) : ['- none']), '',
  ];
}

/**
 * What a direction leaves out, whole, as the route holds it (facts.mjs routeOf). "none" says that the route stored none, and nothing of
 * the words: the app stores it on a direction alone. The counts page has how many companies, and no more: `rest` is the player's own words.
 */
const asideLine = (a) => (a ? `${a.companies.map((n) => `${co(n)}, by ${n.by}`).join('; ')}; their other share classes: ${a.classes.map(co).join('; ') || 'none'}; the words without them: ${said(a.rest)}` : 'none');

function readLines({ route: r, fromWords, readFailed }) {
  if (fromWords) return [`- No read was made: the whole of the words is one listed company, and the app's code took it: ${co(fromWords)}, ${listWord(fromWords.list)}`];
  if (!r) return [readFailed ? `- THE READ FAILED (${readFailed}): it was sent, and no route was stored` : '- The read: none was made'];
  const reading = r.readFailed ? `THE READ FAILED (${r.readFailed}): ${r.said ? `an answer came back that held the reading "${r.said}", and the app could not take a route from it` : 'no reading came back'}; the app then takes the words as an idea` : `the model said ${r.said ?? 'nothing the app knows'}${r.overrode ? `; code read it as an idea: ${r.overrode}` : ''}`;
  return [
    `- Route: ${r.kind}${r.noneKind ? ` (${r.noneKind})` : ''}; ${reading}`,
    `- The model's own line on how it read the words: ${said(r.line)}`,
    `- Listed companies code read as named: ${r.named.map((n) => `${co(n)}, by ${n.by}`).join('; ') || 'none'}; event word: ${r.eventWord ?? 'none'}; figure: ${r.figure ?? 'none'}`,
    `- Companies the route stored as left out: ${asideLine(r.asideFrom)}`,
    `- Area words: ${said(r.area)}${r.company ? `; company: ${co(r.company)}, ${listWord(r.company.list)}` : ''}`,
  ];
}

/** Every request the app refused and every call that failed, in one try. */
const failuresOf = (t) => [
  ...t.refusedRequests.map((r) => `- A request answered ${r.status ?? 'nothing'}: ${r.op}, ${r.error ?? '?'}${r.reason ? ` (${r.reason})` : ''}`),
  ...t.failedTries.map((x) => `- A failed try: ${x.what}, ${x.why}${x.name ? ` (${x.name})` : ''}`),
];

function sittingLines(f) {
  const out = [`### ${f.id}, run ${f.run}${f.firstTry ? ' (its second try: the first was cut off)' : ''}`, ''];
  if (f.firstTry) {
    out.push(`- FIRST TRY, NOT COUNTED: the read ran out of time and was sent once more. Calls ${f.firstTry.calls}, searches ${f.firstTry.searches}, cost ${usd(f.firstTry.usd)}`);
    out.push(...[...readLines(f.firstTry), ...failuresOf(f.firstTry)].map((l) => `  ${l}`), '- THE TRY THAT COUNTS:');
  }
  out.push(...readLines(f), `- Stopped: ${f.stop}${f.waits ? ` (waits: ${f.waits})` : ''}${f.asTyped === false ? '; THE APP DID NOT STORE THE WORDS AS THE CASE HAS THEM' : ''}`);
  out.push(...failuresOf(f));
  for (const s of f.firstLookFailedSteps) out.push(`- A failed step of the first look: ${s.kind} (${s.failed})`);
  if (f.part !== 'read') {
    out.push(`- First look's steps: ${f.firstLookSteps.join(', ') || 'none'}${f.blocked ? `; blocked: ${f.blocked}` : ''}`, '', 'Companies it put forward or kept as context:', '');
    out.push(...(f.proposed.length ? f.proposed.map((p) => `- ${co(p)}, ${listWord(p.list)}, ${p.role ?? 'no role'}; ${p.at.replace(/_/g, ' ')} (${p.code ?? '-'}); became ${p.became.replace(/_/g, ' ')} (${p.becameCode ?? '-'})`) : ['- none']));
    out.push(...f.removedNames.map((r) => `- a name taken out by a check (${r.code ?? '-'}): ${co(r)}`));
    out.push('', `Kept, in order: ${f.kept.map((k) => `${co(k)}, ${listWord(k.list)}`).join('; ') || 'none'}`, '');
    out.push('The first look\'s facts, once:', '', ...(f.firstLookFacts.length ? f.firstLookFacts.flatMap((x) => factLines(x, null)) : ['- none']), '');
    out.push(`First look: calls ${f.firstLookSpend.calls}, searches ${f.firstLookSpend.searches}, cost ${usd(f.firstLookSpend.usd)}`, '');
  } else out.push('');
  if (f.part === 'whole_run') out.push(`Forms opened: ${f.forms.map((x) => `${co(x)}: ${said(x.playerLine)}`).join('; ') || 'none'}. Left out: ${f.leftOut.map((l) => `${co(l)}: ${said(l.line)}`).join('; ') || 'none'}. The run's line: ${said(f.runLine)} (${f.ending ?? 'no ending'})`, '');
  if (f.part === 'filled_form' && f.route?.kind === 'direction' && f.forms.length > 0) out.push('The read gave a direction: the first company kept was filled.', '');
  out.push(...f.forms.flatMap(formLines));
  out.push(`Case total, both tries: calls ${f.callsBoth}, searches ${f.searchesBoth}, cost ${usd(f.usdBoth)}`, '');
  return out;
}

/** The exam owner's print, as 5.2 of the build prompt of 27 Dec 2026 and section 3 of its go ask for it. */
export function ownerPrintOf(facts, meta) {
  const chosen = facts.flatMap((f) => f.forms);
  const out = [
    '# The leave-out-1 check: the print for the exam\'s owner', '',
    'FOR THE EXAM\'S OWNER ONLY. Outside the repository, never committed, never read back by a chat. It holds companies and the model\'s own lines as they were written, also where a line repeats a case\'s words.', '',
    meta.dry ? 'A DRY RUN on a made-up pack: every answer is made up.' : 'A real run.', '',
    ...(meta.underWay ? ['THE RUN HAD NOT ENDED when this page was written. It is written again after every sitting.', ''] : []),
    `- Sat: ${meta.sat} of ${meta.planned} sittings${meta.satBefore ? `; ${meta.satBefore} were sat by an earlier real run, whose own print holds them` : ''}${meta.unread.length ? `; SAT AND NOT PRINTED (an error of the harness's own): ${meta.unread.map((n) => `${n.id} run ${n.run}`).join(', ')}` : ''}${meta.notSat.length ? `; NOT SAT: ${meta.notSat.map((n) => `${n.id} run ${n.run}`).join(', ')}` : ''}`,
    `- Stopped early: ${meta.halt ?? 'no'}`,
    `- The market snapshot: ${meta.market ? `${meta.market.day}, SHA-256 ${meta.market.sha256}; chosen companies not in it: ${chosen.filter((x) => x.notInSnapshot).length} of ${chosen.length}` : 'none'}`,
    `- Words versions: the read ${meta.versions.read}, the area step ${meta.versions.area}, the form ${meta.versions.form}, the plain wording ${meta.versions.plain ?? (meta.wording === 'held_on' ? 'none stored by any form' : meta.wording === 'not_on_this_build' ? 'not on this build' : 'not known to this harness')}`,
    `- ${meta.wordingLine}`, '',
  ];
  const failed = facts.filter((f) => f.readFailed);
  out.push('## Reads that failed', '', ...(failed.length ? failed.map((f) => `- ${f.id} run ${f.run}: ${f.readFailed}. Listed, not graded on its bar`) : ['- none']), '');
  for (const [part, title] of Object.entries(partWords)) {
    const mine = facts.filter((f) => f.part === part).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)) || a.run - b.run);
    out.push(`## ${title}`, '', ...(mine.length ? mine.flatMap(sittingLines) : ['None sat.', '']));
  }
  out.push('## Totals, from the ledger', '', ...table(['Part', 'Model calls', 'Searches', 'Cost'], [...Object.keys(partWords), 'all'].map((k) => { const t = meta.totals[k] ?? { calls: 0, searches: 0, usd: 0 }; return [k === 'all' ? 'All' : partWords[k], t.calls, t.searches, usd(t.usd)]; })));
  return `${out.join('\n')}\n`;
}
