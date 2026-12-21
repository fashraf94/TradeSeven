// api/_utils/cronSecretAuth.census.test.js
//
// THE SCHEDULER GUARD'S CENSUS (row F, Dec 2026). One guard, one meaning: every scheduled job admits only
// `Authorization: Bearer <CRON_SECRET>` through api/_utils/cronSecretAuth.js. This census fails the suite when:
//   1. any code under api/ (tests aside) reads the `x-vercel-cron` header — it is something anyone can send;
//   2. any code under api/ reads CRON_SECRET, or compares a request to a `Bearer …` string, outside the named
//      exceptions below (each with its reason) — a handler building its own check is a second way;
//   3. a listed handler does not call the guard in the one form: a top-level `if (!isCronSecretValid(req)) { return
//      res.status(401).json({ error: 'Unauthorized' }); }` in its default export, with nothing before it but the
//      steps that do no work (a start time, CORS headers, the rate limiter, a 405 for the wrong method, a preflight
//      answer, a dark gate's 404) — so no method, no query and no path runs the job past it;
//   4. the files that call the guard and THE LIST (__fixtures__/scheduledJobHandlers.js) differ, either way;
//   5. a vercel.json cron path's handler is not on THE LIST as scheduled, or the list marks scheduled a path
//      vercel.json does not have.
// The files are read with @babel/parser (a real parser: a string, a comment or a regex literal is never mistaken for
// code — the census-walker lesson of Film Room C2), each parsed once.
//
// OUT OF REACH, by design (named in the build report): a secret or a header name built from pieces at run time
// (`process.env['CRON' + '_SECRET']`, `'x-vercel-' + 'cron'`), and a check written to evade a reading of the source.
// Code review covers those; the runtime matrix (api/cron/schedulerGuard.everyHandler.test.js) covers the listed
// handlers' behaviour whatever their source says.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, relative, dirname, join } from 'node:path';
import { parse } from '@babel/parser';
import { GUARDED_HANDLERS } from './__fixtures__/scheduledJobHandlers.js';

const REPO = resolve(import.meta.dirname, '../..');
const GUARD_MODULE = 'api/_utils/cronSecretAuth.js';
const rel = (abs) => relative(REPO, abs).split('\\').join('/');

// ── The exceptions, each with its reason ────────────────────────────────────────────────────────────────────────────
const ROW_M = 'an inline admin-secret check (ADMIN_SECRET, else CRON_SECRET; by header, ?secret= or Bearer) on a by-hand '
  + 'admin route, not a scheduled job: row M of the open-routes report, its own task';
/** Files that may read CRON_SECRET. */
const CRON_SECRET_READERS = Object.freeze({
  [GUARD_MODULE]: 'the one guard',
  'api/_utils/__fixtures__/cronAuth.js': 'the tests\' helper: it sets the made-up test secret for a test file and puts '
    + 'the old value back; a fixture, not a check',
  'api/agent/decide.js': 'fenced (BUILD_RULES §1): its own internal-caller check for the orchestrator\'s deploy call, '
    + 'isInternalDeployCaller; never edited here (schedulerGuard.interJob.test.js proves both read that call alike)',
  'api/_utils/adminSecretAuth.js': 'the admin-secret door (requireAdminSecret): CRON_SECRET is its fallback when '
    + 'ADMIN_SECRET is unset; it guards by-hand admin routes, and rule 5 keeps every scheduled path on the guard',
  'api/_utils/backingFingerprint.js': 'a salt for a one-way hash, not a check',
  'api/_utils/tournamentOrchestrator.js': 'a sender: the deploy call to /api/agent/decide carries the bearer',
  'api/tournament/training-pick.js': 'a sender: the activation call to activate-training-pod carries the bearer',
  'api/academy/generate-audio.js': ROW_M,
  'api/academy/generate-script.js': ROW_M,
  'api/academy/pull-chart-data.js': ROW_M,
  'api/admin/backfill-snake-draft-day.js': ROW_M,
  'api/admin/generate-briefs.js': ROW_M,
  'api/admin/populate-season-experiment.js': ROW_M,
  'api/earnings/manual-resolve.js': ROW_M,
});
/** Files that may compare a request to a `Bearer …` string. */
const BEARER_COMPARERS = Object.freeze({
  'api/agent/decide.js': CRON_SECRET_READERS['api/agent/decide.js'],
  'api/academy/generate-audio.js': ROW_M,
  'api/academy/generate-script.js': ROW_M,
  'api/academy/pull-chart-data.js': ROW_M,
  'api/fantasytimes/ingest-deepdive.js': 'its own secret (VERA_INGEST_SECRET) on a manual-only ingest route; no '
    + 'schedule calls it and it never reads CRON_SECRET',
});

// ── Reading the tree ────────────────────────────────────────────────────────────────────────────────────────────────
/** Every JavaScript file under api/ that is not a test. Support files (__fixtures__ and the like) are read too. */
function apiSourceFiles() {
  return readdirSync(join(REPO, 'api'), { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && /\.(c|m)?js$/.test(d.name) && !/\.test\.(c|m)?js$/.test(d.name))
    .map((d) => rel(join(d.parentPath ?? d.path, d.name)))
    .sort();
}
const parsed = new Map();
function astOf(file) {
  if (!parsed.has(file)) {
    const src = readFileSync(join(REPO, file), 'utf8');
    try {
      parsed.set(file, parse(src, { sourceType: 'module', plugins: ['jsx'], allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, errorRecovery: false }));
    } catch (err) {
      throw new Error(`the census cannot read ${file} (${err.message}): a file it cannot read never passes`);
    }
  }
  return parsed.get(file);
}
const SKIP_KEYS = new Set(['loc', 'start', 'end', 'extra', 'comments', 'leadingComments', 'trailingComments', 'innerComments', 'tokens']);
function walk(node, visit, parent = null) {
  if (!node || typeof node.type !== 'string') return;
  visit(node, parent);
  for (const key of Object.keys(node)) {
    if (SKIP_KEYS.has(key)) continue;
    const value = node[key];
    if (Array.isArray(value)) {
      for (const child of value) walk(child, visit, node);
    } else if (value && typeof value.type === 'string') {
      walk(value, visit, node);
    }
  }
}
const lineOf = (node) => node.loc?.start?.line ?? 0;

const HEADER = /x-vercel-cron(?![-\w])/i;
/** Every place the code names the `x-vercel-cron` header: a string, a template part or a property key. */
function vercelCronHeaderReads(file) {
  const lines = [];
  walk(astOf(file), (n) => {
    if ((n.type === 'StringLiteral' && HEADER.test(n.value))
      || (n.type === 'TemplateElement' && HEADER.test(n.value.cooked ?? n.value.raw))) lines.push(lineOf(n));
  });
  return lines;
}
const isSecretName = (n) => (n?.type === 'Identifier' && n.name === 'CRON_SECRET') || (n?.type === 'StringLiteral' && n.value === 'CRON_SECRET');
/** Every read of CRON_SECRET: `x.CRON_SECRET`, `x?.CRON_SECRET`, `x['CRON_SECRET']`, `{ CRON_SECRET } = …`, a 'CRON_SECRET' string. */
function cronSecretReads(file) {
  const lines = [];
  walk(astOf(file), (n, parent) => {
    if ((n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression') && isSecretName(n.property)) lines.push(lineOf(n));
    else if (n.type === 'ObjectProperty' && parent?.type === 'ObjectPattern' && isSecretName(n.key)) lines.push(lineOf(n));
    else if (n.type === 'StringLiteral' && n.value === 'CRON_SECRET' && !(parent && (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') && parent.property === n)) lines.push(lineOf(n));
  });
  return [...new Set(lines)];
}
const startsWithBearer = (n) => (n?.type === 'TemplateLiteral' && /^bearer/i.test(n.quasis[0]?.value?.cooked ?? ''))
  || (n?.type === 'StringLiteral' && /^bearer/i.test(n.value))
  || (n?.type === 'BinaryExpression' && n.operator === '+' && startsWithBearer(n.left));
/** Every equality comparison with a `Bearer …` string on either side. */
function bearerComparisons(file) {
  const lines = [];
  walk(astOf(file), (n) => {
    if (n.type === 'BinaryExpression' && ['===', '!==', '==', '!='].includes(n.operator)
      && (startsWithBearer(n.left) || startsWithBearer(n.right))) lines.push(lineOf(n));
  });
  return lines;
}

/** The local names bound to the guard by `import { isCronSecretValid [as x] } from '…cronSecretAuth.js'`. */
function guardImportsOf(file) {
  const names = [];
  for (const node of astOf(file).program.body) {
    if (node.type !== 'ImportDeclaration') continue;
    const target = rel(resolve(REPO, dirname(file), node.source.value));
    if (target !== GUARD_MODULE) continue;
    for (const s of node.specifiers) names.push({ imported: s.imported?.name ?? s.type, local: s.local.name });
  }
  return names;
}
/** Every reference to the guard function in a file other than the guard module itself (import bindings aside). */
function guardReferences(file) {
  const lines = [];
  walk(astOf(file), (n, parent) => {
    if (n.type === 'Identifier' && n.name === 'isCronSecretValid' && parent?.type !== 'ImportSpecifier') lines.push(lineOf(n));
  });
  return lines;
}

/** The default export's function node, followed through `export default handler` to its declaration. */
function defaultHandlerOf(file) {
  const body = astOf(file).program.body;
  const decl = body.find((n) => n.type === 'ExportDefaultDeclaration')?.declaration;
  if (!decl) return null;
  if (decl.type === 'FunctionDeclaration' || decl.type === 'FunctionExpression' || decl.type === 'ArrowFunctionExpression') return decl;
  if (decl.type === 'Identifier') {
    return body.find((n) => n.type === 'FunctionDeclaration' && n.id?.name === decl.name) ?? null;
  }
  return null;
}

// ── The one form ────────────────────────────────────────────────────────────────────────────────────────────────────
const isReq = (n) => n?.type === 'Identifier' && n.name === 'req';
const isRes = (n) => n?.type === 'Identifier' && n.name === 'res';
const member = (n) => (n?.type === 'MemberExpression' || n?.type === 'OptionalMemberExpression') && !n.computed ? n : null;
/** `res.status(<n>).json(<x>)`, `res.status(<n>).end()`, `res.status(<n>).send(<x>)`: an answer and nothing else. */
function isPlainAnswer(n, status) {
  if (n?.type !== 'CallExpression') return false;
  const outer = member(n.callee);
  if (!outer || !['json', 'end', 'send'].includes(outer.property.name)) return false;
  const inner = outer.object;
  if (inner?.type !== 'CallExpression') return false;
  const statusCall = member(inner.callee);
  if (!statusCall || statusCall.property.name !== 'status' || !isRes(statusCall.object)) return false;
  if (inner.arguments.length !== 1 || inner.arguments[0].type !== 'NumericLiteral') return false;
  if (status !== undefined && inner.arguments[0].value !== status) return false;
  return n.arguments.every((a) => a.type === 'ObjectExpression' || a.type === 'StringLiteral');
}
/** The guard statement, exactly. */
function isTheGuard(stmt) {
  if (stmt?.type !== 'IfStatement' || stmt.alternate) return false;
  const t = stmt.test;
  if (!(t.type === 'UnaryExpression' && t.operator === '!' && t.argument.type === 'CallExpression')) return false;
  const call = t.argument;
  if (!(call.callee.type === 'Identifier' && call.callee.name === 'isCronSecretValid' && call.arguments.length === 1 && isReq(call.arguments[0]))) return false;
  const c = stmt.consequent;
  const ret = c.type === 'BlockStatement' && c.body.length === 1 ? c.body[0] : c;
  if (ret.type !== 'ReturnStatement' || !isPlainAnswer(ret.argument, 401)) return false;
  const json = ret.argument;
  const obj = json.arguments[0];
  return member(json.callee).property.name === 'json' && obj?.type === 'ObjectExpression' && obj.properties.length === 1
    && obj.properties[0].key?.name === 'error' && obj.properties[0].value?.value === 'Unauthorized';
}
/** The names a pre-guard `if` may test: the method, the dark gate, the rate limiter. */
function testReadsOnly(test) {
  let ok = true;
  walk(test, (n, parent) => {
    if (!ok) return;
    if (n.type === 'Identifier') {
      const isProperty = parent && (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') && parent.property === n && !parent.computed;
      const isKey = parent?.type === 'ObjectProperty' && parent.key === n;
      if (isProperty) {
        if (!['method', 'query', 'nextArc'].includes(n.name)) ok = false;
      } else if (!isKey && !['req', 'res', 'applySecurityMiddleware', 'LEAGUE_NEXT_ARC_ENABLED', 'undefined'].includes(n.name)) ok = false;
    } else if (n.type === 'CallExpression') {
      if (!(n.callee.type === 'Identifier' && n.callee.name === 'applySecurityMiddleware')) ok = false;
    } else if (n.type === 'AwaitExpression' || n.type === 'AssignmentExpression' || n.type === 'UpdateExpression') ok = false;
  });
  return ok;
}
/** A statement allowed before the guard: it does no work. */
function isWorkFreeStep(stmt) {
  // const t = Date.now();
  if (stmt.type === 'VariableDeclaration' && stmt.declarations.length === 1) {
    const init = stmt.declarations[0].init;
    return init?.type === 'CallExpression' && member(init.callee)?.object?.name === 'Date' && member(init.callee)?.property?.name === 'now' && init.arguments.length === 0;
  }
  // res.setHeader('…', '…');
  if (stmt.type === 'ExpressionStatement' && stmt.expression.type === 'CallExpression') {
    const m = member(stmt.expression.callee);
    return Boolean(m && isRes(m.object) && m.property.name === 'setHeader' && stmt.expression.arguments.every((a) => a.type === 'StringLiteral'));
  }
  // if (<the method, the dark gate or the rate limiter>) { return; | return res.status(n).json/end(…); }
  if (stmt.type === 'IfStatement' && !stmt.alternate && testReadsOnly(stmt.test)) {
    const c = stmt.consequent;
    const ret = c.type === 'BlockStatement' && c.body.length === 1 ? c.body[0] : c;
    return ret.type === 'ReturnStatement' && (ret.argument === null || isPlainAnswer(ret.argument));
  }
  return false;
}
/** Every way a listed handler departs from the one form; empty = it holds. */
function formProblemsOf(file) {
  const problems = [];
  const imports = guardImportsOf(file);
  if (!(imports.length === 1 && imports[0].imported === 'isCronSecretValid' && imports[0].local === 'isCronSecretValid')) {
    problems.push(`imports from the guard module: ${JSON.stringify(imports)} (want exactly { isCronSecretValid })`);
  }
  const fn = defaultHandlerOf(file);
  if (!fn) return [...problems, 'no default-exported handler function'];
  if (!isReq(fn.params[0]) || !isRes(fn.params[1])) problems.push('the handler\'s first two parameters are not (req, res)');
  const body = fn.body?.body ?? [];
  const at = body.findIndex(isTheGuard);
  if (at < 0) return [...problems, 'no top-level `if (!isCronSecretValid(req)) { return res.status(401).json({ error: \'Unauthorized\' }); }`'];
  if (body.slice(at + 1).some(isTheGuard)) problems.push('the guard appears twice');
  body.slice(0, at).forEach((stmt) => { if (!isWorkFreeStep(stmt)) problems.push(`line ${lineOf(stmt)}: a step before the guard that is not work-free`); });
  const refs = guardReferences(file);
  if (refs.length !== 1) problems.push(`isCronSecretValid is referenced at lines ${refs.join(', ')} (want only the guard's own line)`);
  return problems;
}

// ── The census ──────────────────────────────────────────────────────────────────────────────────────────────────────
const FILES = apiSourceFiles();
const LISTED = GUARDED_HANDLERS.map((h) => h.file);

describe('the scheduler guard census', () => {
  it('reads a real tree: the guard, the listed handlers and the exceptions are all among the files it reads', () => {
    expect(FILES.length).toBeGreaterThan(500);
    for (const f of [GUARD_MODULE, ...LISTED, ...Object.keys(CRON_SECRET_READERS), ...Object.keys(BEARER_COMPARERS)]) {
      expect(FILES, f).toContain(f);
    }
    expect(new Set(LISTED).size).toBe(LISTED.length);
    expect(LISTED.length).toBe(54);
  });

  it('1. no code under api/ reads the x-vercel-cron header', () => {
    const found = FILES.flatMap((f) => vercelCronHeaderReads(f).map((line) => `${f}:${line}`));
    expect(found).toEqual([]);
  });

  it('2a. CRON_SECRET is read only by the guard and the named exceptions, and every exception still reads it', () => {
    const readers = FILES.filter((f) => cronSecretReads(f).length > 0);
    const unexpected = readers.filter((f) => !(f in CRON_SECRET_READERS)).map((f) => `${f}:${cronSecretReads(f).join(',')}`);
    expect(unexpected).toEqual([]);
    expect(Object.keys(CRON_SECRET_READERS).filter((f) => !readers.includes(f)), 'a stale exception').toEqual([]);
  });

  it('2b. no code compares a request to a `Bearer …` string outside the named exceptions, and every exception still does', () => {
    const comparers = FILES.filter((f) => bearerComparisons(f).length > 0);
    const unexpected = comparers.filter((f) => !(f in BEARER_COMPARERS)).map((f) => `${f}:${bearerComparisons(f).join(',')}`);
    expect(unexpected).toEqual([]);
    expect(Object.keys(BEARER_COMPARERS).filter((f) => !comparers.includes(f)), 'a stale exception').toEqual([]);
  });

  it('2c. the guard module reads CRON_SECRET once and compares through timingSafeEqual only', () => {
    expect(cronSecretReads(GUARD_MODULE)).toHaveLength(1);
    expect(bearerComparisons(GUARD_MODULE)).toEqual([]);
  });

  it('3. every listed handler calls the guard in the one form, with only work-free steps before it', () => {
    const problems = LISTED.flatMap((f) => formProblemsOf(f).map((p) => `${f}: ${p}`));
    expect(problems).toEqual([]);
  });

  it('4. the files that call the guard are exactly THE LIST', () => {
    const callers = FILES.filter((f) => f !== GUARD_MODULE && (guardImportsOf(f).length > 0 || guardReferences(f).length > 0));
    expect(callers.filter((f) => !LISTED.includes(f)), 'calls the guard but is not listed').toEqual([]);
    expect(LISTED.filter((f) => !callers.includes(f)), 'listed but does not call the guard').toEqual([]);
  });

  it('5. every vercel.json cron path is a listed, scheduled handler — and the list marks no other path scheduled', () => {
    const vercel = JSON.parse(readFileSync(join(REPO, 'vercel.json'), 'utf8'));
    expect(vercel.crons.length).toBeGreaterThan(0);
    const scheduledFiles = [...new Set(vercel.crons.map((c) => {
      const path = c.path.split('?')[0];
      expect(path.startsWith('/api/'), c.path).toBe(true);
      return `${path.slice(1)}.js`;
    }))].sort();
    const listedScheduled = GUARDED_HANDLERS.filter((h) => h.scheduled).map((h) => h.file).sort();
    expect(scheduledFiles).toEqual(listedScheduled);
  });
});

describe('the census sees what it is for (each reading on a planted source)', () => {
  // Each reading is run on a small planted module, so a reading that went blind fails here, not silently.
  const plant = (name, src) => {
    const file = `__planted__/${name}.js`;
    parsed.set(file, parse(src, { sourceType: 'module', plugins: ['jsx'], allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }));
    return file;
  };
  it('the header, in a string, a template or a bracket read — but not in a comment or a longer header name', () => {
    expect(vercelCronHeaderReads(plant('h1', "const v = req.headers['x-vercel-cron'] === '1';"))).toEqual([1]);
    expect(vercelCronHeaderReads(plant('h2', 'const v = req.headers[`X-Vercel-Cron`];'))).toEqual([1]);
    expect(vercelCronHeaderReads(plant('h3', "// req.headers['x-vercel-cron']\nconst s = req.headers['x-vercel-cron-schedule'];"))).toEqual([]);
  });
  it('a CRON_SECRET read in every spelling — but not a local constant of that name', () => {
    expect(cronSecretReads(plant('s1', 'const a = process.env.CRON_SECRET;'))).toEqual([1]);
    expect(cronSecretReads(plant('s2', "const a = process.env['CRON_SECRET'];"))).toEqual([1]);
    expect(cronSecretReads(plant('s3', 'const { CRON_SECRET: s } = process.env;'))).toEqual([1]);
    expect(cronSecretReads(plant('s4', 'const a = env?.CRON_SECRET;'))).toEqual([1]);
    expect(cronSecretReads(plant('s5', "const CRON_SECRET = 'x'; const h = `Bearer ${CRON_SECRET}`;"))).toEqual([]);
  });
  it('a bearer comparison, either side, template or concatenation', () => {
    expect(bearerComparisons(plant('b1', 'if (a !== `Bearer ${s}`) {}'))).toEqual([1]);
    expect(bearerComparisons(plant('b2', "if ('Bearer ' + s === a) {}"))).toEqual([1]);
    expect(bearerComparisons(plant('b3', 'const h = { authorization: `Bearer ${s}` };'))).toEqual([]);
  });
  it('the one form, and each way out of it', () => {
    const imp = "import { isCronSecretValid } from '../api/_utils/cronSecretAuth.js';\n";
    const guard = "  if (!isCronSecretValid(req)) {\n    return res.status(401).json({ error: 'Unauthorized' });\n  }\n";
    const ok = (body) => plant(`f${Math.random().toString(36).slice(2)}`, `${imp}export default async function handler(req, res) {\n${body}}\n`);
    // The planted file sits outside api/, so its import resolves against REPO/__planted__: point it back at the module.
    const fix = (file) => { const ast = parsed.get(file); ast.program.body[0].source.value = `../${GUARD_MODULE}`; return file; };
    expect(formProblemsOf(fix(ok(`  const t = Date.now();\n  if (req.method !== 'POST') { return res.status(405).json({ error: 'x' }); }\n${guard}  work();\n`)))).toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.method === 'GET') {\n  ${guard}  }\n  work();\n`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.method === 'POST' && !isCronSecretValid(req)) { return res.status(401).json({ error: 'Unauthorized' }); }\n  work();\n`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.method === 'POST') { return runJob(req, res); }\n${guard}`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  await warmUp();\n${guard}`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (!isCronSecretValid(req)) {\n    return res.status(403).json({ error: 'Unauthorized' });\n  }\n`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.query.testMode === 'true') { return res.status(200).json({}); }\n${guard}`)))).not.toEqual([]);
  });
});
