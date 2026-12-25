// api/forge/parse-signal.linkSafety.test.js
//
// The parse-signal route wired to the REAL link reader
// (api/_utils/publicLinkReader.js). Only the two outermost seams are
// stubbed: the resolver (node:dns/promises) and the network (node:https).
// No row makes a real request: both mocks throw unless a row sets them, and
// the global fetch is replaced by a function that fails the row if called.
//
// What these rows prove that the reader's own tests cannot:
//   - the route requests a dropped link through the checked reader and by
//     no other way;
//   - a refused link is the same outcome as a failed fetch, down to the
//     prompt the model gets and the response the player gets;
//   - the log line names the reason code only, never the address.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import zlib from 'node:zlib';

// ==================== HOISTED MOCK STATE ====================

const { dnsState, httpsState, haikuCallArgs, shadowLogCalls } = vi.hoisted(() => ({
  dnsState: { lookup: null, calls: [] },
  httpsState: { respond: null, calls: [], requests: [] },
  haikuCallArgs: { current: [] },
  shadowLogCalls: { current: [] },
}));

// ==================== MOCKS ====================

let activeFirestore = null;

vi.mock('node:dns/promises', () => {
  const lookup = (...args) => {
    dnsState.calls.push(args);
    if (!dnsState.lookup) throw new Error('this row did not set a resolver: no real lookup in tests');
    return dnsState.lookup(...args);
  };
  return { default: { lookup }, lookup };
});

vi.mock('node:https', () => {
  const request = (options, onResponse) => {
    httpsState.calls.push(options);
    if (!httpsState.respond) throw new Error('this row did not set a network: no real request in tests');
    const req = new EventEmitter();
    req.destroyCount = 0;
    req.destroy = () => {
      req.destroyCount += 1;
    };
    req.end = () => {
      queueMicrotask(() => {
        const reply = httpsState.respond(options, httpsState.calls.length);
        if (reply instanceof Error) {
          req.emit('error', reply);
          return;
        }
        const response = Readable.from(reply.body);
        response.statusCode = reply.status;
        response.headers = reply.headers;
        onResponse(response);
      });
    };
    httpsState.requests.push(req);
    return req;
  };
  return { default: { request }, request };
});

vi.mock('../_utils/firebaseAdmin.js', () => ({
  getFirebaseAdmin: () => activeFirestore,
}));

vi.mock('../_utils/security.js', () => ({
  applySecurityMiddleware: () => false,
}));

vi.mock('../_utils/authMiddleware.js', () => ({
  requireAuth: async () => ({ uid: 'test-user' }),
}));

vi.mock('../_utils/shadowLogger.js', () => ({
  logSignalDrops: async (record) => {
    shadowLogCalls.current.push(record);
  },
}));

vi.mock('@vercel/functions', () => ({
  waitUntil: (p) => p,
}));

vi.mock('@anthropic-ai/sdk', () => ({
  default: class Anthropic {
    constructor() {
      this.messages = {
        create: async (args) => {
          haikuCallArgs.current.push(args);
          return {
            content: [
              {
                type: 'tool_use',
                input: {
                  extractedText: 'Apple is going hard on AI inference',
                  topic: 'Apple AI inference push',
                  tickers: ['AAPL'],
                  impliedTickers: [],
                  confidence: 0.85,
                  contentType: 'article',
                  signalDirection: 'bullish',
                  timeHorizon: 'positional',
                  referencedDate: '',
                  dataPoints: [],
                },
              },
            ],
            usage: { input_tokens: 100, output_tokens: 50 },
          };
        },
      };
    }
  },
}));

vi.mock('firebase-admin/firestore', () => ({
  Timestamp: {
    fromMillis: (ms) => ({ toMillis: () => ms, _ms: ms }),
  },
}));

const { default: handler } = await import('./parse-signal.js');

// ==================== HELPERS ====================

const PUBLIC_V4 = '93.184.216.34';
const PUBLIC_V4_B = '151.101.1.140';
const HTML = { 'content-type': 'text/html; charset=utf-8' };

const ARTICLE = [
  '<html><head><title>Apple earnings</title></head><body><article>',
  '<h1>Apple beats on services</h1>',
  `<p>${'Apple Inc. reported services revenue well ahead of what analysts expected this quarter. '.repeat(6)}</p>`,
  `<p>${'The company also raised its outlook for the holiday quarter on strong iPhone demand. '.repeat(6)}</p>`,
  '</article></body></html>',
].join('');

function makeFakeFirestore() {
  const docs = new Map();
  const ref = (key) => ({
    get: async () => ({ exists: docs.has(key), data: () => docs.get(key) }),
    set: async (data) => {
      docs.set(key, data);
    },
  });
  return {
    docs,
    collection: (name) => ({
      doc: (id) => {
        if (name === 'signalDropCache') return ref(`cache/${id}`);
        if (name === 'users') {
          return { collection: (sub) => ({ doc: (dropId) => ref(`users/${id}/${sub}/${dropId}`) }) };
        }
        throw new Error(`Unmocked collection: ${name}`);
      },
    }),
  };
}

function makeReqRes(body) {
  const req = { method: 'POST', body };
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
  return { req, res };
}

// Resolver over a map of name -> addresses; an unknown name fails the way
// the real resolver does, with the host name in the message.
function resolveWith(map) {
  dnsState.lookup = async (name) => {
    if (!Object.prototype.hasOwnProperty.call(map, name)) throw new Error(`getaddrinfo ENOTFOUND ${name}`);
    return map[name].map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
  };
}

const page = (text = ARTICLE, headers = HTML) => ({ status: 200, headers, body: [Buffer.from(text, 'utf8')] });
const redirectTo = (location) => ({ status: 302, headers: { location }, body: [] });

// The fields whose value is the clock's, not the drop's.
const CLOCK_FIELDS = ['droppedAt', 'createdAt', 'expiresAt'];

// Every document the route stored, by path, with the clock's fields set
// aside: [path, the document's field names, the document without them].
function storedDocs(firestore) {
  return [...firestore.docs.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, data]) => {
      const rest = Object.fromEntries(Object.entries(data).filter(([field]) => !CLOCK_FIELDS.includes(field)));
      return { path, fields: Object.keys(data).sort(), rest };
    });
}

// One fresh drop through the route. Returns what the player got, what the
// model got, what was logged and what was stored.
async function drop(url, dropId = 'drop-link') {
  activeFirestore = makeFakeFirestore();
  haikuCallArgs.current = [];
  shadowLogCalls.current = [];
  const { req, res } = makeReqRes({ type: 'url', url, dropId });
  await handler(req, res);
  const { droppedAt: _droppedAt, ...log } = shadowLogCalls.current.find((r) => !r.event) ?? {};
  return {
    status: res.statusCode,
    body: res.body,
    prompt: haikuCallArgs.current[0]?.messages?.[0]?.content ?? null,
    modelCall: haikuCallArgs.current[0] ?? null,
    log,
    stored: storedDocs(activeFirestore),
  };
}

let fetchSpy;
let warnSpy;
let errorSpy;
let logSpy;
let infoSpy;

beforeEach(() => {
  dnsState.lookup = null;
  dnsState.calls = [];
  httpsState.respond = null;
  httpsState.calls = [];
  httpsState.requests = [];
  fetchSpy = vi.fn(() => {
    throw new Error('the route must not call fetch for a dropped link');
  });
  vi.stubGlobal('fetch', fetchSpy);
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const everyConsoleLine = () =>
  [warnSpy, errorSpy, logSpy, infoSpy]
    .flatMap((spy) => spy.mock.calls)
    .map((args) => args.map((arg) => (arg instanceof Error ? `${arg.message} ${arg.stack}` : String(arg))).join(' '));

const FAILED_MARK = '[URL FETCH FAILED';
const BODY_MARK = 'FETCHED PAGE BODY:';

// ==================== ROWS ====================

describe('parse-signal link safety: an allowed public link', () => {
  it('is read through the checked reader: resolved first, requested at the checked address, never by fetch', async () => {
    resolveWith({ 'news.example.com': [PUBLIC_V4] });
    httpsState.respond = () => page();

    const result = await drop('https://news.example.com/apple-earnings?ref=home');

    expect(result.status).toBe(200);
    expect(result.log.urlFetchSucceeded).toBe(true);
    expect(result.log.readabilityOutcome).toBe('extracted');
    expect(result.prompt).toContain(BODY_MARK);
    expect(result.prompt).toContain('Apple Inc. reported services revenue');
    expect(result.prompt).not.toContain(FAILED_MARK);

    expect(dnsState.calls).toEqual([['news.example.com', { all: true, verbatim: true }]]);
    expect(httpsState.calls).toHaveLength(1);
    expect(httpsState.calls[0].host).toBe(PUBLIC_V4);
    expect(httpsState.calls[0].servername).toBe('news.example.com');
    expect(httpsState.calls[0].headers.Host).toBe('news.example.com');
    expect(httpsState.calls[0].path).toBe('/apple-earnings?ref=home');
    expect(httpsState.calls[0].port).toBe(443);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('follows a redirect to another public host by hand, checking the new name', async () => {
    resolveWith({ 'short.example.com': [PUBLIC_V4], 'news.example.org': [PUBLIC_V4_B] });
    httpsState.respond = (_options, n) => (n === 1 ? redirectTo('https://news.example.org/story') : page());

    const result = await drop('https://short.example.com/abc');

    expect(result.log.urlFetchSucceeded).toBe(true);
    expect(dnsState.calls.map((call) => call[0])).toEqual(['short.example.com', 'news.example.org']);
    expect(httpsState.calls.map((options) => options.host)).toEqual([PUBLIC_V4, PUBLIC_V4_B]);
    expect(httpsState.calls.map((options) => options.servername)).toEqual(['short.example.com', 'news.example.org']);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('reads a page that arrives gzip-compressed although a plain one was asked for', async () => {
    resolveWith({ 'news.example.com': [PUBLIC_V4] });
    httpsState.respond = () => ({
      status: 200,
      headers: { ...HTML, 'content-encoding': 'gzip' },
      body: [zlib.gzipSync(Buffer.from(ARTICLE, 'utf8'))],
    });

    const result = await drop('https://news.example.com/apple-earnings');

    expect(result.log.urlFetchSucceeded).toBe(true);
    expect(result.log.readabilityOutcome).toBe('extracted');
    expect(result.prompt).toContain(BODY_MARK);
    expect(result.prompt).toContain('Apple Inc. reported services revenue');
    expect(result.prompt).not.toContain(FAILED_MARK);
    expect(httpsState.calls[0].headers['Accept-Encoding']).toBe('identity');
    expect(httpsState.requests[0].destroyCount).toBeGreaterThanOrEqual(1);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('stops reading a long page at the cap instead of pulling the whole body', async () => {
    resolveWith({ 'news.example.com': [PUBLIC_V4] });
    let yielded = 0;
    function* longBody() {
      for (let i = 0; i < 100; i += 1) {
        yielded += 1;
        yield Buffer.from('y'.repeat(10_000), 'utf8'); // 1,000,000 characters in all
      }
    }
    httpsState.respond = () => ({ status: 200, headers: { 'content-type': 'text/plain' }, body: longBody() });

    const result = await drop('https://news.example.com/very-long');

    expect(result.log.urlFetchSucceeded).toBe(true);
    expect(result.prompt).toContain(BODY_MARK);
    // The page is one unbroken run of the same letter: the model gets
    // exactly the first 200,000 of its 1,000,000.
    const runs = result.prompt.match(/y{1000,}/g) || [];
    expect(runs.map((run) => run.length)).toEqual([200_000]);
    // 20 chunks reach the cap. The stream may have a few more buffered, but
    // nowhere near all 100.
    expect(yielded).toBeGreaterThanOrEqual(20);
    expect(yielded).toBeLessThan(60);
    expect(httpsState.requests[0].destroyCount).toBeGreaterThanOrEqual(1);
  });
});

describe('parse-signal link safety: a refused link is the same outcome as a failed fetch', () => {
  it('gives the player the same response and the model the same prompt as a failed fetch, and requests nothing', async () => {
    const url = 'https://inside.example.com/admin?token=abc';

    // A: refused, because the name resolves to a private address.
    resolveWith({ 'inside.example.com': ['10.0.0.5'] });
    httpsState.respond = () => page('SECRET INTERNAL PAGE');
    const refused = await drop(url);
    const requestsWhenRefused = httpsState.calls.length;

    // B: a failed fetch, as the route always had: a public address whose
    // server cannot be reached.
    resolveWith({ 'inside.example.com': [PUBLIC_V4] });
    httpsState.respond = () => new Error('connect ECONNREFUSED');
    const failed = await drop(url);

    // C: a failed fetch of the other kind: the server answers 500.
    httpsState.respond = () => ({ status: 500, headers: HTML, body: [Buffer.from('oops')] });
    const serverError = await drop(url);

    expect(requestsWhenRefused).toBe(0);
    expect(refused.status).toBe(200);
    expect(refused.body).toEqual(failed.body);
    expect(refused.body).toEqual(serverError.body);
    expect(refused.modelCall).toEqual(failed.modelCall);
    expect(refused.modelCall).toEqual(serverError.modelCall);
    expect(refused.log).toEqual(failed.log);
    expect(refused.log).toEqual(serverError.log);

    expect(refused.log.urlFetchSucceeded).toBe(false);
    expect(refused.log.readabilityOutcome).toBe('not_applicable');
    expect(refused.prompt).toContain(FAILED_MARK);
    expect(refused.prompt).not.toContain(BODY_MARK);
    expect(refused.prompt).not.toContain('SECRET INTERNAL PAGE');
    expect(Object.keys(refused.body).sort()).toEqual(
      ['cached', 'contentHash', 'dropId', 'parse', 'shouldBailout', 'shouldHardCheckpoint', 'validation'],
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('stores the same two documents as a failed fetch, with the same fields: no reason, no trace of why', async () => {
    const url = 'https://inside.example.com/admin?token=abc';

    resolveWith({ 'inside.example.com': ['10.0.0.5'] });
    httpsState.respond = () => page('SECRET INTERNAL PAGE');
    const refused = await drop(url);

    resolveWith({ 'inside.example.com': [PUBLIC_V4] });
    httpsState.respond = () => new Error('connect ECONNREFUSED');
    const failed = await drop(url);

    httpsState.respond = () => ({ status: 500, headers: HTML, body: [Buffer.from('oops')] });
    const serverError = await drop(url);

    // The field lists are written out, so a field added to what is stored
    // fails here even if every kind of failed read gets it.
    expect(refused.stored.map((doc) => [doc.path, doc.fields])).toEqual([
      [
        `cache/${refused.body.contentHash}`,
        ['contentHash', 'createdAt', 'expiresAt', 'parse', 'shouldBailout', 'shouldHardCheckpoint', 'validation'],
      ],
      [
        'users/test-user/signalDrops/drop-link',
        [
          'cacheHit', 'contentHash', 'dropId', 'droppedAt', 'expansion', 'input', 'outcome', 'parse',
          'shouldBailout', 'shouldHardCheckpoint', 'userId', 'validation',
        ],
      ],
    ]);
    expect(refused.stored).toEqual(failed.stored);
    expect(refused.stored).toEqual(serverError.stored);
    // The drop record keeps the link as the player sent it, as it always has.
    expect(refused.stored[1].rest.input).toEqual({ type: 'url', note: null, url });
    // Nothing stored names a reason code or the address the name pointed to.
    const everything = JSON.stringify(refused.stored);
    expect(everything).not.toContain('address_private');
    expect(everything).not.toContain('10.0.0.5');
    expect(everything).not.toContain('SECRET');
  });

  // Each refused form, through the route. `requests` is how many requests
  // the network saw before the refusal.
  const forms = [
    { title: 'plain http', url: 'http://news.example.com/story', reason: 'scheme', requests: 0 },
    { title: 'another port', url: 'https://news.example.com:8443/story', reason: 'port', requests: 0 },
    { title: 'a user name and password', url: 'https://user:secret@news.example.com/', reason: 'credentials', requests: 0 },
    { title: 'a dotted IP', url: 'https://169.254.169.254/latest/meta-data/', reason: 'host_ip', requests: 0 },
    { title: 'a decimal IP', url: 'https://2130706433/', reason: 'host_ip', requests: 0 },
    { title: 'a hex IP', url: 'https://0x7f000001/', reason: 'host_ip', requests: 0 },
    { title: 'an octal IP', url: 'https://0177.0.0.1/', reason: 'host_ip', requests: 0 },
    { title: 'an IPv6 loopback', url: 'https://[::1]/', reason: 'host_ip', requests: 0 },
    { title: 'an IPv4 address mapped into IPv6', url: 'https://[::ffff:127.0.0.1]/', reason: 'host_ip', requests: 0 },
    { title: 'localhost', url: 'https://localhost/admin', reason: 'host_localhost', requests: 0 },
    { title: 'a name with no dot', url: 'https://intranet/wiki', reason: 'host_no_dot', requests: 0 },
    { title: 'a .local name', url: 'https://printer.local/', reason: 'host_suffix', requests: 0 },
    { title: 'an .internal name', url: 'https://metadata.google.internal/', reason: 'host_suffix', requests: 0 },
    { title: 'a .localhost name', url: 'https://app.localhost/', reason: 'host_suffix', requests: 0 },
    { title: 'a name resolving to a loopback address', url: 'https://loop.example.net/', reason: 'address_loopback', requests: 0 },
    { title: 'a name resolving to a mapped private address', url: 'https://mapped.example.net/', reason: 'address_private', requests: 0 },
    { title: 'a name resolving to one public and one private address', url: 'https://mixed.example.net/', reason: 'address_private', requests: 0 },
    { title: 'a redirect to a private address', url: 'https://hop-private.example.net/', reason: 'address_private', requests: 1 },
    { title: 'a redirect to the metadata address', url: 'https://hop-metadata.example.net/', reason: 'host_ip', requests: 1 },
    { title: 'a redirect to plain http', url: 'https://hop-http.example.net/', reason: 'scheme', requests: 1 },
    { title: 'a fourth redirect', url: 'https://hop-loop.example.net/', reason: 'redirect_limit', requests: 4 },
    { title: 'a wrong content type', url: 'https://pdf.example.net/report.pdf', reason: 'content_type', requests: 1 },
    { title: 'a name that does not resolve', url: 'https://nowhere.example.net/', reason: 'resolve_failed', requests: 0 },
  ];
  for (const row of forms) {
    it(`${row.title}: not read, logged as ${row.reason} only, the model told the fetch failed`, async () => {
      resolveWith({
        'news.example.com': [PUBLIC_V4],
        'loop.example.net': ['127.0.0.1'],
        'mapped.example.net': ['::ffff:10.0.0.5'],
        'mixed.example.net': [PUBLIC_V4, '192.168.1.20'],
        'hop-private.example.net': [PUBLIC_V4],
        'inside.example.net': ['10.0.0.5'],
        'hop-metadata.example.net': [PUBLIC_V4],
        'hop-http.example.net': [PUBLIC_V4],
        'hop-loop.example.net': [PUBLIC_V4],
        'pdf.example.net': [PUBLIC_V4],
      });
      httpsState.respond = (options, n) => {
        if (options.servername === 'hop-private.example.net') return redirectTo('https://inside.example.net/admin');
        if (options.servername === 'hop-metadata.example.net') return redirectTo('https://169.254.169.254/latest/meta-data/');
        if (options.servername === 'hop-http.example.net') return redirectTo('http://news.example.com/story');
        if (options.servername === 'hop-loop.example.net') return redirectTo(`/again-${n}`);
        if (options.servername === 'pdf.example.net') return page('%PDF-1.7 SECRET', { 'content-type': 'application/pdf' });
        return page('SECRET INTERNAL PAGE');
      };

      const result = await drop(row.url);

      expect(result.status).toBe(200);
      expect(result.log.urlFetchSucceeded).toBe(false);
      expect(result.log.readabilityOutcome).toBe('not_applicable');
      expect(result.prompt).toContain(FAILED_MARK);
      expect(result.prompt).not.toContain(BODY_MARK);
      expect(result.prompt).not.toContain('SECRET');
      expect(httpsState.calls).toHaveLength(row.requests);
      expect(warnSpy.mock.calls).toEqual([['[parse-signal] link not read:', row.reason]]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  }
});

describe('parse-signal link safety: the log line names the reason code only', () => {
  it('writes one line holding the code, and no console line holds any part of the address', async () => {
    const parts = ['zq-host-7f3a', 'zq-path-91c2', 'zq-query-55de', 'zq-hop-0b1e', '10.44.55.66'];
    resolveWith({
      'zq-host-7f3a.example.com': [PUBLIC_V4],
      'zq-hop-0b1e.example.net': ['10.44.55.66'],
    });
    httpsState.respond = () => redirectTo('https://zq-hop-0b1e.example.net/zq-path-91c2');

    const result = await drop('https://zq-host-7f3a.example.com/zq-path-91c2?k=zq-query-55de');

    expect(result.log.urlFetchSucceeded).toBe(false);
    expect(warnSpy.mock.calls).toEqual([['[parse-signal] link not read:', 'address_private']]);
    const lines = everyConsoleLine();
    expect(lines).toHaveLength(1);
    for (const part of parts) {
      for (const line of lines) expect(line).not.toContain(part);
    }
  });

  it('holds no part of the address when the resolver fails with the host name in its message', async () => {
    resolveWith({});

    const result = await drop('https://zq-host-7f3a.example.com/zq-path-91c2');

    expect(result.log.urlFetchSucceeded).toBe(false);
    expect(warnSpy.mock.calls).toEqual([['[parse-signal] link not read:', 'resolve_failed']]);
    for (const line of everyConsoleLine()) {
      expect(line).not.toContain('zq-host-7f3a');
      expect(line).not.toContain('ENOTFOUND');
    }
  });
});

describe('parse-signal link safety: the other paths are untouched', () => {
  it('a text drop and an image drop resolve nothing and request nothing', async () => {
    activeFirestore = makeFakeFirestore();
    const text = makeReqRes({ type: 'text', text: 'Apple is going hard on AI https://10.0.0.5/admin', dropId: 'drop-text' });
    await handler(text.req, text.res);
    const image = makeReqRes({
      type: 'image',
      imageBase64: Buffer.from('fake-png-bytes').toString('base64'),
      dropId: 'drop-image',
    });
    await handler(image.req, image.res);

    expect(text.res.statusCode).toBe(200);
    expect(image.res.statusCode).toBe(200);
    expect(dnsState.calls).toEqual([]);
    expect(httpsState.calls).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
