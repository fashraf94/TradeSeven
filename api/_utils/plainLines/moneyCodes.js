// api/_utils/plainLines/moneyCodes.js
//
// Plain plan ideas, Part B: THE CLOSED LIST OF MONEY CODES (the exam owner's ruling of 28 Dec 2026, section B, point 1,
// and its answer of that evening, which adds CDN and CAN). It is asked in two places (numbers.js):
//   AFTER A DOLLAR FIGURE WHOSE SIZE OR UNIT IS ALREADY READ (backOf; point 1) three capital letters are money when they
//   are on this list, and what is measured when they are not. So "$5 billion HKD" stays another number than "$5 billion",
//   and "$1.2 billion ARR" is $1.2 billion;
//   RIGHT BEFORE A DOLLAR SIGN (whoseDollarBefore; an addition of the build's to point 5) three capital letters say whose
//   dollar it is when they are on this list and are not the US dollar's own. So "CAD $50 million" is no "$50 million", and
//   "EPS $2.50" is $2.50.
// Everywhere else three capitals are read as they were.
//
// WHAT IS ON IT, and nobody chose from it:
//   ISO_4217_CODES     every code of ISO 4217's List One ("current currency and funds"), whole, as its maintenance agency
//                      (SIX) published it on 17 Sep 2026: list-one.xml, read on 28 Dec 2026. The funds, the metals, the
//                      code for tests and the one for "no currency" are in List One, so they are here. A withdrawn code
//                      (BGN, HRK, ANG, ZWL) is not in it, and not here.
//   MORE_MONEY_CODES   five the exam's owner adds, which the news writes and List One does not hold: RMB (the yuan), CNH
//                      (the yuan as it is traded outside China), NTD (the New Taiwan dollar), and CDN and CAN (the Canadian
//                      dollar, whose code in List One is CAD).
// THREE CODES HERE ARE ON numbers.js's LIST OF SHORT WORDS THAT SAY NOTHING (NO_UNIT_WORDS), and no word of that list is
// read as money: "ALL" and "TOP" of List One are read nowhere, as before. "CAN" IS READ wherever "CDN" is, because the
// exam's owner added it by name (saysNothing); only in three capitals: "can" and "Can" are words. WHAT THE TWO COST: where they are no money ("$5 billion CDN revenue" of a
// company that delivers content, "$5 billion CAN bus chips") the plain line falls back to today's words.
//
// moneyCodes.test.js holds the list's size and its hash. A change here changes what `number` refuses and which case the
// Plans tab's row is in; after the held-out pass it spends the held-out side (the go, B9), so ask before it.
// Pure: a list and a question.

/** List One, as published on 17 Sep 2026: 178 codes, by their letters. */
export const ISO_4217_CODES = Object.freeze([
  'AED', 'AFN', 'ALL', 'AMD', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN',
  'BAM', 'BBD', 'BDT', 'BHD', 'BIF', 'BMD', 'BND', 'BOB', 'BOV', 'BRL', 'BSD', 'BTN', 'BWP', 'BYN', 'BZD',
  'CAD', 'CDF', 'CHE', 'CHF', 'CHW', 'CLF', 'CLP', 'CNY', 'COP', 'COU', 'CRC', 'CUP', 'CVE', 'CZK',
  'DJF', 'DKK', 'DOP', 'DZD', 'EGP', 'ERN', 'ETB', 'EUR', 'FJD', 'FKP', 'GBP', 'GEL', 'GHS', 'GIP', 'GMD', 'GNF', 'GTQ', 'GYD',
  'HKD', 'HNL', 'HTG', 'HUF', 'IDR', 'ILS', 'INR', 'IQD', 'IRR', 'ISK', 'JMD', 'JOD', 'JPY',
  'KES', 'KGS', 'KHR', 'KMF', 'KPW', 'KRW', 'KWD', 'KYD', 'KZT', 'LAK', 'LBP', 'LKR', 'LRD', 'LSL', 'LYD',
  'MAD', 'MDL', 'MGA', 'MKD', 'MMK', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR', 'MWK', 'MXN', 'MXV', 'MYR', 'MZN',
  'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD', 'OMR', 'PAB', 'PEN', 'PGK', 'PHP', 'PKR', 'PLN', 'PYG', 'QAR', 'RON', 'RSD', 'RUB', 'RWF',
  'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP', 'SLE', 'SOS', 'SRD', 'SSP', 'STN', 'SVC', 'SYP', 'SZL',
  'THB', 'TJS', 'TMT', 'TND', 'TOP', 'TRY', 'TTD', 'TWD', 'TZS', 'UAH', 'UGX', 'USD', 'USN', 'UYI', 'UYU', 'UYW', 'UZS',
  'VED', 'VES', 'VND', 'VUV', 'WST',
  'XAD', 'XAF', 'XAG', 'XAU', 'XBA', 'XBB', 'XBC', 'XBD', 'XCD', 'XCG', 'XDR', 'XOF', 'XPD', 'XPF', 'XPT', 'XSU', 'XTS', 'XUA', 'XXX',
  'YER', 'ZAR', 'ZMW', 'ZWG',
]);

/** Five more, by the exam owner's two rulings of 28 Dec 2026. */
export const MORE_MONEY_CODES = Object.freeze(['RMB', 'CNH', 'NTD', 'CDN', 'CAN']);

export const MONEY_CODES = Object.freeze([...ISO_4217_CODES, ...MORE_MONEY_CODES]);
const ON_THE_LIST = new Set(MONEY_CODES);

/** Are these three capital letters, as they are written, a money code of the list? */
export const isMoneyCode = (letters) => ON_THE_LIST.has(letters);
