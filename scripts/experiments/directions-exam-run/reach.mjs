// scripts/experiments/directions-exam-run/reach.mjs
//
// The directions-3 exam's run — CAN THIS PROCESS REACH ITS TWO HOSTS AT ALL? Asked once by a real run, before its folder,
// its lock and its first sitting: a secure connection to each host is opened and closed. NO REQUEST IS MADE ON IT, so it
// is no model call and no search, and it costs nothing.
//
// WHY. A sitting is sat once. With no working connection the app's reads would fail one after another, each would count
// as sat, and the cases would be spent on nothing. On the founder's PC that is not a rare case: its virus scanner signs
// every connection again with a certificate of its own, and Node takes it only when it is told to use the system's
// certificates (NODE_USE_SYSTEM_CA=1, set by both commands of the entry's header; found on 27 Dec 2026).

import tls from 'node:tls';

/** Only a code's own letters are passed on: "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "ENOTFOUND", "timeout". */
const codeOf = (err) => (/^[A-Z][A-Z0-9_]{2,60}$/.test(String(err?.code)) ? err.code : 'no secure connection');

/** Open and close one secure connection. 'ok', or why not. */
export const reachOf = (host, { connect = tls.connect, timeoutMs = 15_000 } = {}) => new Promise((resolve) => {
  let socket = null;
  let timer = null;
  const end = (answer) => { clearTimeout(timer); socket?.destroy(); resolve(answer); };
  timer = setTimeout(() => end('timeout'), timeoutMs);
  try {
    socket = connect({ host, port: 443, servername: host });
    socket.once('secureConnect', () => end('ok'));
    socket.once('error', (err) => end(codeOf(err)));
  } catch (err) {
    end(codeOf(err));
  }
});

/** Throws, naming each host that cannot be reached and why. */
export async function mustReach(hosts, opts = {}) {
  const answers = await Promise.all(hosts.map(async (host) => [host, await reachOf(host, opts)]));
  const failed = answers.filter(([, a]) => a !== 'ok');
  if (failed.length > 0) {
    throw new Error(`directions exam: this process cannot reach ${failed.map(([host, why]) => `${host} (${why})`).join(' and ')}; nothing was sent, and no sitting was used. If the reason names a certificate, the command must set NODE_USE_SYSTEM_CA to 1 before node starts`);
  }
}
