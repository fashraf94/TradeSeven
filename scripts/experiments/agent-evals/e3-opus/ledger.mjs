// scripts/experiments/agent-evals/e3-opus/ledger.mjs
//
// THE CAPS AT THE OPUS PRICE (section 4). costCapped's shape (directions-paper-test/lib.mjs), priced with this
// experiment's own constant: before each call its worst case is reserved against its part's cap and the run's; the call
// is settled at its priced usage. A call with no readable usage is charged its worst case. `capped.call(label, content)`
// answers { response, error } or { refused: true }, and keeps a log, so E1's sendOnce (runtime.mjs) drives it unchanged.

import { CAPS, OPUS_PRICE, CACHE_READ_MULTIPLIER } from './definitions.mjs';

/** Every byte a token, plus the full output cap, at the Opus price. */
export function worstUsdOf({ bytes, maxTokens, overheadTokens = 0 }, price = OPUS_PRICE) {
  return ((bytes + overheadTokens) * price.inputPerMTok + maxTokens * price.outputPerMTok) / 1_000_000;
}

const readable = (u) => u !== null && typeof u === 'object' && Number.isInteger(u.input_tokens) && u.input_tokens > 0 && Number.isInteger(u.output_tokens);
/** A usage priced at `price` (cache writes 1.25x input, cache reads 0.05x input (Opus 5.5 and Sonnet 5.5); these requests carry no cache marker). */
export function priceOf(usage, price = OPUS_PRICE) {
  if (!readable(usage)) return null;
  const write = Number.isInteger(usage.cache_creation_input_tokens) ? usage.cache_creation_input_tokens : 0;
  const read = Number.isInteger(usage.cache_read_input_tokens) ? usage.cache_read_input_tokens : 0;
  return (usage.input_tokens * price.inputPerMTok + write * price.inputPerMTok * 1.25 + read * price.inputPerMTok * CACHE_READ_MULTIPLIER + usage.output_tokens * price.outputPerMTok) / 1_000_000;
}

export function makeLedger(caps = CAPS) {
  const part = () => ({ calls: 0, refused: 0, failed: 0, unpriced: 0, spentUsd: 0, reservedUsd: 0, inputTokens: 0, outputTokens: 0, log: [] });
  const state = { total: { spentUsd: 0, reservedUsd: 0 }, parts: { R: part(), D: part() } };
  const capOf = (p) => (p === 'R' ? caps.partR : caps.partD);

  /** The capped caller for part `p`: `transport(content, label)` sends; `worstOf(content)` is the call's worst case. */
  function capped(p, transport, worstOf) {
    const s = state.parts[p];
    const cap = capOf(p);
    async function call(label, content) {
      const worst = worstOf(content);
      if (!(Number.isFinite(worst) && worst > 0)) throw new Error(`e3: no worst case for ${label}`);
      const why = s.calls + 1 > cap.calls ? 'calls' : s.spentUsd + s.reservedUsd + worst > cap.usd ? `part ${p} dollars`
        : state.total.spentUsd + state.total.reservedUsd + worst > caps.totalUsd ? 'run dollars' : null;
      if (why) {
        s.refused += 1;
        s.log.push({ label, outcome: 'refused_by_cap', why, worstUsd: worst });
        return { refused: true };
      }
      s.calls += 1;
      s.reservedUsd += worst;
      state.total.reservedUsd += worst;
      const startedAt = Date.now();
      let response = null;
      let error = null;
      try { response = await transport(content, label); } catch (err) { error = err; }
      s.reservedUsd -= worst;
      state.total.reservedUsd -= worst;
      const priced = response ? priceOf(response.usage) : null;
      const usd = priced ?? worst;
      if (priced === null) s.unpriced += 1;
      if (error) s.failed += 1;
      s.spentUsd += usd;
      state.total.spentUsd += usd;
      s.inputTokens += response?.usage?.input_tokens ?? 0;
      s.outputTokens += response?.usage?.output_tokens ?? 0;
      s.log.push({
        label, outcome: error ? 'transport_error' : 'answered', usd, worstUsd: worst, ms: Date.now() - startedAt,
        inputTokens: response?.usage?.input_tokens ?? null, outputTokens: response?.usage?.output_tokens ?? null, stopReason: response?.stop_reason ?? null,
        error: error ? String(error.status ?? error.code ?? error.name ?? 'error').slice(0, 40) : null,
      });
      return { response, error };
    }
    return { call, state: s };
  }
  return { capped, state };
}
