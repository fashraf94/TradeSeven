// api/_utils/directionPlans/__fixtures__/raceFirestore.js
//
// A test double for two requests at once (plans from a direction, session 1). It wraps the shared research double
// (sharedResearch/__fixtures__/srFirestore.js), which applies each transaction whole but lets two transactions that read
// the same document both commit. The server SDK does not: a transaction whose reads changed before its commit is run
// again. This wrapper keeps that rule, and the SDK's other one:
//   - every document and query a transaction reads is remembered as read; at the commit, taken one transaction at a
//     time, each is read again, and if any differs the transaction's function is run again from the start (up to
//     `maxAttempts`, the SDK's default 5, or the caller's own);
//   - in one transaction, no read after a write.
// `log` lists each transaction that committed: its attempts and the paths it wrote. Test code only.

import { makeSrFirestore } from '../../sharedResearch/__fixtures__/srFirestore.js';

export const READ_AFTER_WRITE = 'Firestore transactions require all reads to be executed before all writes.';
const CONFLICT = Symbol('conflict');

const printOf = (snap) => (Array.isArray(snap?.docs)
  ? JSON.stringify(snap.docs.map((d) => [d.id, d.data()]))
  : JSON.stringify([snap?.exists === true, snap?.exists ? snap.data() : null]));

/** The shared research double, with a transaction's conflicts and the read-before-write rule kept. */
export function makeRaceFirestore(initial = {}) {
  const env = makeSrFirestore(initial);
  const real = env.db.runTransaction.bind(env.db);
  const log = [];
  let gate = Promise.resolve();

  env.db.runTransaction = async (fn, options = {}) => {
    const maxAttempts = Number.isInteger(options?.maxAttempts) ? options.maxAttempts : 5;
    for (let attempt = 1; ; attempt += 1) {
      const seen = [];
      const wrote = [];
      let release = null;
      try {
        const result = await real(async (tx) => {
          const write = (op) => (ref, ...rest) => {
            wrote.push(ref.path);
            tx[op](ref, ...rest);
            return wrapped;
          };
          const wrapped = {
            get: async (target) => {
              if (wrote.length > 0) throw new Error(READ_AFTER_WRITE);
              const snap = await tx.get(target);
              seen.push({ target, print: printOf(snap) });
              return snap;
            },
            set: write('set'), update: write('update'), create: write('create'), delete: write('delete'),
          };
          const out = await fn(wrapped);
          // the commit: one transaction at a time; what this one read must still stand
          const before = gate;
          gate = new Promise((resolve) => { release = resolve; });
          await before;
          for (const s of seen) if (printOf(await s.target.get()) !== s.print) throw CONFLICT;
          return out;
        });
        log.push({ attempts: attempt, wrote });
        return result;
      } catch (err) {
        if (err !== CONFLICT) throw err;
        if (attempt >= maxAttempts) throw Object.assign(new Error('test double: the transaction lost its reads on every attempt'), { code: 10 });
      } finally {
        release?.();
      }
    }
  };
  return { ...env, log };
}
