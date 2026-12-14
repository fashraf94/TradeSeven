// api/_utils/sharedResearch/lowerCaseNames.js
//
// Beta task 1.6 (reading company names on the wider list), ruling C4 (the exam owner's and the plan's, Dec 13 2026):
// THE WORDS THAT NAME A GAME COMPANY IN LOWER CASE, AS DATA. The player's sentence is read by form.js companiesNamedBy:
// a word here names its company written in any case ("microsoft", "msft", "costco"), where it stands alone and not
// inside another listed name. Every other one-word name, symbol or short name names its company only as the strict name
// test reads it, written as listed, with its capital (namesStockOf).
//
// The list holds the game list's one-word names (as lookupKeyOf reads them: "microsoft", "3m", "at&t"), its symbols of
// three or more letters ("msft"), and its short names (the plan owner's note of Dec 13): each single word of a listed
// name that the strict test reads alone with its capital ("Costco" of Costco Wholesale, "Lowe's", "T-Mobile"), each with
// its symbol. Every word is written as lookupKeyOf spells it, an apostrophe dropped and a hyphen a space ("lowes",
// "t mobile"), because the sentence is read that way: so "take two" names Take-Two written with a hyphen or without one.
// And it holds the short runs (the exam owner's note of Dec 14): a run of two or more words of a listed name that the
// strict test reads as a run with its capitals ("advanced micro", "philip morris", "united parcel"), read, as a word is,
// only whole and only where it is not inside another listed company's longer name.
// LOWER_CASE_LEFT_OFF holds the rest of them, each with why: an ordinary English word, a first name on its own, a word
// with another everyday meaning ("booking", "now", "usb", "chase"), or for a run, an inner run or an ordinary phrase
// ("micro devices", "real estate"). In doubt, a word is on the
// list: reading more names is the safe side for named_by_player, for rule F and for task 1.5's question. A research-only
// company has no word here (a single word never names one in lower case), and no symbol of one or two letters is here.
// BRK-B, the one symbol of the 228 written with a mark, is left off; the founder kept it off (Dec 13).
//
// The founder approved this list on Dec 13, 2026, at the build's second STOP, with emr and gis moved to the left-off
// column, and the same day approved the plan owner's short names (54 on the list, 21 more left off, "meta" moved on);
// on Dec 14 it approved the exam owner's short runs (15 on the list, 28 left off). No word moves between the two lists
// without a ruling.
// lowerCaseNames.test.js pins that the two lists together hold exactly every one-word name, every symbol of three or more
// letters, every short name and every short run of the 228 (BRK-B with them), each once, each with its own company.
//
// DATA ONLY: no import, no code beyond the two frozen arrays.

/** [word, symbol]: the word names this game company in lower case. */
export const LOWER_CASE_NAMES = Object.freeze([
  // the one-word names (90)
  ['3m', 'MMM'], ['abbvie', 'ABBV'], ['accenture', 'ACN'], ['adobe', 'ADBE'], ['affirm', 'AFRM'],
  ['albemarle', 'ALB'], ['alphabet', 'GOOG'], ['alphabet', 'GOOGL'], ['altria', 'MO'], ['amazon', 'AMZN'],
  ['ameren', 'AEE'], ['amgen', 'AMGN'], ['aon', 'AON'], ['apple', 'AAPL'], ['at&t', 'T'], ['autozone', 'AZO'],
  ['blackrock', 'BLK'], ['boeing', 'BA'], ['broadcom', 'AVGO'], ['caterpillar', 'CAT'], ['celanese', 'CE'],
  ['chevron', 'CVX'], ['chubb', 'CB'], ['cigna', 'CI'], ['citigroup', 'C'], ['cme', 'CME'], ['comcast', 'CMCSA'],
  ['conocophillips', 'COP'], ['coreweave', 'CRWV'], ['corteva', 'CTVA'], ['crowdstrike', 'CRWD'], ['csx', 'CSX'],
  ['danaher', 'DHR'], ['deere', 'DE'], ['draftkings', 'DKNG'], ['eaton', 'ETN'], ['ebay', 'EBAY'], ['ecolab', 'ECL'],
  ['entergy', 'ETR'], ['equinix', 'EQIX'], ['exelon', 'EXC'], ['exxonmobil', 'XOM'], ['fedex', 'FDX'],
  ['firstenergy', 'FE'], ['fmc', 'FMC'], ['fox', 'FOXA'], ['gamestop', 'GME'], ['halliburton', 'HAL'],
  ['hershey', 'HSY'], ['humana', 'HUM'], ['intel', 'INTC'], ['intuit', 'INTU'], ['kla', 'KLAC'], ['kroger', 'KR'],
  ['lennar', 'LEN'], ['linde', 'LIN'], ['mastercard', 'MA'], ['mcdonalds', 'MCD'], ['medtronic', 'MDT'],
  ['merck', 'MRK'], ['microsoft', 'MSFT'], ['netflix', 'NFLX'], ['nike', 'NKE'], ['nucor', 'NUE'], ['nvidia', 'NVDA'],
  ['omnicom', 'OMC'], ['oneok', 'OKE'], ['oracle', 'ORCL'], ['pepsico', 'PEP'], ['pfizer', 'PFE'], ['pg&e', 'PCG'],
  ['prologis', 'PLD'], ['qualcomm', 'QCOM'], ['salesforce', 'CRM'], ['servicenow', 'NOW'], ['shopify', 'SHOP'],
  ['slb', 'SLB'], ['snowflake', 'SNOW'], ['starbucks', 'SBUX'], ['stryker', 'SYK'], ['sysco', 'SYY'],
  ['tesla', 'TSLA'], ['udr', 'UDR'], ['unitedhealth', 'UNH'], ['ventas', 'VTR'], ['visa', 'V'], ['walmart', 'WMT'],
  ['welltower', 'WELL'], ['weyerhaeuser', 'WY'], ['zscaler', 'ZS'],
  // the symbols of three or more letters (136)
  ['aapl', 'AAPL'], ['abbv', 'ABBV'], ['acn', 'ACN'], ['adbe', 'ADBE'], ['adp', 'ADP'], ['aee', 'AEE'],
  ['aep', 'AEP'], ['afrm', 'AFRM'], ['alb', 'ALB'], ['amat', 'AMAT'], ['amd', 'AMD'], ['amgn', 'AMGN'],
  ['amzn', 'AMZN'], ['apd', 'APD'], ['avgo', 'AVGO'], ['axp', 'AXP'], ['azo', 'AZO'], ['bkng', 'BKNG'],
  ['bkr', 'BKR'], ['bmy', 'BMY'], ['bsx', 'BSX'], ['cag', 'CAG'], ['cci', 'CCI'], ['ceg', 'CEG'], ['chtr', 'CHTR'],
  ['cmcsa', 'CMCSA'], ['cmg', 'CMG'], ['crwd', 'CRWD'], ['crwv', 'CRWV'], ['csco', 'CSCO'], ['ctva', 'CTVA'],
  ['cvs', 'CVS'], ['cvx', 'CVX'], ['dhi', 'DHI'], ['dhr', 'DHR'], ['dkng', 'DKNG'], ['dltr', 'DLTR'], ['dte', 'DTE'],
  ['duk', 'DUK'], ['dvn', 'DVN'], ['ecl', 'ECL'], ['eix', 'EIX'], ['elv', 'ELV'], ['eog', 'EOG'],
  ['eqix', 'EQIX'], ['etn', 'ETN'], ['etr', 'ETR'], ['exc', 'EXC'], ['exr', 'EXR'], ['fcx', 'FCX'], ['fdx', 'FDX'],
  ['foxa', 'FOXA'], ['gev', 'GEV'], ['gme', 'GME'], ['goog', 'GOOG'], ['googl', 'GOOGL'],
  ['hal', 'HAL'], ['hsy', 'HSY'], ['ibm', 'IBM'], ['iff', 'IFF'], ['intc', 'INTC'], ['intu', 'INTU'], ['irm', 'IRM'],
  ['isrg', 'ISRG'], ['itw', 'ITW'], ['jnj', 'JNJ'], ['jpm', 'JPM'], ['khc', 'KHC'], ['klac', 'KLAC'], ['kmb', 'KMB'],
  ['kmi', 'KMI'], ['len', 'LEN'], ['lin', 'LIN'], ['lly', 'LLY'], ['lmt', 'LMT'], ['lrcx', 'LRCX'], ['lyv', 'LYV'],
  ['maa', 'MAA'], ['mcd', 'MCD'], ['mdlz', 'MDLZ'], ['mdt', 'MDT'], ['mpc', 'MPC'], ['mrk', 'MRK'], ['msft', 'MSFT'],
  ['mtch', 'MTCH'], ['nem', 'NEM'], ['nflx', 'NFLX'], ['nke', 'NKE'], ['noc', 'NOC'], ['nsc', 'NSC'], ['nue', 'NUE'],
  ['nvda', 'NVDA'], ['nvo', 'NVO'], ['omc', 'OMC'], ['orcl', 'ORCL'], ['orly', 'ORLY'], ['panw', 'PANW'],
  ['pcg', 'PCG'], ['pfe', 'PFE'], ['pgr', 'PGR'], ['pld', 'PLD'], ['pltr', 'PLTR'], ['ppg', 'PPG'], ['qcom', 'QCOM'],
  ['rklb', 'RKLB'], ['rost', 'ROST'], ['sbac', 'SBAC'], ['sbux', 'SBUX'], ['schw', 'SCHW'], ['shw', 'SHW'],
  ['spg', 'SPG'], ['spgi', 'SPGI'], ['sre', 'SRE'], ['stz', 'STZ'], ['syk', 'SYK'], ['syy', 'SYY'], ['tjx', 'TJX'],
  ['tmo', 'TMO'], ['tmus', 'TMUS'], ['trgp', 'TRGP'], ['tsla', 'TSLA'], ['tsn', 'TSN'], ['ttwo', 'TTWO'],
  ['unh', 'UNH'], ['unp', 'UNP'], ['vici', 'VICI'], ['vlo', 'VLO'], ['vmc', 'VMC'], ['vrtx', 'VRTX'], ['vtr', 'VTR'],
  ['wec', 'WEC'], ['wfc', 'WFC'], ['wmb', 'WMB'], ['wmt', 'WMT'], ['xel', 'XEL'], ['xom', 'XOM'],
  // the short names (54)
  ['abbott', 'ABT'], ['alexandria', 'ARE'], ['berkshire', 'BRK-B'], ['bristol myers', 'BMY'], ['chipotle', 'CMG'],
  ['cisco', 'CSCO'], ['coinbase', 'COIN'], ['conagra', 'CAG'], ['costco', 'COST'], ['devon', 'DVN'],
  ['diamondback', 'FANG'], ['dupont', 'DD'], ['elevance', 'ELV'], ['emerson', 'EMR'], ['fargo', 'WFC'], ['ford', 'F'],
  ['freeport mcmoran', 'FCX'], ['gilead', 'GILD'], ['goldcorp', 'NEM'], ['grumman', 'NOC'], ['hathaway', 'BRK-B'],
  ['heinz', 'KHC'], ['horton', 'DHI'], ['kraft', 'KHC'], ['lockheed', 'LMT'], ['lowes', 'LOW'], ['marriott', 'MAR'],
  ['meta', 'META'], ['mid america', 'MAA'], ['mondelez', 'MDLZ'], ['newmont', 'NEM'], ['nextera', 'NEE'],
  ['northrop', 'NOC'], ['novo', 'NVO'], ['occidental', 'OXY'], ['oreilly', 'ORLY'], ['procter', 'PG'],
  ['quanta', 'PWR'], ['robinhood', 'HOOD'], ['ross', 'ROST'], ['sachs', 'GS'], ['schwab', 'SCHW'], ['sempra', 'SRE'],
  ['simon', 'SPG'], ['t mobile', 'TMUS'], ['take two', 'TTWO'], ['targa', 'TRGP'], ['thermo', 'TMO'], ['tyson', 'TSN'],
  ['valero', 'VLO'], ['vernova', 'GEV'], ['verizon', 'VZ'], ['vulcan', 'VMC'], ['xcel', 'XEL'],
  // the short runs (15)
  ['advanced micro', 'AMD'], ['air products', 'APD'], ['american electric', 'AEP'], ['automatic data', 'ADP'],
  ['digital realty', 'DLR'], ['extra space', 'EXR'], ['illinois tool', 'ITW'], ['international business', 'IBM'],
  ['international flavors', 'IFF'], ['live nation', 'LYV'], ['martin marietta', 'MLM'], ['palo alto', 'PANW'],
  ['philip morris', 'PM'], ['rocket lab', 'RKLB'], ['united parcel', 'UPS'],
]);

/** [word, symbol, 'name' | 'symbol' | 'name+symbol' | 'short name' | 'short run', why]: the word names its company only as the strict test reads it. */
export const LOWER_CASE_LEFT_OFF = Object.freeze([
  ['abt', 'ABT', 'symbol', 'common short writing for "about"'],
  ['amt', 'AMT', 'symbol', 'short for "amount"'],
  ['are', 'ARE', 'symbol', 'an ordinary English word'],
  ['automatic', 'ADP', 'short name', 'an ordinary English word ("automatic payments")'],
  ['awk', 'AWK', 'symbol', 'short for "awkward"'],
  ['bac', 'BAC', 'symbol', 'blood alcohol content'],
  ['baker', 'BKR', 'short name', 'an ordinary English word, and a common surname'],
  ['blk', 'BLK', 'symbol', 'short for "black" or "block"'],
  ['bloom', 'BE', 'short name', 'an ordinary English word ("an algae bloom")'],
  ['booking', 'BKNG', 'name', 'an ordinary English word ("travelers keep booking")'],
  ['brk-b', 'BRK-B', 'symbol', 'a symbol with a class mark, not letters alone: read as written in capitals ("BRK-B"); the founder kept it off (Dec 13)'],
  ['cat', 'CAT', 'symbol', 'an ordinary English word'],
  ['charter', 'CHTR', 'short name', 'an ordinary English word ("charter schools", "charter flights")'],
  ['chase', 'JPM', 'short name', 'an ordinary English word ("don\'t chase it")'],
  ['coin', 'COIN', 'symbol', 'an ordinary English word'],
  ['cop', 'COP', 'symbol', 'an ordinary English word'],
  ['cost', 'COST', 'symbol', 'an ordinary English word'],
  ['crm', 'CRM', 'symbol', 'customer relationship management, a kind of software'],
  ['depot', 'HD', 'short name', 'an ordinary English word ("a bus depot")'],
  ['dis', 'DIS', 'symbol', 'slang ("dis")'],
  ['dlr', 'DLR', 'symbol', 'short for "dollar" or "dealer"'],
  ['dow', 'DOW', 'name+symbol', 'usually the Dow Jones index ("the dow"); the exam owner\'s C11'],
  ['duke', 'DUK', 'short name', 'an ordinary English word, and a university'],
  ['emr', 'EMR', 'symbol', 'electronic medical records ("hospitals are replacing their emr systems"); the founder\'s answer, Dec 13'],
  ['exchange', 'ICE', 'short name', 'an ordinary English word ("the exchange")'],
  ['extra', 'EXR', 'short name', 'an ordinary English word'],
  ['fang', 'FANG', 'symbol', 'an ordinary English word'],
  ['gild', 'GILD', 'symbol', 'an ordinary English word'],
  ['gis', 'GIS', 'symbol', 'geographic information systems ("gis mapping software"); the founder\'s answer, Dec 13'],
  ['hon', 'HON', 'symbol', 'short for "honey"'],
  ['hood', 'HOOD', 'symbol', 'an ordinary English word'],
  ['hum', 'HUM', 'symbol', 'an ordinary English word'],
  ['ice', 'ICE', 'symbol', 'an ordinary English word'],
  ['income', 'O', 'short name', 'an ordinary English word'],
  ['iron', 'IRM', 'short name', 'an ordinary English word'],
  ['kinder', 'KMI', 'short name', 'an ordinary English word ("kinder")'],
  ['low', 'LOW', 'symbol', 'an ordinary English word'],
  ['mar', 'MAR', 'symbol', 'an ordinary English word (and short for March)'],
  ['marathon', 'MPC', 'short name', 'an ordinary English word'],
  ['match', 'MTCH', 'name', 'an ordinary English word'],
  ['mills', 'GIS', 'short name', 'an ordinary English word ("paper mills")'],
  ['mlm', 'MLM', 'symbol', 'multi-level marketing'],
  ['mmm', 'MMM', 'symbol', 'a sound people write ("mmm")'],
  ['mos', 'MOS', 'symbol', 'short for "months"'],
  ['mosaic', 'MOS', 'name', 'an ordinary English word'],
  ['mountain', 'IRM', 'short name', 'an ordinary English word'],
  ['nee', 'NEE', 'symbol', 'an English word ("née")'],
  ['news', 'NWS', 'short name', 'an ordinary English word'],
  ['now', 'NOW', 'symbol', 'an ordinary English word'],
  ['nws', 'NWS', 'symbol', 'the National Weather Service, and short for "no worries"'],
  ['oke', 'OKE', 'symbol', 'common short writing for "okay"'],
  ['oxy', 'OXY', 'symbol', 'slang for a painkiller, and a cleaning brand'],
  ['palo', 'PANW', 'short name', 'the first word of a place name ("palo alto")'],
  ['peg', 'PEG', 'symbol', 'an ordinary English word'],
  ['pep', 'PEP', 'symbol', 'an ordinary English word'],
  ['philip', 'PM', 'short name', 'a first name on its own'],
  ['pkg', 'PKG', 'symbol', 'short for "package"'],
  ['ppl', 'PPL', 'name+symbol', 'common short writing for "people"; the exam owner\'s C11'],
  ['progressive', 'PGR', 'name', 'an ordinary English word'],
  ['psa', 'PSA', 'symbol', 'a public service announcement'],
  ['psx', 'PSX', 'symbol', 'the PlayStation'],
  ['pwr', 'PWR', 'symbol', 'short for "power"'],
  ['rtx', 'RTX', 'name+symbol', 'usually Nvidia\'s RTX graphics cards; the exam owner\'s C11'],
  ['shop', 'SHOP', 'symbol', 'an ordinary English word'],
  ['snow', 'SNOW', 'symbol', 'an ordinary English word'],
  ['southern', 'SO', 'name', 'an ordinary English word ("the southern U.S.")'],
  ['tree', 'DLTR', 'short name', 'an ordinary English word'],
  ['txn', 'TXN', 'symbol', 'short for "transaction"'],
  ['ups', 'UPS', 'symbol', 'an ordinary English word ("ups and downs")'],
  ['usb', 'USB', 'symbol', 'the computer port'],
  ['walt', 'DIS', 'short name', 'a first name on its own'],
  ['well', 'WELL', 'symbol', 'an ordinary English word'],
  ['wells', 'WFC', 'short name', 'an ordinary English word ("oil wells")'],
  ['yum', 'YUM', 'symbol', 'an ordinary English word'],
  // the short runs left off (28)
  ['air products and', 'APD', 'short run', 'an inner run or an ordinary phrase'],
  ['alto networks', 'PANW', 'short run', 'an inner run or an ordinary phrase'],
  ['american water', 'AWK', 'short run', 'an inner run or an ordinary phrase'],
  ['apartment communities', 'MAA', 'short run', 'an inner run or an ordinary phrase'],
  ['business machines', 'IBM', 'short run', 'an inner run or an ordinary phrase'],
  ['copper & gold', 'FCX', 'short run', 'an inner run or an ordinary phrase'],
  ['data processing', 'ADP', 'short run', 'an inner run or an ordinary phrase'],
  ['de nemours', 'DD', 'short run', 'an inner run or an ordinary phrase'],
  ['estate equities', 'ARE', 'short run', 'an inner run or an ordinary phrase'],
  ['fisher scientific', 'TMO', 'short run', 'an inner run or an ordinary phrase'],
  ['flavors & fragrances', 'IFF', 'short run', 'an inner run or an ordinary phrase'],
  ['interactive software', 'TTWO', 'short run', 'an inner run or an ordinary phrase'],
  ['lab usa', 'RKLB', 'short run', 'an inner run or an ordinary phrase'],
  ['marietta materials', 'MLM', 'short run', 'an inner run or an ordinary phrase'],
  ['mexican grill', 'CMG', 'short run', 'an inner run or an ordinary phrase'],
  ['micro devices', 'AMD', 'short run', 'an inner run or an ordinary phrase'],
  ['morris international', 'PM', 'short run', 'an inner run or an ordinary phrase'],
  ['nation entertainment', 'LYV', 'short run', 'an inner run or an ordinary phrase'],
  ['parcel service', 'UPS', 'short run', 'an inner run or an ordinary phrase'],
  ['products and', 'APD', 'short run', 'an inner run or an ordinary phrase'],
  ['products and chemicals', 'APD', 'short run', 'an inner run or an ordinary phrase'],
  ['public service', 'PEG', 'short run', 'an inner run or an ordinary phrase'],
  ['real estate', 'ARE', 'short run', 'an inner run or an ordinary phrase'],
  ['real estate equities', 'ARE', 'short run', 'an inner run or an ordinary phrase'],
  ['service enterprise', 'PEG', 'short run', 'an inner run or an ordinary phrase'],
  ['space storage', 'EXR', 'short run', 'an inner run or an ordinary phrase'],
  ['tool works', 'ITW', 'short run', 'an inner run or an ordinary phrase'],
  ['water works', 'AWK', 'short run', 'an inner run or an ordinary phrase'],
]);
