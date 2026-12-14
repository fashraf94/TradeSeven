// api/_utils/sharedResearch/shareClassNames.js
//
// Beta task 1.6 (reading company names on the wider list), ruling C7 (the plan's go, Dec 13 2026): ONE NAME, SEVERAL
// SHARE CLASSES, AS DATA. When the model writes a company's name with no symbol, and that name is the one name of the
// company's share classes ("McCormick": MKC and MKC-V), the form's name lookup gives the class named here: the ordinary,
// most traded share (sessionUniverse.js lookupShareClassName). A name that could also mean a company outside the group
// gives none.
//
// The player's sentence is read the other way (form.js companiesNamedBy): a name the classes share names every class of
// the group, and is never refused there. This table is only for a name the model writes.
//
// A group not here stays refused by name and is reached by its symbols: Biglari (BH, BH-A), HEICO (HEI, HEI-A), U-Haul
// (UHAL, UHAL-B), Embotelladora Andina (AKO-A, AKO-B), Liberty Global (LBTYA, LBTYB, LBTYK), Liberty Latin America
// (LILA, LILAK) and Zillow (Z, ZG): which class is the ordinary one is not certain enough to write down. First Bancorp
// (FBNC, FBP) and Blue Owl Capital (OBDC, OWL) are different companies that share a name, never share classes: never here.
//
// The directory gives no share class and no trading volume, so each reason comes from general market knowledge, not from
// a source the repository holds. The founder approves this table at the build's second STOP; no row is added without a
// ruling. sessionUniverse.test.js pins that each row's classes are exactly the listed companies whose name is that name.
//
// DATA ONLY: no import, no code beyond the one frozen array.

/** [the name the classes share, as lookupKeyOf reads it; the ordinary share; every class; why]. */
export const SHARE_CLASS_NAMES = Object.freeze([
  ['alphabet', 'GOOGL', ['GOOG', 'GOOGL'], 'Class A, the voting share. "Google" already gives GOOGL (everydayNames.js), so the name "Alphabet" gives the same share (the plan\'s C7).'],
  ['federal agricultural mortgage', 'AGM', ['AGM', 'AGM-A'], 'AGM is the non-voting Class C share, the one widely traded; AGM-A, the voting Class A, trades thinly.'],
  ['brown forman', 'BF-B', ['BF-A', 'BF-B'], 'BF-B, the non-voting Class B share, is the class in the S&P 500 and the most traded; BF-A is the voting Class A.'],
  ['bio rad laboratories', 'BIO', ['BIO', 'BIO-B'], 'BIO, Class A, is the class widely traded; BIO-B, Class B, trades thinly.'],
  ['greif', 'GEF', ['GEF', 'GEF-B'], 'GEF, Class A, is the class widely traded; GEF-B, Class B, trades less.'],
  ['mccormick', 'MKC', ['MKC', 'MKC-V'], 'MKC, the non-voting common share, is the class in the S&P 500 and the most traded; MKC-V, the voting share, trades thinly.'],
  ['moog', 'MOG-A', ['MOG-A', 'MOG-B'], 'MOG-A, Class A, is the class widely traded; MOG-B, Class B, trades thinly.'],
  ['watsco', 'WSO', ['WSO', 'WSO-B'], 'WSO, the common share, is the class widely traded; WSO-B, Class B, trades thinly.'],
]);
