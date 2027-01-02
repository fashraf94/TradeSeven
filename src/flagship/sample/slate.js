// src/flagship/sample/slate.js
//
// THE SAMPLE WEEK'S FORTY STOCKS. Every price, every move and every score here
// is made up: this is the week the game's mockup played, so the screens can be
// seen and tested before there is a real one. The lines about the companies
// are plain descriptions written for the mockup, not research, and nobody has
// checked them. Nothing outside the preview reads this folder.
//
//   normalDayPct  how far the stock moves on a normal day, in percent
//   close         last Friday's close
//   studied       how many times Shadow has read up on it
//   setup         what its chart looks like: up, turning, breakout, sideways or falling
//   chart         how good that chart is, 0 to 100
//   quality       how good the business is, 0 to 100
//   week          its moves from Monday to Friday, in percent
//   fact ... watch  what Shadow knows, and what a night of study brings back

/** The first of a stock's groups is the one it counts for. */
export const GROUPS = Object.freeze({
  power: 'power', chips: 'chips', soft: 'software', shop: 'shopping', care: 'health care',
  money: 'banks and money', oil: 'oil', build: 'heavy industry', steady: 'everyday brands',
});

export const SLATE = Object.freeze([
  { symbol: 'GEV', name: 'GE Vernova', groups: ['power'], normalDayPct: 3.2, close: 598, studied: 3, setup: 'up', chart: 92, quality: 72, week: [5, -0.7, 1.4, 0.9, 1.2],
    fact: 'Makes the turbines data centers wait for.', drives: 'Data centers need power faster than the grid can add it.', size: 'Gas turbines and grid gear are most of what it sells.', slows: 'It can only build so many turbines a year.', watch: 'New turbine orders' },
  { symbol: 'VST', name: 'Vistra', groups: ['power'], normalDayPct: 4.2, close: 186.4, studied: 2, setup: 'up', chart: 89, quality: 66, week: [2.6, -4.3, 2, -1.3, 2.9],
    fact: 'Sells power where data centers are going up.', drives: 'Data centers want power that runs day and night.', size: 'It owns gas and nuclear plants, so higher power prices reach it fast.', slows: 'New plants open, or rules cap what power can cost.', watch: 'Power deals with big tech' },
  { symbol: 'ETN', name: 'Eaton', groups: ['power'], normalDayPct: 2.2, close: 371.25, studied: 1, setup: 'up', chart: 84, quality: 86, week: [1.2, -0.6, 0.8, 1.3, -0.9],
    fact: 'Makes the gear that feeds a data center.', drives: 'Every data center needs switches, breakers and backup power.', size: 'Electrical gear is most of its sales.', slows: 'Big tech builds fewer data centers.', watch: 'How many orders are waiting' },
  { symbol: 'CEG', name: 'Constellation Energy', groups: ['power'], normalDayPct: 3.4, close: 347.8, studied: 0, setup: 'turning', chart: 80, quality: 78, week: [1.9, -2.6, 0.6, 0.4, 2.2],
    fact: 'Runs nuclear plants. Big tech buys the power.', drives: 'Big tech signs long deals for nuclear power.', size: 'It runs more nuclear plants than anyone else in the country.', slows: 'Regulators push back on power deals that skip the grid.', watch: 'New long power deals' },
  { symbol: 'PWR', name: 'Quanta Services', groups: ['power'], normalDayPct: 2.4, close: 436.1, studied: 0, setup: 'up', chart: 79, quality: 78, week: [1.6, 0.4, 0.9, 0.7, 1.1],
    fact: 'Builds the power lines.', drives: 'Power companies are adding lines for all the new demand.', size: 'Building for power companies is most of its work.', slows: 'Permits take years, and skilled crews are hard to find.', watch: 'How many orders are waiting' },
  { symbol: 'NRG', name: 'NRG Energy', groups: ['power'], normalDayPct: 3.6, close: 164.2, studied: 0, setup: 'breakout', chart: 74, quality: 64, week: [0.9, 2.6, 2.4, 1.2, 7.4],
    fact: 'Sells power in Texas, where the data centers are going.', drives: 'Texas needs more power every year.', size: 'It sells power to homes and businesses, most of all in Texas.', slows: 'A mild summer, or many new plants in Texas.', watch: 'Texas power prices' },
  { symbol: 'NVDA', name: 'Nvidia', groups: ['chips'], normalDayPct: 2.9, close: 187.65, studied: 0, setup: 'sideways', chart: 82, quality: 92, week: [1.1, -3.1, 1.9, -0.6, 2.1],
    fact: 'Makes the chips AI runs on.', drives: 'Almost everyone building AI buys its chips first.', size: 'Data center chips are most of its sales.', slows: 'Its biggest customers design their own chips.', watch: 'What big tech plans to spend' },
  { symbol: 'AMD', name: 'AMD', groups: ['chips'], normalDayPct: 3.8, close: 213.9, studied: 0, setup: 'sideways', chart: 66, quality: 78, week: [-0.9, -4.8, 2.7, -1.4, 1.2],
    fact: 'The second choice in AI chips.', drives: 'Big buyers want a second source for AI chips.', size: 'Data center chips are its biggest business.', slows: 'Buyers stay with Nvidia because the software is easier.', watch: 'New AI chip customers' },
  { symbol: 'AVGO', name: 'Broadcom', groups: ['chips', 'power'], normalDayPct: 3.3, close: 361.4, studied: 0, setup: 'up', chart: 81, quality: 88, week: [0.8, -0.9, 2.4, 0.3, -0.8],
    fact: 'Makes custom AI chips for the giants.', drives: 'Big tech pays it to design custom AI chips.', size: 'AI chips are growing fast next to its software business.', slows: 'It leans on a handful of very large customers.', watch: 'Its next custom chip customer' },
  { symbol: 'MU', name: 'Micron', groups: ['chips', 'power'], normalDayPct: 3.9, close: 238.15, studied: 2, setup: 'up', chart: 87, quality: 76, week: [-2.1, 2.4, 3.9, 0.8, -0.4],
    fact: 'Makes the memory AI chips need.', drives: 'AI chips need far more memory than ordinary ones.', size: 'Memory is all it makes, so memory prices move everything.', slows: 'Rivals make more memory and prices fall.', watch: 'Memory prices' },
  { symbol: 'ANET', name: 'Arista', groups: ['chips', 'power'], normalDayPct: 3.1, close: 141.6, studied: 0, setup: 'turning', chart: 74, quality: 86, week: [1.2, -1.6, 2.1, -0.8, 1.4],
    fact: 'Makes the switches that link the servers.', drives: 'AI servers need faster switches to talk to each other.', size: 'A few cloud giants buy a large share of what it sells.', slows: 'One of those giants pauses its spending.', watch: 'Orders from the cloud giants' },
  { symbol: 'INTC', name: 'Intel', groups: ['chips'], normalDayPct: 3.4, close: 37.2, studied: 0, setup: 'falling', chart: 58, quality: 52, week: [4.6, 1.1, -1.3, 2.1, 1.2],
    fact: 'Still rebuilding its chip business.', drives: 'It wants to make chips for other companies.', size: 'Its own PC and server chips still pay the bills.', slows: 'New factories cost a lot before they earn.', watch: 'New customers for its factories' },
  { symbol: 'PLTR', name: 'Palantir', groups: ['soft'], normalDayPct: 4.1, close: 178.35, studied: 0, setup: 'breakout', chart: 78, quality: 70, week: [1.5, -2.2, 3.1, -1, 4.4],
    fact: 'Sells AI software to governments.', drives: 'Governments and companies are buying its AI software.', size: 'Software is nearly all it sells.', slows: 'The price already expects a lot.', watch: 'Growth with US companies' },
  { symbol: 'CRWD', name: 'CrowdStrike', groups: ['soft'], normalDayPct: 3, close: 511.7, studied: 0, setup: 'up', chart: 76, quality: 80, week: [0.9, 1.2, -1.1, 1.4, 3.1],
    fact: 'Guards company networks.', drives: 'Attacks keep rising, and companies want one tool for all of it.', size: 'Security subscriptions are nearly all of its sales.', slows: 'Microsoft sells a cheaper bundle.', watch: 'How many customers add more tools' },
  { symbol: 'NOW', name: 'ServiceNow', groups: ['soft'], normalDayPct: 2.4, close: 172.4, studied: 0, setup: 'sideways', chart: 60, quality: 86, week: [-0.6, 0.8, 0.5, -1.9, 0.7],
    fact: 'Runs the busywork inside big companies.', drives: 'Big companies want AI to handle routine requests.', size: 'Subscriptions are nearly all of its sales.', slows: 'People worry that AI could do its job.', watch: 'How many customers renew' },
  { symbol: 'NFLX', name: 'Netflix', groups: ['soft', 'shop'], normalDayPct: 2.1, close: 109.85, studied: 0, setup: 'up', chart: 77, quality: 84, week: [0.5, 1.3, -0.4, 0.9, 1.1],
    fact: 'People keep the subscription.', drives: 'More people pay, and ads bring in extra money.', size: 'Subscriptions are most of its sales.', slows: 'Shows cost more while fewer people join.', watch: 'Growth of the plan with ads' },
  { symbol: 'SHOP', name: 'Shopify', groups: ['soft', 'shop'], normalDayPct: 3.7, close: 161.5, studied: 0, setup: 'breakout', chart: 81, quality: 78, week: [2, 1.6, -0.8, 2.4, 3.9],
    fact: 'Runs the checkout for small stores.', drives: 'More stores run their checkout through it.', size: 'Its cut of each sale is most of its income.', slows: 'Shoppers buy less, so its stores sell less.', watch: 'How much its stores sell' },
  { symbol: 'AMZN', name: 'Amazon', groups: ['shop', 'soft'], normalDayPct: 1.9, close: 231.9, studied: 1, setup: 'up', chart: 83, quality: 90, week: [0.7, 0.6, 1.1, 0.4, 2],
    fact: 'Sells everything, and rents out servers.', drives: 'Companies building AI rent its computers.', size: 'The cloud earns most of its profit.', slows: 'It spends heavily on data centers before they pay.', watch: 'Cloud growth' },
  { symbol: 'NKE', name: 'Nike', groups: ['shop'], normalDayPct: 2, close: 66.3, studied: 0, setup: 'falling', chart: 57, quality: 74, week: [0.9, 2.1, -0.5, 1.5, 0.3],
    fact: 'Trying to win runners back.', drives: 'It is going back to running shoes and to stores.', size: 'Shoes are most of its sales.', slows: 'Newer brands keep the runners they won.', watch: 'How much sells at full price' },
  { symbol: 'SBUX', name: 'Starbucks', groups: ['shop'], normalDayPct: 1.8, close: 85.75, studied: 0, setup: 'falling', chart: 56, quality: 74, week: [-0.3, 1.2, 0.4, 0.8, 0.8],
    fact: 'Coffee people buy out of habit.', drives: 'It wants faster service and a shorter menu.', size: 'Its own cafes bring in most of its sales.', slows: 'People make coffee at home when money is tight.', watch: 'Visits to its cafes' },
  { symbol: 'COST', name: 'Costco', groups: ['shop', 'steady'], normalDayPct: 1.3, close: 912.6, studied: 2, setup: 'up', chart: 82, quality: 93, week: [1.4, 0.6, 0.5, -0.4, 2.1],
    fact: 'Members renew almost every year.', drives: 'Shoppers buy in bulk when prices are high.', size: 'Member fees are a big part of its profit.', slows: 'The price is already high for a store.', watch: 'How many members renew' },
  { symbol: 'WMT', name: 'Walmart', groups: ['shop', 'steady'], normalDayPct: 1.2, close: 107.45, studied: 0, setup: 'up', chart: 78, quality: 88, week: [0.4, 1.3, -0.1, 0.7, 0.6],
    fact: 'Where people go when money is tight.', drives: 'Families trade down to lower prices.', size: 'Groceries are more than half of its US sales.', slows: 'Goods from abroad cost it more.', watch: 'Online orders' },
  { symbol: 'MCD', name: "McDonald's", groups: ['shop', 'steady'], normalDayPct: 1.1, close: 305.8, studied: 0, setup: 'sideways', chart: 70, quality: 86, week: [-0.2, 0.8, 0.3, 0.2, -0.1],
    fact: 'Cheap meals hold up in slow times.', drives: 'Cheap meals bring people back in.', size: 'Rent and fees from its restaurant owners are most of its profit.', slows: 'Its lowest income customers eat out less.', watch: 'Sales at open restaurants' },
  { symbol: 'RCL', name: 'Royal Caribbean', groups: ['shop'], normalDayPct: 2.8, close: 287.9, studied: 1, setup: 'up', chart: 93, quality: 76, week: [1.4, 1.7, -0.9, 2, 1.1],
    fact: 'People keep booking cruises.', drives: 'A cruise often costs less than a land vacation.', size: 'Cruises are all it does.', slows: 'Fuel costs rise, or families skip the trip.', watch: 'Bookings for next year' },
  { symbol: 'DECK', name: 'Deckers', groups: ['shop'], normalDayPct: 3, close: 96.2, studied: 0, setup: 'turning', chart: 66, quality: 78, week: [1.1, 1.4, 1, 1.8, 3.1],
    fact: 'Makes Hoka and Ugg shoes.', drives: 'Hoka keeps winning runners.', size: 'Hoka and Ugg are nearly all of its sales.', slows: 'Hoka slows down at home.', watch: 'Hoka sales growth' },
  { symbol: 'LLY', name: 'Eli Lilly', groups: ['care'], normalDayPct: 2.2, close: 1041.5, studied: 1, setup: 'turning', chart: 77, quality: 90, week: [1.2, 1.5, -0.6, 0.5, 2.3],
    fact: 'Makes the weight loss shots.', drives: 'More people want weight loss drugs.', size: 'Its drugs for weight loss and diabetes are most of its sales.', slows: 'Prices come down, or a rival does better.', watch: 'Its weight loss pill' },
  { symbol: 'UNH', name: 'UnitedHealth', groups: ['care'], normalDayPct: 2.3, close: 331.6, studied: 0, setup: 'falling', chart: 55, quality: 76, week: [2.4, 0.6, 1.6, -1.1, 1.2],
    fact: 'The biggest health insurer.', drives: 'It is raising prices to cover higher care costs.', size: 'Insurance is most of its sales.', slows: 'People use more care than it planned for.', watch: 'How much it pays out for care' },
  { symbol: 'ISRG', name: 'Intuitive Surgical', groups: ['care', 'steady'], normalDayPct: 1.9, close: 547.3, studied: 0, setup: 'up', chart: 74, quality: 91, week: [0.9, 0.5, 2, -0.3, 1.4],
    fact: 'Makes the robots surgeons use.', drives: 'Hospitals do more surgeries with its robots.', size: 'Tools and service for its robots are most of its sales.', slows: 'Hospitals put off big purchases.', watch: 'How many surgeries use its robots' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', groups: ['care', 'steady'], normalDayPct: 1.1, close: 206.1, studied: 0, setup: 'sideways', chart: 73, quality: 91, week: [0.1, 1.2, -0.2, 0.3, 0.2],
    fact: 'Medicine and devices. Very calm.', drives: 'New cancer drugs fill the gap left by older ones.', size: 'Medicine is more than half of its sales.', slows: 'Older drugs lose their patents.', watch: 'New drug approvals' },
  { symbol: 'JPM', name: 'JPMorgan', groups: ['money', 'steady'], normalDayPct: 1.5, close: 311.75, studied: 0, setup: 'up', chart: 76, quality: 89, week: [0.8, -0.4, 1.6, 0.3, 1.2],
    fact: 'The biggest bank in the country.', drives: 'More deals and trading bring in more fees.', size: 'It earns money in every part of banking.', slows: 'People and companies fall behind on loans.', watch: 'Loan losses' },
  { symbol: 'COIN', name: 'Coinbase', groups: ['money'], normalDayPct: 5, close: 268.4, studied: 0, setup: 'breakout', chart: 79, quality: 58, week: [3.2, -3.4, 4.4, -2.2, 5.2],
    fact: 'Moves with crypto.', drives: 'Rising crypto prices bring traders back.', size: 'Trading fees are its biggest business.', slows: 'Crypto falls and trading dries up.', watch: 'The price of Bitcoin' },
  { symbol: 'HOOD', name: 'Robinhood', groups: ['money'], normalDayPct: 4.6, close: 121.9, studied: 0, setup: 'up', chart: 85, quality: 64, week: [1.8, -1.2, 2.9, -1.7, 2.6],
    fact: 'Where new traders trade.', drives: 'Younger traders keep adding money.', size: 'Trading is its biggest source of income.', slows: 'A quiet market, so people trade less.', watch: 'New money from customers' },
  { symbol: 'PYPL', name: 'PayPal', groups: ['money', 'shop'], normalDayPct: 2.4, close: 61.85, studied: 0, setup: 'falling', chart: 54, quality: 68, week: [-0.7, 1.4, 0.3, 0.6, -0.9],
    fact: 'Fighting for the checkout button.', drives: 'It is making its checkout button faster.', size: 'The button earns more per sale than its other payments.', slows: "Apple Pay takes the button's place.", watch: 'Growth of the checkout button' },
  { symbol: 'V', name: 'Visa', groups: ['money', 'steady'], normalDayPct: 1.2, close: 342.2, studied: 0, setup: 'sideways', chart: 72, quality: 94, week: [0.5, 0.9, 0.5, -0.1, 1.3],
    fact: 'Takes a small cut of every swipe.', drives: 'People keep moving from cash to cards.', size: 'Small fees on payments are nearly all it earns.', slows: 'Courts and lawmakers want lower card fees.', watch: 'Spending on trips abroad' },
  { symbol: 'XOM', name: 'Exxon Mobil', groups: ['oil', 'steady'], normalDayPct: 1.5, close: 117.6, studied: 0, setup: 'turning', chart: 68, quality: 82, week: [1, -0.8, 0.6, 1.6, 0.2],
    fact: 'Oil. It moves on its own clock.', drives: 'It pumps low cost oil in Texas and Guyana.', size: 'Oil and gas bring in most of its profit.', slows: 'The world has more oil than it needs.', watch: 'The price of oil' },
  { symbol: 'OXY', name: 'Occidental', groups: ['oil'], normalDayPct: 2.3, close: 42.35, studied: 0, setup: 'falling', chart: 53, quality: 62, week: [1.2, -1, 0.2, 2.4, -0.7],
    fact: 'Oil, and it swings more than Exxon.', drives: 'When oil rises, it earns more on every barrel.', size: 'Oil and gas are nearly all it does.', slows: 'Oil stays low while it pays down debt.', watch: 'The price of oil' },
  { symbol: 'CAT', name: 'Caterpillar', groups: ['build', 'power', 'steady'], normalDayPct: 1.8, close: 588.4, studied: 1, setup: 'up', chart: 78, quality: 85, week: [1.3, -0.9, 0.7, 0.5, 1.9],
    fact: 'Makes the backup generators.', drives: 'Data centers buy its generators for backup power.', size: 'Engines and power gear are its biggest business.', slows: 'Less building, and steel costs more.', watch: 'How many orders are waiting' },
  { symbol: 'BA', name: 'Boeing', groups: ['build'], normalDayPct: 2.4, close: 216.05, studied: 0, setup: 'falling', chart: 52, quality: 54, week: [-0.7, 0.9, 0.6, -1.4, 2.5],
    fact: 'Trying to build planes faster.', drives: 'Airlines want more planes than it can build.', size: 'Passenger planes are its biggest business.', slows: 'Quality checks limit how fast it builds.', watch: 'Planes delivered each month' },
  { symbol: 'TSLA', name: 'Tesla', groups: ['build'], normalDayPct: 3.7, close: 437.8, studied: 0, setup: 'falling', chart: 59, quality: 62, week: [-1.6, 3.1, 1.3, 1.9, 3.9],
    fact: 'Moves on headlines.', drives: 'People bet on its robots and driverless cars.', size: 'Cars still bring in most of its sales.', slows: 'Car sales slip while the new ideas take time.', watch: 'Driverless rides' },
  { symbol: 'KO', name: 'Coca-Cola', groups: ['steady'], normalDayPct: 1, close: 70.9, studied: 0, setup: 'sideways', chart: 74, quality: 90, week: [0.4, 1.1, 0.3, 0.2, 1.6],
    fact: 'People buy it in any market.', drives: 'It raises prices a little and people keep buying.', size: 'Drinks are all it sells.', slows: 'People cut back on sugar.', watch: 'How many drinks it sells' },
]);

/**
 * The funds a plan can look at: SPY for the whole market, and one for each sector. They move like the stocks above, and
 * nobody can play them. Their prices and moves are made up too.
 */
export const FUNDS = Object.freeze([
  { symbol: 'SPY', name: 'the market', normalDayPct: 0.9, close: 684.2, setup: 'up', week: [0.7, -0.5, 0.9, 0.2, 1.1] },
  { symbol: 'XLU', name: 'power companies', normalDayPct: 1.2, close: 43.8, setup: 'up', week: [1, -1.1, 0.9, 0.1, 1.6] },
  { symbol: 'XLI', name: 'heavy industry', normalDayPct: 1.1, close: 157.3, setup: 'up', week: [1.2, -0.4, 0.8, 0.5, 1] },
  { symbol: 'XLK', name: 'technology', normalDayPct: 1.5, close: 145.9, setup: 'turning', week: [0.8, -1.3, 1.6, -0.2, 1.4] },
  { symbol: 'XLC', name: 'media', normalDayPct: 1.2, close: 118.6, setup: 'up', week: [0.4, 0.5, 0.2, 0.3, 0.8] },
  { symbol: 'XLY', name: 'shopping', normalDayPct: 1.3, close: 120.4, setup: 'sideways', week: [0.1, 1.2, 0.6, 0.9, 1.6] },
  { symbol: 'XLP', name: 'everyday brands', normalDayPct: 0.8, close: 78.9, setup: 'up', week: [0.5, 0.7, 0.1, 0.2, 0.9] },
  { symbol: 'XLV', name: 'health care', normalDayPct: 0.9, close: 154.7, setup: 'turning', week: [0.8, 0.7, 0.3, -0.2, 0.9] },
  { symbol: 'XLF', name: 'banks and money', normalDayPct: 1.1, close: 54.3, setup: 'up', week: [0.6, -0.5, 1.1, -0.2, 1.1] },
  { symbol: 'XLE', name: 'oil and gas', normalDayPct: 1.4, close: 45.2, setup: 'falling', week: [0.9, -0.8, 0.4, 1.7, -0.2] },
]);
export const MARKET = 'SPY';

/** Which fund a stock belongs to, as the app's own lists have it (api/_utils/rankingConfig.js and researchDirectory.js). */
const IN_FUND = Object.entries({
  XLU: ['VST', 'CEG', 'NRG'], XLI: ['GEV', 'ETN', 'PWR', 'CAT', 'BA'], XLK: ['NVDA', 'AMD', 'AVGO', 'MU', 'ANET', 'INTC', 'PLTR', 'CRWD', 'NOW', 'SHOP'], XLC: ['NFLX'],
  XLY: ['AMZN', 'NKE', 'SBUX', 'MCD', 'RCL', 'DECK', 'TSLA'], XLP: ['COST', 'WMT', 'KO'], XLV: ['LLY', 'UNH', 'ISRG', 'JNJ'], XLF: ['JPM', 'COIN', 'HOOD', 'PYPL', 'V'], XLE: ['XOM', 'OXY'],
});
const FUND_OF = new Map(IN_FUND.flatMap(([fund, symbols]) => symbols.map((symbol) => [symbol, fund])));
/** The symbol of the fund of a stock's sector. */
export const fundOf = (symbol) => FUND_OF.get(symbol);

/**
 * What the last days before the week did to some of the charts (market.js SHAPES), beside their setup: resting under a
 * high, through that high on Friday, back over an average, turned up after a hard fall, or under an old low and back.
 */
const LATELY = Object.entries({ rested: ['VST', 'MU', 'HOOD', 'CRWD', 'AMZN'], fresh: ['GEV', 'AVGO', 'RCL', 'NRG', 'PLTR', 'SHOP', 'COIN'], recovered: ['AMD', 'MCD', 'NOW'], washed: ['INTC', 'TSLA'], shaken: ['OXY', 'NKE'] });
const LATELY_OF = new Map(LATELY.flatMap(([how, symbols]) => symbols.map((symbol) => [symbol, how])));
/** How a stock's last four weeks are drawn: by what its last days did, else by its setup. */
export const shapeOf = (symbol) => LATELY_OF.get(symbol) ?? stockOf(symbol).setup;

const BY_SYMBOL = new Map([...SLATE, ...FUNDS].map((s) => [s.symbol, s]));

/** One stock of the sample week, or one of its funds. */
export const stockOf = (symbol) => BY_SYMBOL.get(symbol);
