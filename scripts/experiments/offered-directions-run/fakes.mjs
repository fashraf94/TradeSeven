// scripts/experiments/offered-directions-run/fakes.mjs
//
// Offered directions (pilot build S2), the run stop — THE DRY RUN'S FAKE MODEL AND FAKE SEARCH. A dry run proves the
// harness end to end with no request leaving the process: the forms open, each read and each area step go through the
// route's own code, the cap is checked before every send, and the pages are written. Its answers are made up and say
// so; nothing about a text is learned from a dry run.

/** A fake answer in the model API's shape, with token counts the ledger can price. */
const answerOf = (body, output) => ({
  id: 'dry', type: 'message', role: 'assistant', model: body?.model ?? null, stop_reason: 'end_turn',
  content: [{ type: 'text', text: JSON.stringify(output) }],
  usage: { input_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4), output_tokens: 60 },
});

/**
 * The dry model. It answers the two requests this run makes and refuses any other:
 *   the read       `readOf(text)`: by default every text is read as a direction, with the text as its area
 *   the area step  an empty answer: no seller found, no candidate, no context
 * `textOf()`: the text of the form now running (the driver sets it), so the fake never parses the route's prompt.
 */
export function fakeModel({ textOf, readOf = (text) => ({ reading: 'direction', area: text, company: null, noneKind: null, plain: 'A dry answer: read as a direction.' }) }) {
  return async (body) => {
    const props = body?.output_config?.format?.schema?.properties ?? {};
    if (props.reading) return answerOf(body, readOf(textOf()));
    if (props.sellers) return answerOf(body, { findings: [], sellers: [], candidates: [], context: [], plain: 'A dry answer: nothing was searched.' });
    throw new Error('offered run: the dry model was asked for a step this run never makes');
  };
}

/** The dry search: no item, no charge. */
export const fakeSearch = () => async () => ({ results: [], costDollars: { total: 0 } });
