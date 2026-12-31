// scripts/connections/checks.test.js
//
// Connections, first build: what code checks before a row lives (the page's section 5), and which results the model is
// shown (section 4, A2). Every text here is made up. Characters that cannot be typed safely are built from their numbers.

import { describe, it, expect, vi } from 'vitest';
import {
  DOES_MAX, DOES_SHARED_MAX, DOES_WORDS, EXTRACT_CHARS_MAX, LEFT_OUT_SITES, NO_WORDS, PLAIN_WORD_NAMES, SAY_ONLY_WORDS, TITLE_CHARS_MAX, checkCompany, checkConnection, companiesNamedInSay, cutWhole, dayOf, dropReasonOf, evenOut, evenShown,
  factFailsAgainstSource, factFailsOf, hostNamesOf, isOneSentence, longestSharedRun, monthsBefore, noWordsIn, orderByValue, piecesInHost, piecesOf, quoteStandsIn,
  realWordsOf, sayFailsOf, siteKindOf, siteKindOfLink, sourceFailsOf, standsInHost, standsWhole, usableResultsOf, whereStands, withoutControls,
} from './checks.mjs';
import { readList } from './list.mjs';

// The rows that read every name of the lists take a few seconds alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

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

  it('finds a word in a site\'s address only as a whole name of it, and never in its ending', () => {
    expect(standsInHost('Qualcomm', 'https://investor.qualcomm.com/a')).toBe(true);
    expect(standsInHost('Investor', 'https://investor.qualcomm.com/a')).toBe(true);
    expect(standsInHost('AP', 'https://apnews.com/a')).toBe(false);
    expect(standsInHost('GM', 'https://www.gm.com/a')).toBe(true);
    expect(standsInHost('Com', 'https://www.gm.com/a')).toBe(false);
    expect(standsInHost('Arm', 'https://www.farmprogress.com/a')).toBe(false);
    expect(standsInHost('Co', 'https://www.bbc.co.uk/a')).toBe(false);
    expect(standsInHost('BBC', 'https://www.bbc.co.uk/a')).toBe(true);
    // a hyphen in the address: each piece, and the part written without it
    expect([...hostNamesOf('https://www.utility-dive.example/a')].sort()).toEqual(['dive', 'utility', 'utilitydive']);
  });

  it('PLANTED (review C-5): a word that is only a part of a longer word of the address stands nowhere', () => {
    expect(standsInHost('Meta', 'https://mining-metals.example/a')).toBe(false);
    expect(standsInHost('Intel', 'https://tradeintelligence.example/a')).toBe(false);
    expect(standsInHost('Ford', 'https://oxford-example.example/a')).toBe(false);
    expect(standsInHost('Dynamics', 'https://www.datacenterdynamics.com/a')).toBe(false);
    const quote = 'Talen supplies power to the big data centers there';
    expect(sourceFailsOf('Meta', { title: 'Talen supplies power', url: 'https://mining-metals.example/a' })).toEqual(['source_word_nowhere:Meta']);
    expect(factFailsAgainstSource('Talen supplies power to Meta data centers.', { quote, title: 'Talen supplies power', url: 'https://mining-metals.example/a' }))
      .toEqual(['fact_name_not_in_source:Meta']);
  });

  it('finds a name of several words that the address writes together, and each word of it', () => {
    const url = 'https://www.datacenterdynamics.com/a';
    expect([...piecesInHost(['Data', 'Center', 'Dynamics'], url)]).toEqual([0, 1, 2]);
    expect([...piecesInHost(['Center', 'Dynamics'], url)]).toEqual([]);
    expect(sourceFailsOf('Data Center Dynamics', { title: 'A made-up title', url })).toEqual([]);
    expect(sourceFailsOf('The Register', { title: 'A made-up title', url: 'https://www.theregister.com/a' })).toEqual([]);
    expect(sourceFailsOf('Center Dynamics', { title: 'A made-up title', url })).toEqual(['source_word_nowhere:Center', 'source_word_nowhere:Dynamics']);
  });

  it('reads a name written with a small first letter or with a digit as a name (review C-3, C-4, C-11)', () => {
    const at = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen Q3 update', url: 'https://made-up-times.example/a' };
    for (const name of ['xAI', 'eBay', 'nVent', 'iPhone']) expect(factFailsAgainstSource(`Talen supplies power to ${name} data centers.`, at)).toEqual([`fact_name_not_in_source:${name}`]);
    // "3M" is not the 3 of "Q3"
    expect(factFailsAgainstSource('Talen supplies power to 3M data centers.', at)).toEqual(['fact_number_not_in_source:3M']);
    expect(factFailsAgainstSource('Talen supplies power in Q3.', at)).toEqual([]);
    expect(factFailsAgainstSource('Talen supplies power in Q4.', at)).toEqual(['fact_name_not_in_source:Q4']);
    expect(factFailsAgainstSource('Talen supplies 3 plants.', at)).toEqual(['fact_number_not_in_source:3']);
    // and where the source writes them, they stand
    const with3M = { quote: 'Talen supplies power to the 3M and xAI data centers', title: 'nVent and Talen', url: 'https://made-up-times.example/a' };
    expect(factFailsAgainstSource('Talen supplies power to 3M and xAI.', with3M)).toEqual([]);
    expect(sourceFailsOf('nVent', { title: 'nVent and Talen', url: 'https://made-up-times.example/a' })).toEqual([]);
    expect(sourceFailsOf('3M', { title: 'A made-up title', url: 'https://www.3m.com/a' })).toEqual([]);
    expect(sourceFailsOf('the press', { title: 'the press', url: 'https://made-up-times.example/a' })).toEqual(['source_has_no_name']);
  });

  it('PLANTED (review C-2): a number written as a word stands in the source too, whatever its size', () => {
    const at = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up-times.example/a' };
    expect(factFailsAgainstSource('Talen supplies Amazon data centers for twenty years.', at)).toEqual(['fact_number_not_in_source:twenty']);
    expect(factFailsAgainstSource('Talen supplies Amazon data centers for thirteen years.', at)).toEqual(['fact_number_not_in_source:thirteen']);
    expect(factFailsAgainstSource('Talen supplies one gigawatt to Amazon data centers.', at)).toEqual(['fact_number_not_in_source:one']);
    expect(factFailsAgainstSource('Talen supplies Amazon for twenty-five years.', at)).toEqual(['fact_number_not_in_source:twenty five']);
    const with25 = { ...at, quote: 'Talen supplies power to Amazon for 25 years, and 13 plants do so' };
    expect(factFailsAgainstSource('Talen supplies Amazon for twenty-five years.', with25)).toEqual([]);
    expect(factFailsAgainstSource('Talen supplies Amazon from thirteen plants.', with25)).toEqual([]);
    const withWords = { ...at, quote: 'Talen supplies power to Amazon for twenty-five years' };
    expect(factFailsAgainstSource('Talen supplies Amazon for 25 years.', withWords)).toEqual([]);
    expect(factFailsAgainstSource('Talen supplies Amazon for 26 years.', withWords)).toEqual(['fact_number_not_in_source:26']);
  });

  it('reads a number with letters right after it as the source writes it, or as its number and its letters apart', () => {
    const at = { quote: 'Talen supplies 20 MW of power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up-times.example/a' };
    expect(factFailsAgainstSource('Talen supplies 20MW to Amazon.', at)).toEqual([]);
    expect(factFailsAgainstSource('Talen supplies 30MW to Amazon.', at)).toEqual(['fact_number_not_in_source:30MW']);
    expect(factFailsAgainstSource('Talen supplies 20GW to Amazon.', at)).toEqual(['fact_name_not_in_source:20GW']);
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
    // or too many of them (lens X-15): the most the model is told, and one more
    const many = Array.from({ length: DOES_WORDS.max + 1 }, (_, i) => `w${'abcdefghij'[i % 10]}${'abcdefghij'[Math.floor(i / 10)]}`);
    const long = `Made Up Co makes ${many.join(' ')} for cars.`;
    expect(new Set(many).size).toBe(DOES_WORDS.max + 1);
    expect(checkCompany({ answer: { ...answer, words: many.join(' ') }, description: long }).fails).toEqual(['words_length']);
    expect(checkCompany({ answer: { ...answer, words: many.slice(1).join(' ') }, description: long }).outcome).toBe('belongs');
  });

  it(`refuses a line of more than ${DOES_MAX} letters, an empty one, and one with a word of advice`, () => {
    expect(checkCompany({ answer: { ...answer, does: 'Sensor chips for cars, trucks, vans and buses' }, description }).fails).toEqual(['does_too_long']);
    expect(checkCompany({ answer: { ...answer, does: ' ' }, description }).fails).toEqual(['does_missing']);
    expect(checkCompany({ answer: { ...answer, does: 'The best sensor chips' }, description }).fails).toEqual(['does_word:best']);
  });

  it('PLANTED (review C-1): refuses words that begin or end inside a word of the description', () => {
    const cannot = 'The company is unable to make sensor chips for cars.';
    expect(checkCompany({ answer: { ...answer, words: 'able to make sensor chips for cars' }, description: cannot }).fails).toEqual(['words_not_in_description']);
    expect(checkCompany({ answer: { ...answer, does: 'Chips for cars', words: 'is unable to make sensor chips for cars' }, description: cannot }).outcome).toBe('belongs');
  });

  it(`PLANTED (review M-2): refuses a line that is the vendor's own text, more than ${DOES_SHARED_MAX} words of it in a row`, () => {
    expect(longestSharedRun('Sensor chips for cars', description)).toBe(4);
    expect(longestSharedRun('Sells sample sensor chips for cars', description)).toBe(6);
    expect(longestSharedRun('SELLS sample, sensor-chips for cars', description)).toBe(6);
    expect(longestSharedRun('Makes parts', description)).toBe(0);
    expect(checkCompany({ answer: { ...answer, does: 'Sells sample sensor chips for cars' }, description }).fails).toEqual(['does_is_the_vendors_text']);
    expect(checkCompany({ answer: { ...answer, does: 'Sample sensor chips for cars' }, description }).fails).toEqual(['does_is_the_vendors_text']);
    // the page's own example, four words that the description happens to hold too, stays
    expect(checkCompany({ answer, description }).outcome).toBe('belongs');
  });
});

describe('mended after the first review: the quote, the words and the sites', () => {
  const page = (extract, title = 'A made-up title') => ({ title, extracts: [extract] });

  it.each([
    ['inside "unable"', 'Talen is unable to supply power to Amazon data centers.', 'able to supply power to Amazon data centers'],
    ['inside "discontinued"', 'Talen discontinued supplying power to Amazon data centers last year.', 'continued supplying power to Amazon data centers'],
    ['inside "200"', 'Talen supplies power to Amazon data centers for 200 days.', 'Talen supplies power to Amazon data centers for 20'],
    ['inside "4.4"', 'Talen sold 4.4 percent of its power to Amazon data centers.', 'Talen sold 4'],
    ['after "non-"', 'Talen signed a non-binding deal to supply Amazon data centers.', 'binding deal to supply Amazon data centers'],
    ['inside "1,200"', 'Talen supplies 1,200 megawatts to Amazon data centers.', '200 megawatts to Amazon data centers'],
    ['before "\'s"', 'Talen supplies power to Amazon\'s data centers.', 'Talen supplies power to Amazon'],
  ])('PLANTED (review C-1): a quote that begins or ends %s stands nowhere', (_what, extract, quote) => {
    expect(extract.includes(quote)).toBe(true); // letter for letter it is there: only the word's edge refuses it
    expect(quoteStandsIn(quote, page(extract))).toBe(null);
    expect(quoteStandsIn(quote, { title: extract, extracts: [] })).toBe(null);
  });

  it('finds a quote that begins and ends at whole words, wherever a mark stands beside it', () => {
    expect(standsWhole('Talen is unable to supply power.', 'unable to supply power')).toBe(true);
    expect(standsWhole('"Talen supplies power," it said.', 'Talen supplies power')).toBe(true);
    expect(standsWhole('(Talen supplies power)', 'Talen supplies power')).toBe(true);
    expect(standsWhole('It sold 4.4 percent of it.', 'sold 4.4 percent')).toBe(true);
    // the second place where the words stand counts when the first is inside a word
    expect(standsWhole('unable to supply, yet able to supply', 'able to supply')).toBe(true);
    expect(standsWhole('unable to supply', '')).toBe(false);
  });

  it('PLANTED: a quote that runs across a place where the extract was cut and joined stands nowhere', () => {
    const dots = String.fromCodePoint(0x2026);
    for (const cut of ['...', ' ... ', ' [...] ', dots, ` [${dots}] `, '....']) {
      const extract = `Talen supplies power to the grid${cut}Amazon data centers buy it under a long deal.`;
      expect(quoteStandsIn('supplies power to the grid Amazon data centers buy it', page(extract))).toBe(null);
      expect(quoteStandsIn(`supplies power to the grid${cut}Amazon data centers buy it`, page(extract))).toBe(null);
      expect(quoteStandsIn('Amazon data centers buy it under a long deal.', page(extract))).toEqual({ where: 'extract', extract: 0 });
      expect(quoteStandsIn('Talen supplies power to the grid', page(extract))).toEqual({ where: 'extract', extract: 0 });
    }
  });

  it('PLANTED (review C-6): marks that stand alone are no words of a quote', () => {
    expect(realWordsOf('- - - - -  Amazon')).toEqual(['Amazon']);
    const result = { n: 1, title: 'Talen Amazon supplies', url: 'https://made-up-times.example/a', day: '2026-05-06', extracts: ['Talen - - - - - Amazon'] };
    const pair = { id: 'a__b', first: 'a', second: 'b', rows: [{ place: 'a', group: 'needs', to: 'b' }] };
    const answer = { shown: true, item: 1, quote: '- - - - - Amazon', buys: 'first', fact: 'Talen supplies Amazon.', say: 'Made-up places use made-up things.', source: 'Made Up Times' };
    expect(checkConnection({ answer, results: [result], pair, names }).fails).toContain('quote_length');
  });

  it.each([
    'Chips run computers.They need a lot of power.',
    'Some say no. Data centers still buy chips.',
    'Chips run computers. They need power.',
    'Chips come from the U.S. and data centers buy them.',
  ])('PLANTED (review C-7): the sentence a player reads has one period, its last character: %s', (say) => {
    expect(sayFailsOf(say, names)).toContain('say_not_one_sentence');
  });

  it('reads the fact as one sentence by its words: a second sentence with its space left out is two, initials and a site\'s name are one', () => {
    expect(isOneSentence('Chips run computers.They need a lot of power.')).toBe(false);
    expect(isOneSentence('Some say no. Data centers still buy chips.')).toBe(false);
    expect(isOneSentence('Amazon.com buys power from Talen Energy Corp. in the U.S.')).toBe(true);
    expect(isOneSentence('The U.S.-based Talen sold 4.4 percent to Amazon.')).toBe(true);
    expect(isOneSentence('Data centers run on power.', { strict: true })).toBe(true);
    expect(isOneSentence('Data centers in the U.S. run on power.', { strict: true })).toBe(false);
  });

  it.each([
    ['Data centers reinvest in power plants.', 'invest'], ['Growers need water from plants.', 'grow'], ['Data centers shall run on power.', 'should'],
    ['Chip plants outgrow their power lines.', 'grow'], ['Unprofitable plants still sell power.', 'profit'], ['Power plants reprice their output.', 'price'],
    ['Plants restock their fuel.', 'stock'], ['Data centers regain their power.', 'gain'], ['Power use saw an upsurge.', 'surge'],
  ])('PLANTED (review C-9): a form made with a part in front, a maker\'s name or "shall" is refused: %s', (say, word) => {
    expect(noWordsIn(say)).toEqual([word]);
  });

  it('does not read another word as a form: "maybe", "dismay", "shareholders", "stockpiles", "surprise", "enterprise"', () => {
    for (const say of ['Data centers maybe run on power.', 'The news met dismay.', 'Shareholders pay for power plants.', 'Stockpiles of fuel feed nuclear plants.',
      'The surprise came from an enterprise.', 'The sun rose again.'.replace('rose', 'set')]) expect(noWordsIn(say)).toEqual([]);
  });

  it.each([
    ['a host with a dot at its end', 'https://reddit.com./r/a', 'site_forum'],
    ['a forum\'s short address', 'https://old.redd.it/a', 'site_forum'],
    ['a video site\'s other address', 'https://www.youtube-nocookie.com/a', 'site_video'],
    ['a social site under a country\'s ending', 'https://uk.pinterest.co.uk/a', 'site_social'],
    ['a forum marked in the link\'s path', 'https://made-up.example/forum/thread-1', 'site_forum'],
  ])('PLANTED (review C-10): drops a result from %s', (_what, url, why) => {
    const good = { title: 'A made-up title', url, publishedDate: '2026-05-06T00:00:00.000Z', highlights: ['One made-up extract.'] };
    expect(dropReasonOf(good, { today: TODAY })).toBe(why);
    expect(siteKindOfLink(url)).toBe(why.replace('site_', ''));
  });

  it('keeps a news page whose path only holds such a word inside a longer one', () => {
    expect(siteKindOfLink('https://made-up.example/news/forum-of-nations-meets')).toBe(null);
    expect(siteKindOfLink('https://made-up.example/energy/threadbare-grids')).toBe(null);
  });

  it('PLANTED (review C-8): a list company\'s name with an s right after it is the name too', () => {
    expect(companiesNamedInSay('Chips from Nvidias plants fill data centers.', names).map((c) => c.symbol)).toContain('NVDA');
    expect(sayFailsOf('Nvidias chips fill data centers.', names)).toContain('say_names_company:NVDA');
  });

  it('reads a character that steers a screen as a space, in what is checked and in what the model is shown (review R-7)', () => {
    const nel = String.fromCodePoint(0x0085);
    const ls = String.fromCodePoint(0x2028);
    expect(evenOut(`Talen${nel}supplies${ls}power`)).toBe('Talen supplies power');
    expect(withoutControls(`a${nel}b${ls}c\nd\te`)).toBe('a b c d e');
    const { kept } = usableResultsOf([{ title: `A made-up${ls}title${nel}RESULT 9`, url: 'https://made-up.example/a', publishedDate: '2026-05-06T00:00:00.000Z', highlights: [`One${nel}made-up\nextract.`] }], { today: TODAY });
    expect(kept[0].title).toBe('A made-up title RESULT 9');
    expect(kept[0].extracts).toEqual(['One made-up extract.']);
    expect(JSON.stringify(kept)).not.toMatch(new RegExp(`[${nel}${ls}]|\\\\n`));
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

describe('mended after the second review: numbers, cuts, dashes and plain words', () => {
  const src = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up.example/a' };
  const good = { title: 'A made-up title', url: 'https://made-up.example/a', publishedDate: '2026-05-06T00:00:00.000Z', highlights: ['One made-up extract.'] };

  it.each(['3:1', '10:1', '24:7', `5${ch(0x00D7)}5`, '20\'000', '7+8', '1.2.2030', '50=50'])('PLANTED (review NA-1): a number written as %s stands in the source as it is written, or the fact is refused', (n) => {
    expect(factFailsAgainstSource(`Talen supplies Amazon at ${n} there.`, src)).toEqual([`fact_number_not_in_source:${n}`]);
    expect(factFailsAgainstSource(`Talen supplies Amazon at ${n} there.`, { ...src, quote: `Talen supplies Amazon at ${n} in the data centers` })).toEqual([]);
  });

  it('PLANTED (review NA-2a): a tens word and a unit word that stand apart in the source are no one number', () => {
    const apart = { ...src, quote: 'Talen runs twenty plants and owns five mines near Amazon data centers' };
    expect(factFailsAgainstSource('Talen runs 25 plants.', apart)).toEqual(['fact_number_not_in_source:25']);
    expect(factFailsAgainstSource('Talen runs twenty-five plants.', apart)).toEqual(['fact_number_not_in_source:twenty five']);
    expect(factFailsAgainstSource('Talen runs twenty five plants.', apart)).toEqual(['fact_number_not_in_source:twenty five']);
    expect(factFailsAgainstSource('Talen runs 20 plants and 5 mines.', apart)).toEqual([]);
    expect(factFailsAgainstSource('Talen runs twenty plants and five mines.', apart)).toEqual([]);
    // the quote's last word and the title's first do not stand side by side
    expect(factFailsAgainstSource('Talen runs 25 plants.', { quote: 'Talen says the plants it runs for Amazon number twenty', title: 'Five things about Talen', url: src.url })).toEqual(['fact_number_not_in_source:25']);
    // in words too, where no other rule refuses it: digits against words are refused both ways since the fifth mends
    expect(factFailsAgainstSource('Talen runs twenty five plants.', { quote: 'Talen says the plants it runs for Amazon number twenty', title: 'Five things about Talen', url: src.url })).toEqual(['fact_number_not_in_source:twenty five']);
    expect(factFailsAgainstSource('Talen runs twenty five plants.', { quote: 'Talen says the plants it runs for Amazon number twenty', title: 'five things about Talen', url: src.url })).toEqual(['fact_number_not_in_source:twenty five']);
    // a mark between the two words ends the first number
    const marked = { ...src, quote: 'Talen runs twenty, five of them for Amazon data centers' };
    expect(factFailsAgainstSource('Talen runs 20 plants.', marked)).toEqual([]);
    expect(factFailsAgainstSource('Talen runs 25 plants.', marked)).toEqual(['fact_number_not_in_source:25']);
  });

  it('PLANTED (review NA-2c): "twenty-five" in the source is 25, and neither 20 nor 5', () => {
    const joined = { ...src, quote: 'Talen has supplied power to Amazon data centers for twenty-five years' };
    expect(factFailsAgainstSource('Talen supplied Amazon for twenty years.', joined)).toEqual(['fact_number_not_in_source:twenty']);
    expect(factFailsAgainstSource('Talen supplied Amazon for 20 years.', joined)).toEqual(['fact_number_not_in_source:20']);
    expect(factFailsAgainstSource('Talen supplied Amazon for five years.', joined)).toEqual(['fact_number_not_in_source:five']);
    expect(factFailsAgainstSource('Talen supplied Amazon for 5 years.', joined)).toEqual(['fact_number_not_in_source:5']);
    expect(factFailsAgainstSource('Talen supplied Amazon for 25 years.', joined)).toEqual([]);
    // written with a space, the two words are read together as their own words, and are no 25 (review PA-1)
    expect(factFailsAgainstSource('Talen supplied Amazon for twenty five years.', joined)).toEqual(['fact_number_not_in_source:twenty five']);
    expect(factFailsAgainstSource('Talen supplied Amazon for twenty-five years.', joined)).toEqual([]);
    // and the other way round: digits in the source, words in the fact
    const digits = { ...src, quote: 'Talen has supplied power to Amazon data centers for 25 years' };
    expect(factFailsAgainstSource('Talen supplied Amazon for twenty-five years.', digits)).toEqual([]);
    expect(factFailsAgainstSource('Talen supplied Amazon for twenty years.', digits)).toEqual(['fact_number_not_in_source:twenty']);
    // a number below twenty is one word, as before
    expect(factFailsAgainstSource('Talen supplied Amazon for twelve years.', { ...src, quote: 'Talen supplied power to Amazon data centers for 12 years' })).toEqual([]);
    expect(factFailsAgainstSource('Talen supplied Amazon for 12 years.', { ...src, quote: 'Talen supplied power to Amazon data centers for twelve years' })).toEqual([]);
    expect(factFailsAgainstSource('Talen supplied Amazon for 13 years.', { ...src, quote: 'Talen supplied power to Amazon data centers for twelve years' })).toEqual(['fact_number_not_in_source:13']);
  });

  it('PLANTED (review NA-3): an extract that is too long is cut at a whole word, never inside a number', () => {
    const lead = 'Talen supplies power to Amazon data centers for ';
    // the 1,200th character is the "20" of "200": cut there, the extract would read "for 20"
    const extract = `${'a'.repeat(EXTRACT_CHARS_MAX - lead.length - 3)} ${lead}200 days and more`;
    expect(extract.slice(0, EXTRACT_CHARS_MAX).endsWith('data centers for 20')).toBe(true);
    const { kept } = usableResultsOf([{ ...good, highlights: [extract] }], { today: TODAY });
    expect(kept[0].extracts[0].endsWith('data centers for')).toBe(true);
    expect(quoteStandsIn('Talen supplies power to Amazon data centers for 20', kept[0])).toBe(null);
    expect(quoteStandsIn('Talen supplies power to Amazon data centers for', kept[0])).toEqual({ where: 'extract', extract: 0 });
    // the same extract uncut holds the whole number, and the short quote stands nowhere in it either
    expect(quoteStandsIn('Talen supplies power to Amazon data centers for 20', { title: '', extracts: [extract] })).toBe(null);
  });

  it('cuts a text at a whole word, and a title the same way', () => {
    expect(cutWhole('one two three', 7)).toBe('one two');
    expect(cutWhole('one two three', 6)).toBe('one');
    expect(cutWhole('one two three', 8)).toBe('one two');
    expect(cutWhole('one two', 50)).toBe('one two');
    expect(cutWhole('abcdefgh', 4)).toBe('');
    expect(cutWhole(null, 4)).toBe('');
    const title = `${'made up words '.repeat(30)}`.trim();
    const { kept } = usableResultsOf([{ ...good, title }], { today: TODAY });
    expect(kept[0].title.length).toBeLessThanOrEqual(TITLE_CHARS_MAX);
    expect(title.startsWith(`${kept[0].title} `)).toBe(true);
    // a result whose only text is one unbroken run longer than a title may be has no text left
    expect(dropReasonOf({ ...good, title: 'x'.repeat(TITLE_CHARS_MAX + 100), highlights: [] }, { today: TODAY })).toBe('no_text');
    expect(dropReasonOf({ ...good, title: 'x'.repeat(TITLE_CHARS_MAX), highlights: [] }, { today: TODAY })).toBe(null);
  });

  it.each([0x2014, 0x2015])('PLANTED (review NA-4): the long dash U+%s ends a word, so a quote may begin or end beside it', (code) => {
    const result = { title: '', extracts: [`Talen supplies power to Amazon data centers${ch(code)}the largest such deal yet${ch(code)}it said.`] };
    expect(quoteStandsIn('Talen supplies power to Amazon data centers', result)).toEqual({ where: 'extract', extract: 0 });
    expect(quoteStandsIn('the largest such deal yet', result)).toEqual({ where: 'extract', extract: 0 });
    // across the dash too, written with the long dash or with a hyphen: every dash is compared as "-"
    expect(quoteStandsIn(`Amazon data centers${ch(code)}the largest such deal yet`, result)).toEqual({ where: 'extract', extract: 0 });
    expect(quoteStandsIn('Amazon data centers-the largest such deal yet', result)).toEqual({ where: 'extract', extract: 0 });
    // and the words of a description that put a company in its place
    const description = `Sample Corp makes pumps for water plants${ch(code)}and valves.`;
    expect(checkCompany({ answer: { belongs: true, does: 'Made-up pumps', words: 'makes pumps for water plants' }, description }).outcome).toBe('belongs');
  });

  it.each([0x002D, 0x2010, 0x2011, 0x2012, 0x2013])('a hyphen or a short dash U+%s still joins: no quote begins or ends inside "non-binding" or "10-20"', (code) => {
    const result = { title: '', extracts: [`Talen signed a non${ch(code)}binding deal with Amazon for 10${ch(code)}20 years of power.`] };
    expect(quoteStandsIn('binding deal with Amazon for 10', result)).toBe(null);
    expect(quoteStandsIn('binding deal with Amazon', result)).toBe(null);
    expect(quoteStandsIn('Talen signed a non', result)).toBe(null);
    expect(quoteStandsIn('deal with Amazon for 10', result)).toBe(null);
    expect(quoteStandsIn('Talen signed a non-binding deal with Amazon', result)).toEqual({ where: 'extract', extract: 0 });
    expect(checkCompany({ answer: { belongs: true, does: 'Made-up pumps', words: 'makes pumps for water' }, description: `Sample Corp makes pumps for water${ch(code)}cooled plants.` }).fails).toEqual(['words_not_in_description']);
  });

  it('PLANTED (review NA-5): a title that was cut short may be quoted with its dots, and a cut inside a quote still stands nowhere', () => {
    const result = { title: 'Talen signs deal to supply Amazon with...', extracts: ['Talen supplies power to Amazon data centers... More than that was not said.'] };
    expect(quoteStandsIn('Talen signs deal to supply Amazon with...', result)).toEqual({ where: 'title', extract: null });
    expect(quoteStandsIn(`Talen signs deal to supply Amazon with${ch(0x2026)}`, result)).toEqual({ where: 'title', extract: null });
    expect(quoteStandsIn('Talen signs deal to supply Amazon with [...]', result)).toEqual({ where: 'title', extract: null });
    expect(quoteStandsIn('Talen supplies power to Amazon data centers...', result)).toEqual({ where: 'extract', extract: 0 });
    expect(quoteStandsIn('... Talen supplies power to Amazon data centers', result)).toEqual({ where: 'extract', extract: 0 });
    expect(quoteStandsIn('Amazon data centers... More than that', result)).toBe(null);
    expect(quoteStandsIn('...', result)).toBe(null);
    expect(quoteStandsIn(`${ch(0x2026)} ...`, result)).toBe(null);
    // through every check: the row keeps the quote as it was written
    const pair = { first: 'data-centers', second: 'power-plants', rows: [{ place: 'data-centers', group: 'needs', to: 'power-plants' }] };
    const kept = [{ n: 1, title: 'Talen signs deal to supply Amazon data centers with...', url: 'https://made-up.example/a', host: 'made-up.example', day: '2026-05-06', extracts: [] }];
    const answer = { shown: true, item: 1, quote: 'Talen signs deal to supply Amazon data centers with...', buys: 'first', fact: 'Talen signs a deal to supply Amazon data centers.', say: 'Data centers run on power, day and night.', source: 'Talen' };
    const verdict = checkConnection({ answer, results: kept, pair, names });
    expect(verdict.fails).toEqual([]);
    expect(verdict.row).toMatchObject({ quote: 'Talen signs deal to supply Amazon data centers with...', where: 'title' });
  });

  it.each(['Towers carry phone signals to homes.', 'Carriers sell phone plans to homes.', 'Boxes hold parts for the factory.', 'Arms of robots lift heavy parts.'])('PLANTED (review NA-7): the plural of a plain word begins a sentence and is no company: %s', (say) => {
    expect(companiesNamedInSay(say, names)).toEqual([]);
    expect(sayFailsOf(say, names)).toEqual([]);
  });

  it('still reads the name itself at a sentence\'s start, its possessive, another name\'s plural, and the plural anywhere else', () => {
    expect(PLAIN_WORD_NAMES).toEqual(['Tower', 'Carrier', 'Box', 'Arm']);
    // three of the four are short names of the list of today; the fourth left the list on 31 Dec 2026, and the rule
    // stays for it (the wide list of company names still holds it, so its name is read all the same)
    for (const name of PLAIN_WORD_NAMES.filter((n) => n !== 'Arm')) expect(Object.values(names)).toContain(name);
    expect(Object.values(names)).not.toContain('Arm');
    const named = (say) => companiesNamedInSay(say, names).map((c) => c.symbol);
    expect(named('Tower owners rent space on masts.')).toEqual(['TSEM']);
    expect(named('Tower\'s chips go into cars.')).toEqual(['TSEM']);
    expect(named('Arm designs go into phones.')).toEqual(['ARM']);
    expect(named('Nvidias chips fill data centers.')).toContain('NVDA');
    expect(named('Fords are built in large plants.')).toEqual(['F']);
    expect(named('Phone signals travel between Towers and homes.')).toEqual(['TSEM']);
    expect(named('Phone plans are sold by Carriers and shops.')).toEqual(['CARR']);
  });
});

describe('the price vendor\'s own site', () => {
  it('PLANTED (review M-1): is never a source, whatever page of it a search finds', () => {
    const result = { title: 'A made-up title', publishedDate: '2026-05-06T00:00:00.000Z', highlights: ['One made-up extract.'] };
    for (const url of ['https://eodhd.com/financial-summary/TLN.US', 'https://www.eodhd.com/a', 'https://news.eodhd.com/a']) {
      expect(dropReasonOf({ ...result, url }, { today: TODAY }), url).toBe('site_price_vendor');
      expect(siteKindOfLink(url), url).toBe('price_vendor');
    }
    expect(siteKindOf('eodhd.com')).toBe('price_vendor');
    expect(LEFT_OUT_SITES).toContain('eodhd.com');
    // the control: a site whose name only ends the same way is a source like any other
    expect(dropReasonOf({ ...result, url: 'https://noteodhd.com/a' }, { today: TODAY })).toBe(null);
    const { kept, dropped } = usableResultsOf([{ ...result, url: 'https://eodhd.com/a' }, { ...result, url: 'https://made-up.example/a' }], { today: TODAY });
    expect(kept.map((r) => r.host)).toEqual(['made-up.example']);
    expect(dropped).toEqual([{ host: 'eodhd.com', why: 'site_price_vendor' }]);
  });
});

describe('mended after the third review: numbers told in words, and a text kept with its long dashes', () => {
  const src = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up.example/a' };
  const fails = (fact, quote) => factFailsAgainstSource(fact, { ...src, quote });

  it.each([
    ['a bracket', 'Talen runs twenty (five of them new) plants for Amazon data centers'],
    ['a hyphen with spaces around it', 'Talen runs twenty - five of them new - plants for Amazon data centers'],
    ['a long dash', `Talen runs twenty${ch(0x2014)}five of them new${ch(0x2014)}plants for Amazon data centers`],
    ['a slash', 'Talen runs twenty/five plants for Amazon data centers'],
    ['a mark that stands alone', 'Talen runs twenty & five plants for Amazon data centers'],
    ['a cut mark', 'Talen runs twenty ... five plants for Amazon data centers'],
    ['a comma', 'Talen runs twenty, five of them new, plants for Amazon data centers'],
  ])('PLANTED (review PA-1): a tens word and a unit word with %s between them are two numbers, never one', (_, quote) => {
    expect(fails('Talen runs 25 plants.', quote)).toEqual(['fact_number_not_in_source:25']);
    expect(fails('Talen runs twenty-five plants.', quote)).toEqual(['fact_number_not_in_source:twenty five']);
    expect(fails('Talen runs 20 plants.', quote)).toEqual([]);
    expect(fails('Talen runs 5 plants.', quote)).toEqual([]);
  });

  it('PLANTED (review PA-1): number words side by side with only a space between them lend no number: they are read together, as their own words', () => {
    const quotes = [
      'Talen signed twenty five-year deals to supply Amazon data centers',
      'Talen signed twenty five year deals to supply Amazon data centers',
      'Talen signed twenty one-year deals to supply Amazon data centers',
    ];
    for (const quote of quotes) {
      for (const n of ['25', '21', '20', '5', '1']) expect(fails(`Talen signed ${n} deals.`, quote), `${n} in ${quote}`).toEqual([`fact_number_not_in_source:${n}`]);
    }
    // the same words on both sides stand
    expect(fails('Talen signed twenty five-year deals.', quotes[0])).toEqual([]);
    expect(fails('Talen signed twenty-five deals.', quotes[0])).toEqual(['fact_number_not_in_source:twenty five']);
    // with a hyphen between them the two are one number, as before
    expect(fails('Talen signed 25 deals.', 'Talen signed twenty-five deals to supply Amazon data centers')).toEqual([]);
    expect(fails('Talen signed a 25-year deal.', 'Talen signed a twenty-five-year deal to supply Amazon data centers')).toEqual([]);
    expect(fails('Talen signed 20 deals.', 'Talen signed twenty-five deals to supply Amazon data centers')).toEqual(['fact_number_not_in_source:20']);
    expect(fails('Talen signed 5 deals.', 'Talen signed twenty-five deals to supply Amazon data centers')).toEqual(['fact_number_not_in_source:5']);
  });

  it('PLANTED (review PA-2): a place in a row lends no count: "twenty-first" and "21st" are no 20 and no 21', () => {
    const quotes = [
      'Talen supplies Amazon data centers in the twenty-first century',
      'Talen opened a twenty-fifth plant for Amazon data centers',
      'Talen supplies Amazon data centers in the twenty first century',
    ];
    for (const quote of quotes) {
      for (const fact of ['Talen runs 20 plants.', 'Talen runs twenty plants.', 'Talen runs 21 plants.', 'Talen runs 25 plants.', 'Talen runs 1 plant.', 'Talen runs 5 plants.']) {
        expect(fails(fact, quote), `${fact} in ${quote}`).not.toEqual([]);
      }
    }
    // the same place in a row on both sides stands, and another does not
    expect(fails('Talen opened a twenty-fifth plant.', quotes[1])).toEqual([]);
    expect(fails('Talen opened a twenty-fourth plant.', quotes[1])).toEqual(['fact_number_not_in_source:twenty fourth']);
    // in digits too: the 21 of "21st" is no number of the source's, and "21st" stands only as that piece
    const digits = 'Talen opened its 21st plant for Amazon data centers';
    expect(fails('Talen runs 21 plants.', digits)).toEqual(['fact_number_not_in_source:21']);
    expect(fails('Talen opened its 21st plant.', digits)).toEqual([]);
    expect(fails('Talen opened its 21st plant.', 'Talen opened 21 plants on Main St for Amazon data centers')).toEqual(['fact_number_not_in_source:21st']);
    for (const end of ['1st', '2nd', '3rd', '4th', '20TH', '121st']) {
      const n = String(parseInt(end, 10));
      expect(fails(`Talen runs ${n} plants.`, `Talen opened its ${end} plant for Amazon data centers`), end).toEqual([`fact_number_not_in_source:${n}`]);
    }
    expect(fails('Talen runs 12 plants.', 'Talen opened its 121st plant for Amazon data centers')).toEqual(['fact_number_not_in_source:12']);
    // a number with other letters after it lends its number, as before
    expect(fails('Talen supplies 20 units.', 'Talen supplies 20MW to the Amazon data centers')).toEqual([]);
    expect(fails('Talen supplies 20MW.', 'Talen supplies 20 MW to the Amazon data centers')).toEqual([]);
  });

  it('PLANTED (review PA-3): "one hundred twenty-five" lends neither 25 nor 1, and "hundred" by itself is still a word of size', () => {
    const quote = 'Talen supplies power from one hundred twenty-five plants to Amazon data centers';
    for (const n of ['25', '1', '100', '20', '5', '125']) expect(fails(`Talen runs ${n} plants.`, quote), n).toEqual([`fact_number_not_in_source:${n}`]);
    expect(fails('Talen runs one hundred twenty-five plants.', quote)).toEqual([]);
    expect(fails('Talen runs one hundred plants.', quote)).toEqual(['fact_number_not_in_source:one hundred']);
    expect(fails('Talen runs twenty-five plants.', quote)).toEqual(['fact_number_not_in_source:twenty five']);
    const others = [
      'Talen supplies power from one hundred and twenty-five plants to Amazon',
      'Talen supplies power from two thousand five hundred plants to Amazon',
      'Talen supplies power from twelve hundred plants to Amazon',
    ];
    for (const other of others) {
      for (const n of ['1', '2', '5', '12', '25', '100', '500']) expect(fails(`Talen runs ${n} plants.`, other), `${n} in ${other}`).toEqual([`fact_number_not_in_source:${n}`]);
    }
    expect(fails('Talen runs one hundred and twenty-five plants.', others[0])).toEqual([]);
    // a comma parts them: "one hundred, and twenty-five of them" is "one hundred", and then 25
    expect(fails('Talen runs 25 plants.', 'Talen runs one hundred, and twenty-five of them supply Amazon data centers')).toEqual([]);
    // "hundred" with no number word beside it is a word of size, as before; so is "million" after a number word
    expect(fails('Talen runs a hundred plants.', src.quote)).toEqual(['fact_number_not_in_source:hundred']);
    expect(fails('Talen runs a hundred plants.', 'Talen runs a hundred plants for Amazon data centers')).toEqual([]);
    expect(fails('Talen supplies five million homes.', 'Talen supplies five million homes near Amazon data centers')).toEqual([]);
    expect(fails('Talen supplies five million homes.', 'Talen supplies five homes near Amazon data centers')).toEqual(['fact_number_not_in_source:million']);
  });

  it('the pieces of a text are what they were: split at spaces, hyphens, slashes and long dashes, the marks and a possessive taken off', () => {
    expect(piecesOf(`Talen's 20-year deal (signed 2026) and/or more${ch(0x2014)}"much" more, U.S. - wide.`)).toEqual(['Talen', '20', 'year', 'deal', 'signed', '2026', 'and', 'or', 'more', 'much', 'more', 'U.S', 'wide']);
    expect(piecesOf('')).toEqual([]);
    expect(piecesOf(' ... ')).toEqual([]);
  });

  it('PLANTED (review PC-1): a text kept to be looked into again keeps each long dash a long dash, place for place', () => {
    const dash = ch(0x2014);
    const text = `  Talen  may yet fall through${dash}Made Up Co buys sample parts${ch(0x2015)}if "regulators" agree${ch(0x2013)}or not. `;
    const shown = evenShown(text);
    expect(shown).toBe(`Talen may yet fall through${dash}Made Up Co buys sample parts${dash}if "regulators" agree-or not.`);
    expect(shown).toHaveLength(evenOut(text).length);
    expect(evenOut(shown)).toBe(evenOut(text));
    expect(evenShown(shown)).toBe(shown);
    // the quote stands beside the long dash in the kept text as it did in the page's, and not once the dash is a hyphen
    expect(whereStands(text, 'Made Up Co buys sample parts')).toBeGreaterThan(0);
    expect(whereStands(shown, 'Made Up Co buys sample parts')).toBe(whereStands(text, 'Made Up Co buys sample parts'));
    expect(whereStands(evenOut(text), 'Made Up Co buys sample parts')).toBe(-1);
    // a two-em dash of the page's own is no long dash of ours, and stays what it was
    expect(evenShown(`a${ch(0x2E3A)}b`)).toBe(`a${ch(0x2E3A)}b`);
    expect(evenShown(null)).toBe('');
  });
});

describe('mended after the fourth review: a place in a row told in words, a text evened twice, a row kept as it was checked', () => {
  const src = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up.example/a' };
  const fails = (fact, quote) => factFailsAgainstSource(fact, { ...src, quote });

  it.each([
    ['the one hundred and first plant', 'one hundred'],
    ['the one hundred first plant', 'one hundred'],
    ['the five hundred twelfth plant', 'five hundred'],
    ['the two thousand and first plant', 'two thousand'],
    ['the one hundred twenty-first plant', 'one hundred twenty'],
    ['the two hundred and fiftieth plant', 'two hundred'],
  ])('PLANTED (review QA-1): "%s" is a place in a row, and lends no count of %s', (told, count) => {
    const quote = `Talen supplies Amazon data centers from ${told} under a deal`;
    expect(fails(`Talen runs ${count} plants.`, quote)).toEqual([`fact_number_not_in_source:${count}`]);
    // the same words in the fact stand
    expect(fails(`Talen runs ${told}.`, quote)).toEqual([]);
  });

  it('PLANTED (review QA-1): "one hundredth" is no 1 and "two thousandths" no 2; a count before any other word is still a count', () => {
    const hundredth = 'Talen supplies Amazon data centers from its one hundredth plant';
    expect(fails('Talen runs one plant.', hundredth)).toEqual(['fact_number_not_in_source:one']);
    expect(fails('Talen runs 1 plant.', hundredth)).toEqual(['fact_number_not_in_source:1']);
    expect(fails('Talen runs its one hundredth plant.', hundredth)).toEqual([]);
    expect(fails('Talen holds 2 plants.', 'Talen supplies Amazon data centers with two thousandths of its power')).toEqual(['fact_number_not_in_source:2']);
    // "third" after a count with no "hundred" before it is left alone: "two third-party deals" are 2 deals
    expect(fails('Talen signed 2 deals.', 'Talen signed two third-party deals to supply Amazon data centers')).toEqual([]);
    expect(fails('Talen runs one plant.', 'Talen supplies Amazon data centers from one plant')).toEqual([]);
  });

  it('PLANTED (review QA-4): an "and" joins two number words only after "hundred" or "thousand": "five and twenty" are 5 and 20', () => {
    const quote = 'Talen supplies between five and twenty Amazon data centers';
    expect(fails('Talen supplies 5 data centers.', quote)).toEqual([]);
    expect(fails('Talen supplies 20 data centers.', quote)).toEqual([]);
    expect(fails('Talen supplies 25 data centers.', quote)).toEqual(['fact_number_not_in_source:25']);
    expect(fails('Talen supplies twenty-five data centers.', quote)).toEqual(['fact_number_not_in_source:twenty five']);
    // after "hundred" it joins, as before
    expect(fails('Talen supplies 5 data centers.', 'Talen supplies one hundred and five Amazon data centers')).toEqual(['fact_number_not_in_source:5']);
  });

  it('PLANTED (review QB-4): evening a text a second time changes nothing more, whatever stands in it', () => {
    const alphabet = ['a', 'e', 'Z', '5', ' ', '  ', '-', '.', ',', '\'', '"', '\n', '\t', ch(0x00A0), ch(0x00AD), ch(0x200B), ch(0x200D), ch(0xFEFF), ch(0x0301), ch(0x0308), ch(0x0327),
      ch(0x2014), ch(0x2015), ch(0x2013), ch(0x2212), ch(0x2E3A), ch(0x2019), ch(0x201C), ch(0x00B4), ch(0x2026), ch(0x0001), ch(0x2028), ch(0x1F600), ch(0x1100), ch(0x1161), ch(0x212B)];
    let seed = 20261230;
    const next = () => { seed = (seed * 48271) % 2147483647; return seed; };
    const codesOf = (text) => [...text].map((c) => c.codePointAt(0).toString(16)).join(' ');
    const twice = [];
    for (let n = 0; n < 20000 && twice.length < 3; n += 1) {
      const text = Array.from({ length: 1 + (next() % 9) }, () => alphabet[next() % alphabet.length]).join('');
      const once = evenOut(text);
      const shown = evenShown(text);
      if (evenOut(once) !== once || evenShown(shown) !== shown || evenOut(shown) !== once || shown.length !== once.length) twice.push(codesOf(text));
    }
    expect(twice).toEqual([]);
    // the case the review found: a letter, a character that cannot be seen, and the letter's accent
    const odd = `cafe${ch(0x200B, 0x0301)}`;
    expect(evenOut(odd)).toBe(`caf${ch(0x00E9)}`);
    expect(evenOut(evenOut(odd))).toBe(evenOut(odd));
  });

  it('PLANTED (review QB-3): a row keeps its texts as they were checked: each long dash stays one, and the kept row reads the same again', () => {
    const dash = ch(0x2014);
    const pair = { id: 'power-plants__data-centers', first: 'power-plants', second: 'data-centers', rows: [
      { place: 'power-plants', group: 'boughtBy', to: 'data-centers' },
      { place: 'data-centers', group: 'needs', to: 'power-plants' },
    ] };
    const results = [{ n: 1, title: `A made-up deal${dash}Sample Times`, url: 'https://www.sampletimes.example/news/1', host: 'sampletimes.example', day: '2026-05-06',
      extracts: [`Made Up Co sells power from twenty${dash}five of them new${dash}plants to Sample Corp data centers, it said.`] }];
    const answer = { shown: true, item: 1, quote: `Made Up Co sells power from twenty${dash}five of them new${dash}plants to Sample Corp data centers`, buys: 'second',
      fact: `Made Up Co sells Sample Corp power from 5 new plants${dash}20 in all.`, say: `Data centers run on power${dash}day and night.`, source: 'Sample Times' };
    const out = checkConnection({ answer, results, pair, names });
    expect(out.fails).toEqual([]);
    expect(out.row).toMatchObject({ quote: answer.quote, fact: answer.fact, say: answer.say, title: results[0].title, source: 'Sample Times' });
    // read again from the kept row, as the record reads it: the same verdicts
    const again = { quote: out.row.quote, title: out.row.title, url: out.row.url };
    expect(factFailsAgainstSource(out.row.fact, again)).toEqual([]);
    expect(sourceFailsOf(out.row.source, again)).toEqual([]);
    expect(sayFailsOf(out.row.say, names)).toEqual([]);
    // kept with each long dash a hyphen, the two number words would be the one number 25, and the fact's 5 and 20 would stand nowhere
    expect(factFailsAgainstSource(evenOut(answer.fact), { ...again, quote: evenOut(answer.quote) })).toEqual(['fact_number_not_in_source:5', 'fact_number_not_in_source:20']);
    // the other long dash, U+2015, is kept as the long dash a reader is shown
    expect(checkConnection({ answer: { ...answer, say: `Data centers run on power${ch(0x2015)}day and night.` }, results, pair, names }).row.say).toBe(answer.say);
    // a source's name keeps its long dash too
    expect(checkConnection({ answer: { ...answer, source: `Sample${dash}Times` }, results, pair, names }).row.source).toBe(`Sample${dash}Times`);
    // a company's line is kept the same way
    const company = checkCompany({ answer: { belongs: true, does: `Sensor chips${dash}for cars`, words: 'makes sensor chips for cars' }, description: 'Made Up Co makes sensor chips for cars and for made-up trucks.' });
    expect(company).toMatchObject({ outcome: 'belongs', does: `Sensor chips${dash}for cars` });
  });
});

describe('mended after the fifth review: a long dash ends a word where words are counted, and a number stands as the source writes it', () => {
  const dash = ch(0x2014);
  const src = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up.example/a' };
  const fails = (fact, quote) => factFailsAgainstSource(fact, { ...src, quote });

  it('PLANTED (reviews RB-3, RA-4): words with a long dash between them are counted one by one, in a sentence and in a fact', () => {
    // fifteen words, two of the gaps a long dash: over the sentence's thirteen
    expect(sayFailsOf(`Data centers run on power${dash}day and night, and plants make it for them${dash}there.`, names)).toEqual(['say_too_long']);
    // thirteen words stay thirteen, with the long dash written close or with spaces around it
    expect(sayFailsOf(`Data centers run on power${dash}day and night, and plants make it there.`, names)).toEqual([]);
    expect(sayFailsOf(`Data centers run on power ${dash} day and night, and plants make it there.`, names)).toEqual([]);
    // a fact: eighteen words chained are over its fourteen, and fourteen with long dashes between them are fourteen
    expect(factFailsOf(`Talen sells Amazon power${dash}day and night${dash}from plants it runs near them${dash}and from more of them.`)).toEqual(['fact_too_long']);
    expect(factFailsOf(`Talen sells Amazon power ${dash} day and night ${dash} from plants it runs near them there.`)).toEqual([]);
    expect(factFailsOf(`Talen sells Amazon power${dash}day and night${dash}from plants it runs near them there.`)).toEqual([]);
    // a hyphen joins, as before: "ten-year" is one word
    expect(sayFailsOf('Data centers sign ten-year deals for power, day and night, with the plants.', names)).toEqual([]);
  });

  it('PLANTED (reviews RB-3, RA-4): a quote\'s six to thirty words are counted the same way', () => {
    const pair = { id: 'power-plants__data-centers', first: 'power-plants', second: 'data-centers', rows: [
      { place: 'power-plants', group: 'boughtBy', to: 'data-centers' },
      { place: 'data-centers', group: 'needs', to: 'power-plants' },
    ] };
    const check = (quote) => {
      const results = [{ n: 1, title: 'A made-up deal | Sample Times', url: 'https://www.sampletimes.example/news/1', host: 'sampletimes.example', day: '2026-05-06', extracts: [`${quote} for its data centers, it said.`] }];
      const answer = { shown: true, item: 1, quote, buys: 'second', fact: 'Made Up Co sells power to Sample Corp.', say: 'Data centers run on power, day and night.', source: 'Sample Times' };
      return checkConnection({ answer, results, pair, names }).fails;
    };
    // six words, two of them with a long dash between: six
    expect(check(`Made Up Co sells Sample Corp${dash}power`)).toEqual([]);
    expect(check(`Made Up Co${dash}sells Sample${dash}Corp`)).toEqual([]);
    // five are five
    expect(check(`Made Up Co${dash}Sample Corp`)).toEqual(['quote_length']);
    // forty words, chained in pairs, are over thirty
    const chained = Array.from({ length: 17 }, () => `power${dash}lines`).join(' ');
    expect(check(`Made Up Co sells Sample Corp ${chained}`)).toEqual(['quote_length']);
    // thirty are thirty
    const thirty = Array.from({ length: 12 }, () => `power${dash}lines`).join(' ');
    expect(check(`Made Up Co sells Sample Corp ${thirty}`)).toEqual([]);
  });

  it('PLANTED (the refuter of RB-3): a period, a long dash and a new sentence are two sentences', () => {
    expect(isOneSentence(`Talen sells Amazon power.${dash}Amazon pays for it.`)).toBe(false);
    expect(factFailsOf(`Talen sells Amazon power.${dash}Amazon pays for it.`)).toEqual(['fact_not_one_sentence']);
    expect(isOneSentence(`Talen sells Amazon power. ${dash} Amazon pays for it.`)).toBe(false);
    // after one letter only the long dash tells the two sentences apart (with a hyphen it is a stated limit)
    expect(isOneSentence(`Talen sells Amazon plan A.${dash}Amazon pays for it.`)).toBe(false);
    expect(isOneSentence('Talen sells Amazon plan A.-Amazon pays for it.')).toBe(true);
    // a long dash inside one sentence, and a short form before one, end nothing
    expect(isOneSentence(`Talen sells Amazon power${dash}day and night.`)).toBe(true);
    expect(isOneSentence(`Talen Inc.${dash}a power firm${dash}sells Amazon power.`)).toBe(true);
    expect(isOneSentence(`The U.S.${dash}based Talen sells Amazon power.`)).toBe(true);
  });

  it('PLANTED (review RA-1): "five millionth" is a place in a row, in words and in digits, and lends no 5', () => {
    const fifth = 'Talen ships its five millionth Amazon chip under a deal';
    expect(fails('Talen ships 5 Amazon chips.', fifth)).toEqual(['fact_number_not_in_source:5']);
    expect(fails('Talen ships five Amazon chips.', fifth)).toEqual(['fact_number_not_in_source:five']);
    expect(fails('Talen ships its five millionth Amazon chip.', fifth)).toEqual([]);
    expect(fails('Talen supplies one hundred Amazon plants.', 'Talen ships the one hundred millionth Amazon chip under a deal')).toEqual(['fact_number_not_in_source:one hundred']);
    expect(fails('Talen supplies one hundred Amazon plants.', 'Talen ships the one hundred-millionth Amazon chip under a deal')).toEqual(['fact_number_not_in_source:one hundred']);
    expect(fails('Talen ships 1 Amazon chip.', 'Talen ships one billionth of the Amazon chips under a deal')).toEqual(['fact_number_not_in_source:1']);
    expect(fails('Talen ships 2 Amazon chips.', 'Talen ships two trillionths of the Amazon chips under a deal')).toEqual(['fact_number_not_in_source:2']);
    // in digits
    const digits = 'Talen ships its 5 millionth Amazon chip under a deal';
    expect(fails('Talen ships 5 Amazon chips.', digits)).toEqual(['fact_number_not_in_source:5 without millionth']);
    expect(fails('Talen ships its 5 millionth Amazon chip.', digits)).toEqual([]);
  });

  it('PLANTED (review RA-2): a word for a place in a row or a share must stand in the source, with or without a number before it', () => {
    for (const word of ['hundredth', 'thousandth', 'millionth', 'tenth', 'fifth', 'twentieth', 'first', 'second']) {
      expect(fails(`Talen holds a ${word} of Amazon.`, src.quote), word).toEqual([`fact_number_not_in_source:${word}`]);
      expect(fails(`Talen runs its ${word} Amazon plant.`, src.quote), word).toEqual([`fact_number_not_in_source:${word}`]);
      expect(fails(`Talen runs its ${word} Amazon plant.`, `Talen runs its ${word} plant for Amazon data centers`), word).toEqual([]);
    }
    expect(fails('Talen holds two tenths of Amazon.', src.quote)).toEqual(['fact_number_not_in_source:two', 'fact_number_not_in_source:tenths']);
    // "third", "half" and "quarter" were held to it already
    for (const word of ['third', 'half', 'quarter']) expect(fails(`Talen holds a ${word} of Amazon.`, src.quote), word).toEqual([`fact_number_not_in_source:${word}`]);
    // a plural stands where the source has the singular, as with every word of size
    expect(fails('Talen holds two tenths of Amazon.', 'Talen holds two parts, each a tenth of the Amazon data centers')).toEqual([]);
  });

  it.each([
    ['five million', '5', 'five'],
    ['5 million', 'five', '5'],
    ['5-million', '5', 'five'],
    ['five millions of', '5', 'five'],
    ['two dozen', '2', 'two'],
    ['3 thousand', '3', 'three'],
    ['7 billion', '7', 'seven'],
  ])('PLANTED (the refuter of RA-1): "%s" in the source lends no bare %s and no bare "%s"', (told, digits, word) => {
    const size = /million|dozen|thousand|billion/.exec(told)[0];
    const quote = `Talen built ${told} Amazon vehicles under a deal`;
    expect(fails(`Talen built ${digits} Amazon vehicles.`, quote)).toEqual([`fact_number_not_in_source:${digits} without ${size}`]);
    expect(fails(`Talen built ${word} Amazon vehicles.`, quote)).toEqual([`fact_number_not_in_source:${word} without ${size}`]);
    // with its word of size the number stands, in digits and in words
    expect(fails(`Talen built ${digits} ${size} Amazon vehicles.`, quote)).toEqual([]);
    // in words too, but for "hundred" and "thousand": number words beside one of them are read together, as before
    if (size !== 'thousand') expect(fails(`Talen built ${word} ${size} Amazon vehicles.`, quote)).toEqual([]);
  });

  it('PLANTED (the refuter of RA-1): a number stands only the way the source writes it: a word of size, a percent, letters written onto it', () => {
    // a word of size the source's number does not have
    expect(fails('Talen built 5 million Amazon vehicles.', 'Talen built 5 Amazon vehicles and sold 3 million more')).toEqual(['fact_number_not_in_source:5 million']);
    expect(fails('Talen built five million Amazon vehicles.', 'Talen built 5 Amazon vehicles and sold 3 million more')).toEqual(['fact_number_not_in_source:five million']);
    expect(fails('Talen built 3 billion Amazon vehicles.', 'Talen built 3 million Amazon vehicles in a billion days')).toEqual(['fact_number_not_in_source:3 billion']);
    // a number the source writes both ways stands both ways
    const both = 'Talen built 5 plants and 5 million Amazon vehicles';
    expect(fails('Talen built 5 Amazon vehicles.', both)).toEqual([]);
    expect(fails('Talen built 5 million Amazon vehicles.', both)).toEqual([]);
    // a mark between the number and the word parts them: "5, million-dollar plants" are five plants
    expect(fails('Talen built 5 Amazon plants.', 'Talen built 5, million-dollar Amazon plants')).toEqual([]);
    // a percent
    for (const told of ['12 percent', '12%', '12 %', '12 per cent', 'twelve percent']) {
      const quote = `Talen sold ${told} of its power to Amazon data centers`;
      expect(fails('Talen sold Amazon 12 plants.', quote), told).toEqual(['fact_number_not_in_source:12 without percent']);
      expect(fails('Talen sold Amazon twelve plants.', quote), told).toEqual(['fact_number_not_in_source:twelve without percent']);
      expect(fails('Talen sold Amazon 12 percent of its power.', quote), told).toEqual([]);
      expect(fails('Talen sold Amazon 12% of its power.', quote), told).toEqual([]);
    }
    expect(fails('Talen sold Amazon 12 percent of its power.', 'Talen sold 12 plants and 40 percent of its power to Amazon')).toEqual(['fact_number_not_in_source:12 percent']);
    // letters of size written onto the number
    expect(fails('Talen won 5 Amazon contracts.', 'Talen won a $5M Amazon contract')).toEqual(['fact_number_not_in_source:5 without m']);
    expect(fails('Talen won 2 Amazon contracts.', 'Talen won a US$2bn Amazon contract')).toEqual(['fact_number_not_in_source:2 without bn']);
    expect(fails('Talen won 10 Amazon contracts.', 'Talen won 10k Amazon contracts')).toEqual(['fact_number_not_in_source:10 without k']);
    expect(fails('Talen won a $5M Amazon contract.', 'Talen won a $5M Amazon contract')).toEqual([]);
    // the same written short after the number, as a news headline writes it, or written onto it
    expect(fails('Talen won 5 Amazon contracts.', 'Talen wins Amazon contract for $5 bln')).toEqual(['fact_number_not_in_source:5 without bln']);
    expect(fails('Talen won a $5 bln Amazon contract.', 'Talen wins Amazon contract for $5 bln')).toEqual([]);
    expect(fails('Talen won 5 Amazon contracts.', 'Talen won a 5million Amazon contract')).toEqual(['fact_number_not_in_source:5 without million']);
    expect(fails('Talen sold Amazon 5 plants.', 'Talen sold 5pc of its power to Amazon')).toEqual(['fact_number_not_in_source:5 without percent']);
    expect(fails('Talen sold Amazon 5 plants.', 'Talen sold 5 pct of its power to Amazon')).toEqual(['fact_number_not_in_source:5 without percent']);
    // a short form is compared as it is written: "5m" is no "5 million"
    expect(fails('Talen built 5 million Amazon plants.', 'Talen built a 5m Amazon plant in a million days')).toEqual(['fact_number_not_in_source:5 million']);
    // one letter after a number is no tail: "Series 5 B" is five
    expect(fails('Talen sold 5 Amazon plants.', 'Talen sold Series 5 B plants to Amazon')).toEqual([]);
    // a unit written onto a number is no word of size, as before: "20MW" is 20
    expect(fails('Talen supplies 20 units.', 'Talen supplies 20MW to the Amazon data centers')).toEqual([]);
    expect(fails('Talen supplies 20MW.', 'Talen supplies 20 MW to the Amazon data centers')).toEqual([]);
    expect(fails('Talen supplies 20MW.', 'Talen supplies 20 million MW to the Amazon data centers')).toEqual(['fact_number_not_in_source:20MW without million']);
    // "three thousand" in words is read together, as before: it lends no 3, with or without the new rule
    expect(fails('Talen built 3 Amazon vehicles.', 'Talen built three thousand Amazon vehicles under a deal')).toEqual(['fact_number_not_in_source:3']);
    expect(fails('Talen built three thousand Amazon vehicles.', 'Talen built three thousand Amazon vehicles under a deal')).toEqual([]);
    // where the fact's own word of size stands nowhere in the source, the fail names that word once, as before
    expect(fails('Talen supplies five million homes.', 'Talen supplies five homes near Amazon data centers')).toEqual(['fact_number_not_in_source:million']);
    expect(fails('Talen sold Amazon 12 percent of its power.', 'Talen sold 12 plants to Amazon')).toEqual(['fact_number_not_in_source:percent']);
    // a number the source holds inside a longer piece stands bare
    expect(fails('Talen built 3 Amazon plants.', 'Talen built plants at a 3:1 rate for Amazon')).toEqual([]);
  });
});


describe('mended after the sixth, the seventh and the eighth review: the parts of the number rule that had no row, a word of size in the site\'s name, and a period before a mark', () => {
  const src = { quote: 'Talen supplies power to the Amazon data centers', title: 'Talen and Amazon', url: 'https://made-up.example/a' };
  const fails = (fact, quote, title = src.title) => factFailsAgainstSource(fact, { ...src, quote, title });

  it('PLANTED (review SA-4): a number\'s word in the title holds as it does in the quote', () => {
    const title = 'Talen serves 5 million Amazon homes';
    expect(fails('Talen serves 5 Amazon homes.', 'Talen serves the homes of Amazon workers', title)).toEqual(['fact_number_not_in_source:5 without million']);
    expect(fails('Talen serves 5 million Amazon homes.', 'Talen serves the homes of Amazon workers', title)).toEqual([]);
    // the quote and the title are read apart: a number that ends the one and a word of size that begins the other are not one
    expect(fails('Talen runs 5 Amazon plants.', 'The Amazon data centers get power from Talen plants, in all 5', 'Million-dollar deal for Talen and Amazon')).toEqual([]);
    // bare in the quote and with its word in the title: it stands both ways
    expect(fails('Talen serves 5 Amazon homes.', 'Talen serves 5 Amazon homes', title)).toEqual([]);
  });

  it('PLANTED (review SA-4): a mark, a bracket or a slash between a number and a word of size parts them', () => {
    for (const quote of ['Talen built 5 (million-dollar) Amazon plants', 'Talen built 5 "million-dollar" Amazon plants', 'Talen built 5 / million Amazon plants', 'Talen built 5; million-dollar Amazon plants']) {
      expect(fails('Talen built 5 Amazon plants.', quote), quote).toEqual([]);
      expect(fails('Talen built 5 million Amazon plants.', quote), quote).toEqual(['fact_number_not_in_source:5 million']);
    }
  });

  it('PLANTED (review SA-4): a percent in letters written onto a number', () => {
    for (const told of ['5pc', '5pct', '5percent']) {
      const quote = `Talen sold ${told} of its power to Amazon`;
      expect(fails('Talen sold Amazon 5 plants.', quote), told).toEqual(['fact_number_not_in_source:5 without percent']);
    }
  });

  it.each(['k', 'm', 'mn', 'mln', 'mil', 'b', 'bn', 'bln', 'bil', 't', 'tn', 'trn'])('PLANTED (review SA-4): the short form "%s" written onto a number makes it another number, and after a space only with two letters or more', (form) => {
    expect(fails('Talen won 5 Amazon contracts.', `Talen won a $5${form} Amazon contract`)).toEqual([`fact_number_not_in_source:5 without ${form}`]);
    expect(fails('Talen won 5 Amazon contracts.', `Talen won a $5${form.toUpperCase()} Amazon contract`)).toEqual([`fact_number_not_in_source:5 without ${form}`]);
    expect(fails(`Talen won a $5${form} Amazon contract.`, `Talen won a $5${form} Amazon contract`)).toEqual([]);
    expect(fails('Talen won 5 Amazon contracts.', `Talen won a $5 ${form} Amazon contract`)).toEqual(form.length > 1 ? [`fact_number_not_in_source:5 without ${form}`] : []);
  });

  it('PLANTED (review SA-4): a place in a row written in digits is no bare number beside the same number with its word', () => {
    expect(fails('Talen serves 5 Amazon homes.', 'The 5th plant of Talen serves 5 million Amazon homes')).toEqual(['fact_number_not_in_source:5 without million']);
    expect(fails('Talen serves 5 million Amazon homes.', 'The 5th plant of Talen serves 5 million Amazon homes')).toEqual([]);
  });

  it('PLANTED (review SA-4): the fail names a short form written onto the fact\'s number once', () => {
    expect(fails('Talen sold 5M Amazon plants.', 'Talen sold 5 plants to M and Amazon')).toEqual(['fact_number_not_in_source:5M']);
  });

  it.each(['hundred', 'thousand', 'million', 'billion', 'trillion', 'dozen', 'hundredth', 'thousandth', 'millionth', 'billionth', 'trillionth'])('PLANTED (builder, round 6): "%s" after a number, in a source that has no such word, is one fail that names the word', (word) => {
    expect(fails(`Talen built 5 ${word} Amazon plants.`, 'Talen built 5 Amazon plants')).toEqual([`fact_number_not_in_source:${word}`]);
  });

  it('PLANTED (reviews SA-3, TA-1, TA-2): a word of size or of a place in a row stands in the quote or the title, never in the site\'s name alone, also where it is written as a name', () => {
    const at = { quote: 'The company sells panels to Amazon under a new deal', title: 'Amazon Solar deal', url: 'https://firstsolar.com/news/a' };
    // a stated limit: a company called by such a word needs the word in the quote or the title
    expect(factFailsAgainstSource('First Solar sells panels to Amazon.', at)).toEqual(['fact_number_not_in_source:First']);
    expect(factFailsAgainstSource('First Solar sells panels to Amazon.', { ...at, title: 'First Solar and Amazon deal' })).toEqual([]);
    expect(factFailsAgainstSource('Amazon takes panels from First Solar.', at)).toEqual(['fact_number_not_in_source:First']);
    // in small letters it is a number too
    expect(factFailsAgainstSource('Amazon is the first to take Solar panels.', at)).toEqual(['fact_number_not_in_source:first']);
    // also beside its neighbour of the site's name
    expect(factFailsAgainstSource('Amazon takes its first solar panels.', at)).toEqual(['fact_number_not_in_source:first']);
    // at another site the name stands nowhere
    expect(factFailsAgainstSource('First Solar sells panels to Amazon.', { ...at, url: 'https://made-up.example/a' })).toEqual(['fact_number_not_in_source:First']);
    // and wherever the word stands in the sentence
    expect(factFailsAgainstSource('First panels of Solar go to Amazon.', at)).toEqual(['fact_number_not_in_source:First']);
    // the reason (review TA-1): right after a number the same word is that number's size, whatever the site is called
    const homes = (told, quote, host) => factFailsAgainstSource(`Talen serves ${told} homes.`, { quote, title: 'Talen and Amazon deal', url: `https://${host}/a` });
    expect(homes('5 Million Amazon', 'Talen serves 5 Amazon homes today', 'million.com')).toEqual(['fact_number_not_in_source:Million']);
    expect(homes('5 Million Amazon', 'Talen serves 5 Amazon homes today', 'million-mile.com')).toEqual(['fact_number_not_in_source:Million']);
    expect(homes('5 Million Mile', 'Talen serves 5 Amazon homes today', 'millionmile.com')).toEqual(['fact_number_not_in_source:Million']);
    expect(homes('five Million Amazon', 'Talen serves five Amazon homes today', 'million.com')).toEqual(['fact_number_not_in_source:Million']);
    expect(homes('5 Billion Amazon', 'Talen serves 5 million Amazon homes', 'billion.com')).toEqual(['fact_number_not_in_source:Billion']);
    expect(homes('5 Thousand Amazon', 'Talen serves 5 Amazon homes today', 'thousand.com')).toEqual(['fact_number_not_in_source:Thousand']);
    // and a word that has its capital only because it opens the sentence is no name (review TA-2)
    const opens = (fact, host) => factFailsAgainstSource(fact, { ...src, url: `https://${host}/a` });
    expect(opens('First plants of Talen serve Amazon.', 'first-energy.com')).toEqual(['fact_number_not_in_source:First']);
    expect(opens('First plants of Talen serve Amazon.', 'news.first.com')).toEqual(['fact_number_not_in_source:First']);
    expect(opens('FIRST plants of Talen serve Amazon.', 'first.com')).toEqual(['fact_number_not_in_source:FIRST']);
    expect(opens('Half of Talen power goes to Amazon.', 'half-moon.com')).toEqual(['fact_number_not_in_source:Half']);
    expect(opens('Millions get Talen power from Amazon.', 'millions.com')).toEqual(['fact_number_not_in_source:Millions']);
  });

  it('PLANTED (the refuter of TA): "halves" and "halved" are words of share like "half"', () => {
    expect(fails('Talen sends Amazon halves of its power.', 'Talen sends Amazon its power')).toEqual(['fact_number_not_in_source:halves']);
    expect(fails('Talen sends Amazon halves of its power.', 'Talen sends Amazon halves of its power')).toEqual([]);
    expect(fails('Talen halved its Amazon supply.', 'Talen cut its Amazon supply')).toEqual(['fact_number_not_in_source:halved']);
    expect(fails('Talen halved its Amazon supply.', 'Talen halved its Amazon supply')).toEqual([]);
  });

  it('PLANTED (review UA-5): every form of "half", "double" and "triple" is a word of share', () => {
    for (const [word, plain] of [['halving', 'cutting'], ['doubling', 'growing'], ['tripling', 'growing']]) {
      expect(fails(`Talen is ${word} its Amazon supply.`, `Talen is ${plain} its Amazon supply`), word).toEqual([`fact_number_not_in_source:${word}`]);
      expect(fails(`Talen is ${word} its Amazon supply.`, `Talen is ${word} its Amazon supply`), word).toEqual([]);
    }
    expect(fails('Talen moves to halve its Amazon supply.', 'Talen moves to cut its Amazon supply')).toEqual(['fact_number_not_in_source:halve']);
    expect(fails('Talen moves to halve its Amazon supply.', 'Talen moves to halve its Amazon supply')).toEqual([]);
  });

  it('PLANTED (review SA-5): a period, a short dash or another mark, and a capital are two sentences', () => {
    for (const mark of [ch(0x2013), '-', ch(0x2212), '"', '(', ch(0x201C)]) {
      const text = `Talen sells Amazon power.${mark}Amazon pays for it.`;
      expect(isOneSentence(text), mark).toBe(false);
      expect(factFailsOf(text), mark).toEqual(['fact_not_one_sentence']);
    }
    // initials, a short form and a site's name before a hyphen end nothing
    expect(isOneSentence('The U.S.-based Talen sells Amazon power.')).toBe(true);
    expect(isOneSentence('The Amazon.com-owned site buys Talen power.')).toBe(true);
    expect(isOneSentence('Talen sells power to Amazon Inc.-owned sites.')).toBe(true);
    expect(isOneSentence('Talen sells 4.4-gigawatt deals to Amazon.')).toBe(true);
  });

  it('PLANTED (review TA-3): a period inside a word with a mark right after it ends a sentence, whatever follows the mark, after letters and after digits', () => {
    for (const rest of ['- Amazon pays.', ': Amazon pays.', '-amazon pays.', '-5 plants pay.', '-iPhone makers pay.', '-xAI pays.', '", Amazon says.']) {
      const text = `Talen sells Amazon power.${rest}`;
      expect(isOneSentence(text), rest).toBe(false);
      expect(factFailsOf(text), rest).toEqual(['fact_not_one_sentence']);
    }
    // after a number as after a word, before a capital and before a mark
    expect(isOneSentence('Talen sold Amazon power in 2024.Amazon paid.')).toBe(false);
    expect(isOneSentence('Talen sold Amazon power in 2024.-Amazon paid.')).toBe(false);
    // and after a letter that follows a digit, where the line for one digit or a mark before the period does not reach
    expect(isOneSentence('Talen sold Amazon power in phase 1a.Amazon paid.')).toBe(false);
    expect(isOneSentence('Talen sold Amazon power in phase 1a.-Amazon paid.')).toBe(false);
    // two periods in a row, wherever they stand
    expect(isOneSentence('Talen sells Amazon power..Amazon pays.')).toBe(false);
    expect(isOneSentence('Talen sells Amazon power..amazon pays.')).toBe(false);
    // also where no other part of the rule sees them: after a short form, and after one letter
    expect(isOneSentence('Talen sells power to Amazon Inc..Amazon pays.')).toBe(false);
    expect(isOneSentence('Talen sells Amazon plan A..amazon pays.')).toBe(false);
    // a short form right before a capital, with no space, is two sentences as it always was
    expect(isOneSentence('Talen sells power to Amazon Inc.Amazon pays.')).toBe(false);
  });

  it('PLANTED (review TA-4): a short form before a mark, initials, a site\'s name and a number with a point end nothing', () => {
    for (const word of ['Inc.-Owned', 'Corp.-Amazon', 'St.-Louis', 'Co.-Developed', 'Inc.(AMZN)', 'Inc.,Google', 'Corp.\'s', '14.4-gigawatt', '$4.4B', 'Amazon.com-Owned', 'Booking.com/Amazon', 'U.S.-Based', 'J.P.-Morgan']) {
      expect(isOneSentence(`Talen sells power to ${word} sites.`), word).toBe(true);
    }
    expect(isOneSentence('Talen (Talen Corp.) sells Amazon power.')).toBe(true);
    // not told apart by rule, as the doc says: a period after one letter, and a period right before a small letter or a digit
    expect(isOneSentence('Talen sells Amazon plan A.-Amazon pays.')).toBe(true);
    expect(isOneSentence('Talen sells Amazon power.amazon pays.')).toBe(true);
    expect(isOneSentence('Talen sells Amazon power.5 plants pay.')).toBe(true);
  });

  it('PLANTED (review UA-3): a period right after one digit or after a mark, with a capital or a mark right after it, ends a sentence', () => {
    for (const word of ['phase 2.Amazon', 'phase 2.-Amazon', 'for $5.Amazon', 'power (TLN).Amazon', 'power (TLN).-Amazon', '"power".Amazon', 'sites\'.Amazon', '100%.Amazon', 'plan A+.Amazon']) {
      const text = `Talen sells Amazon ${word} pays.`;
      expect(isOneSentence(text), word).toBe(false);
      expect(factFailsOf(text), word).toEqual(['fact_not_one_sentence']);
    }
    // a number with a point, a version and a site's name end nothing
    for (const word of ['4.4', '$4.4B', '14.4-gigawatt', 'v2.0', '3.5x', '(4.4)', 'Amazon.com', 'No.1']) expect(isOneSentence(`Talen sells Amazon ${word} power.`), word).toBe(true);
    expect(isOneSentence('Talen sells Amazon power worth $4.5.')).toBe(true);
    expect(isOneSentence('Talen sells Amazon power (TLN).')).toBe(true);
  });

  it('PLANTED (reviews UA-1, UA-2): what the doc says is refused though it is one sentence, and what it says is not told apart', () => {
    // refused, before a mark as before a space: a short form that is not on the list, and a listed one with a bracket or a quote mark in front of it
    for (const text of ['Talen sells power from Berwick, Pa., to Amazon.', 'Talen sells power from Berwick, Pa. to Amazon.', 'Talen sells Amazon chips, gear, etc., for plants.',
      'Talen sells Amazon chips, gear, etc. for plants.', 'Talen sells power to Amazon (Inc.-owned) sites.', 'Talen sells power to Amazon (Inc. owned) sites.', 'Talen sells power to "Corp.-run" Amazon sites.']) {
      expect(isOneSentence(text), text).toBe(false);
    }
    // not told apart by rule: a period right after a single letter
    for (const text of ['Talen sells power to AT&T.Amazon pays.', 'Talen sells Amazon plan A.Amazon pays.']) expect(isOneSentence(text), text).toBe(true);
    // and a period that begins a word (review VA-1)
    expect(isOneSentence('Talen sells Amazon power .Amazon pays.')).toBe(true);
    // a number with letters written onto it stands when its number and its letters each stand somewhere in the source (review VA-2)
    expect(fails('Talen sells Amazon 20MW.', 'Talen sells Amazon 20 gigawatts and 5 MW')).toEqual([]);
    expect(fails('Talen sells Amazon 20MW.', 'Talen sells Amazon 20 gigawatts')).toEqual(['fact_name_not_in_source:20MW']);
  });
});


describe('the list of 31 Dec 2026: the sites left out, and the two limits that moved (the plan thread\'s page of that day, 12:03 PM)', () => {
  const ADDED = ['aivalueatlas.com', 'thebuildout.co', 'arykresearch.com', 'oakmoat.com', 'sterlingcharts.com', 'livetradingnews.com', 'beehiiv.com', 'altsets.com', 'quintel.ai', 'aiformanufacturing.org', 'ultrafacilityportal.io', 's6y.io', 'cloudfront.net'];
  const good = { title: 'A made-up title', publishedDate: '2026-05-06T00:00:00.000Z', highlights: ['One made-up extract.'] };

  it.each(ADDED)('PLANTED: drops a result from %s before the model sees it, on a part of that site too, and asks the search to leave it out', (site) => {
    expect(siteKindOf(site)).toBe('left_out');
    expect(dropReasonOf({ ...good, url: `https://${site}/a/page` }, { today: TODAY })).toBe('site_left_out');
    expect(dropReasonOf({ ...good, url: `https://www.${site}/a/page` }, { today: TODAY })).toBe('site_left_out');
    expect(dropReasonOf({ ...good, url: `https://made-up-part.${site}/a/page` }, { today: TODAY })).toBe('site_left_out');
    expect(LEFT_OUT_SITES).toContain(site);
    const { kept, dropped } = usableResultsOf([{ ...good, url: `https://${site}/a` }, { ...good, url: 'https://made-up.example/a' }], { today: TODAY });
    expect(kept.map((r) => r.host)).toEqual(['made-up.example']);
    expect(dropped).toEqual([{ host: site, why: 'site_left_out' }]);
  });

  it('leaves no other site out by it: a site whose name only ends like one of them, or holds one, is kept', () => {
    expect(ADDED).toHaveLength(13);
    expect(LEFT_OUT_SITES.filter((site) => siteKindOf(site) === 'left_out')).toEqual(ADDED);
    for (const url of ['https://notbeehiiv.com/a', 'https://beehiiv.com.made-up.example/a', 'https://made-up.example/beehiiv.com', 'https://s6y.io.example/a', 'https://mycloudfront.net/a']) {
      expect(dropReasonOf({ ...good, url }, { today: TODAY }), url).toBe(null);
    }
    expect(new Set(LEFT_OUT_SITES).size).toBe(LEFT_OUT_SITES.length);
  });

  describe('a name in the fact may stand in any extract of that same result', () => {
    const quote = 'Made Up Co sells power to Sample Corp data centers under a 20-year deal';
    const title = 'A made-up deal | Sample Times';
    const url = 'https://www.sampletimes.example/news/1';
    const extracts = [`${quote}.`, 'The power comes from the Plainfield plant, which Farland Energy runs with 300 workers and 40 percent of the output.'];
    const fails = (fact, given = extracts) => factFailsAgainstSource(fact, { quote, title, url, extracts: given });

    it('PLANTED: lets a name through that stands in another extract of the result, and refused it before', () => {
      expect(fails('Made Up Co sells power from Plainfield to Sample Corp.')).toEqual([]);
      expect(fails('Made Up Co sells Farland Energy power to Sample Corp.')).toEqual([]);
      // the same facts with the quote and the title alone, as the check read them before: refused
      expect(fails('Made Up Co sells power from Plainfield to Sample Corp.', [])).toEqual(['fact_name_not_in_source:Plainfield']);
      expect(factFailsAgainstSource('Made Up Co sells Farland Energy power to Sample Corp.', { quote, title, url })).toEqual(['fact_name_not_in_source:Farland', 'fact_name_not_in_source:Energy']);
    });

    it('PLANTED: lets a name from another extract begin the fact, so the fact can name who it is about', () => {
      expect(fails('Farland Energy runs the plant behind the deal.')).toEqual([]);
      expect(fails('Plainfield sends power to Sample Corp data centers.')).toEqual([]);
      expect(fails('Farland Energy runs the plant behind the deal.', [])).toEqual(['fact_name_not_in_source:Farland', 'fact_name_not_in_source:Energy']);
    });

    it('still refuses a name that stands in no extract, the title and the site\'s name', () => {
      expect(fails('Made Up Co sells power to Nowhere Corp.')).toEqual(['fact_name_not_in_source:Nowhere']);
      expect(fails('Elsewhere Energy runs the plant behind the deal.')).toEqual(['fact_name_not_in_source:Elsewhere']);
    });

    it('PLANTED: numbers stay as they are: a number, its word of size and a percent stand in the quote or the title, never in another extract alone', () => {
      expect(fails('Made Up Co sells power made by 300 workers.')).toEqual(['fact_number_not_in_source:300']);
      expect(fails('Made Up Co sells 40 percent of the power.')).toEqual(['fact_number_not_in_source:40', 'fact_number_not_in_source:percent']);
      expect(fails('Made Up Co sells power under a 20-year deal.')).toEqual([]);
      // with the extracts and without them, a fact's numbers are judged alike
      for (const fact of ['Made Up Co sells power made by 300 workers.', 'Made Up Co sells 40 percent of the power.', 'Made Up Co sells power under a 20-year deal.', 'Made Up Co sells power for 21 years.']) {
        const numbersOf = (list) => list.filter((f) => f.startsWith('fact_number_not_in_source:'));
        expect(numbersOf(fails(fact)), fact).toEqual(numbersOf(fails(fact, [])));
      }
    });

    it('reads an answer with no extracts given as it always did: the quote, the title and the site\'s name', () => {
      for (const fact of ['Made Up Co sells power to Sample Corp for 20 years.', 'Made Up Co sells power from Plainfield.', 'Sampletimes says Made Up Co sells power.']) {
        expect(factFailsAgainstSource(fact, { quote, title, url }), fact).toEqual(factFailsAgainstSource(fact, { quote, title, url, extracts: [] }));
      }
      expect(factFailsAgainstSource('Sampletimes says Made Up Co sells power.', { quote, title, url })).toEqual([]);
    });
  });

  describe('a word of the source\'s short name may stand in any extract of that same result', () => {
    const title = 'A made-up deal with no paper\'s name in it';
    const url = 'https://news.example/1';

    it('PLANTED: lets a name through that an extract holds, and refused it before', () => {
      expect(sourceFailsOf('Farland Energy', { title, url, extracts: ['A statement of Farland Energy says so.'] })).toEqual([]);
      expect(sourceFailsOf('Farland Energy', { title, url })).toEqual(['source_word_nowhere:Farland', 'source_word_nowhere:Energy']);
      expect(sourceFailsOf('Farland Energy', { title, url, extracts: [] })).toEqual(['source_word_nowhere:Farland', 'source_word_nowhere:Energy']);
    });

    it('still refuses a word that stands nowhere, a name too long and a name with no capital', () => {
      const extracts = ['A statement of Farland Energy says so.'];
      expect(sourceFailsOf('Farland Daily', { title, url, extracts })).toEqual(['source_word_nowhere:Daily']);
      expect(sourceFailsOf('Farland Energy Statement Of The Long Year', { title, url, extracts })).toContain('source_too_long');
      expect(sourceFailsOf('a statement', { title, url, extracts })).toEqual(['source_has_no_name']);
    });
  });

  describe('through every check', () => {
    const pair = { id: 'power-plants__data-centers', first: 'power-plants', second: 'data-centers', rows: [
      { place: 'power-plants', group: 'boughtBy', to: 'data-centers' },
      { place: 'data-centers', group: 'needs', to: 'power-plants' },
    ] };
    const results = [
      { n: 1, title: 'Another made-up page', url: 'https://other.example/a', host: 'other.example', day: '2026-03-01', extracts: ['Elsewhere Energy is named in this made-up extract of another result.'] },
      { n: 2, title: 'A made-up deal', url: 'https://news.example/1', host: 'news.example', day: '2026-05-06', extracts: ['Made Up Co sells power to Sample Corp data centers under a 20-year deal.', 'A statement of Farland Energy says the Plainfield plant makes the power.'] },
    ];
    const answer = { shown: true, item: 2, quote: 'Made Up Co sells power to Sample Corp data centers under a 20-year deal', buys: 'second', fact: 'Made Up Co sells Plainfield power to Sample Corp.', say: 'Data centers run on power, day and night.', source: 'Farland Energy' };
    const check = (change = {}) => checkConnection({ answer: { ...answer, ...change }, results, pair, names });

    it('PLANTED: a row lives whose fact and whose source are named in the result\'s second extract', () => {
      const out = check();
      expect(out.fails).toEqual([]);
      expect(out.outcome).toBe('row');
      expect(out.row).toMatchObject({ fact: 'Made Up Co sells Plainfield power to Sample Corp.', source: 'Farland Energy', item: 2, where: 'extract', extract: 0 });
    });

    it('PLANTED: the same result means the same result: a name that stands in another result\'s extract alone is refused', () => {
      expect(check({ fact: 'Made Up Co sells Elsewhere power to Sample Corp.' })).toMatchObject({ outcome: 'refused', fails: ['fact_name_not_in_source:Elsewhere'] });
      expect(check({ source: 'Elsewhere Energy' })).toMatchObject({ outcome: 'refused', fails: ['source_word_nowhere:Elsewhere'] });
    });

    it('the quote still stands in the title or inside ONE extract: a name in another extract does not stretch it', () => {
      expect(check({ quote: 'data centers under a 20-year deal. A statement of Farland Energy says' })).toMatchObject({ outcome: 'refused', fails: expect.arrayContaining(['quote_not_in_source']) });
    });
  });
});
