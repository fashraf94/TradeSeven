> **Amendment K to the portfolio hub build spec V1 (3 Dec 2026)**
>
> | # | Ruling | Source |
> |---|---|---|
> | PH-111 | PH-108 covers slot names drawn as labels, headings and " · " parts. A lower-case slot word inside a server sentence ("the short-term idea") wraps like any other word in that sentence. | #1147 Q-1 |
> | PH-112 | Every " · " part of a server line that holds a slot word stays whole, as built in #1147. | #1147 Q-2 |
> | PH-113 | The Loadout sheet's identity row names the agent by PH-107's rule wherever it opens from the book layout. Where it opens without a book, it draws what it drew before. | #1147 Q-3 |
> | PH-114 | A desk's empty "in use" line holds no height. The server always writes `use.text`, so the bar does not move in practice. | #1147 Q-4 |
> | PH-115 | The band's "figures level" check compares the agent's figure box with the archetype's figure: tops, sizes and centres. The agent's figure box is the element the hub already addresses as `[data-hub-stage] :has(> [data-hub-agent-form])`. Since PH-86, the agent's drawing is larger than its box and clipped back to it, so the drawing's top is not the figure's top. The hub gains no attribute for this. | R-10 diagnosis |
> | PH-116 | Any hub PR that changes the band, its figures, its names or its sheets runs both band browser files, `bandNames.browser.test.js` and `slotWords.browser.test.js`, at its final head and reports the result. | R-10 diagnosis |
