// scripts/experiments/offered-directions-run/fakes.mjs
//
// Offered directions (pilot build S2), the run stop — THE DRY RUN'S FAKE MODEL AND FAKE SEARCH. A dry run proves the
// harness end to end with no request leaving the process: the forms open, each read, each area step and each link step
// go through the route's own code, the cap is checked before every send, and the pages are written. Its answers are
// made up and say so; nothing about a text is learned from a dry run.

/** A fake answer in the model API's shape, with token counts the ledger can price. */
const answerOf = (body, output) => ({
  id: 'dry', type: 'message', role: 'assistant', model: body?.model ?? null, stop_reason: 'end_turn',
  content: [{ type: 'text', text: JSON.stringify(output) }],
  usage: { input_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4), output_tokens: 60 },
});

/**
 * The dry model. It answers the three requests this run makes and refuses any other:
 *   the read       `readOf(text)`: by default every text is read as a direction, with the text as its area
 *   the area step  with no `waiting`: an empty answer (no company found, no candidate, no context), so nothing waits and
 *                  the form ends after the area step. With `waiting` ({ name, symbol }, a company on the form's list):
 *                  that one company proposed as a candidate with no link, so it waits and the link step runs
 *   the link step  an empty answer: no finding and no link, so a name that waited goes to context
 * `textOf()`: the text of the form now running (the driver sets it), so the fake never parses the route's prompt.
 */
export function fakeModel({ textOf, waiting = null, readOf = (text) => ({ reading: 'direction', area: text, company: null, noneKind: null, plain: 'A dry answer: read as a direction.' }) }) {
  const proposed = waiting ? [{ name: waiting.name, symbol: waiting.symbol, role: 'Product owner', sells: 'A dry answer: nothing is known of what it sells.', ifRight: 'gains', link: null }] : [];
  return async (body) => {
    const props = body?.output_config?.format?.schema?.properties ?? {};
    if (props.reading) return answerOf(body, readOf(textOf()));
    if (props.sellers) return answerOf(body, { findings: [], sellers: proposed.map(({ name, symbol }) => ({ name, symbol })), candidates: proposed, context: [], plain: 'A dry answer: nothing was searched.' });
    if (props.links) return answerOf(body, { findings: [], links: [], plain: 'A dry answer: nothing was searched.' });
    throw new Error('offered run: the dry model was asked for a step this run never makes');
  };
}

/** The dry search: no item, no charge. */
export const fakeSearch = () => async () => ({ results: [], costDollars: { total: 0 } });
