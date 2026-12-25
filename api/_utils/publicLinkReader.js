// api/_utils/publicLinkReader.js
//
// Reads one web page for Signal Drop's link path, and only from the public
// internet. A player chooses the address, so nothing here trusts it: without
// these checks a player could make our server request an address inside a
// private network and read back what the model says about the answer.
//
// The checks, in the order they run on the first address and again on every
// redirect hop:
//   1. Scheme and port: https, the default port, no user name or password.
//   2. Host: not an IP address in any written form, not `localhost`, not a
//      name with no dot, not a name ending in .local / .internal / .localhost.
//   3. Where the name points: the name is resolved first, and the link is
//      refused if ANY address it resolves to is loopback, private,
//      link-local, carrier-grade shared, multicast, unspecified, reserved, or
//      an IPv6 form of those (IPv4 mapped into IPv6 included).
//   4. The request goes to the address that was checked, never to the name,
//      so a name that changes between the check and the request gains
//      nothing. The name is used only for the TLS certificate check and the
//      Host header.
//   5. Redirects are never followed automatically: at most three, by hand.
//   6. The answer: one time limit for the whole read, a size cap enforced
//      while reading, and only text/html or text/plain. The request asks for
//      a plain body; one that arrives compressed anyway (gzip, deflate, br)
//      is unpacked as it is read, and the cap counts the unpacked text.
//
// The result is { ok: true, text } or { ok: false, reason }. `reason` is one
// of a closed set of codes and never holds the address, a host name or an
// error message (a resolver's message carries the host name).

import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';
import { pipeline } from 'node:stream';
import { lookup } from 'node:dns/promises';

export const MAX_REDIRECTS = 3;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const ACCEPTED_TYPES = new Set(['text/html', 'text/plain']);
const REFUSED_SUFFIXES = ['.local', '.internal', '.localhost'];
const USER_AGENT = 'FantasyTrades-SignalDrop/1.0';
const DEFAULT_TIMEOUT_MS = 3000;
const DEFAULT_CAP_CHARS = 200_000;

// How a compressed body is unpacked, by its Content-Encoding. The settings
// accept a body that ends a little short, as the old fetch did and browsers
// do. A Map, not an object: the header is the server's to choose, and a
// name like `constructor` must find nothing.
const ZLIB_SHORT_OK = { flush: zlib.constants.Z_SYNC_FLUSH, finishFlush: zlib.constants.Z_SYNC_FLUSH };
const BROTLI_SHORT_OK = {
  flush: zlib.constants.BROTLI_OPERATION_FLUSH,
  finishFlush: zlib.constants.BROTLI_OPERATION_FLUSH,
};
const UNPACKERS = new Map([
  ['gzip', () => zlib.createGunzip(ZLIB_SHORT_OK)],
  ['x-gzip', () => zlib.createGunzip(ZLIB_SHORT_OK)],
  ['deflate', () => zlib.createInflate(ZLIB_SHORT_OK)],
  ['br', () => zlib.createBrotliDecompress(BROTLI_SHORT_OK)],
]);
const BYTE_ORDER_MARK = 0xfeff;

const refuse = (reason) => ({ ok: false, reason });

// ---------------------------------------------------------------------------
// Checks 1 and 2: the address as written
// ---------------------------------------------------------------------------

// The reason a host name is refused, or null. `hostname` is a URL's hostname:
// the URL parser has already rewritten decimal, hex, octal and short IPv4
// forms as four dotted numbers and put an IPv6 address in square brackets.
// The last-label rule is a second line for a numeric form a parser might one
// day let through as a name.
export function hostRefusal(hostname) {
  const name = String(hostname).toLowerCase().replace(/\.$/, '');
  if (name === '') return 'host_invalid';
  if (name.startsWith('[')) return 'host_ip';
  if (net.isIP(name) !== 0) return 'host_ip';
  const labels = name.split('.');
  if (/^(0x[0-9a-f]*|[0-9]+)$/.test(labels[labels.length - 1])) return 'host_ip';
  if (name === 'localhost') return 'host_localhost';
  if (labels.length < 2) return 'host_no_dot';
  if (REFUSED_SUFFIXES.some((suffix) => name.endsWith(suffix))) return 'host_suffix';
  if (labels.some((label) => label === '')) return 'host_invalid';
  return null;
}

// Checks 1 and 2 on one address. On success `name` is the host name without
// a closing dot: the form that is resolved, checked and sent.
export function checkLinkAddress(link) {
  let url;
  try {
    url = new URL(String(link));
  } catch {
    return refuse('url_invalid');
  }
  if (url.protocol !== 'https:') return refuse('scheme');
  if (url.port !== '') return refuse('port');
  if (url.username !== '' || url.password !== '') return refuse('credentials');
  const hostReason = hostRefusal(url.hostname);
  if (hostReason) return refuse(hostReason);
  return { ok: true, url, name: url.hostname.toLowerCase().replace(/\.$/, '') };
}

// ---------------------------------------------------------------------------
// Check 3: where the name points
// ---------------------------------------------------------------------------

function parseIpv4(text) {
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  const bytes = [];
  for (const part of parts) {
    if (!/^(0|[1-9][0-9]{0,2})$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    bytes.push(value);
  }
  return bytes;
}

// Sixteen bytes, or null. A zone suffix (`%eth0`) is refused as unreadable:
// only a link-local address carries one.
function parseIpv6(text) {
  if (text.includes('%')) return null;
  let head = text;
  let tail = null;
  if (text.includes('.')) {
    const cut = text.lastIndexOf(':') + 1;
    tail = parseIpv4(text.slice(cut));
    if (!tail) return null;
    head = `${text.slice(0, cut)}0:0`;
  }
  const halves = head.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] === '' ? [] : halves[0].split(':');
  let groups = left;
  if (halves.length === 2) {
    const right = halves[1] === '' ? [] : halves[1].split(':');
    const missing = 8 - left.length - right.length;
    if (missing < 1) return null;
    groups = [...left, ...new Array(missing).fill('0'), ...right];
  }
  if (groups.length !== 8) return null;
  const bytes = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    const value = parseInt(group, 16);
    bytes.push(value >> 8, value & 0xff);
  }
  if (tail) bytes.splice(12, 4, ...tail);
  return bytes;
}

function ipv4Refusal(b) {
  const [a, c, d] = b;
  if (a === 0) return 'address_unspecified'; // 0.0.0.0/8, "this network"
  if (a === 127) return 'address_loopback';
  if (a === 10) return 'address_private';
  if (a === 172 && c >= 16 && c <= 31) return 'address_private';
  if (a === 192 && c === 168) return 'address_private';
  if (a === 169 && c === 254) return 'address_link_local';
  if (a === 100 && c >= 64 && c <= 127) return 'address_shared'; // 100.64.0.0/10
  if (a >= 224 && a <= 239) return 'address_multicast';
  // Not on the public internet either: set aside for protocols, examples,
  // benchmarks and future use, and the broadcast address.
  if (a >= 240) return 'address_reserved';
  if (a === 192 && c === 0 && (d === 0 || d === 2)) return 'address_reserved';
  if (a === 192 && c === 88 && d === 99) return 'address_reserved';
  if (a === 198 && (c === 18 || c === 19)) return 'address_reserved';
  if (a === 198 && c === 51 && d === 100) return 'address_reserved';
  if (a === 203 && c === 0 && d === 113) return 'address_reserved';
  return null;
}

function ipv6Refusal(b) {
  const zeroUpTo = (count) => b.slice(0, count).every((byte) => byte === 0);
  // IPv4 mapped into IPv6 (::ffff:a.b.c.d) is judged as the IPv4 address.
  if (zeroUpTo(10) && b[10] === 0xff && b[11] === 0xff) return ipv4Refusal(b.slice(12));
  if (zeroUpTo(16)) return 'address_unspecified';
  if (zeroUpTo(15) && b[15] === 1) return 'address_loopback';
  if (b[0] === 0xff) return 'address_multicast';
  if (b[0] === 0xfe && (b[1] & 0xc0) === 0x80) return 'address_link_local'; // fe80::/10
  if (b[0] === 0xfe && (b[1] & 0xc0) === 0xc0) return 'address_private'; // fec0::/10, old site-local
  if ((b[0] & 0xfe) === 0xfc) return 'address_private'; // fc00::/7, unique local
  // Public IPv6 lives only in 2000::/3. Everything outside it is refused,
  // which also covers every other way of carrying an IPv4 address in an
  // IPv6 one (::a.b.c.d, 64:ff9b::/96).
  if ((b[0] & 0xe0) !== 0x20) return 'address_reserved';
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] < 0x02) return 'address_reserved'; // 2001::/23, Teredo included
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x0d && b[3] === 0xb8) return 'address_reserved'; // 2001:db8::/32
  if (b[0] === 0x20 && b[1] === 0x02) return 'address_reserved'; // 2002::/16, 6to4 carries an IPv4 address
  if (b[0] === 0x3f && b[1] === 0xff && b[2] < 0x10) return 'address_reserved'; // 3fff::/20
  return null;
}

// The reason one resolved address is refused, or null when it is public.
// Anything that is not a readable IP address is refused.
export function addressRefusal(address) {
  if (typeof address !== 'string') return 'address_invalid';
  const kind = net.isIP(address);
  if (kind === 4) {
    const bytes = parseIpv4(address);
    return bytes ? ipv4Refusal(bytes) : 'address_invalid';
  }
  if (kind === 6) {
    const bytes = parseIpv6(address);
    return bytes ? ipv6Refusal(bytes) : 'address_invalid';
  }
  return 'address_invalid';
}

// Every address the name has, IPv4 and IPv6, in the resolver's own order.
function resolveName(name) {
  return lookup(name, { all: true, verbatim: true });
}

// Resolves the name, refuses if ANY of its addresses fails check 3, then
// picks the one to request: the first IPv4 address, else the first of all.
async function pickCheckedAddress(name, resolve) {
  let found;
  try {
    found = await resolve(name);
  } catch {
    return refuse('resolve_failed');
  }
  if (!Array.isArray(found) || found.length === 0) return refuse('resolve_failed');
  for (const entry of found) {
    const reason = addressRefusal(entry?.address);
    if (reason) return refuse(reason);
  }
  const chosen = found.find((entry) => net.isIP(entry.address) === 4) ?? found[0];
  return { ok: true, address: chosen.address };
}

// ---------------------------------------------------------------------------
// Check 4: the request goes to the checked address
// ---------------------------------------------------------------------------

// Opens one GET to `address` (an IP address that passed check 3) and
// resolves with { status, headers, body, close } once the headers are in.
// `headers` has lower-case names; `body` yields the bytes as they arrive.
// The host handed to Node is the address itself, so Node resolves nothing;
// `lookup` fails on purpose so that stays true whatever is passed in.
// `name` is used for the certificate check, SNI and the Host header only.
export function openPinned({ name, address, path, signal }) {
  return new Promise((resolve, reject) => {
    if (net.isIP(address) === 0) {
      reject(new Error('openPinned: the address is not an IP address'));
      return;
    }
    const request = https.request(
      {
        host: address,
        port: 443,
        servername: name,
        path,
        method: 'GET',
        agent: false,
        signal,
        lookup: (_hostname, _options, callback) => callback(new Error('openPinned: no lookup')),
        headers: {
          Host: name,
          'User-Agent': USER_AGENT,
          Accept: 'text/html, text/plain',
          'Accept-Encoding': 'identity',
        },
      },
      (response) => {
        resolve({
          status: response.statusCode,
          headers: response.headers,
          body: response,
          close: () => request.destroy(),
        });
      },
    );
    request.on('error', reject);
    request.end();
  });
}

// ---------------------------------------------------------------------------
// Checks 5 and 6: redirects and the answer
// ---------------------------------------------------------------------------

function closeQuietly(response) {
  try {
    response?.close?.();
  } catch {
    // Nothing to do: the connection is going away either way.
  }
}

function mediaType(header) {
  return typeof header === 'string' ? header.split(';', 1)[0].trim().toLowerCase() : '';
}

// A redirect's Location as the address it names. Node hands a header over
// one character per byte; an address sent as raw UTF-8 is read back as
// UTF-8 here, as the old fetch read it. Plain ASCII comes back unchanged.
function locationText(location) {
  return Buffer.from(location, 'latin1').toString('utf8');
}

// The body with its compression taken off as it arrives. Nothing is
// unpacked ahead of the reader: the unpacker fills only its own small
// buffer, so a tiny body that unpacks to a huge one costs no more than the
// cap. A broken body ends the read through the unpacker's own error.
function unpackedBody(body, unpacker) {
  // A listener of the reader's own, so an error on the unpacker is never
  // unhandled whatever listeners pipeline keeps on it. (Today pipeline
  // keeps one too, so no test can tell this line is here.)
  unpacker.on('error', () => {});
  pipeline(body, unpacker, () => {});
  return unpacker;
}

// The first `capChars` characters of the body, decoded as UTF-8 the way
// `Response.text()` decoded it: malformed bytes become U+FFFD, and up to
// two leading byte-order marks are dropped (the decoder drops the first,
// the line below the second). Reading stops as soon as `capChars` have
// arrived: the rest of the body is never pulled.
async function readCapped(body, capChars, within) {
  const decoder = new TextDecoder('utf-8');
  const chunks = body[Symbol.asyncIterator]();
  let text = '';
  let atStart = true;
  const add = (piece) => {
    if (piece === '') return;
    if (atStart && piece.charCodeAt(0) === BYTE_ORDER_MARK) text += piece.slice(1);
    else text += piece;
    atStart = false;
  };
  while (text.length < capChars) {
    const step = await within(chunks.next());
    if (step.done) {
      add(decoder.decode());
      break;
    }
    add(decoder.decode(step.value, { stream: true }));
  }
  return text.slice(0, capChars);
}

// Reads `link` and returns { ok: true, text } or { ok: false, reason }.
// Never throws. `resolve` and `open` exist so tests can stand in for the
// resolver and the network; the route passes neither.
export async function readPublicLink(link, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    capChars = DEFAULT_CAP_CHARS,
    resolve = resolveName,
    open = openPinned,
  } = options;

  // One limit for the whole read: resolving, every hop and the body.
  const controller = new AbortController();
  const deadline = new Promise((_, reject) => {
    controller.signal.addEventListener('abort', () => reject(new Error('deadline')), { once: true });
  });
  deadline.catch(() => {});
  const within = (promise) => Promise.race([promise, deadline]);
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response = null;
  let unpacker = null;
  try {
    let current = link;
    for (let followed = 0; ; followed += 1) {
      const checked = checkLinkAddress(current);
      if (!checked.ok) return checked;
      const target = await within(pickCheckedAddress(checked.name, resolve));
      if (!target.ok) return target;
      response = await within(
        open({
          name: checked.name,
          address: target.address,
          path: `${checked.url.pathname}${checked.url.search}`,
          signal: controller.signal,
        }),
      );
      if (!REDIRECT_STATUSES.has(response.status)) break;
      if (followed >= MAX_REDIRECTS) return refuse('redirect_limit');
      const location = response.headers?.location;
      closeQuietly(response);
      response = null;
      if (typeof location !== 'string' || location === '') return refuse('redirect_location');
      try {
        current = new URL(locationText(location), checked.url).href;
      } catch {
        return refuse('redirect_location');
      }
    }

    if (!(response.status >= 200 && response.status <= 299)) return refuse('http_status');
    if (!ACCEPTED_TYPES.has(mediaType(response.headers?.['content-type']))) {
      return refuse('content_type');
    }
    // The request asks for a plain body. One that arrives compressed anyway
    // is unpacked as it is read; a compression this reader does not know,
    // or more than one, is refused instead of handing the model raw bytes.
    const encoding = String(response.headers?.['content-encoding'] ?? '').trim().toLowerCase();
    let body = response.body;
    if (encoding !== '' && encoding !== 'identity') {
      const makeUnpacker = UNPACKERS.get(encoding);
      if (!makeUnpacker) return refuse('content_encoding');
      unpacker = makeUnpacker();
      body = unpackedBody(body, unpacker);
    }

    const text = await readCapped(body, capChars, within);
    return { ok: true, text };
  } catch {
    return refuse(controller.signal.aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
    unpacker?.destroy();
    closeQuietly(response);
    controller.abort();
  }
}
