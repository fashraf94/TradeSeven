// api/_utils/sharedResearch/excusedWords.js
//
// Beta task 1.1 (Work an Idea keeps good research), fix A2 (b): CAPITAL WORDS THAT ARE NOT TICKERS, AS DATA. The step
// and builder validators (stepSchema.js excusingUniverseOf) excuse these words in the stray-ticker scan; the default
// scan (strayTickersOf with no wider universe: the question check, the prompt's masking, the opening, source labels)
// never reads this list, and ACRONYMS is unchanged.
//
// The founder approved this list (9 Dec 2026): the eight seeds the build prompt names (its ninth, ASIC, is a directory
// symbol and so is refused by the prompt's own guard) and 119 more, 127 in all; no word may be added without a new
// ruling. excusedWords.test.js refuses any word here that is a symbol on the game list or in the directory, now or
// later: a symbol is never excused, whatever this list says (the validator checks that guard again at run time).
//
// Data only: no import, no code beyond the one frozen array.

export const EXCUSED_WORDS = Object.freeze([
  // the build prompt's seeds (8)
  'CNBC', 'AP', 'NFL', 'FCC', 'CFA', 'DRAM', 'NAND', 'COBOL',
  // news (12)
  'BBC', 'CNN', 'NPR', 'PBS', 'WSJ', 'FT', 'NBC', 'CBS', 'MSNBC', 'AFP', 'UPI', 'ESPN',
  // agencies and markets (42)
  'FERC', 'NRC', 'EPA', 'DOE', 'DOD', 'DOT', 'FAA', 'NHTSA', 'CFTC', 'FINRA', 'FDIC', 'CFPB', 'FHFA', 'IRS', 'CBO',
  'GAO', 'BLS', 'BEA', 'NIH', 'CDC', 'HHS', 'USDA', 'NASA', 'NOAA', 'USPTO', 'USTR', 'NTSB', 'OSHA', 'NLRB', 'OPEC',
  'IEA', 'IMF', 'WTO', 'OECD', 'ECB', 'BOJ', 'NATO', 'EIA', 'ERCOT', 'PCAOB', 'PJM', 'MISO',
  // leagues (10)
  'NBA', 'MLB', 'NHL', 'MLS', 'NCAA', 'PGA', 'UFC', 'FIFA', 'UEFA', 'WNBA',
  // tech (35)
  'GPU', 'GPUS', 'CPU', 'CPUS', 'TPU', 'NPU', 'FPGA', 'HDD', 'LLM', 'LLMS', 'ML', 'NLP', 'SDK', 'RAM', 'LED', 'LCD',
  'LTE', 'VPN', 'CDN', 'SQL', 'ERP', 'HPC', 'EDA', 'CUDA', 'CMOS', 'EUV', 'ADAS', 'LIDAR', 'RFID', 'AWS', 'HVAC', 'HVDC',
  'BESS', 'OEM', 'OEMS',
  // finance (16)
  'ROE', 'ROI', 'ROIC', 'EBIT', 'CAPEX', 'OPEX', 'ARPU', 'YOY', 'YTD', 'TTM', 'GAAP', 'IFRS', 'AUM', 'REIT', 'REITS', 'ESG',
  // places (4)
  'NYC', 'UAE', 'APAC', 'EMEA',
]);
