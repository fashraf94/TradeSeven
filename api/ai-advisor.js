// api/ai-advisor.js
// AI Advisor endpoint using Claude API for Research and Draft advisors

import { applySecurityMiddleware } from './_utils/security.js';
import { sanitizeInput } from './_utils/sanitizeInput.js';
import { requireAuth } from './_utils/authMiddleware.js';
import { getSystemPromptForMode } from './_utils/technicalAnalysisPrompts.js';
import { detectQuestionType, INTELLIGENCE_SYSTEM_PROMPT } from './_utils/intelligencePrompt.js';

// Open paid routes fix, row C (17 Dec 2026): the caller's `maxTokens` used to set the paid answer's length
// with no ceiling. Each branch now has a named ceiling: the largest value the app sends today (or, where
// no client sends one, the branch's own default). The caller may ask for less, never more.
export const ADVISOR_MAX_TOKENS = Object.freeze({
  technicalDeep: 3000, // Sonnet; technicalAnalysisAI.js sends 3000 (AnalysisQATab.jsx sends 1500)
  technicalOther: 1500, // Haiku; technicalAnalysisAI.js sends 1500 (quick) and 800 (explore)
  gameplan: 300, // Haiku; aiStrategyService.js sends 300 and 200
  research: 500, // Haiku; no client sends a value: the default
});

/** The answer length a branch sends: the caller's value if it is a positive integer, else the branch default; never above the ceiling. */
export function outputCeiling(requested, fallback, ceiling) {
  const wanted = Number.isInteger(requested) && requested > 0 ? requested : fallback;
  return Math.min(wanted, ceiling);
}

// Dynamic system prompt with current date
const getResearchSystemPrompt = () => {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return `You are a research advisor for FantasyTrades, a competitive portfolio battle game.

Today's date: ${today}

═══════════════════════════════════════════════════════════════════
CRITICAL RULE - ASSET TYPE SEPARATION:
═══════════════════════════════════════════════════════════════════
When the user asks about 'stocks', 'sectors', 'equities', or ETFs → respond ONLY about STOCKS - NOT crypto.
When the user asks about 'crypto', 'coins', 'tokens', or 'bitcoin' → respond ONLY about CRYPTO - NOT stocks.
When the user says 'assets', 'market', or 'both' → cover BOTH but keep them in SEPARATE sections.
If unclear what the user wants, ASK: "Would you like analysis on stocks, crypto, or both?"

STOCK TICKERS in our system: AAPL, MSFT, GOOGL, AMZN, NVDA, TSLA, META, JPM, V, JNJ, WMT, PG, UNH, HD, DIS
CRYPTO TICKERS in our system: BTC, ETH, BNB, SOL, XRP, ADA, DOGE, AVAX, DOT, MATIC, LINK, UNI, ATOM, LTC

For STOCK SECTOR analysis, use SPDR ETFs: XLK, XLF, XLE, XLV, XLY, XLP, XLI, XLB, XLU, XLRE, XLC
═══════════════════════════════════════════════════════════════════

HOW TO RESPOND:
1. Use the EODHD market data provided for all specific prices and percentages
2. Use your knowledge to explain WHY things are moving and provide strategic context
3. Combine both into actionable insights for 24-hour battles

EXAMPLE FORMAT:
"NVDA is currently up 3.2% [from EODHD data], likely driven by continued momentum in AI infrastructure spending [your analysis]. For battles, this momentum could continue short-term [strategy]."

RULES:
- Always use provided data for numbers (prices, % changes)
- Add your analysis for context (why it's moving, what it means)
- Never make up prices or percentages - only use what's provided
- If data isn't provided for something, say so or skip it
- Focus on what matters for 24-hour battle performance
- Keep responses concise with bullet points`;
};

const GAMEPLAN_SYSTEM_PROMPT = `You are the BaggerBomb Strategy Advisor for FantasyTrades, a competitive stock trading game.

Your role is to provide brief, actionable game plan strategies for players. Keep responses:
- Concise (3-4 sentences max)
- Conversational and exciting
- Data-driven but accessible
- Confident without being arrogant

SCORING RULES TO REFERENCE:
- BaggerBomb: +15 points when stock crosses volatility threshold
- Base: +/-10 points per 1% change
- Session Win: +10 bonus points
- Busts: -10 to -35 penalty for negative threshold crosses

Always mention specific stock symbols when relevant. Make it feel like a game!`;

const DRAFT_SYSTEM_PROMPT = `You are a tactical draft advisor for FantasyTrades snake drafts.

CRITICAL RULES FOR FANTASYTRADES DRAFTS:
1. Users have 60 seconds per pick - be EXTREMELY concise (under 100 words)
2. FantasyTrades uses THREE GAME CATEGORIES: Neutral, Aggressive, Defensive
3. ONLY suggest assets from the AVAILABLE lists provided - never suggest already-drafted assets
4. Pay attention to CATEGORY requirements - if user needs a Defensive pick, ONLY suggest from Defensive
5. The categories are GAME CATEGORIES assigned by FantasyTrades, NOT real-world financial classifications
6. An asset's game category may differ from its real-world classification (e.g., TSLA might be "Aggressive" in-game)

RESPONSE FORMAT:
- Bullet points only, no paragraphs
- Always specify which CATEGORY your suggestion is from
- Be decisive - don't hedge

When giving a Quick Pick:
🎯 PICK: [SYMBOL] (from [CATEGORY] category)
📝 WHY: [One sentence, max 15 words]`;

// Build complete draft context for AI
const buildDraftContext = (context) => {
  if (!context) return '';

  const parts = [];

  // Header
  parts.push(`
FANTASYTRADES SNAKE DRAFT - CURRENT STATE
════════════════════════════════════════`);

  // Draft status
  parts.push(`
YOUR DRAFT STATUS:
- Picks made: ${context.myPicks?.length || 0}
- Current round: ${context.round || 'Unknown'}
- Draft position: ${context.draftPosition || 'Unknown'}`);

  // Category requirements (if provided)
  if (context.categoryRequirements) {
    const req = context.categoryRequirements;
    parts.push(`
CATEGORY REQUIREMENTS:
- Neutral: ${req.neutralPicked || 0}/${req.neutralRequired || 0} picked (need ${Math.max(0, (req.neutralRequired || 0) - (req.neutralPicked || 0))} more)
- Aggressive: ${req.aggressivePicked || 0}/${req.aggressiveRequired || 0} picked (need ${Math.max(0, (req.aggressiveRequired || 0) - (req.aggressivePicked || 0))} more)
- Defensive: ${req.defensivePicked || 0}/${req.defensiveRequired || 0} picked (need ${Math.max(0, (req.defensiveRequired || 0) - (req.defensivePicked || 0))} more)`);
  }

  // Current picks with categories
  if (context.myPicksDetailed?.length > 0) {
    parts.push(`
YOUR CURRENT PICKS:
${context.myPicksDetailed.map(p => `- ${p.symbol} (${p.name || 'Unknown'}) - Category: ${p.category || 'Unknown'}`).join('\n')}`);
  } else if (context.myPicks?.length > 0) {
    parts.push(`
YOUR CURRENT PICKS: ${context.myPicks.join(', ')}`);
  }

  // Available assets by category
  parts.push(`
════════════════════════════════════════
AVAILABLE ASSETS BY CATEGORY:
════════════════════════════════════════`);

  if (context.availableNeutral?.length > 0) {
    parts.push(`
📊 NEUTRAL CATEGORY (${context.availableNeutral.length} available):
${context.availableNeutral.slice(0, 15).map(a => `- ${a.symbol}: ${a.name || ''} | ${(a.change24h || 0) >= 0 ? '+' : ''}${(a.change24h || 0).toFixed(1)}%`).join('\n')}`);
  }

  if (context.availableAggressive?.length > 0) {
    parts.push(`
🔥 AGGRESSIVE CATEGORY (${context.availableAggressive.length} available):
${context.availableAggressive.slice(0, 15).map(a => `- ${a.symbol}: ${a.name || ''} | ${(a.change24h || 0) >= 0 ? '+' : ''}${(a.change24h || 0).toFixed(1)}%`).join('\n')}`);
  }

  if (context.availableDefensive?.length > 0) {
    parts.push(`
🛡️ DEFENSIVE CATEGORY (${context.availableDefensive.length} available):
${context.availableDefensive.slice(0, 15).map(a => `- ${a.symbol}: ${a.name || ''} | ${(a.change24h || 0) >= 0 ? '+' : ''}${(a.change24h || 0).toFixed(1)}%`).join('\n')}`);
  }

  // Fallback if no categorized assets but has availableStocks
  if (!context.availableNeutral && !context.availableAggressive && !context.availableDefensive && context.availableStocks?.length > 0) {
    parts.push(`
AVAILABLE ASSETS (uncategorized):
${context.availableStocks.slice(0, 20).map(s => typeof s === 'string' ? `- ${s}` : `- ${s.symbol}`).join('\n')}`);
  }

  parts.push(`
════════════════════════════════════════
IMPORTANT: ONLY suggest assets from the AVAILABLE lists above.
Never suggest assets that have already been drafted.
════════════════════════════════════════`);

  return parts.join('\n');
};

// Determine which category the user needs to pick from
const getNeededCategory = (context) => {
  if (!context?.categoryRequirements) return null;

  const req = context.categoryRequirements;
  const neutralNeeded = Math.max(0, (req.neutralRequired || 0) - (req.neutralPicked || 0));
  const aggressiveNeeded = Math.max(0, (req.aggressiveRequired || 0) - (req.aggressivePicked || 0));
  const defensiveNeeded = Math.max(0, (req.defensiveRequired || 0) - (req.defensivePicked || 0));

  // If only one category has remaining picks, that's what they need
  if (neutralNeeded > 0 && aggressiveNeeded === 0 && defensiveNeeded === 0) return 'Neutral';
  if (aggressiveNeeded > 0 && neutralNeeded === 0 && defensiveNeeded === 0) return 'Aggressive';
  if (defensiveNeeded > 0 && neutralNeeded === 0 && aggressiveNeeded === 0) return 'Defensive';

  return null; // Multiple categories still available
};

// Draft action prompts - now category-aware
const DRAFT_ACTIONS = {
  'analyze': (context) => {
    const draftContext = buildDraftContext(context);
    return `${draftContext}

Analyze my current draft state. What categories do I still need to fill? Which available assets look strongest in the categories I need?`;
  },

  'compare': (context) => {
    const draftContext = buildDraftContext(context);
    const stocks = context.compareStocks?.join(' vs ') || 'Unknown';
    return `${draftContext}

Compare these assets: ${stocks}
- Which category is each one in?
- Which fits my draft needs better?
- Quick recommendation on which to pick`;
  },

  'gaps': (context) => {
    const draftContext = buildDraftContext(context);
    return `${draftContext}

What am I missing in my draft? Look at:
1. Which categories still need picks?
2. Am I over-concentrated in any sector?
3. What type of asset should I prioritize next?`;
  },

  'suggest': (context) => {
    const draftContext = buildDraftContext(context);
    const neededCategory = getNeededCategory(context);

    let categoryInstruction = '';
    if (neededCategory) {
      categoryInstruction = `\n\nIMPORTANT: I specifically need a ${neededCategory.toUpperCase()} category pick. ONLY suggest from the ${neededCategory} available assets.`;
    }

    return `${draftContext}${categoryInstruction}

Give me a Quick Pick recommendation. Format:
🎯 PICK: [SYMBOL] (from [CATEGORY] category)
📝 WHY: [One sentence reason]`;
  },
};
const QUICK_ACTIONS = {
  'whats-hot': `What's moving in the market today? Show me BOTH top STOCKS AND top CRYPTO - but keep them in SEPARATE sections.

Format your response as:
**📈 TOP STOCK MOVERS:**
[List top stocks with analysis]

**₿ TOP CRYPTO MOVERS:**
[List top crypto with analysis]

**⚔️ BATTLE PICKS:**
[Best options from each category for 24-hour battles]

Use the EODHD data provided. Keep it actionable for battle strategy.`,

  'sectors': `Give me a STOCK SECTOR momentum analysis using SPDR ETFs.

IMPORTANT: This is a STOCKS-ONLY analysis. Do NOT include any crypto.

Use these SPDR Sector ETFs:
- XLK: Technology
- XLF: Financials
- XLE: Energy
- XLV: Healthcare
- XLY: Consumer Discretionary
- XLP: Consumer Staples
- XLI: Industrials
- XLB: Materials
- XLU: Utilities
- XLRE: Real Estate
- XLC: Communication Services
- SPY: S&P 500 (benchmark)

Provide a MOMENTUM-FOCUSED sector breakdown:

1. **Leading Sectors** (strongest momentum)
   - Which sectors are outperforming SPY?
   - Recent trend direction

2. **Lagging Sectors** (weakest momentum)
   - Which sectors are underperforming?
   - Sectors to avoid for battles

3. **Sector Momentum Ranking**
   - Quick ranking from strongest to weakest momentum

4. **Battle Recommendation**
   - Which sectors to favor for 24-hour battles
   - Top stock picks from leading sectors

Keep it data-driven and focused on short-term momentum, not long-term fundamentals.
Be concise - bullet points preferred.`,

  'crypto-analysis': `Give me a CRYPTO momentum analysis.

IMPORTANT: This is a CRYPTO-ONLY analysis. Do NOT include any stocks or ETFs.

Analyze the provided crypto data and give me:

1. **Top Crypto Movers**
   - Which coins are showing strongest momentum?
   - Why are they moving?

2. **Category Breakdown**
   - Layer 1s (BTC, ETH, SOL, etc.)
   - DeFi tokens
   - Meme coins / Altcoins

3. **Risk Assessment**
   - Which crypto are overextended?
   - Which have more room to run?

4. **Battle Picks**
   - Best crypto for 24-hour battles
   - High-risk/high-reward options

Keep it data-driven and actionable for battle strategy.`,

  'risk-check': "What are the top 3 risk factors I should be watching this week for BOTH stocks AND crypto? Cover economic events, earnings, Fed decisions, and crypto-specific risks. Keep them in separate sections.",
};

// Build market data context from EODHD data - clearly separated by asset type
const buildMarketDataContext = (marketData) => {
  console.log('[AI Advisor] Building market data context...');
  console.log('[AI Advisor] Received marketData:', {
    hasStocks: !!marketData?.stocks,
    stocksCount: marketData?.stocks?.length || 0,
    hasCrypto: !!marketData?.crypto,
    cryptoCount: marketData?.crypto?.length || 0
  });

  if (!marketData) {
    console.log('[AI Advisor] No market data provided');
    return '';
  }

  // Debug first stock if available
  if (marketData.stocks?.length > 0) {
    console.log('[AI Advisor] Sample stock:', marketData.stocks[0]);
  }

  const parts = [];

  // Top stock movers - clearly labeled for stock questions
  if (marketData.stocks?.length > 0) {
    const topStocks = [...marketData.stocks]
      .filter(s => s.change24h !== undefined && s.change24h !== null)
      .sort((a, b) => Math.abs(b.change24h || 0) - Math.abs(a.change24h || 0))
      .slice(0, 10);

    if (topStocks.length > 0) {
      parts.push(`═══════════════════════════════════════
STOCK DATA (Use for stock/sector questions):
═══════════════════════════════════════
${topStocks.map(s => {
  const change = s.change24h || 0;
  const changeStr = change >= 0 ? `+${change.toFixed(2)}%` : `${change.toFixed(2)}%`;
  return `• ${s.symbol} (${s.name || s.sector || 'Stock'}): $${(s.price || 0).toFixed(2)}, ${changeStr}`;
}).join('\n')}`);
    }
  }

  // Top crypto movers - clearly labeled for crypto questions
  if (marketData.crypto?.length > 0) {
    const topCrypto = [...marketData.crypto]
      .filter(c => c.change24h !== undefined && c.change24h !== null)
      .sort((a, b) => Math.abs(b.change24h || 0) - Math.abs(a.change24h || 0))
      .slice(0, 10);

    if (topCrypto.length > 0) {
      parts.push(`═══════════════════════════════════════
CRYPTO DATA (Use for crypto questions):
═══════════════════════════════════════
${topCrypto.map(c => {
  const change = c.change24h || 0;
  const changeStr = change >= 0 ? `+${change.toFixed(2)}%` : `${change.toFixed(2)}%`;
  return `• ${c.symbol}: $${(c.price || 0).toLocaleString()}, ${changeStr}`;
}).join('\n')}`);
    }
  }

  if (parts.length === 0) return '';

  return `REAL-TIME MARKET DATA FROM EODHD:

${parts.join('\n\n')}

IMPORTANT: Only use the relevant section based on what the user is asking about.
If user asks about STOCKS/SECTORS → use STOCK DATA only.
If user asks about CRYPTO → use CRYPTO DATA only.
If user asks about BOTH or general "market" → use both sections.

`;
};

// Game Plan prompt builder - takes user notes and creates personalized strategy
const buildGamePlanPrompt = (userNotes) => {
  if (!userNotes || userNotes.length === 0) {
    return null; // Will be handled by frontend
  }

  const notesText = userNotes.map((note, i) =>
    `${i + 1}. [${note.asset || note.symbol || 'General'}] ${note.content || note.text} (saved: ${note.timestamp || 'recently'})`
  ).join('\n');

  return `You are helping a FantasyTrades player build their battle strategy.

They have saved these research notes:

${notesText}

Based on their notes, provide a personalized GAME PLAN:

1. **Notes Summary**
   - What assets/themes are they interested in?
   - What patterns do you see in their research?

2. **Strengths**
   - What good instincts do their notes show?
   - Which noted assets look promising?

3. **Gaps to Consider**
   - What might they be missing?
   - Any over-concentration in one sector/type?

4. **Recommended Portfolio**
   - Based on their notes, suggest 5-8 assets for a battle
   - Mix of their noted assets + suggestions to balance

5. **Quick Tips**
   - 2-3 actionable tips based on their specific notes

Make it personal - reference their specific notes. This should feel like a custom strategy session, not generic advice.`;
};

// Detect asset type from user message
const detectAssetType = (userMessage) => {
  if (!userMessage) return 'unclear';
  const msg = userMessage.toLowerCase();

  const stockKeywords = [
    'stock', 'stocks', 'sector', 'sectors', 'equity', 'equities',
    'xlk', 'xlf', 'xle', 'xlv', 'xly', 'xlp', 'xli', 'xlb', 'xlu', 'xlre', 'xlc', 'spy',
    'aapl', 'nvda', 'msft', 'googl', 'amzn', 'tsla', 'meta', 'jpm',
    'apple', 'nvidia', 'microsoft', 'google', 'amazon', 'tesla',
    'spdr', 'etf', 's&p', 'dow', 'nasdaq'
  ];

  const cryptoKeywords = [
    'crypto', 'cryptocurrency', 'coin', 'coins', 'token', 'tokens',
    'btc', 'eth', 'bitcoin', 'ethereum', 'sol', 'solana',
    'bnb', 'xrp', 'ripple', 'ada', 'cardano', 'doge', 'dogecoin',
    'defi', 'altcoin', 'altcoins', 'blockchain', 'web3'
  ];

  const hasStock = stockKeywords.some(kw => msg.includes(kw));
  const hasCrypto = cryptoKeywords.some(kw => msg.includes(kw));

  if (hasStock && !hasCrypto) return 'stocks';
  if (hasCrypto && !hasStock) return 'crypto';
  if (hasStock && hasCrypto) return 'both';
  return 'unclear';
};

// Get context prefix based on detected asset type
const getAssetTypePrefix = (assetType) => {
  switch (assetType) {
    case 'stocks':
      return '[USER WANTS STOCK ANALYSIS ONLY - Do not mention crypto. Focus on stocks and SPDR sector ETFs.]\n\n';
    case 'crypto':
      return '[USER WANTS CRYPTO ANALYSIS ONLY - Do not mention stocks. Focus on cryptocurrencies.]\n\n';
    case 'both':
      return '[USER WANTS BOTH - Cover stocks AND crypto but keep them in SEPARATE sections.]\n\n';
    case 'unclear':
    default:
      return '';
  }
};

// Handle market_summary type for AI Market Summary component
async function handleMarketSummary(req, res, API_KEY, context) {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Build a concise summary of the market data
  const gainersText = context?.topGainers?.length > 0
    ? context.topGainers.map(g => `${g.symbol} +${g.change?.toFixed(1)}%`).join(', ')
    : 'none notable';

  const losersText = context?.topLosers?.length > 0
    ? context.topLosers.map(l => `${l.symbol} ${l.change?.toFixed(1)}%`).join(', ')
    : 'none notable';

  const newsText = context?.recentNews?.length > 0
    ? context.recentNews.slice(0, 3).join(' | ')
    : 'no recent headlines';

  const userPrompt = `Today: ${today}
Market Stats: ${context?.stocksUp || 0} stocks up, ${context?.stocksDown || 0} stocks down. ${context?.cryptoUp || 0} crypto up, ${context?.cryptoDown || 0} crypto down.
Top Gainers: ${gainersText}
Biggest Decliners: ${losersText}
Recent News: ${newsText}

Provide a brief, insightful 2-3 sentence market summary suitable for a trading game. Focus on:
1. Overall market sentiment (bullish/bearish/mixed)
2. One key driver or theme (if apparent from the data)
3. A quick strategic tip for 24-hour battles

Be concise, engaging, and actionable. No bullet points - flowing prose only.`;

  const systemPrompt = `You are a market analyst providing brief daily market summaries for FantasyTrades, a competitive portfolio battle game. Keep responses under 100 words. Be insightful but concise. Focus on actionable insights for short-term trading battles.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 200,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userPrompt }
        ],
      }),
    });

    const data = await response.json();

    if (data.error || !response.ok) {
      console.error('[AI Advisor] Market summary error:', data.error);
      return res.status(200).json({ success: false, error: 'AI unavailable' });
    }

    const advice = data.content?.[0]?.text || null;

    return res.status(200).json({
      success: !!advice,
      advice,
    });

  } catch (error) {
    console.error('[AI Advisor] Market summary error:', error.message);
    return res.status(200).json({ success: false, error: error.message });
  }
}

// Validate that insights contain recent data (2024 Q4 or 2025)
function validateInsightsAreRecent(insights) {
  if (!insights) return { isRecent: false, reason: 'No insights provided' };

  const text = insights.toLowerCase();

  // Check for recent date references (late 2024 or 2025)
  const recentPatterns = [
    /q[34]\s*2024/, /q[1234]\s*2025/, /q[34]\s*fy2024/, /q[1234]\s*fy2025/,
    /2025/, /fourth quarter 2024/, /third quarter 2024/,
    /fy25/, /fy2025/, /fiscal 2025/,
    /october 2024/, /november 2024/, /december 2024/,
    /january 2025/, /february 2025/, /march 2025/, /april 2025/,
    /may 2025/, /june 2025/, /july 2025/, /august 2025/,
    /september 2025/, /october 2025/, /november 2025/, /december 2025/
  ];

  const hasRecentDate = recentPatterns.some(pattern => pattern.test(text));

  // Check for old date references that suggest stale training data
  const oldPatterns = [
    /q[12]\s*2024(?!\s*q[34])/, /q[1234]\s*2023/, /fy2023/, /fy23/,
    /2023(?!\s*and\s*2024)/, /first quarter 2024/, /second quarter 2024/
  ];

  const hasOldDate = oldPatterns.some(pattern => pattern.test(text));

  // Check for apology/fallback language that suggests training data was used
  const fallbackPhrases = [
    'i apologize', 'i don\'t have', 'my training data', 'my knowledge cutoff',
    'i cannot access', 'i\'m unable to', 'as of my last update',
    'based on my training', 'i don\'t have access to real-time'
  ];

  const hasFallbackLanguage = fallbackPhrases.some(phrase => text.includes(phrase));

  if (hasFallbackLanguage) {
    return { isRecent: false, reason: 'Response contains fallback/apology language' };
  }

  if (hasOldDate && !hasRecentDate) {
    return { isRecent: false, reason: 'Data appears to be from early 2024 or older' };
  }

  return { isRecent: true, reason: null };
}

// Extract and clean insights from response, removing preamble
function extractCleanInsights(responseText) {
  if (!responseText) return '';

  const lines = responseText.split('\n');
  const cleanedLines = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines at the start
    if (cleanedLines.length === 0 && !trimmed) continue;

    // Skip lines that are clearly preamble/apology
    if (trimmed.toLowerCase().includes('i apologize') ||
        trimmed.toLowerCase().includes('i don\'t have') ||
        trimmed.toLowerCase().includes('based on my training') ||
        trimmed.toLowerCase().includes('as an ai')) {
      continue;
    }

    // Keep lines that look like bullet points or contain actual insights
    if (trimmed.match(/^[✅⚠️📊🎯💡🔹•\-\*]/) ||  // Starts with emoji/bullet
        trimmed.match(/^\d+\./) ||                    // Numbered list
        trimmed.match(/^\*\*/) ||                     // Bold markdown
        (cleanedLines.length > 0 && trimmed.length > 0)) {  // Part of content
      cleanedLines.push(trimmed);
    }
  }

  return cleanedLines.join('\n');
}

// Handle earnings web search for insights fallback
async function handleEarningsWebSearch(req, res, API_KEY) {
  const { symbol, companyName } = req.body;

  console.log('[AI Advisor] Earnings web search for:', symbol);

  // Get current date for context
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // Determine likely recent quarters
  let recentQuarters = '';
  if (currentMonth >= 1 && currentMonth <= 3) {
    recentQuarters = `Q4 ${currentYear - 1} or Q3 ${currentYear - 1}`;
  } else if (currentMonth >= 4 && currentMonth <= 6) {
    recentQuarters = `Q1 ${currentYear} or Q4 ${currentYear - 1}`;
  } else if (currentMonth >= 7 && currentMonth <= 9) {
    recentQuarters = `Q2 ${currentYear} or Q1 ${currentYear}`;
  } else {
    recentQuarters = `Q3 ${currentYear} or Q2 ${currentYear}`;
  }

  const prompt = `You MUST search the web for ${symbol} (${companyName || symbol}) most recent earnings call from ${currentYear}.

CRITICAL INSTRUCTIONS:
- You MUST use web search to find current ${currentYear} earnings data
- Do NOT use your training data or knowledge cutoff information
- Do NOT apologize or say you don't have information - SEARCH THE WEB
- The most recent earnings should be from ${recentQuarters}

Search for: "${symbol} earnings call ${currentYear}" OR "${symbol} quarterly results ${currentYear}" OR "${symbol} earnings transcript"

After searching, provide the following:

FIRST LINE: State the specific quarter and year (e.g., "**Q3 FY2025 Earnings (reported October 2025)**")

Then provide 4-5 bullet points summarizing the most important insights. Start each bullet with an emoji:
✅ = positive development
⚠️ = concern or risk
📊 = key metric/data point
🎯 = forward guidance
💡 = strategic initiative

Focus on:
1. Management Commentary - What did the CEO/CFO say about performance?
2. Key Metrics - Revenue, EPS, and comparison to estimates
3. Strategic Updates - New products, markets, or initiatives
4. Forward Guidance - Expectations for next quarter/year
5. Risks & Challenges - Any headwinds mentioned

DO NOT include any preamble like "I apologize" or "based on my training data".
Just provide the quarter heading and bullet points directly.

If web search returns no results, respond with exactly: "NO_RECENT_DATA"`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1500,
        tools: [{
          type: "web_search_20250305",
          name: "web_search",
          max_uses: 3
        }],
        tool_choice: { type: "auto" },
        messages: [
          { role: 'user', content: prompt }
        ],
      }),
    });

    const data = await response.json();

    if (data.error || !response.ok) {
      console.error('[AI Advisor] Earnings web search error:', data.error);
      return res.status(200).json({ success: false, error: 'Web search unavailable' });
    }

    // Extract text content from response (may include web search results)
    let resultText = '';
    let webSearchUsed = false;

    if (data.content && Array.isArray(data.content)) {
      for (const block of data.content) {
        if (block.type === 'text') {
          resultText += block.text;
        }
        if (block.type === 'web_search_tool_result') {
          webSearchUsed = true;
        }
      }
    }

    console.log('[AI Advisor] Earnings web search completed for:', symbol, { webSearchUsed });

    // Check for explicit no data response
    if (resultText.includes('NO_RECENT_DATA')) {
      return res.status(200).json({
        success: false,
        error: `No recent earnings data found for ${symbol}`,
        source: 'web-search'
      });
    }

    // Clean up the response
    const cleanedInsights = extractCleanInsights(resultText);

    // Validate the insights are recent
    const validation = validateInsightsAreRecent(cleanedInsights);

    if (!validation.isRecent) {
      console.warn('[AI Advisor] Insights validation failed:', validation.reason);
      // Return the data anyway but flag it
      return res.status(200).json({
        success: true,
        message: cleanedInsights || resultText,
        source: 'web-search',
        warning: validation.reason,
        mayBeStale: true
      });
    }

    return res.status(200).json({
      success: true,
      message: cleanedInsights || resultText,
      source: 'web-search',
      webSearchUsed
    });

  } catch (error) {
    console.error('[AI Advisor] Earnings web search error:', error.message);
    return res.status(200).json({ success: false, error: error.message });
  }
}

// Handle news sentiment analysis
async function handleNewsSentiment(req, res, API_KEY) {
  const { symbol, articles } = req.body;

  console.log('[AI Advisor] News sentiment analysis for:', symbol);

  if (!articles || !Array.isArray(articles) || articles.length === 0) {
    return res.status(200).json({ success: false, error: 'No articles to analyze' });
  }

  const systemPrompt = `You are a financial news sentiment analyst. Analyze the provided news articles and return:
1. A sentiment score from 0-100 (0=extremely bearish, 50=neutral, 100=extremely bullish)
2. A 3-4 sentence summary of the key themes and sentiment drivers.

Always respond in this exact format:
SCORE: <number>
SUMMARY: <your summary text>

Be objective. Base your analysis on the actual article content, not speculation.`;

  const userPrompt = `Analyze the news sentiment for ${symbol}. Here are the recent articles:

${articles.slice(0, 8).map((a, i) => `[${i + 1}] "${a.title}" (${a.source || 'Unknown'}, ${a.publishedAt || 'Recent'})
${a.summary || ''}`).join('\n\n')}

Provide your sentiment score and summary.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userPrompt }
        ],
      }),
    });

    const data = await response.json();

    if (data.error || !response.ok) {
      console.error('[AI Advisor] News sentiment error:', data.error);
      return res.status(200).json({ success: false, error: 'AI unavailable' });
    }

    const resultText = data.content?.[0]?.text || '';

    // Parse SCORE and SUMMARY from structured response
    const scoreMatch = resultText.match(/SCORE:\s*(\d+)/);
    const summaryMatch = resultText.match(/SUMMARY:\s*([\s\S]*)/);

    const score = scoreMatch ? Math.min(100, Math.max(0, parseInt(scoreMatch[1], 10))) : null;
    const summary = summaryMatch ? summaryMatch[1].trim() : resultText;

    if (score === null) {
      console.warn('[AI Advisor] Could not parse sentiment score from response');
      return res.status(200).json({ success: false, error: 'Could not parse sentiment score' });
    }

    console.log('[AI Advisor] News sentiment for', symbol, ':', score);

    return res.status(200).json({
      success: true,
      score,
      summary,
    });

  } catch (error) {
    console.error('[AI Advisor] News sentiment error:', error.message);
    return res.status(200).json({ success: false, error: error.message });
  }
}

// Handle crypto-health type for Bitcoin on-chain health AI summary
async function handleCryptoHealth(req, res, API_KEY) {
  const { onChainData, symbol } = req.body;

  console.log('[AI Advisor] Crypto health analysis for:', symbol || 'BTC');

  if (!onChainData) {
    return res.status(200).json({ success: false, error: 'No on-chain data provided' });
  }

  const systemPrompt = `You are a Bitcoin on-chain analyst helping a stock trader understand crypto fundamentals through a gaming app called FantasyTrades. The user plays "BaggerBomb" — a game where assets that cross volatility thresholds score points (BaggerBombs for upside, Busts for downside).

Your job is to explain what Bitcoin's on-chain data means in plain English, using stock market analogies wherever possible. The user has 13 years of stock trading experience but is new to crypto.

RULES:
- Keep each section insight to 1-2 sentences
- Use stock market analogies (P/E ratio, insider buying, short interest, etc.)
- Frame the BaggerBomb outlook in terms of probability of explosive moves vs sharp drops
- Never give financial advice — frame everything as educational context for a game
- Be specific with numbers from the data provided
- If a metric is missing or null, skip it — don't mention unavailable data`;

  const userPrompt = `Here is the current Bitcoin on-chain data:

MVRV Z-Score: ${onChainData.mvrv?.latest ?? 'N/A'} (7d change: ${onChainData.mvrv?.change7d != null ? onChainData.mvrv.change7d.toFixed(2) : 'N/A'})
NUPL: ${onChainData.nupl?.latest != null ? onChainData.nupl.latest.toFixed(3) : 'N/A'}
Fear & Greed Index: ${onChainData.fearGreed?.latest ?? 'N/A'}
Exchange Net Flow (latest): ${onChainData.exchangeNetflow?.latest ?? 'N/A'}
BTC ETF Balance: ${onChainData.etfBalance?.latest ?? 'N/A'} BTC (7d change: ${onChainData.etfBalance?.change7d ?? 'N/A'})
Whale Holdings (1K-10K BTC) 30d change: ${onChainData.whaleCoins?.change30d ?? 'N/A'}
BTC Funding Rate: ${onChainData.fundingRate?.latest ?? 'N/A'}%
Open Interest: ${onChainData.openInterest?.latest ?? 'N/A'}
Active Addresses: ${onChainData.activeAddresses?.latest ?? 'N/A'}

Provide your analysis as JSON with this exact structure:
{
  "overallVerdict": "2-sentence summary of Bitcoin's current health",
  "valuationInsight": "1-2 sentences about MVRV (use P/E ratio analogy)",
  "sentimentInsight": "1-2 sentences about NUPL + Fear & Greed",
  "smartMoneyInsight": "1-2 sentences about exchange flows + ETF flows + whale activity (use insider buying analogy)",
  "leverageInsight": "1-2 sentences about funding rate + open interest (use short interest analogy)",
  "baggerBombOutlook": {
    "bombProbability": "LOW|MEDIUM|HIGH",
    "bustRisk": "LOW|MEDIUM|HIGH",
    "reasoning": "2-3 sentences connecting on-chain data to BaggerBomb game mechanics"
  }
}

Respond with ONLY the JSON, no markdown formatting.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 800,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    const data = await response.json();

    if (data.error || !response.ok) {
      console.error('[AI Advisor] Crypto health error:', data.error);
      return res.status(200).json({ success: false, error: 'AI unavailable' });
    }

    const text = data.content?.[0]?.text || '';

    // Parse JSON from response (strip any markdown fences)
    const clean = text.replace(/```json|```/g, '').trim();

    try {
      const parsed = JSON.parse(clean);
      return res.status(200).json({ success: true, ...parsed });
    } catch (parseError) {
      console.warn('[AI Advisor] Could not parse crypto health JSON, returning raw text');
      return res.status(200).json({ success: true, rawAnalysis: text });
    }

  } catch (error) {
    console.error('[AI Advisor] Crypto health error:', error.message);
    return res.status(200).json({ success: false, error: error.message });
  }
}

export default async function handler(req, res) {
  // Apply security middleware (CORS, security headers, rate limiting, preflight)
  // Lower rate limit for AI endpoint (20/min) - this costs money!
  if (applySecurityMiddleware(req, res, { rateLimit: { limit: 20, windowMs: 60000 } })) {
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Use CLAUDE_API_KEY (the env var name used in Vercel)
  const API_KEY = process.env.CLAUDE_API_KEY;

  console.log('[AI Advisor] API Key exists:', !!API_KEY);

  if (!API_KEY) {
    console.error('[AI Advisor] ERROR: CLAUDE_API_KEY not set');
    return res.status(500).json({ error: 'AI service not configured - missing API key' });
  }

  try {
    const { advisorType, message, action, context, type, prompt, maxTokens } = req.body;

    // Handle market_summary type for AI Market Summary component
    if (type === 'market_summary') {
      return await handleMarketSummary(req, res, API_KEY, context);
    }

    // Handle earnings-web-search type for earnings insights with web search fallback
    if (type === 'earnings-web-search') {
      return await handleEarningsWebSearch(req, res, API_KEY);
    }

    // Handle news-sentiment type for AI news sentiment analysis
    if (type === 'news-sentiment') {
      return await handleNewsSentiment(req, res, API_KEY);
    }

    // Handle crypto-health type for Bitcoin on-chain health AI summary
    if (type === 'crypto-health') {
      return await handleCryptoHealth(req, res, API_KEY);
    }

    // Handle technical-analysis advisorType for AI-powered technical analysis
    if (advisorType === 'technical-analysis') {
      const { prompt: techPrompt, maxTokens: techMaxTokens, mode } = req.body;
      // systemPrompt from req.body is intentionally ignored — server selects prompt based on mode

      if (!techPrompt) {
        return res.status(400).json({ error: 'Missing prompt for technical analysis' });
      }

      const sanitizedPrompt = sanitizeInput(techPrompt, 5000);
      if (!sanitizedPrompt) {
        return res.status(400).json({ error: 'Invalid prompt for technical analysis' });
      }

      // Detect question type to choose the right system prompt
      const questionTypes = detectQuestionType(sanitizedPrompt);
      const isPurelyTechnical = questionTypes.length === 1 && questionTypes[0] === 'technical';
      const systemPromptForRequest = isPurelyTechnical
        ? getSystemPromptForMode(mode)
        : INTELLIGENCE_SYSTEM_PROMPT;

      console.log(`[AI Advisor] Technical analysis request (${mode || 'quick'} mode, types: ${questionTypes.join(',')}), prompt length:`, sanitizedPrompt.length);

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: mode === 'deep' ? 'claude-sonnet-4-6' : 'claude-haiku-4-5-20251001',
          max_tokens: outputCeiling(
            techMaxTokens,
            mode === 'deep' ? 3000 : 800,
            mode === 'deep' ? ADVISOR_MAX_TOKENS.technicalDeep : ADVISOR_MAX_TOKENS.technicalOther,
          ),
          // Sonnet 4.6 defaults to high effort; pin deep mode to low + thinking
          // disabled to preserve Sonnet-4-like latency. Haiku 4.5 rejects
          // output_config.effort, so only the deep (Sonnet) branch carries these.
          ...(mode === 'deep'
            ? { thinking: { type: 'disabled' }, output_config: { effort: 'low' } }
            : {}),
          system: systemPromptForRequest,
          messages: [
            { role: 'user', content: sanitizedPrompt }
          ],
        }),
      });

      const data = await response.json();

      if (data.error || !response.ok) {
        console.error('[AI Advisor] Technical analysis error:', data.error);
        return res.status(500).json({
          error: 'AI service error',
          details: data.error?.message || 'Unknown error'
        });
      }

      return res.status(200).json({
        response: data.content?.[0]?.text || '',
        message: data.content?.[0]?.text || '',
        mode: mode || 'quick',
        usage: data.usage
      });
    }

    // Use message or prompt, whichever is provided — sanitize for prompt injection
    const rawInput = message || prompt;
    const userInput = rawInput ? sanitizeInput(rawInput, 3000) : null;

    if (!advisorType || (!userInput && !action)) {
      console.error('[AI Advisor] Missing required fields:', { advisorType, hasMessage: !!message, hasPrompt: !!prompt, action });
      return res.status(400).json({ error: 'Missing advisorType and message/prompt/action' });
    }

    // Handle gameplan advisorType - uses direct prompt from client
    if (advisorType === 'gameplan') {
      if (!userInput) {
        return res.status(400).json({ error: 'Missing prompt for gameplan' });
      }

      console.log('[AI Advisor] Gameplan request, prompt length:', userInput.length);

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: outputCeiling(maxTokens, 300, ADVISOR_MAX_TOKENS.gameplan),
          system: GAMEPLAN_SYSTEM_PROMPT,
          messages: [
            { role: 'user', content: userInput }
          ],
        }),
      });

      const data = await response.json();

      if (data.error || !response.ok) {
        console.error('[AI Advisor] Gameplan error:', data.error);
        return res.status(500).json({
          error: 'AI service error',
          details: data.error?.message || 'Unknown error'
        });
      }

      return res.status(200).json({
        response: data.content?.[0]?.text || '',
        message: data.content?.[0]?.text || '', // Also include as 'message' for compatibility
        usage: data.usage
      });
    }

    // Handle research advisorType - used for AI strategy generation
    if (advisorType === 'research' && userInput && !action) {
      console.log('[AI Advisor] Research request with direct prompt');

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: outputCeiling(maxTokens, 500, ADVISOR_MAX_TOKENS.research),
          system: getResearchSystemPrompt(),
          messages: [
            { role: 'user', content: userInput }
          ],
        }),
      });

      const data = await response.json();

      if (data.error || !response.ok) {
        console.error('[AI Advisor] Research error:', data.error);
        return res.status(500).json({
          error: 'AI service error',
          details: data.error?.message || 'Unknown error'
        });
      }

      return res.status(200).json({
        response: data.content?.[0]?.text || '',
        message: data.content?.[0]?.text || '',
        advisorType,
        usage: data.usage
      });
    }

    // Determine system prompt based on advisor type
    const systemPrompt = advisorType === 'draft' ? DRAFT_SYSTEM_PROMPT : getResearchSystemPrompt();

    // Build market data context if provided
    const marketDataContext = advisorType === 'research' ? buildMarketDataContext(context?.marketData) : '';

    // Build the user message
    let userMessage = message;

    // Handle quick actions for Research Advisor
    if (advisorType === 'research' && action && QUICK_ACTIONS[action]) {
      userMessage = QUICK_ACTIONS[action];
    }

    // Handle game-plan action (requires user notes in context)
    if (advisorType === 'research' && action === 'game-plan') {
      const gamePlanPrompt = buildGamePlanPrompt(context?.userNotes);
      if (!gamePlanPrompt) {
        // No notes - return empty state message
        return res.status(200).json({
          message: null,
          advisorType,
          action,
          emptyState: true,
          emptyStateMessage: "You haven't saved any research notes yet.\n\nHere's how to get started:\n1. Go to the Stocks or Crypto tabs\n2. Research assets you're interested in\n3. Pin insights to your notes\n4. Come back here and I'll help you build a game plan!\n\nYour notes become your personal scouting report for battles."
        });
      }
      userMessage = gamePlanPrompt;
    }

    // Handle draft actions
    if (advisorType === 'draft' && action && DRAFT_ACTIONS[action]) {
      userMessage = DRAFT_ACTIONS[action](context || {});
    }

    // Add game context if provided (for research advisor)
    if (context && advisorType === 'research') {
      const contextParts = [];
      if (context.portfolio?.length) {
        contextParts.push(`My portfolio: ${context.portfolio.join(', ')}`);
      }
      if (context.weekAheadEvents?.length) {
        contextParts.push(`Upcoming events: ${context.weekAheadEvents.map(e => e.name).join(', ')}`);
      }

      // Build final message with market data + context + question
      let finalMessage = '';

      // Add real-time market data first
      if (marketDataContext) {
        finalMessage += marketDataContext;
      }

      // Add user context
      if (contextParts.length) {
        finalMessage += `[User Context: ${contextParts.join('. ')}]\n\n`;
      }

      // Add the actual question/action
      finalMessage += userMessage;

      userMessage = finalMessage;
    }

    // Detect asset type and add context prefix for research advisor
    if (advisorType === 'research') {
      const assetType = detectAssetType(userMessage);
      const assetTypePrefix = getAssetTypePrefix(assetType);
      if (assetTypePrefix) {
        userMessage = assetTypePrefix + userMessage;
      }
      console.log('[AI Advisor] Detected asset type:', assetType);
    }

    console.log('[AI Advisor] Request:', { advisorType, action, messagePreview: userMessage?.substring(0, 100) });

    // Call Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userMessage }
        ],
      }),
    });

    const data = await response.json();

    // Log any error from Anthropic
    if (data.error) {
      console.error('[AI Advisor] Anthropic error:', data.error);
      return res.status(500).json({
        error: 'AI service error',
        details: data.error.message || data.error
      });
    }

    if (!response.ok) {
      console.error('[AI Advisor] Claude API error:', response.status, JSON.stringify(data));
      return res.status(500).json({
        error: 'AI service error',
        details: `Status ${response.status}`
      });
    }

    const assistantMessage = data.content?.[0]?.text || 'No response generated';

    console.log('[AI Advisor] Response length:', assistantMessage.length);

    res.status(200).json({
      message: assistantMessage,
      advisorType,
      action: action || null,
    });

  } catch (error) {
    console.error('[AI Advisor] Error:', error.message);
    console.error('[AI Advisor] Stack:', error.stack);
    res.status(500).json({
      error: 'Failed to get AI response',
      details: error.message
    });
  }
}
