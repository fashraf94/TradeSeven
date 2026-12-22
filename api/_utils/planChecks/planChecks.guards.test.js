// api/_utils/planChecks/planChecks.guards.test.js
//
// WHAT THE PURE CHECK MAY BE (beta task 3.2, session 1). Read from the source by the house parser
// (filmRoom/__fixtures__/jsSource.js), so a comment or a string cannot hide or fake a finding:
//   1. the folder's shipped files, by name, and what each may import, by name;
//   2. pure: no clock, no environment, no network, no store, no log line, no timer, no random number;
//   3. only code ends a plan: the one place a plan's ending is made, and that no model's answer can reach it;
//   4. nothing outside the folder loads it yet (session 2's job will, and is added here by name).
// Each rule is planted against: a copy of the source with the fault put in must be caught.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const LIB = 'api/_utils/planChecks';
const SHIPPED = ['check.js', 'free.js', 'lines.js', 'model.js', 'paid.js', 'replay.js', 'source.js'];
const textOf = (name) => readFileSync(path.join(HERE, name), 'utf8');
const codeOf = (name, text = textOf(name)) => stripComments(text, name);
/** Code with every string and template literal emptied, so a word inside a line a player reads is not read as code. */
const bareOf = (code) => code.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''");

describe('1. the folder: its shipped files and what each imports, by name', () => {
  it('holds exactly these shipped files', () => {
    const files = readdirSync(HERE, { withFileTypes: true }).filter((e) => e.isFile() && !/\.test\.js$/.test(e.name)).map((e) => e.name).sort();
    expect(files).toEqual(SHIPPED);
  });
  it.each([
    ['model.js', ['node:crypto']],
    ['lines.js', ['../evidence/publicationNames.js', '../ideaPlans/words.js']],
    ['source.js', ['../dailyBars/splits.js', '../setupEvaluator/evidenceValues.js']],
    ['free.js', ['../corporateActionsNotTrusted.js', '../planWakes/earnings.js', '../sharedResearch/formSchedule.js', '../sharedResearch/session.js', './model.js', './source.js']],
    ['paid.js', ['../evidence/publicationNames.js', '../explore/matchRule.js', '../sharedResearch/form.js', './model.js']],
    ['check.js', ['../evidence/publicationNames.js', '../planWakes/intervals.js', '../sharedResearch/session.js', './free.js', './lines.js', './model.js', './paid.js']],
    ['replay.js', ['../evidence/eodhdNews.js', '../sharedResearch/companies.js', './check.js', './model.js']],
  ])('%s imports only what is named here', (name, imports) => {
    expect([...new Set(importSpecifiersOf(textOf(name), name))].sort()).toEqual(imports);
    expect(opaqueImportsOf(textOf(name), name)).toEqual([]);
  });
  it('the nightly prices are reached through one door, source.js, and by no other file here (ruling 15)', () => {
    for (const name of SHIPPED.filter((n) => n !== 'source.js')) expect(importSpecifiersOf(textOf(name), name).filter((s) => /dailyBars/i.test(s)), name).toEqual([]);
  });
});

/** What a pure module may not name. Each entry: the fault's name and how it reads in code. */
const IMPURE = [
  ['clock', /\bDate\s*\.\s*now\b|\bDate\s*\(\s*\)|\bperformance\s*\.\s*now\b/],
  ['environment', /\bprocess\b|\bimport\s*\.\s*meta\b/],
  ['network', /\bfetch\b|\bXMLHttpRequest\b|\bWebSocket\b/],
  ['store', /firebase|firestore|\brunTransaction\b|\.collection\s*\(/i],
  ['log', /\bconsole\b/],
  ['timer', /\bsetTimeout\b|\bsetInterval\b|\bsetImmediate\b/],
  ['random', /\bMath\s*\.\s*random\b|\brandomUUID\b|\brandomBytes\b/],
  ['dynamic load', /\brequire\s*\(|\bimport\s*\(/],
];
/** The code inside the `${…}` of a template literal: bareOf blanks the whole literal, and code can sit in there. */
const templateCodeOf = (code) => bareOf([...code.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]).join('\n'));
const impureIn = (code) => IMPURE.filter(([, re]) => re.test(bareOf(code)) || re.test(templateCodeOf(code))).map(([name]) => name);

describe('2. pure: no clock, no environment, no network, no store, no log line (the build prompt\'s section 3.1)', () => {
  it.each(SHIPPED)('%s', (name) => {
    expect(impureIn(codeOf(name))).toEqual([]);
  });
  it('planted: each fault is caught, and a comment or a line\'s words are not a fault', () => {
    const base = codeOf('free.js');
    const plants = {
      clock: 'const t = Date.now();', environment: 'const k = process.env.KEY;', network: 'await fetch(url);', store: 'db.collection(name).doc(id);',
      log: 'console.log(x);', timer: 'setTimeout(f, 1);', random: 'const r = Math.random();', 'dynamic load': 'const m = await import(name);',
    };
    for (const [name, line] of Object.entries(plants)) expect(impureIn(`${base}\n${line}\n`), name).toEqual([name]);
    expect(impureIn(`${base}\nconst d = new Date();\n`)).toEqual(['clock']);
    // a bare Date() is the clock too (it returns the time as text), and so is a clock read inside a template literal
    expect(impureIn(`${base}\nconst d = Date();\n`)).toEqual(['clock']);
    expect(impureIn(`${base}\nconst s = \`at \${Date.now()}\`;\n`)).toEqual(['clock']);
    expect(impureIn(`${base}\nconst s = \`key \${process.env.KEY}\`;\n`)).toEqual(['environment']);
    // words inside a template literal, and a string inside its code, are still not code
    expect(impureIn(`${base}\nconst s = \`the console said fetch \${ok ? 'Date.now()' : ''}\`;\n`)).toEqual([]);
    // a time made from a time handed in is no clock; words in a string or a comment are not code
    expect(impureIn(`${base}\nconst d = new Date(Date.parse(nowIso) + 1);\nconst s = 'We could not fetch the news; the console said Date.now()';\n`)).toEqual([]);
    expect(impureIn(stripComments(`${textOf('free.js')}\n// fetch(url); console.log(1); Date.now()\n`, 'planted'))).toEqual([]);
  });
});

/** Every statement of check.js that makes or names a plan's ending. */
function endingsIn(code) {
  const bare = bareOf(code);
  return {
    madeBy: (bare.match(/\bENDED_BY_CODE\b/g) ?? []).length,
    assigned: [...bare.matchAll(/\bconst\s+ends\s*=\s*([^\n]+)/g)].map((m) => m[1].trim()),
    reassigned: (bare.match(/\bends\s*(?:=(?!=)|\.\w+\s*=(?!=))/g) ?? []).length,
    broken: [...code.matchAll(/([^\n]*)'broken'/g)].map((m) => m[1].trim()),
    wrongIfResult: [...code.matchAll(/([^\n]*)wrong_if: ([^\n,]+),/g)].map((m) => m[2].trim()),
  };
}

describe('3. only code ends a plan, and only on the price wrong-if code tested (rules 7 and 8)', () => {
  const check = codeOf('check.js');
  it('check.js makes a plan\'s ending in one statement, from the price test\'s hit and nothing else', () => {
    const e = endingsIn(check);
    // named twice: its import, and the one statement that uses it
    expect(e.madeBy).toBe(2);
    expect(e.assigned).toEqual(['price.applies && price.hit !== null']);
    // `const ends = …` is the one write: nothing assigns to it or into it afterwards
    expect(e.reassigned).toBe(1);
    expect(e.broken).toEqual(["if (result === 'wrong_if') after = { state:"]);
    expect(e.wrongIfResult).toEqual(['price.applies && price.hit !== null']);
  });
  it('the price test\'s hit is made in free.js priceTestOf only, from a stored close and the level', () => {
    const free = bareOf(codeOf('free.js'));
    expect([...free.matchAll(/\bhit\s*=(?!=)\s*([^\n;]+)/g)].map((m) => m[1].trim())).toEqual(['null', '{ day, close, level: levelCents / 100, side: side === 0 ? \'\' : side < 0 ? \'\' : \'\' }']);
    // check.js reads the hit and never writes one
    const hitWrite = /\bhit\s*=(?!=)/;
    expect(bareOf(check)).not.toMatch(hitWrite);
    expect(bareOf(`${check}\nprice.hit = { day: night, close: 1, level: 1, side: '' };\n`)).toMatch(hitWrite);
    for (const name of SHIPPED.filter((n) => !['free.js', 'check.js'].includes(n))) expect(bareOf(codeOf(name)), name).not.toMatch(/\bhit\s*=(?!=)|\bprice\s*\.\s*hit\b/);
    // the paid step's file names no ending, no broken health and no price test
    const paid = codeOf('paid.js');
    expect(bareOf(paid)).not.toMatch(/\bENDED_|\bends\b|\bpriceTestOf\b|\bPLAN_HEALTH_STATES\b/);
    expect(paid).not.toMatch(/'broken'|'ended'|'wrong_if'[^_]/);
  });
  it('nothing a paid step answered is read where the ending is made: the statements between the price test and the ending name the answer for the result only', () => {
    const bare = bareOf(check);
    const ending = bare.slice(bare.indexOf('const ends ='), bare.indexOf('const ends =') + 400).split('\n').slice(0, 3).join('\n');
    expect(ending).not.toMatch(/\bfinding\b|\banswer\b|\bchecked\b|\boutput\b|\bpaid\b|\bverdict\b/);
    const applies = bare.slice(bare.indexOf('const applies = {'), bare.indexOf('const result ='));
    expect(applies.split('\n').find((l) => l.includes('wrong_if:'))).not.toMatch(/\bfinding\b|\banswer\b|\bchecked\b|\bverdict\b/);
  });
  it('planted: a second way to end a plan, or a model\'s answer in the ending, is caught', () => {
    const more = endingsIn(`${check}\nconst late = finding?.verdict === 'wrong_if_claim' ? { by: ENDED_BY_CODE } : null;\n`);
    expect(more.madeBy).toBe(3);
    const swapped = endingsIn(check.replace('const ends = price.applies && price.hit !== null', 'const ends = (price.applies && price.hit !== null) || finding?.verdict === \'wrong_if_claim\''));
    expect(swapped.assigned).not.toEqual(['price.applies && price.hit !== null']);
    const result = endingsIn(check.replace('wrong_if: price.applies && price.hit !== null,', 'wrong_if: (price.applies && price.hit !== null) || finding !== null,'));
    expect(result.wrongIfResult).not.toEqual(['price.applies && price.hit !== null']);
    const again = endingsIn(`${check}\nends.reason = finding.verdict;\n`);
    expect(again.reassigned).toBe(2);
    const health = endingsIn(`${check}\nif (finding) after = { state: 'broken' };\n`);
    expect(health.broken).toHaveLength(2);
  });
});

// The repo is read once, as the file loads (the other censuses do the same): a row's own time is then the comparison only.
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.git']);
function walk(rel, out = []) {
  for (const ent of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    if (ent.name.startsWith('.') || SKIP.has(ent.name)) continue;
    const child = `${rel}/${ent.name}`;
    if (ent.isDirectory()) walk(child, out);
    else if (/\.(?:[cm]?js|jsx)$/.test(ent.name)) out.push(child);
  }
  return out;
}
const OUTSIDE = ['api', 'src', 'scripts', 'test'].flatMap((d) => walk(d)).filter((f) => !f.startsWith(`${LIB}/`));
/** Does this file, by its own text, import a module of the check's folder? */
const importsTheCheck = (file, text) => /planChecks/i.test(text)
  && importSpecifiersOf(text, file).some((s) => /(?:^|\/)planChecks\//i.test(path.posix.normalize(path.posix.join(path.posix.dirname(file), s))));
const IMPORTERS = OUTSIDE.filter((f) => importsTheCheck(f, readFileSync(path.join(ROOT, f), 'utf8')));

describe('4. who loads the check (session 1: nobody; session 2 adds its job here by name)', () => {
  it('reads the repo', () => {
    expect(OUTSIDE.length).toBeGreaterThan(3000);
    for (const f of ['api/cron/plan-wake.js', 'api/forge/shared-research.js', 'src/App.jsx']) expect(OUTSIDE).toContain(f);
  });
  it('no file outside the folder imports it', () => {
    expect(IMPORTERS).toEqual([]);
  });
  it('planted: each way of importing it is caught, and its name in a comment or a string is not an import', () => {
    expect(importsTheCheck('api/cron/plan-check.js', "import { runCheck } from '../_utils/planChecks/check.js';\n")).toBe(true);
    expect(importsTheCheck('api/_utils/other/x.js', "export { runCheck } from '../planChecks/check.js';\n")).toBe(true);
    expect(importsTheCheck('scripts/x.mjs', "const m = await import('../api/_utils/planChecks/replay.js');\n")).toBe(true);
    expect(importsTheCheck('api/_utils/other/x.js', "// see ../planChecks/check.js\nconst where = 'api/_utils/planChecks/check.js';\n")).toBe(false);
  });
});
