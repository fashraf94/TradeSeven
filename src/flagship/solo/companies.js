// src/flagship/solo/companies.js
//
// THE FORTY COMPANIES in play in a week against the computer, and the ten funds
// a plan can look at. Only what stays the same from week to week is here; where
// a stock stands comes from the week itself.
//
// The lines about the companies, how good each business is and what Shadow has
// studied are the sample's own: plain descriptions written for the mockup, not
// research, and nobody has checked them. The preview says so.
//
//   groups        what it belongs to; the first is the one it counts for
//   fund          the fund of its sector, as the app's own lists have it (api/_utils/rankingConfig.js and researchDirectory.js)
//   studied       how many times Shadow has read up on it
//   quality       how good the business is, 0 to 100
//   fact ... watch  what Shadow knows, and what a night of study brings back

export const GROUPS = Object.freeze({
  power: 'power', chips: 'chips', soft: 'software', shop: 'shopping', care: 'health care',
  money: 'banks and money', oil: 'oil', build: 'heavy industry', steady: 'everyday brands',
});

export const COMPANIES = Object.freeze([
  { symbol: 'GEV', name: 'GE Vernova', groups: ['power'], fund: 'XLI', studied: 3, quality: 72,
    fact: 'Makes the turbines data centers wait for.', drives: 'Data centers need power faster than the grid can add it.', size: 'Gas turbines and grid gear are most of what it sells.', slows: 'It can only build so many turbines a year.', watch: 'New turbine orders' },
  { symbol: 'VST', name: 'Vistra', groups: ['power'], fund: 'XLU', studied: 2, quality: 66,
    fact: 'Sells power where data centers are going up.', drives: 'Data centers want power that runs day and night.', size: 'It owns gas and nuclear plants, so higher power prices reach it fast.', slows: 'New plants open, or rules cap what power can cost.', watch: 'Power deals with big tech' },
  { symbol: 'ETN', name: 'Eaton', groups: ['power'], fund: 'XLI', studied: 1, quality: 86,
    fact: 'Makes the gear that feeds a data center.', drives: 'Every data center needs switches, breakers and backup power.', size: 'Electrical gear is most of its sales.', slows: 'Big tech builds fewer data centers.', watch: 'How many orders are waiting' },
  { symbol: 'CEG', name: 'Constellation Energy', groups: ['power'], fund: 'XLU', studied: 0, quality: 78,
    fact: 'Runs nuclear plants. Big tech buys the power.', drives: 'Big tech signs long deals for nuclear power.', size: 'It runs more nuclear plants than anyone else in the country.', slows: 'Regulators push back on power deals that skip the grid.', watch: 'New long power deals' },
  { symbol: 'PWR', name: 'Quanta Services', groups: ['power'], fund: 'XLI', studied: 0, quality: 78,
    fact: 'Builds the power lines.', drives: 'Power companies are adding lines for all the new demand.', size: 'Building for power companies is most of its work.', slows: 'Permits take years, and skilled crews are hard to find.', watch: 'How many orders are waiting' },
  { symbol: 'NRG', name: 'NRG Energy', groups: ['power'], fund: 'XLU', studied: 0, quality: 64,
    fact: 'Sells power in Texas, where the data centers are going.', drives: 'Texas needs more power every year.', size: 'It sells power to homes and businesses, most of all in Texas.', slows: 'A mild summer, or many new plants in Texas.', watch: 'Texas power prices' },
  { symbol: 'NVDA', name: 'Nvidia', groups: ['chips'], fund: 'XLK', studied: 0, quality: 92,
    fact: 'Makes the chips AI runs on.', drives: 'Almost everyone building AI buys its chips first.', size: 'Data center chips are most of its sales.', slows: 'Its biggest customers design their own chips.', watch: 'What big tech plans to spend' },
  { symbol: 'AMD', name: 'AMD', groups: ['chips'], fund: 'XLK', studied: 0, quality: 78,
    fact: 'The second choice in AI chips.', drives: 'Big buyers want a second source for AI chips.', size: 'Data center chips are its biggest business.', slows: 'Buyers stay with Nvidia because the software is easier.', watch: 'New AI chip customers' },
  { symbol: 'AVGO', name: 'Broadcom', groups: ['chips', 'power'], fund: 'XLK', studied: 0, quality: 88,
    fact: 'Makes custom AI chips for the giants.', drives: 'Big tech pays it to design custom AI chips.', size: 'AI chips are growing fast next to its software business.', slows: 'It leans on a handful of very large customers.', watch: 'Its next custom chip customer' },
  { symbol: 'MU', name: 'Micron', groups: ['chips', 'power'], fund: 'XLK', studied: 2, quality: 76,
    fact: 'Makes the memory AI chips need.', drives: 'AI chips need far more memory than ordinary ones.', size: 'Memory is all it makes, so memory prices move everything.', slows: 'Rivals make more memory and prices fall.', watch: 'Memory prices' },
  { symbol: 'ANET', name: 'Arista', groups: ['chips', 'power'], fund: 'XLK', studied: 0, quality: 86,
    fact: 'Makes the switches that link the servers.', drives: 'AI servers need faster switches to talk to each other.', size: 'A few cloud giants buy a large share of what it sells.', slows: 'One of those giants pauses its spending.', watch: 'Orders from the cloud giants' },
  { symbol: 'INTC', name: 'Intel', groups: ['chips'], fund: 'XLK', studied: 0, quality: 52,
    fact: 'Still rebuilding its chip business.', drives: 'It wants to make chips for other companies.', size: 'Its own PC and server chips still pay the bills.', slows: 'New factories cost a lot before they earn.', watch: 'New customers for its factories' },
  { symbol: 'PLTR', name: 'Palantir', groups: ['soft'], fund: 'XLK', studied: 0, quality: 70,
    fact: 'Sells AI software to governments.', drives: 'Governments and companies are buying its AI software.', size: 'Software is nearly all it sells.', slows: 'The price already expects a lot.', watch: 'Growth with US companies' },
  { symbol: 'CRWD', name: 'CrowdStrike', groups: ['soft'], fund: 'XLK', studied: 0, quality: 80,
    fact: 'Guards company networks.', drives: 'Attacks keep rising, and companies want one tool for all of it.', size: 'Security subscriptions are nearly all of its sales.', slows: 'Microsoft sells a cheaper bundle.', watch: 'How many customers add more tools' },
  { symbol: 'NOW', name: 'ServiceNow', groups: ['soft'], fund: 'XLK', studied: 0, quality: 86,
    fact: 'Runs the busywork inside big companies.', drives: 'Big companies want AI to handle routine requests.', size: 'Subscriptions are nearly all of its sales.', slows: 'People worry that AI could do its job.', watch: 'How many customers renew' },
  { symbol: 'NFLX', name: 'Netflix', groups: ['soft', 'shop'], fund: 'XLC', studied: 0, quality: 84,
    fact: 'People keep the subscription.', drives: 'More people pay, and ads bring in extra money.', size: 'Subscriptions are most of its sales.', slows: 'Shows cost more while fewer people join.', watch: 'Growth of the plan with ads' },
  { symbol: 'SHOP', name: 'Shopify', groups: ['soft', 'shop'], fund: 'XLK', studied: 0, quality: 78,
    fact: 'Runs the checkout for small stores.', drives: 'More stores run their checkout through it.', size: 'Its cut of each sale is most of its income.', slows: 'Shoppers buy less, so its stores sell less.', watch: 'How much its stores sell' },
  { symbol: 'AMZN', name: 'Amazon', groups: ['shop', 'soft'], fund: 'XLY', studied: 1, quality: 90,
    fact: 'Sells everything, and rents out servers.', drives: 'Companies building AI rent its computers.', size: 'The cloud earns most of its profit.', slows: 'It spends heavily on data centers before they pay.', watch: 'Cloud growth' },
  { symbol: 'NKE', name: 'Nike', groups: ['shop'], fund: 'XLY', studied: 0, quality: 74,
    fact: 'Trying to win runners back.', drives: 'It is going back to running shoes and to stores.', size: 'Shoes are most of its sales.', slows: 'Newer brands keep the runners they won.', watch: 'How much sells at full price' },
  { symbol: 'SBUX', name: 'Starbucks', groups: ['shop'], fund: 'XLY', studied: 0, quality: 74,
    fact: 'Coffee people buy out of habit.', drives: 'It wants faster service and a shorter menu.', size: 'Its own cafes bring in most of its sales.', slows: 'People make coffee at home when money is tight.', watch: 'Visits to its cafes' },
  { symbol: 'COST', name: 'Costco', groups: ['shop', 'steady'], fund: 'XLP', studied: 2, quality: 93,
    fact: 'Members renew almost every year.', drives: 'Shoppers buy in bulk when prices are high.', size: 'Member fees are a big part of its profit.', slows: 'The price is already high for a store.', watch: 'How many members renew' },
  { symbol: 'WMT', name: 'Walmart', groups: ['shop', 'steady'], fund: 'XLP', studied: 0, quality: 88,
    fact: 'Where people go when money is tight.', drives: 'Families trade down to lower prices.', size: 'Groceries are more than half of its US sales.', slows: 'Goods from abroad cost it more.', watch: 'Online orders' },
  { symbol: 'MCD', name: "McDonald's", groups: ['shop', 'steady'], fund: 'XLY', studied: 0, quality: 86,
    fact: 'Cheap meals hold up in slow times.', drives: 'Cheap meals bring people back in.', size: 'Rent and fees from its restaurant owners are most of its profit.', slows: 'Its lowest income customers eat out less.', watch: 'Sales at open restaurants' },
  { symbol: 'RCL', name: 'Royal Caribbean', groups: ['shop'], fund: 'XLY', studied: 1, quality: 76,
    fact: 'People keep booking cruises.', drives: 'A cruise often costs less than a land vacation.', size: 'Cruises are all it does.', slows: 'Fuel costs rise, or families skip the trip.', watch: 'Bookings for next year' },
  { symbol: 'DECK', name: 'Deckers', groups: ['shop'], fund: 'XLY', studied: 0, quality: 78,
    fact: 'Makes Hoka and Ugg shoes.', drives: 'Hoka keeps winning runners.', size: 'Hoka and Ugg are nearly all of its sales.', slows: 'Hoka slows down at home.', watch: 'Hoka sales growth' },
  { symbol: 'LLY', name: 'Eli Lilly', groups: ['care'], fund: 'XLV', studied: 1, quality: 90,
    fact: 'Makes the weight loss shots.', drives: 'More people want weight loss drugs.', size: 'Its drugs for weight loss and diabetes are most of its sales.', slows: 'Prices come down, or a rival does better.', watch: 'Its weight loss pill' },
  { symbol: 'UNH', name: 'UnitedHealth', groups: ['care'], fund: 'XLV', studied: 0, quality: 76,
    fact: 'The biggest health insurer.', drives: 'It is raising prices to cover higher care costs.', size: 'Insurance is most of its sales.', slows: 'People use more care than it planned for.', watch: 'How much it pays out for care' },
  { symbol: 'ISRG', name: 'Intuitive Surgical', groups: ['care', 'steady'], fund: 'XLV', studied: 0, quality: 91,
    fact: 'Makes the robots surgeons use.', drives: 'Hospitals do more surgeries with its robots.', size: 'Tools and service for its robots are most of its sales.', slows: 'Hospitals put off big purchases.', watch: 'How many surgeries use its robots' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', groups: ['care', 'steady'], fund: 'XLV', studied: 0, quality: 91,
    fact: 'Medicine and devices. Very calm.', drives: 'New cancer drugs fill the gap left by older ones.', size: 'Medicine is more than half of its sales.', slows: 'Older drugs lose their patents.', watch: 'New drug approvals' },
  { symbol: 'JPM', name: 'JPMorgan', groups: ['money', 'steady'], fund: 'XLF', studied: 0, quality: 89,
    fact: 'The biggest bank in the country.', drives: 'More deals and trading bring in more fees.', size: 'It earns money in every part of banking.', slows: 'People and companies fall behind on loans.', watch: 'Loan losses' },
  { symbol: 'COIN', name: 'Coinbase', groups: ['money'], fund: 'XLF', studied: 0, quality: 58,
    fact: 'Moves with crypto.', drives: 'Rising crypto prices bring traders back.', size: 'Trading fees are its biggest business.', slows: 'Crypto falls and trading dries up.', watch: 'The price of Bitcoin' },
  { symbol: 'HOOD', name: 'Robinhood', groups: ['money'], fund: 'XLF', studied: 0, quality: 64,
    fact: 'Where new traders trade.', drives: 'Younger traders keep adding money.', size: 'Trading is its biggest source of income.', slows: 'A quiet market, so people trade less.', watch: 'New money from customers' },
  { symbol: 'PYPL', name: 'PayPal', groups: ['money', 'shop'], fund: 'XLF', studied: 0, quality: 68,
    fact: 'Fighting for the checkout button.', drives: 'It is making its checkout button faster.', size: 'The button earns more per sale than its other payments.', slows: "Apple Pay takes the button's place.", watch: 'Growth of the checkout button' },
  { symbol: 'V', name: 'Visa', groups: ['money', 'steady'], fund: 'XLF', studied: 0, quality: 94,
    fact: 'Takes a small cut of every swipe.', drives: 'People keep moving from cash to cards.', size: 'Small fees on payments are nearly all it earns.', slows: 'Courts and lawmakers want lower card fees.', watch: 'Spending on trips abroad' },
  { symbol: 'XOM', name: 'Exxon Mobil', groups: ['oil', 'steady'], fund: 'XLE', studied: 0, quality: 82,
    fact: 'Oil. It moves on its own clock.', drives: 'It pumps low cost oil in Texas and Guyana.', size: 'Oil and gas bring in most of its profit.', slows: 'The world has more oil than it needs.', watch: 'The price of oil' },
  { symbol: 'OXY', name: 'Occidental', groups: ['oil'], fund: 'XLE', studied: 0, quality: 62,
    fact: 'Oil, and it swings more than Exxon.', drives: 'When oil rises, it earns more on every barrel.', size: 'Oil and gas are nearly all it does.', slows: 'Oil stays low while it pays down debt.', watch: 'The price of oil' },
  { symbol: 'CAT', name: 'Caterpillar', groups: ['build', 'power', 'steady'], fund: 'XLI', studied: 1, quality: 85,
    fact: 'Makes the backup generators.', drives: 'Data centers buy its generators for backup power.', size: 'Engines and power gear are its biggest business.', slows: 'Less building, and steel costs more.', watch: 'How many orders are waiting' },
  { symbol: 'BA', name: 'Boeing', groups: ['build'], fund: 'XLI', studied: 0, quality: 54,
    fact: 'Trying to build planes faster.', drives: 'Airlines want more planes than it can build.', size: 'Passenger planes are its biggest business.', slows: 'Quality checks limit how fast it builds.', watch: 'Planes delivered each month' },
  { symbol: 'TSLA', name: 'Tesla', groups: ['build'], fund: 'XLY', studied: 0, quality: 62,
    fact: 'Moves on headlines.', drives: 'People bet on its robots and driverless cars.', size: 'Cars still bring in most of its sales.', slows: 'Car sales slip while the new ideas take time.', watch: 'Driverless rides' },
  { symbol: 'KO', name: 'Coca-Cola', groups: ['steady'], fund: 'XLP', studied: 0, quality: 90,
    fact: 'People buy it in any market.', drives: 'It raises prices a little and people keep buying.', size: 'Drinks are all it sells.', slows: 'People cut back on sugar.', watch: 'How many drinks it sells' },
]);

/** SPY for the whole market, and one fund for each sector. Nobody can play them. */
export const MARKET = 'SPY';
export const FUND_NAMES = Object.freeze([
  { symbol: 'SPY', name: 'the market' },
  { symbol: 'XLU', name: 'power companies' },
  { symbol: 'XLI', name: 'heavy industry' },
  { symbol: 'XLK', name: 'technology' },
  { symbol: 'XLC', name: 'media' },
  { symbol: 'XLY', name: 'shopping' },
  { symbol: 'XLP', name: 'everyday brands' },
  { symbol: 'XLV', name: 'health care' },
  { symbol: 'XLF', name: 'banks and money' },
  { symbol: 'XLE', name: 'oil and gas' },
]);

const FUND_OF = new Map(COMPANIES.map((c) => [c.symbol, c.fund]));
/** The symbol of the fund of a stock's sector. */
export const fundOf = (symbol) => FUND_OF.get(symbol);
