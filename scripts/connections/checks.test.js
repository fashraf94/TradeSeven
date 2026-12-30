// scripts/connections/checks.test.js
//
// Connections, first build: what code checks before a row lives (the page's section 5), and which results the model is
// shown (section 4, A2). Every text here is made up. Characters that cannot be typed safely are built from their numbers.

import { describe, it, expect } from 'vitest';
import {
  DOES_MAX, LEFT_OUT_SITES, NO_WORDS, SAY_ONLY_WORDS, checkCompany, checkConnection, companiesNamedInSay, dayOf, dropReasonOf, evenOut,
  factFailsAgainstSource, factFailsOf, isOneSentence, monthsBefore, noWordsIn, orderByValue, quoteStandsIn, sayFailsOf, siteKindOf,
  sourceFailsOf, standsInHost, usableResultsOf,
} from './checks.mjs';
import { readList } from './list.mjs';

const { names } = readList();
const ch = (...codes) => String.fromCodePoint(...codes);
const TODAY = '2027-01-01';

describe('evening out spaces, quote marks and dashes', () => {
  it.each([0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2212])('reads the dash U+%s as "-"', (code) => {
    expect(evenOut(`long${ch(code)}term`)).toBe('long-term');
  });

  it('reads curved quote marks as plain ones, and a no-break space or a line break as one space', () => {
    expect(evenOut(`${ch(0x201C)}the plant${ch(0x2019)}s${ch(0x00A0)}output${ch(0x201D)}\n  is  sold`)).toBe('"the plant\'s output" is sold');
  });

  it('takes out characters that cannot be seen, and changes no letter and no case', () => {
    expect(evenOut(`soft${ch(0x00AD)}ware and zero${ch(0x200B)}width`)).toBe('software and zerowidth');
    expect(evenOut('Power Plants')).toBe('Power Plants');
    expect(evenOut('4.4% of U.S. power; (2023)')).toBe('4.4% of U.S. power; (2023)');
  });
});

describe('which results the model is shown', () => {
  const good = { title: 'A made-up title', url: 'https://made-up.example/a', publishedDate: '2026-05-06T00:00:00.000Z', highlights: ['One made-up extract.'] };

  it('keeps a result with an https link, a day inside 36 months and a text', () => {
    expect(dropReasonOf(good, { today: TODAY })).toBe(null);
  });

  it.each([
    ['no day', { publishedDate: undefined }, 'no_day'],
    ['a day that is no date', { publishedDate: 'last spring' }, 'no_day'],
    ['a day no calendar has', { publishedDate: '2026-02-31T00:00:00.000Z' }, 'no_day'],
    ['a day more than 36 months back', { publishedDate: '2023-12-31T00:00:00.000Z' }, 'too_old'],
    ['a day after tomorrow', { publishedDate: '2027-01-03T00:00:00.000Z' }, 'day_ahead'],
    ['a link that is not https', { url: 'http://made-up.example/a' }, 'no_https_link'],
    ['a link that is no link', { url: 'made-up' }, 'no_https_link'],
    ['a stock-tip page', { url: 'https://www.fool.com/investing/a' }, 'site_stock_tip'],
    ['a forum', { url: 'https://old.reddit.com/r/a' }, 'site_forum'],
    ['a forum by its host\'s name', { url: 'https://forums.made-up.example/t/1' }, 'site_forum'],
    ['a social site', { url: 'https://x.com/someone/status/1' }, 'site_social'],
    ['a video site', { url: 'https://www.youtube.com/watch?v=1' }, 'site_video'],
    ['no text at all', { title: ' ', highlights: [] }, 'no_text'],
  ])('drops a result with %s', (_what, change, why) => {
    expect(dropReasonOf({ ...good, ...change }, { today: TODAY })).toBe(why);
  });

  it('keeps the day exactly 36 months back and tomorrow, and drops the day before and the day after', () => {
    expect(monthsBefore(TODAY)).toBe('2024-01-01');
    expect(monthsBefore('2027-03-31', 1)).toBe('2027-02-28');
    expect(dropReasonOf({ ...good, publishedDate: '2024-01-01' }, { today: TODAY })).toBe(null);
    expect(dropReasonOf({ ...good, publishedDate: '2027-01-02' }, { today: TODAY })).toBe(null);
  });

  it('reads the day as the search gives it, never a clock\'s', () => {
    expect(dayOf('2026-05-06T23:59:59.000Z')).toBe('2026-05-06');
    expect(dayOf('2026-05-06')).toBe('2026-05-06');
    expect(dayOf(1778025600000)).toBe(null);
    expect(dayOf('')).toBe(null);
  });

  it('numbers the kept results from 1 and names why each other one was dropped', () => {
    const { kept, dropped } = usableResultsOf([{ ...good, publishedDate: null }, good, { ...good, url: 'https://www.reddit.com/a' }, { ...good, url: 'https://second.example/b' }], { today: TODAY });
    expect(kept.map((r) => [r.n, r.host, r.day])).toEqual([[1, 'made-up.example', '2026-05-06'], [2, 'second.example', '2026-05-06']]);
    expect(dropped).toEqual([{ host: 'made-up.example', why: 'no_day' }, { host: 'reddit.com', why: 'site_forum' }]);
  });

  it('knows a site by the end of its host\'s name, not by a look-alike', () => {
    expect(siteKindOf('news.fool.com')).toBe('stock_tip');
    expect(siteKindOf('notfool.com')).toBe(null);
    expect(siteKindOf('x.com')).toBe('social');
    expect(siteKindOf('xx.com')).toBe(null);
    expect(siteKindOf('community.made-up.example')).toBe('forum');
    expect(LEFT_OUT_SITES.every((site) => siteKindOf(site) !== null)).toBe(true);
  });
});

describe('check 1: the quote stands in the title or inside one extract', () => {
  const result = { title: 'Made Up Co signs a made-up deal', extracts: ['Made Up Co buys sample parts from Sample Corp under a long-term deal.', 'The deal covers 12 years of made-up supply.'] };

  it('finds a quote copied letter for letter, and says where', () => {
    expect(quoteStandsIn('buys sample parts from Sample Corp under a long-term deal', result)).toEqual({ where: 'extract', extract: 0 });
    expect(quoteStandsIn('The deal covers 12 years of made-up supply.', result)).toEqual({ where: 'extract', extract: 1 });
    expect(quoteStandsIn('Made Up Co signs a made-up deal', result)).toEqual({ where: 'title', extract: null });
  });

  it('PLANTED: refuses a quote with one letter changed', () => {
    expect(quoteStandsIn('buys sample parts from Sample Corp under a long-term seal', result)).toBe(null);
    expect(quoteStandsIn('buys sample parts from sample Corp under a long-term deal', result)).toBe(null);
  });

  it('PLANTED: refuses a quote taken from two extracts', () => {
    expect(quoteStandsIn('under a long-term deal. The deal covers 12 years', result)).toBe(null);
    // and one that runs from the title into an extract
    expect(quoteStandsIn('signs a made-up deal Made Up Co buys sample parts', result)).toBe(null);
  });

  it('finds a quote whose dash, quote marks or spaces differ from the page\'s only in kind', () => {
    const page = { title: '', extracts: [`Sample Corp${ch(0x2019)}s plant runs on a long${ch(0x2011)}term${ch(0x00A0)}supply of ${ch(0x201C)}made-up${ch(0x201D)} gas.`] };
    expect(quoteStandsIn('Sample Corp\'s plant runs on a long-term supply of "made-up" gas.', page)).toEqual({ where: 'extract', extract: 0 });
  });

  it('refuses an empty quote', () => {
    expect(quoteStandsIn('', result)).toBe(null);
    expect(quoteStandsIn('   ', result)).toBe(null);
  });
});

describe('check 2: the fact\'s names and numbers stand in the quote, the title or the site\'s name', () => {
  const source = { quote: 'Made Up Co buys sample parts from Sample Corp under a 12-year deal worth $1.6 billion', title: 'A made-up deal | Sample Times', url: 'https://www.sampletimes.example/news/1' };

  it('passes a fact whose names and numbers the source holds', () => {
    expect(factFailsAgainstSource('Made Up Co buys parts from Sample Corp for 12 years.', source)).toEqual([]);
    expect(factFailsAgainstSource('Sample Corp sells $1.6 billion of parts to Made Up Co.', source)).toEqual([]);
    // a name from the title, and one from the site's name
    expect(factFailsAgainstSource('Sample Times reports a deal with Sampletimes.', source)).toEqual([]);
  });

  it('refuses a name the source does not hold', () => {
    expect(factFailsAgainstSource('Made Up Co buys parts from Other Corp for 12 years.', source)).toEqual(['fact_name_not_in_source:Other']);
    expect(factFailsAgainstSource('Elsewhere Inc buys parts for 12 years.', source)).toEqual(['fact_name_not_in_source:Elsewhere', 'fact_name_not_in_source:Inc']);
  });

  it('refuses a number the source does not hold, digit for digit', () => {
    expect(factFailsAgainstSource('Made Up Co buys parts for 20 years.', source)).toEqual(['fact_number_not_in_source:20']);
    expect(factFailsAgainstSource('The deal is worth $1.60 billion.', source)).toEqual(['fact_number_not_in_source:1.60']);
    expect(factFailsAgainstSource('The deal is worth $1.6 million.', source)).toEqual(['fact_number_not_in_source:million']);
    expect(factFailsAgainstSource('Made Up Co buys 12 percent of the parts.', source)).toEqual(['fact_number_not_in_source:percent']);
  });

  it('reads two to twelve as a word or as digits, on either side', () => {
    expect(factFailsAgainstSource('Made Up Co buys parts for twelve years.', source)).toEqual([]);
    expect(factFailsAgainstSource('Made Up Co buys parts from three plants.', source)).toEqual(['fact_number_not_in_source:three']);
    expect(factFailsAgainstSource('Made Up Co runs 3 plants.', { ...source, quote: 'Made Up Co runs three plants in the made-up state' })).toEqual([]);
  });

  it('holds the first word to it too, unless it is an opening word, and lets it differ by a plural ending', () => {
    expect(factFailsAgainstSource('The deal covers parts from Sample Corp.', source)).toEqual([]);
    expect(factFailsAgainstSource('Parts go from Sample Corp to Made Up Co.', source)).toEqual([]);
    expect(factFailsAgainstSource('Deals for parts link Sample Corp and Made Up Co.', source)).toEqual([]);
    expect(factFailsAgainstSource('Elsewhere buys parts from Sample Corp.', source)).toEqual(['fact_name_not_in_source:Elsewhere']);
  });

  it('PLANTED: refuses a source name that stands nowhere', () => {
    expect(sourceFailsOf('Other Daily', source)).toEqual(['source_word_nowhere:Other', 'source_word_nowhere:Daily']);
    expect(sourceFailsOf('Sample Daily', source)).toEqual(['source_word_nowhere:Daily']);
  });

  it('passes a source name from the title or from the site\'s address', () => {
    expect(sourceFailsOf('Sample Times', source)).toEqual([]);
    expect(sourceFailsOf('Sampletimes', source)).toEqual([]);
    expect(sourceFailsOf('Sample Times\' report', source)).toEqual([]);
  });

  it('refuses a source name that is empty, too long or has no name in it', () => {
    expect(sourceFailsOf('  ', source)).toEqual(['source_empty']);
    expect(sourceFailsOf('Sample Times Sample Times Sample', source)).toEqual(['source_too_long']);
    expect(sourceFailsOf('a company report', source)).toEqual(['source_has_no_name']);
  });

  it('finds a word in a site\'s address as a part of its name, a short word only as a whole part, and never in its ending', () => {
    expect(standsInHost('Qualcomm', 'https://investor.qualcomm.com/a')).toBe(true);
    expect(standsInHost('Dynamics', 'https://www.datacenterdynamics.com/a')).toBe(true);
    expect(standsInHost('AP', 'https://apnews.com/a')).toBe(false);
    expect(standsInHost('GM', 'https://www.gm.com/a')).toBe(true);
    expect(standsInHost('Com', 'https://www.gm.com/a')).toBe(false);
    expect(standsInHost('Arm', 'https://www.farmprogress.com/a')).toBe(false);
  });
});

describe('check 3: the sentence holds no digit and names no company', () => {
  it('reads a capital at the start of a sentence as no name by itself', () => {
    expect(companiesNamedInSay('Nuclear plants run on uranium.', names)).toEqual([]);
    expect(companiesNamedInSay('Natural gas is burned to make electricity.', names)).toEqual([]);
    expect(companiesNamedInSay('Data centers run on power, day and night.', names)).toEqual([]);
    expect(companiesNamedInSay('Builders put copper wire in new homes.', names)).toEqual([]);
  });

  it('PLANTED: refuses a company named in the sentence', () => {
    expect(sayFailsOf('Nvidia chips fill data centers.', names)).toEqual(['say_names_company:NVDA']);
    expect(sayFailsOf('Data centers are full of chips from nvidia.', names)).toEqual(['say_names_company:NVDA']);
  });

  it('refuses a company\'s name as the first word, which the small first letter alone does not read', () => {
    expect(companiesNamedInSay('Arm designs are in phones.', names).map((c) => c.symbol)).toEqual(['ARM']);
    expect(companiesNamedInSay('Box keeps files for companies.', names).map((c) => c.symbol)).toEqual(['BOX']);
    expect(companiesNamedInSay('Carrier makes cooling for data centers.', names).map((c) => c.symbol)).toEqual(['CARR']);
    expect(companiesNamedInSay('Sterling builds data centers.', names).map((c) => c.symbol)).toEqual(['STRL']);
  });

  it('refuses a name several companies share, which the wide list reads as none of them', () => {
    expect(companiesNamedInSay('Data centers buy power from Constellation.', names).map((c) => c.symbol)).toEqual(['CEG']);
    expect(companiesNamedInSay('Gas moves through Williams pipes.', names).map((c) => c.symbol)).toEqual(['WMB']);
    // the same letters as an ordinary word are no name
    expect(companiesNamedInSay('A box of parts and a robot arm are in a factory.', names)).toEqual([]);
    expect(companiesNamedInSay('Phone towers link homes to the internet.', names)).toEqual([]);
  });

  it('refuses a first word that is a company\'s ticker or its whole listed name, on the wide list', () => {
    expect(companiesNamedInSay('NVDA chips fill data centers.', names).map((c) => c.symbol)).toEqual(['NVDA']);
    expect(companiesNamedInSay('Oklo reactors need fuel.', names).map((c) => c.symbol)).toEqual(['OKLO']);
  });

  it('refuses a digit', () => {
    expect(sayFailsOf('Data centers use 4 kinds of chips.', names)).toEqual(['say_holds_a_digit']);
  });

  it('reads every short name of the list as a company, wherever it stands in a sentence', () => {
    const missed = [];
    for (const [symbol, name] of Object.entries(names)) {
      for (const say of [`${name} makes parts for data centers.`, `Data centers buy parts from ${name} each year.`, `Parts for data centers come from ${name}.`]) {
        if (!companiesNamedInSay(say, names).some((c) => c.symbol === symbol)) missed.push(say);
      }
    }
    expect(missed).toEqual([]);
  });

  it('reads none of the 28 places\' names and directions as a company', () => {
    const { places } = readList();
    const read = places.flatMap((p) => [p.name, p.direction]).filter((text) => companiesNamedInSay(`${text} are a part of this.`, names).length > 0);
    expect(read).toEqual([]);
  });
});

describe('check 4: one sentence each, a period, the lengths and the words', () => {
  it('passes a plain sentence and a plain fact', () => {
    expect(sayFailsOf('Data centers run on power, day and night.', names)).toEqual([]);
    expect(factFailsOf('Made Up Co sells power to Sample Corp for 20 years.')).toEqual([]);
  });

  it('PLANTED: refuses "will" and "every" in a sentence', () => {
    expect(sayFailsOf('Every data center runs on power.', names)).toEqual(['say_word:every']);
    expect(sayFailsOf('Data centers will run on power.', names)).toEqual(['say_word:will']);
    expect(factFailsOf('Made Up Co will sell power to Sample Corp.')).toEqual(['fact_word:will']);
    // "every" is the sentence's word alone: a fact may say what its one source says
    expect(factFailsOf('Made Up Co sells power to every Sample Corp plant.')).toEqual([]);
  });

  it.each(SAY_ONLY_WORDS)('refuses "%s" in the sentence', (word) => {
    expect(sayFailsOf(`Data centers ${word} run on power.`, names)).toEqual([`say_word:${word}`]);
  });

  it.each(Object.keys(NO_WORDS))('refuses "%s" in the sentence and in the fact', (word) => {
    expect(sayFailsOf(`Data centers ${word} power.`, names)).toEqual([`say_word:${word}`]);
    expect(factFailsOf(`Made Up Co and power ${word} here.`)).toEqual([`fact_word:${word}`]);
  });

  it.each(Object.entries(NO_WORDS).flatMap(([word, forms]) => forms.map((form) => [form, word])))('reads "%s" as a form of "%s"', (form, word) => {
    expect(noWordsIn(`Data centers ${form} power.`)).toEqual([word]);
  });

  it('reads a word whatever its capitals, with a possessive, and "they\'ll" as "will"', () => {
    expect(noWordsIn('WILL it run')).toEqual(['will']);
    expect(noWordsIn('The stock\'s move')).toEqual(['stock']);
    expect(noWordsIn('They\'ll run on power')).toEqual(['will']);
    expect(noWordsIn(`They${ch(0x2019)}ll run on power`)).toEqual(['will']);
    expect(noWordsIn('fast-growing demand')).toEqual(['grow']);
    expect(noWordsIn('A plant opened in May 2026')).toEqual(['may']);
  });

  it('does not read a word inside another word', () => {
    expect(noWordsIn('The willow and the winter wind, a stockade, an allowance, a shareholder')).toEqual([]);
    expect(sayFailsOf('Small parts are in almost any phone.', names)).toEqual([]);
  });

  it('refuses two sentences, a missing period, a question and a run of dots', () => {
    expect(isOneSentence('Data centers run on power.')).toBe(true);
    expect(isOneSentence('Data centers run on power')).toBe(false);
    expect(isOneSentence('Data centers run on power. They run all day.')).toBe(false);
    expect(isOneSentence('Do data centers run on power?')).toBe(false);
    expect(isOneSentence('Data centers run on power..')).toBe(false);
    expect(isOneSentence(`Data centers run on power${ch(0x2026)}`)).toBe(false);
    expect(isOneSentence('Data centers run on power!')).toBe(false);
  });

  it('lets a number with a point, a run of initials and a short form stand inside one sentence', () => {
    expect(isOneSentence('Data centers used 4.4% of U.S. electricity in 2023.')).toBe(true);
    expect(isOneSentence('Made Up Inc. sells power to Sample Corp. plants.')).toBe(true);
    expect(isOneSentence('D.R. Horton builds homes.')).toBe(true);
    expect(isOneSentence('It sells power to Sample. Plants run on it.')).toBe(false);
  });

  it('keeps the sentence to 13 words and the fact to 14, and each to three at least', () => {
    const words = (n) => `${Array.from({ length: n - 1 }, () => 'plants').join(' ')} run.`;
    expect(sayFailsOf(words(13), names)).toEqual([]);
    expect(sayFailsOf(words(14), names)).toEqual(['say_too_long']);
    expect(factFailsOf(words(14))).toEqual([]);
    expect(factFailsOf(words(15))).toEqual(['fact_too_long']);
    expect(sayFailsOf('Plants run.', names)).toEqual(['say_too_short']);
    expect(sayFailsOf('', names)).toEqual(['say_empty']);
    expect(factFailsOf('  ')).toEqual(['fact_empty']);
  });
});

describe('a connection through every check', () => {
  const pair = { id: 'power-plants__data-centers', first: 'power-plants', second: 'data-centers', rows: [
    { place: 'power-plants', group: 'boughtBy', to: 'data-centers' },
    { place: 'data-centers', group: 'needs', to: 'power-plants' },
  ] };
  const results = [
    { n: 1, title: 'Another made-up page', url: 'https://other.example/a', host: 'other.example', day: '2026-03-01', extracts: ['Nothing about it here in this made-up extract of some words.'] },
    { n: 2, title: 'A made-up deal | Sample Times', url: 'https://www.sampletimes.example/news/1', host: 'sampletimes.example', day: '2026-05-06', extracts: ['Made Up Co sells power to Sample Corp data centers under a 20-year deal.', 'A second made-up extract about the same deal.'] },
  ];
  const answer = { shown: true, item: 2, quote: 'Made Up Co sells power to Sample Corp data centers under a 20-year deal', buys: 'second', fact: 'Made Up Co sells power to Sample Corp for 20 years.', say: 'Data centers run on power, day and night.', source: 'Sample Times' };
  const check = (change = {}) => checkConnection({ answer: { ...answer, ...change }, results, pair, names });

  it('lets a row live when every check passes, with the texts as they were checked', () => {
    const out = check();
    expect(out.outcome).toBe('row');
    expect(out.fails).toEqual([]);
    expect(out.row).toEqual({
      first: 'power-plants', second: 'data-centers', buys: 'second',
      say: 'Data centers run on power, day and night.', fact: 'Made Up Co sells power to Sample Corp for 20 years.',
      quote: 'Made Up Co sells power to Sample Corp data centers under a 20-year deal', source: 'Sample Times',
      title: 'A made-up deal | Sample Times', day: '2026-05-06', url: 'https://www.sampletimes.example/news/1', item: 2, where: 'extract', extract: 0,
    });
    expect(out.maps.map((m) => m.fits)).toEqual([true, true]);
  });

  it('takes the model\'s no as a good answer, whatever else it wrote', () => {
    expect(check({ shown: false })).toEqual({ outcome: 'not_shown' });
    expect(checkConnection({ answer: { shown: false, item: null, quote: null, buys: null, fact: null, say: null, source: null }, results, pair, names })).toEqual({ outcome: 'not_shown' });
    expect(checkConnection({ answer: null, results, pair, names })).toEqual({ outcome: 'not_shown' });
  });

  it('refuses an answer that names no result it was shown, or leaves a part out', () => {
    expect(check({ item: 3 }).fails).toEqual(['item_is_no_result']);
    expect(check({ item: null }).fails).toEqual(['item_is_no_result']);
    expect(check({ item: '2' }).fails).toEqual(['item_is_no_result']);
    expect(check({ fact: null }).fails).toEqual(['fact_missing']);
    expect(check({ buys: 'neither' }).fails).toEqual(['buys_unreadable']);
  });

  it('refuses a quote from another result than the one named', () => {
    expect(check({ item: 1 }).fails).toContain('quote_not_in_source');
  });

  it('refuses a quote of fewer than six words or more than thirty', () => {
    expect(check({ quote: 'Made Up Co sells power' }).fails).toContain('quote_length');
    const long = { ...results[1], extracts: [Array.from({ length: 31 }, (_, i) => `word${i}`).join(' ')] };
    const out = checkConnection({ answer: { ...answer, quote: long.extracts[0] }, results: [results[0], long], pair, names });
    expect(out.fails).toContain('quote_length');
  });

  it('PLANTED: leaves a row out of the map whose group the source does not fit, and refuses it when no group fits', () => {
    // the source shows the power plants buying from the data centers: neither map's group fits
    expect(check({ buys: 'first' }).fails).toEqual(['no_group_fits']);
    expect(check({ buys: 'together' }).fails).toEqual(['no_group_fits']);
    // a pair on two maps where one group is "goes with": that map keeps the row, the other is left out
    const mixed = { ...pair, rows: [{ place: 'power-plants', group: 'goesWith', to: 'data-centers' }, { place: 'data-centers', group: 'boughtBy', to: 'power-plants' }] };
    const out = checkConnection({ answer, results, pair: mixed, names });
    expect(out.outcome).toBe('row');
    expect(out.maps.map((m) => [m.place, m.group, m.fits])).toEqual([['power-plants', 'goesWith', true], ['data-centers', 'boughtBy', false]]);
  });

  it('names every check that failed, and lets no part of the row out', () => {
    const out = check({ fact: 'Other Corp will sell power for 30 years.', say: 'Every Nvidia data center runs on 2 plants.', source: 'Other Daily' });
    expect(out.outcome).toBe('refused');
    expect(out.row).toBe(null);
    expect(out.fails).toEqual([
      'fact_word:will', 'fact_name_not_in_source:Other', 'fact_number_not_in_source:30',
      'source_word_nowhere:Other', 'source_word_nowhere:Daily',
      'say_holds_a_digit', 'say_names_company:NVDA', 'say_word:every',
    ]);
  });
});

describe('a company through its checks', () => {
  const description = 'Made Up Co designs and sells sample sensor chips for cars and trucks. It was founded for the dry run.';
  const answer = { symbol: 'MADE', belongs: true, does: 'Sensor chips for cars', words: 'designs and sells sample sensor chips for cars' };

  it('lets a company stay when its description says its line', () => {
    expect(checkCompany({ answer, description })).toEqual({ outcome: 'belongs', fails: [], does: 'Sensor chips for cars' });
  });

  it('takes the model\'s no as a good answer', () => {
    expect(checkCompany({ answer: { ...answer, belongs: false, does: null, words: null }, description })).toEqual({ outcome: 'not_belonging' });
  });

  it('refuses words the description does not hold letter for letter, or too few of them', () => {
    expect(checkCompany({ answer: { ...answer, words: 'designs and sells sample sensor chips for vans' }, description }).fails).toEqual(['words_not_in_description']);
    expect(checkCompany({ answer: { ...answer, words: 'sensor chips' }, description }).fails).toEqual(['words_length']);
  });

  it(`refuses a line of more than ${DOES_MAX} letters, an empty one, and one with a word of advice`, () => {
    expect(checkCompany({ answer: { ...answer, does: 'Sensor chips for cars, trucks, vans and buses' }, description }).fails).toEqual(['does_too_long']);
    expect(checkCompany({ answer: { ...answer, does: ' ' }, description }).fails).toEqual(['does_missing']);
    expect(checkCompany({ answer: { ...answer, does: 'The best sensor chips' }, description }).fails).toEqual(['does_word:best']);
  });
});

describe('the order by market value', () => {
  const co = (symbol, value, side) => ({ symbol, value, side });
  const limits = { smallerMax: 3, bigMax: 4 };

  it('puts the smallest under smaller, as many as the list\'s smaller still has, and the biggest under big', () => {
    const left = [co('S1', 5, 'smaller'), co('S2', 3, 'smaller'), co('B1', 900, 'big'), co('B2', 100, 'big'), co('B3', 400, 'big')];
    expect(orderByValue(left, limits)).toEqual({ smaller: ['S2', 'S1'], big: ['B1', 'B3', 'B2'], spare: [], moved: [] });
  });

  it('keeps three smaller at most and four big at most, and names the one left in between as a spare', () => {
    const left = [co('S1', 1, 'smaller'), co('S2', 2, 'smaller'), co('S3', 3, 'smaller'), co('S4', 4, 'smaller'), co('B1', 50, 'big'), co('B2', 60, 'big'), co('B3', 70, 'big'), co('B4', 80, 'big')];
    expect(orderByValue(left, limits)).toEqual({ smaller: ['S1', 'S2', 'S3'], big: ['B4', 'B3', 'B2', 'B1'], spare: ['S4'], moved: [] });
  });

  it('goes by the market value, not by the list\'s side, and names every company that changed sides', () => {
    const left = [co('S1', 500, 'smaller'), co('S2', 2, 'smaller'), co('B1', 1, 'big'), co('B2', 900, 'big')];
    expect(orderByValue(left, limits)).toEqual({ smaller: ['B1', 'S2'], big: ['B2', 'S1'], spare: [], moved: [{ symbol: 'B1', to: 'smaller' }, { symbol: 'S1', to: 'big' }] });
  });

  it('takes no more under smaller than the list\'s smaller still has, when one of them was left out', () => {
    const left = [co('S2', 3, 'smaller'), co('B1', 900, 'big'), co('B2', 100, 'big')];
    expect(orderByValue(left, limits)).toEqual({ smaller: ['S2'], big: ['B1', 'B2'], spare: [], moved: [] });
    // a place that started with no smaller company keeps none
    expect(orderByValue([co('B1', 900, 'big'), co('B2', 100, 'big')], limits)).toEqual({ smaller: [], big: ['B1', 'B2'], spare: [], moved: [] });
  });

  it('keeps the list\'s order between two companies of one value', () => {
    expect(orderByValue([co('S1', 5, 'smaller'), co('S2', 5, 'smaller'), co('B1', 9, 'big')], limits).smaller).toEqual(['S1', 'S2']);
  });
});
