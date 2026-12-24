// api/_utils/publicLinkReader.test.js
//
// The link reader's checks, with a stubbed resolver and a stubbed network.
// Nothing here makes a real request: node:dns/promises and node:https are
// mocked for the whole file and throw unless a row sets them, and most rows
// hand readPublicLink its own `resolve` and `open` stand-ins.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';

const { dnsState, httpsState } = vi.hoisted(() => ({
  dnsState: { lookup: null, calls: [] },
  httpsState: { request: null, calls: [] },
}));

vi.mock('node:dns/promises', () => {
  const lookup = (...args) => {
    dnsState.calls.push(args);
    if (!dnsState.lookup) throw new Error('this row did not set a resolver: no real lookup in tests');
    return dnsState.lookup(...args);
  };
  return { default: { lookup }, lookup };
});

vi.mock('node:https', () => {
  const request = (...args) => {
    httpsState.calls.push(args);
    if (!httpsState.request) throw new Error('this row did not set a network: no real request in tests');
    return httpsState.request(...args);
  };
  return { default: { request }, request };
});

import {
  readPublicLink,
  checkLinkAddress,
  hostRefusal,
  addressRefusal,
  openPinned,
  MAX_REDIRECTS,
} from './publicLinkReader.js';

beforeEach(() => {
  dnsState.lookup = null;
  dnsState.calls = [];
  httpsState.request = null;
  httpsState.calls = [];
});

// ==================== STAND-INS ====================

const PUBLIC_V4 = '93.184.216.34';
const PUBLIC_V4_B = '151.101.1.140';
const PUBLIC_V6 = '2606:4700:4700::1111';

// Every reason the reader may give. A reason outside this list fails
// "reasons are codes" below.
const REASONS = new Set([
  'url_invalid', 'scheme', 'port', 'credentials',
  'host_ip', 'host_localhost', 'host_no_dot', 'host_suffix', 'host_invalid',
  'resolve_failed',
  'address_loopback', 'address_private', 'address_link_local', 'address_shared',
  'address_multicast', 'address_unspecified', 'address_reserved', 'address_invalid',
  'redirect_limit', 'redirect_location',
  'http_status', 'content_type', 'content_encoding',
  'timeout', 'network',
]);

// A resolver over a map of name -> addresses. A value may be a function of
// the call count for that name (to change the answer between calls).
function resolverOf(map) {
  const calls = [];
  const resolve = async (name) => {
    calls.push(name);
    const count = calls.filter((n) => n === name).length;
    const entry = Object.prototype.hasOwnProperty.call(map, name) ? map[name] : null;
    const addresses = typeof entry === 'function' ? entry(count) : entry;
    if (!addresses) throw new Error(`getaddrinfo ENOTFOUND ${name}`);
    return addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
  };
  return { resolve, calls };
}

// A body that yields the given chunks and counts how many were pulled.
function countedBody(chunks) {
  const state = { pulled: 0 };
  const body = {
    [Symbol.asyncIterator]() {
      let index = 0;
      return {
        next: async () => {
          state.pulled += 1;
          if (index >= chunks.length) return { done: true, value: undefined };
          const chunk = chunks[index];
          index += 1;
          return { done: false, value: typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk };
        },
      };
    },
  };
  return { body, state };
}

const HTML = { 'content-type': 'text/html; charset=utf-8' };

function page({ status = 200, headers = HTML, chunks = ['<p>hello</p>'] } = {}) {
  return { status, headers, chunks };
}

function redirectTo(location, status = 302) {
  return { status, headers: location === undefined ? {} : { location }, chunks: [] };
}

// A network: `answer(request, n)` gives the n-th (1-based) response.
function networkOf(answer) {
  const calls = [];
  const bodies = [];
  let closed = 0;
  const open = async (request) => {
    calls.push({ name: request.name, address: request.address, path: request.path });
    const reply = answer(request, calls.length);
    if (reply instanceof Error) throw reply;
    const { body, state } = countedBody(reply.chunks);
    bodies.push(state);
    return {
      status: reply.status,
      headers: reply.headers,
      body,
      close: () => {
        closed += 1;
      },
    };
  };
  return { open, calls, bodies, closedCount: () => closed };
}

const never = () => new Promise(() => {});

// ==================== CHECKS 1 AND 2: THE ADDRESS AS WRITTEN ====================

describe('publicLinkReader: checks 1 and 2, the address as written', () => {
  const refused = [
    { link: 'http://example.com/', reason: 'scheme' },
    { link: 'ftp://example.com/file', reason: 'scheme' },
    { link: 'file:///etc/passwd', reason: 'scheme' },
    { link: 'gopher://example.com/', reason: 'scheme' },
    { link: 'https://example.com:8443/', reason: 'port' },
    { link: 'https://example.com:80/', reason: 'port' },
    { link: 'https://example.com:444/', reason: 'port' },
    { link: 'https://user@example.com/', reason: 'credentials' },
    { link: 'https://user:secret@example.com/', reason: 'credentials' },
    { link: 'https://:secret@example.com/', reason: 'credentials' },
    { link: 'https://127.0.0.1/', reason: 'host_ip' },
    { link: 'https://8.8.8.8/', reason: 'host_ip' },
    { link: 'https://2130706433/', reason: 'host_ip' }, // decimal
    { link: 'https://0x7f000001/', reason: 'host_ip' }, // hex
    { link: 'https://0x7f.0.0.1/', reason: 'host_ip' }, // hex, dotted
    { link: 'https://0177.0.0.1/', reason: 'host_ip' }, // octal, dotted
    { link: 'https://017700000001/', reason: 'host_ip' }, // octal
    { link: 'https://127.1/', reason: 'host_ip' }, // short
    { link: 'https://169.254.169.254/latest/meta-data/', reason: 'host_ip' },
    { link: 'https://[::1]/', reason: 'host_ip' },
    { link: 'https://[::ffff:127.0.0.1]/', reason: 'host_ip' },
    { link: 'https://[2606:4700:4700::1111]/', reason: 'host_ip' },
    { link: 'https://localhost/', reason: 'host_localhost' },
    { link: 'https://LOCALHOST/', reason: 'host_localhost' },
    { link: 'https://localhost./', reason: 'host_localhost' },
    { link: 'https://intranet/', reason: 'host_no_dot' },
    { link: 'https://intranet./', reason: 'host_no_dot' },
    { link: 'https://printer.local/', reason: 'host_suffix' },
    { link: 'https://printer.local./', reason: 'host_suffix' },
    { link: 'https://db.internal/', reason: 'host_suffix' },
    { link: 'https://metadata.google.internal/', reason: 'host_suffix' },
    { link: 'https://app.localhost/', reason: 'host_suffix' },
    { link: 'https://PRINTER.LOCAL/', reason: 'host_suffix' },
    { link: 'not a link', reason: 'url_invalid' },
    { link: '', reason: 'url_invalid' },
  ];
  for (const row of refused) {
    it(`refuses ${JSON.stringify(row.link)} as ${row.reason}`, () => {
      expect(checkLinkAddress(row.link)).toEqual({ ok: false, reason: row.reason });
    });
  }

  const allowed = [
    { link: 'https://example.com/', name: 'example.com' },
    { link: 'https://example.com:443/path?q=1', name: 'example.com' },
    { link: 'https://EXAMPLE.com/', name: 'example.com' },
    { link: 'https://example.com./', name: 'example.com' },
    { link: 'https://sub.example.co.uk/a/b', name: 'sub.example.co.uk' },
    { link: 'https://localhost.example.com/', name: 'localhost.example.com' },
    { link: 'https://internal.example.com/', name: 'internal.example.com' },
    { link: 'https://local.example.com/', name: 'local.example.com' },
    { link: 'https://www.thelocal.se/', name: 'www.thelocal.se' },
    { link: 'https://example.notlocal/', name: 'example.notlocal' },
    { link: 'https://example.notinternal/', name: 'example.notinternal' },
    { link: 'https://example.notlocalhost/', name: 'example.notlocalhost' },
    { link: 'https://beef.cafe/', name: 'beef.cafe' },
  ];
  for (const row of allowed) {
    it(`allows ${JSON.stringify(row.link)}`, () => {
      const checked = checkLinkAddress(row.link);
      expect(checked.ok).toBe(true);
      expect(checked.name).toBe(row.name);
    });
  }

  // The URL parser rewrites every numeric form before hostRefusal sees it.
  // These rows hand hostRefusal the raw strings, as if a parser had let them
  // through as names, so each line of the host check has its own row.
  const rawHosts = [
    { host: '127.0.0.1', reason: 'host_ip' },
    { host: '::1', reason: 'host_ip' },
    { host: '[::1]', reason: 'host_ip' },
    { host: '2130706433', reason: 'host_ip' },
    { host: '0x7f000001', reason: 'host_ip' },
    { host: '0177.0.0.1', reason: 'host_ip' },
    { host: '127.1', reason: 'host_ip' },
    { host: '0x7f.1', reason: 'host_ip' },
    { host: 'example.123', reason: 'host_ip' },
    { host: 'example.0x1f', reason: 'host_ip' },
    { host: 'localhost', reason: 'host_localhost' },
    { host: 'intranet', reason: 'host_no_dot' },
    { host: 'a.local', reason: 'host_suffix' },
    { host: 'a.internal', reason: 'host_suffix' },
    { host: 'a.localhost', reason: 'host_suffix' },
    { host: '', reason: 'host_invalid' },
    { host: '.', reason: 'host_invalid' },
    { host: 'a..b', reason: 'host_invalid' },
    { host: '.example.com', reason: 'host_invalid' },
    { host: 'example.com', reason: null },
    { host: 'example.c0ffee', reason: null },
    { host: 'beef.cafe', reason: null },
  ];
  for (const row of rawHosts) {
    it(`hostRefusal(${JSON.stringify(row.host)}) is ${row.reason}`, () => {
      expect(hostRefusal(row.host)).toBe(row.reason);
    });
  }
});

// ==================== CHECK 3: WHERE THE NAME POINTS ====================

describe('publicLinkReader: check 3, each kind of address', () => {
  const rows = [
    // IPv4, each range with the addresses on both sides of its edges
    { address: '127.0.0.1', reason: 'address_loopback' },
    { address: '127.255.255.254', reason: 'address_loopback' },
    { address: '126.255.255.255', reason: null },
    { address: '128.0.0.1', reason: null },
    { address: '10.0.0.1', reason: 'address_private' },
    { address: '10.255.255.255', reason: 'address_private' },
    { address: '9.255.255.255', reason: null },
    { address: '11.0.0.0', reason: null },
    { address: '172.16.0.0', reason: 'address_private' },
    { address: '172.31.255.255', reason: 'address_private' },
    { address: '172.15.255.255', reason: null },
    { address: '172.32.0.0', reason: null },
    { address: '192.168.0.1', reason: 'address_private' },
    { address: '192.168.255.255', reason: 'address_private' },
    { address: '192.167.255.255', reason: null },
    { address: '192.169.0.0', reason: null },
    { address: '169.254.169.254', reason: 'address_link_local' },
    { address: '169.254.0.0', reason: 'address_link_local' },
    { address: '169.253.255.255', reason: null },
    { address: '169.255.0.0', reason: null },
    { address: '100.64.0.0', reason: 'address_shared' },
    { address: '100.127.255.255', reason: 'address_shared' },
    { address: '100.63.255.255', reason: null },
    { address: '100.128.0.0', reason: null },
    { address: '224.0.0.1', reason: 'address_multicast' },
    { address: '239.255.255.255', reason: 'address_multicast' },
    { address: '223.255.255.255', reason: null },
    { address: '0.0.0.0', reason: 'address_unspecified' },
    { address: '0.1.2.3', reason: 'address_unspecified' },
    { address: '1.0.0.0', reason: null },
    { address: '240.0.0.1', reason: 'address_reserved' },
    { address: '255.255.255.255', reason: 'address_reserved' },
    { address: '192.0.0.8', reason: 'address_reserved' },
    { address: '192.0.2.5', reason: 'address_reserved' },
    { address: '192.0.1.5', reason: null },
    { address: '192.0.3.5', reason: null },
    { address: '192.88.99.1', reason: 'address_reserved' },
    { address: '192.88.98.1', reason: null },
    { address: '198.18.0.1', reason: 'address_reserved' },
    { address: '198.19.255.255', reason: 'address_reserved' },
    { address: '198.17.255.255', reason: null },
    { address: '198.20.0.0', reason: null },
    { address: '198.51.100.7', reason: 'address_reserved' },
    { address: '198.51.101.7', reason: null },
    { address: '203.0.113.9', reason: 'address_reserved' },
    { address: '203.0.114.9', reason: null },
    { address: '93.184.216.34', reason: null },
    { address: '8.8.8.8', reason: null },
    { address: '172.217.4.46', reason: null },
    // IPv6
    { address: '::', reason: 'address_unspecified' },
    { address: '0:0:0:0:0:0:0:0', reason: 'address_unspecified' },
    { address: '::1', reason: 'address_loopback' },
    { address: '0:0:0:0:0:0:0:1', reason: 'address_loopback' },
    { address: '0000:0000:0000:0000:0000:0000:0000:0001', reason: 'address_loopback' },
    { address: '::2', reason: 'address_reserved' },
    { address: 'fe80::1', reason: 'address_link_local' },
    { address: 'febf::1', reason: 'address_link_local' },
    { address: 'fec0::1', reason: 'address_private' },
    { address: 'feff::1', reason: 'address_private' },
    { address: 'fe00::1', reason: 'address_reserved' },
    { address: 'fc00::1', reason: 'address_private' },
    { address: 'fd12:3456:789a::1', reason: 'address_private' },
    { address: 'fdff:ffff::1', reason: 'address_private' },
    { address: 'fbff::1', reason: 'address_reserved' },
    { address: 'ff02::1', reason: 'address_multicast' },
    { address: 'ff00::', reason: 'address_multicast' },
    { address: 'ffff::1', reason: 'address_multicast' },
    // IPv4 mapped into IPv6, in both written forms, judged as the IPv4 address
    { address: '::ffff:127.0.0.1', reason: 'address_loopback' },
    { address: '::ffff:7f00:1', reason: 'address_loopback' },
    { address: '::FFFF:127.0.0.1', reason: 'address_loopback' },
    { address: '0:0:0:0:0:ffff:127.0.0.1', reason: 'address_loopback' },
    { address: '0:0:0:0:0:ffff:7f00:1', reason: 'address_loopback' },
    { address: '::ffff:10.0.0.1', reason: 'address_private' },
    { address: '::ffff:a00:1', reason: 'address_private' },
    { address: '::ffff:192.168.1.1', reason: 'address_private' },
    { address: '::ffff:172.16.0.1', reason: 'address_private' },
    { address: '::ffff:169.254.169.254', reason: 'address_link_local' },
    { address: '::ffff:a9fe:a9fe', reason: 'address_link_local' },
    { address: '::ffff:100.64.0.1', reason: 'address_shared' },
    { address: '::ffff:224.0.0.1', reason: 'address_multicast' },
    { address: '::ffff:0.0.0.0', reason: 'address_unspecified' },
    { address: '::ffff:240.0.0.1', reason: 'address_reserved' },
    { address: '::ffff:8.8.8.8', reason: null },
    { address: '::ffff:808:808', reason: null },
    // Other ways of carrying an IPv4 address, and space outside public IPv6
    { address: '::127.0.0.1', reason: 'address_reserved' },
    { address: '::7f00:1', reason: 'address_reserved' },
    { address: '::fffe:7f00:1', reason: 'address_reserved' },
    { address: '0:0:0:0:1:ffff:7f00:1', reason: 'address_reserved' },
    { address: '64:ff9b::7f00:1', reason: 'address_reserved' },
    { address: '64:ff9b::a00:1', reason: 'address_reserved' },
    { address: '100::1', reason: 'address_reserved' },
    { address: '1fff::1', reason: 'address_reserved' },
    { address: '4000::1', reason: 'address_reserved' },
    { address: 'e000::1', reason: 'address_reserved' },
    { address: '2001::1', reason: 'address_reserved' },
    { address: '2001:1ff::1', reason: 'address_reserved' },
    { address: '2001:200::1', reason: null },
    { address: '2001:db8::1', reason: 'address_reserved' },
    { address: '2001:db9::1', reason: null },
    { address: '2002:7f00:1::1', reason: 'address_reserved' },
    { address: '2002:808:808::1', reason: 'address_reserved' },
    { address: '2003::1', reason: null },
    { address: '3fff:fff::1', reason: 'address_reserved' },
    { address: '3fff:1000::1', reason: null },
    { address: '2606:4700:4700::1111', reason: null },
    { address: '2a00:1450:4001:81b::200e', reason: null },
    { address: '2001:4860:4860::8888', reason: null },
    // Not a readable IP address: refused
    { address: 'fe80::1%eth0', reason: 'address_invalid' },
    { address: '2606:4700:4700::1111%eth0', reason: 'address_invalid' },
    { address: 'example.com', reason: 'address_invalid' },
    { address: '1.2.3', reason: 'address_invalid' },
    { address: '127.0.0.1 ', reason: 'address_invalid' },
    { address: '0177.0.0.1', reason: 'address_invalid' },
    { address: '', reason: 'address_invalid' },
    { address: undefined, reason: 'address_invalid' },
    { address: null, reason: 'address_invalid' },
    { address: 2130706433, reason: 'address_invalid' },
  ];
  for (const row of rows) {
    it(`addressRefusal(${JSON.stringify(row.address) ?? 'undefined'}) is ${row.reason}`, () => {
      expect(addressRefusal(row.address)).toBe(row.reason);
    });
  }
});

describe('publicLinkReader: check 3, resolve first and refuse if ANY address is not public', () => {
  it('reads a link whose name resolves to one public address', async () => {
    const { resolve, calls } = resolverOf({ 'example.com': [PUBLIC_V4] });
    const net = networkOf(() => page({ chunks: ['<p>earnings beat</p>'] }));

    const result = await readPublicLink('https://example.com/a/b?c=1#frag', { resolve, open: net.open });

    expect(result).toEqual({ ok: true, text: '<p>earnings beat</p>' });
    expect(calls).toEqual(['example.com']);
    expect(net.calls).toEqual([{ name: 'example.com', address: PUBLIC_V4, path: '/a/b?c=1' }]);
    expect(net.closedCount()).toBe(1);
  });

  const mixed = [
    { title: 'one public and one private address (private second)', addresses: [PUBLIC_V4, '10.0.0.5'], reason: 'address_private' },
    { title: 'one private and one public address (private first)', addresses: ['10.0.0.5', PUBLIC_V4], reason: 'address_private' },
    { title: 'two public addresses and a loopback one last', addresses: [PUBLIC_V4, PUBLIC_V4_B, '127.0.0.1'], reason: 'address_loopback' },
    { title: 'a public IPv4 address and an IPv6 loopback', addresses: [PUBLIC_V4, '::1'], reason: 'address_loopback' },
    { title: 'a public IPv6 address and a mapped private IPv4', addresses: [PUBLIC_V6, '::ffff:192.168.0.10'], reason: 'address_private' },
    { title: 'a public IPv4 address and the metadata address', addresses: [PUBLIC_V4, '169.254.169.254'], reason: 'address_link_local' },
    { title: 'only a loopback address', addresses: ['127.0.0.1'], reason: 'address_loopback' },
    { title: 'only a mapped loopback address', addresses: ['::ffff:7f00:1'], reason: 'address_loopback' },
    { title: 'only a unique-local IPv6 address', addresses: ['fd00::5'], reason: 'address_private' },
    { title: 'only a carrier-grade shared address', addresses: ['100.64.1.1'], reason: 'address_shared' },
    { title: 'only a multicast address', addresses: ['224.0.0.251'], reason: 'address_multicast' },
    { title: 'only the unspecified address', addresses: ['0.0.0.0'], reason: 'address_unspecified' },
  ];
  for (const row of mixed) {
    it(`refuses a name resolving to ${row.title}, with no request made`, async () => {
      const { resolve, calls } = resolverOf({ 'rebind.example.com': row.addresses });
      const net = networkOf(() => page());

      const result = await readPublicLink('https://rebind.example.com/', { resolve, open: net.open });

      expect(result).toEqual({ ok: false, reason: row.reason });
      expect(calls).toEqual(['rebind.example.com']);
      expect(net.calls).toEqual([]);
    });
  }

  it('refuses when the resolver fails, gives nothing, or gives something that is not a list', async () => {
    const net = networkOf(() => page());
    const failing = await readPublicLink('https://nowhere.example.com/', {
      resolve: async () => {
        throw new Error('getaddrinfo ENOTFOUND nowhere.example.com');
      },
      open: net.open,
    });
    const empty = await readPublicLink('https://nowhere.example.com/', { resolve: async () => [], open: net.open });
    const notAList = await readPublicLink('https://nowhere.example.com/', {
      resolve: async () => ({ address: PUBLIC_V4, family: 4 }),
      open: net.open,
    });
    const noAddress = await readPublicLink('https://nowhere.example.com/', {
      resolve: async () => [{ family: 4 }],
      open: net.open,
    });

    expect(failing).toEqual({ ok: false, reason: 'resolve_failed' });
    expect(empty).toEqual({ ok: false, reason: 'resolve_failed' });
    expect(notAList).toEqual({ ok: false, reason: 'resolve_failed' });
    expect(noAddress).toEqual({ ok: false, reason: 'address_invalid' });
    expect(net.calls).toEqual([]);
  });

  it('never resolves or requests a link that checks 1 and 2 refuse', async () => {
    const links = [
      'http://example.com/',
      'https://example.com:8443/',
      'https://user:secret@example.com/',
      'https://127.0.0.1/',
      'https://2130706433/',
      'https://0x7f000001/',
      'https://0177.0.0.1/',
      'https://[::1]/',
      'https://[::ffff:127.0.0.1]/',
      'https://localhost/',
      'https://intranet/',
      'https://printer.local/',
      'https://db.internal/',
      'https://app.localhost/',
    ];
    for (const link of links) {
      const { resolve, calls } = resolverOf({});
      const net = networkOf(() => page());
      const result = await readPublicLink(link, { resolve, open: net.open });
      expect(result, link).toEqual(checkLinkAddress(link));
      expect(result.ok, link).toBe(false);
      expect(calls, link).toEqual([]);
      expect(net.calls, link).toEqual([]);
    }
  });
});

// ==================== CHECK 4: THE REQUEST GOES TO THE CHECKED ADDRESS ====================

describe('publicLinkReader: check 4, the request goes to the checked address', () => {
  it('resolves a name once and requests the address it checked, though the name now points elsewhere', async () => {
    // First answer public, every later answer private: a name that changes
    // between the check and the request.
    const { resolve, calls } = resolverOf({
      'rebind.example.com': (count) => (count === 1 ? [PUBLIC_V4] : ['127.0.0.1']),
    });
    const net = networkOf(() => page());

    const result = await readPublicLink('https://rebind.example.com/x', { resolve, open: net.open });

    expect(result.ok).toBe(true);
    expect(calls).toEqual(['rebind.example.com']);
    expect(net.calls).toEqual([{ name: 'rebind.example.com', address: PUBLIC_V4, path: '/x' }]);
  });

  it('requests the first IPv4 address when a name has both kinds, else the first address', async () => {
    const both = resolverOf({ 'example.com': [PUBLIC_V6, PUBLIC_V4, PUBLIC_V4_B] });
    const netBoth = networkOf(() => page());
    await readPublicLink('https://example.com/', { resolve: both.resolve, open: netBoth.open });
    expect(netBoth.calls[0].address).toBe(PUBLIC_V4);

    const onlySix = resolverOf({ 'example.com': [PUBLIC_V6, '2a00:1450:4001:81b::200e'] });
    const netSix = networkOf(() => page());
    await readPublicLink('https://example.com/', { resolve: onlySix.resolve, open: netSix.open });
    expect(netSix.calls[0].address).toBe(PUBLIC_V6);
  });

  it('resolves and requests the name without its closing dot', async () => {
    const { resolve, calls } = resolverOf({ 'example.com': [PUBLIC_V4] });
    const net = networkOf(() => page());

    const result = await readPublicLink('https://example.com./x', { resolve, open: net.open });

    expect(result.ok).toBe(true);
    expect(calls).toEqual(['example.com']);
    expect(net.calls[0].name).toBe('example.com');
  });

  // The real `open`, with node:https mocked: what Node is asked to do.
  function fakeRequest(respond) {
    return (options, onResponse) => {
      const request = new EventEmitter();
      request.destroyCount = 0;
      request.destroy = () => {
        request.destroyCount += 1;
      };
      request.end = () => {
        queueMicrotask(() => {
          const reply = respond(options);
          if (reply instanceof Error) {
            request.emit('error', reply);
            return;
          }
          const response = Readable.from(reply.chunks.map((chunk) => Buffer.from(chunk, 'utf8')));
          response.statusCode = reply.status;
          response.headers = reply.headers;
          onResponse(response);
        });
      };
      fakeRequest.last = request;
      return request;
    };
  }

  it('openPinned hands Node the checked address as the host and keeps the name for TLS and Host only', async () => {
    httpsState.request = fakeRequest(() => page());
    const signal = new AbortController().signal;

    const opened = await openPinned({ name: 'example.com', address: PUBLIC_V4, path: '/a?b=1', signal });

    expect(httpsState.calls).toHaveLength(1);
    const [options] = httpsState.calls[0];
    expect(options.host).toBe(PUBLIC_V4);
    expect(options.hostname).toBeUndefined();
    expect(options.port).toBe(443);
    expect(options.servername).toBe('example.com');
    expect(options.path).toBe('/a?b=1');
    expect(options.method).toBe('GET');
    expect(options.agent).toBe(false);
    expect(options.signal).toBe(signal);
    expect(options.headers.Host).toBe('example.com');
    expect(options.headers['Accept-Encoding']).toBe('identity');
    expect(options.headers['User-Agent']).toBe('FantasyTrades-SignalDrop/1.0');
    // The certificate check is never switched off or replaced.
    expect(options).not.toHaveProperty('rejectUnauthorized');
    expect(options).not.toHaveProperty('checkServerIdentity');
    expect(opened.status).toBe(200);
    expect(opened.headers).toEqual(HTML);
    opened.close();
    expect(fakeRequest.last.destroyCount).toBe(1);
  });

  it('openPinned gives Node a lookup that always fails, so nothing is ever resolved again', async () => {
    httpsState.request = fakeRequest(() => page());
    await openPinned({ name: 'example.com', address: PUBLIC_V4, path: '/', signal: undefined });

    const [options] = httpsState.calls[0];
    const seen = [];
    options.lookup('example.com', {}, (err, address) => seen.push({ failed: err instanceof Error, address }));
    expect(seen).toEqual([{ failed: true, address: undefined }]);
  });

  it('openPinned refuses an address that is a name, without asking Node for anything', async () => {
    httpsState.request = fakeRequest(() => page());

    await expect(openPinned({ name: 'example.com', address: 'example.com', path: '/' })).rejects.toThrow(
      /not an IP address/,
    );
    await expect(openPinned({ name: 'example.com', address: undefined, path: '/' })).rejects.toThrow(
      /not an IP address/,
    );
    expect(httpsState.calls).toEqual([]);
  });

  it('openPinned rejects when the request errors', async () => {
    httpsState.request = fakeRequest(() => new Error('connect ECONNREFUSED'));
    await expect(openPinned({ name: 'example.com', address: PUBLIC_V4, path: '/' })).rejects.toThrow(
      /ECONNREFUSED/,
    );
  });

  it('with no stand-ins: asks the resolver for every address, then requests the checked one', async () => {
    dnsState.lookup = async () => [
      { address: PUBLIC_V6, family: 6 },
      { address: PUBLIC_V4, family: 4 },
    ];
    httpsState.request = fakeRequest(() => page({ chunks: ['<p>', 'from the real open', '</p>'] }));

    const result = await readPublicLink('https://Example.com./story?id=7');

    expect(result).toEqual({ ok: true, text: '<p>from the real open</p>' });
    expect(dnsState.calls).toEqual([['example.com', { all: true, verbatim: true }]]);
    expect(httpsState.calls).toHaveLength(1);
    const [options] = httpsState.calls[0];
    expect(options.host).toBe(PUBLIC_V4);
    expect(options.servername).toBe('example.com');
    expect(options.headers.Host).toBe('example.com');
    expect(options.path).toBe('/story?id=7');
    expect(fakeRequest.last.destroyCount).toBeGreaterThanOrEqual(1);
  });

  it('with no stand-ins: a name with one private address among public ones is never requested', async () => {
    dnsState.lookup = async () => [
      { address: PUBLIC_V4, family: 4 },
      { address: '10.1.2.3', family: 4 },
    ];
    httpsState.request = fakeRequest(() => page());

    const result = await readPublicLink('https://example.com/');

    expect(result).toEqual({ ok: false, reason: 'address_private' });
    expect(httpsState.calls).toEqual([]);
  });
});

// ==================== CHECK 5: REDIRECTS ====================

describe('publicLinkReader: check 5, redirects are followed by hand, at most three, each hop checked', () => {
  it('MAX_REDIRECTS is three', () => {
    expect(MAX_REDIRECTS).toBe(3);
  });

  for (const status of [301, 302, 303, 307, 308]) {
    it(`follows a ${status} to another public host, resolving and checking the new name`, async () => {
      const { resolve, calls } = resolverOf({ 'short.example.com': [PUBLIC_V4], 'news.example.org': [PUBLIC_V4_B] });
      const net = networkOf((_request, n) =>
        n === 1 ? redirectTo('https://news.example.org/story?id=7', status) : page({ chunks: ['<p>story</p>'] }),
      );

      const result = await readPublicLink('https://short.example.com/abc', { resolve, open: net.open });

      expect(result).toEqual({ ok: true, text: '<p>story</p>' });
      expect(calls).toEqual(['short.example.com', 'news.example.org']);
      expect(net.calls).toEqual([
        { name: 'short.example.com', address: PUBLIC_V4, path: '/abc' },
        { name: 'news.example.org', address: PUBLIC_V4_B, path: '/story?id=7' },
      ]);
      // The redirect's own body is never read, and both connections are closed.
      expect(net.bodies[0].pulled).toBe(0);
      expect(net.closedCount()).toBe(2);
    });
  }

  it('resolves a relative Location against the address that sent it', async () => {
    const { resolve } = resolverOf({ 'example.com': [PUBLIC_V4] });
    const net = networkOf((_request, n) => (n === 1 ? redirectTo('../moved/here?x=1') : page()));

    const result = await readPublicLink('https://example.com/a/b/c', { resolve, open: net.open });

    expect(result.ok).toBe(true);
    expect(net.calls[1]).toEqual({ name: 'example.com', address: PUBLIC_V4, path: '/a/moved/here?x=1' });
  });

  it('resolves the same name again on each hop and uses that hop\'s own checked address', async () => {
    const { resolve, calls } = resolverOf({
      'example.com': (count) => (count === 1 ? [PUBLIC_V4] : [PUBLIC_V4_B]),
    });
    const net = networkOf((_request, n) => (n === 1 ? redirectTo('/next') : page()));

    const result = await readPublicLink('https://example.com/first', { resolve, open: net.open });

    expect(result.ok).toBe(true);
    expect(calls).toEqual(['example.com', 'example.com']);
    expect(net.calls.map((call) => call.address)).toEqual([PUBLIC_V4, PUBLIC_V4_B]);
  });

  const badHops = [
    { title: 'a name that resolves to a private address', location: 'https://inside.example.net/admin', reason: 'address_private', resolved: true },
    { title: 'a name that resolves to one public and one private address', location: 'https://mixed.example.net/', reason: 'address_private', resolved: true },
    { title: 'a name that resolves to a mapped loopback address', location: 'https://mapped.example.net/', reason: 'address_loopback', resolved: true },
    { title: 'the metadata address written as an IP', location: 'https://169.254.169.254/latest/meta-data/', reason: 'host_ip', resolved: false },
    { title: 'a decimal IP', location: 'https://2130706433/', reason: 'host_ip', resolved: false },
    { title: 'an IPv6 loopback', location: 'https://[::1]/', reason: 'host_ip', resolved: false },
    { title: 'localhost', location: 'https://localhost/', reason: 'host_localhost', resolved: false },
    { title: 'a name with no dot', location: 'https://intranet/', reason: 'host_no_dot', resolved: false },
    { title: 'an .internal name', location: 'https://db.internal/', reason: 'host_suffix', resolved: false },
    { title: 'plain http', location: 'http://news.example.org/story', reason: 'scheme', resolved: false },
    { title: 'another scheme', location: 'file:///etc/passwd', reason: 'scheme', resolved: false },
    { title: 'another port', location: 'https://news.example.org:8443/story', reason: 'port', resolved: false },
    { title: 'an address with a user name and password', location: 'https://user:secret@news.example.org/', reason: 'credentials', resolved: false },
    { title: 'a scheme-relative private IP', location: '//10.0.0.5/admin', reason: 'host_ip', resolved: false },
  ];
  for (const row of badHops) {
    it(`refuses a redirect to ${row.title}, and requests nothing more`, async () => {
      const { resolve, calls } = resolverOf({
        'short.example.com': [PUBLIC_V4],
        'inside.example.net': ['10.0.0.5'],
        'mixed.example.net': [PUBLIC_V4_B, '192.168.1.20'],
        'mapped.example.net': ['::ffff:127.0.0.1'],
        'news.example.org': [PUBLIC_V4_B],
      });
      const net = networkOf((_request, n) => (n === 1 ? redirectTo(row.location) : page({ chunks: ['SECRET'] })));

      const result = await readPublicLink('https://short.example.com/abc', { resolve, open: net.open });

      expect(result).toEqual({ ok: false, reason: row.reason });
      expect(net.calls).toHaveLength(1);
      expect(calls).toHaveLength(row.resolved ? 2 : 1);
      expect(net.closedCount()).toBe(1);
    });
  }

  it('follows three redirects and reads the fourth answer', async () => {
    const { resolve } = resolverOf({ 'example.com': [PUBLIC_V4] });
    const net = networkOf((_request, n) => (n <= 3 ? redirectTo(`/hop-${n}`) : page({ chunks: ['<p>arrived</p>'] })));

    const result = await readPublicLink('https://example.com/start', { resolve, open: net.open });

    expect(result).toEqual({ ok: true, text: '<p>arrived</p>' });
    expect(net.calls.map((call) => call.path)).toEqual(['/start', '/hop-1', '/hop-2', '/hop-3']);
    expect(net.closedCount()).toBe(4);
  });

  it('refuses a fourth redirect and never requests where it points', async () => {
    const { resolve, calls } = resolverOf({ 'example.com': [PUBLIC_V4] });
    const net = networkOf((_request, n) => redirectTo(`/hop-${n}`));

    const result = await readPublicLink('https://example.com/start', { resolve, open: net.open });

    expect(result).toEqual({ ok: false, reason: 'redirect_limit' });
    expect(net.calls.map((call) => call.path)).toEqual(['/start', '/hop-1', '/hop-2', '/hop-3']);
    expect(calls).toHaveLength(4);
    expect(net.closedCount()).toBe(4);
  });

  it('refuses a redirect with no Location, an empty one, or one that is not an address', async () => {
    const { resolve } = resolverOf({ 'example.com': [PUBLIC_V4] });
    for (const location of [undefined, '', 'https://', ['https://example.com/a', 'https://example.com/b']]) {
      const net = networkOf((_request, n) => (n === 1 ? redirectTo(location) : page()));
      const result = await readPublicLink('https://example.com/start', { resolve, open: net.open });
      expect(result, String(location)).toEqual({ ok: false, reason: 'redirect_location' });
      expect(net.calls, String(location)).toHaveLength(1);
      expect(net.closedCount(), String(location)).toBe(1);
    }
  });

  it('does not follow a 300 or a 304: they are a failed read', async () => {
    const { resolve } = resolverOf({ 'example.com': [PUBLIC_V4] });
    for (const status of [300, 304, 305]) {
      const net = networkOf((_request, n) => (n === 1 ? redirectTo('https://example.com/next', status) : page()));
      const result = await readPublicLink('https://example.com/start', { resolve, open: net.open });
      expect(result, String(status)).toEqual({ ok: false, reason: 'http_status' });
      expect(net.calls, String(status)).toHaveLength(1);
    }
  });
});

// ==================== CHECK 6: THE ANSWER ====================

describe('publicLinkReader: check 6, the answer', () => {
  const resolve = async () => [{ address: PUBLIC_V4, family: 4 }];

  for (const status of [199, 400, 401, 403, 404, 500, 503]) {
    it(`gives http_status for a ${status} and reads none of its body`, async () => {
      const net = networkOf(() => page({ status, chunks: ['<p>error page</p>'] }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
      expect(result).toEqual({ ok: false, reason: 'http_status' });
      expect(net.bodies[0].pulled).toBe(0);
      expect(net.closedCount()).toBe(1);
    });
  }

  for (const status of [200, 201, 299]) {
    it(`reads a ${status}`, async () => {
      const net = networkOf(() => page({ status }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
      expect(result).toEqual({ ok: true, text: '<p>hello</p>' });
    });
  }

  const accepted = ['text/html', 'text/html; charset=utf-8', 'TEXT/HTML', ' text/html ;charset=UTF-8', 'text/plain', 'Text/Plain; charset=us-ascii'];
  for (const type of accepted) {
    it(`accepts the content type ${JSON.stringify(type)}`, async () => {
      const net = networkOf(() => page({ headers: { 'content-type': type } }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
      expect(result).toEqual({ ok: true, text: '<p>hello</p>' });
    });
  }

  const wrongTypes = [
    'application/pdf', 'application/json', 'application/xhtml+xml', 'application/octet-stream',
    'image/png', 'text/xml', 'text/css', 'text/htmlx', 'text/plainer', 'xtext/html', 'text', '',
    'application/json; note=text/html', undefined, ['text/html', 'text/html'],
  ];
  for (const type of wrongTypes) {
    it(`refuses the content type ${JSON.stringify(type) ?? 'undefined'} and reads none of the body`, async () => {
      const headers = type === undefined ? {} : { 'content-type': type };
      const net = networkOf(() => page({ headers, chunks: ['%PDF-1.7 bytes'] }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
      expect(result).toEqual({ ok: false, reason: 'content_type' });
      expect(net.bodies[0].pulled).toBe(0);
      expect(net.closedCount()).toBe(1);
    });
  }

  it('refuses a compressed body and reads none of it; an identity one is read', async () => {
    for (const encoding of ['gzip', 'br', 'deflate', 'GZIP', 'zstd']) {
      const net = networkOf(() => page({ headers: { ...HTML, 'content-encoding': encoding } }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
      expect(result, encoding).toEqual({ ok: false, reason: 'content_encoding' });
      expect(net.bodies[0].pulled, encoding).toBe(0);
    }
    for (const encoding of ['identity', 'Identity', '']) {
      const net = networkOf(() => page({ headers: { ...HTML, 'content-encoding': encoding } }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
      expect(result, encoding).toEqual({ ok: true, text: '<p>hello</p>' });
    }
  });

  it('cuts the body at the cap mid-stream: the chunks past the cap are never pulled', async () => {
    const chunks = Array.from({ length: 100 }, (_, i) => String(i % 10).repeat(10)); // 1,000 characters
    const net = networkOf(() => page({ chunks }));

    const result = await readPublicLink('https://example.com/', { resolve, open: net.open, capChars: 25 });

    expect(result).toEqual({ ok: true, text: '0000000000111111111122222' });
    expect(net.bodies[0].pulled).toBe(3);
    expect(net.closedCount()).toBe(1);
  });

  it('stops pulling exactly when the cap is reached, not one chunk later', async () => {
    const chunks = Array.from({ length: 100 }, (_, i) => String(i % 10).repeat(10));
    const net = networkOf(() => page({ chunks }));

    const result = await readPublicLink('https://example.com/', { resolve, open: net.open, capChars: 20 });

    expect(result).toEqual({ ok: true, text: '00000000001111111111' });
    expect(net.bodies[0].pulled).toBe(2);
  });

  it('returns a body under the cap whole', async () => {
    const net = networkOf(() => page({ chunks: ['<html>', '<p>short</p>', '</html>'] }));

    const result = await readPublicLink('https://example.com/', { resolve, open: net.open, capChars: 200_000 });

    expect(result).toEqual({ ok: true, text: '<html><p>short</p></html>' });
    expect(net.bodies[0].pulled).toBe(4); // three chunks and the end
  });

  it('caps at 200,000 characters by default', async () => {
    const chunks = Array.from({ length: 30 }, () => 'x'.repeat(10_000)); // 300,000 characters
    const net = networkOf(() => page({ chunks }));

    const result = await readPublicLink('https://example.com/', { resolve, open: net.open });

    expect(result.ok).toBe(true);
    expect(result.text).toHaveLength(200_000);
    expect(net.bodies[0].pulled).toBe(20);
  });

  it('gives the same text as decoding the whole body and slicing it, across split characters', async () => {
    // A euro sign (three bytes) and an emoji (four bytes, two UTF-16 units),
    // built from code points so this file stays plain ASCII.
    const euro = String.fromCodePoint(0x20ac);
    const emoji = String.fromCodePoint(0x1f600);
    const whole = Buffer.from(`${euro}${emoji}abc${euro}${euro}${emoji}tail-${'z'.repeat(40)}`, 'utf8');
    // One byte per chunk: every multi-byte character is split across chunks.
    const chunks = Array.from(whole, (byte) => Buffer.from([byte]));
    for (const capChars of [1, 2, 3, 4, 7, 9, 11, 12, 1000]) {
      const net = networkOf(() => page({ chunks }));
      const result = await readPublicLink('https://example.com/', { resolve, open: net.open, capChars });
      expect(result, String(capChars)).toEqual({ ok: true, text: whole.toString('utf8').slice(0, capChars) });
    }
  });

  it('drops a leading byte-order mark, as Response.text() does', async () => {
    const chunks = [Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('<p>bom</p>', 'utf8')];
    const net = networkOf(() => page({ chunks }));
    const result = await readPublicLink('https://example.com/', { resolve, open: net.open });
    expect(result).toEqual({ ok: true, text: '<p>bom</p>' });
  });

  it('gives timeout when the request never answers, and aborts it', async () => {
    let seenSignal = null;
    const open = (request) => {
      seenSignal = request.signal;
      return never();
    };
    const started = Date.now();

    const result = await readPublicLink('https://example.com/', { resolve, open, timeoutMs: 40 });

    expect(result).toEqual({ ok: false, reason: 'timeout' });
    expect(seenSignal.aborted).toBe(true);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('gives timeout when the resolver never answers, with no request made', async () => {
    const net = networkOf(() => page());
    const result = await readPublicLink('https://example.com/', { resolve: never, open: net.open, timeoutMs: 40 });
    expect(result).toEqual({ ok: false, reason: 'timeout' });
    expect(net.calls).toEqual([]);
  });

  it('gives timeout when the body stalls part-way, and closes the connection', async () => {
    let closed = 0;
    let pulled = 0;
    const open = async () => ({
      status: 200,
      headers: HTML,
      body: {
        [Symbol.asyncIterator]() {
          return {
            next: () => {
              pulled += 1;
              return pulled === 1 ? Promise.resolve({ done: false, value: Buffer.from('<p>first part') }) : never();
            },
          };
        },
      },
      close: () => {
        closed += 1;
      },
    });

    const result = await readPublicLink('https://example.com/', { resolve, open, timeoutMs: 40 });

    expect(result).toEqual({ ok: false, reason: 'timeout' });
    expect(pulled).toBe(2);
    expect(closed).toBe(1);
  });

  it('applies one limit to the whole read: slow hops add up', async () => {
    // Each hop takes 25 ms; four hops would take 100 ms, past the 60 ms limit.
    const net = networkOf((_request, n) => (n <= 3 ? redirectTo(`/hop-${n}`) : page()));
    const slowOpen = async (request) => {
      await new Promise((done) => setTimeout(done, 25));
      return net.open(request);
    };

    const result = await readPublicLink('https://example.com/start', { resolve, open: slowOpen, timeoutMs: 60 });

    expect(result).toEqual({ ok: false, reason: 'timeout' });
    expect(net.calls.length).toBeLessThan(4);
  });

  it('gives network when the request fails or the body breaks, never the error', async () => {
    const failing = await readPublicLink('https://example.com/', {
      resolve,
      open: async () => {
        throw new Error('connect ECONNREFUSED 93.184.216.34:443');
      },
    });
    let closed = 0;
    const breaking = await readPublicLink('https://example.com/', {
      resolve,
      open: async () => ({
        status: 200,
        headers: HTML,
        body: {
          [Symbol.asyncIterator]() {
            return {
              next: async () => {
                throw new Error('socket hang up');
              },
            };
          },
        },
        close: () => {
          closed += 1;
        },
      }),
    });
    const throwingOpen = await readPublicLink('https://example.com/', {
      resolve,
      open: () => {
        throw new Error('synchronous failure');
      },
    });

    expect(failing).toEqual({ ok: false, reason: 'network' });
    expect(breaking).toEqual({ ok: false, reason: 'network' });
    expect(throwingOpen).toEqual({ ok: false, reason: 'network' });
    expect(closed).toBe(1);
  });

  it('never throws, whatever it is handed', async () => {
    const net = networkOf(() => page());
    for (const link of [undefined, null, 42, {}, [], 'https://', '   ']) {
      const result = await readPublicLink(link, { resolve, open: net.open });
      expect(result, String(link)).toEqual({ ok: false, reason: 'url_invalid' });
    }
    expect(net.calls).toEqual([]);
  });
});

// ==================== REASONS ARE CODES ====================

describe('publicLinkReader: a refusal names a code, never the address', () => {
  it('every refusal is one of the listed codes and holds no part of the link', async () => {
    const secret = 'secret-host-7f3a';
    const resolveMap = {
      [`${secret}.example.com`]: [PUBLIC_V4],
      [`${secret}.inside.example.com`]: ['10.0.0.5'],
    };
    const cases = [
      { link: `http://${secret}.example.com/`, answer: () => page() },
      { link: `https://${secret}.example.com:8443/`, answer: () => page() },
      { link: `https://user:pw@${secret}.example.com/`, answer: () => page() },
      { link: `https://${secret}/`, answer: () => page() },
      { link: `https://${secret}.local/`, answer: () => page() },
      { link: `https://${secret}.inside.example.com/`, answer: () => page() },
      { link: `https://${secret}.unknown.example.com/`, answer: () => page() },
      { link: `https://${secret}.example.com/a`, answer: () => page({ status: 404 }) },
      { link: `https://${secret}.example.com/b`, answer: () => page({ headers: { 'content-type': 'application/pdf' } }) },
      { link: `https://${secret}.example.com/c`, answer: () => redirectTo(`https://${secret}.inside.example.com/`) },
      { link: `https://${secret}.example.com/d`, answer: () => redirectTo(undefined) },
      { link: `https://${secret}.example.com/e`, answer: (_r, n) => redirectTo(`/loop-${n}`) },
      { link: `https://${secret}.example.com/f`, answer: () => new Error(`connect ECONNREFUSED ${secret}.example.com`) },
    ];
    const seen = new Set();
    for (const row of cases) {
      const { resolve } = resolverOf(resolveMap);
      const net = networkOf(row.answer);
      const result = await readPublicLink(row.link, { resolve, open: net.open });
      expect(result.ok, row.link).toBe(false);
      expect(Object.keys(result), row.link).toEqual(['ok', 'reason']);
      expect(REASONS.has(result.reason), `${row.link} gave ${result.reason}`).toBe(true);
      expect(JSON.stringify(result), row.link).not.toContain(secret);
      seen.add(result.reason);
    }
    expect([...seen].sort()).toEqual([
      'address_private', 'content_type', 'credentials', 'host_no_dot', 'host_suffix', 'http_status',
      'network', 'port', 'redirect_limit', 'redirect_location', 'resolve_failed', 'scheme',
    ]);
  });
});
